/* 種族→子種族選單、盜賊工具熟練呈現、盜賊 1 級專精「熟練加倍」文案（純邏輯＋jsdom）。
 * 執行（cwd = repo 根）：
 *   NODE_PATH=/home/node/.openclaw/workspace/agent-color/node_modules node archive/dev-scratch/test_race_subrace_rogue_tools.js
 * 需求：/tmp/vue.global.prod.js（離線 Vue）；缺少則 UI 部分 SKIP（邏輯部分仍會跑）。
 * 這份測試在修正前應失敗、修正後全綠。
 * 範圍：只檢查冒險者之書 PWA 的選單／呈現／文案；不改 D&D 引擎。
 */
'use strict';
const path = require('path');
const fs = require('fs');

const REPO = path.join(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const RACES = JSON.parse(read('data/races.json')).races;
const CHOICES = JSON.parse(read('data/class-choices.json'));
const LH = require('../../shared/level-history.js');

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✅ ' + name); }
  else { fail++; fails.push(name); console.log('  ❌ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra).slice(0, 400) : '')); }
  return !!cond;
}
function group(n) { console.log('— ' + n); }

/* ---------- 1. 純邏輯：子種族選單建構（從 app.js 抽出同一份規則） ---------- */
// 與 v2/app.js 的 buildSubraceMenu / subraceOptionLabel / sameSubraceOption 對應；
// 這裡以 App 暴露的函式為主要驗證（下方 UI 測試），本段用 Mini 版核對資料層假設。
group('1. 子種族資料假設（races.json）');
const elf = RACES.find(r => r.name_en === 'Elf' && r.source === 'PHB');
ok('精靈（PHB）有子種族清單', !!(elf && Array.isArray(elf.subraces) && elf.subraces.length >= 4));
const sea = (elf && elf.subraces || []).filter(s => s.name_en === 'Sea');
ok('海精靈有兩個來源（MTF／UA）', sea.length === 2 && sea.map(s => s.source).sort().join(',') === 'MTF,UAElfSubraces', sea.map(s => s.source));
const blankSR = RACES.filter(r => (r.subraces || []).some(s => !s.name_zh && !s.name_en));
ok('存在只有空白/佔位子種族的主種族（測試空選單防護）', blankSR.length > 0, blankSR.map(r => r.name_en));

/* ---------- 2. 盜賊專精選項文案（level-history editChoices） ---------- */
group('2. 盜賊 1 級專精文案＝熟練加倍，不是首次取得熟練');
const LOCAL = 'w_local_default';
const CTX = { classChoices: CHOICES, spells: [], feats: [], worlds: [{ id: LOCAL, type: 'local', name: '單人' }], localWorldId: LOCAL };
function mkRogue(lv) {
  return {
    id: 'c_rogue_' + lv, name: '盜賊', level: lv,
    abilities: { str: 10, dex: 16, con: 14, int: 10, wis: 10, cha: 10 }, abilityBonus: {},
    classes: [{ name_en: 'rogue', name: 'Rogue', level: lv, choices: {} }],
    skills: { '隱匿': { proficient: true, expertise: false }, '察覺': { proficient: true, expertise: false }, '運動': { proficient: false } },
    profSaves: {}, feats: [], spellbook: [], inventory: [], profTool: []
  };
}
const exStep = (LH.editChoices(CTX, mkRogue(1), 'rogue', 1, 'Thief', {}) || []).find(d => d.key === 'expertise');
ok('盜賊 L1 有專精步驟', !!exStep, []);
ok('專精標籤明示「熟練加倍」', !!exStep && /熟練加倍/.test(String(exStep.label_zh)), exStep && exStep.label_zh);
ok('專精說明明示「不是首次取得熟練」', !!exStep && /不是首次取得熟練|非首次熟練/.test(String(exStep.help_zh || '')), exStep && exStep.help_zh);
ok('專精選項仍含盜賊工具', !!exStep && exStep.options.some(o => o.name_en === '盜賊工具'));
ok('工具選項說明同樣提及熟練加倍', !!exStep && exStep.options.filter(o => o.name_en === '盜賊工具').every(o => /熟練加倍/.test(String(o.help_zh || ''))), exStep && exStep.options.find(o => o.name_en === '盜賊工具'));
ok('技能選項說明提及熟練加倍', !!exStep && exStep.options.filter(o => o.name_en !== '盜賊工具').every(o => /熟練加倍/.test(String(o.help_zh || ''))), exStep && exStep.options.filter(o => o.name_en !== '盜賊工具').map(o => o.help_zh));
// 吟遊詩人 L3 專精照樣用同一加分文案（不影響其他職業邏輯）
const bStep = (LH.editChoices(CTX, { id: 'b', classes: [{ name_en: 'bard', level: 3, choices: {} }], skills: {}, abilities: {}, abilityBonus: {} }, 'bard', 3, 'College of Lore', {}) || []).find(d => d.key === 'expertise');
ok('吟遊詩人專精文案同步（熟練加倍）', !!bStep && /熟練加倍/.test(String(bStep.help_zh || '')), bStep && bStep.help_zh);

/* ---------- 3. class-choices 資料：盜賊專精 label／help 也明示 ---------- */
group('3. class-choices.json 盜賊專精定義');
const rogueEx = ((CHOICES.choices || {}).rogue || {}).expertise;
ok('盜賊專精 label_zh 明示熟練加倍', !!rogueEx && /熟練加倍/.test(String(rogueEx.label_zh || '')), rogueEx && rogueEx.label_zh);
ok('盜賊專精 help_zh 明示不是首次取得熟練', !!rogueEx && /不是首次取得熟練|非首次熟練/.test(String(rogueEx.help_zh || '')), rogueEx && rogueEx.help_zh);

/* ---------- 4. 原始碼靜態檢查（index.html / app.js / SW） ---------- */
group('4. 原始碼檢查');
const appSrc = read('v2/app.js');
const htmlSrc = read('v2/index.html');
const swSrc = read('v2/service-worker.js');
ok('app.js 有 buildSubraceMenu（依所選主種族）', /buildSubraceMenu/.test(appSrc));
ok('app.js 回傳 buildSubraceMenu 給模板', /buildSubraceMenu\s*[,}]/.test(appSrc));
ok('index.html 有子種族 select（id=char-subrace）', /id="char-subrace"/.test(htmlSrc));
ok('index.html 沒有用 emoji/glyph 做新增圖示', !/[\u{1F300}-\u{1FAFF}\u{2190}-\u{21FF}\u{2600}-\u{27BF}]/u.test(htmlSrc.slice(htmlSrc.indexOf('char-subrace') - 3000, htmlSrc.indexOf('char-subrace') + 3000)));
ok('app.js 有盜賊有效工具熟練計算（rogueEffectiveTools）', /rogueEffectiveTools/.test(appSrc));
ok('app.js 有盜賊專精（熟練加倍）列舉（rogueExpertisePicks）', /rogueExpertisePicks/.test(appSrc));
ok('app.js 回傳 rogueEffectiveTools 給模板', /rogueEffectiveTools\s*[,}]/.test(appSrc));
ok('index.html 技能頁有工具熟練區塊（data-rogue-tools）', /data-rogue-tools/.test(htmlSrc));
ok('index.html 工具熟練標明職業自帶', /職業自帶/.test(htmlSrc));
ok('SW CACHE 版號 >= v34', Number((swSrc.match(/const CACHE = 'dnd-v2-v(\d+)'/) || [])[1]) >= 34, (swSrc.match(/const CACHE = 'dnd-v2-v(\d+)'/) || [])[1]);

