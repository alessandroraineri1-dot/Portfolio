// Lists every string in the content files that still starts with "TODO:".
import { readFileSync } from 'node:fs';

const load = (name) => JSON.parse(readFileSync(new URL(`../src/content/${name}.json`, import.meta.url), 'utf8'));

function walk(value, prefix, out) {
  if (typeof value === 'string') {
    if (value.trimStart().startsWith('TODO:')) out.push([prefix, value]);
  } else if (Array.isArray(value)) value.forEach((item, i) => walk(item, `${prefix}[${i}]`, out));
  else if (value && typeof value === 'object')
    for (const [key, child] of Object.entries(value)) walk(child, prefix ? `${prefix}.${key}` : key, out);
  return out;
}

for (const lang of ['en', 'it']) {
  const found = walk(load(lang), '', []);
  console.log(`\n${lang}.json: ${found.length} placeholders`);
  for (const [key, value] of found) console.log(`  ${key}\n      ${value}`);
}
