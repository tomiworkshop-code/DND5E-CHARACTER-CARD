// Smoke-test layered dolls, bun head and multiclass look selection.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('', { runScripts: 'outside-only' });
const files = ['parts-race', 'class-fighter', 'class-wizard', 'class-rogue', 'class-artificer', 'doll'];
for (const f of files) dom.window.eval(fs.readFileSync(path.join(__dirname, `${f}.js`), 'utf8'));
const W = dom.window;
const parse = (svg) => new W.DOMParser().parseFromString(svg, 'image/svg+xml');
let n = 0;
for (const race of Object.keys(W.RACES)) {
  for (const cls of Object.keys(W.CLASSES)) {
    assert.equal(typeof W.CLASSES[cls].accessory, 'function', `${cls}: accessory`);
    const doc = parse(W.renderDoll(race, cls));
    assert.equal(doc.querySelector('parsererror'), null, `${race}/${cls}: SVG parses`);
    assert.equal(doc.querySelectorAll(`path[d="${W.DOLL_HEAD}"]`).length, 2, `${race}/${cls}: head`);
    const grommets = doc.querySelectorAll('ellipse[cx="80"][cy="49"]').length;
    const covers = W.CLASSES[cls].hatCovers !== false;
    assert.equal(grommets, race === 'tiefling' && covers ? 2 : 0, `${race}/${cls}: horn openings`);
    n++;
  }
}
// Main look: highest level, ties keep listed order; max two accessories
const pick = (b) => { const p = W.pickLook(b); return [p.main.id, p.extras.map((e) => e.id).join(',')]; };
assert.deepEqual(pick([{ id: 'artificer', level: 3 }, { id: 'rogue', level: 7 }]), ['rogue', 'artificer']);
assert.deepEqual(pick([{ id: 'wizard', level: 3 }, { id: 'fighter', level: 3 }]), ['wizard', 'fighter']);
assert.equal(W.pickLook([1, 2, 3, 4].map((l, i) => ({ id: Object.keys(W.CLASSES)[i], level: l }))).extras.length, 2);
const multi = parse(W.renderDoll('human', [{ id: 'rogue', level: 7, sub: 'arcane-trickster' }, { id: 'artificer', level: 3 }]));
assert.equal(multi.querySelectorAll('g.acc').length, 1, 'one hip accessory');
assert.match(multi.querySelector('svg').getAttribute('aria-label'), /盜賊7＋奇械師3/);
assert.ok(multi.querySelector('[fill="#cfeee6"]'), 'arcane trickster mage hand');
console.log(`PASS: ${n} single-class SVGs, multiclass look and accessories`);
