// Validate data/option-summaries.json against data/class-choices.json.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..', '..');
const load = f => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
const choices = load('class-choices.json');
const classes = load('classes.json');
const sums = load('option-summaries.json');
const MAX = 80;
const errs = [];
const ok = s => typeof s === 'string' && s.trim().length > 0;
const counts = { subDesc: 0, subNew: 0, subTotal: 0, options: 0, optionGroups: 0 };

assert(sums._meta && sums.subclasses && sums.options, 'missing top-level keys');
const descOf = (cls, en) => {
  const c = classes.classes.find(x => x.name_en.toLowerCase() === cls);
  const s = c && (c.subclasses || []).find(x => x.name_en === en);
  return s && s.desc_zh;
};
for (const [cls, v] of Object.entries(choices.subclasses)) {
  for (const s of v.list) {
    counts.subTotal++;
    const desc = descOf(cls, s.name_en), mine = sums.subclasses[cls]?.[s.name_en];
    if (ok(desc)) { counts.subDesc++; if (mine) errs.push(`overrides desc_zh: ${cls}/${s.name_en}`); }
    else if (ok(mine)) counts.subNew++;
    else errs.push(`missing subclass summary: ${cls}/${s.name_en}`);
  }
}
for (const [cls, v] of Object.entries(sums.subclasses)) for (const en of Object.keys(v)) {
  if (!choices.subclasses[cls]?.list.some(s => s.name_en === en)) errs.push(`unknown subclass key: ${cls}/${en}`);
}
for (const [cls, groups] of Object.entries(choices.choices)) for (const [key, g] of Object.entries(groups)) {
  if (!Array.isArray(g.options) || !g.options.length) continue;
  counts.optionGroups++;
  for (const o of g.options) {
    counts.options++;
    if (!ok(sums.options[cls]?.[key]?.[o.name_en])) errs.push(`missing option summary: ${cls}.${key}/${o.name_en}`);
  }
}
for (const [cls, groups] of Object.entries(sums.options)) for (const [key, opts] of Object.entries(groups)) {
  const g = choices.choices[cls]?.[key];
  if (!g || !Array.isArray(g.options)) { errs.push(`unknown option group: ${cls}.${key}`); continue; }
  for (const en of Object.keys(opts)) if (!g.options.some(o => o.name_en === en)) errs.push(`unknown option key: ${cls}.${key}/${en}`);
}
const walk = (o, p) => { for (const [k, v] of Object.entries(o)) {
  if (k === '_meta') continue;
  if (typeof v === 'string') { if (!ok(v)) errs.push(`empty: ${p}${k}`); if ([...v].length > MAX) errs.push(`too long (${[...v].length}): ${p}${k}`); }
  else walk(v, `${p}${k}/`);
} };
walk(sums, '');

console.log(JSON.stringify(counts));
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log('PASS test_option_summaries');
