/* B 期升級精靈（純邏輯）Node 測試。
 * 執行（cwd = repo 根）：node archive/dev-scratch/test_levelup_wizard.js
 * 依賴：shared/level-rules.js（A 期）、data/class-choices.json、data/spells.json、data/feats.json。
 * 驗證：精靈流程（職業→計畫→子職→ASI／專長→職業選項→法術→預覽→提交）、配額／重複／先決條件，
 *        DM 世界拒絕、角色／世界／等級不一致拒絕、只改目標角色、不重置當前資源、冪等（連按只升一級）。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const L = require('../../shared/level-rules.js');

const REPO = path.join(__dirname, '../..');
function P(f) { return JSON.parse(fs.readFileSync(path.join(REPO, 'data', f), 'utf8')); }

let WIZ = null;
try { WIZ = require('../../shared/levelup-wizard.js'); } catch (e) { WIZ = null; }

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; }
  else { fail++; fails.push(name); console.log('  ❌ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); }
}
function group(n) { console.log('— ' + n); }

if (!WIZ) {
  console.log('❌ 缺少 shared/levelup-wizard.js（B 期精靈尚未實作）');
  console.log('結果：' + pass + ' 通過, ' + (fail + 1) + ' 失敗');
  process.exit(1);
}

const CHOICES = P('class-choices.json');
const SPELLS = P('spells.json').spells;
const FEATS = P('feats.json').feats;
const DATA = { classChoices: CHOICES, spells: SPELLS, feats: FEATS };

const LOCAL = 'w_local_default';
const DMW = 'w_dm_demo';

function mkChar(cls, lv, sub) {
  const c = {
    id: 'c_test_' + cls + lv,
    name: '測試角色',
    level: lv,
    hp: { current: 12, max: 30, temp: 0 },
    abilities: { str: 10, dex: 12, con: 14, int: 16, wis: 10, cha: 13 },
    abilityBonus: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    classes: [{ name_en: cls, name: cls, level: lv }],
    spellbook: [],
    spellsText: '',
    spellSlots: Array.from({ length: 9 }, (_, i) => ({ level: i + 1, max: i === 0 ? 2 : 0, used: i === 0 ? 1 : 0 })),
    resources: [{ name: '動作如潮', max: 1, used: 0, reset: 'short' }],
    feats: [], skills: {}, profSaves: {},
    worldProgress: {}, inventory: []
  };
  if (sub) c.classes[0].subclass_en = sub;
  return c;
}

/* U2：HP 改由玩家在預覽步驟輸入（不自動代填）；測試以規則平均值代入，維持原有 HP 斷言。 */
function fillHp(st, v) {
  const hp = (v !== undefined) ? v : ((st && st.plan && Number(st.plan.hpGain)) || 0);
  const r = WIZ.setHp(st, hp);
  ok('玩家輸入本級 HP 增加值 ' + hp, r && r.ok, r);
  return r;
}

/* 便捷函式：把精靈走到指定步驟，回傳 state。 */
function open(state, charId, className) {
  const r = WIZ.open(state, { characterId: charId });
  ok('open 成功（' + charId + '）', r && r.ok, r);
  return r;
}

const WORLDS = [
  { worldId: LOCAL, type: 'local', name: '單人漫遊' },
  { worldId: DMW, type: 'dm', name: 'DM 世界' }
];

function newState(chars) {
  return WIZ.createWizardState({
    characters: chars, worlds: WORLDS, localWorldId: LOCAL,
    classChoices: CHOICES, spells: SPELLS, feats: FEATS,
    abilityDefs: [
      { key: 'str', zh: '力量' }, { key: 'dex', zh: '敏捷' }, { key: 'con', zh: '體質' },
      { key: 'int', zh: '智力' }, { key: 'wis', zh: '感知' }, { key: 'cha', zh: '魅力' }
    ]
  });
}

/* 依步驟推進到「預覽」：自動填充所有必填項（供成功流程使用）。 */
function autoFill(state, opts) {
  opts = opts || {};
  let guard = 0;
  while (!state.done && guard++ < 40) {
    const step = WIZ.currentStep(state);
    if (!step) break;
    if (step.kind === 'class') {
      ok('選職業', WIZ.chooseClass(state, opts.className || state.availableClasses[0].name_en).ok);
    } else if (step.kind === 'subclass') {
      const sub = opts.subclass || step.options[0].name_en;
      const r = WIZ.chooseSubclass(state, sub);
      ok('選子職 ' + sub, r.ok, r);
    } else if (step.kind === 'asi') {
      const r = WIZ.setAsi(state, { type: 'score', a: 'con', b: 'dex' });
      ok('ASI +1/+1', r.ok, r);
    } else if (step.kind === 'choice') {
      const picks = Object.assign({}, opts.choices && opts.choices[step.key]);
      const n = step.count;
      const names = picks && picks.length ? picks : (step.options || []).slice(0, n);
      const r = WIZ.setChoices(state, step.key, names);
      ok('選 ' + step.key + ' ' + n + ' 項', r.ok, r);
    } else if (step.kind === 'spells') {
      const r = WIZ.fillSpellsAuto(state, opts.spellPref || 'first');
      ok('自動填法術', r.ok, r);
    } else if (step.kind === 'preview') {
      break;
    } else {
      break;
    }
  }
  ok('走到預覽步驟', !!(state.done || (WIZ.currentStep(state) && WIZ.currentStep(state).kind === 'preview')), WIZ.currentStep(state));
}

