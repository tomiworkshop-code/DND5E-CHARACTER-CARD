/* 法術簡短說明（四處：建角精靈戲法／1 環、升級精靈法術步驟、法術分頁檢視、法術分頁編輯）回歸測試
 * 用法：env NODE_PATH=/home/node/.openclaw/workspace/agent-color/node_modules node test_spell_desc.js
 * 資料：data/spell-summaries.json → spells（原創簡述，非規則原文）、v2/index.html、v2/service-worker.js
 */
const path = require('path'), files = require('fs');
const { JSDOM } = require('jsdom');
const REPO = path.join(__dirname, '../..');
const HTML_PATH = path.join(REPO, 'v2', 'index.html');
const SW_PATH = path.join(REPO, 'v2', 'service-worker.js');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const fails = [];
function ok(n, c, x) {
  if (c) { pass++; console.log('  PASS ' + n); }
  else { fail++; fails.push(n); console.log('  FAIL ' + n + (x !== undefined ? '  -> ' + JSON.stringify(x).slice(0, 300) : '')); }
}
function group(n) { console.log('\n== ' + n + ' =='); }
const readJson = (p) => JSON.parse(files.readFileSync(path.join(REPO, p), 'utf8'));

(async () => {
  // ---------- A. 資料 ----------
  group('A. data/spell-summaries.json');
  const ssum = readJson('data/spell-summaries.json');
  const spellsMap = ssum.spells || {};
  const SPELLS = (readJson('data/spells.json').spells || []);
  const keys = Object.keys(spellsMap);
  ok('spells.json 共 505 個法術', SPELLS.length === 505, SPELLS.length);
  ok('spell-summaries.json 涵蓋全部 name_en（505）', keys.length === 505 && SPELLS.every(s => typeof spellsMap[s.name_en] === 'string'), keys.length);
  const badLen = keys.filter(k => { const n = String(spellsMap[k]).trim().length; return n < 8 || n > 34; });
  ok('每則簡述 8–34 字', badLen.length === 0, badLen.map(k => [k, spellsMap[k], spellsMap[k].length]).slice(0, 3));
  ok('簡述不含「睿知」', keys.every(k => !/睿知/.test(spellsMap[k])), keys.filter(k => /睿知/.test(spellsMap[k])).slice(0, 3));
  ok('簡述非空且無 emoji', keys.every(k => String(spellsMap[k]).trim().length > 0 && !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(spellsMap[k])));

  // ---------- B. SW ----------
  group('B. service-worker');
  const swRaw = files.readFileSync(SW_PATH, 'utf8');
  ok("SW ASSETS 含 '../data/spell-summaries.json'", swRaw.includes("'../data/spell-summaries.json'"));
  ok("spell-summaries.json 放在 option-summaries.json 旁", /'\.\.\/data\/option-summaries\.json',\s*\n\s*'\.\.\/data\/spell-summaries\.json',/.test(swRaw));
  ok("service-worker CACHE = dnd-v2-v44", /const CACHE = 'dnd-v2-v44'/.test(swRaw));

  // ---------- jsdom ----------
  const htmlRaw = files.readFileSync(HTML_PATH, 'utf8');
  ok('index.html 版本字串維持 v2.9.13 · Build 1216.6', /window\.APP_VERSION='v2\.9\.13 · Build 1216\.6'/.test(htmlRaw));
  ok('index.html 四處皆含法術簡述標記（data-create-spell-desc／data-lu-spell-desc／data-spell-summary）', (htmlRaw.match(/data-create-spell-desc/g)||[]).length===2 && (htmlRaw.match(/data-lu-spell-desc/g)||[]).length===1 && (htmlRaw.match(/data-spell-summary/g)||[]).length===3, [(htmlRaw.match(/data-create-spell-desc/g)||[]).length,(htmlRaw.match(/data-lu-spell-desc/g)||[]).length,(htmlRaw.match(/data-spell-summary/g)||[]).length]);
  const VUE_LOCAL = '/tmp/vue.global.prod.js';
  if (!files.existsSync(VUE_LOCAL)) { console.log('  SKIP: 無 ' + VUE_LOCAL); finish(); return; }
  const jsErrors = [];
  const html = htmlRaw
    .replace(/https:\/\/unpkg\.com\/vue@3\/dist\/vue\.global\.prod\.js/, 'file://' + VUE_LOCAL)
    .replace(/<script async src="https:\/\/www\.googletagmanager[^<]*<\/script>/g, '')
    .replace(/<script[^>]*gtag\/js[^>]*><\/script>/g, '');
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', resources: 'usable',
    url: 'file://' + path.join(REPO, 'v2', 'index.html'),
    beforeParse(window) {
      const _store = {};
      Object.defineProperty(window, 'localStorage', { configurable: true, value: {
        getItem: (k) => (k in _store ? _store[k] : null), setItem: (k, v) => { _store[k] = String(v); },
        removeItem: (k) => { delete _store[k]; }, clear: () => { for (const k in _store) delete _store[k]; }
      }});
      window.alert = () => {}; window.confirm = () => true;
      window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
      window.console.warn = () => {};
      window.console.error = (...a) => { jsErrors.push(a.map(x => (x && x.stack) ? x.stack : String(x)).join(' ')); };
      window.fetch = async (url) => {
        let u = String(url).replace(/^.*\/data\//, '');
        const cands = [path.join(REPO, 'data', u)];
        for (const d of ['2024', '5.5R']) cands.push(path.join(REPO, 'data', d, u));
        for (const c of cands) {
          if (files.existsSync(c)) {
            try { const txt = files.readFileSync(c, 'utf8'); JSON.parse(txt); return { ok: true, text: async () => txt, json: async () => JSON.parse(txt) }; } catch (e) {}
          }
        }
        return { ok: false, status: 404, text: async () => '', json: async () => ({}) };
      };
    }
  });
  await wait(1800);
  const w = dom.window, doc = w.document;
  const vm = w.__vm;
  ok('Vue app 掛載成功（window.__vm 存在）', !!vm);
  if (!vm) { finish(); return; }
  ok('vm.spellSummary 已匯出', typeof vm.spellSummary === 'function');
  ok('spellSummary("Fire Bolt") 回傳簡述', (vm.spellSummary('Fire Bolt') || '') === spellsMap['Fire Bolt'], vm.spellSummary('Fire Bolt'));
  ok('spellSummary 不分大小寫（"fire bolt"）', vm.spellSummary('fire bolt') === spellsMap['Fire Bolt']);
  ok('spellSummary(物件 name_en) 回傳簡述', vm.spellSummary({ name_en: 'Mage Hand' }) === spellsMap['Mage Hand']);
  ok('spellSummary(物件 id) 以法術清單對回 name_en', vm.spellSummary({ id: 'magic-missile-phb', name: '魔法飛彈', level: 1 }) === spellsMap['Magic Missile'], vm.spellSummary({ id: 'magic-missile-phb', name: '魔法飛彈', level: 1 }));
  ok('spellSummary 查不到回空字串', vm.spellSummary('不存在的法術') === '' && vm.spellSummary(null) === '');

  // ---------- C. 建角精靈法術 fieldset（法師 1 級） ----------
  group('C. 建角精靈 法術 (法師)');
  vm.isEditMode = false;
  try { w.localStorage.removeItem('dnd_creation_draft_v1'); } catch (e) {}
  if (typeof vm.openCreateWizard === 'function') {
    vm.openCreateWizard(); await wait(200);
    if (vm.createDraft && vm.createDraft.showDraftPrompt) { vm.createDiscardDraft && vm.createDiscardDraft(); await wait(150); if (typeof vm.openCreateWizard === 'function') { vm.openCreateWizard(); await wait(150); } }
    vm.createChooseClass && vm.createChooseClass('wizard'); await wait(200);
    vm.createNext && vm.createNext(); await wait(150);
    vm.createChooseBackground && vm.createChooseBackground('侍僕'); await wait(150);
    vm.createNext && vm.createNext(); await wait(150);
    vm.createChooseRace && vm.createChooseRace('人類'); await wait(150);
    vm.createNext && vm.createNext(); await wait(150);
    if (vm.createSetAbilityMode) vm.createSetAbilityMode('manual');
    ['str','dex','con','int','wis','cha'].forEach((k, i) => vm.createSetAbility && vm.createSetAbility(k, [8,14,14,15,12,10][i]));
    await wait(100);
    ['str','dex','con','int','wis','cha'].forEach(k => vm.createBlurAbility && vm.createBlurAbility(k));
    await wait(150);
    vm.createNext && vm.createNext(); await wait(300);
    for (let i = 0; i < 4 && vm.createDraft && vm.createDraft.wizardStep < 4; i++) { vm.createNext && vm.createNext(); await wait(150); }
    await wait(300);
  }
  const fs = doc.querySelector('[data-create-spell-fieldset]');
  ok('建角精靈出現 [data-create-spell-fieldset]', !!fs);
  if (fs) {
    const cantrips = Array.from(vm.createCantripPool || []);
    const lv1 = Array.from(vm.createLevel1SpellPool || []);
    ok('法師戲法池非空', cantrips.length > 0, cantrips.length);
    ok('法師 1 環池非空', lv1.length > 0, lv1.length);
    const descs = Array.from(fs.querySelectorAll('[data-create-spell-desc]'));
    ok('[data-create-spell-desc] 數量＝戲法＋1 環選項數', descs.length === cantrips.length + lv1.length, [descs.length, cantrips.length + lv1.length]);
    ok('每個 [data-create-spell-desc] 非空且等於 JSON 簡述', descs.every(e => e.textContent.trim().length > 0 && Object.values(spellsMap).includes(e.textContent.trim())), descs.length);
    ok('簡述 class 為 block text-[11px] leading-snug text-gray-500', descs.every(e => e.className.trim() === 'block text-[11px] leading-snug text-gray-500'), descs[0] && descs[0].className);
    const ids = descs.map(e => e.id);
    ok('簡述 id 全部唯一且非空', ids.every(Boolean) && new Set(ids).size === ids.length, ids.length);
    const cks = Array.from(fs.querySelectorAll('input[type="checkbox"][data-create-cantrip], input[type="checkbox"][data-create-spell]'));
    ok('建角法術 checkbox 數量＝戲法＋1 環選項數', cks.length === cantrips.length + lv1.length, cks.length);
    ok('每個 checkbox aria-describedby 含其簡述 id 且指向存在的元素', cks.every(i => {
      const ad = (i.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      return ad.length >= 1 && ad.every(id => !!doc.getElementById(id)) && ad.some(id => { const el = doc.getElementById(id); return el && el.hasAttribute('data-create-spell-desc'); });
    }), cks.slice(0, 2).map(i => [i.id, i.getAttribute('aria-describedby')]));
    ok('label 改用 items-start', cks.every(i => { const l = i.closest('label'); return !!l && /items-start/.test(l.className) && !/\bitems-center\b/.test(l.className); }));
    ok('簡述位於 label 內、名稱 span 之下', descs.every(e => { const l = e.closest('label'); return !!l && !!l.querySelector('input[type="checkbox"]'); }));
    // 錯誤狀態：未選足按下一步 → aria-describedby 同時含簡述 id 與錯誤 id
    if (typeof vm.createNext === 'function' && vm.createDraft && vm.createDraft.wizardStep === 4) {
      try { vm.createDraft.spells = { cantrips: [], known: [], prepared: [], spellbook: [] }; } catch (e) {}
      await wait(150);
      vm.createNext(); await wait(250);
      const errEl = fs.querySelector('[data-create-spell-error]');
      const cks2 = Array.from(fs.querySelectorAll('input[type="checkbox"][data-create-cantrip]'));
      ok('錯誤時 checkbox aria-describedby 同時含簡述 id 與錯誤 id', !!errEl && cks2.length === cantrips.length && cks2.every(i => {
        const ad = (i.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
        return ad.includes(errEl.id) && ad.some(id => { const el = doc.getElementById(id); return el && el.hasAttribute('data-create-spell-desc'); });
      }), cks2[0] && cks2[0].getAttribute('aria-describedby'));
      if (typeof vm.createPrev === 'function') vm.createPrev(); await wait(150);
    }
  }
  if (typeof vm.createDiscardDraft === 'function') { try { vm.createDiscardDraft(); } catch (e) {} }
  await wait(200);

  // ---------- D. 升級精靈 盜賊 2→3 詭術師 ----------
  group('D. 升級精靈 法術步驟 (盜賊 2→3 詭術師)');
  let ch = null;
  try { if (typeof vm.createNewChar === 'function') { vm.createNewChar(); ch = vm.selectedChar; } } catch (e) { jsErrors.push('createNewChar: ' + e.message); }
  if (ch) {
    Object.assign(ch, {
      name: '測試盜賊', level: 2, hp: { current: 20, max: 20, temp: 0 },
      abilities: { str: 10, dex: 16, con: 14, int: 14, wis: 10, cha: 10 }, abilityBonus: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
      classes: [{ name_en: 'rogue', name: '盜賊', level: 2 }],
      spellbook: [], spellsText: '', feats: [], skills: {}, profSaves: {}, worldProgress: {}, inventory: []
    });
  }
  await wait(250);
  if (vm.selectedChar && typeof vm.openLevelupWizard === 'function') {
    vm.isEditMode = false;
    try { vm.activeModule = 'classes'; } catch (e) {}
    try { if (vm.currentView) vm.currentView = 'characters'; } catch (e) {}
    await wait(200);
    vm.openLevelupWizard(); await wait(300);
    if (!vm.levelupOpen) ok('升級精靈開啟失敗：' + (vm.levelupError || ''), false, vm.levelupError);
    else {
      // 職業 / 子職業 / 下一步 直到法術步驟
      if (vm.levelupStep && vm.levelupStep.kind === 'class') { vm.levelupChooseClass('rogue'); await wait(200); }
      
      let reached = false;
      for (let i = 0; i < 10; i++) {
        const step = vm.levelupStep;
        if (!step) break;
        if (step.kind === 'spells') { reached = true; break; }
        if (step.kind === 'subclass') { vm.levelupChooseSubclass('Arcane Trickster'); await wait(150); vm.levelupNext && vm.levelupNext(); await wait(200); }
        else if (vm.levelupNext) { vm.levelupNext(); await wait(150); }
        else break;
      }
      await wait(250);
      await wait(200);
      const optBoxes = Array.from(doc.querySelectorAll('#lu-spell-options input[data-lu-spell]'));
      const luDescs = Array.from(doc.querySelectorAll('#lu-spell-options [data-lu-spell-desc]'));
      ok('升級精靈走到法術步驟並出現 #lu-spell-options 選項', reached && !!doc.getElementById('lu-spell-options') && optBoxes.length > 0, [reached, optBoxes.length]);
      ok('[data-lu-spell-desc] 數量＝選項數', luDescs.length === optBoxes.length, [luDescs.length, optBoxes.length]);
      ok('每個升級簡述非空且等於 JSON', luDescs.every(e => e.textContent.trim().length > 0 && Object.values(spellsMap).includes(e.textContent.trim())), luDescs.length);
      ok('簡述 class 為 block text-[11px] leading-snug text-gray-500', luDescs.every(e => e.className.trim() === 'block text-[11px] leading-snug text-gray-500'), luDescs[0] && luDescs[0].className);
      ok('「Mage Hand」的簡述存在', luDescs.some(e => e.textContent.trim() === spellsMap['Mage Hand']), spellsMap['Mage Hand']);
      ok('簡述 id 唯一且 checkbox aria-describedby 指向它', (() => { const ids = luDescs.map(e => e.id); if (!ids.every(Boolean) || new Set(ids).size !== ids.length) return false; return optBoxes.every(i => { const ad = (i.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean); return ad.length === 1 && ad[0] === i.parentElement.querySelector('[data-lu-spell-desc]').id && !!doc.getElementById(ad[0]); }); })(), optBoxes[0] && optBoxes[0].getAttribute('aria-describedby'));
      ok('學派標籤 data-lu-school 仍在', doc.querySelectorAll('#lu-spell-options [data-lu-school]').length > 0, doc.querySelectorAll('#lu-spell-options [data-lu-school]').length);
      ok('「必選」標籤 data-lu-required 仍在（法師之手）', doc.querySelectorAll('#lu-spell-options [data-lu-required]').length === 1);
      // 選滿戲法（依 step.counts.cantrips）後，其餘戲法 checkbox 應被停用（與學派限制／選滿停用邏輯同一套 checked/disabled 綁定）
      const need = Number((vm.levelupStep && vm.levelupStep.counts && vm.levelupStep.counts.cantrips) || 0);
      const cantripBoxes = () => Array.from(doc.querySelectorAll('#lu-spell-options input[data-lu-spell^="cantrips:"]'));
      const names = cantripBoxes().map(i => i.getAttribute('data-lu-spell'));
      let clicked = 0;
      for (const nm of names) {
        if (clicked >= need) break;
        const b = doc.querySelector('#lu-spell-options input[data-lu-spell="' + nm + '"]');
        if (b && !b.disabled) { b.click(); clicked++; await wait(120); }
      }
      await wait(150);
      const after = cantripBoxes().filter(i => i.disabled && !i.checked);
      ok('選滿戲法後其餘 checkbox 停用（disabled 邏輯仍在）', need > 0 && clicked === need && (vm.levelupPartial.spells.cantrips || []).length === need && after.length > 0,
        [need, clicked, (vm.levelupPartial.spells.cantrips || []).length, after.length]);
      if (vm.cancelLevelup) vm.cancelLevelup();
    }
  } else ok('有選取中的角色可開升級精靈', false);
  await wait(150);

  // ---------- E. 法術分頁 檢視／編輯 ----------
  group('E. 法術分頁 檢視／編輯');
  ch = vm.selectedChar;
  ok('有選取中的角色（selectedChar）', !!ch);
  if (ch) {
    ch.spellbook = [{ id: 'magic-missile-phb', name: '魔法飛彈', level: 1 }, { name_en: 'Fire Bolt', name: '火焰箭', level: 0 }];
    await wait(200);
    vm.activeModule = 'spells'; await wait(200);
    if (vm.activeModule !== 'spells') { vm.activeModule = 'spells'; await wait(200); }
    vm.isEditMode = false; await wait(200);
    const viewSum = Array.from(doc.querySelectorAll('[data-spell-summary]'));
    ok('檢視模式有 2 個 [data-spell-summary]', viewSum.length === 2, viewSum.length);
    const texts = viewSum.map(e => e.textContent.trim());
    ok('檢視模式文字等於 JSON 對應簡述', texts.includes(spellsMap['Magic Missile']) && texts.includes(spellsMap['Fire Bolt']), texts);
    ok('檢視簡述 class 為 text-[11px] leading-snug text-gray-600', viewSum.every(e => e.tagName === 'P' && e.className.trim() === 'text-[11px] leading-snug text-gray-600'), viewSum[0] && viewSum[0].className);
    vm.isEditMode = true; await wait(300);
    const lbl = Array.from(doc.querySelectorAll('label')).find(l => /法術書 \(目前習得\)/.test(l.textContent || ''));
    const bookRows = lbl ? lbl.parentElement.querySelectorAll('[data-spell-summary]') : [];
    ok('編輯模式「法術書 (目前習得)」列也有 2 個 [data-spell-summary]', bookRows.length === 2, bookRows.length);
    ok('法術書列簡述文字與 JSON 一致', Array.from(bookRows).map(e => e.textContent.trim()).sort().join('|') === [spellsMap['Magic Missile'], spellsMap['Fire Bolt']].sort().join('|'), Array.from(bookRows).map(e => e.textContent.trim()));
    // 新增法術搜尋清單
    const addBox = doc.querySelector('input[placeholder="搜尋法術名稱..."]');
    const addWrap = addBox ? (addBox.closest('.border-blue-100') || addBox.closest('div')) : null;
    const addDescs = addWrap ? Array.from(addWrap.querySelectorAll('[data-spell-summary]')) : [];
    const addListItems = addWrap ? Array.from(addWrap.querySelectorAll('.max-h-48 > div')) : [];
    ok('編輯模式「新增法術」清單每項名稱下都有 [data-spell-summary]', addListItems.length > 50 && addDescs.length === addListItems.length, [addDescs.length, addListItems.length]);
    ok('新增法術清單簡述文字皆非空且取自 JSON', addDescs.length > 0 && addDescs.every(e => Object.values(spellsMap).includes(e.textContent.trim())), addDescs.slice(0, 2).map(e => e.textContent));
    ok('新增法術清單原本 line-clamp-2 預覽仍在', !!addWrap && addWrap.querySelectorAll('.line-clamp-2').length > 0);
    vm.isEditMode = false;
  }

  ok('jsdom 無 console.error（Vue 執行期錯誤）', jsErrors.length === 0, jsErrors.slice(0, 2));
  finish();
})().catch(e => { console.log('  FAIL 未預期例外: ' + (e && e.stack || e)); fail++; finish(); });

var finished = false;
function finish() {
  if (finished) return;
  finished = true;
  console.log('\n' + (fail === 0 ? 'PASS' : 'FAIL') + ': ' + pass + ' passed, ' + fail + ' failed');
  if (fail) { console.log('失敗項：\n - ' + fails.join('\n - ')); process.exit(1); }
}
