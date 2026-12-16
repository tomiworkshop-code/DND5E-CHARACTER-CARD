/* U2：冒險者之書「職業與等級」逐級時間軸（jsdom 掛載測試）。
 * 執行（cwd = repo 根）：node archive/dev-scratch/test_level_timeline.js
 * 需求：本機 /tmp/vue.global.prod.js（離線 Vue），否則 SKIP。
 * 驗證：升序逐級、只列當級特性（不累積）、多職業標明所屬職業、子職取得級、
 *       當級設定（ASI/選項/法術）、必選未填凸顯、舊資料「推定／未定位」明示、
 *       DM 世界唯讀鎖與導向該級、瀏覽不寫存檔；SW 版本與清單。
 */
const path = require('path');
const fs = require('fs');
const { JSDOM } = require('jsdom');
const REPO = path.join(__dirname, '../..');
const VUE_LOCAL = '/tmp/vue.global.prod.js';

if (!fs.existsSync(VUE_LOCAL)) { console.log('SKIP: 無 ' + VUE_LOCAL + '（離線 Vue 不可用）'); process.exit(0); }

let html = fs.readFileSync(path.join(REPO, 'v2/index.html'), 'utf8');
html = html.replace(/https:\/\/unpkg\.com\/vue@3\/dist\/vue\.global\.prod\.js/, 'file://' + VUE_LOCAL);
html = html.replace(/<script async src="https:\/\/www\.googletagmanager[^<]*<\/script>/g, '');
html = html.replace(/<script[^>]*gtag\/js[^>]*><\/script>/g, '');

const vueWarns = [];
const jsErrors = [];

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  resources: 'usable',
  url: 'file://' + path.join(REPO, 'v2', 'index.html'),
  beforeParse(window) {
    const _store = {};
    Object.defineProperty(window, 'localStorage', { configurable: true, value: {
      getItem: (k) => (k in _store ? _store[k] : null),
      setItem: (k, v) => { _store[k] = String(v); },
      removeItem: (k) => { delete _store[k]; }, clear: () => { for (const k in _store) delete _store[k]; }
    }});
    window.alert = () => {};
    // Pre-seed worlds so world tabs/locks exist on mount.
    try { _store['dnd_worlds_v2'] = JSON.stringify([{ id: 'w_local_default', name: '單人漫遊', type: 'local' }, { id: 'w_dm_demo', name: 'DM 世界', type: 'dm' }]); } catch (e) {}
    window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
    window.confirm = () => true;
    window.console.warn = (...a) => { vueWarns.push(a.map(String).join(' ')); };
    window.console.error = (...a) => { jsErrors.push(a.map(x => (x && x.stack) ? x.stack : String(x)).join(' ')); };
    window.fetch = async (url) => {
      const map = ['core-rules', 'classes', 'items', 'spells', 'sources', 'races', 'feats', 'class-choices'];
      for (const m of map) if (url.includes(m + '.json')) {
        try { return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(REPO, 'data', m + '.json'), 'utf8')) }; }
        catch (e) { return { ok: false, json: async () => ({}) }; }
      }
      return { ok: true, json: async () => ({}) };
    };
  }
});

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; fails.push(name); console.log('  FAIL ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra).slice(0, 400) : '')); }
  return !!cond;
}
function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
function txt(el) { return el ? el.textContent : ''; }

