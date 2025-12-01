# Debugging Guide - B2B VAT Exemption Function

## Warum die Function möglicherweise nicht funktioniert

Es gibt mehrere häufige Ursachen, warum die Cart Transform Function keine Preise ändert:

### 1. Metafelder sind nicht korrekt angelegt

**Prüfen Sie:**

#### A) Metaobjekt "Steuersätze" existiert?
1. Shopify Admin → Einstellungen → Custom Data → Metaobjekte
2. Suchen Sie nach "Steuersätze" (Handle: `steuersaetze`)
3. Es sollten **2 Einträge** vorhanden sein:
   - "Regulärer Steuersatz" (Handle: `standard-rate`)
   - "Reduzierter Steuersatz" (Handle: `reduced-rate`)

#### B) Product Metafeld-Definition existiert?
1. Shopify Admin → Einstellungen → Custom Data → Produkte
2. Suchen Sie nach einem Metafeld mit:
   - Namespace: `custom`
   - Key: `steuersatz`
   - Typ: Metaobjekt → Steuersätze

#### C) Company Location Metafeld-Definition existiert?
1. Shopify Admin → Einstellungen → Custom Data → Company locations
2. Suchen Sie nach einem Metafeld mit:
   - Namespace: `alpenpwr`
   - Key: `taxexempt`
   - Typ: Boolean (Wahrheitswert)

### 2. Produkte haben keine Steuersatz-Referenz

**Prüfen Sie:**

1. Öffnen Sie ein Testprodukt im Shopify Admin
2. Scrollen Sie zu **Metafelder**
3. Prüfen Sie, ob das Feld "Steuersatz" **gesetzt** ist
4. Es sollte entweder auf "Regulärer Steuersatz" oder "Reduzierter Steuersatz" verweisen

**Wichtig:** Wenn das Metafeld nicht gesetzt ist, kann die Function den Steuersatz nicht ermitteln!

### 3. B2B-Kunde ist nicht korrekt konfiguriert

**Prüfen Sie:**

1. Shopify Admin → Kunden → [Company auswählen]
2. Wählen Sie den **Company Location**
3. Scrollen Sie zu **Metafelder**
4. Prüfen Sie:
   - **Tax Exempt** ist auf `true` gesetzt (aktiviert)
   - Der Kunde ist **NICHT** aus Österreich

**Wichtig:**
- Österreichische Kunden werden NICHT steuerbefreit (Heimatland)
- Das Metafeld muss **exakt** `true` sein (nicht "True", "TRUE" oder "1")

### 4. Sie sind nicht als B2B-Kunde eingeloggt

**Die Function läuft nur für eingeloggte B2B-Kunden!**

- Gäste und normale B2C-Kunden sehen **immer Bruttopreise**
- Sie müssen als **B2B Company User** eingeloggt sein

### 5. Die Function wurde nicht deployed

**Prüfen Sie:**

```bash
shopify app info
```

Sollte zeigen:
- Dev store: [Ihr Store Name]
- function: b2b-vat-exemption

Wenn nicht deployed:
```bash
npm run deploy
```

## Debug-Logs aktivieren

Die aktuelle Version enthält ausführliche Debug-Logs. Um sie anzuzeigen:

```bash
shopify app function logs
```

### Was Sie in den Logs sehen sollten:

```
BuyerIdentity present: true
PurchasingCompany present: true
Company: "Test Company"
Location: "Hauptsitz"
Metafield present: true
Metafield value: true
Is tax exempt: true
Country code: DE
Processing 2 cart lines
Processing line: gid://shopify/CartLine/...
Current price string: 100.00
Current price parsed: 100.0
Product ID: gid://shopify/Product/...
Tax rate JSON: {"AT":20,"DE":19,"FR":20,...}
Parsed tax rate: 19%
Net price calculated: 84.03 (from 100.0)
Created 2 operations
```

### Häufige Log-Muster und was sie bedeuten:

#### Problem: "BuyerIdentity present: false"
**Ursache:** Benutzer ist nicht eingeloggt oder kein B2B-Kunde
**Lösung:** Als B2B Company User einloggen

#### Problem: "PurchasingCompany present: false"
**Ursache:** Kunde ist kein B2B-Kunde oder nicht als Company-Mitglied eingeloggt
**Lösung:** Stellen Sie sicher, dass der Kunde einer Company zugeordnet ist

#### Problem: "Metafield present: false"
**Ursache:** Das Metafeld `alpenpwr.taxexempt` wurde nicht gefunden
**Lösung:**
1. Prüfen Sie, ob die Metafeld-Definition existiert
2. Prüfen Sie, ob das Metafeld beim Company Location gesetzt ist

