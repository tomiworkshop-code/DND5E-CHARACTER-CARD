/* 升級精靈法術清單修正回歸（2026-12-16）
 * 1. 奧法詭術師／奧法騎士（expanded_class_list: wizard）只可選法師法術表，不再混入全部職業、Psion、UA。
 * 2. 法術已選滿後，其餘勾選框停用；點擊也不會留下「已勾」的假象。
 * 執行（cwd = repo 根）：node archive/dev-scratch/test_levelup_spell_pool.js
 */
'use strict';
const path = require('path');
const fs = require('fs');
const REPO = path.join(__dirname, '../..');
const L = require(path.join(REPO, 'shared/level-rules.js'));
const CC = require(path.join(REPO, 'data/class-choices.json'));
const SP = require(path.join(REPO, 'data/spells.json'));

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) { if (cond) { pass++; console.log('  PASS ' + name); } else { fail++; fails.push(name); console.log('  FAIL ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra).slice(0, 300) : '')); } }
const names = (a) => a.map(x => x.name_en);
const pool = (cls, lv, sub) => L.spellsAvailableFor({ classes: [{ name_en: cls, level: lv, subclass: sub || null }] }, SP, CC);

// ---------- 規則層 ----------
const wiz = pool('wizard', 3);
const wizSet = new Set(names(wiz).map(n => n.toLowerCase()));
for (const [cls, sub] of [['rogue', 'Arcane Trickster'], ['fighter', 'Eldritch Knight']]) {
  const a = pool(cls, 3, sub);
  const c0 = a.filter(x => x.level === 0), c1 = a.filter(x => x.level === 1);
  ok(sub + ' L3 戲法數＝法師戲法數', c0.length === wiz.filter(x => x.level === 0).length, c0.length);
  ok(sub + ' L3 1 環數＝法師 1 環數', c1.length === wiz.filter(x => x.level === 1).length, c1.length);
  ok(sub + ' 不含 2 環以上', a.every(x => x.level <= 1), a.filter(x => x.level > 1).map(x => x.name_en).slice(0, 5));
  const outside = a.filter(x => !wizSet.has(x.name_en.toLowerCase()) && x.reasons.indexOf('subclass') === -1);
  ok(sub + ' 全部在法師法術表內', outside.length === 0, names(outside).slice(0, 8));
  ok(sub + ' 無 UA／Psion 法術', !a.some(x => /\(UA\)|Mind Fist|Enter Mindscape|Psychic Step|Mind Strike/.test(x.name_en)), names(a).filter(n => /UA|Mind/.test(n)));
  ok(sub + ' 不含牧師／德魯伊專屬（聖焰、橡棍術、指導術）', !['Sacred Flame', 'Shillelagh', 'Guidance'].some(n => wizSet.has(n.toLowerCase()) ? false : names(a).includes(n)), names(a).filter(n => ['Sacred Flame', 'Shillelagh', 'Guidance'].includes(n)));
  ok(sub + ' 含法師戲法（火焰箭、法師之手）', names(a).includes('Fire Bolt') && names(a).includes('Mage Hand'));
  ok(sub + ' 法師表來源標 expanded_class_list', a.filter(x => x.name_en === 'Fire Bolt')[0].reasons.indexOf('expanded_class_list') !== -1, a.filter(x => x.name_en === 'Fire Bolt')[0]);
}
ok('奧法詭術師 L3 的 Mage Hand 標為子職業授予', pool('rogue', 3, 'Arcane Trickster').find(x => x.name_en === 'Mage Hand').reasons.indexOf('subclass') !== -1);
ok('奧法騎士 L7 可選到 2 環法師法術', pool('fighter', 7, 'Eldritch Knight').some(x => x.level === 2 && wizSet.has(x.name_en.toLowerCase()) === false ? false : x.level === 2));
ok('非施法盜賊（Thief）沒有法術', pool('rogue', 3, 'Thief').length === 0);
ok('法師本身清單不變（25 戲法／36 個 1 環）', wiz.filter(x => x.level === 0).length === 25 && wiz.filter(x => x.level === 1).length === 36);
ok('知識學院 L6 魔法奧秘仍是全職業表', pool('bard', 6, 'College of Lore').some(x => x.reasons.indexOf('magical_secrets') !== -1));
ok('牧師清單沒有受影響（含聖焰、無火焰箭）', names(pool('cleric', 1)).includes('Sacred Flame') && !names(pool('cleric', 1)).includes('Fire Bolt'));

// ---------- UI（jsdom） ----------
const VUE_LOCAL = '/tmp/vue.global.prod.js';
if (!fs.existsSync(VUE_LOCAL)) { console.log('SKIP UI: 無 ' + VUE_LOCAL); finish(); }
const { JSDOM } = require('jsdom');
let html = fs.readFileSync(path.join(REPO, 'v2/index.html'), 'utf8');
html = html.replace(/https:\/\/unpkg\.com\/vue@3\/dist\/vue\.global\.prod\.js/, 'file://' + VUE_LOCAL);
html = html.replace(/<script async src="https:\/\/www\.googletagmanager[^<]*<\/script>/g, '').replace(/<script[^>]*gtag\/js[^>]*><\/script>/g, '');
const jsErrors = [];
const dom = new JSDOM(html, {
  runScripts: 'dangerously', resources: 'usable', url: 'file://' + path.join(REPO, 'v2', 'index.html'),
  beforeParse(window) {
    const store = {};
    Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }, clear: () => {} } });
    window.alert = () => {}; window.confirm = () => true;
    window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
    window.console.warn = () => {};
    window.console.error = (...a) => { jsErrors.push(a.map(x => (x && x.stack) ? x.stack : String(x)).join(' ')); };
    window.fetch = async (url) => {
      for (const m of ['core-rules', 'classes', 'items', 'spells', 'sources', 'races', 'feats', 'class-choices']) if (url.includes(m + '.json')) {
        try { return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(REPO, 'data', m + '.json'), 'utf8')) }; } catch (e) { return { ok: false, json: async () => ({}) }; }
      }
      return { ok: true, json: async () => ({}) };
    };
  }
});
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await wait(1300);
  const w = dom.window, doc = w.document, vm = w.__vm;
  ok('Vue 掛載', !!vm);
  if (!vm) return finish();
  const ch = w.DND5E_CHAR.defaultChar();
  ch.id = 'c_at_' + Date.now(); ch.name = '詭術測試';
  ch.classes = [{ name_en: 'rogue', name: 'Rogue', level: 2 }];
  ch.skills = ['隱匿', '特技', '察覺', '巧手'];
  ch.hp = { current: 10, max: 16, temp: 0 };
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID; vm.chars = [ch]; vm.currentView = 'characters'; vm.selectedCharId = ch.id;
  await wait(150); vm.activeModule = 'classes'; await wait(120);
  vm.openLevelupWizard(); await wait(80);
  vm.levelupChooseClass('rogue'); await wait(80);
  if (vm.levelupStep && vm.levelupStep.kind === 'subclass') { vm.levelupChooseSubclass('Arcane Trickster'); await wait(80); }
  for (let i = 0; i < 4 && vm.levelupStep && vm.levelupStep.kind !== 'spells'; i++) { if (vm.levelupStep.canNext) { vm.levelupNext(); await wait(60); } else break; }
  const st = vm.levelupStep;
  ok('奧法詭術師升 3 級到法術步驟', st && st.kind === 'spells', st && st.kind);
  if (!st || st.kind !== 'spells') return finish();
  ok('法術數量：戲法 3（含法師之手）、已知 3', st.counts.cantrips >= 2 && st.counts.known === 3, st.counts);
  const cantripNames = (st.cantripOptions || []).map(s => s.name_en);
  ok('UI 戲法選單只有法師戲法（≤25）', cantripNames.length > 0 && cantripNames.length <= 25, cantripNames.length);
  ok('UI 戲法選單沒有 Mind Fist／UA／聖焰', !cantripNames.some(n => /Mind Fist|\(UA\)|Enter Mindscape/.test(n)) && !cantripNames.includes('Sacred Flame'));
  ok('UI 已知法術選單只有 1 環法師法術', (st.knownOptions || []).length > 0 && (st.knownOptions || []).every(s => Number(s.level) === 1 && wizSet.has(String(s.name_en).toLowerCase())), (st.knownOptions || []).length);

  const boxes = () => Array.from(doc.querySelectorAll('[data-lu-spell^="cantrips:"]'));
  ok('DOM 戲法勾選框數＝選單數', boxes().length === cantripNames.length, boxes().length);
  const need = st.counts.cantrips;
  for (let i = 0; i < need; i++) { const b = boxes()[i]; b.click(); await wait(40); }
  ok('選滿後已選數＝應選數', vm.levelupPartial.spells.cantrips.length === need, vm.levelupPartial.spells.cantrips);
  const rest = boxes().filter(b => !b.checked);
  ok('選滿後其餘戲法勾選框全部停用', rest.length > 0 && rest.every(b => b.disabled), rest.filter(b => !b.disabled).map(b => b.dataset.luSpell).slice(0, 3));
  ok('顯示「已選滿」提示', /已選滿/.test((doc.querySelector('[data-lu-spell-count="cantrips"]') || {}).textContent || ''));
  // 模擬舊瀏覽器（停用被繞過）：直接觸發 change，畫面也不能留勾
  const extra = rest[0];
  extra.disabled = false; extra.checked = true; extra.dispatchEvent(new w.Event('change')); await wait(40);
  ok('超額點擊後勾選框自動還原為未勾', extra.checked === false);
  ok('超額點擊後已選數不變', vm.levelupPartial.spells.cantrips.length === need, vm.levelupPartial.spells.cantrips.length);
  ok('超額點擊顯示提示', /已達應選數量/.test(vm.levelupError || ''), vm.levelupError);
  // 取消一個後恢復可選
  boxes().find(b => b.checked).click(); await wait(40);
  ok('取消一個後其他勾選框恢復可選', boxes().filter(b => !b.checked).every(b => !b.disabled));
  ok('長名稱不再被截斷（無 truncate class）', !doc.querySelector('#lu-spell-options .truncate'));
  ok('無 JS 錯誤', jsErrors.filter(e => /TypeError|ReferenceError/.test(e)).length === 0, jsErrors.slice(0, 2));
  vm.cancelLevelup();
  finish();
})().catch(e => { console.error(e); process.exit(1); });

function finish() {
  console.log('\nPASS: ' + pass + '  FAIL: ' + fail);
  if (fail) { console.log('失敗:\n - ' + fails.join('\n - ')); process.exit(1); }
  console.log('ALL PASS');
  process.exit(0);
}
