// Measures WCAG contrast for the color tokens in src/styles/tokens.css, in both themes.
// Text pairs must reach 4.5:1 (AA). Line-only pairs must reach 3:1.
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const tokens = Object.fromEntries([...css.matchAll(/--([ld])-([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [`${m[1]}-${m[2]}`, m[3]]));

const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const pairs = [
  ['ink', 'paper', 4.5, 'body text'],
  ['ink', 'paper-2', 4.5, 'text on quiet fill'],
  ['ink-2', 'paper', 4.5, 'secondary text'],
  ['ink-2', 'paper-2', 4.5, 'secondary text on quiet fill'],
  ['signal', 'paper', 4.5, 'links and active states'],
  ['signal', 'paper-2', 4.5, 'links on quiet fill'],
  ['clay-text', 'paper', 4.5, 'annotation text'],
  ['clay-text', 'paper-2', 4.5, 'annotation text on quiet fill'],
  ['clay', 'paper', 3, 'dimension lines (no text)'],
  ['on-signal', 'signal', 4.5, 'text on the signal-blue surface'],
  ['pass-ink', 'pass-face', 4.5, 'badge text on inverted badge face'],
];

let failed = 0;
for (const [theme, name] of [['l', 'Light'], ['d', 'Dark']]) {
  console.log(`\n${name} theme`);
  for (const [fg, bg, min, use] of pairs) {
    const value = ratio(tokens[`${theme}-${fg}`], tokens[`${theme}-${bg}`]);
    const ok = value >= min;
    if (!ok) failed++;
    console.log(`  ${ok ? 'pass' : 'FAIL'}  ${value.toFixed(2)}:1  (min ${min})  ${fg} on ${bg}: ${use}`);
  }
}
process.exit(failed ? 1 : 0);