console.log('======== B 期升級精靈（純邏輯）========');

group('1. 新戰士 L1（本地世界）');
{
  const ch = mkChar('fighter', 1);
  const st = newState([ch]);
  const r = open(st, ch.id);
  ok('state.ok 且未提交', r.ok && st.status === 'open', st.status);
  ok('第一步為選職業', WIZ.currentStep(st).kind === 'class', WIZ.currentStep(st));
  ok('職業清單 13 個', st.availableClasses.length === 13);
  // 選戰士 → 應到預覽（HP 增量 8 = 10/2+1+2）
  WIZ.chooseClass(st, 'fighter');
  let step = WIZ.currentStep(st);
  // 單一步驟（只有 HP）時，hp 步驟本身就是最終確認頁（帶 preview）。
  ok('戰士 L1→2 到預覽', step.kind === 'preview' || (step.kind === 'hp' && step.canNext && !!step.preview), step);
  ok('HP 增量 = 平均(5+1)+體質(+2)=8', st.plan.hpGain === 8, st.plan.hpGain);
  fillHp(st);
  const res = WIZ.commit(st);
  ok('提交成功', res.ok, res);
  const after = res.character;
  ok('戰士升到 2 級', after.classes[0].level === 2, after.classes[0].level);
  ok('總等級 = 2', WIZ.totalLevel(after) === 2, WIZ.totalLevel(after));
  ok('HP max 30→38', after.hp.max === 38, after.hp.max);
  ok('提交後狀態已提交（鎖住重提交）', st.status === 'committed', st.status);
  const res2 = WIZ.commit(st);
  ok('重複提交被拒（冪等）', !res2.ok, res2);
  ok('原角色物件未被就地改（回傳新物件）', ch.classes[0].level === 1, ch.classes[0].level);
}

group('2. 戰士 2→3（子職，選後以 pendingSubclass 重算同級選項）');
{
  const ch = mkChar('fighter', 2); ch.hp = { current: 20, max: 44, temp: 0 };
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  let step = WIZ.currentStep(st);
  ok('戰士 L2→3 第一步為子職', step.kind === 'subclass' && step.options.length === 8, step.kind);
  ok('子職依職業：戰士 L3', st.plan.subclassLevel === 3);
  ok('選子職前不可提交（commit 被拒）', !WIZ.commit(st).ok);
  const r = WIZ.chooseSubclass(st, 'Battle Master');
  ok('選 Battle Master', r.ok, r);
  ok('重算同一級：變更為戰技步驟', WIZ.currentStep(st).kind === 'choice' && WIZ.currentStep(st).key === 'battle_master_maneuvers', WIZ.currentStep(st));
  ok('戰技須選 3 項', WIZ.currentStep(st).count === 3);
  ok('精靈狀態記錄 pendingSubclass', st.draft.pendingSubclass === 'Battle Master');
  // 未滿數量不可下一步
  WIZ.setChoices(st, 'battle_master_maneuvers', ['Ambush', 'Brace']);
  ok('不足配額不可下一步', !WIZ.next(st).ok);
  WIZ.setChoices(st, 'battle_master_maneuvers', ['Ambush', 'Brace', 'Ambush']);
  ok('重複選項被拒', !WIZ.setChoices(st, 'battle_master_maneuvers', ['Ambush', 'Ambush', 'Brace']).ok);
  WIZ.setChoices(st, 'battle_master_maneuvers', ['Ambush', 'Brace', 'Bait and Switch']);
  // U2：所有步驟已填 → 直接落到預覽；此時未輸入 HP，next() 不得前進（留在預覽），canCommit 仍為 false。
  WIZ.next(st);
  ok('全部填完後在預覽（HP 未填）', WIZ.currentStep(st) && WIZ.currentStep(st).kind === 'preview' && WIZ.canCommit(st) === false, WIZ.currentStep(st) && WIZ.currentStep(st).kind);
  ok('預覽未填 HP 不可提交', WIZ.currentStep(st).kind === 'preview' && WIZ.next(st).ok === false, WIZ.next(st));
  fillHp(st);
  const res = WIZ.commit(st);
  ok('提交成功', res.ok, res);
  const a = res.character;
  ok('等級 3、子職 Battle Master', a.classes[0].level === 3 && a.classes[0].subclass_en === 'Battle Master', a.classes[0]);
  ok('choices 記錄 3 戰技', a.classes[0].choices && a.classes[0].choices.battle_master_maneuvers.length === 3, a.classes[0].choices);
  ok('HP max 44 + 8 = 52', a.hp.max === 52, a.hp.max);
  ok('HP current 不變（20）', a.hp.current === 20, a.hp.current);
}

