/* B 期升級精靈（UI）jsdom 動態掛載測試。
 * 執行（cwd = repo 根）：node archive/dev-scratch/test_levelup_ui_jsdom.js
 * 需求：本機 /tmp/vue.global.prod.js（離線 Vue），否則 SKIP。
 * 驗證：v2 掛載後於本地世界開精靈；取消後原卡不變；完成流程後升一級；
 *        DM 世界提交按鈕停用；service-worker ASSETS 含 level-rules.js／levelup-wizard.js／class-choices.json 且 CACHE=v27。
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
function ok(name, cond, extra) { if (cond) { pass++; console.log('  ✅ ' + name); } else { fail++; fails.push(name); console.log('  ❌ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra).slice(0, 300) : '')); } }

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

(async () => {
  await wait(1200); // 等 app mount + 規則資料載入
  const w = dom.window, doc = w.document;
  const vm = w.__vm;
  ok('Vue app 掛載成功（window.__vm 存在）', !!vm);
  if (!vm) { finish(); return; }
  ok('無精靈相關 TypeError/ReferenceError', jsErrors.filter(e => /levelup|wizard|levelupDiv|LEVELUP/i.test(e)).length === 0, jsErrors.slice(0, 3));

  // 建立戰士 L1，指定本地世界
  const ch = w.DND5E_CHAR.defaultChar();
  ch.name = '升級戰士';
  ch.classes = [{ name_en: 'fighter', name: 'Fighter', level: 1 }];
  ch.hp = { current: 10, max: 30, temp: 0 };
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID;   // 先設世界，避免換角色 watcher 重置內頁
  vm.chars = [ch];
  vm.currentView = 'characters';
  vm.selectedCharId = ch.id;
  await wait(150);
  vm.activeModule = 'classes';
  await wait(100);

  ok('本地世界 sessionMode=local', vm.sessionMode === 'local', vm.sessionMode);
  ok('精靈外掛已載入（DND5E_LEVELUP_WIZARD 存在）', !!w.DND5E_LEVELUP_WIZARD);
  // levelupData.choices 是整份 class-choices.json（頂層含 classes/choices），故檢查 classes.fighter。
  ok('class-choices 已載入成功', !!vm.levelupData && !!vm.levelupData.choices && !!(vm.levelupData.choices.classes && vm.levelupData.choices.classes.fighter), vm.levelupData && vm.levelupData.loaded);

  // ===== 本地世界：開精靈 =====
  const beforeLevel = ch.classes[0].level, beforeMax = ch.hp.max;
  ok('levelupBtnEnabled（local）', vm.levelupBtnEnabled === true, vm.levelupBtnEnabled);
  vm.openLevelupWizard();
  await wait(80);
  ok('精靈已開啟', vm.levelupOpen === true);
  ok('第一步為選職業', vm.levelupStep && vm.levelupStep.kind === 'class', vm.levelupStep);
  // U2：升級精靈已併入角色頁「職業與等級」頁內（非獨立 modal）。
  ok('DOM 有頁內升級卡片與 fieldset/legend', !!doc.querySelector('[data-levelup-page]') && !!doc.querySelector('[data-levelup-page] fieldset legend'));

  // 取消後原卡不變
  vm.levelupChooseClass('fighter'); await wait(50);
  vm.cancelLevelup();
  await wait(80);
  ok('取消後精靈關閉', vm.levelupOpen === false);
  ok('取消後原卡不變（等級）', ch.classes[0].level === beforeLevel);
  ok('取消後原卡不變（HP max）', ch.hp.max === beforeMax);

  // 完成流程：戰士 L1→2 只有 HP 步驟，選職業 → 預覽 → 提交
  vm.openLevelupWizard(); await wait(80);
  vm.levelupChooseClass('fighter'); await wait(60);
  ok('選職業後到預覽', vm.levelupStep && vm.levelupStep.kind === 'preview', vm.levelupStep && vm.levelupStep.kind);
  // U2：HP 由玩家輸入本級增加值（以規則平均 6 代入，維持 30→36 斷言）。
  ok('未填 HP 時不可提交（U2）', vm.levelupCanCommit === false, vm.levelupCanCommit);
  vm.levelupHpSet('6'); await wait(80);
  const canCommitLocal = vm.levelupCanCommit === true;
  ok('填 HP 後本地世界可提交（levelupCanCommit=true）', canCommitLocal, vm.levelupCanCommit);
  // 提交按鈕存在且可按下
  const btn = doc.querySelector('[data-levelup-page] [data-levelup-commit]');
  ok('提交按鈕存在', !!btn);
  if (btn) ok('提交按鈕未停用', btn.disabled === false);
  // 連按兩次
  vm.commitLevelup(); await wait(200);
  vm.commitLevelup(); await wait(200);
  ok('完成流程後升一級（等級 2，不是 3）', ch.classes[0].level === 2, ch.classes[0].level);
  ok('HP max 已加固定增量（30→36，預設體質 +0）', ch.hp.max === 36, ch.hp.max);
  ok('提交後精靈關閉並顯示完成', vm.levelupOpen === false && !!vm.levelupResult, { open: vm.levelupOpen, r: vm.levelupResult });
  // 持久化（走既有存檔路徑）
  const insts = JSON.parse(w.localStorage.getItem('dnd_instances_v2') || '{}');
  const inst = insts[ch.id + '@' + vm.LOCAL_WORLD_ID];
  ok('已走既有存檔路徑寫入 dnd_instances_v2', !!inst && inst.mechanical.classes[0].level === 2, inst && inst.mechanical.classes && inst.mechanical.classes[0]);

  // ===== DM 世界：新 L1 戰士走到最終預覽（只 HP 步驟）→ 提交鍵必存在且 disabled =====
  const dmCh = w.DND5E_CHAR.defaultChar();
  dmCh.name = 'DM 戰士';
  dmCh.id = 'c_dm_fighter_' + Date.now();
  dmCh.classes = [{ name_en: 'fighter', name: 'Fighter', level: 1 }];
  dmCh.hp = { current: 10, max: 30, temp: 0 };
  dmCh.abilities = { str: 10, dex: 12, con: 14, int: 16, wis: 10, cha: 13 };
  dmCh.abilityBonus = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  dmCh.feats = [];
  vm.chars.push(dmCh);
  vm.worlds.push({ id: 'w_dm_test', name: 'DM 測試世界', type: 'dm' });
  await wait(150);
  vm.selectedWorldKey = 'w_dm_test';
  await wait(150);
  ok('DM 世界 sessionMode 非 local', vm.sessionMode !== 'local', vm.sessionMode);
  ok('DM 世界可開升級預覽按鈕', vm.levelupBtnEnabled === true, vm.levelupBtnEnabled);
  vm.cancelLevelup(); await wait(40);
  vm.selectedCharId = dmCh.id;
  await wait(120);
  vm.selectedWorldKey = 'w_dm_test';
  await wait(120);
  vm.activeModule = 'classes'; // 換角色 watcher 會關閉內頁；U2 升級卡片在「職業與等級」頁內
  await wait(100);
  ok('DM 世界已選定（selectedWorldObj.type=dm）', vm.selectedWorldObj && vm.selectedWorldObj.type === 'dm', vm.selectedWorldKey);
  const lvBeforeDM = dmCh.classes[0].level, maxBeforeDM = dmCh.hp.max;
  const abBeforeDM = JSON.stringify(dmCh.abilityBonus), featsBeforeDM = (dmCh.feats || []).length;
  // Snapshot every localStorage key that mentions this character or the DM world.
  const snapKeys = () => {
    const out = {};
    for (let i = 0; i < w.localStorage.length; i++) {
      const k = w.localStorage.key(i);
      const v = w.localStorage.getItem(k) || '';
      if (v.indexOf(dmCh.id) !== -1 || v.indexOf('w_dm_test') !== -1) out[k] = v;
    }
    return out;
  };
  const snapBefore = snapKeys();
  vm.openLevelupWizard(); await wait(100);
  ok('DM 世界可開精靈預覽', vm.levelupOpen === true);
  vm.levelupChooseClass('fighter'); await wait(100);
  ok('DM 世界走到最終預覽（preview）', vm.levelupStep && vm.levelupStep.kind === 'preview', vm.levelupStep && vm.levelupStep.kind);
  ok('DM 世界 levelupCanCommit=false', vm.levelupCanCommit === false, { can: vm.levelupCanCommit, w: vm.selectedWorldObj && vm.selectedWorldObj.type, key: vm.selectedWorldKey, open: vm.levelupOpen, mode: vm.sessionMode });
  const dbtnNow = doc.querySelector('[data-levelup-page] [data-levelup-commit]');
  ok('DM 世界最終預覽的提交鍵必定存在', !!dbtnNow);
  vm.levelupHpSet('6'); await wait(60); // U2：即使填了 HP，DM 世界仍不可提交
  const dbtnNow2 = doc.querySelector('[data-levelup-page] [data-levelup-commit]');
  ok('DM 世界提交鍵必定 disabled', !!dbtnNow2 && dbtnNow2.disabled === true, dbtnNow2 && dbtnNow2.disabled);
  vm.commitLevelup(); await wait(300);
  vm.cancelLevelup(); await wait(200);
  ok('DM 世界提交無效（等級未變）', dmCh.classes[0].level === lvBeforeDM, dmCh.classes[0].level);
  ok('DM 世界提交無效（HP max 未變）', dmCh.hp.max === maxBeforeDM, dmCh.hp.max);
  ok('DM 世界提交無效（abilityBonus 未變）', JSON.stringify(dmCh.abilityBonus) === abBeforeDM, dmCh.abilityBonus);
  ok('DM 世界提交無效（feats 未變）', (dmCh.feats || []).length === featsBeforeDM, (dmCh.feats || []).length);
  const snapAfter = snapKeys();
  const changedKeys = Object.keys(snapAfter).filter(k => snapAfter[k] !== snapBefore[k]);
  ok('DM 世界未寫入該角色/該世界的新存檔或離線待同步紀錄', changedKeys.length === 0, changedKeys);

  // ===== 本地世界：戰士 3→4 ASI（已有子職）只加一次 abilityBonus =====
  const asiCh = w.DND5E_CHAR.defaultChar();
  asiCh.name = 'ASI 戰士';
  asiCh.id = 'c_asi_fighter_' + Date.now();
  asiCh.classes = [{ name_en: 'fighter', name: 'Fighter', level: 3, subclass_en: 'Champion' }];
  asiCh.hp = { current: 20, max: 52, temp: 0 };
  asiCh.abilities = { str: 10, dex: 12, con: 14, int: 16, wis: 10, cha: 13 };
  asiCh.abilityBonus = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  asiCh.feats = [];
  vm.chars.push(asiCh);
  vm.selectedCharId = asiCh.id;
  await wait(120);
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID;
  await wait(120);
  ok('ASI 角色本地 sessionMode=local', vm.sessionMode === 'local', vm.sessionMode);
  vm.openLevelupWizard(); await wait(100);
  vm.levelupChooseClass('fighter'); await wait(100);
  ok('戰士 3→4 第一步為 ASI', vm.levelupStep && vm.levelupStep.kind === 'asi', vm.levelupStep && vm.levelupStep.kind);
  vm.levelupAsiMode = 'score'; vm.levelupAsiA = 'con'; vm.levelupAsiB = '';
  vm.levelupApplyAsi(); await wait(100);
  vm.levelupHpSet('6'); await wait(80); // U2：填入本級 HP 增加值
  ok('ASI 後到預覽且可提交', vm.levelupCanCommit === true, { can: vm.levelupCanCommit, kind: vm.levelupStep && vm.levelupStep.kind });
  vm.commitLevelup(); await wait(300);
  ok('ASI 戰士升到 4 級', asiCh.classes[0].level === 4, asiCh.classes[0].level);
  ok('ASI：abilityBonus.con 只加一次（=2）', asiCh.abilityBonus.con === 2, asiCh.abilityBonus);
  ok('ASI：abilities 完全不變', asiCh.abilities.con === 14 && asiCh.abilities.str === 10 && asiCh.abilities.int === 16, asiCh.abilities);
  ok('ASI：feats 多一筆 type:asi', (asiCh.feats || []).length === 1 && asiCh.feats[0].type === 'asi', asiCh.feats);

  // Multi-pick choices must survive incomplete clicks; deselection invalidates committed picks.
  const bardCh = w.DND5E_CHAR.defaultChar();
  bardCh.id = 'c_bard_partial_' + Date.now();
  bardCh.classes = [{ name_en: 'bard', name: 'Bard', level: 2 }];
  bardCh.skills = ['奧秘', '歷史', '察覺', '說服'];
  vm.chars.push(bardCh);
  vm.selectedCharId = bardCh.id; await wait(100);
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID; await wait(100);
  vm.openLevelupWizard(); await wait(50);
  vm.levelupChooseClass('bard'); await wait(50);
  if (vm.levelupStep.kind === 'subclass') { vm.levelupChooseSubclass('College of Lore'); await wait(50); }
  if (vm.levelupStep.kind === 'spells') {
    const opt = vm.levelupStep.knownOptions[0];
    if (opt) { vm.levelupToggleSpell('known', opt.name_en || opt.name); await wait(30); }
  }
  for (let i = 0; i < 4 && vm.levelupStep && vm.levelupStep.kind !== 'choice' && vm.levelupStep.kind !== 'preview'; i++) {
    if (vm.levelupStep.canNext) { vm.levelupNext(); await wait(30); } else break;
  }
  const firstChoice = vm.levelupStep.kind === 'choice' ? vm.levelupStep : null;
  await (async () => { if (vm.levelupStep && vm.levelupStep.kind === 'preview') vm.levelupHpSet('5'); })(); await wait(40);
  ok('吟遊詩人升 3 級有多選選項', !!firstChoice && firstChoice.count > 1, vm.levelupStep && {kind: vm.levelupStep.kind, counts: vm.levelupStep.counts, count: vm.levelupStep.count, error: vm.levelupError});
  if (firstChoice && firstChoice.options.length >= firstChoice.count) {
    const picks = firstChoice.options.slice(0, firstChoice.count);
    vm.levelupToggleChoice(firstChoice.key, picks[0]); await wait(20);
    ok('第一個選項保留但不可進下一步', vm.levelupPartial.choice.length === 1 && vm.levelupStep.canNext === false);
    picks.slice(1).forEach(x => vm.levelupToggleChoice(firstChoice.key, x)); await wait(30);
    ok('選滿後可進下一步（或已到預覽＝待填 HP）', vm.levelupStep.canNext === true || (vm.levelupStep.kind === 'preview' && vm.levelupStep.hpGain === null && vm.levelupHpGain === null), vm.levelupStep);
    if (vm.levelupStep.kind === 'preview') { vm.levelupPrev(); await wait(30); }
    vm.levelupToggleChoice(firstChoice.key, picks[0]); await wait(20);
    ok('取消一項後不可進下一步', vm.levelupStep.canNext === false && vm.levelupPartial.choice.length === picks.length - 1, { kind: vm.levelupStep.kind, partial: vm.levelupPartial.choice });
  }
  await (async () => { if (vm.levelupStep && vm.levelupStep.kind === 'preview') vm.levelupHpSet('5'); })(); await wait(40);
  vm.cancelLevelup();
  const spellCh = w.DND5E_CHAR.defaultChar();
  spellCh.id = 'c_wiz_partial_' + Date.now();
  spellCh.classes = [{ name_en: 'wizard', name: 'Wizard', level: 9, subclass_en: 'School of Evocation' }];
  vm.chars.push(spellCh); vm.selectedCharId = spellCh.id; await wait(80);
  vm.openLevelupWizard(); await wait(40);
  vm.levelupChooseClass('wizard'); await wait(40);
  const sp = vm.levelupStep;
  ok('法師升 10 級有複數法術選項', sp.kind === 'spells' && Object.values(sp.counts).reduce((a, b) => a + b, 0) > 1, sp.counts);
  if (sp.kind === 'spells') {
    let first = true;
    for (const [group, options] of [['cantrips', sp.cantripOptions], ['known', sp.knownOptions], ['prepared', sp.preparedOptions], ['spellbook', sp.spellbookOptions]]) {
      for (const o of (options || []).slice(0, sp.counts[group] || 0)) {
        vm.levelupToggleSpell(group, o.name_en || o.name); await wait(10);
        if (first) { ok('首個法術保留但不可進下一步', vm.levelupPartial.spells[group].length === 1 && vm.levelupStep.canNext === false); first = false; }
      }
    }
    ok('所有法術選滿後可進下一步（或已到預覽＝待填 HP）', vm.levelupStep.canNext === true || (vm.levelupStep.kind === 'preview' && vm.levelupHpGain === null), vm.levelupStep && vm.levelupStep.kind);
  }
  vm.cancelLevelup();

  // ===== C 期：等級紀錄查看＋嚴格模式修改＋DM 唯讀 =====
  const lhCh = w.DND5E_CHAR.defaultChar();
  lhCh.id = 'c_lh_rogue_' + Date.now();
  lhCh.name = '紀錄盜賊';
  lhCh.classes = [{ name_en: 'rogue', name: 'Rogue', level: 4, subclass_en: 'Thief' }];
  lhCh.hp = { current: 10, max: 30, temp: 0 };
  lhCh.abilities = { str: 10, dex: 16, con: 14, int: 10, wis: 10, cha: 10 };
  lhCh.abilityBonus = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  lhCh.feats = [{ type: 'asi', applied: { dex: 2 } }];
  lhCh.abilityBonus.dex = 2;
  vm.chars.push(lhCh);
  vm.selectedCharId = lhCh.id; await wait(100);
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID; await wait(100);
  ok('等級紀錄模組已載入', !!w.DND5E_LEVEL_HISTORY);
  const lhBtn = doc.querySelector('#level-history-btn');
  ok('等級紀錄按鈕存在', !!lhBtn);
  if (lhBtn) { lhBtn.dispatchEvent(new w.Event('click')); await wait(100); }
  ok('等級紀錄面板開啟', !!doc.querySelector('#level-history-panel'));
  ok('顯示 4 級列', doc.querySelectorAll('#level-history-panel [data-lh-level]').length === 4, doc.querySelectorAll('#level-history-panel [data-lh-level]').length);
  ok('推定徽章出現', doc.querySelectorAll('#level-history-panel [data-lh-level]').length > 0 && /推定/.test(doc.querySelector('#level-history-panel').textContent));
  ok('本地世界可編輯（readOnly=false）', vm.levelHistoryReadOnly === false);
  // 嚴格模式：L4 ASI dex -> Lucky
  vm.levelHistoryEditLevel('rogue', 4); await wait(100);
  ok('修改對話框開啟', !!doc.querySelector('#level-history-edit'));
  ok('第 4 級不展示專精或子職業', !doc.querySelector('[data-lh-edit-choice="expertise"]') && !doc.querySelector('#lh-subclass'));
  ok('ASI 控制只出現在 ASI 級', !!doc.querySelector('#lh-feat') === false && /屬性提升/.test(doc.querySelector('#level-history-edit').textContent));
  const recorded = JSON.stringify(lhCh);
  vm.levelHistory.edit.asiType = 'feat'; vm.levelHistory.edit.feat = 'Lucky'; await wait(80);
  ok('專長有可見來源摘要和輔助描述', /幸運點/.test(doc.querySelector('#lh-feat-help').textContent) && doc.querySelector('#lh-feat').getAttribute('aria-describedby') === 'lh-feat-help');
  doc.querySelector('#lh-reset').click(); await wait(60);
  ok('還原本次未儲存修改，不關對話框', vm.levelHistory.editOpen && vm.levelHistory.edit.asiType === 'score' && vm.levelHistory.edit.feat === '');
  ok('還原不寫角色紀錄', JSON.stringify(lhCh) === recorded);
  vm.levelHistory.edit.asiType = 'feat'; vm.levelHistory.edit.feat = 'Lucky'; await wait(60);
  ok('自由修改預設關閉', vm.levelHistory.free === false);
  const saveBtn = doc.querySelector('#lh-save');
  ok('套用按鈕存在且可按下', !!saveBtn && saveBtn.disabled === false);
  vm.levelHistorySave(); await wait(200);
  const doneAffected = vm.levelHistory.affected.length > 0;
  if (doneAffected) {
    ok('影響警告出現', !!doc.querySelector('#lh-confirm-affected'));
    vm.levelHistoryConfirmAffected(); await wait(200);
  }
  ok('Lucky 已寫入 feats', lhCh.feats.some(f => f.type === 'feat' && f.name_en === 'Lucky'), lhCh.feats.map(f => f.name_en || f.name));
  ok('abilityBonus.dex 歸零', (lhCh.abilityBonus.dex || 0) === 0, lhCh.abilityBonus);
  ok('levelLog.4 已記錄', !!(lhCh.classes[0].levelLog && lhCh.classes[0].levelLog['4']), lhCh.classes[0].levelLog);
  const instLh = JSON.parse(w.localStorage.getItem('dnd_instances_v2') || '{}');
  const instLhHit = instLh[lhCh.id + '@' + vm.LOCAL_WORLD_ID];
  ok('改動走既有存檔路徑', !!instLhHit && !!(instLhHit.mechanical.classes[0].levelLog && instLhHit.mechanical.classes[0].levelLog['4']));

  // R1 #4：舊角色（無 levelLog）的推算選項要顯示在畫面上，超出各級數量的放「未定位」
  const lgCh = w.DND5E_CHAR.defaultChar();
  lgCh.id = 'c_lh_legacy_' + Date.now();
  lgCh.classes = [{ name_en: 'fighter', name: 'Fighter', level: 8, subclass_en: 'Battle Master',
    choices: { fighting_style: ['Defense'], maneuvers: ['Riposte', 'Parry', 'Trip Attack', 'Menacing Attack', 'Precision Attack', 'Ambush'] } }];
  lgCh.feats = []; lgCh.abilityBonus = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  vm.chars.push(lgCh);
  vm.selectedWorldKey = vm.LOCAL_WORLD_ID;
  vm.selectedCharId = lgCh.id; await wait(150);
  if (!vm.levelHistory.open) { vm.levelHistoryOpen(); await wait(100); }
  vm.levelHistoryTab('fighter'); await wait(100);
  const panelLg = doc.querySelector('#level-history-panel');
  ok('舊角色選項以職業鍵顯示（戰鬥風格）', !!panelLg.querySelector('[data-lh-choice-key="fighting_style"]'), panelLg.textContent.slice(0, 200));
  ok('L3 顯示戰技 3 項', !!doc.querySelector('[data-lh-level="3"] [data-lh-choice-key="battle_master_maneuvers"]'));
  ok('L7 顯示戰技 2 項', !!doc.querySelector('[data-lh-level="7"] [data-lh-choice-key="battle_master_maneuvers"]'));
  ok('多出的戰技在未定位（未定位）', /未定位/.test(panelLg.textContent) && !!panelLg.querySelector('[data-lh-unplaced="1"]'), panelLg.textContent.slice(0, 300));
  const lgSnap = JSON.stringify(lgCh);
  vm.levelHistoryEditLevel('fighter', 3); await wait(80);
  const man = doc.querySelector('[data-lh-edit-choice="battle_master_maneuvers"]');
  const firstMan = man && man.querySelector('input[type="checkbox"]');
  ok('L3 戰鬥大師只顯示本級戰技', !!man && !doc.querySelector('[data-lh-edit-choice="fighting_style"]'));
  ok('戰技有中性來源說明與 aria-describedby', !!firstMan && /來源：(PHB|XGE|TCE)/.test(doc.getElementById(firstMan.getAttribute('aria-describedby')).textContent));
  ok('子職業選單有說明', /後續子職業選項|子職業路線/.test(doc.querySelector('#lh-subclass-help').textContent) && doc.querySelector('#lh-subclass').getAttribute('aria-describedby') === 'lh-subclass-help');
  ok('戰鬥大師說明用本地摘要', /戰技/.test(doc.querySelector('#lh-subclass-help').textContent));
  [...man.querySelectorAll('button')].find(b => /清除/.test(b.textContent)).click(); await wait(40);
  ok('清除本級戰技只改草稿', (vm.levelHistory.edit.choices.battle_master_maneuvers || []).length === 0 && JSON.stringify(lgCh) === lgSnap);
  vm.levelHistory.edit.subclass = 'Champion'; await wait(60);
  ok('切到勇士後隱藏戰鬥大師戰技', !doc.querySelector('[data-lh-edit-choice="battle_master_maneuvers"]'));
  doc.querySelector('#lh-reset').click(); await wait(60);
  ok('還原恢復子職與戰技且不儲存', vm.levelHistory.edit.subclass === 'Battle Master' && vm.levelHistory.edit.choices.battle_master_maneuvers.length === 3 && JSON.stringify(lgCh) === lgSnap);
  vm.levelHistoryCancelEdit(); await wait(40);
  vm.levelHistoryEditLevel('fighter', 4); await wait(80);
  ok('L4 不顯示戰技／子職業', !doc.querySelector('[data-lh-edit-choice]') && !doc.querySelector('#lh-subclass'));
  vm.levelHistoryCancelEdit(); await wait(40);
  vm.levelHistoryEditLevel('fighter', 7); await wait(80);
  ok('L7 再次顯示兩項戰技', /需 2/.test((doc.querySelector('[data-lh-edit-choice="battle_master_maneuvers"] legend') || {}).textContent || ''));
  vm.levelHistory.editOpen = false;

  // DM 世界：唯讀
  const dmLh = w.DND5E_CHAR.defaultChar();
  dmLh.id = 'c_lh_dm_' + Date.now();
  dmLh.classes = [{ name_en: 'fighter', name: 'Fighter', level: 3, subclass_en: 'Champion' }];
  dmLh.abilities = { str: 10, dex: 12, con: 14, int: 16, wis: 10, cha: 13 };
  dmLh.abilityBonus = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  dmLh.feats = [];
  vm.chars.push(dmLh);
  vm.selectedWorldKey = 'w_dm_test';
  vm.selectedCharId = dmLh.id; await wait(150);
  vm.selectedWorldKey = 'w_dm_test'; await wait(150);
  vm.levelHistory.editOpen = false; await wait(50);
  ok('DM 世界等級紀錄唯讀', vm.levelHistoryReadOnly === true);
  if (!vm.levelHistory.open) { vm.levelHistoryOpen(); await wait(100); }
  ok('DM 世界顯示唯讀提示', /DM 託管世界/.test((doc.querySelector('#level-history-panel') || { textContent: '' }).textContent));
  const dmSnap = JSON.stringify({ classes: dmLh.classes, feats: dmLh.feats, bonus: dmLh.abilityBonus });
  vm.levelHistoryEditLevel('fighter', 3); await wait(80);
  vm.levelHistory.edit.subclass = 'Battle Master';
  vm.levelHistorySave(); await wait(150);
  ok('DM 世界修改被拒（角色不變）', JSON.stringify({ classes: dmLh.classes, feats: dmLh.feats, bonus: dmLh.abilityBonus }) === dmSnap);
  ok('DM 世界無 levelLog', !dmLh.classes[0].levelLog);
  vm.levelHistoryCancelEdit && vm.levelHistoryCancelEdit();

  // U0: offline/online are navigation only; keep the selected DM world untouched.
  w.HTMLElement.prototype.scrollIntoView = function() { this.dataset.scrolled = 'yes'; };
  const worldBeforeNav = vm.selectedWorldKey;
  vm.switchView('dashboard'); await wait(60);
  const actions = [...doc.querySelectorAll('button.quick-tile')];
  ok('U0 shows separate offline/online actions', actions.some(b => /線下出團/.test(b.textContent)) && actions.some(b => /線上出團/.test(b.textContent)));
  const offlineAction = actions.find(b => /線下出團/.test(b.textContent));
  offlineAction.click(); await wait(60);
  ok('offline action opens local dice', vm.viewTitle === '出團' && doc.getElementById('local-dice-entry')?.dataset.scrolled === 'yes');
  vm.switchView('dashboard'); await wait(60);
  const onlineAction = actions.find(b => /線上出團/.test(b.textContent));
  onlineAction.click(); await wait(60);
  ok('online action focuses room code', doc.activeElement?.id === 'online-room-id');
  ok('navigation preserves selected world', vm.selectedWorldKey === worldBeforeNav);

  // ===== service-worker 檢查 =====
  const sw = fs.readFileSync(path.join(REPO, 'v2/service-worker.js'), 'utf8');
  ok('SW CACHE version >= v29', Number((sw.match(/const CACHE = 'dnd-v2-v(\d+)'/) || [])[1]) >= 29);
  ok('SW ASSETS 含 ../shared/level-history.js', sw.includes("'../shared/level-history.js'"));
  ok('SW ASSETS 含 ../shared/level-rules.js', sw.includes("'../shared/level-rules.js'"));
  ok('SW ASSETS 含 ../shared/levelup-wizard.js', sw.includes("'../shared/levelup-wizard.js'"));
  ok('SW ASSETS contains class-choices', sw.includes("'../data/class-choices.json'"));
  ok('U0 art and about image are cached', sw.includes("'../assets/ui/parchment-bg.jpg'") && sw.includes("'../tomi-avatar.jpg'"));

  finish();

  function finish() {
    console.log('\n================ B 期升級精靈 UI 結果 (jsdom) ================');
    console.log('PASS: ' + pass + '  FAIL: ' + fail);
    if (fail) { console.log('失敗:\n - ' + fails.join('\n - ')); process.exit(1); }
    console.log('✅ 全部通過');
    process.exit(0);
  }
})().catch(e => { console.error(e); process.exit(1); });
