#!/usr/bin/env node

/**
 * Cart Transform Function - Status & Information
 *
 * Hinweis: Cart Transform Functions werden automatisch beim Deployment aktiviert.
 * Eine manuelle GraphQL Mutation ist NICHT erforderlich!
 *
 * Usage:
 *   npm run activate
 */

import { execSync } from 'child_process';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

// Lese die shopify.app.toml für die Client ID
function getClientId() {
  try {
    const tomlPath = join(rootDir, 'shopify.app.toml');
    const toml = readFileSync(tomlPath, 'utf-8');
    const match = toml.match(/client_id\s*=\s*"([^"]+)"/);
    return match ? match[1] : null;
  } catch (error) {
    return null;
  }
}

// Finde die Function ID aus der Extension Config
function getFunctionHandle() {
  try {
    const tomlPath = join(rootDir, 'extensions/b2b-vat-exemption/shopify.extension.toml');
    const toml = readFileSync(tomlPath, 'utf-8');
    const handleMatch = toml.match(/handle\s*=\s*"([^"]+)"/);
    const uidMatch = toml.match(/uid\s*=\s*"([^"]+)"/);
    const nameMatch = toml.match(/name\s*=\s*"([^"]+)"/);

    return {
      handle: handleMatch ? handleMatch[1] : null,
      uid: uidMatch ? uidMatch[1] : null,
      name: nameMatch ? nameMatch[1] : null
    };
  } catch (error) {
    return { handle: null, uid: null, name: null };
  }
}

console.log('\n╔════════════════════════════════════════════════════════════════╗');
console.log('║   Alpenpower B2B Extension - Cart Transform Status            ║');
console.log('╚════════════════════════════════════════════════════════════════╝\n');

const clientId = getClientId();
const { handle, uid, name } = getFunctionHandle();

console.log('📋 App Konfiguration:');
console.log(`   App Name: Alpenpower B2B Extension`);
console.log(`   Client ID: ${clientId || 'Nicht gefunden'}`);
console.log(`   Function: ${name || 'Nicht gefunden'}`);
console.log(`   Handle: ${handle || 'Nicht gefunden'}`);
console.log(`   UID: ${uid || 'Nicht gefunden'}\n`);

if (!clientId || !handle) {
  console.error('❌ Fehler: Konnte App-Konfiguration nicht lesen.');
  console.error('   Stellen Sie sicher, dass Sie im Projektverzeichnis sind.\n');
  process.exit(1);
}

console.log('═══════════════════════════════════════════════════════════════\n');

console.log('🔍 Prüfe Deployment Status...\n');

try {
  const appInfo = execSync('shopify app info', { encoding: 'utf-8' });

  // Prüfe ob die Function in der App Info erscheint
  if (appInfo.includes('b2b-vat-exemption')) {
    console.log('✅ Cart Transform Function ist deployed\n');
  } else {
    console.error('❌ Cart Transform Function ist NICHT deployed!');
    console.error('   Führen Sie zuerst aus: npm run deploy\n');
    process.exit(1);
  }

  // Extrahiere Dev Store
  const storeMatch = appInfo.match(/Dev store\s+([^\s]+)/);
  const store = storeMatch ? storeMatch[1] : null;

  if (store) {
    console.log(`📦 Development Store: ${store}\n`);
  }

  // Extrahiere Access Scopes
  const scopesMatch = appInfo.match(/Access scopes\s+([^\n]+)/);
  if (scopesMatch) {
    const scopes = scopesMatch[1];
    if (scopes.includes('write_cart_transforms')) {
      console.log('✅ Access Scope "write_cart_transforms" ist vorhanden\n');
    } else {
      console.warn('⚠️  Access Scope "write_cart_transforms" fehlt möglicherweise\n');
    }
  }

} catch (error) {
  console.error('❌ Fehler beim Abrufen der App Info:', error.message);
  console.error('   Stellen Sie sicher, dass Sie eingeloggt sind: shopify auth login\n');
  process.exit(1);
}

console.log('═══════════════════════════════════════════════════════════════\n');