group('3. 術士 3→4（戲法 + ASI，法術不重複）');
{
  const ch = mkChar('sorcerer', 3, 'Draconic Bloodline');
  ch.spellbook = [{ id: 1, name: 'Fire Bolt', level: 0 }];
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'sorcerer');
  const kinds = st.plan.steps.map(s => s.type);
  ok('步驟含 ASI 與法術', kinds.indexOf('asi') !== -1 && kinds.indexOf('spells') !== -1, kinds);
  let step = WIZ.currentStep(st);
  ok('第一步 ASI', step.kind === 'asi', step.kind);
  // ASI +2 單屬性
  ok('ASI 同屬性 +1/+1 被拒', !WIZ.setAsi(st, { type: 'score', a: 'cha', b: 'cha' }).ok);
  ok('ASI 未選不可下一步', !WIZ.next(st).ok);
  ok('ASI +2 魅力', WIZ.setAsi(st, { type: 'score', a: 'cha' }).ok);
  WIZ.next(st);
  step = WIZ.currentStep(st);
  ok('第二步法術', step.kind === 'spells', step.kind);
  ok('戲法須 1、已知須 1', step.counts.cantrips === 1 && step.counts.known === 1, step.counts);
  ok('術士 L3→4 已知候選可用（1 環法術）', step.knownOptions.length > 0, step.knownOptions.length);
  if (!step.knownOptions.length) { console.log('  ⚠ 已知候選為空，後續法術斷言跳過'); }
  const firstKnown = (step.knownOptions[0] || { name_en: 'Burning Hands' }).name_en;
  // 戲法重複（Fire Bolt 已會）
  const dupe = WIZ.setSpells(st, { cantrips: ['Fire Bolt', 'Light'], known: [firstKnown] });
  ok('戲法超額被拒（Fire Bolt 不得再選）', !dupe.ok, dupe);
  // 超額
  const optNames = (arr) => arr.slice(0, 2).map(s => s.name_en);
  const over = WIZ.setSpells(st, { cantrips: optNames(step.cantripOptions), known: [firstKnown] });
  ok('戲法超額被拒', !over.ok, over);
  // 正確
  const good = WIZ.setSpells(st, { cantrips: [step.cantripOptions[0].name_en], known: [firstKnown] });
  ok('合法戲法＋法術', good.ok, good);
  ok('未滿不可下一步（known 缺）', !WIZ.setSpells(st, { cantrips: [step.cantripOptions[0].name_en], known: [] }).ok);
  // U2：法術步驟填滿即落到預覽；HP 未填前不可提交，填入後才可。
  WIZ.setSpells(st, { cantrips: [step.cantripOptions[0].name_en], known: [firstKnown] });
  ok('法術填滿後在預覽（HP 未填）', WIZ.currentStep(st) && WIZ.currentStep(st).kind === 'preview' && WIZ.canCommit(st) === false, WIZ.currentStep(st) && WIZ.currentStep(st).kind);
  fillHp(st);
  const res = WIZ.commit(st);
  ok('提交成功', res.ok, res);
  const a = res.character;
  // ASI +2 single: only abilityBonus changes (same model as v2 applyASI).
  ok('魅力 +2（abilityBonus.cha=2，abilities 不變）', a.abilityBonus.cha === 2 && a.abilities.cha === 13, { ab: a.abilityBonus, v: a.abilities.cha });
  // 戲法另存於職業記錄，不重複進法術書。
  ok('法術書 +1（戲法除外；1 舊 + 1 已知）', a.spellbook.length === 2, a.spellbook.map(s => s.name));
  ok('舊法術不重複（Fire Bolt 只出現一次）', a.spellbook.filter(s => s.name === 'Fire Bolt').length === 1);
  ok('新戲法記於職業 cantrips', Array.isArray(a.classes[0].cantrips) && a.classes[0].cantrips.length === 1, a.classes[0].cantrips && a.classes[0].cantrips.length);
  ok('術士升到 4 級', a.classes[0].level === 4);
  ok('當前法術位不重置（已用 1 未動）', a.spellSlots[0].used === 1, a.spellSlots[0]);
  ok('法術位上限更新為 4/3', a.spellSlots[0].max === 4 && a.spellSlots[1].max === 3, a.spellSlots.slice(0, 2));
}

group('4. 法師 L1（新職業流程）');
{
  const ch = mkChar('wizard', 1);
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'wizard');
  let step = WIZ.currentStep(st);
  ok('法師 L1→2 子職先', step.kind === 'subclass' && step.options.length === 11, step.kind);
  ok('子職等級 2', st.plan.subclassLevel === 2);
  WIZ.chooseSubclass(st, 'School of Evocation');
  step = WIZ.currentStep(st);
  ok('選子職後到法術步驟', step.kind === 'spells', step.kind);
  ok('法術書 +2、準備 +1', step.counts.spellbook === 2 && step.counts.prepared === 1, step.counts);
  ok('法術清單只出法師可用（無治療真言）', !step.preparedOptions.some(s => s.name_en === 'Cure Wounds'), step.preparedOptions.slice(0, 3));
  const r = WIZ.fillSpellsAuto(st, 'first');
  ok('自動填法術', r.ok, r);
  fillHp(st);
  const res = WIZ.commit(st);
  ok('提交成功', res.ok, res);
  const a = res.character;
  ok('法師 L2 + Evocation', a.classes[0].level === 2 && a.classes[0].subclass_en === 'School of Evocation');
  ok('法術書 +2', a.spellbook.length === 2, a.spellbook.length);
}