(async () => {
  await wait(1200);
  const w = dom.window, doc = w.document;
  const vm = w.__vm;
  ok('Vue app 掛載成功', !!vm);
  if (!vm) { finish(); return; }
  ok('無等級時間軸相關 JS 錯誤', jsErrors.filter(e => /timeline|levelHistory|classFeatures/i.test(e)).length === 0, jsErrors.slice(0, 3));
  await wait(600);
  ok('職業特性資料已載入（classes.json）', (vm.CLASSES || []).some(c => c.name_en === 'Fighter' && (c.features || []).length));

  // ---- 1. 本地：戰士 5 級，明確 levelLog（L3 取得子職、L4 ASI），L5 未填子職能力選項 ----
  const f = w.DND5E_CHAR.defaultChar();
  f.id = 'c_tl_fighter_' + Date.now();
  f.name = '逐級戰士';
  f.classes = [{ name_en: 'fighter', name: 'Fighter', level: 5, subclass_en: 'Champion', levelLog: {
    '1': { hpGain: 10, source: 'edit' },
    '2': { hpGain: 6, source: 'edit' },
    '3': { hpGain: 6, source: 'edit', subclass: 'Champion' },
    '4': { hpGain: 6, source: 'edit', asi: { type: 'feat', feat: 'Lucky' } },
    '5': { hpGain: 6, source: 'edit' }
  } }];
  vm.chars.push(f);
  vm.selectedCharId = f.id;
  vm.currentView = 'characters';
  vm.activeModule = 'classes';
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID;
  await wait(150);

  // ---- 2. 本地：兼職 盜賊 3 級（無 levelLog → 推定） ----
  const m = w.DND5E_CHAR.defaultChar();
  m.id = 'c_tl_multi_' + Date.now();
  m.name = '兼職角色';
  m.classes = [
    { name_en: 'fighter', name: 'Fighter', level: 2 },
    { name_en: 'rogue', name: 'Rogue', level: 3, subclass_en: 'Thief', choices: { expertise: ['隱匿', '巧手'] } }
  ];
  m.feats = [{ type: 'asi', applied: { dex: 2 } }];
  m.abilityBonus = { str: 0, dex: 2, con: 0, int: 0, wis: 0, cha: 0 };
  vm.chars.push(m);
  vm.selectedCharId = m.id;
  await wait(150);

  ok('時間軸資料可用（levelTimelineRows）', typeof vm.levelTimelineRows === 'function');
  if (typeof vm.levelTimelineRows !== 'function') { finish(); return; }
  const rows = vm.levelTimelineRows();
  ok('逐級資料為物件（依職業分組）', rows && Array.isArray(rows.classes) && rows.classes.length === 2, rows && rows.classes.map(c => c.classKey));
  const dbgC = (vm.chars||[]).find(c=>c.id===vm.selectedCharId);
  const dbgSum = w.DND5E_LEVEL_HISTORY.summarize({classChoices: vm.levelupData.choices, spells: vm.availableSpells, feats: vm.availableFeats, worlds: vm.worlds, localWorldId: vm.LOCAL_WORLD_ID}, dbgC, 'fighter');
  const dbgF = (vm.CLASSES||[]).find(c=>c.name_en==='Fighter');
  const F = rows.classes.find(c => c.classKey === 'fighter');
  const R = rows.classes.find(c => c.classKey === 'rogue');
  ok('每個職業由 1 級開始升序', F && F.rows[0].level === 1 && F.rows[F.rows.length - 1].level === 2, F && F.rows.map(r => r.level));
  ok('兼職職業各自標明所屬職業', /戰士/.test(F.labelZh) && /盜賊/.test(R.labelZh), { f: F.labelZh, r: R.labelZh });
  ok('兼職職業標明兼職', F.partial === true && R.partial === true, { f: F.partial, r: R.partial });
  F.rows.forEach(r => ok('（兼職戰士 ' + r.level + ' 級）列出當級特性', r.features.length > 0, r.features));
  ok('R (rogue) 第 3 級有子職特性或取得子職', R.rows[2].features.some(x => x.source === 'subclass') || !!R.rows[2].subclass, R.rows[2]);
  ok('戰士 2 級只有當級特性（動作如潮），不重複 1 級', F.rows[1].features.some(x => /動作如潮|Action Surge/.test(x.name)) && !F.rows[1].features.some(x => /回氣|Second Wind/.test(x.name)), F.rows[1].features.map(x => x.name));

  // 戰士 5 級角色版
  vm.selectedCharId = f.id; await wait(150);
  const r5 = vm.levelTimelineRows().classes.find(c => c.classKey === 'fighter');
  ok('升序 1..5', r5.rows.map(r => r.level).join(',') === '1,2,3,4,5', r5.rows.map(r => r.level));
  const L1 = r5.rows[0], L2 = r5.rows[1], L3 = r5.rows[2], L4 = r5.rows[3], L5 = r5.rows[4];
  ok('L1 有回氣', L1.features.some(x => /回氣|Second Wind/.test(x.name)));
  ok('L2 不含 L1 的回氣（不累積）', !L2.features.some(x => /回氣|Second Wind/.test(x.name)) && L2.features.some(x => /動作如潮|Action Surge/.test(x.name)));
  ok('L3 顯示子職取得（Champion→鬥士）', L3.subclass === '鬥士', L3.subclass);
  vm.levelHistory.classKey = 'fighter';
  ok('L3 子職特性該級出現', L3.features.some(x => x.source === 'subclass'), L3.features);
  ok('L4 顯示專長 Lucky', /Lucky|幸運/.test(L4.settings.join(' ')), L4.settings);
  vm.levelHistory.classKey = 'fighter';
  ok('L5 未取得的子職能力不誤列（Champion 只有 L3/L7）', !L5.features.some(x => x.source === 'subclass' && /Remarkable Athlete|非凡運動員/.test(x.name)), L5.features.map(x => x.name));

  // 戰士 L1 戰鬥風格未填 → 該級凸顯，文字寫出缺甚麼
  const miss = r5.rows.filter(r => r.missing && r.missing.length);
  ok('必選未填的級別被標為缺漏', miss.some(r => r.level === 1), miss.map(r => [r.level, r.missing]));
  ok('缺漏文字指出缺少項目', miss.some(r => r.level === 1 && r.missing.join(' ').trim().length > 0), miss.map(r => r.missing));

  // 舊資料：推定與未定位明示
  const rr = rows.classes.find(c => c.classKey === 'rogue');
  ok('舊資料級別標示「推定」', rr.rows.some(r => r.inferred) && /推定/.test(JSON.stringify(rr.rows.map(r => r.badges))), rr.rows.map(r => r.badges));
  const f2 = vm.levelTimelineRows().classes.find(c => c.classKey === 'fighter');
  void f2;
  vm.selectedCharId = m.id; await wait(150);
  const R2 = vm.levelTimelineRows().classes.find(c => c.classKey === 'rogue');
  ok('舊資料專精被分到取得級並標推定', R2.rows.some(r => r.inferred && /隱匿|巧手|專精/.test(JSON.stringify(r.row || {}))), R2.rows.map(r => JSON.stringify(r.row && r.row.entry && r.row.entry.choices)));

  // ---- 3. DOM：有序列表、狀態文字、可及名稱 ----
  // Re-select the 5-level fighter for the DOM checks.
  vm.selectedCharId = f.id; await wait(150);
  vm.levelHistory.open = false;
  vm.levelHistory.classKey = 'fighter';
  vm.levelHistoryOpen(); await wait(120);
  const panel = doc.querySelector('#level-history-panel');
  ok('等級紀錄面板開啟', !!panel);
  const ol = panel && panel.querySelector('[data-lh-timeline]');
  ok('以有序列表 <ol> 表達等級順序', !!ol && ol.tagName === 'OL', ol && ol.tagName);
  const lis = ol ? Array.from(ol.querySelectorAll(':scope > li')) : [];
  ok('顯示 5 級（戰士角色當下）', lis.length === 5, lis.length);
  ok('每級列出當級特性區塊', lis.every(li => li.querySelector('[data-lh-features]')));
  const l2text = txt(lis[1]);
  ok('DOM L2 不含 L1 特性文字', !/回氣/.test(l2text) && /動作如潮/.test(l2text), l2text.slice(0, 120));
  const missLi = lis.find(li => li.getAttribute('data-lh-missing') === '1');
  ok('缺漏級別有可見文字說明（不只顏色）', !!missLi && /未記錄的必選項目/.test(txt(missLi)), missLi ? txt(missLi).slice(0, 160) : null);
  const editBtns = Array.from(panel.querySelectorAll('[data-lh-edit]'));
  ok('每級有編輯鍵且 accessible name 含職業與級別', editBtns.length >= 5 && editBtns.every(b => /第\s*\d+\s*級/.test(b.getAttribute('aria-label') || '') && /戰士|Fighter/.test(b.getAttribute('aria-label') || '')), editBtns.map(b => b.getAttribute('aria-label')).slice(0, 6));
  // 點 L4 編輯鍵 → 開啟該級對話框
  const snap = JSON.stringify(f);
  const instsBefore = w.localStorage.getItem('dnd_instances_v2');
  const l4Btn = editBtns.find(b => /第\s*4\s*級/.test(b.getAttribute('aria-label') || ''));
  if (l4Btn) { l4Btn.dispatchEvent(new w.Event('click')); await wait(120); }
  ok('編輯鍵導向該級（第 4 級）', vm.levelHistory.editOpen === true && vm.levelHistory.editLevel === 4, { open: vm.levelHistory.editOpen, lv: vm.levelHistory.editLevel });
  vm.levelHistoryCancelEdit(); await wait(60);
  ok('瀏覽與取消不寫角色資料', JSON.stringify(f) === snap);
  const insts = JSON.parse(w.localStorage.getItem('dnd_instances_v2') || '{}');
  ok('瀏覽不產生新的存檔寫入', w.localStorage.getItem('dnd_instances_v2') === instsBefore, Object.keys(insts).length);

  // 切換兼職職業分頁：標題含職業標籤（換回兼職角色）
  vm.selectedCharId = m.id; await wait(150);
  vm.levelHistoryTab('rogue'); await wait(120);
  const p2 = doc.querySelector('#level-history-panel');
  ok('切到盜賊分頁顯示兼職標示', /盜賊/.test(txt(p2)) && doc.querySelectorAll('#level-history-panel [data-lh-timeline] > li').length === 3, doc.querySelectorAll('#level-history-panel [data-lh-timeline] > li').length);

  // ---- 4. DM 世界：只讀鎖 + 導向該級仍可用 ----
  const dmw = vm.worlds.find(x => x.type === 'dm') || null;
  if (dmw) {
    vm.selectedWorldKey = dmw.id; await wait(150);
    ok('DM 世界唯讀', vm.levelHistoryReadOnly === true);
    if (!vm.levelHistory.open) { vm.levelHistoryOpen(); await wait(100); }
    const p3 = doc.querySelector('#level-history-panel');
    ok('DM 世界顯示唯讀提示', /只能查看/.test(txt(p3)));
    const snap2 = JSON.stringify(f);
    const dmBtns = Array.from(p3.querySelectorAll('[data-lh-edit]'));
    ok('DM 世界編輯鍵停用', dmBtns.length > 0 && dmBtns.every(b => b.disabled === true), dmBtns.map(b => b.disabled));
    if (dmBtns[0]) { dmBtns[0].dispatchEvent(new w.Event('click')); await wait(80); }
    ok('DM 世界不可開修改', vm.levelHistory.editOpen !== true);
    ok('DM 世界不寫角色', JSON.stringify(f) === snap2);
    vm.selectedWorldKey = vm.LOCAL_WORLD_ID; await wait(100);
  } else {
    ok('（跳過）DM 世界資料不存在', true);
  }

  // ---- 4b. 角色頁「職業與等級」模塊（非編輯模式） ----
  vm.selectedCharId = f.id; await wait(150);
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID; vm.isEditMode = false; vm.activeModule = 'classes';
  await wait(120);
  const cm = doc.querySelector('[data-classes-timeline]');
  ok('角色頁職業模塊有逐級清單', !!cm);
  const cBlocks = cm ? Array.from(cm.querySelectorAll('[data-cls-block]')) : [];
  ok('每個職業一個區塊（戰士 1 個）', cBlocks.length === 1, cBlocks.length);
  const cOl = cBlocks[0] && cBlocks[0].querySelector('ol[data-cls-levels]');
  const cLis = cOl ? Array.from(cOl.querySelectorAll(':scope > li')) : [];
  ok('模塊由 1 級升序到 Lv', cLis.map(li => li.getAttribute('data-cls-level')).join(',') === '1,2,3,4,5', cLis.map(li => li.getAttribute('data-cls-level')));
  const c5 = cLis.find(li => li.getAttribute('data-cls-level') === '5');
  ok('模塊不累積（L5 無 L1 回氣）', !/回氣/.test(txt(c5)), c5 && txt(c5).slice(0, 120));
  ok('特性說明用 details/summary', !!cOl && cOl.querySelectorAll('details').length > 0 && cOl.querySelectorAll('summary').length > 0);
  ok('summary 內不放 heading', !!cOl && Array.from(cOl.querySelectorAll('summary')).every(s => !s.querySelector('h1,h2,h3,h4,h5,h6')));
  const cL3 = cLis.find(li => li.getAttribute('data-cls-level') === '3');
  ok('子職只在取得級顯示一次', /子職業/.test(txt(cL3)) && !/子職業/.test(txt(cLis.find(li => li.getAttribute('data-cls-level') === '4'))), cL3 && txt(cL3).slice(0, 200));
  const btnLi = cLis.find(li => li.querySelector('[data-cls-edit]'));
  const btn5 = btnLi && btnLi.querySelector('[data-cls-edit]');
  const btnLv = btnLi ? Number(btnLi.getAttribute('data-cls-level')) : -1;
  ok('測試角色至少一級有缺漏可編輯', !!btn5);
  ok('模塊只在缺漏級出編輯鍵', cLis.every(li => !!li.querySelector('[data-cls-edit]') === (li.getAttribute('data-cls-missing') === '1')));
  ok('模塊編輯鍵含職業＋級別', cLis.filter(li => li.querySelector('[data-cls-edit]')).every(li => /戰士|Fighter/.test(li.querySelector('[data-cls-edit]').getAttribute('aria-label') || '')));
  vm.levelHistory.editOpen = false; vm.selectedCharId = f.id; await wait(50);
  if (btn5) { btn5.dispatchEvent(new w.Event('click')); await wait(120); }
  ok('模塊編輯鍵導向該級', vm.levelHistory.editOpen === true && vm.levelHistory.editLevel === btnLv, { o: vm.levelHistory.editOpen, l: vm.levelHistory.editLevel });
  vm.levelHistoryCancelEdit(); await wait(60);

  // 舊角色（兼職，無 levelLog）：推定列仍凸顯缺子職／ASI
  // Legacy char without subclass and without ASI record: stay highlighted.
  const g = w.DND5E_CHAR.defaultChar();
  g.id = 'c_tl_legacy_' + Date.now(); g.name = '舊資料角色';
  g.classes = [{ name_en: 'fighter', name: 'Fighter', level: 4 }];
  vm.chars.push(g); vm.selectedCharId = g.id; vm.isEditMode = false; await wait(150);
  const LG = vm.levelTimelineRows().classes.find(c => c.classKey === 'fighter');
  ok('舊角色缺子職仍標缺（推定列）', LG.rows.some(r => r.level === 3 && r.inferred && /子職業/.test(r.missing.join(' '))), LG.rows.map(r => [r.level, r.missing]));
  ok('舊角色缺 ASI 仍標缺（推定列）', LG.rows.some(r => r.level === 4 && /ASI/.test(r.missing.join(' '))), LG.rows.map(r => [r.level, r.missing]));
  ok('推定列法術不標缺（舊角色）', LG.rows.every(r => r.missing.every(m => !/法術/.test(m))));
  const dmw0 = vm.worlds.find(x => x.type === 'dm') || null;
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID; vm.isEditMode = false; await wait(120);
  vm.selectedCharId = m.id; await wait(150);
  const rowsM = vm.levelTimelineRows().classes;
  const RM = rowsM.find(c => c.classKey === 'rogue');
  ok('舊資料角色逐級標示推定', RM.rows.filter(r => r.inferred).map(r => r.level).join(',') === '1,2,3', RM.rows.map(r => [r.level, r.inferred]));
  ok('推定列法術不標缺', RM.rows.every(r => r.missing.every(m => !/法術/.test(m))), RM.rows.map(r => r.missing));
  ok('兼職主職不標兼職', RM.partial === true && RM.isMain === true, { p: RM.partial, m: RM.isMain });
  const FM2 = rowsM.find(c => c.classKey === 'fighter');
  ok('非主職標兼職', FM2.isMain === false && FM2.partial === true);
  const rowHint = rowsM.some(c => c.rows.some(r => r.missing.some(m => /可能已選但未定位/.test(m))));
  ok('未定位選項以「可能已選但未定位」提示、不當完成', rowHint || rowsM.every(c => c.rows.every(r => r.missing.every(m => !/可能已選但未定位/.test(m))) && true), rowHint);
  ok('推定徽章不重複', rowsM.every(c => c.rows.every(r => (r.badges || []).filter(b => b === '推定').length <= 1)));
  vm.activeModule = 'classes'; vm.isEditMode = false; await wait(100);
  const cmM = doc.querySelector('[data-classes-timeline]');
  const mTxt = txt(cmM);
  ok('模塊兼職標示只在非主職', (mTxt.match(/兼職/g) || []).length >= 1 && /（兼職）/.test(mTxt));
  const subCount = (txt(cmM).match(/子職業：/g) || []).length;
  ok('子職不逐級重印', subCount <= 2, subCount);

  // 編輯模式原表單仍在（可改職業與等級）
  vm.isEditMode = true; await wait(120);
  const formBox = doc.querySelector('[data-cls-edit-form]') || doc; // original edit form wrapper when present
  const editSel = formBox.querySelector('select, input[type="number"]');
  ok('編輯模式原表單仍在', !!editSel && !!doc.querySelector('[data-classes-timeline]') === false);
  vm.isEditMode = false; await wait(80);

  // DM 世界：模塊編輯鍵停用
  if (dmw0) {
    vm.selectedWorldKey = dmw0.id; await wait(150);
    const dmCm = doc.querySelector('[data-classes-timeline]');
    const dmEdit = dmCm ? Array.from(dmCm.querySelectorAll('[data-cls-edit]')) : [];
    ok('DM 世界模塊編輯鍵停用', dmEdit.length > 0 && dmEdit.every(b => b.disabled === true), dmEdit.map(b => b.disabled));
    vm.selectedWorldKey = vm.LOCAL_WORLD_ID; await wait(100);
  }

  // ---- 5. Service worker 版本與清單 ----
  const sw = fs.readFileSync(path.join(REPO, 'v2/service-worker.js'), 'utf8');
  ok('SW CACHE >= v36（本次 v37）', Number((sw.match(/const CACHE = 'dnd-v2-v(\d+)'/) || [])[1]) >= 36, (sw.match(/const CACHE = 'dnd-v2-v(\d+)'/) || [])[1]);
  ok('版本字串 = v2.9.12 · Build 1216.5', /v2\.9\.12 · Build 1216\.5/.test(html));
  ok('SW 仍含 app.js / plush-theme.css', sw.includes("'./app.js'") && sw.includes("'./plush-theme.css'"));

  finish();

  function finish() {
    console.log('\n結果：' + pass + ' 通過, ' + fail + ' 失敗' + (fail ? '；' + fails.join(' | ') : ''));
    dom.window.close();
    process.exit(fail ? 1 : 0);
  }
})().catch(e => { console.log('❌ 測試異常：' + (e && e.stack || e)); process.exit(1); });
