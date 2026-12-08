// Smoke-test all layered dolls and the mantou head contour.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('', { runScripts: 'outside-only' });
for (const name of ['parts-race', 'class-fighter', 'class-wizard', 'doll']) {
  dom.window.eval(fs.readFileSync(path.join(__dirname, `${name}.js`), 'utf8'));
}
for (const race of Object.keys(dom.window.RACES)) {
  for (const cls of Object.keys(dom.window.CLASSES)) {
    const svg = dom.window.renderDoll(race, cls);
    const doc = new dom.window.DOMParser().parseFromString(svg, 'image/svg+xml');
    assert.equal(doc.querySelector('parsererror'), null, `${race}/${cls}: SVG parses`);
    assert.equal(doc.querySelector('svg').getAttribute('role'), 'img');
    assert.equal(doc.querySelectorAll('path[d^="M40 126 C40 64"]').length, 2,
      `${race}/${cls}: bun head and inset stitching`);
    if (race === 'tiefling') {
      assert.equal(doc.querySelectorAll('ellipse[cx="80"][cy="49"]').length, 2,
        `${race}/${cls}: horn opening and stitches`);
    }
  }
}
console.log('PASS: 6 SVG combinations, bun heads and horn openings');