group('5. 法師 3→4（法術書每級 +2 且不重複）');
{
  const ch = mkChar('wizard', 3, 'School of Evocation');
  ch.spellbook = [{ id: 1, name: 'Magic Missile', level: 1 }, { id: 2, name: 'Shield', level: 1 }];
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'wizard');
  ok('法師 L3→4 第一步 ASI（已具子職）', WIZ.currentStep(st).kind === 'asi', WIZ.currentStep(st).kind);
  WIZ.setAsi(st, { type: 'score', a: 'int' });
  WIZ.next(st);
  const step = WIZ.currentStep(st);
  ok('法術書 +2', step.counts.spellbook === 2, step.counts);
  ok('法術書候選已排除既有 Shield', !step.spellbookOptions.some(s => s.name_en === 'Shield'));
  // 混入既有法術應被拒
  ok('既有法術不可重複選', !WIZ.setSpells(st, { cantrips: [], prepared: [], spellbook: ['Shield', 'Grease'] }).ok);
  const names = step.spellbookOptions.slice(0, 2).map(s => s.name_en);
  const prNames = step.preparedOptions.slice(0, step.counts.prepared).map(s => s.name_en);
  const cNames = step.cantripOptions.slice(0, step.counts.cantrips).map(s => s.name_en);
  ok('合法填寫', WIZ.setSpells(st, { cantrips: cNames, prepared: prNames, spellbook: names }).ok);
  fillHp(st);
  const res = WIZ.commit(st);
  ok('提交成功', res.ok, res);
  const a = res.character;
  ok('法術書 2+2=4 本', a.spellbook.length === 4, a.spellbook.map(s => s.name));
  ok('智力 +2（abilityBonus.int=2，abilities 不變）', a.abilityBonus.int === 2 && a.abilities.int === 16, { ab: a.abilityBonus, v: a.abilities.int });
}

group('6. 聖騎士 1→2（戰鬥風格 + 法術）');
{
  const ch = mkChar('paladin', 1);
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'paladin');
  let step = WIZ.currentStep(st);
  ok('第一步法術（準備 +2）', step.kind === 'spells' && step.counts.prepared === 2, step.counts);
  const cAnt = WIZ.setSpells(st, { cantrips: ['Light'], prepared: [] });
  ok('聖騎士無戲法：選戲法被拒', !cAnt.ok, cAnt);
  const pr = step.preparedOptions.slice(0, 2).map(s => s.name_en);
  ok('選 2 個準備法術', WIZ.setSpells(st, { cantrips: [], prepared: pr }).ok);
  WIZ.next(st);
  step = WIZ.currentStep(st);
  ok('第二步戰鬥風格', step.kind === 'choice' && step.key === 'fighting_style' && step.count === 1, step.kind);
  ok('聖騎士風格含 Blessed Warrior', step.options.indexOf('Blessed Warrior') !== -1);
  WIZ.setChoices(st, 'fighting_style', ['Dueling']);
  fillHp(st);
  const res = WIZ.commit(st);
  ok('提交成功', res.ok, res);
  const a = res.character;
  ok('聖騎士 L2', a.classes[0].level === 2);
  ok('風格記入 choices', a.classes[0].choices.fighting_style[0] === 'Dueling');
  ok('法術書（準備型：已選準備法術入 spellbook）', a.spellbook.length >= 2, a.spellbook.length);
}

group('7. 戰士 → 法師兼職（新兼職 1 級）');
{
  const ch = mkChar('fighter', 3, 'Champion'); ch.hp = { current: 25, max: 51, temp: 0 };
  const st = newState([ch]);
  open(st, ch.id);
  const wiz = st.availableClasses.find(c => c.name_en === 'wizard');
  ok('新兼職法師在清單', !!wiz);
  WIZ.chooseClass(st, 'wizard');
  let step = WIZ.currentStep(st);
  ok('兼職法師 1 級先法子職（法師 L2 才選）', step.kind === 'spells', step.kind);
  ok('無子職步驟（新兼職 1 級未達法師 2）', !st.plan.steps.some(s => s.type === 'subclass'));
  ok('兼職 HP 取平均 4+體質2=6', st.plan.hpGain === 6, st.plan.hpGain);
  ok('法術書 6 本（1 級新兼職）', step.counts.spellbook === 6, step.counts.spellbook);
  WIZ.fillSpellsAuto(st);
  fillHp(st);
  const res = WIZ.commit(st);
  ok('提交成功', res.ok, res);
  const a = res.character;
  ok('新增第二職業法師 1 級', a.classes.length === 2 && a.classes[1].name_en === 'wizard' && a.classes[1].level === 1, a.classes && a.classes.map(c => [c.name_en, c.level]));
  ok('原戰士 3 級不變', a.classes[0].level === 3);
  ok('總等級 4', WIZ.totalLevel(a) === 4);
  ok('HP max 51+6=57', a.hp.max === 57, a.hp.max);
}