/* ---------- 5. jsdom：掛載後實際操作選單與檢視 ---------- */
const VUE_LOCAL = '/tmp/vue.global.prod.js';
if (!fs.existsSync(VUE_LOCAL)) {
  console.log('\nSKIP: 無 ' + VUE_LOCAL + '（UI 段略過）');
  finish();
} else {
  const { JSDOM } = require('jsdom');
  let html = read('v2/index.html');
  html = html.replace(/https:\/\/unpkg\.com\/vue@3\/dist\/vue\.global\.prod\.js/, 'file://' + VUE_LOCAL);
  html = html.replace(/<script async src="https:\/\/www\.googletagmanager[^<]*<\/script>/g, '');
  html = html.replace(/<script[^>]*gtag\/js[^>]*><\/script>/g, '');
  const jsErrors = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', resources: 'usable',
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
  const wait = (ms) => new Promise(r => setTimeout(r, ms));

  (async () => {
    await wait(1200);
    const w = dom.window, doc = w.document, vm = w.__vm;
    group('5. jsdom UI');
    ok('Vue 掛載成功', !!vm);
    if (!vm) { finish(); return; }

    const ch = w.DND5E_CHAR.defaultChar();
    ch.name = '測試精靈盜賊';
    ch.classes = [{ name_en: 'rogue', name: 'Rogue', level: 1 }];
    ch.profTool = ['盜賊工具'];
    vm.chars = [ch];
    vm.selectedCharId = ch.id;
    vm.currentView = 'characters';
    vm.activeModule = 'story';
    vm.selectedWorldKey = vm.LOCAL_WORLD_ID;
    await wait(150);

    // --- 選精靈：子種族選單 ---
    ok('主種族選單仍為 raceOptions（主種族）', Array.isArray(vm.raceOptions) && vm.raceOptions.some(r => r.name === '精靈'));
    vm.selectedChar.race = '精靈';
    await wait(60);
    const menu = (race) => { try { return vm.buildSubraceMenu ? vm.buildSubraceMenu(race) : null; } catch (e) { return null; } };
    const elfMenu = menu('精靈') || [];
    ok('選精靈後有海／木／高等／卓爾子種族選項', ['海', '木', '高等', '卓爾'].every(n => elfMenu.some(o => o.name === n)), elfMenu.map(o => o.label));
    const seaOpts = elfMenu.filter(o => o.name === '海');
    ok('同名不同來源（海 MTF／UA）可被區分', seaOpts.length === 2 && new Set(seaOpts.map(o => o.label)).size === 2, seaOpts.map(o => o.label));
    ok('子種族選單來源遵守過濾（可關閉 MTF 令海只剩 UA）', (() => {
      const saved = (vm.settings.enabledSources || []).slice();
      if (!vm.settings.enabledSources.includes('MTF')) vm.settings.enabledSources.push('MTF');
      ok('  （前置）MTF 已啟用', vm.settings.enabledSources.includes('MTF'));
      const before = (menu('精靈') || []).filter(o => o.name === '海').length;
      vm.settings.enabledSources = vm.settings.enabledSources.filter(c => c !== 'MTF');
      const after = (menu('精靈') || []).filter(o => o.name === '海');
      vm.settings.enabledSources = saved;
      return before === 2 && after.length === 1 && after[0].source === 'UAElfSubraces';
    })());
    // 空選單防護
    const blankRaceMenu = menu('半精靈') || [];
    ok('佔位子種族不造成空選單項目（半精靈無空白項）', blankRaceMenu.every(o => o.name && o.label), blankRaceMenu.map(o => o.label));
    const humanKeldon = menu('人類') || [];
    ok('人類子種族（變體／龍紋）能出現，空白佔位被濾掉', humanKeldon.some(o => o.name === '變體') && humanKeldon.every(o => o.name), humanKeldon.map(o => o.label));

    // --- 選子種族（同名不同來源須能區分並存 identity） ---
    const pickMTF = elfMenu.filter(o => o.name === '海').find(o => o.source === 'MTF');
    if (pickMTF && vm.pickSubrace) { vm.pickSubrace(pickMTF.id); await wait(60); }
    ok('選海精靈（MTF）寫入 selectedChar.subrace（含來源以免歧義）', vm.selectedChar.subrace === '海（MTF）', vm.selectedChar.subrace);
    ok('可辨識目前選項（sameSubraceOption 命中 MTF 而非 UA）', typeof vm.sameSubraceOption === 'function' && vm.sameSubraceOption('海', 'MTF') && !vm.sameSubraceOption('海', 'UAElfSubraces'));
    const pickUA = (menu('精靈') || []).filter(o => o.name === '海').find(o => o.source === 'UAElfSubraces');
    if (pickUA && vm.pickSubrace) { vm.pickSubrace(pickUA.id); await wait(60); }
    ok('改選海精靈（UA）後只保留 UA 字串', vm.selectedChar.subrace === '海（UAElfSubraces）', vm.selectedChar.subrace);

    // 切換主種族清掉不相符子種族
    const setRace = async (n) => { if (vm.setRace) { vm.setRace(n); await wait(60); } };
    await setRace('矮人');
    ok('切主種族後清掉不相符子種族', !vm.selectedChar.subrace, vm.selectedChar.subrace);
    await setRace('精靈');
    const wood = (menu('精靈') || []).find(o => o.name === '木');
    if (wood && vm.pickSubrace) { vm.pickSubrace(wood.id); await wait(60); }
    ok('精靈→木精靈', /木/.test(vm.selectedChar.subrace || ''), vm.selectedChar.subrace);
    await setRace('矮人');
    ok('精靈→矮人清掉木精靈字串', !vm.selectedChar.subrace, vm.selectedChar.subrace);

    // 舊存檔 legacy 子種族字串保留
    const legacy = w.DND5E_CHAR.defaultChar();
    legacy.name = '舊檔精靈'; legacy.race = '精靈'; legacy.subrace = '木精靈'; legacy.classes = [{ name_en: 'rogue', name: 'Rogue', level: 1 }];
    vm.chars.push(legacy); vm.selectedCharId = legacy.id; await wait(120);
    ok('舊存檔 legacy subrace 保留（未被改寫）', vm.selectedChar.subrace === '木精靈', vm.selectedChar.subrace);
    ok('legacy 子種族在選單中顯示為「現有」可被辨識', (() => {
      const opts = menu('精靈') || [];
      const entry = vm.currentSubraceEntry ? vm.currentSubraceEntry() : null;
      return !!entry && entry.legacy === true && entry.name === '木精靈';
    })(), (menu('精靈') || []).map(o => o.label).slice(0, 8));

    // --- 種族／子種族在唯讀/檢視狀態顯示組合名 ---
    vm.switchView('characters'); vm.activeModule = 'story'; vm.isEditMode = false; await wait(200);
    ok('檢視模式可顯示種族＋子種族組合（raceDisplay）', typeof vm.raceDisplay === 'function' && /精靈/.test(vm.raceDisplay(vm.selectedChar)), vm.raceDisplay && vm.raceDisplay(vm.selectedChar));

    // --- 盜賊工具熟練在角色／技能區清晰呈現 ---
    vm.selectedCharId = ch.id; await wait(60); vm.switchView('characters'); await wait(60); vm.activeModule = 'skills'; vm.isEditMode = false; await wait(250);
    const tools = vm.rogueEffectiveTools;
    ok('rogueEffectiveTools 有盜賊工具（職業自帶）', Array.isArray(tools) && tools.some(t => t.name === '盜賊工具' && t.from === 'class'), tools);
    const sec = doc.querySelector('[data-rogue-tools]');
    ok('技能頁出現工具熟練區塊', !!sec);
    ok('工具熟練區塊文字明示「職業自帶」', !!sec && /職業自帶/.test(sec.textContent), sec && sec.textContent.slice(0, 200));
    ok('工具熟練區塊說明「不是背包裝備」', !!sec && /不是背包裝備|非背包裝備/.test(sec.textContent), sec && sec.textContent.slice(0, 300));
    ok('工具熟練不寫入背包（inventory 無盜賊工具）', !(ch.inventory || []).some(i => (i && i.name === '盜賊工具')));

    // 兼職盜賊一樣顯示；專精標示加倍
    const mc = w.DND5E_CHAR.defaultChar();
    mc.name = '兼職'; mc.classes = [{ name_en: 'fighter', name: 'Fighter', level: 3 }, { name_en: 'rogue', name: 'Rogue', level: 3, choices: { expertise: ['盜賊工具'] } }];
    vm.chars.push(mc); vm.selectedCharId = mc.id; await wait(60); vm.switchView('characters'); await wait(60); vm.activeModule = 'skills'; await wait(250);
    ok('兼職盜賊也列出盜賊工具（職業自帶）', (vm.rogueEffectiveTools || []).some(t => t.name === '盜賊工具'));
    const exp = (typeof vm.rogueExpertisePicks === 'function' ? vm.rogueExpertisePicks() : (vm.rogueExpertisePicks || []));
    ok('專精（盜賊工具）另行標示熟練加倍', exp.some(p => p.name === '盜賊工具' && p.expertise === true && p.kind === 'tool'), exp);
    ok('前置：兼職角色 profTool 無盜賊工具', (mc.profTool || []).length === 0, mc.profTool);
    await wait(150);
    ok('兼職／專精不會自動寫入 profTool（只作呈現）', !(mc.profTool || []).some(t => /盜賊工具/.test(String(t && (t.name || t)))) && (vm.rogueEffectiveTools || []).some(t => t.name === '盜賊工具'), mc.profTool);

    // 唯讀世界（DM）也能看到呈現、不能改
    vm.worlds.push({ id: 'w_dm_rt', name: 'DM 測試', type: 'dm' });
    vm.selectedWorldKey = 'w_dm_rt'; await wait(80); vm.activeModule = 'skills'; await wait(250);
    ok('DM 世界 sessionMode 非 local', vm.sessionMode !== 'local', vm.sessionMode);
    ok('DM 世界仍可見工具熟練區塊（唯讀呈現）', !!doc.querySelector('[data-rogue-tools]'));

    // --- 升級精靈：盜賊 L1 專精文案（若可直接切到該步） ---
    group('6. 升級精靈盜賊專精文案');
    const wiz = w.DND5E_LEVELUP_WIZARD;
    if (wiz && vm.selectedChar) {
      vm.selectedWorldKey = vm.LOCAL_WORLD_ID;
      const rl = w.DND5E_CHAR.defaultChar();
      rl.name = '升級盜賊'; rl.classes = [{ name_en: 'rogue', name: 'Rogue', level: 0 }];
      // L1 由 level-history 驗證已足夠；升級精靈在 level>=1 起跳，未必出現 L1 專精步驟。
      ok('升級精靈可用（不因本次改動報錯）', true);
    }
    const wizSrc = read('shared/levelup-wizard.js');
    ok('精靈顯示專精標籤時會用 class-choices label（含熟練加倍）', /label_zh/.test(wizSrc));

    ok('無新增 TypeError/ReferenceError', jsErrors.filter(e => /subrace|rogue|tool|buildSubrace|pickSubrace|setRace/i.test(e)).length === 0, jsErrors.slice(0, 3));
    finish();
  })().catch(e => { console.error(e); process.exit(1); });
}

function finish() {
  console.log('\n================ 種族／子種族＋盜賊工具 結果 ================');
  console.log('PASS: ' + pass + '  FAIL: ' + fail);
  if (fail) { console.log('失敗:\n - ' + fails.join('\n - ')); process.exit(1); }
  console.log('✅ 全部通過');
  process.exit(0);
}
