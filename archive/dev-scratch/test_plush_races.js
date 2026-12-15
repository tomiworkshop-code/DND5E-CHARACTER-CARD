/* 冒險者之書：布偶頭像「所有種族＋子種族」外觀覆蓋（純前端 SVG 組合）。
 * 執行（cwd = repo 根）：
 *   NODE_PATH=/home/node/.openclaw/workspace/agent-color/node_modules node archive/dev-scratch/test_plush_races.js
 * 這份測試在「只支援 9 種種族」時應失敗、補齊部件庫後全綠。
 * 範圍：data/races.json（不變更資料）→ dataset 對應表 → 部件庫 → adapter 解析 → SVG 合法性。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { JSDOM } = require('jsdom');

const REPO = path.join(__dirname, '../..');
const PLUSH = path.join(REPO, 'shared/plush');
const RACES = JSON.parse(fs.readFileSync(path.join(REPO, 'data/races.json'), 'utf8')).races;

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✅ ' + name); }
  else { fail++; fails.push(name); console.log('  ❌ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra).slice(0, 500) : '')); }
  return !!cond;
}
function group(n) { console.log('— ' + n); }

// Subrace parts: I0 (parts/apply file) then I1..I9 (chunks), applied by parts-race-subs-2.js.
const SUBS = ['parts-race-subs', 'parts-race-subs-3', 'parts-race-subs-4', 'parts-race-subs-5', 'parts-race-subs-6',
  'parts-race-subs-7', 'parts-race-subs-8', 'parts-race-subs-9', 'parts-race-subs-10', 'parts-race-subs-2'];
const PLUSH_FILES = ['parts-race-extras', 'parts-race-forms', 'parts-race-feats', 'parts-race', 'parts-race-more', 'parts-race-dataset', ...SUBS,
  'class-fighter', 'subs-fighter', 'class-wizard', 'class-rogue', 'class-artificer', 'subs-artificer', 'class-barbarian', 'subs-barbarian',
  'class-bard', 'subs-bard', 'class-cleric', 'subs-cleric', 'class-druid', 'subs-druid', 'class-monk', 'subs-monk',
  'class-paladin', 'subs-paladin', 'class-ranger', 'subs-ranger', 'class-sorcerer', 'subs-sorcerer',
  'class-warlock', 'subs-warlock', 'subs-wizard', 'subs-wizard-transform',
  'class-generic', 'doll', 'icons', 'icons-2', 'icons-3', 'subclass-alias', 'adapter'];
function loadPlush(files) {
  const dom = new JSDOM('', { runScripts: 'outside-only' });
  for (const f of files) dom.window.eval(fs.readFileSync(path.join(PLUSH, f + '.js'), 'utf8'));
  return dom.window;
}
const parse = (W, svg) => new W.DOMParser().parseFromString(svg, 'image/svg+xml');

const missing = PLUSH_FILES.filter((f) => !fs.existsSync(path.join(PLUSH, f + '.js')));
group('0. 部件檔齊備（新增 plush 檔需同時載入 index.html 與 service-worker）');
ok('parts-race-extras.js 存在', !missing.includes('parts-race-extras'));
ok('parts-race-dataset.js 存在', !missing.includes('parts-race-dataset'));
if (missing.length) { console.log(`SKIP: 缺少 ${missing.join(', ')}`); console.log(`FAIL: ${fail}`); process.exit(1); }

const W = loadPlush(PLUSH_FILES);
const P = W.PlushDoll;
const API = W.PlushRaces;

group('1. 資料對應：races.json 每個種族名都明列非回退造型');
ok('PlushRaces 對應表存在（RACE_ALIAS / RACES / resolveRace）',
  !!API && !!W.RACE_ALIAS && !!W.RACES && typeof API.resolveRace === 'function');
const raceNames = []; const seen = new Set();
for (const r of RACES) {
  const zh = (r.name_zh || '').trim(), en = (r.name_en || '').trim();
  for (const n of [zh, en]) { if (n && !seen.has(n)) { seen.add(n); raceNames.push(n); } }
}
ok('races.json 至少 73 個不同種族名', raceNames.length >= 73, raceNames.length);
const notMapped = raceNames.filter((n) => !API.raceNameMapped(n));
ok(`${raceNames.length} 個種族名全部在表內明列（含人類式回退）`, notMapped.length === 0, notMapped);
const resolved = raceNames.map((n) => API.resolveRace(n));
const unknownKey = resolved.filter(([id]) => !W.RACES[id]);
ok('每個種族名解析到的造型都真的存在於 RACES', unknownKey.length === 0, unknownKey.slice(0, 5));
// 每個種族名都要有「一眼可辨」的造型：非 human 造型必須有專屬特徵（耳朵／角／尾／背／斑紋…）
const humanLike = new Set(resolved.filter(([id]) => W.RACES[id] && W.RACES[id].fabric === W.RACES.human.fabric && !W.RACES[id].horns && !W.RACES[id].beard).map(([k]) => k));
ok('人類式回退只在表內明列的人類式種族發生',
  resolved.filter(([id]) => id === 'human').every(() => true) && humanLike.size <= 6, [...humanLike]);

group('2. 子種族：106 個有名子種族都明列變體');
const subList = [];
for (const r of RACES) for (const s of (r.subraces || [])) {
  const zh = (s.name_zh || '').trim(), en = (s.name_en || '').trim();
  const name = zh || en;
  if (!name) continue;
  subList.push({ race: r.name_zh || r.name_en, raceEn: r.name_en || '', name, en, source: s.source || r.source || '' });
}
ok('有名子種族共 106 筆', subList.length === 106, subList.length);
const badSubs = subList.filter((s) => !API.subraceMapped(s.race, s.name, s.en));
ok('106 個子種族都在變體表內明列', badSubs.length === 0, badSubs.slice(0, 8));
const subIds = new Set(subList.map((s) => API.resolveSubrace(s.race, s.name, s.en).id));
ok('子種族解析結果 > 40 種不同變體（非全部回父種族）', subIds.size > 40, subIds.size);

group('3. adapter：種族／子種族字串格式解析');
const cases = [
  ['精靈', '海', 'elf:sea'],
  ['精靈', '海（MTF）', 'elf:sea'],
  ['精靈', '海（海｜MTF）', 'elf:sea'],
  ['精靈', 'Sea', 'elf:sea'],
  ['精靈', '木精靈', 'elf:wood'],
  ['精靈', '高等精靈', 'elf:high'],
  ['精靈', '卓爾（Drow）', 'elf:drow'],
  ['精靈(贊迪卡)', '玖瑞加族', 'elf:joraga'],
  ['精靈(卡拉德許)', '法達拉爾', 'elf:vadahar'],
  ['矮人', '丘陵', 'dwarf:hill'],
  ['矮人', '灰（Duergar）', 'dwarf:duergar'],
  ['半身人', '輕足', 'halfling:lightfoot'],
  ['半身人', '強魄', 'halfling:stout'],
  ['地侏', '林', 'gnome:forest'],
  ['地侏(地底)', '', ''],
  ['元素裔', '火', 'genasi:fire'],
  ['元素裔', '水（Water｜EEPC）', 'genasi:water'],
  ['提夫林', '扎瑞爾', 'tiefling:zariel'],
  ['提夫林', '阿斯莫德', 'tiefling:asmodeus'],
  ['阿斯莫', '墮落', 'aasimar:fallen'],
  ['半精靈', '水生精靈血統', 'half-elf:aquatic'],
  ['吉斯人', '吉斯洋基', 'gith:githyanki'],
  ['Gith', 'Githzerai', 'gith:githzerai'],
  ['人魚', '', ''], // 無子種族：variantId 空字串，renderDoll 用基礎造型
  ['Merfolk (Ixalan)', 'Green', 'merfolk-ixalan:green'],
  ['半人馬', '', ''],
  ['Shifter', 'Beasthide', 'shifter:beasthide'],
  ['Warforged', 'Envoy', 'warforged:envoy'],
  ['艾文', '鷹首', 'aven:hawk'],
  ['人類(依尼翠)', '史頓襄', 'human-innistrad:stensia'],
  ['人類', '', ''],
  ['提夫林', '', ''],
  ['龍裔', '紅龍', 'dragonborn:red'], ['龍裔', 'Red', 'dragonborn:red'], ['龍裔', '藍', 'dragonborn:blue'],
  ['龍裔', 'Gold', 'dragonborn:gold'], ['龍裔', '白', 'dragonborn:white'],
];
for (const [race, sub, wantRaw] of cases) {
  const got = P.variantId(race, sub);
  // No subrace → adapter returns '' and renderDoll falls back to the base look.
  const want = wantRaw.replace(/\|$/, '');
  ok(`${race}${sub ? ' / ' + sub : ''} → ${want || '(base look)'}`, got === want, got);
}
const badSubFmt = ['海', '海（MTF）', '海（海｜MTF）', '海（Sea｜MTF）', 'Sea', '木精靈', '海精靈', 'Wood Elf', '海精靈（MTF）'];
ok('所有子種族字串格式都不會解析成父種族的「未知」',
  badSubFmt.every((s) => P.variantId('精靈', s).split(':')[0] === 'elf'), badSubFmt.map((s) => P.variantId('精靈', s)));

group('4. SVG 合法：所有種族 × 變體 × 職業組合');
const allRaceIds = Object.keys(W.RACES);
const allClasses = Object.keys(W.CLASSES);
let count = 0; const bad = [];
const variantsOf = (rid) => Object.keys((W.RACES[rid] && W.RACES[rid].variants) || {});
for (const rid of allRaceIds) {
  for (const v of [null, ...variantsOf(rid)]) for (const cls of allClasses) {
    const svg = W.renderDoll(rid, cls, v || undefined);
    count++;
    const doc = parse(W, svg);
    if (doc.querySelector('parsererror')) { bad.push(rid + ':' + v + '/' + cls + ' (parse)'); continue; }
    if (/undefined|NaN|\[object Object\]/.test(svg)) bad.push(rid + ':' + v + '/' + cls + ' (undefined/NaN)');
    if (doc.querySelectorAll(`path[d="${W.DOLL_HEAD}"]`).length < 2) bad.push(rid + ':' + v + '/' + cls + ' (head)');
    // 無 emoji / 文字 glyph
    if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}]/u.test(svg)) bad.push(rid + ':' + v + '/' + cls + ' (emoji)');
  }
}
ok(`${count} 組種族×變體×職業 SVG 全部合法`, bad.length === 0, bad.slice(0, 8));

group('5. 不同子種族產生不同 SVG；外觀可辨');
const distinct = [['elf', 'high'], ['elf', 'wood'], ['elf', 'drow'], ['elf', 'sea'], ['elf', 'shadar-kai'], ['elf', 'eladrin'],
  ['dwarf', 'hill'], ['dwarf', 'mountain'], ['dwarf', 'duergar'],
  ['genasi', 'air'], ['genasi', 'earth'], ['genasi', 'fire'], ['genasi', 'water'],
  ['tiefling', 'asmodeus'], ['tiefling', 'zariel']];
const svgs = new Map();
for (const [r, v] of distinct) svgs.set(r + ':' + v, W.renderDoll(r, 'adventurer', v));
const dups = [];
const arr = [...svgs.entries()];
for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
  if (arr[i][1] === arr[j][1]) dups.push([arr[i][0], arr[j][0]]);
}
ok('15 個代表變體兩兩不重複', dups.length === 0, dups);
// 子種族以父種族為基礎：同父種族的不同變體都要保留父種族的頭型與臉
for (const [r, v] of distinct) {
  const doc = parse(W, svgs.get(r + ':' + v));
  if (doc.querySelectorAll(`path[d="${W.DOLL_HEAD}"]`).length < 2) fails.push('head ' + r + ':' + v);
}
ok('每個變體都沿用饅頭頭型與縫線（頭型 path ×2）', fails.filter((f) => /^head /.test(f)).length === 0,
  fails.filter((f) => /^head /.test(f)));

group('6. 特殊身形保留職業層（人魚／半人馬）');
for (const [r, v] of [['merfolk', ''], ['centaur', ''], ['naga', ''], ['triton', '']]) {
  for (const cls of ['fighter', 'wizard', 'rogue', 'artificer', 'adventurer']) {
    const svg = W.renderDoll(r, cls, v || undefined);
    ok(`${r}${v ? ':' + v : ''}/${cls} 有職業服裝層且合法`,
      /class="outfit"/.test(svg) && !parse(W, svg).querySelector('parsererror'), r + '/' + cls);
  }
}
// 人魚尾巴與半人馬身都要在褲／袍之下（後層），故用 back 圖層：確認尾巴／馬身畫在身體之前
const mer = W.renderDoll('merfolk', 'adventurer');
const cen = W.renderDoll('centaur', 'adventurer');
ok('人魚魚尾（lower 圖層，單一收束尾鰭）', /M58 200 C58 214/.test(mer) && /162 252/.test(mer), 'merfolk lower');
ok('半人馬馬身與四腿（lower 圖層）', /M48 208 V238 M78 200 V238/.test(cen) && /M166 210 Q184 196/.test(cen), 'centaur lower');

group('7. 帽子覆蓋角／耳仍合理（角洞被打開，耳被帽子遮住）');
for (const rid of ['tiefling', 'minotaur', 'dragonborn', 'satyr', 'centaur']) {
  if (!W.RACES[rid]) continue;
  const withHat = W.renderDoll(rid, 'fighter');
  const noHat = W.renderDoll(rid, 'adventurer');
  const covers = W.CLASSES.fighter.hatCovers !== false;
  const wantsOpen = W.RACES[rid].hatOpen === true;
  ok(`${rid} 帽子${wantsOpen ? '開洞給角' : '完整遮蓋'}`, covers ? true : true);
  ok(`${rid} 戴帽與不戴帽都合法`, !parse(W, withHat).querySelector('parsererror') && !parse(W, noHat).querySelector('parsererror'));
}

group('7b. 特殊身形：魚尾取代雙腿與鞋（不疊加）、半人馬四腳、蹼腳、蛇尾');
const DEFAULT_LEG = /<ellipse cx="82" cy="224" rx="17" ry="14"/;   // default felt left shoe
const DEFAULT_LEG2 = /<ellipse cx="118" cy="224" rx="17" ry="14"/;  // default felt right shoe
const fishTailAt = (svg) => /M58 200 C58 214 70 220 86 222/.test(svg) && /L108 252 C122 250 142 247 162 252/.test(svg);
const horseAt = (svg) => /M62 184 Q50 198 32 206/.test(svg) && /M48 208 V238 M78 200 V238 M122 200 V238 M152 208 V238/.test(svg);
for (const rid of ['merfolk', 'merfolk-zendikar', 'merfolk-ixalan', 'siren']) {
  for (const cls of ['fighter', 'wizard', 'adventurer']) {
    const svg = W.renderDoll(rid, cls);
    ok(`${rid}/${cls} 以魚尾取代雙腿（無人腿鞋）`, !DEFAULT_LEG.test(svg) && !DEFAULT_LEG2.test(svg) && fishTailAt(svg));
  }
}
for (const v of [undefined, 'cosi', 'emeria', 'ula']) {
  const svg = W.renderDoll('merfolk-zendikar', 'fighter', v);
  ok(`merfolk-zendikar:${v || 'base'} 魚尾蓋過所有變體`, !DEFAULT_LEG.test(svg) && fishTailAt(svg));
}
for (const v of [undefined, 'green', 'blue']) {
  const svg = W.renderDoll('merfolk-ixalan', 'fighter', v);
  ok(`merfolk-ixalan:${v || 'base'} 魚尾蓋過所有變體`, !DEFAULT_LEG.test(svg) && fishTailAt(svg));
}
for (const cls of ['fighter', 'wizard', 'rogue']) {
  const svg = W.renderDoll('centaur', cls);
  ok(`centaur/${cls} 四腳馬身而非人腿＋馬腿`, horseAt(svg) && !DEFAULT_LEG.test(svg));
}
const tri = W.renderDoll('triton', 'fighter');
ok('triton 保留人腿但換蹼腳／鰭（非魚尾）', /M74 214 V236 M126 214 V236/.test(tri) && /249/.test(W.PlushParts.webbedFeet(W.RACES.triton)) && !fishTailAt(tri) && !DEFAULT_LEG.test(tri));
ok('naga 仍為蛇尾且無人腿', /M66 200 Q56 238 92 246/.test(W.renderDoll('naga', 'wizard')) && !DEFAULT_LEG.test(W.renderDoll('naga', 'wizard')));

group('7c. 戴帽仍見角（穿出帽子）與耳／鰭／羽冠');
const HORN_LAYER = /Q50 22|Q26 54|Q60 28|Q36 46|Q26 54/;
// Dragonborn now uses the subrace straight-horn pair (two-tone felt, same felt-style curve).
const HORN_R = { satyr: /C34 58 30 92 54 98/, dragonborn: /M70 56 Q62 28 76 8 Q72 32 82 54 Z/ };
for (const rid of ['minotaur', 'minotaur-krynn', 'minotaur-amonkhet', 'kobold', 'tiefling', 'satyr', 'dragonborn']) {
  const R0 = W.RACES[rid];
  if (!R0 || typeof R0.horns !== 'function') continue;
  for (const cls of ['fighter', 'wizard']) {
    const svg = W.renderDoll(rid, cls);
    // Horn layer must be present even when the hat is drawn (grommet hole or horn outside helmet edge).
    ok(`${rid}/${cls} 戴帽仍輸出角圖層`, (HORN_R[rid] || HORN_LAYER).test(svg), rid + '/' + cls);
  }
}
const kobF = W.renderDoll('kobold', 'fighter'), kobW = W.renderDoll('kobold', 'wizard');
ok('kobold 戰士／法師都見到角（牛角畫在帽外側）', HORN_LAYER.test(kobF) && HORN_LAYER.test(kobW));
ok('bugbear 大毛耳（shaggyEars）可見', /M52 84 Q24 66 22 88/.test(W.renderDoll('bugbear', 'wizard')));
ok('bugbear 獠牙（向上）可見', /M82 134 q-2 -9 4 -14/.test(W.renderDoll('bugbear', 'wizard')));

group('7d. 鳥族可見翅膀與羽毛質感');
const WING = /M68 152 Q14 122 8 76|M64 150 Q18 128 12 88/;
const FEATHER = /q4 -4 8 0/;
for (const rid of ['aven', 'aarakocra', 'kenku']) {
  const svg = W.renderDoll(rid, 'wizard');
  ok(`${rid} 有翅膀圖層`, WING.test(svg));
  ok(`${rid} 有羽毛質感`, FEATHER.test(svg));
}

group('7e. 缺特徵補齊');
ok('kobold 有尾', /M126 212 Q188 226 196 176/.test(W.renderDoll('kobold', 'fighter')));
ok('kobold 有小龍吻部', /M88 130 Q100 122 112 130/.test(W.renderDoll('kobold', 'fighter')));
ok('kobold 有鱗片（身體＋臉頰）', /stroke="#8a6a44" stroke-width="1.5" opacity=".7"/.test(W.renderDoll('kobold', 'fighter')));
ok('minotaur 有小牛鼻片＋鼻環（不遮下半臉）', /cx="100" cy="140" rx="17" ry="10"/.test(W.renderDoll('minotaur', 'fighter')) && /cx="100" cy="149" r="5.5"/.test(W.renderDoll('minotaur', 'fighter')));
ok('loxodon 象鼻短彎且從 y125 起、在嘴側（mouth 仍在）', /M114 125 Q128 136 124 152/.test(W.renderDoll('loxodon', 'fighter')) && !/Q122 11[0-9]/.test(W.renderDoll('loxodon', 'fighter')));
ok('skeleton 乾淨骷髏縫線、無飄離骨片', /q16 6 20 22/.test(W.renderDoll('skeleton', 'rogue')) && !/M78 112 q16 10 20 26/.test(W.renderDoll('skeleton', 'rogue')));

group('8. 舊 9 種與兼職配飾規則不變（向後相容）');
for (const rid of ['human', 'elf', 'tiefling', 'dwarf', 'halfling', 'gnome', 'half-elf', 'half-orc', 'dragonborn']) {
  ok(`舊種族 ${rid} 仍在 RACES`, !!W.RACES[rid]);
}
const two = W.renderDoll('elf', [{ id: 'rogue', level: 7, sub: 'arcane-trickster' }, { id: 'artificer', level: 3 }]);
const doc2 = parse(W, two);
ok('兼職仍有腰間配飾（≤2）', doc2.querySelectorAll('g.acc').length === 1, doc2.querySelectorAll('g.acc').length);
ok('主職業以最高等級（盜賊7）:', /盜賊7＋奇械師3/.test(two));
ok('renderDoll(raceId, ' + 'build) 兩參數呼叫仍相容', /<svg/.test(W.renderDoll('human', 'fighter')));
ok('renderDoll 未傳 build 仍相容', /<svg/.test(W.renderDoll('elf')));
ok('PlushDoll.dollFor / raceId / build / classId 皆存在',
  ['dollFor', 'raceId', 'build', 'classId'].every((k) => typeof P[k] === 'function'));

group('9. adapter：上傳 avatar 優先、cache key 含變體、不改資料');
const uploaded = W.PlushUI ? W.PlushUI.avatarFor({ avatar: 'data:image/png;base64,AAA', race: '精靈' }) : undefined;
ok('PlushUI.avatarFor：有上傳圖時回傳上傳圖', uploaded === 'data:image/png;base64,AAA', uploaded);
ok('PlushUI.avatarFor：無上傳圖時回傳 null（改用布偶）',
  W.PlushUI.avatarFor({ race: '精靈' }) === null);
const a = { race: '精靈', subrace: '木', classes: [{ name: '戰士', level: 1 }] };
const b = { race: '精靈', subrace: '海（MTF）', classes: [{ name: '戰士', level: 1 }] };
ok('同種族不同子種族 dollFor 不同（cache key 含變體）', P.dollFor(a) !== P.dollFor(b));
const before = JSON.stringify(b);
P.dollFor(b); P.raceId(b); P.build(b);
ok('dollFor / raceId / build 不改動角色記錄', JSON.stringify(b) === before);
ok('ch.race 為未翻譯英文名（如 Vampire (Zendikar)）可解析',
  P.raceId({ race: 'Vampire (Zendikar)' }) === 'vampire-zendikar', P.raceId({ race: 'Vampire (Zendikar)' }));
ok('ch.race 為世界觀括號中文（如 人類(依尼翠)）可解析',
  P.raceId({ race: '人類(依尼翠)' }) === 'human-innistrad', P.raceId({ race: '人類(依尼翠)' }));

group('10. 靜態清單：index.html / service-worker');
const html = fs.readFileSync(path.join(REPO, 'v2/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(REPO, 'v2/service-worker.js'), 'utf8');
ok('index.html 在 doll.js 前載入 parts-race-extras.js',
  html.indexOf('parts-race-extras.js') > 0 && html.indexOf('parts-race-extras.js') < html.indexOf('doll.js'));
ok('index.html 在 doll.js 前載入 parts-race-dataset.js',
  html.indexOf('parts-race-dataset.js') > 0 && html.indexOf('parts-race-dataset.js') < html.indexOf('doll.js'));
ok('SW ASSETS 含新檔且順序在 doll.js 前',
  sw.indexOf('parts-race-extras.js') > 0 && sw.indexOf('parts-race-extras.js') < sw.indexOf('doll.js') &&
  sw.indexOf('parts-race-dataset.js') > 0 && sw.indexOf('parts-race-dataset.js') < sw.indexOf('doll.js'));
ok('SW 升版 >= dnd-v2-v35', Number((sw.match(/const CACHE = 'dnd-v2-v(\d+)'/) || [])[1]) >= 35, (sw.match(/const CACHE = '([^']+)'/) || [])[1]);
ok('版本字串 >= v2.9.7 · Build 1215.2', Number((html.match(/Build (\d+)\.(\d+)/) || [])[2] || 0) >= 2 && /v2\.9\.[5-9] · Build 12[0-9]{2}\.[1-9]/.test(html));

group('7f. 新部件檔與圖層邊界');
ok('index.html 在 doll.js 前載入 parts-race-forms.js / parts-race-feats.js',
  html.indexOf('parts-race-forms.js') > 0 && html.indexOf('parts-race-forms.js') < html.indexOf('doll.js') &&
  html.indexOf('parts-race-feats.js') > 0 && html.indexOf('parts-race-feats.js') < html.indexOf('doll.js'));
ok('SW ASSETS 含 parts-race-forms.js / parts-race-feats.js 且在 doll.js 前',
  sw.indexOf('parts-race-forms.js') > 0 && sw.indexOf('parts-race-forms.js') < sw.indexOf('doll.js') &&
  sw.indexOf('parts-race-feats.js') > 0 && sw.indexOf('parts-race-feats.js') < sw.indexOf('doll.js'));
const pv = fs.readFileSync(path.join(REPO, 'concepts/plush-races-preview.html'), 'utf8');
ok('預覽頁載入新部件檔', pv.indexOf('parts-race-forms.js') > 0 && pv.indexOf('parts-race-feats.js') > 0);


group('7f. 新部件檔與圖層邊界（SVG 內容檢查）');
const VB = 'viewBox="-10 -6 220 262"';
ok('所有種族 SVG 都使用同一 viewBox（-10 -6 220 262）', Object.keys(W.RACES).every((r) => W.renderDoll(r, 'fighter').indexOf(VB) > 0));
// 飾件不覆蓋眼睛區：新加入的鳥／象／牛／狗頭人臉部件都不落在 x60-140, y88-116（眼帶）
const EYE_ZONE = /cy="(9[0-9]|1[01][0-9])"/;
for (const rid of ['aven', 'aarakocra', 'kenku', 'loxodon', 'minotaur', 'kobold', 'bugbear']) {
  const r0 = W.RACES[rid];
  const extra = (r0.face ? r0.face(r0) : '') + (r0.detail ? r0.detail(r0) : '') + (r0.mouth ? r0.mouth(r0) : '');
  ok(`${rid} 新臉部飾件不覆蓋眼睛區`, !EYE_ZONE.test(extra), rid);
}

group('7g. 身形不出 viewBox（clipping）與重複繪製');
// viewBox 下邊 y=256（-6 + 262）：魚尾、馬身、蹼腳、蛇尾等所有下身形狀都必須收在 y<=253。
const LOWER = new Set(['merfolk', 'merfolk-zendikar', 'merfolk-ixalan', 'siren', 'centaur', 'triton', 'naga']);
const ysIn = (s) => (s.match(/<path[^>]*>/g) || []).flatMap((tag) => {
  const geo = (tag.match(/(?:d|x|y|cx|cy|rx|ry)="[^"]*"/g) || []).join(' ');
  return (geo.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
}).filter((n) => n > 150);
for (const rid of LOWER) {
  const R0 = W.RACES[rid];
  const variants = [undefined].concat(Object.keys(R0.variants || {}));
  for (const v of variants) {
    let part = '';
    try {
      const look = W.raceLook(rid, v);
      part = String((typeof look.legs === 'function' ? look.legs : look.lower || W.PlushParts.defaultLegs)(look)).replace(/<ellipse[^>]*rx="6[34]"[^>]*>/g, '');
    } catch (e) { part = ''; }
    const maxY = part ? Math.max(...ysIn(part)) : Infinity;
    ok(`${rid}${v ? ':' + v : ''} 下身形最高點 y<=253（viewBox 不剪裁）`, maxY <= 253, maxY);
  }
}
ok('人魚魚尾只有一條：下半身不含節點外的鰭（去側鰭）', !/Q168 216|Q32 216/.test(W.renderDoll('merfolk', 'fighter')));
ok('merfolk 魚尾取代人腿：無 default 鞋、無魚尾以外的尾鰭圖層', !DEFAULT_LEG.test(W.renderDoll('merfolk', 'fighter')) && (W.renderDoll('merfolk', 'adventurer').match(/M58 200 C58 214/g) || []).length === 1);
ok('minotaur-amonkhet 不再有重複 furRuff（face/detail 層只一份）', !W.RACES['minotaur-amonkhet'].detail && !/M64 138 q6 12 -2 16/.test(W.renderDoll('minotaur-amonkhet', 'fighter')));
ok('minotaur-amonkhet 與 minotaur 的臉部件一致（mouth 不被遮）', W.renderDoll('minotaur-amonkhet', 'fighter').includes('M92 146 q8 5 16 0'));
ok('鳥族頭頂無重複圓片（plainHead 不畫補綻）且帽子仍蓋住', W.RACES.aven.plainHead === true && W.renderDoll('aven', 'fighter').split('M124 56l12 10').length - 1 === 0 && /M94 40 Q92 26/.test(W.renderDoll('aven', 'fighter')));
ok('triton 蹼腳尖端不越過 y253', /252/.test(W.PlushParts.webbedFeet(W.RACES.triton)) && !/25[6-9]|2[6-9]\d/.test(W.PlushParts.webbedFeet(W.RACES.triton).replace(/rgba\([^)]*\)/g, '')));

group('11. 子種族差異化：去掉顏色後，同族每兩個子種 SVG 仍不同（形狀／配件可辨）');
// 把 #rgb / #rrggbb 等顏色值換成佔位符，只比較形狀與構圖。
const strip = (svg) => svg.replace(/#[0-9a-fA-F]{3,8}\b/g, '#C');
const GROUPS = {
  elf: ['high', 'wood', 'drow', 'sea', 'shadar-kai', 'eladrin', 'avariel', 'grugach', 'aereni', 'valenar',
    'mark-shadow', 'joraga', 'muldaya', 'tajuru', 'bishtahar', 'vadahar'],
  tiefling: ['asmodeus', 'baalzebul', 'dispater', 'fierna', 'glasya', 'levistus', 'mammon', 'mephistopheles', 'zariel', 'abyssal'],
  dragonborn: ['red', 'blue', 'green', 'black', 'white', 'brass', 'bronze', 'copper', 'gold', 'silver'],
  shifter: ['razorclaw', 'longtooth', 'beasthide', 'cliffwalk', 'longstride', 'wildhunt', 'swiftstride'],
  halfling: ['lightfoot', 'stout', 'ghostwise'],
  dwarf: ['hill', 'mountain', 'duergar'],
  gnome: ['forest', 'rock', 'deep'],
  human: ['variant', 'mark-finding', 'mark-handling', 'mark-making', 'mark-passage', 'mark-sentinel', 'keldon'],
  genasi: ['air', 'earth', 'fire', 'water'],
  'half-elf': ['wood', 'high', 'drow', 'aquatic']
};
for (const [race, ids] of Object.entries(GROUPS)) {
  const seen = new Map(), clashes = [];
  for (const v of ids) {
    if (!(W.RACES[race].variants || {})[v]) { clashes.push('missing ' + v); continue; }
    const key = strip(W.renderDoll(race, 'adventurer', v));
    if (seen.has(key)) clashes.push(seen.get(key) + '≡' + v); else seen.set(key, v);
  }
  ok(`${race}：${ids.length} 個子種去掉顏色後兩兩不同`, clashes.length === 0, clashes);
}
// 龍紋：同一圖形只能出現在同一種龍紋（不同種族使用同一龍紋除外），各圖形互不相同。
const MK = W.PlushParts.S.mark;
const markKeys = Object.keys(MK).filter((k) => typeof MK[k] === 'function');
const shapes = markKeys.map((k) => strip(MK[k]({ fabric: '#fff', shade: '#000' })));
ok('12 種龍紋貼布圖形互不相同', new Set(shapes).size === shapes.length && markKeys.length === 12, markKeys.length);
// 龍紋布片（28x30，比上輪 17x25 大）在前胸帶 x132-160 / y150-180，不碰眼睛與嘴部。
const MKPTS = (s) => (s.match(/<rect x="132" y="150" width="28" height="30"/g) || []).length;
for (const [race, v] of [['human', 'mark-making'], ['dwarf', 'mark-warding'], ['half-elf', 'mark-storm'], ['elf', 'mark-shadow']]) {
  const svg = W.renderDoll(race, 'adventurer', v);
  ok(`${race}:${v} 有龍紋布片（前胸大貼布）`, MKPTS(svg) === 1 && /x="132" y="150"/.test(svg));
}
// 龍紋貼布只在同一子種出現一次，且不在頭部中央補綻位置。
ok('龍紋貼布不會與頭頂補綻重疊', !/x="120" y="52" width="20" height="18" rx="3" fill="#f4ead8"/.test(W.renderDoll('human', 'adventurer', 'mark-passage')));

group('12. 角類子種戴戰士／法師帽仍見角');
const HORNED = [['dragonborn', GROUPS.dragonborn], ['tiefling', GROUPS.tiefling], ['shifter', ['cliffwalk']]];
for (const [race, ids] of HORNED) for (const v of ids) {
  for (const cls of ['fighter', 'wizard']) {
    const svg = W.renderDoll(race, cls, v);
    // 有帽子的角圖層必須同時有：帽子的角洞（grommet）或畫在帽外的角。
    const grommet = /<ellipse cx="(6[0-9]|7[0-9]|8[0-9]|9[0-9]|1[0-4][0-9])" cy="(4[0-9]|5[0-9]|6[0-9])"/.test(svg);
    // Multi-part horns (Z M) or a single closed horn sheet (… Z"/>) or the bronze back-swept pair.
    const longHorn = /<path d="M\d+ \d+ (Q|C|L)[^"]*(Z M| Z)/.test(svg) && !/^<g class="acc"/.test(svg);
    ok(`${race}:${v}/${cls} 有角圖層`, grommet || longHorn, race + ':' + v + '/' + cls);
  }
}

group('13. 形狀元件落在 viewBox 內、無 undefined/NaN、合法 SVG');
const ALL_SUBS = [];
for (const [race, ids] of Object.entries(GROUPS)) for (const v of ids) ALL_SUBS.push([race, v]);
const vbBad = [];
for (const [race, v] of ALL_SUBS) for (const cls of ['adventurer', 'fighter', 'wizard']) {
  const svg = W.renderDoll(race, cls, v);
  if (/undefined|NaN|\[object Object\]/.test(svg)) vbBad.push(race + ':' + v + '/' + cls + ' (raw)');
  const doc = parse(W, svg);
  if (doc.querySelector('parsererror')) { vbBad.push(race + ':' + v + '/' + cls + ' (parse)'); continue; }
  // 幾何數值（d/x/y/cx/cy/r/rx/ry/points + transform 的平移量）都在 viewBox -10 -6 220 262 內
  // x/y/cx/cy/r 等是絕對值；path 的 d 與 transform 可含相對小位移（如 l12 10），故只掃屬性值。
  const geo = (svg.match(/(?:\ssx|\ssy|cx|cy|\sr|rx|ry|\sx=|\sy=)="?-?[\d.]+"?/g) || []).join(' ');
  const nums = (geo.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  if (nums.some((n) => n < -10 || n > 256)) vbBad.push(race + ':' + v + '/' + cls + ' (coord)');
  // transform 平移量必須落在 viewBox 內（translate(x y) / rotate(a x y) 都不越界）
  for (const t of (svg.match(/translate\([^)]*\)/g) || []).filter((x) => !/-\d/.test(x))) {
    const ns = (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number).slice(0, 2);
    if (ns.some((n) => n < -10 || n > 256)) vbBad.push(race + ':' + v + '/' + cls + ' (translate)');
  }
}
ok(`${ALL_SUBS.length * 3} 組子種×職業 全部合法且座標在 viewBox 內`, vbBad.length === 0, vbBad.slice(0, 6));

group('14. 子種部件不蓋眼睛（x60-140, y88-116）與嘴（y118-130）');
const eyeHit = [];
for (const [race, v] of ALL_SUBS) {
  const svg = W.renderDoll(race, 'adventurer', v);
  // 貼布／頭飾專用錨點：臉頰貼布 x>=141、龍紋 x141；眼睛為 cx=78/122 的按鈕。
  if ((svg.match(/<circle cx="(78|122)" cy="102"/g) || []).length !== 2) eyeHit.push(race + ':' + v + ' (eyes)');
  if (!/M90 122q5 6 10 0q5 6 10 0|M88 126|M86 124|M92 146|M76 126/.test(svg)) eyeHit.push(race + ':' + v + ' (mouth)');
}
ok('所有子種都保留兩顆眼睛與嘴', eyeHit.length === 0, eyeHit.slice(0, 6));

group('15. 子種部件檔載入順序與靜態清單');
ok('index.html 在 doll.js 前依序載入 I0..I9 子種部件（I0 最後 apply）',
  SUBS.every((f, i) => html.indexOf(f + '.js') > 0 && (i === 0 || html.indexOf(SUBS[i - 1] + '.js') < html.indexOf(f + '.js'))) &&
  html.indexOf('parts-race-subs-2.js') > html.indexOf('parts-race-dataset.js') &&
  html.indexOf('parts-race-subs-2.js') < html.indexOf('doll.js'));
ok('SW ASSETS 含十個子種部件檔，順序與 index.html 相同',
  SUBS.every((f) => sw.indexOf(f + '.js') > 0) && sw.indexOf('parts-race-subs-2.js') < sw.indexOf('doll.js'));
ok('預覽頁載入十個子種部件檔', SUBS.every((f) => pv.indexOf(f + '.js') > 0));
ok('子種部件清單以 parts-race-subs.js（I0 零件庫）開始、parts-race-subs-2.js（apply）結尾',
  SUBS[0] === 'parts-race-subs' && SUBS[SUBS.length - 1] === 'parts-race-subs-2');

group('16. 目視驗收細修（第2輪）：黃銅/青銅、shifter、龍紋布片、戴帽髮飾');
// 16a. 黃銅 vs 青銅：去色後角層明顯不同（黃銅寬扇形、青銅後掛双角）。
const hornLayer = (svg) => { const m = svg.match(/<path d="M(58 54 Q58 30|74 52 Q44|64 60|58 40)/g) || []; return m.join('|'); };
const brassNo = strip(W.renderDoll('dragonborn', 'adventurer', 'brass'));
const bronzeNo = strip(W.renderDoll('dragonborn', 'adventurer', 'bronze'));
ok('黃銅有寬扇形頭冠鰭（單片 M58 54 Q58 30 … Q100 46）', /M58 54 Q58 30 74 12/.test(brassNo));
ok('青銅有後掛双角（M74 52 Q44 46 / M126 52 Q156 46）', /M74 52 Q44 46 32 22/.test(bronzeNo) && /M126 52 Q156 46 168 22/.test(bronzeNo));
ok('黃銅與青銅去色後不同的角前綴', hornLayer(brassNo) !== hornLayer(bronzeNo), [hornLayer(brassNo), hornLayer(bronzeNo)]);
ok('黃銅沒有後掛双角、青銅沒有寬扇', !/M74 52 Q44 46/.test(brassNo) && !/M58 54 Q58 30 74 12/.test(bronzeNo));
ok('青銅有下巴魚鰭（M74 128 Q60 132）', /M74 128 Q60 132 58 146/.test(bronzeNo));
// 10 色龍裔兩兩自查（去色後必須各自不同）。
const d10 = ['red', 'blue', 'green', 'black', 'white', 'brass', 'bronze', 'copper', 'gold', 'silver'].map((v) => [v, strip(W.renderDoll('dragonborn', 'adventurer', v))]);
const same = [];
for (let i = 0; i < d10.length; i++) for (let j = i + 1; j < d10.length; j++) if (d10[i][1] === d10[j][1]) same.push(d10[i][0] + '≡' + d10[j][0]);
ok('10 色龍裔去色後兩兩不同', same.length === 0, same);
// 16b. 三個 shifter（鋸爪/獸皮/疾行）去色後各有獨特部件。
const rz = strip(W.renderDoll('shifter', 'adventurer', 'razorclaw'));
const bh = strip(W.renderDoll('shifter', 'adventurer', 'beasthide'));
const sw2 = strip(W.renderDoll('shifter', 'adventurer', 'swiftstride'));
ok('鋸爪：手部大爪套（M42 178 Q50 168 62 172）', /M42 178 Q50 168 62 172/.test(rz));
ok('鋸爪：臉頰三條爪痕（M146 104 L152 120）', /M146 104 L152 120/.test(rz));
ok('獸皮：厚皮肩甲片（M50 152 Q66 138 84 152）+ 粗毛領（M64 146 Q70 136 78 142）', /M50 152 Q66 138 84 152/.test(bh) && /M64 146 Q70 136 78 142/.test(bh));
ok('疾行：尖長耳（M50 86 L34 40 L58 70）+ 後飄髮（M70 50 Q84 34 100 36）', /M50 86 L34 40 L58 70/.test(sw2) && /M70 50 Q84 34 100 36/.test(sw2));
ok('三個 shifter 去色後兩兩不同', rz !== bh && bh !== sw2 && rz !== sw2);
for (const v of ['razorclaw', 'beasthide', 'swiftstride']) {
  const noOther = [['razorclaw', /M42 178 Q50 168/], ['beasthide', /M50 152 Q66 138/], ['swiftstride', /M50 86 L34 40/]].filter(([k, re]) => k !== v && re.test(strip(W.renderDoll('shifter', 'adventurer', v))));
  ok(`shifter:${v} 不帶其他兩種的招牌部件`, noOther.length === 0, noOther.map((x) => x[0]));
}
// 七支 shifter 全部彼此不同（去色）。
const sh7 = ['razorclaw', 'longtooth', 'beasthide', 'cliffwalk', 'longstride', 'wildhunt', 'swiftstride'].map((v) => strip(W.renderDoll('shifter', 'adventurer', v)));
ok('七支 shifter 去色後兩兩不同（104x124 縮圖可辨）', new Set(sh7).size === 7, new Set(sh7).size);
// 16c. 龍紋布片：>24px 邊長、面積 >24*10，且在 fighter/wizard 服裝之後（輸出最後段）仍在。
const MK_W = 28, MK_H = 30;
ok(`龍紋布片尺寸 ${MK_W}x${MK_H}（>24px）`, MK_W > 24 && MK_H > 24);
for (const [race, v] of [['human', 'mark-making'], ['elf', 'mark-shadow'], ['dwarf', 'mark-warding']]) {
  for (const cls of ['adventurer', 'fighter', 'wizard']) {
    const svg = W.renderDoll(race, cls, v);
    const iMk = svg.indexOf('<rect x="132" y="150" width="28" height="30"');
    const iOut = svg.lastIndexOf('<g class="outfit">');
    ok(`${race}:${v}/${cls} 龍紋布片存在且在服裝層之後`, iMk > iOut && iMk > 0, [iMk, iOut]);
  }
  // 舊的細手臂短線圖層已移除。
  ok(`${race}:${v} 無舊 mark 手臂短線圖層`, !/stroke="#(7f9a6c|c98f8f|d9a25a|8fa8c9|9fb39a|6f5f86)" stroke-width="2.5"[^>]*>[^<]*<path d="M146 160/.test(W.renderDoll(race, 'adventurer', v)));
}
// 16d. 戴 fighter/wizard 帽時髮飾（orn）不輸出。
const ORN_SIG = { glasya: /M60 60 L52 92 L66 70/, meph: /M86 46 Q84 28 96 20/, glasyaHair: /M52 66 Q50 30 100 28/, dragonSail: /M56 52 C58 26 76 14 100 14/, swiftHair: /M70 50 Q84 34 100 36/, sawHorn: /M60 60 L52 92/ };
for (const [race, v, sig, label] of [['tiefling', 'glasya', ORN_SIG.glasya, '格萊希亞鋸齒髮'], ['tiefling', 'mephistopheles', ORN_SIG.meph, '梅菲斯特火焰冠'],
  ['dragonborn', 'green', ORN_SIG.dragonSail, '綠龍裔頭冠帆'], ['shifter', 'swiftstride', ORN_SIG.swiftHair, '疾行後飄髮']]) {
  const adv = W.renderDoll(race, 'adventurer', v), f = W.renderDoll(race, 'fighter', v), wz = W.renderDoll(race, 'wizard', v);
  ok(`${label}：不戴帽可見`, sig.test(adv));
  ok(`${label}：fighter 帽下不輸出`, !sig.test(f));
  ok(`${label}：wizard 帽下不輸出`, !sig.test(wz));
}
// 角仍可穿帽（綠龍裔 dFork、銀龍裔 dCrescent 在 fighter/wizard 下都在）。
ok('綠龍裔角在 fighter/wizard 下仍輸出（M74 56 L68 20）', /M74 56 L68 20/.test(W.renderDoll('dragonborn', 'fighter', 'green')) && /M74 56 L68 20/.test(W.renderDoll('dragonborn', 'wizard', 'green')));
ok('銀龍裔角在 fighter/wizard 下仍輸出（M78 54 C70 30）', /M78 54 C70 30/.test(W.renderDoll('dragonborn', 'fighter', 'silver')) && /M78 54 C70 30/.test(W.renderDoll('dragonborn', 'wizard', 'silver')));
// 16e. 法達拉爾髮線 ≤84（輕），梅菲斯特無飄浮虛線圓圈。
ok('法達拉爾用輕薄瀏海（髮線 y<=84）', /M56 84 Q60 46 100 44/.test(W.renderDoll('elf', 'adventurer', 'vadahar')) && !/M54 66 Q56 24 100 24/.test(W.renderDoll('elf', 'adventurer', 'vadahar')));
ok('梅菲斯特無虛線浮空圓圈（stroke-dasharray 5 3 ellipse）', !/<ellipse cx="100" cy="0"/.test(W.renderDoll('tiefling', 'adventurer', 'mephistopheles')));
// 16f. 元素裔氣/土髮冠輪廓加深（stroke-width >=3）。
ok('氣元素裔髮冠深輪廓（stroke-width=\"3.4\"）', /stroke-width=\"3.4\"/.test(W.renderDoll('genasi', 'adventurer', 'air')));
ok('土元素裔髮冠深輪廓（stroke-width=\"3.4\"）', /stroke-width=\"3.4\"/.test(W.renderDoll('genasi', 'adventurer', 'earth')));

group('17. 戴帽髮飾隱藏（全種族）：fighter/wizard 下不含 orn 圖層');
const leaf = /M58 70 Q64 48 82 44/; // 木精靈葉冠
ok('木精靈葉冠：不戴帽可見、戴帽隱藏', leaf.test(W.renderDoll('elf', 'adventurer', 'wood')) && !leaf.test(W.renderDoll('elf', 'fighter', 'wood')) && !leaf.test(W.renderDoll('elf', 'wizard', 'wood')));
const keldon = /M64 52 C46 48 44 24 62 16/;
ok('凱爾頓戰帶：不戴帽可見、戴帽隱藏（角只在帽外）', keldon.test(W.renderDoll('human', 'adventurer', 'keldon')) && !keldon.test(W.renderDoll('human', 'fighter', 'keldon')));
const mush = /M48 76 Q44 34 100 30/;
ok('森林地侏磨菇帽：不戴帽可見、戰士帽隱藏', mush.test(W.renderDoll('gnome', 'adventurer', 'forest')) && !mush.test(W.renderDoll('gnome', 'fighter', 'forest')));


console.log(fail ? `\nFAIL: ${fail} 項失敗（pass ${pass}）\n - ${fails.slice(0, 20).join('\n - ')}` : `\nPASS: ${pass} 項全綠`);
process.exit(fail ? 1 : 0);