group('8. 先決條件：邪術師祈喚（Agonizing Blast 需魔能爆）');
{
  const ch = mkChar('warlock', 1, 'The Fiend');
  // 角色尚未會 Eldritch Blast
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'warlock');
  // 先過法術步驟（known +1）
  let step = WIZ.currentStep(st);
  ok('第一步法術', step.kind === 'spells');
  // 故意不選 Eldritch Blast，選別的已知法術
  const other = step.knownOptions.find(s => s.name_en !== 'Eldritch Blast').name_en;
  WIZ.setSpells(st, { cantrips: [], known: [other] });
  WIZ.next(st);
  step = WIZ.currentStep(st);
  ok('第二步祈喚 2 項', step.kind === 'choice' && step.key === 'eldritch_invocations' && step.count === 2, { k: step.kind, c: step.count });
  ok('Agonizing Blast 不在候選（未會魔能爆）', step.options.indexOf('Agonizing Blast') === -1);
  const bad = WIZ.setChoices(st, 'eldritch_invocations', ['Agonizing Blast', 'Armor of Shadows']);
  ok('強行選不合先決條件被拒', !bad.ok, bad);
  ok('選擇合法祈喚', WIZ.setChoices(st, 'eldritch_invocations', ['Armor of Shadows', 'Devil\'s Sight']).ok);
  fillHp(st);
  const res = WIZ.commit(st);
  ok('提交成功', res.ok, res);
}

group('9. DM 世界提交被拒（在線與離線皆同）');
{
  const ch = mkChar('fighter', 1);
  const st = newState([ch]);
  const r = WIZ.open(st, { characterId: ch.id, worldId: DMW });
  ok('DM 世界可開預覽', r.ok && r.readOnly === true, r);
  ok('canCommit=false', WIZ.canCommit(st) === false);
  WIZ.chooseClass(st, 'fighter');
  fillHp(st);
  const c = WIZ.commit(st);
  ok('DM 世界 commit 被拒（LOCAL_ONLY）', !c.ok && c.error === 'LOCAL_ONLY', c);
  ok('DM 世界未寫入角色', ch.classes[0].level === 1);
  ok('未產生離線待同步紀錄', st.offlineLog === undefined || (Array.isArray(st.offlineLog) && st.offlineLog.length === 0));
  // 切到本地世界後狀態需重開（不能以往返繞過）
  const st2 = newState([ch]);
  WIZ.open(st2, { characterId: ch.id, worldId: DMW });
  WIZ.chooseClass(st2, 'fighter');
  ok('DM 世界精靈無法被切世界改寫 commit', !WIZ.commit(st2).ok);
}

group('10. 提交前核對：角色／世界／等級不一致即拒且不寫入');
{
  // a) 角色 ID 不一致
  {
    const ch = mkChar('fighter', 1), other = mkChar('fighter', 1); other.id = 'c_other';
    const st = newState([ch, other]);
    open(st, ch.id); WIZ.chooseClass(st, 'fighter');
    st.draft.characterId = other.id; // 模擬中途被篡改（另一角色同職業同級）
    st.draft.baseClasses = [{ name_en: 'fighter', level: 2 }]; // 令凍結等級與任何角色都不符
    fillHp(st);
    const r = WIZ.commit(st);
    // 凍結的原職業等級與角色實際不符 → 必須拒絕且不寫入.
    ok('角色 ID 被篡改後被拒（MISMATCH／STALE）', !r.ok && (r.error === 'MISMATCH' || r.error === 'STALE'), r);
    ok('未寫入任何角色', ch.classes[0].level === 1 && other.classes[0].level === 1);
  }
  // b) 世界 ID 不一致（開啟後改到 DM 世界）
  {
    const ch = mkChar('fighter', 1);
    const st = newState([ch]);
    open(st, ch.id); WIZ.chooseClass(st, 'fighter');
    st.draft.worldId = DMW;
    fillHp(st);
    const r = WIZ.commit(st);
    // 草稿世界被改成 DM 世界 → 一律非本地，寫入必須被拒。
    ok('世界 ID 不符被拒（MISMATCH／LOCAL_ONLY）', !r.ok && (r.error === 'MISMATCH' || r.error === 'LOCAL_ONLY'), r);
  }
  // c) 原職業等級於草稿建立後改變
  {
    const ch = mkChar('fighter', 1);
    const st = newState([ch]);
    open(st, ch.id); WIZ.chooseClass(st, 'fighter');
    ch.classes[0].level = 2; // 另一來源把角色升級
    fillHp(st);
    const r = WIZ.commit(st);
    ok('等級不符被拒（STALE）', !r.ok && (r.error === 'STALE' || r.error === 'MISMATCH'), r);
  }
  // d) 計畫失效（選項不足）
  {
    const ch = mkChar('warlock', 1, 'The Fiend');
    const st = newState([ch]);
    open(st, ch.id); WIZ.chooseClass(st, 'warlock');
    WIZ.fillSpellsAuto(st);
    WIZ.next(st);
    WIZ.setChoices(st, 'eldritch_invocations', ['Armor of Shadows']); // 只選 1 個（需 2）
    ok('未完成不可提交', !WIZ.commit(st).ok);
  }
  // e) 多角色／多世界僅改目標
  {
    const a = mkChar('fighter', 1), b = mkChar('fighter', 1); b.id = 'c_b'; b.hp = { current: 5, max: 20, temp: 0 };
    const st = newState([a, b]);
    open(st, a.id); WIZ.chooseClass(st, 'fighter');
    fillHp(st);
    const r = WIZ.commit(st);
    ok('只升目標角色', r.ok && r.character.id === a.id);
    ok('其他角色完全不受影響（b）', b.classes[0].level === 1 && b.hp.max === 20);
    const upd = r.updateMap || {};
    ok('updateMap 只含目標角色 key', Object.keys(upd).length === 1 && upd[a.id], upd);
  }
}

