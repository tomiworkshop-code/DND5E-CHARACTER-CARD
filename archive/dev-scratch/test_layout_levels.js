// 回歸：職業與等級頁排版（2026-12-16）— 特性箭頭不外懸蓋徽章；檢視頁不重複顯示頂部「升級」
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..');
const css = fs.readFileSync(path.join(root, 'v2/plush-theme.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'v2/index.html'), 'utf8');
let pass = 0, fail = 0; const ok = (n, c) => { if (c) { pass++; console.log('  ✅ ' + n); } else { fail++; console.log('  ❌ ' + n); } };
ok('不再用 list-style-position: outside', !/\[data-cls-levels\] summary \{ list-style-position: outside/.test(css));
ok('summary list-style:none + flex', /\[data-cls-levels\] summary \{ list-style: none; display: flex/.test(css));
ok('隱藏 webkit 原生三角', /\[data-cls-levels\] summary::-webkit-details-marker \{ display: none; \}/.test(css));
ok('自繪箭頭用 mask（非文字 glyph）', /\[data-cls-levels\] summary::before \{ content: ""/.test(css) && /mask: url\("data:image\/svg\+xml/.test(css));
ok('展開時箭頭轉向', /details\[open\] > summary::before \{ rotate: 0deg; \}/.test(css));
ok('reduced-motion 才加動畫', /prefers-reduced-motion: no-preference\) \{ \[data-cls-levels\] summary::before/.test(css));
ok('頂部升級在職業與等級檢視頁隱藏', /<button v-if="!\(activeModule === 'classes' && !isEditMode\)" data-levelup-top/.test(html));
ok('頁內升一級仍保留', /data-levelup-start @click="openLevelupWizard"/.test(html));
console.log((fail ? 'FAIL' : 'PASS') + ': ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
