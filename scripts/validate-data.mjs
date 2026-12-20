import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasFlag } from 'country-flag-icons';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Load world-atlas numeric IDs
const atlasPath = path.join(rootDir, 'node_modules/world-atlas/countries-50m.json');
const atlas = JSON.parse(fs.readFileSync(atlasPath, 'utf8'));
const atlasIds = new Set(
  atlas.objects.countries.geometries.map((g) => g.id).filter(Boolean)
);

// Parse COUNTRIES from src/data/countries.ts using TypeScript-safe JSON extraction via Node strip types or regex
// Node 22 supports dynamic import with --experimental-strip-types or direct simple eval after stripping type annotations.
const countriesFile = fs.readFileSync(path.join(rootDir, 'src/data/countries.ts'), 'utf8');
const match = countriesFile.match(/export const COUNTRIES: Country\[\] = (\[[\s\S]*?\n\]);/);
if (!match) {
  console.error('❌ Impossible de lire COUNTRIES dans src/data/countries.ts');
  process.exit(1);
}

// Safely evaluate object literal array (our own static data file)
const COUNTRIES = new Function(`return ${match[1]}`)();

const errors = [];
const warnings = [];
const seenIso2 = new Set();
const seenNumeric = new Set();
const continentCounts = {};
const collegeCounts = {};

const VALID_CONTINENTS = new Set([
  'europe',
  'africa',
  'asia',
  'north_america',
  'south_america',
  'oceania',
]);
const VALID_DIFF = new Set(['college', 'lycee', 'expert']);

function checkCoord(lat, lon, label) {
  if (typeof lat !== 'number' || typeof lon !== 'number' || Number.isNaN(lat) || Number.isNaN(lon)) {
    errors.push(`${label}: coordonnées invalides (${lat}, ${lon})`);
    return;
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    errors.push(`${label}: coordonnées hors bornes (${lat}, ${lon})`);
  }
}

for (const c of COUNTRIES) {
  const tag = `${c.name || '?'} (${c.iso2 || '?'}/${c.numericId || '?'})`;

  if (!c.iso2 || seenIso2.has(c.iso2)) {
    errors.push(`${tag}: iso2 manquant ou dupliqué`);
  }
  seenIso2.add(c.iso2);

  if (!c.numericId || seenNumeric.has(c.numericId)) {
    errors.push(`${tag}: numericId manquant ou dupliqué`);
  }
  seenNumeric.add(c.numericId);

  if (!atlasIds.has(c.numericId)) {
    errors.push(`${tag}: numericId "${c.numericId}" absent de world-atlas/countries-50m.json`);
  }

  if (!hasFlag(c.iso2)) {
    errors.push(`${tag}: drapeau SVG absent de country-flag-icons pour "${c.iso2}"`);
  }

  if (!VALID_CONTINENTS.has(c.continent)) {
    errors.push(`${tag}: continent invalide "${c.continent}"`);
  }

  if (!VALID_DIFF.has(c.difficulty)) {
    errors.push(`${tag}: difficulté invalide "${c.difficulty}"`);
  }

  if (!c.name || !c.name.trim()) errors.push(`${tag}: nom français manquant`);
  if (!c.capital?.name || !c.capital.name.trim()) errors.push(`${tag}: nom de capitale manquant`);
  if (!c.fact || c.fact.trim().length < 20) errors.push(`${tag}: anecdote manquante ou trop courte`);

  checkCoord(c.capital?.lat, c.capital?.lon, `${tag} capitale ${c.capital?.name}`);
  checkCoord(c.focusCoord?.[1], c.focusCoord?.[0], `${tag} focusCoord`);

  for (const city of c.cities || []) {
    if (!city.name || !city.name.trim()) errors.push(`${tag}: ville sans nom`);
    if (!VALID_DIFF.has(city.difficulty)) errors.push(`${tag}: ville ${city.name} difficulté invalide`);
    checkCoord(city.lat, city.lon, `${tag} ville ${city.name}`);
  }

  continentCounts[c.continent] = (continentCounts[c.continent] || 0) + 1;
  if (c.difficulty === 'college') {
    collegeCounts[c.continent] = (collegeCounts[c.continent] || 0) + 1;
  }
}

for (const cont of VALID_CONTINENTS) {
  const total = continentCounts[cont] || 0;
  const col = collegeCounts[cont] || 0;
  if (col < 5) {
    errors.push(`Continent "${cont}": seulement ${col} pays "college" (minimum requis : 5)`);
  }
  if (total < 10) {
    warnings.push(`Continent "${cont}": ${total} pays au total`);
  }
}

console.log(`📊 Total pays vérifiés : ${COUNTRIES.length}`);
console.log('🌍 Répartition par continent (total / collège) :');
for (const cont of VALID_CONTINENTS) {
  console.log(`   - ${cont}: ${continentCounts[cont] || 0} / ${collegeCounts[cont] || 0}`);
}

const totalCities = COUNTRIES.reduce((acc, c) => acc + (c.cities?.length || 0), 0);
console.log(`🏙️  Grandes villes supplémentaires : ${totalCities}`);

if (warnings.length) {
  console.warn('⚠️  Avertissements :\n' + warnings.map((w) => '   - ' + w).join('\n'));
}

if (errors.length) {
  console.error(`❌ ${errors.length} erreur(s) détectée(s) :\n` + errors.map((e) => '   - ' + e).join('\n'));
  process.exit(1);
}

console.log('✅ Validation réussie : 0 erreur !');
