use super::schema;
use shopify_function::prelude::*;
use shopify_function::Result;
use schema::cart_transform_run::cart_transform_run_input::cart::lines::Merchandise;

#[shopify_function]
fn cart_transform_run(
    input: schema::cart_transform_run::CartTransformRunInput,
) -> Result<schema::CartTransformRunResult> {
    // Prüfe ob B2B-Kunde mit Tax Exemption
    let is_tax_exempt = input
        .cart()
        .buyer_identity()
        .and_then(|bi| bi.purchasing_company())
        .and_then(|pc| Some(pc.location()))
        .and_then(|loc| loc.metafield())
        .map(|mf| mf.value() == "true")
        .unwrap_or(false);

    // Wenn nicht steuerbefreit, keine Änderungen
    if !is_tax_exempt {
        return Ok(schema::CartTransformRunResult { operations: vec![] });
    }

    // Hole den Ländercode
    let country_code = input
        .localization()
        .country()
        .iso_code()
        .to_string();

    // Österreich ist nicht steuerbefreit (Heimatland)
    if country_code == "AT" {
        return Ok(schema::CartTransformRunResult { operations: vec![] });
    }

    // Hole die Steuersätze aus dem Shop Metafeld
    let tax_rates_json = match input.shop().metafield() {
        Some(mf) => mf.value(),
        None => {
            return Ok(schema::CartTransformRunResult { operations: vec![] });
        }
    };

    let operations: Vec<schema::Operation> = input
        .cart()
        .lines()
        .iter()
        .filter_map(|line| {
            // Hole den aktuellen Preis (Decimal zu f64)
            let current_price = line.cost().amount_per_quantity().amount().to_string().parse::<f64>().ok()?;

            // Hole das Steuersatz-Metafeld - prüfe ob es eine ProductVariant ist
            let merchandise = line.merchandise();
            let variant = match merchandise {
                Merchandise::ProductVariant(v) => v,
                _ => return None,
            };

            // Prüfe ob Produkt reduzierten Steuersatz hat
            let is_reduced = variant.product().metafield()
                .map(|mf| mf.value() == "true")
                .unwrap_or(false);

            // Parse den Steuersatz aus dem Shop-JSON
            let tax_rate = parse_tax_rate_from_json(tax_rates_json, &country_code, is_reduced)?;

            // Berechne Nettopreis: Netto = Brutto / (1 + MwSt-Satz)
            let net_price = calculate_net_price(current_price, tax_rate);

            // Erstelle die Cart Transform Operation
            Some(schema::Operation::LineUpdate(schema::LineUpdateOperation {
                cart_line_id: line.id().to_string(),
                price: Some(schema::LineUpdateOperationPriceAdjustment {
                    adjustment: schema::LineUpdateOperationPriceAdjustmentValue::FixedPricePerUnit(
                        schema::LineUpdateOperationFixedPricePerUnitAdjustment {
                            amount: decimal_to_string(net_price),
                        }
                    ),
                }),
                title: None,
                image: None,
            }))
        })
        .collect();

    Ok(schema::CartTransformRunResult { operations })
}

// Parse den Steuersatz aus dem Shop-JSON-Array
// JSON Format: [{"country":"AT","standard-rate":20,"reduced-rate":13},...]
fn parse_tax_rate_from_json(json_str: &str, country_code: &str, is_reduced: bool) -> Option<f64> {
    let json_str = json_str.trim();

    // Finde das Country-Objekt für den Ländercode
    let country_pattern = format!("\"country\":\"{}\"", country_code);
    let country_start = json_str.find(&country_pattern)?;

    // Finde den Start des Objekts (öffnende geschweifte Klammer vor "country")
    let obj_start = json_str[..country_start].rfind('{')?;

    // Finde das Ende des Objekts (schließende geschweifte Klammer nach "country")
    let remaining = &json_str[country_start..];
    let obj_end_relative = remaining.find('}')?;
    let obj_end = country_start + obj_end_relative + 1;

    // Extrahiere das Country-Objekt
    let country_obj = &json_str[obj_start..obj_end];

    // Bestimme welchen Steuersatz wir brauchen
    let rate_key = if is_reduced {
        "\"reduced-rate\":"
    } else {
        "\"standard-rate\":"
    };

    // Finde den Steuersatz-Wert
    let rate_start = country_obj.find(rate_key)?;
    let value_start = rate_start + rate_key.len();
    let remaining = &country_obj[value_start..];

    // Finde das Ende der Zahl (Komma oder schließende Klammer)
    let value_end = remaining
        .find(|c: char| c == ',' || c == '}')
        .unwrap_or(remaining.len());

    let value_str = remaining[..value_end].trim();
    value_str.parse::<f64>().ok()
}

// Berechne Nettopreis mit Shopify-konformer Rundung
fn calculate_net_price(gross_price: f64, tax_rate_percent: f64) -> f64 {
    let tax_rate = tax_rate_percent / 100.0;
    let net_price = gross_price / (1.0 + tax_rate);

    // Shopify rundet auf 2 Dezimalstellen (Banker's Rounding / Round Half to Even)
    shopify_round(net_price)
}

// Shopify-konforme Rundung (Round Half to Even)
fn shopify_round(value: f64) -> f64 {
    let multiplied = value * 100.0;
    let fractional = multiplied - multiplied.floor();

    let rounded = if fractional < 0.5 {
        multiplied.floor()
    } else if fractional > 0.5 {
        multiplied.ceil()
    } else {
        // Bei genau 0.5: Runde zur nächsten geraden Zahl
        let floor = multiplied.floor();
        if floor as i64 % 2 == 0 {
            floor
        } else {
            multiplied.ceil()
        }
    };

    rounded / 100.0
}

// Konvertiere f64 zu Decimal für Shopify
fn decimal_to_string(value: f64) -> Decimal {
    // Shopify erwartet einen Decimal-Wert mit maximal 2 Dezimalstellen
    Decimal::from(value)
}