group('11. 連按只升一級（同草稿提交兩次）');
{
  const ch = mkChar('fighter', 1);
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  fillHp(st);
  const r1 = WIZ.commit(st);
  const r2 = WIZ.commit(st);
  ok('第一次成功', r1.ok);
  ok('第二次被拒（ALREADY_COMMITTED）', !r2.ok && r2.error === 'ALREADY_COMMITTED', r2);
  ok('兩次只產生一筆升級結果', r1.character.classes[0].level === 2 && ch.classes[0].level === 1);
  // 用同一 "base" 角色再套用另一次提交也不行（因為 r1.character 已是 L2）
  const cl = WIZ.commitResult(st);
  ok('commitResult 與第一次一致', cl && cl.character.classes[0].level === 2);
}

group('12. 不可映射的選項：拒絕並說明原因');
{
  const ch = mkChar('artificer', 1);
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'artificer');
  // 灌注：先填法術步驟
  let step = WIZ.currentStep(st);
  ok('第一步法術', step.kind === 'spells', step.kind);
  WIZ.fillSpellsAuto(st);
  WIZ.next(st);
  step = WIZ.currentStep(st);
  ok('第二步灌注', step.kind === 'choice' && step.key === 'infusions', step.kind);
  WIZ.setChoices(st, 'infusions', step.options.slice(0, step.count));
  fillHp(st);
  const r = WIZ.commit(st);
  ok('灌注無法映射 → 整體拒絕（UNMAPPED_CHOICE）', !r.ok && r.error === 'UNMAPPED_CHOICE', r);
  ok('未半套寫入（角色未變）', ch.classes[0].level === 1 && ch.hp.max === 30);
  ok('拒絕訊息含不可映射選項識別', typeof r.reason === 'string' && r.reason.length > 0, r.reason);
}

group('13. 取消／換角色／換世界會丟棄草稿');
{
  const a = mkChar('fighter', 1), b = mkChar('fighter', 1); b.id = 'c_keep';
  const st = newState([a, b]);
  open(st, a.id); WIZ.chooseClass(st, 'fighter');
  WIZ.cancel(st);
  ok('取消後狀態 closed', st.status === 'closed');
  ok('取消後 commit 被拒', !WIZ.commit(st).ok);
  ok('取消不改原卡', a.classes[0].level === 1);
  // 換角色丟棄草稿
  open(st, a.id);
  const r = WIZ.open(st, { characterId: b.id });
  ok('換角色重開新草稿', r.ok && st.draft.characterId === b.id && !st.draft.plan);
  open(st, b.id); WIZ.chooseClass(st, 'fighter');
  const r2 = WIZ.open(st, { characterId: a.id });
  ok('再換角色丟棄先前草稿', r2.ok && !st.draft.plan);
  // 換世界丟棄草稿
  WIZ.chooseClass(st, 'fighter');
  const r3 = WIZ.open(st, { characterId: a.id, worldId: DMW });
  ok('換世界丟棄草稿（無 plan）', r3.ok && !st.draft.plan);
}

group('14. 上一步保留已選項');
{
  const ch = mkChar('paladin', 1);
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'paladin');
  let step = WIZ.currentStep(st);
  const pr = step.preparedOptions.slice(0, 2).map(s => s.name_en);
  WIZ.setSpells(st, { cantrips: [], prepared: pr });
  WIZ.next(st);
  step = WIZ.currentStep(st);
  ok('上一步保留法術選擇', WIZ.prev(st).ok);
  ok('prev 後回到法術', WIZ.currentStep(st).kind === 'spells');
  ok('法術選擇仍保留', String(st.draft.spells.prepared) === String(pr) || JSON.stringify(st.draft.spells.prepared) === JSON.stringify(pr), st.draft.spells);
}

