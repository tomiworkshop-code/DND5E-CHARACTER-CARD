/* 冒險者之書：布偶頭像「13 職業專屬服裝」（第二階段 A）＋「子職業細節 B1／B2」（第二階段 B 兩批）。
 * 執行（cwd = repo 根）：
 *   NODE_PATH=/home/node/.openclaw/workspace/agent-color/node_modules node archive/dev-scratch/test_plush_classes.js
 * 這份測試在「9 個職業仍是 class-generic 單色布衣」時應失敗，補上專屬服裝後全綠。
 * 範圍：shared/plush/class-*.js 圖層 → renderDoll 組合 → 種族相容（角穿帽／魚尾／馬身）→ 兼職規則。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { JSDOM } = require('jsdom');

const REPO = path.join(__dirname, '../..');
const PLUSH = path.join(REPO, 'shared/plush');

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✅ ' + name); }
  else { fail++; fails.push(name); console.log('  ❌ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra).slice(0, 400) : '')); }
  return !!cond;
}
function group(n) { console.log('— ' + n); }

const SUBS = ['parts-race-subs', 'parts-race-subs-3', 'parts-race-subs-4', 'parts-race-subs-5', 'parts-race-subs-6',
  'parts-race-subs-7', 'parts-race-subs-8', 'parts-race-subs-9', 'parts-race-subs-10', 'parts-race-subs-2'];
const NEW9 = ['barbarian', 'bard', 'cleric', 'druid', 'monk', 'paladin', 'ranger', 'sorcerer', 'warlock'];
const OLD4 = ['fighter', 'wizard', 'rogue', 'artificer'];
// Subclass files load right after their class file (same order as index.html / service-worker).
// B1 = first batch; B2 = this batch (wizard is two files, wizard-transform last).
const B1 = ['fighter', 'artificer', 'barbarian', 'bard', 'cleric', 'druid', 'monk'];
const B2 = ['rogue', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard'];
const withSubs = (c) => !B1.includes(c) && !B2.includes(c) ? ['class-' + c]
  : ['class-' + c, 'subs-' + c, ...(c === 'wizard' ? ['subs-wizard-transform'] : [])];
const PLUSH_FILES = ['parts-race-extras', 'parts-race-forms', 'parts-race-feats', 'parts-race', 'parts-race-more', 'parts-race-dataset', ...SUBS,
  ...OLD4.flatMap(withSubs), ...NEW9.flatMap(withSubs), 'class-generic',
  'doll', 'icons', 'icons-2', 'icons-3', 'subclass-alias', 'adapter'];

group('0. 新職業檔齊備（與 index.html／service-worker 同一順序）');
const missing = PLUSH_FILES.filter((f) => !fs.existsSync(path.join(PLUSH, f + '.js')));
ok('9 個新職業檔都存在', NEW9.every((c) => !missing.includes('class-' + c)), missing);
if (missing.length) { console.log('SKIP: 缺少 ' + missing.join(', ')); console.log('FAIL: ' + fail); process.exit(1); }

const dom = new JSDOM('', { runScripts: 'outside-only' });
const W = dom.window;
for (const f of PLUSH_FILES) W.eval(fs.readFileSync(path.join(PLUSH, f + '.js'), 'utf8'));
const parse = (svg) => new W.DOMParser().parseFromString(svg, 'image/svg+xml');
const C = W.CLASSES;

group('1. 9 個職業都有專屬圖層（非 generic）');
for (const id of NEW9) {
  const c = C[id];
  ok(`${id} 存在且非 generic`, !!c && !c.generic && typeof c.outfit === 'function', c && c.generic);
  ok(`${id} 有可渲染的 prop`, !!c && /<(path|rect|circle|ellipse|g)/.test(c.prop(W.RACES.human)));
  ok(`${id} 有 accessory 且約 40x40`, !!c && /<(path|rect|circle|ellipse|g)/.test(c.accessory(W.RACES.human)));
  ok(`${id} 保留 subs:{} 供 B 部分擴充`, !!c && !!c.subs && typeof c.subs === 'object');
}
ok('13 個職業 + 冒險者共 14 個', Object.keys(C).length === 14, Object.keys(C).length);
ok('B1 子職業檔齊備（7 個 subs-*.js）', B1.every((c) => fs.existsSync(path.join(PLUSH, 'subs-' + c + '.js'))), B1);
ok('class-generic 仍提供冒險者', !!C.adventurer && C.adventurer.generic === true);

group('2. 去色彩後 outfit+hat+prop 兩兩可辨（13 職業）');
const strip = (s) => s.replace(/#[0-9a-fA-F]{3,8}\b/g, '#C').replace(/\s+/g, ' ');
const ALL13 = [...OLD4, ...NEW9, 'adventurer'];
const sig = (id) => strip(C[id].outfit({}) + C[id].hat({}) + C[id].prop({}));
const seen = new Map(); const clash = [];
for (const id of ALL13) {
  const k = sig(id);
  if (seen.has(k)) clash.push(seen.get(k) + '≡' + id); else seen.set(k, id);
}
ok('13 組合職業兩兩不同（換色不算不同）', clash.length === 0, clash);
ok('沒有職業的 outfit+hat+prop 為空', ALL13.every((id) => sig(id).trim().length > 0));

group('3. 每職業 × 全部種族（含子種）SVG 合法、無 undefined/NaN');
const allRaces = Object.keys(W.RACES);
const variantsOf = (rid) => Object.keys((W.RACES[rid] && W.RACES[rid].variants) || {});
let count = 0; const bad = [];
for (const rid of allRaces) for (const v of [null, ...variantsOf(rid)]) for (const cls of ALL13) {
  const svg = W.renderDoll(rid, cls, v || undefined);
  count++;
  const tag = rid + ':' + (v || '-') + '/' + cls;
  if (/undefined|NaN|\[object Object\]/.test(svg)) { bad.push(tag + ' (raw)'); continue; }
  const doc = parse(svg);
  if (doc.querySelector('parsererror')) { bad.push(tag + ' (parse)'); continue; }
  if (!/class="outfit"/.test(svg)) bad.push(tag + ' (no outfit)');
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}]/u.test(svg)) bad.push(tag + ' (emoji)');
}
ok(`${count} 組種族×子種×13 職業全部合法`, bad.length === 0, bad.slice(0, 8));

group('4. 角類種族戴帶帽職業仍有角（帽子不吞角）');
const HORNED = ['tiefling', 'dragonborn', 'satyr', 'minotaur', 'kobold'];
const HAT9 = NEW9.filter((c) => C[c].hat({}) && C[c].hatCovers !== false);
const noHorn = [];
for (const rid of HORNED) {
  const base = W.RACES[rid];
  if (!base || typeof base.horns !== 'function') continue;
  for (const cls of HAT9) {
    const svg = W.renderDoll(rid, cls, rid === 'tiefling' ? 'asmodeus' : undefined);
    const grommet = /<ellipse cx="(6[0-9]|7[0-9]|8[0-9]|9[0-9]|1[0-4][0-9])" cy="(4[0-9]|5[0-9]|6[0-9])"/.test(svg);
    const horn = /<path d="M\d+ \d+ (Q|C)[^"]*(Z M| Z)/.test(svg);
    if (!(grommet || horn)) noHorn.push(rid + '/' + cls);
  }
}
ok(`${HAT9.length} 頂帶帽職業 × 角類種族都見角`, noHorn.length === 0, noHorn);

group('5. 特殊身形：職業下身不蓋魚尾／馬身／蛇尾');
const fishTail = (s) => /M58 200 C58 214 70 220 86 222/.test(s);
const horse = (s) => /M62 184 Q50 198 32 206/.test(s);
const badLower = [];
for (const rid of ['merfolk', 'siren', 'centaur', 'naga']) {
  for (const cls of ALL13) {
    const svg = W.renderDoll(rid, cls);
    if (rid === 'merfolk' || rid === 'siren') { if (!fishTail(svg)) badLower.push(rid + '/' + cls + ' (fish)'); }
    else if (rid === 'centaur') { if (!horse(svg)) badLower.push(rid + '/' + cls + ' (horse)'); }
    else if (!/M66 200 Q56 238 92 246/.test(svg)) badLower.push(rid + '/' + cls + ' (serpent)');
  }
}
ok('人魚／半人馬／納迦 × 13 職業都保留下身形', badLower.length === 0, badLower.slice(0, 6));

group('6. 兼職：主造型＝最高級（同級先列）、其餘最多 2 個腰間配飾');
const accCount = (svg) => parse(svg).querySelectorAll('g.acc').length;
const tri = W.renderDoll('elf', [{ id: 'barbarian', level: 5 }, { id: 'bard', level: 3 }, { id: 'druid', level: 2 }, { id: 'monk', level: 1 }]);
ok('四職業兼職只出 2 個配飾', accCount(tri) === 2, accCount(tri));
ok('主造型為最高級野蠻人5', /野蠻人5＋吟遊詩人3＋德魯伊2＋武僧1/.test(tri));
const two = W.renderDoll('human', [{ id: 'cleric', level: 4 }, { id: 'ranger', level: 9 }]);
ok('主造型取最高級遊俠9，配飾 1 個（牧師）', accCount(two) === 1 && /牧師4＋遊俠9/.test(two), accCount(two));
const tieA = W.renderDoll('human', [{ id: 'warlock', level: 3 }, { id: 'sorcerer', level: 3 }]);
ok('同級取先列：邪術師3 為主造型', /邪術師3＋術士3/.test(tieA) && accCount(tieA) === 1);
const tieB = W.renderDoll('human', [{ id: 'sorcerer', level: 3 }, { id: 'warlock', level: 3 }]);
ok('同級交換順序即以術士3 為主造型', /術士3＋邪術師3/.test(tieB));

group('7. 配飾以 0,0 為中心；帽子下緣不高於 y106');
const MAXOFF = [];
for (const cls of ALL13) {
  const acc = W.CLASSES[cls].accessory({});
  const geo = (acc.match(/\sd="([^"]*)"/g) || []).join(' ').replace(/[A-Za-z]/g, ' ');
  const box = (acc.match(/\s(?:x|y|cx|cy|r|rx|ry)="(-?[\d.]+)"/g) || []).flatMap((a) => (a.match(/-?[\d.]+/) || []).map(Number));
  const rel = (geo.match(/-?[\d.]+/g) || []).map(Number);
  const accX = [...box, ...rel].map(Math.abs);
  if (!(accX.length > 0 && accX.every((n) => Math.abs(n) <= 26))) MAXOFF.push(cls);
}
ok('13 個配飾都在以 0,0 為中心的約 40x40 範圍內', MAXOFF.length === 0, MAXOFF);
const HATLOW = [];
for (const cls of ALL13) {
  const hat = W.CLASSES[cls].hat({});
  if (!hat) continue;
  const ys = (hat.match(/[-\d.]+/g) || []).map(Number);
  if (Math.max(0, ...ys) > 106) HATLOW.push(cls);
}
ok('所有帽子的最低繪製點不低於 y106（帽緣要求 y86 之上留出縫線裕度）', HATLOW.length === 0, HATLOW);

group('8. 版本升級前負對照：舊 class-generic.js 下 9 職業會回退成 generic');
const oldGen = fs.readFileSync(path.join(PLUSH, 'class-generic.js'), 'utf8');
const d2 = new JSDOM('', { runScripts: 'outside-only' });
// Load everything EXCEPT the nine new class files (the pre-change state).
// Include whichever files exist: the pre-change state has no subs-*.js for the nine new classes.
for (const f of PLUSH_FILES) {
  if (NEW9.some((c) => f === 'class-' + c || f === 'subs-' + c)) continue;
  if (!fs.existsSync(path.join(PLUSH, f + '.js'))) continue;
  // A subs-*.js needs its class module loaded first; skip it where that class is absent.
  const m = f.match(/^subs-(.+)$/);
  if (m && !d2.window.CLASSES[m[1]]) continue;
  d2.window.eval(fs.readFileSync(path.join(PLUSH, f + '.js'), 'utf8'));
}
ok('舊狀態：9 職業都是 generic', NEW9.every((c) => d2.window.CLASSES[c] && d2.window.CLASSES[c].generic === true));
const oldSig = new Map();
for (const id of ALL13) oldSig.set(id, strip(d2.window.CLASSES[id].outfit({}) + d2.window.CLASSES[id].hat({}) + d2.window.CLASSES[id].prop({})));
ok('舊狀態：9 職業去色後互相同形（換色不算不同）', new Set(NEW9.map((id) => oldSig.get(id))).size === 1);
ok('class-generic.js 未被改動（9 職業仍有 if (window.CLASSES[id]) return 後備）', /if \(window\.CLASSES\[id\]\) return;/.test(oldGen));

group('9. 靜態清單：index.html / service-worker 載入 9 檔、版本 v37 / v2.9.6');
const html = fs.readFileSync(path.join(REPO, 'v2/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(REPO, 'v2/service-worker.js'), 'utf8');
const inOrder = (txt) => NEW9.every((c, i) => txt.indexOf('class-' + c + '.js') < txt.indexOf('class-generic.js') &&
  (i === 0 || txt.indexOf('class-' + NEW9[i - 1] + '.js') < txt.indexOf('class-' + c + '.js')));
ok('index.html 依序載入 9 檔且在 class-generic.js 之前', inOrder(html));
ok('service-worker ASSETS 同樣依序載入 9 檔', inOrder(sw));
ok('SW CACHE = dnd-v2-v44', /const CACHE = 'dnd-v2-v44'/.test(sw));
ok('版本字串 v2.9.13 · Build 1216.6', /v2\.9\.13 · Build 1216\.6/.test(html));
const subInOrder = (txt) => B1.every((c) => txt.indexOf('subs-' + c + '.js') > txt.indexOf('class-' + c + '.js') &&
  txt.indexOf('subs-' + c + '.js') < (txt.indexOf('class-generic.js') > 0 ? txt.indexOf('class-generic.js') : txt.indexOf('doll.js') > 0 ? txt.indexOf('doll.js') : 1e9));
ok('index.html 在各自 class 檔之後、class-generic.js 之前載入 7 個 subs-*.js', subInOrder(html));
ok('service-worker ASSETS 同樣收錄 7 個 subs-*.js', subInOrder(sw));
ok('index.html / service-worker 載入 subclass-alias.js（在 adapter.js 之前）',
  html.indexOf('subclass-alias.js') > 0 && html.indexOf('subclass-alias.js') < html.indexOf('adapter.js') &&
  sw.indexOf('subclass-alias.js') > 0 && sw.includes("'../shared/plush/subclass-alias.js'"));


// ---- B1: subclass alias + detail coverage (body kept in backup/ so each write stays short) ----
require('../../backup/plush_classes_b1_20261210-091737/b1_test_append.js').run(W, ok, group, console.log);
// B2: this batch's 20 subclass details + full coverage (body kept in backup/ so each write stays short)
require('../../backup/plush_classes_b2_20261210-093922Z/b2_test_append.js').run(W, ok, group, console.log);

console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'}: ${pass} passed, ${fail} failed`);
if (fail) { console.log('失敗項：\n - ' + fails.join('\n - ')); process.exit(1); }