#### Problem: "Product metafield is None"
**Ursache:** Das Produkt hat kein `custom.steuersatz` Metafeld gesetzt
**Lösung:** Setzen Sie das Steuersatz-Metafeld beim Produkt

#### Problem: "Created 0 operations"
**Ursache:** Alle Cart Lines wurden herausgefiltert
**Lösung:** Prüfen Sie die Logs der einzelnen Lines, um zu sehen, wo das Problem liegt

## Schnelltest-Szenario

### Minimaler Test-Setup:

1. **Erstellen Sie ein Metaobjekt "Steuersätze":**
   - Name: Testrate
   - Handle: `test-rate`
   - JSON: `{"AT":20,"DE":19}`

2. **Erstellen Sie ein Testprodukt:**
   - Preis: 100,00 € (Bruttopreis inkl. 20% österr. MwSt.)
   - Metafeld "Steuersatz": Setzen auf "Testrate"

3. **Erstellen Sie einen Test-B2B-Kunden:**
   - Company: "Test GmbH"
   - Location: "Berlin, Deutschland"
   - Metafeld `alpenpwr.taxexempt`: `true`

4. **Testen:**
   - Loggen Sie sich als B2B-Kunde ein
   - Fügen Sie das Testprodukt zum Warenkorb hinzu
   - **Erwarteter Preis:** 84,03 € (100 / 1,19)

## Function Status prüfen

### Ist die Function aktiv?

Die Cart Transform Function ist automatisch aktiv, sobald sie deployed ist. Sie erscheint **NICHT** in den Checkout-Customizations.

Um zu prüfen, ob sie läuft:

```bash
# Logs in Echtzeit anzeigen
shopify app function logs --tail

# Dann im Browser: Warenkorb aktualisieren
```

Sie sollten sofort Log-Einträge sehen, wenn die Function ausgeführt wird.

## Häufige Probleme und Lösungen

### Problem: "Ich sehe keine Logs"

**Mögliche Ursachen:**
1. Function wurde nicht deployed
2. Function läuft nicht (weil Bedingungen nicht erfüllt sind)
3. Sie schauen auf den falschen Store

**Lösung:**
```bash
# Prüfen Sie die korrekte App-Konfiguration
shopify app info

# Stellen Sie sicher, dass Sie auf dem richtigen Store sind
# Dann deployen Sie neu
npm run deploy
```

### Problem: "Metafeld-Typ nicht kompatibel"

Wenn Sie bereits ein Metafeld mit dem gleichen Namespace/Key aber einem anderen Typ angelegt haben:

**Lösung:**
1. Löschen Sie die alte Metafeld-Definition
2. Erstellen Sie sie neu mit dem korrekten Typ
3. Setzen Sie die Werte erneut

### Problem: "JSON-Parsing schlägt fehl"

Das Metafeld muss **exakt** dieses Format haben:

```json
{"AT":20,"DE":19,"FR":20,"IT":22,"ES":21}
```

**Wichtig:**
- Keine Leerzeichen nach den Doppelpunkten
- Ländercodes in Anführungszeichen
- Zahlen ohne Anführungszeichen
- Dezimalzahlen mit Punkt (13.5, nicht 13,5)

### Problem: "Preise ändern sich, aber falsch"

**Prüfen Sie:**
1. Ist der Bruttopreis korrekt eingegeben?
2. Stimmt der Steuersatz im JSON?
3. Ist der Ländercode korrekt?

**Beispiel-Rechnung zur Verifikation:**
```
Bruttopreis: 100,00 €
Steuersatz DE: 19%
Berechnung: 100 / 1,19 = 84,03 €
```

## Support-Informationen sammeln

Wenn das Problem weiterhin besteht, sammeln Sie diese Informationen:

1. **Function Logs:**
   ```bash
   shopify app function logs > function-logs.txt
   ```

2. **App-Konfiguration:**
   ```bash
   shopify app info > app-info.txt
   ```

3. **Screenshot der Metafeld-Definitionen** (Custom Data Settings)

4. **Screenshot des Company Location Metafelds** beim Testkunden

5. **Screenshot des Product Metafelds** beim Testprodukt

6. **Beschreibung:**
   - Welcher Kunde (Land)?
   - Welches Produkt (Preis)?
   - Erwarteter vs. tatsächlicher Preis?

## Next Steps

Nach dem Deployment der Debug-Version:

1. **Logs öffnen:**
   ```bash
   shopify app function logs --tail
   ```

2. **Test durchführen:**
   - Als B2B-Kunde einloggen
   - Produkt in den Warenkorb legen
   - Warenkorb öffnen

3. **Logs analysieren:**
   - Wo stoppt der Flow?
   - Welche Bedingung schlägt fehl?

4. **Problem beheben** basierend auf den Log-Meldungen
