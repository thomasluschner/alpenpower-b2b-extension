# Alpenpower B2B VAT Exemption - Installationsanleitung

## Übersicht

Diese Shopify Cart Transform Function berechnet automatisch Nettopreise für umsatzsteuerbefreite B2B-Kunden aus dem EU-Ausland.

**Neue vereinfachte Architektur:**
- **Shop Metafeld**: `alpenpwr.steuersaetze` (JSON) - enthält alle EU-Steuersätze
- **Product Metafeld**: `alpenpwr.reduced` (Boolean) - bestimmt ob reduzierter Steuersatz
- **Company Location Metafeld**: `alpenpwr.taxexempt` (Boolean) - kennzeichnet steuerbefreite Kunden

## Voraussetzungen

1. **Shopify Plus Account**
2. **Shopify CLI** installiert
3. **Rust Toolchain** mit wasm32-unknown-unknown Target
4. **Node.js** und npm

## Schritt 1: Metafeld-Definitionen erstellen

### 1.1 Shop Metafeld für Steuersätze

1. **Shopify Admin** → **Einstellungen** → **Custom Data** → **Shops**
2. Klicke auf **Definition hinzufügen**
3. Konfiguriere:
   - **Name**: `Steuersätze`
   - **Namespace und Key**: `alpenpwr.steuersaetze`
   - **Typ**: `JSON`
   - **Beschreibung**: "EU-Steuersätze für B2B VAT Exemption"

4. **Speichere** die Definition

5. **Setze den Wert** (im gleichen Screen oder unter "Metafelder"):
   ```json
   [{"country":"AT","standard-rate":20,"reduced-rate":13},{"country":"BE","standard-rate":21,"reduced-rate":12},{"country":"BG","standard-rate":20,"reduced-rate":9},{"country":"HR","standard-rate":25,"reduced-rate":13},{"country":"CY","standard-rate":19,"reduced-rate":9},{"country":"CZ","standard-rate":21,"reduced-rate":12},{"country":"DK","standard-rate":25,"reduced-rate":0},{"country":"EE","standard-rate":24,"reduced-rate":9},{"country":"FI","standard-rate":25.5,"reduced-rate":14},{"country":"FR","standard-rate":20,"reduced-rate":10},{"country":"DE","standard-rate":19,"reduced-rate":7},{"country":"GR","standard-rate":24,"reduced-rate":13},{"country":"HU","standard-rate":27,"reduced-rate":18},{"country":"IE","standard-rate":23,"reduced-rate":13.5},{"country":"IT","standard-rate":22,"reduced-rate":10},{"country":"LV","standard-rate":21,"reduced-rate":12},{"country":"LT","standard-rate":21,"reduced-rate":9},{"country":"LU","standard-rate":17,"reduced-rate":8},{"country":"MT","standard-rate":18,"reduced-rate":12},{"country":"NL","standard-rate":21,"reduced-rate":9},{"country":"PL","standard-rate":23,"reduced-rate":8},{"country":"PT","standard-rate":23,"reduced-rate":13},{"country":"RO","standard-rate":21,"reduced-rate":11},{"country":"SK","standard-rate":23,"reduced-rate":19},{"country":"SI","standard-rate":22,"reduced-rate":9.5},{"country":"ES","standard-rate":21,"reduced-rate":10},{"country":"SE","standard-rate":25,"reduced-rate":12}]
   ```

### 1.2 Product Metafeld für Steuersatz-Typ

1. **Shopify Admin** → **Einstellungen** → **Custom Data** → **Produkte**
2. Klicke auf **Definition hinzufügen**
3. Konfiguriere:
   - **Name**: `Reduzierter Steuersatz`
   - **Namespace und Key**: `alpenpwr.reduced`
   - **Typ**: `Boolean (Wahrheitswert)`
   - **Beschreibung**: "Wenn aktiviert, wird der reduzierte Steuersatz angewendet"

### 1.3 Company Location Metafeld für Tax Exemption

1. **Shopify Admin** → **Einstellungen** → **Custom Data** → **Company locations**
2. Klicke auf **Definition hinzufügen**
3. Konfiguriere:
   - **Name**: `Tax Exempt`
   - **Namespace und Key**: `alpenpwr.taxexempt`
   - **Typ**: `Boolean (Wahrheitswert)`
   - **Beschreibung**: "Kennzeichnet umsatzsteuerbefreite B2B-Kunden aus dem EU-Ausland"

## Schritt 2: Produkte konfigurieren

Für jedes Produkt:

1. Öffne das Produkt im Shopify Admin
2. Scrolle zu **Metafelder**
3. Setze **Reduzierter Steuersatz**:
   - **Deaktiviert** (false) = Regulärer Steuersatz (z.B. Trinkflaschen, Shaker)
   - **Aktiviert** (true) = Reduzierter Steuersatz (z.B. Proteinpulver, Nahrungsergänzungsmittel)

## Schritt 3: B2B-Kunden konfigurieren

Für jeden umsatzsteuerbefreiten B2B-Kunden:

1. **Shopify Admin** → **Kunden** → Wähle die Company
2. Öffne den **Company Location**
3. Scrolle zu **Metafelder**
4. Setze **Tax Exempt**: Aktivieren (true)

**Wichtig**:
- Österreichische B2B-Kunden sollten **NICHT** als `taxexempt` markiert werden
- Sie werden im Inland besteuert und sehen Bruttopreise

## Schritt 4: App deployen

