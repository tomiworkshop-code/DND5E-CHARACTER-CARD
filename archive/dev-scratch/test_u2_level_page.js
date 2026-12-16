/* U2 餘項：「升級」併入角色頁「職業與等級」逐級頁（jsdom 掛載測試）。
 * 執行（cwd = repo 根）：NODE_PATH=/home/node/.openclaw/workspace/agent-color/node_modules node archive/dev-scratch/test_u2_level_page.js
 * 需求：本機 /tmp/vue.global.prod.js（離線 Vue），否則 SKIP。
 * 驗證：角色頁「升一級」按鈕、頁內展開（非獨立 modal）；HP 由玩家輸入（兩種方式說明＋該角色平均值）；
 *       未填 HP 不可確認；填入後 hp.max 與 levelLog.hpGain = 輸入值；等級紀錄入口仍在；
 *       舊升級按鈕導向職業與等級頁；DM 唯讀停用；滿級不顯示；無 levelLog 舊角色可升級；SW v37／版本字串。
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

(async () => {
  await wait(1200);
  const w = dom.window, doc = w.document;
  const vm = w.__vm;
  ok('Vue app 掛載成功（window.__vm 存在）', !!vm);
  if (!vm) { finish(); return; }
  ok('無升級相關 JS 錯誤', jsErrors.filter(e => /levelup|levelpage|levelPage|levelup-wizard/i.test(e)).length === 0, jsErrors.slice(0, 3));
  ok('class-choices 已載入', !!vm.levelupData && !!vm.levelupData.choices && !!(vm.levelupData.choices.classes && vm.levelupData.choices.classes.fighter));

  // 建立戰士 L1（本地世界），體質 14（+2）→ 本級平均 HP = d10 平均 6 + 2 = 8
  const ch = w.DND5E_CHAR.defaultChar();
  ch.name = '升級戰士';
  ch.classes = [{ name_en: 'fighter', name: 'Fighter', level: 1 }];
  ch.hp = { current: 10, max: 30, temp: 0 };
  ch.abilities = { str: 10, dex: 12, con: 14, int: 10, wis: 10, cha: 10 };
  ch.abilityBonus = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  ch.feats = [];
  vm.chars.push(ch);
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID;
  vm.currentView = 'characters';
  vm.selectedCharId = ch.id;
  await wait(200);
  vm.activeModule = 'classes';
  await wait(150);

  ok('本地世界 sessionMode=local', vm.sessionMode === 'local', vm.sessionMode);

  // ---- 1. 角色頁「職業與等級」內有「升一級」按鈕 ----
  const block = doc.querySelector('[data-classes-timeline] [data-cls-block]');
  ok('角色頁職業逐級區塊存在', !!block);
  const addBtn = block && block.querySelector('[data-levelup-start]');
  ok('職業區塊內有「升一級」按鈕', !!addBtn && /升一級/.test(addBtn.textContent || ''), addBtn && addBtn.textContent);
  const addLabel = addBtn ? (addBtn.getAttribute('aria-label') || '') : '';
  ok('「升一級」accessible name 含角色名與「升至第 2 級」', /升級戰士/.test(addLabel) && /升至第 2 級/.test(addLabel), addLabel);
  ok('「升一級」按鈕未停用（local）', !!addBtn && addBtn.disabled === false);
  ok('「升一級」位於 <ol> 之外的職業區塊底部', !!addBtn && !addBtn.closest('ol[data-cls-levels]'));
  ok('原本獨立升級精靈 modal 不在 DOM（未開）', !doc.querySelector('[role="dialog"] #levelup-wizard'));
  ok('等級紀錄入口按鈕仍在', !!doc.querySelector('#level-history-btn') && /等級紀錄/.test(doc.querySelector('#level-history-btn').textContent));

  // ---- 2. 舊升級按鈕導向新頁 ----
  vm.activeModule = 'story'; await wait(80);
  const topBtn = Array.from(doc.querySelectorAll('button')).find(b => /^\s*升級\s*$/.test((b.textContent || '').replace(/\s+/g, ' ').trim()) && !b.hasAttribute('data-levelup-start'));
  ok('頂部舊「升級」按鈕仍在', !!topBtn);
  const topLabel = topBtn ? (topBtn.getAttribute('aria-label') || '') : '';
  ok('頂部升級按鈕 accessible name 提及角色名', /升級戰士/.test(topLabel) || /升級戰士/.test(topBtn ? topBtn.getAttribute('title') || '' : ''), topLabel);
  vm.activeModule = 'story'; await wait(60);
  if (topBtn) { topBtn.dispatchEvent(new w.Event('click')); await wait(150); }
  ok('點頂部升級按鈕 → 導向職業與等級頁', vm.activeModule === 'classes', vm.activeModule);
  ok('導向後角色頁職業區塊出現', !!doc.querySelector('[data-classes-timeline]'));
  ok('在職業與等級檢視頁：頂部升級隱藏，只留頁內「升一級」', !doc.querySelector('[data-levelup-top]') && !!doc.querySelector('[data-classes-timeline] [data-levelup-start]'));

  // ---- 3. 按「升一級」→ 頁內展開第 2 級卡片（非獨立 modal） ----
  const addBtn2 = doc.querySelector('[data-classes-timeline] [data-levelup-start]');
  if (addBtn2) { addBtn2.dispatchEvent(new w.Event('click')); await wait(150); }
  ok('升級區已開啟（levelupOpen=true）', vm.levelupOpen === true);
  const page = doc.querySelector('[data-levelup-page]');
  ok('升級卡片在角色頁內（[data-levelup-page] 位於 [data-classes-timeline] 內）', !!page && !!page.closest('[data-classes-timeline]'));
  ok('升級內容不是 role=dialog / aria-modal 的獨立 modal', !doc.querySelector('[data-levelup-page][role="dialog"]') && !doc.querySelector('[data-levelup-page][aria-modal="true"]'));
  ok('升級卡片標題為「第 2 級」', !!page && /第\s*2\s*級/.test(page.textContent || ''), page && (page.textContent || '').slice(0, 80));
  ok('第一步為選職業（kind=class）', vm.levelupStep && vm.levelupStep.kind === 'class', vm.levelupStep && vm.levelupStep.kind);
  ok('升級區含取消按鈕', !!page && Array.from(page.querySelectorAll('button')).some(b => /取消/.test(b.textContent || '')));

  // 選職業 → 戰士 L1→2（只有預覽前）
  vm.levelupChooseClass('fighter'); await wait(120);
  ok('選職業後進入預覽（preview）', vm.levelupStep && vm.levelupStep.kind === 'preview', vm.levelupStep && vm.levelupStep.kind);

  // ---- 4. HP 輸入：label、兩種方式說明、本級平均值數字、未填不可確認 ----
  const hpInput = doc.querySelector('[data-levelup-page] [data-levelup-hp]');
  ok('升級卡片有 HP 輸入框', !!hpInput && hpInput.tagName === 'INPUT');
  ok('HP 輸入框為 number 且 min=1', !!hpInput && hpInput.getAttribute('type') === 'number' && String(hpInput.getAttribute('min')) === '1', hpInput && [hpInput.getAttribute('type'), hpInput.getAttribute('min')]);
  const hpId = hpInput && hpInput.getAttribute('id');
  const hpLabel = hpId ? doc.querySelector('label[for="' + hpId + '"]') : hpInput && hpInput.closest('label');
  ok('HP 輸入框有對應 <label>', !!hpLabel && /HP/.test(hpLabel.textContent || ''), hpLabel && hpLabel.textContent);
  const hpBox = hpInput ? hpInput.closest('[data-levelup-hp-box]') || hpInput.parentElement.parentElement : null;
  const hpHelp = hpBox ? hpBox.textContent : '';
  ok('HP 說明含「平均值」＝生命骰平均＋體質調整值', /平均值/.test(hpHelp) && /生命骰平均/.test(hpHelp) && /體質調整值/.test(hpHelp), hpHelp.slice(0, 200));
  ok('HP 說明含「隨機」＝擲 1 粒生命骰＋體質調整值', /隨機/.test(hpHelp) && /擲\s*1\s*粒生命骰/.test(hpHelp), hpHelp.slice(0, 200));
  ok('HP 說明顯示本級實際平均值數字（d10 → 6，體質 +2 → 8）', /(d10|d\s*10)/i.test(hpHelp) && /\b8\b/.test(hpHelp) && /6/.test(hpHelp), hpHelp.slice(0, 300));
  ok('HP 輸入框不自動代填（placeholder/空值）', !!hpInput && hpInput.value === '', hpInput && hpInput.value);
  const commitBtn = doc.querySelector('[data-levelup-page] [data-levelup-commit]');
  ok('預覽頁有確認升級按鈕', !!commitBtn);
  ok('未填 HP 時不可確認升級（按鈕 disabled）', !!commitBtn && commitBtn.disabled === true, commitBtn && commitBtn.disabled);
  ok('未填 HP 時 levelupCanCommit=false', vm.levelupCanCommit === false, vm.levelupCanCommit);
  ok('未填時有文字說明（不只顏色）', !!doc.querySelector('[data-levelup-page]') && /HP/.test(doc.querySelector('[data-levelup-page] [data-levelup-hp-missing]') ? doc.querySelector('[data-levelup-page] [data-levelup-hp-missing]').textContent : doc.querySelector('[data-levelup-page]').textContent));
  // 輸入 0 也不可確認
  if (hpInput) {
    hpInput.value = '0'; hpInput.dispatchEvent(new w.Event('input')); await wait(80);
  }
  ok('HP 輸入 0 不可確認升級', vm.levelupCanCommit === false, vm.levelupCanCommit);
  // 輸入 5（玩家選的平均值 6+2 以外數字）
  if (hpInput) {
    hpInput.value = '5'; hpInput.dispatchEvent(new w.Event('input')); await wait(120);
  }
  ok('填入 HP=5 後可確認升級', vm.levelupCanCommit === true, vm.levelupCanCommit);
  ok('填入後確認按鈕可按下', !!doc.querySelector('[data-levelup-page] [data-levelup-commit]') && doc.querySelector('[data-levelup-page] [data-levelup-commit]').disabled === false);

  // ---- 5. 確認升級：hp.max +5、levelLog.2.hpGain = 5 ----
  const maxBefore = ch.hp.max;
  const commitBtn2 = doc.querySelector('[data-levelup-page] [data-levelup-commit]');
  if (commitBtn2) { commitBtn2.dispatchEvent(new w.Event('click')); await wait(300); }
  ok('提交後升到 2 級', ch.classes[0].level === 2, ch.classes[0].level);
  ok('HP max 加 5（30→35）', ch.hp.max === maxBefore + 5, { before: maxBefore, after: ch.hp.max });
  const log2 = ch.classes[0].levelLog && ch.classes[0].levelLog['2'];
  ok('levelLog.2 存在且 hpGain=5', !!log2 && log2.hpGain === 5, log2 && log2.hpGain);
  ok('提交後升級區關閉', vm.levelupOpen === false);
  const insts = JSON.parse(w.localStorage.getItem('dnd_instances_v2') || '{}');
  const inst = insts[ch.id + '@' + vm.LOCAL_WORLD_ID];
  ok('已走既有存檔路徑寫入（levelLog.2.hpGain=5）', !!inst && inst.mechanical.classes[0].levelLog && inst.mechanical.classes[0].levelLog['2'] && inst.mechanical.classes[0].levelLog['2'].hpGain === 5, inst && inst.mechanical.classes[0].levelLog);
  ok('levelLog 不新增資料欄位形狀（source/level/hpGain）', !!log2 && log2.source === 'wizard' && log2.level === 2 && Object.keys(log2).indexOf('hpGain') !== -1);

  // ---- 6. 取消不寫入 ----
  const addBtn3 = doc.querySelector('[data-classes-timeline] [data-levelup-start]');
  ok('升到 2 級後「升一級」按鈕仍存在（未滿級）', !!addBtn3);
  if (addBtn3) { addBtn3.dispatchEvent(new w.Event('click')); await wait(120); }
  ok('再次開啟為第 3 級', vm.levelupOpen === true && /第\s*3\s*級/.test((doc.querySelector('[data-levelup-page]') || {}).textContent || ''));
  const snapCh = JSON.stringify(ch);
  vm.cancelLevelup(); await wait(100);
  ok('取消後升級區關閉且角色不變', vm.levelupOpen === false && JSON.stringify(ch) === snapCh);

  // ---- 7. 無 levelLog 的舊角色可升級 ----
  const oldCh = w.DND5E_CHAR.defaultChar();
  oldCh.id = 'c_u2_legacy_' + Date.now();
  oldCh.name = '老冒險者';
  oldCh.classes = [{ name_en: 'fighter', name: 'Fighter', level: 4 }];
  oldCh.hp = { current: 20, max: 50, temp: 0 };
  oldCh.abilities = ch.abilities; oldCh.abilityBonus = ch.abilityBonus; oldCh.feats = [];
  vm.chars.push(oldCh);
  vm.selectedCharId = oldCh.id; await wait(150);
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID; await wait(100);
  vm.activeModule = 'classes'; await wait(100);
  const oldAdd = doc.querySelector('[data-classes-timeline] [data-levelup-start]');
  ok('無 levelLog 舊角色仍顯示「升一級」', !!oldAdd && oldAdd.disabled === false);
  if (oldAdd) { oldAdd.dispatchEvent(new w.Event('click')); await wait(120); }
  ok('舊角色可開啟升級區', vm.levelupOpen === true);
  ok('舊角色已顯示第 4 級逐級列表', !!doc.querySelector('[data-classes-timeline] [data-cls-level="4"]'));
  vm.cancelLevelup(); await wait(60);

  // ---- 8. DM 世界唯讀：停用＋文字說明 ----
  const dmCh = w.DND5E_CHAR.defaultChar();
  dmCh.id = 'c_u2_dm_' + Date.now();
  dmCh.name = 'DM 角色';
  dmCh.classes = [{ name_en: 'fighter', name: 'Fighter', level: 1 }];
  dmCh.hp = { current: 10, max: 30, temp: 0 };
  dmCh.abilities = ch.abilities; dmCh.abilityBonus = ch.abilityBonus; dmCh.feats = [];
  vm.chars.push(dmCh);
  vm.worlds.push({ id: 'w_dm_u2', name: 'DM 世界', type: 'dm' });
  await wait(120);
  vm.selectedCharId = dmCh.id; await wait(120);
  vm.selectedWorldKey = 'w_dm_u2'; await wait(150);
  vm.activeModule = 'classes'; await wait(100);
  ok('DM 世界 sessionMode 非 local', vm.sessionMode !== 'local', vm.sessionMode);
  const dmAdd = doc.querySelector('[data-classes-timeline] [data-levelup-start]');
  ok('DM 世界「升一級」停用', !!dmAdd && dmAdd.disabled === true, dmAdd && dmAdd.disabled);
  const dmNote = doc.querySelector('[data-classes-timeline] [data-levelup-dm-note]');
  ok('DM 世界有唯讀文字說明', !!dmNote && /DM/.test(dmNote.textContent || ''), dmNote && dmNote.textContent);
  ok('DM 世界：職業與等級檢視頁不重複顯示頂部升級', !doc.querySelector('[data-levelup-top]'));
  vm.activeModule = 'story'; await wait(100);
  ok('DM 世界：其他分頁仍有頂部升級捷徑', !!doc.querySelector('[data-levelup-top]'));
  vm.activeModule = 'classes'; await wait(100);

  // ---- 9. 滿級（20）不顯示「升一級」 ----
  const maxCh = w.DND5E_CHAR.defaultChar();
  maxCh.id = 'c_u2_max_' + Date.now();
  maxCh.classes = [{ name_en: 'fighter', name: 'Fighter', level: 20, subclass_en: 'Champion' }];
  maxCh.abilities = ch.abilities; maxCh.abilityBonus = ch.abilityBonus; maxCh.feats = [];
  vm.chars.push(maxCh);
  vm.selectedCharId = maxCh.id; await wait(120);
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID; await wait(150);
  vm.activeModule = 'classes'; await wait(120);
  ok('滿級 20 不出現「升一級」', !doc.querySelector('[data-classes-timeline] [data-levelup-start]'));

  // ---- 10. 舊職業分頁編輯表單標「進階編輯」 ----
  vm.selectedCharId = ch.id; await wait(120);
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID; await wait(80);
  vm.activeModule = 'classes'; vm.isEditMode = true; await wait(150);
  ok('舊職業編輯表單仍在', !!doc.querySelector('[data-cls-edit-form]'));
  ok('舊職業編輯表單標為「進階編輯」', /進階編輯/.test((doc.querySelector('[data-cls-edit-advanced]') || {}).textContent || ''));
  vm.isEditMode = false; await wait(80);

  // ---- 11. 版本字串與 SW ----
  const sw = fs.readFileSync(path.join(REPO, 'v2/service-worker.js'), 'utf8');
  ok('SW CACHE = dnd-v2-v41', /const CACHE = 'dnd-v2-v41'/.test(sw), (sw.match(/const CACHE = '([^']+)'/) || [])[1]);
  ok('index.html 版本字串 v2.9.10 · Build 1216.3', /v2\.9\.10 · Build 1216\.3/.test(html));
  ok('側欄顯示版本與 APP_VERSION 一致（無舊版本字串）', !/Build 1210\.3|Build 1215\.1/.test(html) && (html.match(/v2\.9\.10 · Build 1216\.3/g)||[]).length >= 2);

  finish();

  function finish() {
    console.log('\n================ U2 職業與等級合併頁結果 (jsdom) ================');
    console.log('PASS: ' + pass + '  FAIL: ' + fail);
    if (fail) { console.log('失敗:\n - ' + fails.join('\n - ')); process.exit(1); }
    console.log('全部通過');
    process.exit(0);
  }
})().catch(e => { console.error(e); process.exit(1); });
