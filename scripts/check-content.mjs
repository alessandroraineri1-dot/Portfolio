// Fails the build when en.json and it.json do not have identical keys.
import { readFileSync } from 'node:fs';

const load = (name) => JSON.parse(readFileSync(new URL(`../src/content/${name}.json`, import.meta.url), 'utf8'));

function keys(value, prefix = '') {
  if (Array.isArray(value)) return value.flatMap((item, i) => keys(item, `${prefix}[${i}]`));
  if (value && typeof value === 'object')
    return Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key));
  return [prefix];
}

const en = new Set(keys(load('en')));
const it = new Set(keys(load('it')));
const missingInIt = [...en].filter((key) => !it.has(key));
const missingInEn = [...it].filter((key) => !en.has(key));

if (missingInIt.length || missingInEn.length) {
  if (missingInIt.length) console.error('Missing in it.json:\n  ' + missingInIt.join('\n  '));
  if (missingInEn.length) console.error('Missing in en.json:\n  ' + missingInEn.join('\n  '));
  process.exit(1);
}
console.log(`Content check passed: ${en.size} keys in both languages.`);
