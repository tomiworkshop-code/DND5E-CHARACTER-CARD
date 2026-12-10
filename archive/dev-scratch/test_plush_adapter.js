// Plush doll adapter + icon set: every race/class renders; record -> look mapping
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const ROOT = path.join(__dirname, '../../shared/plush');
const dom = new JSDOM('', { runScripts: 'outside-only' });
const W = dom.window;
['parts-race-extras', 'parts-race-forms', 'parts-race-feats', 'parts-race', 'parts-race-more', 'parts-race-dataset',
  'parts-race-subs', 'parts-race-subs-3', 'parts-race-subs-4', 'parts-race-subs-5', 'parts-race-subs-6', 'parts-race-subs-7',
  'parts-race-subs-8', 'parts-race-subs-9', 'parts-race-subs-10', 'parts-race-subs-2',
  'class-fighter', 'subs-fighter', 'class-wizard', 'class-rogue', 'subs-rogue', 'class-artificer', 'subs-artificer', 'class-barbarian', 'subs-barbarian',
  'class-bard', 'subs-bard', 'class-cleric', 'subs-cleric', 'class-druid', 'subs-druid', 'class-monk', 'subs-monk',
  'class-paladin', 'subs-paladin', 'class-ranger', 'subs-ranger', 'class-sorcerer', 'subs-sorcerer',
  'class-warlock', 'subs-warlock', 'subs-wizard', 'subs-wizard-transform',
  'class-generic', 'doll', 'icons', 'icons-2', 'icons-3', 'subclass-alias', 'adapter'].forEach((f) => W.eval(fs.readFileSync(path.join(ROOT, f + '.js'), 'utf8')));
const parse = (svg) => new W.DOMParser().parseFromString(svg, 'image/svg+xml');
let n = 0;
for (const race of Object.keys(W.RACES)) for (const cls of Object.keys(W.CLASSES)) {
  assert.equal(parse(W.renderDoll(race, cls)).querySelector('parsererror'), null, race + '/' + cls); n++;
}
assert.equal(Object.keys(W.CLASSES).length, 14, '13 classes + adventurer');
for (const k of Object.keys(W.PlushIcons.I)) assert.equal(parse(W.PlushIcons.svg(k)).querySelector('parsererror'), null, 'icon ' + k);
const P = W.PlushDoll;
const ch = { race: '提夫林', classes: [{ name: '奇械師', level: 3 }, { name_en: 'Rogue', level: 7, subclass_en: 'Arcane Trickster' }] };
assert.equal(P.raceId(ch), 'tiefling');
assert.deepEqual(JSON.parse(JSON.stringify(P.build(ch))), [{ id: 'artificer', level: 3, sub: null }, { id: 'rogue', level: 7, sub: 'arcane-trickster' }]);
assert.match(P.dollFor(ch), /盜賊7＋奇械師3|奇械師3＋盜賊7/);
assert.equal(P.raceId({ race: '其他/自訂' }), 'human', 'unknown race falls back');
assert.deepEqual(JSON.parse(JSON.stringify(P.build({ classes: [{ name: '自訂職業' }] }))), [{ id: 'adventurer' }]);
assert.ok(P.dollFor(null).includes('<svg'), 'no character still renders');
assert.equal(P.dollFor(ch), P.dollFor(ch), 'cached');
console.log(`PASS: ${n} race x class dolls, ${Object.keys(W.PlushIcons.I).length} icons, adapter mapping`);
