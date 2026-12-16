/* 技能簡短說明（三處：技能分頁檢視／編輯、建角精靈職業技能）回歸測試
 * 用法：env NODE_PATH=/home/node/.openclaw/workspace/agent-color/node_modules node test_skill_desc.js
 * 資料：data/option-summaries.json → skills（原創簡述，非規則原文）、v2/index.html、v2/service-worker.js
 */
const path = require('path'), files = require('fs');
const { JSDOM } = require('jsdom');
const REPO = path.join(__dirname, '../..');
const HTML_PATH = path.join(REPO, 'v2', 'index.html');
const SW_PATH = path.join(REPO, 'v2', 'service-worker.js');
const OSUM_PATH = path.join(REPO, 'data', 'option-summaries.json');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const fails = [];
function ok(n, c, x) {
  if (c) { pass++; console.log('  PASS ' + n); }
  else { fail++; fails.push(n); console.log('  FAIL ' + n + (x !== undefined ? '  -> ' + JSON.stringify(x).slice(0, 300) : '')); }
}
function group(n) { console.log('\n== ' + n + ' =='); }
const readJson = (p) => JSON.parse(files.readFileSync(path.join(REPO, p), 'utf8'));

(async () => {
  // ---------- A. 資料：skills 對齊三份 core-rules 的 SKILLS.zh ----------
  group('A. data/option-summaries.json skills');
  const osum = readJson('data/option-summaries.json');
  const skills = osum.skills || {};
  const keys = Object.keys(skills);
  ok('skills 有 18 個鍵', keys.length === 18, keys.length);
  ok('每則非空字串', keys.every(k => typeof skills[k] === 'string' && skills[k].trim().length > 0), keys.filter(k => !skills[k]));
  ok('每則不超過 30 字', keys.every(k => skills[k].length <= 30), keys.map(k => skills[k].length));
  ok('隱匿說明含「躲藏」', /躲藏/.test(skills['隱匿'] || ''), skills['隱匿']);
  const baseZh = ((readJson('data/core-rules.json').SKILLS || []).map(s => s.zh)).slice().sort();
  for (const f of ['data/core-rules.json', 'data/2024/core-rules.json', 'data/5.5R/core-rules.json']) {
    const core = readJson(f);
    // 2024／5.5R 為 inherit 2014 的 skeleton：沒有自己的 SKILLS 時依載入器回退到 2014 canonical
    const hasOwn = Array.isArray(core.SKILLS) && core.SKILLS.length > 0;
    const inherited = !hasOwn && core._meta && core._meta.inherit === '2014';
    const zh = hasOwn ? core.SKILLS.map(s => s.zh).slice().sort() : (inherited ? baseZh : []);
    ok(f + ' 的 SKILLS.zh' + (inherited ? '（inherit 2014 回退）' : '') + ' 與 skills 鍵完全一致',
      zh.length === 18 && JSON.stringify(zh) === JSON.stringify(keys.slice().sort()), { zh, keys });
  }

  // ---------- B/C/D/E. jsdom 掛載 v2/index.html ----------
  const htmlRaw = files.readFileSync(HTML_PATH, 'utf8');
  const swRaw = files.readFileSync(SW_PATH, 'utf8');
  group('E. 版本與 SW');
  ok('index.html 版本 v2.9.13 · Build 1216.6（兩處）', (htmlRaw.match(/v2\.9\.13 · Build 1216\.6/g) || []).length >= 2 && /window\.APP_VERSION='v2\.9\.13 · Build 1216\.6'/.test(htmlRaw));
  ok('index.html 不再有舊版本 v2.9.11 / 1216.4', !/v2\.9\.11/.test(htmlRaw) && !/Build 1216\.4/.test(htmlRaw));
  ok('service-worker CACHE = dnd-v2-v44', /const CACHE = 'dnd-v2-v44'/.test(swRaw));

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
        const map = ['core-rules', 'classes', 'items', 'spells', 'sources', 'races', 'feats', 'class-choices', 'option-summaries'];
        for (const m of map) {
          if (url.includes(m)) {
            // option-summaries.json 可能帶規則版本路徑（data/<ver>/...），依序找
            const cands = [path.join(REPO, 'data', m + '.json')];
            for (const d of ['2024', '5.5R']) cands.push(path.join(REPO, 'data', d, m + '.json'));
            for (const c of cands) {
              if (files.existsSync(c)) { try { return { ok: true, json: async () => JSON.parse(files.readFileSync(c, 'utf8')) }; } catch (e) {} }
            }
            return { ok: false, json: async () => ({}) };
          }
        }
        return { ok: true, json: async () => ({}) };
      };
    }
  });
  await wait(1600);
  const w = dom.window, doc = w.document;
  const vm = w.__vm;
  ok('Vue app 掛載成功（window.__vm 存在）', !!vm);
  if (!vm) { finish(); return; }

  // 建一個測試角色（含 18 項技能）並選取
  const CORE = readJson('data/core-rules.json');
  const skMap = {};
  for (const s of (CORE.SKILLS || [])) skMap[s.zh] = { proficient: s.zh === '隱匿', expertise: false, override: null };
  // 透過 app 的建立角色流程放入 store
  let ch = null;
  if (typeof vm.createNewChar === 'function') {
    try { vm.createNewChar(); ch = vm.selectedChar; } catch (e) { jsErrors.push('createNewChar: ' + e.message); }
  }
  if (ch) { ch.skills = skMap; if (!ch.name) ch.name = '測試角色'; }
  ok('有選取中的角色（selectedChar）', !!vm.selectedChar && !!vm.selectedChar.skills, vm.selectedChar ? Object.keys(vm.selectedChar.skills).length : null);
  if (!vm.selectedChar) { finish(); return; }

  // ---------- B. 檢視模式 ----------
  group('B. 技能分頁 檢視模式');
  await wait(150);
  vm.activeModule = 'skills';
  await wait(200);
  if (vm.activeModule !== 'skills') { vm.activeModule = 'skills'; await wait(200); }
  vm.isEditMode = false; await wait(150);
  const viewDescs = Array.from(doc.querySelectorAll('[data-skill-desc]')).filter(e => /^skill-desc-view-/.test(e.id));
  ok('檢視模式有 18 個 [data-skill-desc]（skill-desc-view-*）', viewDescs.length === 18, viewDescs.length);
  const allDescs = Array.from(doc.querySelectorAll('[data-skill-desc]'));
  ok('檢視模式 [data-skill-desc] 總數 18（無編輯欄重複）', allDescs.length === 18, allDescs.length);
  ok('每個檢視說明文字與 JSON 一致', viewDescs.every(e => { const zh = e.id.replace(/^skill-desc-view-/, ''); return e.textContent.trim() === skills[zh]; }),
    viewDescs.map(e => [e.id, e.textContent.trim()]).slice(0, 3));
  const hideDesc = doc.getElementById('skill-desc-view-隱匿');
  ok('「隱匿」卡片的說明含「躲藏」', !!hideDesc && /躲藏/.test(hideDesc.textContent), hideDesc && hideDesc.textContent);
  const hideCard = hideDesc ? hideDesc.closest('.border, div') : null;
  ok('「隱匿」說明位於該技能卡片內（上層為星號／名稱／數值）', !!hideDesc && !!hideDesc.parentElement && /隱匿/.test(hideDesc.parentElement.textContent) && !!hideDesc.parentElement.querySelector('.font-black'),
    hideDesc && hideDesc.parentElement && hideDesc.parentElement.className);

  // ---------- C. 編輯模式 ----------
  group('C. 技能分頁 編輯模式');
  vm.isEditMode = true;
  await wait(250);
  const editDescs = Array.from(doc.querySelectorAll('[data-skill-desc]'));
  ok('編輯模式有 18 個 [data-skill-desc]', editDescs.length === 18, editDescs.length);
  ok('編輯說明 id 為 skill-desc-edit-<技能>', editDescs.every(e => /^skill-desc-edit-/.test(e.id)), editDescs.map(e => e.id).slice(0, 3));
  ok('編輯說明文字與 JSON 一致', editDescs.every(e => e.textContent.trim() === skills[e.id.replace(/^skill-desc-edit-/, '')]));
  const cb = doc.getElementById('skill-prof-隱匿');
  ok('熟練 checkbox id = skill-prof-隱匿 存在', !!cb && cb.type === 'checkbox', cb && cb.id);
  const cbd = cb ? cb.getAttribute('aria-describedby') : null;
  const cbdEl = cbd ? doc.getElementById(cbd) : null;
  ok('熟練 checkbox aria-describedby 指向存在的說明元素', !!cbdEl && cbd === 'skill-desc-edit-隱匿', cbd);
  ok('aria-describedby 指到的元素文字正確（含「躲藏」）', !!cbdEl && /躲藏/.test(cbdEl.textContent), cbdEl && cbdEl.textContent);
  const lbl = doc.querySelector('label[for="skill-prof-隱匿"]');
  ok('label[for=skill-prof-隱匿] 存在且文字為技能名', !!lbl && lbl.textContent.trim() === '隱匿', lbl && lbl.textContent);
  const allFine = Array.from(doc.querySelectorAll('input[id^="skill-prof-"]')).every(i => {
    const zh = i.id.replace(/^skill-prof-/, '');
    const d = i.getAttribute('aria-describedby');
    return d && d === 'skill-desc-edit-' + zh && doc.getElementById(d) && doc.querySelector('label[for="' + i.id + '"]');
  });
  ok('18 個熟練 checkbox 的 aria-describedby 與 label for 全部對得上', allFine && doc.querySelectorAll('input[id^="skill-prof-"]').length === 18, doc.querySelectorAll('input[id^="skill-prof-"]').length);

  // ---------- D. 建角精靈職業技能 ----------
  group('D. 建角精靈 職業技能');
  vm.isEditMode = false;
  vm.switchView && vm.switchView('dashboard'); await wait(100);
  // 清掉先前的建角草稿，改從職業步驟開始（選吟遊詩人：「任何技能」展開 18 項）
  try { w.localStorage.removeItem('dnd_creation_draft_v1'); } catch (e) {}
  if (vm.createDraft && typeof vm.createDraft === 'object') { try { vm.createDraft.wizardStep = 0; vm.createDraft.classKey = ''; vm.createDraft.classSkills = []; } catch (e) {} }
  await wait(100);
  if (typeof vm.openCreateWizard === 'function') {
    vm.openCreateWizard(); await wait(200);
    if (vm.createDraft && vm.createDraft.classKey) {
      // 已有上次草稿：改選吟遊詩人以取得 18 項技能的「任何技能」池
      vm.createChooseClass('bard'); await wait(150);
    } else {
      vm.createChooseClass('bard'); await wait(150);
      vm.createChooseBackground && vm.createChooseBackground('侍僕'); await wait(120);
      vm.createChooseRace && vm.createChooseRace('人類'); await wait(120);
      // 自行輸入能力值，避開其他步驟的阻擋
      vm.createSetAbilityMode && vm.createSetAbilityMode('manual'); await wait(80);
      ['str','dex','con','int','wis','cha'].forEach((k, i) => vm.createSetAbility && vm.createSetAbility(k, [15,14,13,12,10,8][i]));
      await wait(80);
      ['str','dex','con','int','wis','cha'].forEach(k => vm.createBlurAbility && vm.createBlurAbility(k));
      await wait(80);
    }
    // 逐格 next 直到職業選擇步驟（createGoStep 只能回退或進一步）
    for (let i = 0; i < 8 && vm.createDraft.wizardStep !== 4; i++) {
      if (vm.createDraft.wizardStep === 0 && !vm.createDraft.classKey) break;
      if (typeof vm.createNext === 'function') vm.createNext();
      await wait(150);
    }
    await wait(250);
  }
  const pool = vm.createSkillPool || [];
  const poolArr = Array.from(pool);
  ok('職業選擇步驟出現職業技能 fieldset', !!doc.querySelector('[data-create-skill-fieldset]'));
  const createDescs = Array.from(doc.querySelectorAll('[data-create-skill-desc]'));
  ok('每個職業技能選項都有 [data-create-skill-desc]', poolArr.length >= 18 && createDescs.length === poolArr.length, [poolArr.length, createDescs.length]);
  ok('說明文字與 JSON 一致', createDescs.every(e => skills[e.id.replace(/^create-skill-desc-/, '')] === e.textContent.trim()), createDescs.map(e => e.id).slice(0, 3));
  const cks = Array.from(doc.querySelectorAll('[data-create-skill]'));
  ok('18 個建角技能 checkbox', cks.length === 18, cks.length);
  ok('checkbox aria-describedby 包含其說明 id', cks.every(i => {
    const zh = i.getAttribute('data-create-skill');
    const descId = 'create-skill-desc-' + zh;
    const ad = (i.getAttribute('aria-describedby') || '').split(/\s+/);
    return ad.includes(descId) && !!doc.getElementById(descId);
  }), cks.slice(0, 2).map(i => [i.getAttribute('data-create-skill'), i.getAttribute('aria-describedby')]));
  ok('兩欄排版（grid-cols-2）保留', (() => { const fs = doc.querySelector('[data-create-skill-fieldset] .grid'); return !!fs && /grid-cols-2/.test(fs.className); })());
  ok('label 用 items-start 對齊第一行', cks.every(i => { const l = i.closest('label'); return !!l && /items-start/.test(l.className) && !/\bitems-center\b/.test(l.className); }));

  // 錯誤狀態：未選足按「下一步」→ 錯誤 id 出現，checkbox 的 aria-describedby 同時含說明 id 與 create-skill-err
  if (typeof vm.createNext === 'function' && vm.createDraft && vm.createDraft.wizardStep === 4) {
    try { vm.createDraft.classSkills = []; } catch (e) {}
    await wait(120);
    vm.createNext(); await wait(200);
    const errEl = doc.getElementById('create-skill-err');
    const cks2 = Array.from(doc.querySelectorAll('[data-create-skill]'));
    const both = cks2.length === 18 && cks2.every(i => {
      const ad = (i.getAttribute('aria-describedby') || '').split(/\s+/);
      const zh = i.getAttribute('data-create-skill');
      return !!errEl && ad.includes('create-skill-err') && ad.includes('create-skill-desc-' + zh);
    });
    ok('錯誤時 checkbox aria-describedby 同時含說明 id 與 create-skill-err', both, cks2.length ? cks2[0].getAttribute('aria-describedby') : 'no checkbox');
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