group('15. ASI 只套用一次（單項 +2／兩項 +1／上限／feats 形狀）');
{
  // Fighter 3 -> 4 has an ASI step.
  const ch = mkChar('fighter', 3, 'Champion');
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  ok('戰士 3→4 第一步 ASI', WIZ.currentStep(st).kind === 'asi', WIZ.currentStep(st).kind);
  ok('單項 con 接受', WIZ.setAsi(st, { type: 'score', a: 'con' }).ok);
  fillHp(st);
  const r = WIZ.commit(st);
  ok('提交成功', r.ok, r);
  const a = r.character;
  ok('單項：abilityBonus.con +2', a.abilityBonus.con === 2, a.abilityBonus);
  ok('單項：abilities.con 不變（14）', a.abilities.con === 14, a.abilities.con);
  ok('單項：其他加值不變', a.abilityBonus.str === 0 && a.abilityBonus.dex === 0 && a.abilityBonus.int === 0, a.abilityBonus);
  const asi = (a.feats || []).filter(f => f && f.type === 'asi');
  ok('feats 多一筆 type:asi', (a.feats || []).length === 1 && asi.length === 1, a.feats);
  ok('asi 形狀同 applyASI（id/type/name/detail/applied）',
    asi[0] && asi[0].name === '屬性值提升' && asi[0].detail === '+2 體質' &&
    asi[0].applied && asi[0].applied.con === 2 && typeof asi[0].id === 'number', asi[0]);
}
{
  // Two different abilities: +1 each.
  const ch = mkChar('fighter', 3, 'Champion');
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  ok('兩項 con/dex 接受', WIZ.setAsi(st, { type: 'score', a: 'con', b: 'dex' }).ok);
  fillHp(st);
  const r = WIZ.commit(st);
  ok('提交成功', r.ok, r);
  const a = r.character;
  ok('兩項：各 +1', a.abilityBonus.con === 1 && a.abilityBonus.dex === 1, a.abilityBonus);
  ok('兩項：abilities 不變', a.abilities.con === 14 && a.abilities.dex === 12, { con: a.abilities.con, dex: a.abilities.dex });
  const asi = (a.feats || []).filter(f => f && f.type === 'asi');
  ok('兩項：applied 正確', asi[0] && asi[0].applied.con === 1 && asi[0].applied.dex === 1, asi[0]);
  ok('兩項：detail 為 +1/+1', asi[0] && asi[0].detail === '+1 體質 / +1 敏捷', asi[0] && asi[0].detail);
}
{
  // Cap: base 19 + bonus 1 = 20 → any further +2 must be refused at setAsi and commit.
  const ch = mkChar('fighter', 3, 'Champion');
  ch.abilities.con = 19;
  ch.abilityBonus.con = 1;
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  const bad = WIZ.setAsi(st, { type: 'score', a: 'con' });
  ok('含加值已達 20 → setAsi 被拒', !bad.ok && bad.error === 'ABILITY_CAPPED', bad);
  // Bypass setAsi to force the draft, then commit must also refuse.
  st.draft.asi = { type: 'score', a: 'con' };
  fillHp(st);
  const c = WIZ.commit(st);
  ok('含加值已達 20 → commit 亦被拒', !c.ok && c.error === 'ABILITY_CAPPED', c);
  ok('被拒後角色不變', ch.abilities.con === 19 && ch.abilityBonus.con === 1 && ch.classes[0].level === 3);
  // Base 18 + bonus 1 = 19, +2 > 20 → refused too.
  const ch2 = mkChar('fighter', 3, 'Champion');
  ch2.abilities.con = 18; ch2.abilityBonus.con = 1;
  const st2 = newState([ch2]);
  open(st2, ch2.id); WIZ.chooseClass(st2, 'fighter');
  ok('18+1+2>20 被拒', !WIZ.setAsi(st2, { type: 'score', a: 'con' }).ok);
  // Base 18 + bonus 1, +1 con / +1 dex is fine (19 <= 20).
  ok('18+1+1=20 允許（兩項）', WIZ.setAsi(st2, { type: 'score', a: 'con', b: 'dex' }).ok);
}
{
  // Feat path: push shaped like addFeat().
  const ch = mkChar('fighter', 3, 'Champion');
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  ok('選專長 Alert', WIZ.setAsi(st, { type: 'feat', feat: 'Alert' }).ok);
  fillHp(st);
  const r = WIZ.commit(st);
  ok('提交成功', r.ok, r);
  const a = r.character;
  const fe = (a.feats || [])[0];
  ok('專長為 type:feat', fe && fe.type === 'feat', fe);
  ok('專長形狀同 addFeat（name/name_en/source/prereq/half/desc/id）',
    fe && fe.name === '警戒' && fe.name_en === 'Alert' && fe.source === 'PHB' &&
    fe.prereq === '' && fe.half === false && fe.desc === '' && typeof fe.id === 'number', fe);
  ok('專長：abilityBonus 完全不變', Object.keys(a.abilityBonus).every(k => a.abilityBonus[k] === 0), a.abilityBonus);
  ok('專長：abilities 不變', a.abilities.con === 14 && a.abilities.str === 10, a.abilities);
}
{
  // Existing bonus before this level-up: delta only once.
  const ch = mkChar('fighter', 3, 'Champion');
  ch.abilityBonus.wis = 1;
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  WIZ.setAsi(st, { type: 'score', a: 'wis' });
  fillHp(st);
  const r = WIZ.commit(st);
  ok('既有加值保留且只加一次（1+2=3）', r.ok && r.character.abilityBonus.wis === 3, r.character && r.character.abilityBonus);
  ok('既有加值：abilities.wis 不變', r.character.abilities.wis === 10);
}
{
  // Other fields not applied twice (HP / choices / spells on fighter 3->4).
  const ch = mkChar('fighter', 3, 'Champion');
  ch.hp = { current: 20, max: 52, temp: 0 };
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  WIZ.setAsi(st, { type: 'score', a: 'con' });
  fillHp(st);
  const r = WIZ.commit(st);
  ok('HP max 只加一次（52+8=60）', r.ok && r.character.hp.max === 60, r.character && r.character.hp.max);
  ok('feats 只一筆', r.character.feats.length === 1, r.character.feats.length);
  ok('總等級只加一', WIZ.totalLevel(r.character) === 4, WIZ.totalLevel(r.character));
}