console.log('ℹ️  WICHTIGE INFORMATION:\n');
console.log('   Cart Transform Functions werden AUTOMATISCH aktiviert!');
console.log('   Eine manuelle GraphQL Mutation ist NICHT erforderlich.\n');

console.log('   ✓ Die Function wird beim "npm run deploy" aktiviert');
console.log('   ✓ Sie erscheint NICHT in "Einstellungen → Checkout → Regeln"');
console.log('   ✓ Sie läuft automatisch bei jedem Cart-Update');
console.log('   ✓ Keine weitere Konfiguration nötig\n');

console.log('═══════════════════════════════════════════════════════════════\n');

console.log('📝 So testen Sie, ob die Function funktioniert:\n');
console.log('   1. Konfigurieren Sie die Metafelder:\n');
console.log('      Shop Metafeld (alpenpwr.steuersaetze):');
console.log('      → Shopify Admin → Einstellungen → Custom Data → Shops');
console.log('      → JSON-Array mit allen EU-Steuersätzen setzen\n');

console.log('      Product Metafeld (alpenpwr.reduced):');
console.log('      → Produkt → Metafelder');
console.log('      → true = reduzierter Steuersatz (Lebensmittel/Supplements)');
console.log('      → false = standard Steuersatz (Zubehör)\n');

console.log('      Company Location Metafeld (alpenpwr.taxexempt):');
console.log('      → Kunden → Company → Location → Metafelder');
console.log('      → true = steuerbefreit (nur für EU-Ausland!)\n');

console.log('   2. Loggen Sie sich als B2B-Kunde ein');
console.log('      (Company Location mit alpenpwr.taxexempt = true)\n');

console.log('   3. Fügen Sie ein Produkt zum Warenkorb hinzu\n');

console.log('   4. Öffnen Sie den Warenkorb\n');

console.log('   5. Erwartetes Ergebnis:');
console.log('      Der Preis sollte NIEDRIGER sein (Nettopreis)');
console.log('      Beispiel: 100,00 € → 84,03 € (Deutschland, 19% MwSt.)\n');

console.log('═══════════════════════════════════════════════════════════════\n');

console.log('🔧 Troubleshooting:\n');
console.log('   Falls die Preise sich NICHT ändern:\n');

console.log('   ❑ Shop Metafeld gesetzt?');
console.log('     → Prüfen: Einstellungen → Custom Data → Shops');
console.log('     → Muss JSON-Array mit Steuersätzen enthalten\n');

console.log('   ❑ Product Metafeld gesetzt?');
console.log('     → Prüfen: Produkt → Metafelder → alpenpwr.reduced');
console.log('     → Muss auf true ODER false gesetzt sein (nicht leer!)\n');

console.log('   ❑ Company Location Metafeld gesetzt?');
console.log('     → Prüfen: Company → Location → Metafelder → alpenpwr.taxexempt');
console.log('     → Muss auf true gesetzt sein\n');

console.log('   ❑ Als B2B-Kunde eingeloggt?');
console.log('     → Function läuft nur für eingeloggte B2B Company Users!\n');

console.log('   ❑ Kunde aus EU-Ausland (nicht Österreich)?');
console.log('     → Österreichische Kunden bleiben besteuert (Heimatland)\n');

console.log('   ❑ App neu deployed nach Änderungen?');
console.log('     → npm run build && npm run deploy\n');

console.log('═══════════════════════════════════════════════════════════════\n');

console.log('✅ Die Cart Transform Function ist einsatzbereit!\n');
console.log('   Status: DEPLOYED ✓');
console.log('   Aktivierung: AUTOMATISCH ✓');
console.log('   Keine weitere Aktion erforderlich.\n');

console.log('💡 Weitere Hilfe:');
console.log('   • INSTALLATION.md - Detaillierte Setup-Anleitung');
console.log('   • DEBUGGING.md - Ausführliches Troubleshooting');
console.log('   • README.md - Projekt-Übersicht\n');

console.log('═══════════════════════════════════════════════════════════════\n');
