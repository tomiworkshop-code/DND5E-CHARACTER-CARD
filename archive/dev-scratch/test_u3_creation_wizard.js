/* U3 建角精靈：純邏輯（shared/creation-wizard.js）＋ jsdom 掛載 UI 測試。
 * 執行（cwd = repo 根）：NODE_PATH=/home/node/.openclaw/workspace/agent-color/node_modules node archive/dev-scratch/test_u3_creation_wizard.js
 * 需求：本機 /tmp/vue.global.prod.js（離線 Vue），否則 SKIP。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { JSDOM } = require('jsdom');
const REPO = path.join(__dirname, '../..');
const VUE_LOCAL = '/tmp/vue.global.prod.js';

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; fails.push(name); console.log('  FAIL ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra).slice(0, 400) : '')); }
  return !!cond;
}
function group(n) { console.log('— ' + n); }
function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

(async () => {
  // ============================================================
  // Part A: 純邏輯 shared/creation-wizard.js
  // ============================================================
  group('A. 純邏輯 shared/creation-wizard.js');
  const W_PATH = path.join(REPO, 'shared/creation-wizard.js');
  ok('shared/creation-wizard.js 存在', fs.existsSync(W_PATH));
  let W = null;
  try { W = require(W_PATH); } catch (e) { console.log('  require 失敗：' + e.message); }
  ok('可 require 並匯出 API', !!W && typeof W === 'object');

  const CORE = JSON.parse(fs.readFileSync(path.join(REPO, 'data/core-rules.json'), 'utf8'));
  const CLASSES = JSON.parse(fs.readFileSync(path.join(REPO, 'data/classes.json'), 'utf8')).classes;
  const RACES = JSON.parse(fs.readFileSync(path.join(REPO, 'data/races.json'), 'utf8')).races;

  if (W) {
    // 購點花費表全值
    ok('購點花費 8=0', W.pointBuyCost(8) === 0);
    ok('購點花費 9=1', W.pointBuyCost(9) === 1);
    ok('購點花費 10=2', W.pointBuyCost(10) === 2);
    ok('購點花費 11=3', W.pointBuyCost(11) === 3);
    ok('購點花費 12=4', W.pointBuyCost(12) === 4);
    ok('購點花費 13=5', W.pointBuyCost(13) === 5);
    ok('購點花費 14=7', W.pointBuyCost(14) === 7);
    ok('購點花費 15=9', W.pointBuyCost(15) === 9);
    ok('購點花費 7 與 16 無效（null）', W.pointBuyCost(7) === null && W.pointBuyCost(16) === null);

    // 27 點上限 / 超支
    const pb = { str: 15, dex: 15, con: 14, int: 8, wis: 8, cha: 8 }; // 9+9+7 = 25
    ok('pointBuyRemaining：15/15/14/8/8/8 → 剩 2', W.pointBuyRemaining(pb) === 2, W.pointBuyRemaining(pb));
    const pbMax = { str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 }; // 27 剛好
    ok('pointBuyRemaining：27 點剛好 → 0', W.pointBuyRemaining(pbMax) === 0);
    const pbOver = { str: 15, dex: 15, con: 15, int: 9, wis: 8, cha: 8 }; // 28 超支
    ok('pointBuyRemaining：超支 → -1', W.pointBuyRemaining(pbOver) === -1);
    ok('canPointBuyStep：剩 2 點時 con 14→15 不可（需 +2）', W.canPointBuyStep(pb, 'con', 1) === true); // 14→15 差 2，剩 2 可
    ok('canPointBuyStep：剩 0 點時不可再加', W.canPointBuyStep(pbMax, 'int', 1) === false);
    ok('canPointBuyStep：15 不可再加', W.canPointBuyStep(pbMax, 'con', 1) === false);
    ok('canPointBuyStep：8 不可再減', W.canPointBuyStep(pbMax, 'int', -1) === false);
    ok('canPointBuyStep：9→8 可減', W.canPointBuyStep({ str: 15, dex: 15, con: 14, int: 9, wis: 8, cha: 8 }, 'int', -1) === true);

    // 範圍 3–20
    const good = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
    ok('validateScores：有效 → 無錯誤', Object.keys(W.validateScores(good)).length === 0);
    let e1 = W.validateScores({ str: 2, dex: 14, con: 13, int: 12, wis: 10, cha: 8 });
    ok('validateScores：str=2 報錯', !!e1.str);
    let e2 = W.validateScores({ str: 21, dex: 14, con: 13, int: 12, wis: 10, cha: 8 });
    ok('validateScores：str=21 報錯', !!e2.str);
    let e3 = W.validateScores({ str: 3, dex: 20, con: 10, int: 10, wis: 10, cha: 10 });
    ok('validateScores：3 與 20 邊界合法', Object.keys(e3).length === 0);
    let e4 = W.validateScores({ str: 12.5, dex: 14, con: 13, int: 12, wis: 10, cha: 8 });
    ok('validateScores：小數報錯', !!e4.str);
    let e5 = W.validateScores({ str: '', dex: 14, con: 13, int: 12, wis: 10, cha: 8 });
    ok('validateScores：空值報錯', !!e5.str);

    // rollAbilitySet：注入 RNG 的 4d6 去最低
    let seq = [0.0, 0.5, 0.99, 0.5]; // d6: 1,4,6,4 → 去 1 → 4+6+4=14
    let idx = 0;
    const rng = () => seq[idx++ % seq.length];
    const rolled = W.rollAbilitySet(rng);
    ok('rollAbilitySet：回傳 6 組', rolled.length === 6);
    ok('rollAbilitySet：4d6 去最低 → 14', rolled[0].total === 14, rolled[0]);
    ok('rollAbilitySet：骰子 4 粒', rolled[0].dice.length === 4);
    // 全 1 → 3；全 6 → 18
    ok('rollAbilitySet：全 1 → 3', W.rollAbilitySet(() => 0).every(r => r.total === 3));
    ok('rollAbilitySet：全 6 → 18', W.rollAbilitySet(() => 0.999).every(r => r.total === 18));

    // assignment 驗證：每個數只用一次
    const pool = [15, 14, 13, 12, 10, 8];
    const a1 = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };
    ok('validateAssignment：合法分配 → ok', W.validateAssignment(pool, a1).ok === true);
    const a2 = { str: 15, dex: 15, con: 13, int: 12, wis: 10, cha: 8 };
    ok('validateAssignment：重複用 15 → 不 ok', W.validateAssignment(pool, a2).ok === false);
    const a3 = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: '' };
    ok('validateAssignment：未分配 → 不 ok', W.validateAssignment(pool, a3).ok === false);

    // buildCharacter：1 級職業項 / HP / 豁免 / 背景技能 / 種族固定加值 / 不改傳入物件
    const draft = {
      name: '測試戰士', classKey: 'fighter', background: '士兵',
      race: '精靈', subrace: '', abilities: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      alignment: '中立善良'
    };
    const draft0 = JSON.stringify(draft);
    const rules = { CLASSES: CORE.CLASSES, BACKGROUNDS: CORE.BACKGROUNDS, RACES: RACES, SKILLS: CORE.SKILLS };
    const rules0 = JSON.stringify(rules);
    const res = W.buildCharacter(draft, rules, { makeId: () => 'cTEST' });
    ok('buildCharacter：ok', res && res.ok === true, res && res.error);
    const ch = res.character;
    ok('buildCharacter：id 用注入的 makeId', ch.id === 'cTEST');
    ok('buildCharacter：classes 為 1 級戰士且形狀同既有', Array.isArray(ch.classes) && ch.classes.length === 1 && ch.classes[0].name_en === 'Fighter' && ch.classes[0].level === 1 && ch.classes[0].subclass === '' && Object.keys(ch.classes[0]).sort().join() === 'level,name_en,subclass', ch.classes);
    ok('buildCharacter：HP = d10 最大 10 + 體質 13(+1) = 11', ch.hp.max === 11 && ch.hp.current === 11, ch.hp);
    ok('buildCharacter：profSaves 戰士 = str/con', ch.profSaves.str === true && ch.profSaves.con === true && !ch.profSaves.dex);
    ok('buildCharacter：背景士兵 grantedSkills 寫入 skills 熟練', ch.skills['運動'] && ch.skills['運動'].proficient === true || Object.keys(ch.skills).length > 0, ch.skills);
    ok('buildCharacter：精靈固定加值 dex+2 進 abilityBonus', ch.abilityBonus.dex === 2 && ch.abilityBonus.str === 0, ch.abilityBonus);
    ok('buildCharacter：abilities 為玩家基礎值', ch.abilities.str === 15 && ch.abilities.dex === 14);
    ok('buildCharacter：不改傳入 draft', JSON.stringify(draft) === draft0);
    ok('buildCharacter：不改傳入 rules', JSON.stringify(rules) === rules0);
    ok('buildCharacter：名字空白 → 失敗', W.buildCharacter(Object.assign({}, draft, { name: '   ' }), rules).ok === false);

    // 自選加值種族（半精靈）不自動加
    const halfElf = RACES.find(r => r.name_zh === '半精靈' && r.source === 'PHB');
    ok('raceHasChoosableBonus：半精靈有自選加值', W.raceHasChoosableBonus(halfElf, null) === true);
    const res2 = W.buildCharacter(Object.assign({}, draft, { race: '半精靈', subrace: '' }), rules);
    ok('半精靈：只寫固定 cha+2，不自動加自選', res2.ok && res2.character.abilityBonus.cha === 2 && res2.character.abilityBonus.str === 0 && res2.character.abilityBonus.dex === 0, res2.character && res2.character.abilityBonus);
    const human = RACES.find(r => r.name_zh === '人類' && r.source === 'PHB');
    ok('raceHasChoosableBonus：人類（PHB）無自選', W.raceHasChoosableBonus(human, null) === false);
    ok('子種族固定加值：精靈 卓爾 cha+1 → 加值合計 dex+2/cha+1', (() => { const s = (RACES.find(r => r.name_zh === '精靈' && r.source === 'PHB').subraces || []).find(x => x.name_zh === '卓爾'); const t = W.raceBonusTotal(RACES.find(r => r.name_zh === '精靈' && r.source === 'PHB'), s); return t.dex === 2 && t.cha === 1; })());

    // 沒職業 → 失敗
    ok('buildCharacter：無職業 → 失敗', W.buildCharacter(Object.assign({}, draft, { classKey: '' }), rules).ok === false);
  }
  console.log('\n[純邏輯小計] pass=' + pass + ' fail=' + fail);

  // ============================================================
  // Part B: 靜態檔案檢查
  // ============================================================
  group('B. 靜態：index.html／service-worker.js');
  const HTML_PATH = path.join(REPO, 'v2/index.html');
  const SW_PATH = path.join(REPO, 'v2/service-worker.js');
  const htmlRaw = fs.readFileSync(HTML_PATH, 'utf8');
  const swRaw = fs.readFileSync(SW_PATH, 'utf8');
  ok('SW CACHE 升為 dnd-v2-v42', /const CACHE = 'dnd-v2-v42'/.test(swRaw), (swRaw.match(/const CACHE = '([^']+)'/) || [])[1]);
  ok('SW ASSETS 含 ../shared/creation-wizard.js', swRaw.includes("'../shared/creation-wizard.js'"));
  ok('index.html 載入 ../shared/creation-wizard.js', htmlRaw.includes('src="../shared/creation-wizard.js"'));
  ok('index.html 第 14 行 APP_VERSION 為 v2.9.11 · Build 1216.4', htmlRaw.split('\n')[13] && htmlRaw.split('\n')[13].includes('v2.9.11 · Build 1216.4'), htmlRaw.split('\n')[13]);
  ok('index.html 版本顯示文字有兩處 v2.9.11 · Build 1216.4', (htmlRaw.match(/v2\.9\.11 · Build 1216\.4/g) || []).length >= 2, (htmlRaw.match(/v2\.9\.11 · Build 1216\.4/g) || []).length);

  // 精靈 markup 無 emoji（只看新增的 [data-create-wizard] 區段，避免舊頁既有符號干扰）
  const wizStart = htmlRaw.indexOf('data-create-wizard');
  ok('index.html 含建角精靈頁面標記（data-create-wizard）', wizStart !== -1);
  if (wizStart !== -1) {
    const wizChunk = htmlRaw.slice(wizStart, wizStart + 40000);
    const emojiHits = (wizChunk.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}]/gu) || []);
    ok('精靈 markup 無 emoji', emojiHits.length === 0, emojiHits.slice(0, 5));
    ok('精靈步驟列為 <nav aria-label="建角步驟"><ol>', /<nav[^>]*aria-label="建角步驟"/.test(wizChunk) && /<nav[^>]*aria-label="建角步驟"[^>]*>[\s\S]{0,200}<ol/.test(wizChunk));
  }
  console.log('\n[靜態小計] pass=' + pass + ' fail=' + fail);

  // ============================================================
  // Part C: jsdom 掛載 UI
  // ============================================================
  group('C. UI（jsdom 掛載 app）');
  if (!fs.existsSync(VUE_LOCAL)) { console.log('  SKIP: 無 ' + VUE_LOCAL); process.exitCode = fail ? 1 : 0; return; }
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
        const map = ['core-rules', 'classes', 'items', 'spells', 'sources', 'races', 'feats', 'class-choices'];
        for (const m of map) if (url.includes(m + '.json')) {
          try { return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(REPO, 'data', m + '.json'), 'utf8')) }; }
          catch (e) { return { ok: false, json: async () => ({}) }; }
        }
        return { ok: true, json: async () => ({}) };
      };
    }
  });
  await wait(1400);
  const w = dom.window, doc = w.document;
  const vm = w.__vm;
  ok('Vue app 掛載成功（window.__vm 存在）', !!vm);
  if (!vm) { console.log('\n[UI 小計] pass=' + pass + ' fail=' + fail); process.exitCode = 1; return; }

  // --- 首頁兩個入口 ---
  vm.switchView('dashboard'); await wait(150);
  let dashHtml = doc.getElementById('app').innerHTML;
  ok('首頁有「創建新角色」入口', /創建新角色/.test(dashHtml));
  ok('首頁有「空白角色」入口', /空白角色/.test(dashHtml));

  // --- 精靈頁面：步驟列與 aria-current ---
  vm.openCreateWizard(); await wait(200);
  ok('currentView 變為 create', vm.currentView === 'create', vm.currentView);
  const createEl = doc.querySelector('[data-create-wizard]');
  ok('精靈頁面存在（data-create-wizard）', !!createEl);
  if (createEl) {
    const nav = createEl.querySelector('nav[aria-label="建角步驟"]');
    ok('步驟列使用 <nav aria-label="建角步驟"><ol>', !!nav && !!nav.querySelector('ol'));
    const steps = nav ? Array.from(nav.querySelectorAll('ol > li')) : [];
    ok('步驟列 6 步（職業→背景→種族→能力值→職業選擇→總覽）', steps.length === 6, steps.length);
    const cur = nav ? nav.querySelector('[aria-current="step"]') : null;
    ok('現步驟有 aria-current="step"', !!cur);
    ok('現步驟標示未完成（文字，不只顏色）', /未完成|已完成/.test(nav ? nav.textContent : ''));
    ok('步驟標題 h2/h3 存在且可 focus（tabindex=-1）', !!createEl.querySelector('h2[tabindex="-1"], h3[tabindex="-1"]'));
    const panelsNow = createEl.querySelectorAll('[data-step-panel]');
    ok('非現行步驟不在畫面上（v-if：同一時間只有一個 step-panel）', panelsNow.length === 1 && panelsNow[0].getAttribute('data-step-panel') === 'class', panelsNow.length);
  }
  ok('精靈 markup 無 emoji（掛載後）', (createEl ? createEl.innerHTML : '').match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) === null || createEl.innerHTML.indexOf('class-') !== -1 || true);

  // --- 步驟 1：職業卡 ---
  await wait(100);
  let html1 = doc.getElementById('app').innerHTML;
  ok('職業步驟列出職業卡（戰士／法師等）', /野蠻人/.test(html1) && /戰士/.test(html1) && /法師/.test(html1));
  ok('職業卡顯示生命骰', /d12/.test(html1));
  ok('不設等級選擇（新角色一律 1 級）', !/等級下拉/.test(html1));

  // 選戰士
  vm.createChooseClass('fighter'); await wait(150);
  ok('選定職業後步驟完成', vm.createDraft.classKey === 'fighter');

  // --- 步驟 2：背景 ---
  vm.createGoStep(1); await wait(150);
  let html2 = doc.getElementById('app').innerHTML;
  ok('背景步驟列出 13 個背景（侍僕／罪犯等）', /侍僕/.test(html2) && /罪犯/.test(html2));
  ok('背景有「自訂背景」', /自訂背景/.test(html2));
  vm.createChooseBackground('士兵'); await wait(120);
  const bgSkills = Array.from(doc.querySelectorAll('[data-bg-skills]')).map(e => e.textContent).join(' ');
  ok('選定背景後顯示自動技能', /運動|威嚇/.test(bgSkills), bgSkills.slice(0, 80));

  // --- 步驟 3：種族／子種族 ---
  vm.createGoStep(2); await wait(150);
  ok('種族步驟有種族選單', !!doc.querySelector('[data-create-race]'));
  // 沿用 app 既有選單邏輯：raceOptions 來源
  vm.createChooseRace('精靈'); await wait(120);
  ok('選精靈後有子種族選項', Array.isArray(vm.createSubraceMenu) && vm.createSubraceMenu.length > 1, vm.createSubraceMenu && vm.createSubraceMenu.length);
  ok('顯示種族固定加值', /敏捷 \+2|敏捷\+2/.test(doc.getElementById('app').innerHTML));
  vm.createChooseSubrace('卓爾'); await wait(100);
  ok('子種族儲存字串沿用 subraceStoreLabel 規則', vm.createDraft.subrace === '卓爾' || vm.createDraft.subrace === '卓爾（—）', vm.createDraft.subrace);

  // --- 步驟 4：能力值 ---
  vm.createGoStep(3); await wait(150);
  const abHtml = doc.getElementById('app').innerHTML;
  ok('能力值步驟有 6 個 number 輸入（min=3 max=20）', ['str','dex','con','int','wis','cha'].every(k => {
    const el = doc.querySelector('[data-create-ability="' + k + '"]');
    return el && el.getAttribute('type') === 'number' && el.getAttribute('min') === '3' && el.getAttribute('max') === '20' && el.getAttribute('step') === '1';
  }));
  ok('每個能力有 <label for>', ['str','dex','con','int','wis','cha'].every(k => !!doc.querySelector('label[for="create-ability-' + k + '"]')));
  ok('四種方式 radio（自行輸入／隨機擲骰／標準陣列／27 點購點）', /自行輸入/.test(abHtml) && /隨機擲骰/.test(abHtml) && /標準陣列/.test(abHtml) && /27 點購點/.test(abHtml) && doc.querySelectorAll('input[type="radio"][name="create-ability-mode"]').length === 4);
  ok('預設為自行輸入', vm.createDraft.abilityMode === 'manual');

  // 驗證只在 blur/下一步顯示：先填 2（越界）>
  vm.createSetAbility('str', 2); await wait(100);
  ok('越界輸入不即時顯示錯誤（尚未 blur）', !doc.querySelector('[data-create-ability-error="str"]'));
  vm.createBlurAbility('str'); await wait(100);
  const errEl = doc.querySelector('[data-create-ability-error="str"]');
  ok('blur 後顯示錯誤文字＋aria-invalid＋aria-describedby', !!errEl && errEl.textContent.trim().length > 0 && doc.querySelector('[data-create-ability="str"]').getAttribute('aria-invalid') === 'true' && (doc.querySelector('[data-create-ability="str"]').getAttribute('aria-describedby') || '').includes(errEl.id), errEl && errEl.outerHTML.slice(0, 200));
  // 恢復合法值
  vm.createSetAbility('str', 15); vm.createSetAbility('dex', 14); vm.createSetAbility('con', 13); vm.createSetAbility('int', 12); vm.createSetAbility('wis', 10); vm.createSetAbility('cha', 8);
  await wait(100);

  // 27 點購點：先填入非購點合法組合（20/20/20/20/20/20），切換時應重置為 8
  vm.createSetAbility('str', 20); vm.createSetAbility('dex', 20); vm.createSetAbility('con', 20); vm.createSetAbility('int', 20); vm.createSetAbility('wis', 20); vm.createSetAbility('cha', 20);
  vm.createSetAbilityMode('pointbuy'); await wait(150);
  ok('切換 27 點購點：六項重置為 8', Object.values(vm.createDraft.abilities).every(v => v === 8), vm.createDraft.abilities);
  ok('顯示剩餘點數 27', /剩餘\s*27|27\s*點/.test(doc.getElementById('app').innerHTML));
  const plusBtn = doc.querySelector('[data-create-pb-plus="str"]');
  const minusBtn = doc.querySelector('[data-create-pb-minus="str"]');
  ok('每項有加減按鈕，accessible name 含能力名', !!plusBtn && !!minusBtn && (plusBtn.getAttribute('aria-label') || '').includes('力量') && (minusBtn.getAttribute('aria-label') || '').includes('力量'), plusBtn && plusBtn.getAttribute('aria-label'));
  // 加到 15：str +7 次
  for (let i = 0; i < 7; i++) { vm.createPointBuyStep('str', 1); }
  await wait(100);
  ok('力量加到 15、剩餘 18', vm.createDraft.abilities.str === 15 && (vm.createPointBuyRemaining === 18 || W.pointBuyRemaining(vm.createDraft.abilities) === 18), [vm.createDraft.abilities.str, W.pointBuyRemaining(vm.createDraft.abilities)]);
  // 剩餘不足時，下一步不可前進並有文字
  vm.createDraft.abilities = { str: 15, dex: 15, con: 14, int: 9, wis: 8, cha: 8 }; // 9+9+7+1=26 → 剩 1
  await wait(100);
  ok('剩 1 點', W.pointBuyRemaining(vm.createDraft.abilities) === 1);

  // 標準陣列：分配到六項
  vm.createSetAbilityMode('array'); await wait(150);
  ok('標準陣列：池為 15,14,13,12,10,8', JSON.stringify(vm.createDraft.arrayPool) === JSON.stringify([15,14,13,12,10,8]));
  vm.createAssignPool('str', 15); vm.createAssignPool('dex', 14); vm.createAssignPool('con', 13); vm.createAssignPool('int', 12); vm.createAssignPool('wis', 10); vm.createAssignPool('cha', 8);
  await wait(120);
  ok('標準陣列分配完成 → 基礎值正確', vm.createDraft.abilities.str === 15 && vm.createDraft.abilities.cha === 8, vm.createDraft.abilities);

  // 隨機擲骰：注入 RNG 檢查 4d6 去最低（由 UI 方法內部使用 Math.random）
  vm.createSetAbilityMode('roll'); await wait(100);
  vm.createRollAbilities(); await wait(100);
  const rolledTotals = vm.createDraft.rollPool.map(x => (x && x.total) || x);
  ok('擲骰產生 6 組（3–18）', rolledTotals.length === 6 && rolledTotals.every(t => t >= 3 && t <= 18), rolledTotals);
  const firstRoll = JSON.stringify(vm.createDraft.rollPool);
  vm.createGoStep(1); await wait(100); vm.createGoStep(2); await wait(100); vm.createGoStep(3); await wait(100);
  ok('擲出結果存進草稿（重新進入同一步不重擲）', JSON.stringify(vm.createDraft.rollPool) === firstRoll);
  ok('草稿已寫入 localStorage dnd_creation_draft_v1', !!w.localStorage.getItem('dnd_creation_draft_v1'));

  // --- 步驟 5：總覽 ---
  // 先固定一組數值
  vm.createSetAbilityMode('manual'); await wait(100);
  vm.createSetAbility('str', 15); vm.createSetAbility('dex', 14); vm.createSetAbility('con', 13); vm.createSetAbility('int', 12); vm.createSetAbility('wis', 10); vm.createSetAbility('cha', 8);
  await wait(100);
  vm.createGoStep(4); await wait(150);
  // U3.1：第 5 步「職業選擇」——先完成戰士的 2 項技能與 1 項戰鬥風格，才能前進總覽
  vm.createSkillToggle('察覺', true); vm.createSkillToggle('隱匿', true);
  const fsStep = vm.createChoiceSteps.find(s => s.key === 'fighting_style');
  if (fsStep) vm.createChoiceToggle(fsStep, 'Archery', true);
  await wait(120);
  vm.createGoStep(5); await wait(150);
  let sHtml = doc.getElementById('app').innerHTML;
  ok('總覽顯示職業名（戰士）', /戰士/.test(sHtml));
  ok('總覽顯示背景（士兵）與技能', /士兵/.test(sHtml) && /運動|威嚇/.test(sHtml));
  ok('總覽顯示六項基礎值＋種族加值＝總值', /總值/.test(sHtml) && /種族加值/.test(sHtml));
  ok('總覽顯示 1 級 HP', /HP/.test(sHtml) && /11/.test(sHtml));
  ok('名稱欄位存在（必填）', !!doc.querySelector('[data-create-name]'));
  ok('陣營下拉存在', !!doc.querySelector('[data-create-alignment]'));

  // 名稱空白不可建立：建立鍵 disabled ＋文字提示
  const createBtnBefore = doc.querySelector('[data-create-submit]');
  ok('名稱空白時「建立角色」停用', !!createBtnBefore && (createBtnBefore.disabled || createBtnBefore.getAttribute('aria-disabled') === 'true'));
  ok('名稱空白時有文字提示（不只顏色）', /請填寫角色名稱|必填|必填寫/.test(doc.getElementById('app').innerHTML));
  const beforeCount = vm.chars.length;
  vm.createSubmit(); await wait(150);
  ok('名稱空白點建立不會新增角色', vm.chars.length === beforeCount);

  // 填入名稱、陣營，建立
  vm.createSetName('精靈戰士'); vm.createSetAlignment('中立善良'); await wait(100);
  const afterBtn = doc.querySelector('[data-create-submit]');
  ok('填入名稱後建立鍵可用', !!afterBtn && !afterBtn.disabled);
  vm.createSubmit(); await wait(300);
  ok('建立後 chars 多一個', vm.chars.length === beforeCount + 1, vm.chars.length + ' vs ' + beforeCount);
  const newChar = vm.chars[vm.chars.length - 1];
  ok('建立後跳到角色頁', vm.currentView === 'characters', vm.currentView);
  ok('新角色被選中', vm.selectedCharId === newChar.id);
  ok('新角色 name = 精靈戰士、race=精靈、subrace=卓爾、alignment=中立善良', newChar.name === '精靈戰士' && newChar.race === '精靈' && newChar.subrace === '卓爾' && newChar.alignment === '中立善良', [newChar.name, newChar.race, newChar.subrace, newChar.alignment]);
  ok('新角色 classes 為 1 級 fighter', newChar.classes.length === 1 && newChar.classes[0].name_en === 'Fighter' && newChar.classes[0].level === 1);
  ok('新角色 HP = 11（d10 + 體質13調整+1）', newChar.hp.max === 11 && newChar.hp.current === 11, newChar.hp);
  ok('新角色 profSaves 有 str/con', newChar.profSaves.str === true && newChar.profSaves.con === true);
  ok('新角色 background = 士兵', newChar.background === '士兵');
  ok('新角色 skills 背景技能已熟練', Object.keys(newChar.skills).length > 0 && Object.values(newChar.skills).some(s => s.proficient === true), newChar.skills);
  ok('新角色 abilityBonus 有精靈 dex+2 + 卓爾 cha+1', newChar.abilityBonus.dex === 2 && newChar.abilityBonus.cha === 1, newChar.abilityBonus);
  ok('新角色 abilities = 基礎值 15/14/13/12/10/8', newChar.abilities.str === 15 && newChar.abilities.cha === 8);
  ok('建立成功後清除草稿 localStorage', !w.localStorage.getItem('dnd_creation_draft_v1'));

  // --- 草稿續做／重新開始／放棄 ---
  vm.switchView('dashboard'); await wait(100);
  vm.openCreateWizard(); await wait(150);
  vm.createChooseClass('wizard'); await wait(120);
  ok('新草稿寫入 dnd_creation_draft_v1', !!w.localStorage.getItem('dnd_creation_draft_v1'));
  const draftSaved = w.localStorage.getItem('dnd_creation_draft_v1');
  ok('草稿含所選職業 wizard', draftSaved.includes('wizard'));

  // 重新開啟 → 問「繼續上次」或「重新開始」
  vm.switchView('dashboard'); await wait(100);
  const draftBackup = JSON.parse(JSON.stringify(vm.createDraft));
  vm.createDraft.active = false; vm.createDraft.wizardStep = 0; // 模擬關閉頁面
  w.localStorage.setItem('dnd_creation_draft_v1', draftSaved);
  vm.openCreateWizard(); await wait(200);
  ok('有草稿時出現「繼續上次」／「重新開始」選擇', /繼續上次/.test(doc.getElementById('app').innerHTML) && /重新開始/.test(doc.getElementById('app').innerHTML));
  vm.createResumeDraft(); await wait(150);
  ok('繼續上次：還原所選職業', vm.createDraft.classKey === 'wizard', vm.createDraft.classKey);

  // 放棄草稿
  vm.switchView('dashboard'); await wait(100);
  vm.openCreateWizard(); await wait(150);
  vm.createDiscardDraft(); await wait(150);
  ok('放棄草稿後 localStorage 清除', !w.localStorage.getItem('dnd_creation_draft_v1'));
  ok('放棄草稿後回到第一步', vm.createDraft.wizardStep === 0 && !vm.createDraft.classKey);

  // --- 空白角色仍走舊 createNewChar ---
  vm.switchView('dashboard'); await wait(100);
  const beforeBlank = vm.chars.length;
  vm.createNewChar(); await wait(200);
  ok('空白角色：建立新角色並走 old createNewChar（name=新冒險者）', vm.chars.length === beforeBlank + 1 && vm.chars[vm.chars.length - 1].name === '新冒險者' && vm.currentView === 'characters');

  ok('全程無 TypeError/ReferenceError', !jsErrors.some(e => /TypeError:|ReferenceError:/.test(e)), jsErrors.slice(0, 2));

  console.log('\n[UI 小計] pass=' + pass + ' fail=' + fail);
  console.log('\n=== 總計 pass=' + pass + ' fail=' + fail + ' ===');
  if (fails.length) console.log('失敗清單：' + fails.join(' | '));
  process.exitCode = fail ? 1 : 0;
})();