group('16. HP 體質加值（有效屬性 = abilities + abilityBonus）');
{
  // con 14 (+2) plus abilityBonus.con +2 => effective 16 (+3): 1->2 must add 6+3=9.
  const ch = mkChar('fighter', 1);
  ch.abilities.con = 14; ch.abilityBonus.con = 2;
  ch.hp = { current: 11, max: 11, temp: 0 };
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  ok('HP 增量 = 6 + 有效體質(+3) = 9', st.plan && st.plan.hpGain === 9, st.plan && st.plan.hpGain);
  fillHp(st);
  const r = WIZ.commit(st);
  ok('提交後 HP max 11+9=20', r.ok && r.character.hp.max === 20, r.character && r.character.hp.max);
  ok('abilityBonus.con 未變', r.character.abilityBonus.con === 2);
}
{
  // Same-level ASI to con must NOT raise this level's HP (5e: no retroactive HP).
  const ch = mkChar('fighter', 3, 'Champion');
  ch.abilities.con = 14; ch.abilityBonus.con = 0;
  ch.hp = { current: 20, max: 40, temp: 0 };
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'fighter');
  WIZ.setAsi(st, { type: 'score', a: 'con' });
  fillHp(st);
  const r = WIZ.commit(st);
  ok('ASI 提高體質：本級 HP 仍用舊值 (+2 → 8)', r.ok && r.character.hp.max === 48, r.character && r.character.hp.max);
  ok('abilityBonus.con 已 +2（下級起生效）', r.character.abilityBonus.con === 2);
}

group('17. 專精 expertise 無 options 時不卡住');
{
  // Rogue L5 -> L6: expertise step carries no option list (A-phase data).
  const ch = mkChar('rogue', 5, 'Thief');
  ch.skills = { '隱匿': { proficient: true, expertise: false }, '巧手': { proficient: true, expertise: false },
    '運動': { proficient: false, expertise: false } };
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'rogue');
  let step = WIZ.currentStep(st);
  if (step && step.kind === 'choice' && step.key !== 'expertise') {
    WIZ.setChoices(st, step.key, (step.options || []).slice(0, step.count)); WIZ.next(st);
    step = WIZ.currentStep(st);
  }
  ok('盜賊 L5→6 專精步驟', step.kind === 'choice' && step.key === 'expertise', step && step.key);
  ok('候選 = 已熟練未專精技能', step.options.length === 2 && step.options.indexOf('隱匿') !== -1, step.options);
  const r = WIZ.setChoices(st, 'expertise', ['隱匿', '巧手']);
  ok('可完成專精選擇', r.ok, r);
  ok('未熟練技能被拒', !WIZ.setChoices(st, 'expertise', ['隱匿', '運動']).ok);
  fillHp(st);
  const rr = WIZ.commit(st);
  ok('提交成功並記錄', rr.ok && rr.character.classes[0].choices.expertise.length === 2, rr.error);
}
{
  // Bard L2 -> L3 has subclass + spells + expertise; walk to the expertise step.
  const ch = mkChar('bard', 2);
  const st = newState([ch]);
  open(st, ch.id); WIZ.chooseClass(st, 'bard');
  let step = WIZ.currentStep(st);
  for (let g = 0; g < 8 && step && step.key !== 'expertise'; g++) {
    if (step.kind === 'subclass') WIZ.chooseSubclass(st, 'College of Lore');
    else if (step.kind === 'spells') WIZ.fillSpellsAuto(st);
    else if (step.kind === 'choice') WIZ.setChoices(st, step.key, (step.options || []).slice(0, step.count));
    WIZ.next(st);
    step = WIZ.currentStep(st);
  }
  ok('吟遊詩人 L2→3 專精有 18 項候選（角色無技能資料）', step.kind === 'choice' && step.key === 'expertise' && step.options.length === 18, step && step.options && step.options.length);
  ok('吟遊詩人專精可提交', WIZ.setChoices(st, 'expertise', ['雜技', '運動']).ok);
}

console.log('\n========================================');
console.log('結果：' + pass + ' 通過, ' + fail + ' 失敗');
if (fail) { console.log('失敗:\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('✅ 全部通過');
