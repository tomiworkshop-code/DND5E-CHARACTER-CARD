/* C 期：等級紀錄與逐級修改（純邏輯）Node 測試。
 * 執行（cwd = repo 根）：node archive/dev-scratch/test_level_history.js
 * 依賴：shared/level-history.js、shared/levelup-wizard.js、shared/level-rules.js、
 *       data/class-choices.json、data/spells.json、data/feats.json。
 * 驗證：舊角色 13 職業推定、精靈寫 levelLog、嚴格模式 ASI/專長/選項/法術/子職修改、
 *       拒絕規則、自由模式 manual 標記、DM 世界拒絕、衍生欄位重建、改後再升級、輸入不被修改。
 */
'use strict';
const path = require('path');
const fs = require('fs');

const REPO = path.join(__dirname, '../..');
function P(f) { return JSON.parse(fs.readFileSync(path.join(REPO, 'data', f), 'utf8')); }
const CHOICES = P('class-choices.json');
const SPELLS = P('spells.json').spells;
const FEATS = P('feats.json').feats;

let LH = null, WIZ = null;
try { LH = require('../../shared/level-history.js'); } catch (e) { LH = null; }
try { WIZ = require('../../shared/levelup-wizard.js'); } catch (e) { WIZ = null; }

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) {
  if (cond) pass++;
  else { fail++; fails.push(name); console.log('  ❌ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra).slice(0, 300) : '')); }
  return !!cond;
}
function group(n) { console.log('— ' + n); }

if (!LH || !WIZ) {
  console.log('❌ 缺少 shared/level-history.js 或 shared/levelup-wizard.js');
  console.log('結果：' + pass + ' 通過, ' + (fail + 1) + ' 失敗');
  process.exit(1);
}

const LOCAL = 'w_local_default';
const DMW = 'w_dm_demo';
const WORLDS = [{ id: LOCAL, type: 'local', name: '單人漫遊' }, { id: DMW, type: 'dm', name: 'DM 世界' }];
const CTX = { classChoices: CHOICES, spells: SPELLS, feats: FEATS, worlds: WORLDS, localWorldId: LOCAL,
  abilityDefs: ['str', 'dex', 'con', 'int', 'wis', 'cha'].map(k => ({ key: k, zh: k })) };
const CLASS_KEYS = ['artificer', 'barbarian', 'bard', 'cleric', 'druid', 'fighter',
  'monk', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'];

function snap(o) { return JSON.stringify(o); }
function mkChar(cls, lv, sub, extra) {
  const c = {
    id: 'c_' + cls + '_' + lv, name: '測試角色', level: lv,
    hp: { current: 10, max: 30, temp: 0 },
    abilities: { str: 10, dex: 16, con: 14, int: 16, wis: 10, cha: 13 },
    abilityBonus: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    classes: [{ name_en: cls, name: cls, level: lv, choices: {} }],
    spellbook: [], spellsText: '', spellSlots: [], resources: [],
    feats: [], skills: {}, profSaves: {}, worldProgress: {}, inventory: []
  };
  if (sub) c.classes[0].subclass_en = sub;
  if (extra) Object.keys(extra).forEach(k => { c[k] = extra[k]; });
  return c;
}
function rows(h) { return (h && h.classes && h.classes[0] && h.classes[0].rows) || []; }

console.log('======== C 期：等級紀錄與逐級修改（純邏輯）========');

group('1. 舊角色 13 職業推定（不寫檔、標推定）');
{
  for (const k of CLASS_KEYS) {
    const ch = mkChar(k, 1);
    const before = snap(ch);
    const h = LH.buildHistory(CTX, ch);
    const r = rows(h);
    ok(k + ' 建出 1 級紀錄', r.length === 1 && r[0].level === 1, r.map(x => x.level));
    ok(k + ' 標「推定」', r[0].badges.indexOf('推定') !== -1, r[0].badges);
    ok(k + ' levelLog 未寫入', !ch.classes[0].levelLog);
    ok(k + ' 輸入角色不變', snap(ch) === before);
    const h3 = LH.buildHistory(CTX, mkChar(k, 3));
    ok(k + ' L3 有 3 列', rows(h3).length === 3, rows(h3).length);
  }
}

group('2. 升級精靈寫入 classes[i].levelLog[新等級]');
{
  const ch = mkChar('fighter', 1);
  const st = WIZ.createWizardState({ characters: [ch], worlds: WORLDS, localWorldId: LOCAL,
    classChoices: CHOICES, spells: SPELLS, feats: FEATS, abilityDefs: CTX.abilityDefs });
  WIZ.open(st, { characterId: ch.id });
  WIZ.chooseClass(st, 'fighter');
  // U2：HP 由玩家輸入（測試以規則平均值代入，維持 hpGain=8 斷言）。
  WIZ.setHp(st, st.plan.hpGain);
  const res = WIZ.commit(st);
  ok('戰士 L1→2 提交成功', res.ok, res.error);
  const log = res.character.classes[0].levelLog;
  ok('有 levelLog.2', !!(log && log['2']), log && Object.keys(log));
  ok('source=wizard', log && log['2'].source === 'wizard', log && log['2'].source);
  ok('hpGain 記錄', log && log['2'].hpGain === 8, log && log['2'].hpGain);
  ok('原角色未改', ch.classes[0].level === 1 && !ch.classes[0].levelLog);
  const h = LH.buildHistory(CTX, res.character);
  ok('紀錄畫面 2 級不再全推定', rows(h).length === 2, rows(h).length);
}

group('3. 嚴格模式：改 ASI 為專長（盜賊 L4 → Lucky）');
{
  const ch = mkChar('rogue', 4, 'Thief');
  const pre = LH.previewEdit(CTX, ch, 'rogue', 4, { asi: { type: 'score', a: 'dex' } }, { worldId: LOCAL });
  ok('L4 先記錄 +2 敏捷', pre.ok, pre.error);
  const withAsi = pre.character;
  const before = snap(withAsi);
  const r = LH.applyEdit(CTX, withAsi, 'rogue', 4, { asi: { type: 'feat', feat: 'Lucky' } }, { worldId: LOCAL, confirmAffected: true });
  ok('改為 Lucky 成功', r.ok, r.error);
  const c = r.character;
  ok('abilityBonus.dex 歸零', (c.abilityBonus.dex || 0) === 0, c.abilityBonus);
  ok('abilities 不被改', c.abilities.dex === 16, c.abilities.dex);
  ok('feats 有 Lucky', c.feats.some(f => f.type === 'feat' && f.name_en === 'Lucky'), c.feats.map(f => f.name_en || f.name));
  ok('無殘留此級 ASI 條目', !c.feats.some(f => f.type === 'asi' && f.level === 4), c.feats);
  ok('levelLog.4.asi 為 feat', c.classes[0].levelLog['4'].asi.type === 'feat');
  ok('輸入不被修改', snap(withAsi) === before);
  const h = LH.buildHistory(CTX, c);
  ok('4 級顯示 Lucky', rows(h)[3] && /幸運|Lucky/.test(rows(h)[3].summary), rows(h)[3] && rows(h)[3].summary);
}

group('4. 嚴格模式：改專長為 ASI（戰士 L4）');
{
  const ch = mkChar('fighter', 4, 'Champion');
  const r0 = LH.applyEdit(CTX, ch, 'fighter', 4, { asi: { type: 'feat', feat: 'Alert' } }, { worldId: LOCAL });
  ok('先設 L4 專長 Alert', r0.ok, r0.error);
  const r = LH.applyEdit(CTX, r0.character, 'fighter', 4, { asi: { type: 'score', a: 'str', b: 'con' } }, { worldId: LOCAL, confirmAffected: true });
  ok('改為 +1 力 / +1 體 成功', r.ok, r.error);
  const c = r.character;
  ok('abilityBonus.str=1、con=1', c.abilityBonus.str === 1 && c.abilityBonus.con === 1, c.abilityBonus);
  ok('feats 有 ASI 條目', c.feats.some(f => f.type === 'asi' && f.applied && f.applied.str === 1), c.feats);
  ok('Alert 已移除', !c.feats.some(f => f.name_en === 'Alert'), c.feats.map(f => f.name_en));
}

group('5. 嚴格模式：職業選項換選（戰士 L3 戰技）');
{
  const ch = mkChar('fighter', 3);
  const r0 = LH.applyEdit(CTX, ch, 'fighter', 3, { subclass: 'Battle Master',
    choices: { battle_master_maneuvers: ['Ambush', 'Brace', 'Bait and Switch'] } }, { worldId: LOCAL });
  ok('L3 子職 + 3 戰技', r0.ok, r0.error);
  ok('choices 記 3 項', r0.ok && r0.character.classes[0].choices.battle_master_maneuvers.length === 3);
  const r = LH.applyEdit(CTX, r0.character, 'fighter', 3, { choices: { battle_master_maneuvers: ['Commander\'s Strike', 'Brace', 'Riposte'] } }, { worldId: LOCAL, confirmAffected: true });
  ok('換選戰技成功', r.ok, r.error);
  ok('choices 已換', r.ok && r.character.classes[0].choices.battle_master_maneuvers.indexOf('Riposte') !== -1);
}

group('6. 嚴格模式：戲法／法術換選（法師 L5）');
{
  const ch = mkChar('wizard', 5, 'School of Evocation');
  ch.abilityBonus.int = 2;
  ch.feats.push({ type: 'asi', applied: { int: 2 } });
  ch.spellbook = [{ id: 1, name: 'Magic Missile', level: 1 }, { id: 2, name: 'Shield', level: 1 }];
  const r = LH.applyEdit(CTX, ch, 'wizard', 5, { spells: { prepared: ['Magic Missile'], spellbook: ['Shield', 'Fireball'] } }, { worldId: LOCAL, confirmAffected: true });
  ok('換入 Fireball 成功', r.ok, r.error);
  ok('spellbook 含 Fireball', r.ok && r.character.spellbook.some(s => s.name === 'Fireball'), r.ok && r.character.spellbook.map(s => s.name));
  const bad = LH.applyEdit(CTX, ch, 'wizard', 5, { spells: { prepared: ['Cure Wounds'], spellbook: ['Shield', 'Fireball'] } }, { worldId: LOCAL });
  ok('法師不可選 Cure Wounds 被拒', !bad.ok && bad.error === 'SPELL_NOT_AVAILABLE', bad);
}

group('7. 子職業改動 → affected + 後續等級 needsReview');
{
  const ch = mkChar('fighter', 4);
  const r0 = LH.applyEdit(CTX, ch, 'fighter', 3, { subclass: 'Battle Master',
    choices: { battle_master_maneuvers: ['Ambush', 'Brace', 'Bait and Switch'] } }, { worldId: LOCAL, confirmAffected: true });
  const r1 = LH.applyEdit(CTX, r0.character, 'fighter', 4, { asi: { type: 'score', a: 'str' } }, { worldId: LOCAL });
  ok('L3 子職 + L4 ASI 準備完成', r1.ok, r1.error);
  const before = snap(r1.character);
  const noConfirm = LH.applyEdit(CTX, r1.character, 'fighter', 3, { subclass: 'Champion', choices: { battle_master_maneuvers: [] } }, { worldId: LOCAL });
  ok('改子職未確認 → AFFECTED', !noConfirm.ok && noConfirm.error === 'AFFECTED', noConfirm.error);
  ok('未確認時回傳 affected', Array.isArray(noConfirm.affected), noConfirm.affected);
  ok('未確認輸入不變', snap(r1.character) === before);
  // R1: L4 holds a plain ASI (no subclass-dependent pick), so only L3 itself is flagged.
  ok('只有 L3 受影響、L4 不標', (noConfirm.affected || []).length === 1 && (noConfirm.affected || []).every(a => a.level === 3), noConfirm.affected);
  const r = LH.applyEdit(CTX, r1.character, 'fighter', 3, { subclass: 'Champion', choices: { battle_master_maneuvers: [] } }, { worldId: LOCAL, confirmAffected: true });
  ok('確認後成功', r.ok, r.error);
  const c = r.character;
  ok('子職已改為 Champion', c.classes[0].subclass_en === 'Champion', c.classes[0].subclass_en);
  ok('戰技選項已移除', !c.classes[0].choices.battle_master_maneuvers, c.classes[0].choices);
  // R1 (#3): plain ASI level must neither be flagged nor lose its ASI.
  ok('L4 不標 needsReview', !c.classes[0].levelLog['4'].needsReview, c.classes[0].levelLog['4']);
  ok('L4 ASI 未被丟棄', !!(c.classes[0].levelLog['4'].asi && c.classes[0].levelLog['4'].asi.a === 'str'), c.classes[0].levelLog['4']);
  ok('abilityBonus.str 仍為 2', c.abilityBonus.str === 2, c.abilityBonus);
  const h = LH.buildHistory(CTX, c);
  ok('UI L4 不顯示「待補」', rows(h)[3] && rows(h)[3].badges.indexOf('待補') === -1, rows(h)[3] && rows(h)[3].badges);
  // R2: L4 shows the inherited subclass in force for display, but must not gain its own subclass
  ok('L4 不新增子職（子職只在取得級記錄）', !c.classes[0].levelLog['4'].subclass, c.classes[0].levelLog['4'].subclass);
}

group('7b. R1 #3：後續級別真正持有子職專屬選項才標待補（戰鬥大師 L7 戰技）');
{
  const ch = mkChar('fighter', 7);
  const r0 = LH.applyEdit(CTX, ch, 'fighter', 3, { subclass: 'Battle Master',
    choices: { battle_master_maneuvers: ['Ambush', 'Brace', 'Bait and Switch'] } }, { worldId: LOCAL });
  const r1 = LH.applyEdit(CTX, r0.character, 'fighter', 4, { asi: { type: 'score', a: 'str' } }, { worldId: LOCAL });
  const r2 = LH.applyEdit(CTX, r1.character, 'fighter', 7, { choices: { battle_master_maneuvers: ['Riposte', 'Parry'] } },
    { worldId: LOCAL, confirmAffected: true });
  ok('L7 戰技記錄完成', r2.ok, r2.error);
  const pre = LH.previewEdit(CTX, r2.character, 'fighter', 3, { subclass: 'Champion', choices: { battle_master_maneuvers: [] } }, { worldId: LOCAL });
  ok('L7 受影響、L4 不受影響', (pre.affected || []).some(a => a.level === 7) && !(pre.affected || []).some(a => a.level === 4), pre.affected);
  const r3 = LH.applyEdit(CTX, r2.character, 'fighter', 3, { subclass: 'Champion', choices: { battle_master_maneuvers: [] } },
    { worldId: LOCAL, confirmAffected: true });
  ok('確認後成功', r3.ok, r3.error);
  const log = r3.character.classes[0].levelLog;
  ok('L7 標 needsReview', log['7'].needsReview === true, log['7']);
  ok('L7 專屬選項已移除', !(log['7'].choices && log['7'].choices.battle_master_maneuvers), log['7'].choices);
  ok('L4 未標、ASI 仍在', !log['4'].needsReview && !!(log['4'].asi && log['4'].asi.a === 'str'), log['4']);
  ok('持有專屬選項的 L7 帶新子職', log['7'].subclass === 'Champion', log['7'].subclass);
  ok('無選項的 L5 不被加註（保持未記錄）', log['5'].subclass === undefined, log['5']);
}

group('7c. R1 #1/#2/#4：精靈紀錄不被改寫、專長與 ASI 一對一、舊角色選項分佈');
{
  // #1：精靈升級盜賊 1→5（L4 ASI +2 敏捷），改 L4 為 Lucky
  let ch = mkChar('rogue', 1);
  for (let i = 0; i < 4; i++) {
    const st = WIZ.createWizardState({ characters: [ch], worlds: WORLDS, localWorldId: LOCAL,
      classChoices: CHOICES, spells: SPELLS, feats: FEATS, abilityDefs: CTX.abilityDefs });
    WIZ.open(st, { characterId: ch.id, worldId: LOCAL });
    WIZ.chooseClass(st, 'rogue');
    let step = WIZ.currentStep(st), g = 0;
    while (step && g++ < 12) {
      if (step.kind === 'subclass') WIZ.chooseSubclass(st, 'Thief');
      else if (step.kind === 'asi') WIZ.setAsi(st, { type: 'score', a: 'dex' });
      else if (step.kind === 'choice') WIZ.setChoices(st, step.key, step.options.slice(0, step.count));
      else if (step.kind === 'spells') WIZ.fillSpellsAuto(st);
      const nx = WIZ.next(st); if (nx.done) break; step = WIZ.currentStep(st);
    }
    WIZ.setHp(st, st.plan.hpGain); // U2：玩家輸入本級 HP 增加值
    const res = WIZ.commit(st); ok('精靈升第 ' + (i + 2) + ' 級', res.ok, res.error);
    if (res.ok) ch = res.character;
  }
  const logBefore = JSON.parse(JSON.stringify(ch.classes[0].levelLog));
  ok('#1 精靈寫入 2–5 級', ['2', '3', '4', '5'].every(k => logBefore[k] && logBefore[k].source === 'wizard'), Object.keys(logBefore));
  const r = LH.applyEdit(CTX, ch, 'rogue', 4, { asi: { type: 'feat', feat: 'Lucky' } }, { worldId: LOCAL, confirmAffected: true });
  ok('#1 改 L4 成功', r.ok, r.error);
  const logAfter = r.character.classes[0].levelLog;
  ok('#1 其他級別原樣保留', ['2', '3', '5'].every(k => JSON.stringify(logAfter[k]) === JSON.stringify(logBefore[k])), Object.keys(logAfter));
  ok('#1 只有 L4 變 edit、L1 為推定', logAfter['4'].source === 'edit' && logAfter['1'].inferred === true, Object.keys(logAfter).map(k => k + ':' + logAfter[k].source));
  ok('#1 沒有精靈紀錄被降成 inferred', !['2', '3', '5'].some(k => logAfter[k].source === 'inferred'));

  // #2：改為 Lucky 後 feats 只有一筆 feat、沒有殘留 ASI；dex 加值歸零
  const featsNow = r.character.feats;
  ok('#2 feats 只有 Lucky 一筆', featsNow.filter(f => f.type === 'feat').length === 1 && featsNow.filter(f => f.type === 'asi').length === 0, featsNow.map(f => f.type + ':' + (f.name_en || f.name)));
  ok('#2 dex 加值歸零', (r.character.abilityBonus.dex || 0) === 0, r.character.abilityBonus);
  // 不相關的專長不動
  const keep = JSON.parse(JSON.stringify(r.character));
  keep.feats.push({ id: 'manual-1', type: 'feat', name_en: 'Alert', name: '警覺', desc: 'x', source: 'ASI' });
  const r2 = LH.applyEdit(CTX, keep, 'rogue', 1, { choices: { expertise: ['Stealth', 'Perception'] } }, { worldId: LOCAL, confirmAffected: true });
  ok('#2 非 ASI 級別的專長保留（Allowed）', r2.ok && r2.character.feats.some(f => f.name_en === 'Alert'), r2.ok && r2.character.feats.map(f => f.name_en));

  // #4：舊角色戰士 8 戰鬥大師，choices 依各級數量分佈
  const leg = mkChar('fighter', 8, 'Battle Master');
  leg.classes[0].choices = { fighting_style: ['Defense'],
    maneuvers: ['Riposte', 'Parry', 'Trip Attack', 'Menacing Attack', 'Precision Attack', 'Ambush'] };
  leg.feats = [{ type: 'asi', applied: { str: 2 } }, { type: 'feat', name: '幸運兒', name_en: 'Lucky' }, { type: 'asi', applied: { con: 2 } }];
  leg.abilityBonus = { str: 2, dex: 0, con: 2, int: 0, wis: 0, cha: 0 };
  const beforeLeg = snap(leg);
  const h = LH.buildHistory(CTX, leg);
  const lg = rows(h);
  ok('#4 舊角色不被寫檔', snap(leg) === beforeLeg && !leg.classes[0].levelLog);
  ok('#4 L1 有戰鬥風格', !!(lg[0].entry.choices && lg[0].entry.choices.fighting_style), lg[0].entry.choices);
  ok('#4 L3 戰技 3 項', lg[2].entry.choices && lg[2].entry.choices.battle_master_maneuvers && lg[2].entry.choices.battle_master_maneuvers.length === 3, lg[2].entry.choices);
  ok('#4 L7 戰技 2 項', lg[6].entry.choices && lg[6].entry.choices.battle_master_maneuvers && lg[6].entry.choices.battle_master_maneuvers.length === 2, lg[6].entry.choices);
  ok('#4 多出的第 6 個戰技在 unplaced', !!(lg[7].entry.unplaced && lg[7].entry.unplaced.battle_master_maneuvers && lg[7].entry.unplaced.battle_master_maneuvers.length === 1), lg[7].entry.unplaced);
}

group('8. 拒絕規則');
{
  const rogue = mkChar('rogue', 20, 'Thief');
  const before = snap(rogue);
  const over = LH.applyEdit(CTX, rogue, 'rogue', 20, { asi: { type: 'feat', feat: 'Alert' } }, { worldId: LOCAL });
  ok('超過上限 20 被拒（LEVEL_OVER_MAX）', !over.ok && /LEVEL_OVER_MAX|NOT_ASI_LEVEL/.test(over.error), over.error);
  const above = LH.applyEdit(CTX, rogue, 'rogue', 6, { asi: { type: 'feat', feat: 'Alert' } }, { worldId: LOCAL });
  ok('超過目前等級被拒', !above.ok && /ABOVE_CURRENT_LEVEL|NOT_ASI_LEVEL/.test(above.error), above.error);
  const r0 = LH.applyEdit(CTX, rogue, 'rogue', 4, { asi: { type: 'feat', feat: 'Lucky' } }, { worldId: LOCAL });
  ok('L4 Lucky 已記錄', r0.ok, r0.error);
  const dup = LH.applyEdit(CTX, r0.character, 'rogue', 8, { asi: { type: 'feat', feat: 'Lucky' } }, { worldId: LOCAL, confirmAffected: true });
  ok('重複專長被拒（FEAT_DUPLICATE）', !dup.ok && dup.error === 'FEAT_DUPLICATE', dup.error);
  const notFeat = LH.applyEdit(CTX, rogue, 'rogue', 8, { asi: { type: 'feat', feat: 'No Such Feat' } }, { worldId: LOCAL });
  ok('不存在的專長被拒', !notFeat.ok && notFeat.error === 'FEAT_NOT_FOUND', notFeat.error);
  const capped = mkChar('fighter', 4, 'Champion');
  capped.abilities.str = 19;
  const cap = LH.applyEdit(CTX, capped, 'fighter', 4, { asi: { type: 'score', a: 'str' } }, { worldId: LOCAL });
  ok('屬性上限 20 被拒（ABILITY_CAPPED）', !cap.ok && cap.error === 'ABILITY_CAPPED', cap.error);
  const nonAsi = LH.applyEdit(CTX, rogue, 'rogue', 5, { asi: { type: 'feat', feat: 'Alert' } }, { worldId: LOCAL, confirmAffected: true });
  ok('非 ASI 等級改 ASI 被拒（NOT_ASI_LEVEL）', !nonAsi.ok && nonAsi.error === 'NOT_ASI_LEVEL', nonAsi.error);
  const wrongSub = LH.applyEdit(CTX, mkChar('fighter', 5, 'Champion'), 'fighter', 5, { subclass: 'Battle Master' }, { worldId: LOCAL });
  ok('非子職等級改子職被拒（SUBCLASS_WRONG_LEVEL）', !wrongSub.ok && wrongSub.error === 'SUBCLASS_WRONG_LEVEL', wrongSub.error);
  const badSub = LH.applyEdit(CTX, mkChar('fighter', 3), 'fighter', 3, { subclass: 'Not A Subclass' }, { worldId: LOCAL });
  ok('不合法子職被拒', !badSub.ok && badSub.error === 'SUBCLASS_INVALID', badSub.error);
  const w2 = mkChar('fighter', 3);
  w2.classes[0].subclass_en = 'Battle Master';
  w2.classes[0].subclass_en = 'Battle Master';
  const under = LH.applyEdit(CTX, w2, 'fighter', 3, { subclass: 'Battle Master', choices: { battle_master_maneuvers: ['Ambush'] } }, { worldId: LOCAL });
  ok('戰技數量不足被拒（CHOICE_UNDER）', !under.ok && under.error === 'CHOICE_UNDER', under.error);
  const overC = LH.applyEdit(CTX, w2, 'fighter', 3, { subclass: 'Battle Master', choices: { battle_master_maneuvers: ['Ambush', 'Brace', 'Riposte', 'Parry'] } }, { worldId: LOCAL });
  ok('戰技數量超出被拒（CHOICE_OVER）', !overC.ok && overC.error === 'CHOICE_OVER', overC.error);
  const notOpt = LH.applyEdit(CTX, w2, 'fighter', 3, { subclass: 'Battle Master', choices: { battle_master_maneuvers: ['Ambush', 'Brace', 'NotAManeuver'] } }, { worldId: LOCAL });
  ok('不在清單的戰技被拒', !notOpt.ok && notOpt.error === 'CHOICE_NOT_AVAILABLE', notOpt.error);
  ok('拒絕後角色完全不變', snap(rogue) === before);
}

group('9. 自由模式：manual:true 並顯示已手動修改');
{
  const ch = mkChar('fighter', 3, 'Champion');
  const r = LH.applyEdit(CTX, ch, 'fighter', 3, { choices: { fighting_style: ['Archery', 'Defense'] } }, { free: true, worldId: LOCAL, confirmAffected: true });
  ok('自由模式容許超額（2 項風格）', r.ok, r.error);
  const c = r.character;
  ok('條目 manual:true', c.classes[0].levelLog['3'].manual === true, c.classes[0].levelLog['3']);
  ok('來源標記 manual', c.classes[0].levelLog['3'].source === 'manual');
  const h = LH.buildHistory(CTX, c);
  ok('UI 顯示「已手動修改」', rows(h)[2] && rows(h)[2].badges.indexOf('已手動修改') !== -1, rows(h)[2] && rows(h)[2].badges);
  const r2 = LH.applyEdit(CTX, ch, 'fighter', 1, { asi: { type: 'feat', feat: 'Lucky' } }, { free: true, worldId: LOCAL });
  ok('自由模式容許非 ASI 等級放專長', r2.ok, r2.error);
}

group('10. DM 世界唯讀（UI 與邏輯都拒絕，角色不變）');
{
  const ch = mkChar('fighter', 3, 'Champion');
  const before = snap(ch);
  const r = LH.applyEdit(CTX, ch, 'fighter', 4, { asi: { type: 'score', a: 'str' } }, { worldId: DMW, confirmAffected: true });
  ok('DM 世界拒絕（DM_WORLD_READONLY）', !r.ok && r.error === 'DM_WORLD_READONLY', r.error);
  ok('DM 世界角色不變（無 levelLog）', snap(ch) === before && !ch.classes[0].levelLog);
  ok('isLocalWorld(DM)=false', LH.isLocalWorld(CTX, DMW) === false);
  ok('isDmWorld(DM)=true', LH.isDmWorld(CTX, DMW) === true);
  const v = LH.buildHistory(CTX, ch);
  ok('DM 世界仍可看紀錄', rows(v).length === 3);
}

group('11. 衍生欄位重建（abilityBonus / feats / choices）');
{
  const ch = mkChar('fighter', 6, 'Champion');
  ch.feats = [{ type: 'asi', applied: { dex: 2 } }, { type: 'asi', applied: { str: 2 } }];
  ch.abilityBonus.dex = 2;
  const r1 = LH.applyEdit(CTX, ch, 'fighter', 4, { asi: { type: 'score', a: 'str' } }, { worldId: LOCAL, confirmAffected: true });
  ok('L4 +2 力量', r1.ok, r1.error);
  const r2 = LH.applyEdit(CTX, r1.character, 'fighter', 6, { asi: { type: 'score', a: 'str' } }, { worldId: LOCAL, confirmAffected: true });
  ok('L6 +2 力量', r2.ok, r2.error);
  const c = r2.character;
  ok('abilityBonus.str=4（兩級合計）', c.abilityBonus.str === 4, c.abilityBonus);
  ok('能力總值不超過紀錄總和', c.abilityBonus.str === 4 && c.abilityBonus.dex <= 2, c.abilityBonus);
  ok('feats 的 L4/L6 ASI 紀錄齊全', c.feats.filter(f => f.type === 'asi' && f.level).length === 2, c.feats.map(f => [f.type, f.level]));
  ok('被覆寫的舊 ASI 已由新紀錄取代（不再計入）', c.abilityBonus.dex === 0 && c.abilityBonus.str === 4, c.abilityBonus);
  ok('舊 feats 已被逐級紀錄取代（不重複）', !c.feats.some(f => f.applied && f.applied.dex === 2), c.feats);
  ok('兩級 ASI 各一筆（無重複）', c.feats.filter(f => f.type === 'asi' && f.applied && f.applied.str === 2).length === 2, c.feats.length);
  const r3 = LH.applyEdit(CTX, c, 'fighter', 4, { asi: { type: 'score', a: 'con' } }, { worldId: LOCAL, confirmAffected: true });
  ok('重寫 L4 為體質成功', r3.ok, r3.error);
  ok('abilityBonus.str=2、con=2', r3.character.abilityBonus.str === 2 && r3.character.abilityBonus.con === 2, r3.character.abilityBonus);
}

group('12. 修改後再升級仍正確');
{
  const ch = mkChar('fighter', 4, 'Champion');
  const r1 = LH.applyEdit(CTX, ch, 'fighter', 4, { asi: { type: 'score', a: 'str' } }, { worldId: LOCAL });
  ok('L4 +2 力量', r1.ok, r1.error);
  const ch2 = r1.character;
  const st = WIZ.createWizardState({ characters: [ch2], worlds: WORLDS, localWorldId: LOCAL,
    classChoices: CHOICES, spells: SPELLS, feats: FEATS, abilityDefs: CTX.abilityDefs });
  WIZ.open(st, { characterId: ch2.id });
  WIZ.chooseClass(st, 'fighter');
  let step = WIZ.currentStep(st), g = 0;
  while (step && step.kind !== 'preview' && g++ < 20) {
    if (step.kind === 'choice') WIZ.setChoices(st, step.key, (step.options || []).slice(0, step.count));
    else if (step.kind === 'asi') WIZ.setAsi(st, { type: 'score', a: 'con' });
    else if (step.kind === 'spells') WIZ.fillSpellsAuto(st);
    else break;
    if (WIZ.next(st).done) break;
    step = WIZ.currentStep(st);
  }
  WIZ.setHp(st, st.plan.hpGain); // U2：玩家輸入本級 HP 增加值
  const res = WIZ.commit(st);
  ok('改後升 L5 成功', res.ok, res.error);
  if (res.ok) {
    const c = res.character;
    ok('L5 levelLog 存在', !!c.classes[0].levelLog['5']);
    ok('abilityBonus.str 保留 2', c.abilityBonus.str === 2, c.abilityBonus);
    ok('L4 levelLog 保留', c.classes[0].levelLog['4'].asi.a === 'str');
    const h = LH.buildHistory(CTX, c);
    ok('5 級紀錄齊全', rows(h).length === 5, rows(h).length);
  }
}

group('13. 輸入物件不被修改／回傳新物件');
{
  const ch = mkChar('fighter', 4, 'Champion');
  ch.feats = [{ type: 'asi', applied: { con: 2 } }];
  ch.abilityBonus.con = 2;
  const before = snap(ch);
  const pv = LH.previewEdit(CTX, ch, 'fighter', 4, { asi: { type: 'feat', feat: 'Tough' } }, { worldId: LOCAL });
  ok('previewEdit 成功', pv.ok, pv.error);
  ok('preview 不修改輸入', snap(ch) === before);
  ok('preview 回傳新物件', pv.character !== ch && pv.character.classes[0] !== ch.classes[0]);
  const ap = LH.applyEdit(CTX, ch, 'fighter', 4, { asi: { type: 'feat', feat: 'Tough' } }, { worldId: LOCAL, confirmAffected: true });
  ok('applyEdit 成功', ap.ok, ap.error);
  ok('applyEdit 不修改輸入', snap(ch) === before);
  ok('applyEdit 回傳新物件', ap.character !== ch);
  const h = LH.buildHistory(CTX, ch);
  ok('buildHistory 不寫檔', snap(ch) === before && !ch.classes[0].levelLog);
  ok('buildHistory 回傳資料', rows(h).length === 4);
}

group('7d. R2 #1：子職業沿用（精靈只記在取得級，其餘級別顯示沿用）');
{
  // 精靈升級盜賊 1→5（L4 ASI +2 敏捷），子職業 Thief 只記在 L3
  const ch = mkChar('rogue', 1, 'Thief');
  const log0 = { '2': { source: 'wizard', level: 2, hpGain: 7, plan: { steps: [{ type: 'hp' }] } },
    '3': { source: 'wizard', level: 3, hpGain: 7, plan: { steps: [{ type: 'subclass' }, { type: 'hp' }] }, subclass: 'Thief' },
    '4': { source: 'wizard', level: 4, hpGain: 7, plan: { steps: [{ type: 'asi' }, { type: 'hp' }] }, asi: { type: 'score', a: 'dex' } },
    '5': { source: 'wizard', level: 5, hpGain: 7, plan: { steps: [{ type: 'hp' }] } } };
  ch.level = 5; ch.classes[0].level = 5; ch.classes[0].levelLog = JSON.parse(JSON.stringify(log0));
  ch.abilityBonus = { str: 0, dex: 2, con: 0, int: 0, wis: 0, cha: 0 };
  ch.feats = [{ type: 'asi', applied: { dex: 2 } }];
  const beforeLog = JSON.parse(JSON.stringify(ch.classes[0].levelLog));
  const r = LH.applyEdit(CTX, ch, 'rogue', 4, { asi: { type: 'feat', feat: 'Lucky' } }, { worldId: LOCAL, confirmAffected: true });
  ok('改 L4 為 Lucky 成功', r.ok, r.error);
  const h = LH.buildHistory(CTX, r.character);
  const rr = rows(h);
  ok('R2#1 L3 顯示神偷', /神偷/.test(rr[2].summary), rr[2] && rr[2].summary);
  ok('R2#1 L4 顯示神偷（不是未記錄）', /神偷/.test(rr[3].summary) && !/未記錄子職業/.test(rr[3].summary), rr[3] && rr[3].summary);
  ok('R2#1 L5 顯示神偷（不是未記錄）', /神偷/.test(rr[4].summary) && !/未記錄子職業/.test(rr[4].summary), rr[4] && rr[4].summary);
  const lg = r.character.classes[0].levelLog;
  ok('R2#1 未寫回子職：L2/L4/L5 無 subclass', ['2', '4', '5'].every(k => lg[k].subclass === undefined), ['2', '4', '5'].map(k => lg[k].subclass));
  ok('R2#1 未觸及的等級紀錄原樣', JSON.stringify(lg['2']) === JSON.stringify(beforeLog['2']) && JSON.stringify(lg['5']) === JSON.stringify(beforeLog['5']));
  ok('R2#1 精靈來源不變', lg['2'].source === 'wizard' && lg['3'].source === 'wizard' && lg['5'].source === 'wizard', Object.keys(lg).map(k => k + ':' + lg[k].source));
  // 完全無子職業資訊時仍顯示未記錄
  const bare = mkChar('rogue', 3);
  const hs = LH.buildHistory(CTX, bare).classes[0].rows;
  ok('R2#1 完全無子職時 L3 顯示未記錄', /未記錄子職業/.test(hs[2].summary), hs[2] && hs[2].summary);
}

group('7e. R2 #2：只記錄一級的舊角色（單筆 L4 ASI）改為專長後移除加值與舊條目');
{
  // 單筆 levelLog：只有 L4（精靈紀錄缺 asi 欄位，只憑 plan 說有 ASI），表單視為 +2 dex
  const ch = mkChar('fighter', 5, 'Champion');
  ch.classes[0].levelLog = { '4': { source: 'wizard', at: '2026-01-04T00:00:00Z', level: 4, hpGain: 8, plan: { steps: [{ type: 'asi' }, { type: 'hp' }] } } };
  ch.feats = [{ id: 1790000000000, type: 'asi', name: '屬性值提升', applied: { dex: 2 } }];
  ch.abilityBonus = { str: 0, dex: 2, con: 0, int: 0, wis: 0, cha: 0 };
  const before = snap(ch);
  const r = LH.applyEdit(CTX, ch, 'fighter', 4, { asi: { type: 'feat', feat: 'Lucky' } }, { worldId: LOCAL, confirmAffected: true });
  ok('R2#2 改 L4 成功', r.ok, r.error);
  const c = r.character;
  ok('R2#2 dex 加值回到改前（0）', (c.abilityBonus.dex || 0) === 0, c.abilityBonus);
  ok('R2#2 feats = Lucky 一筆、無舊 ASI', c.feats.length === 1 && c.feats[0].type === 'feat' && c.feats[0].name_en === 'Lucky', c.feats.map(f => f.type + ':' + (f.name_en || JSON.stringify(f.applied))));
  ok('R2#2 輸入不被修改', snap(ch) === before);
  // 同一形狀，等級 8（中間的推定補位列不得保留舊加值）
  const ch8 = mkChar('fighter', 8, 'Champion');
  ch8.classes[0].levelLog = JSON.parse(JSON.stringify(ch.classes[0].levelLog));
  ch8.feats = [{ id: 1790000000000, type: 'asi', name: '屬性值提升', applied: { dex: 2 } }];
  ch8.abilityBonus = { str: 0, dex: 2, con: 0, int: 0, wis: 0, cha: 0 };
  const r8 = LH.applyEdit(CTX, ch8, 'fighter', 4, { asi: { type: 'feat', feat: 'Lucky' } }, { worldId: LOCAL, confirmAffected: true });
  ok('R2#2 L8 改 L4 成功', r8.ok, r8.error);
  ok('R2#2 L8 dex 加值歸零（推定補位不保留）', (r8.character.abilityBonus.dex || 0) === 0, r8.character.abilityBonus);
  ok('R2#2 L8 feats 無舊 ASI', !r8.character.feats.some(f => f.type === 'asi'), r8.character.feats.map(f => f.type + ':' + (f.name_en || '')));
  // 完整精靈紀錄（2..N）不可回歸：其他級別來源照舊，dex 0，feats 只有 Lucky
  const wlog = {};
  for (const lv of [2, 3, 4, 5]) wlog[String(lv)] = { source: 'wizard', at: '2026-01-0' + lv, level: lv, hpGain: 7, plan: { steps: lv === 4 ? [{ type: 'asi' }, { type: 'hp' }] : [{ type: 'hp' }] } };
  wlog['4'].asi = { type: 'score', a: 'dex' };
  const wf = mkChar('fighter', 5, 'Champion');
  wf.classes[0].levelLog = wlog;
  wf.feats = [{ id: 1790000000000, type: 'asi', applied: { dex: 2 } }];
  wf.abilityBonus = { str: 0, dex: 2, con: 0, int: 0, wis: 0, cha: 0 };
  const wb = JSON.parse(JSON.stringify(wlog));
  const rw = LH.applyEdit(CTX, wf, 'fighter', 4, { asi: { type: 'feat', feat: 'Lucky' } }, { worldId: LOCAL, confirmAffected: true });
  ok('R2#2 完整精靈紀錄改 L4 成功', rw.ok, rw.error);
  ok('R2#2 完整紀錄其他級別原樣', ['2', '3', '5'].every(k => JSON.stringify(rw.character.classes[0].levelLog[k]) === JSON.stringify(wb[k])));
  ok('R2#2 完整紀錄 dex 0 且 feats 只有 Lucky', (rw.character.abilityBonus.dex || 0) === 0 && rw.character.feats.filter(f => f.type === 'feat').length === 1 && !rw.character.feats.some(f => f.type === 'asi'), rw.character.feats.map(f => f.type));
}

group('14. 精確級別／子職／先決條件與注入防護');
{
  const options = (c, lv, sub, picks) => LH.editChoices(CTX, mkChar(c, Math.max(10, lv), sub), c, lv, sub, picks || {});
  const keys = (c, lv, sub) => options(c, lv, sub).map(d => d.key);
  ok('戰士 L1 只有戰鬥風格，非 L3 戰技', keys('fighter', 1, 'Battle Master').includes('fighting_style') && !keys('fighter', 1, 'Battle Master').includes('battle_master_maneuvers'));
  ok('戰士 L3 戰鬥大師有三戰技', options('fighter', 3, 'Battle Master').some(d => d.key === 'battle_master_maneuvers' && d.count === 3));
  ok('戰士 L7 戰鬥大師另有兩戰技；L4 沒有', options('fighter', 7, 'Battle Master').some(d => d.key === 'battle_master_maneuvers' && d.count === 2) && !keys('fighter', 4, 'Battle Master').includes('battle_master_maneuvers'));
  ok('勇士 L7 不出戰鬥大師戰技', !keys('fighter', 7, 'Champion').includes('battle_master_maneuvers'));
  ok('盜賊 L1 專精兩項；L5 無專精；L6 再得兩項', options('rogue', 1, 'Thief').some(d => d.key === 'expertise' && d.count === 2 && d.options.some(o => o.help_zh)) && !keys('rogue', 5, 'Thief').includes('expertise') && options('rogue', 6, 'Thief').some(d => d.key === 'expertise' && d.count === 2));
  ok('知識牧師 L1 提供技能，生命牧師不提供', keys('cleric', 1, 'Knowledge Domain').includes('knowledge_skills') && !keys('cleric', 1, 'Life Domain').includes('knowledge_skills'));
  ok('知識學院 L6 魔法奧秘，勇氣學院沒有', options('bard', 6, 'College of Lore').some(d => d.key === 'magical_secrets' && d.count === 2) && !keys('bard', 6, 'College of Valor').includes('magical_secrets'));
  ok('邪術師 L2 排除九級祈喚、L9 包含', !options('warlock', 2, 'The Fiend').find(d => d.key === 'eldritch_invocations').options.some(o => o.name_en === 'Ascendant Step') && options('warlock', 9, 'The Fiend').find(d => d.key === 'eldritch_invocations').options.some(o => o.name_en === 'Ascendant Step'));
  ok('缺書契約不出對應祈喚', !options('warlock', 9, 'The Fiend').find(d => d.key === 'eldritch_invocations').options.some(o => o.name_en === 'Book of Ancient Secrets'));
  const w = mkChar('warlock', 9, 'The Fiend');
  ok('注入未達級祈喚被拒', LH.validateEdit(CTX, w, 'warlock', 2, { choices: { eldritch_invocations: ['Ascendant Step', 'Beast Speech'] } }).error === 'CHOICE_NOT_AVAILABLE');
  ok('注入其他子職選擇被拒', LH.validateEdit(CTX, mkChar('fighter', 7, 'Champion'), 'fighter', 7, { choices: { battle_master_maneuvers: ['Ambush', 'Brace'] } }).error === 'CHOICE_WRONG_LEVEL');
  ok('注入跨級專精被拒', LH.validateEdit(CTX, mkChar('rogue', 5, 'Thief'), 'rogue', 5, { choices: { expertise: ['Stealth', 'Perception'] } }).error === 'CHOICE_WRONG_LEVEL');
  ok('舊角色的本級既有異常選項原樣帶過仍可修合法 ASI', (() => {
    const ch = mkChar('fighter', 4, 'Champion'); ch.classes[0].levelLog = { '4': { level: 4, source: 'edit', choices: { battle_master_maneuvers: ['Ambush'] } } };
    return LH.validateEdit(CTX, ch, 'fighter', 4, { choices: { battle_master_maneuvers: ['Ambush'] }, asi: { type: 'score', a: 'str' } }).ok;
  })());
  // Expertise only from existing proficiencies; Knowledge Domain limited to its PHB four.
  const rp = mkChar('rogue', 6, 'Thief');
  rp.skills = { '隱匿': { proficient: true }, '察覺': { proficient: true }, '運動': { proficient: false } };
  const exO = LH.editChoices(CTX, rp, 'rogue', 1, 'Thief', {}).find(d => d.key === 'expertise').options.map(o => o.name_en);
  ok('專精只列已熟練技能＋盜賊工具', exO.includes('隱匿') && exO.includes('察覺') && exO.includes('盜賊工具') && !exO.includes('運動'));
  ok('未熟練技能專精被拒', LH.validateEdit(CTX, rp, 'rogue', 1, { choices: { expertise: ['運動', '隱匿'] } }).error === 'CHOICE_NOT_AVAILABLE');
  const kn = options('cleric', 1, 'Knowledge Domain').find(d => d.key === 'knowledge_skills').options.map(o => o.alias).sort().join(',');
  ok('知識領域只列四項技能', kn === 'Arcana,History,Nature,Religion');
}

console.log('');
for (const f of fails) console.log('  失敗：' + f);
console.log('結果：' + pass + ' 通過, ' + fail + ' 失敗');
process.exit(fail ? 1 : 0);