```bash
# Im Projektverzeichnis
npm run build
npm run deploy
```

Folge den interaktiven Prompts des Deploy-Prozesses.

## Schritt 5: App im Store installieren

1. Gehe zu deinem **Shopify Partner Dashboard**
2. Wähle die App **Alpenpower B2B Extension**
3. Klicke auf **Test auf Development Store** oder **Select store**
4. Wähle deinen Store
5. Installiere die App

**Die Cart Transform Function ist automatisch aktiv!** Keine manuelle Aktivierung erforderlich.

## Funktionsweise

### Preisberechnung

```
Nettopreis = Bruttopreis / (1 + Steuersatz)
```

**Beispiel 1 - Regulärer Steuersatz:**
- Produkt: Trinkflasche
- Preis: 20,00 € (inkl. 20% österr. MwSt.)
- Metafeld `alpenpwr.reduced`: **false** (deaktiviert)
- Deutscher B2B-Kunde (19% MwSt.):
  - Berechnung: 20,00 € / 1,19 = 16,81 €
  - **Angezeigter Preis: 16,81 €**

**Beispiel 2 - Reduzierter Steuersatz:**
- Produkt: Proteinpulver
- Preis: 50,00 € (inkl. 10% österr. reduz. MwSt.)
- Metafeld `alpenpwr.reduced`: **true** (aktiviert)
- Deutscher B2B-Kunde (7% reduz. MwSt.):
  - Berechnung: 50,00 € / 1,07 = 46,73 €
  - **Angezeigter Preis: 46,73 €**

### Rundung

Shopify-konforme Rundung (Banker's Rounding / Round Half to Even):
- Auf 2 Dezimalstellen
- Bei genau 0,5 wird zur nächsten geraden Zahl gerundet

## Testing

### Testfall 1: B2B-Kunde aus Deutschland

**Setup:**
1. Company Location mit `alpenpwr.taxexempt = true`
2. Produkt mit `alpenpwr.reduced = false` (regulär, z.B. Shaker)
3. Preis: 100,00 €

**Erwartetes Ergebnis:**
- 100,00 € / 1,19 = **84,03 €**

### Testfall 2: Produkt mit reduziertem Steuersatz

**Setup:**
1. Company Location mit `alpenpwr.taxexempt = true`
2. Produkt mit `alpenpwr.reduced = true` (reduziert, z.B. Protein)
3. Preis: 100,00 €
4. Französischer B2B-Kunde

**Erwartetes Ergebnis:**
- 100,00 € / 1,10 = **90,91 €**

### Testfall 3: Österreichischer B2B-Kunde

**Setup:**
1. Company Location mit `alpenpwr.taxexempt = true`
2. Land: Österreich

**Erwartetes Ergebnis:**
- **KEINE Preisänderung** - Bruttopreise werden angezeigt

## Troubleshooting

### Problem: Preise ändern sich nicht

**Prüfliste:**

1. ✅ **Shop Metafeld gesetzt?**
   - Shopify Admin → Einstellungen → Custom Data → Shops
   - Metafeld `alpenpwr.steuersaetze` muss das JSON-Array enthalten

2. ✅ **Product Metafeld gesetzt?**
   - Produkt → Metafelder → `alpenpwr.reduced` muss auf true oder false gesetzt sein

3. ✅ **Company Location korrekt?**
   - Company Location → Metafelder → `alpenpwr.taxexempt` = true
   - Kunde ist NICHT aus Österreich

4. ✅ **Als B2B-Kunde eingeloggt?**
   - Function läuft nur für eingeloggte B2B-Kunden

5. ✅ **App deployed?**
   ```bash
   shopify app info
   ```

### Problem: Falsche Preise

**Mögliche Ursachen:**

1. **Falsches JSON-Format** im Shop Metafeld
   - Prüfe, dass das JSON genau dem Format entspricht
   - Keine Leerzeichen, korrekte Anführungszeichen

2. **Falscher Steuersatz-Typ** beim Produkt
   - `alpenpwr.reduced = false` → standard-rate
   - `alpenpwr.reduced = true` → reduced-rate

3. **Bruttopreis falsch eingegeben**
   - Der Preis muss INKLUSIVE österreichischer MwSt. sein

## JSON-Format Referenz

Das Shop Metafeld `alpenpwr.steuersaetze` muss **exakt** diesem Format folgen:

```json
[
  {
    "country": "DE",
    "standard-rate": 19,
    "reduced-rate": 7
  },
  {
    "country": "FR",
    "standard-rate": 20,
    "reduced-rate": 10
  }
  ...
]
```

**Wichtig:**
- Array mit eckigen Klammern `[]`
- Jedes Land ist ein Objekt mit `country`, `standard-rate`, `reduced-rate`
- Ländercodes in Anführungszeichen
- Steuersätze als Zahlen (ohne Anführungszeichen)
- Dezimalzahlen mit Punkt (13.5, nicht 13,5)

## Support

Bei Problemen:

1. Prüfe die [DEBUGGING.md](DEBUGGING.md)
2. Verifiziere alle Metafeld-Definitionen
3. Stelle sicher, dass die App deployed ist
4. Teste mit verschiedenen Kunden/Ländern

## Changelog

### Version 2.0.0 (2025-11-30)
- Vereinfachte Architektur
- Shop Metafeld statt Metaobjekt
- Product Boolean statt Metaobjekt-Referenz
- Verbesserte Performance
- Einfachere Verwaltung der Steuersätze
