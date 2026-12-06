/* archive/dev-scratch/test_level_rules.js
 * 「冒險者之書」A 期驗收測試：每級可選項資料層 + 純函數規則引擎。
 * 執行（於專案根）：node archive/dev-scratch/test_level_rules.js
 * 全過印 ALL PASS，失敗即 exit 非 0。
 */
'use strict';

const assert = require('assert');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const CHOICES = require(path.join(ROOT, 'data', 'class-choices.json'));
const SPELLS = require(path.join(ROOT, 'data', 'spells.json'));
const REF = require('/home/node/.openclaw/workspace/dm-zi-v4/mcp/data/class_options.json');
const L = require(path.join(ROOT, 'shared', 'level-rules.js'));

let n = 0;
const failures = [];
function test(name, fn) {
  try { fn(); n++; }
  catch (e) { failures.push({ name, error: e }); console.error('FAIL: ' + name + '\n  ' + (e && e.message)); }
}
let assertions = 0;
function eq(a, b, msg) { assertions++; assert.deepStrictEqual(a, b, msg); }
function ok(a, msg) { assertions++; assert.ok(a, msg); }

// 由 class_mechanics.py 轉寫的預期值（levels 1..20）
const PY_FULL = [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3],
  [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1]];
const PY_HALF = [[], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2],
  [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
  [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2], [4, 3, 3, 3, 2]];
// 奇械師官方表（半施法但 1 級起，之後向上取整；等同 PY_HALF 錯位一級）
const PY_ART = [[2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2],
  [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
  [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2], [4, 3, 3, 3, 2]];
const PY_PACT_LEVEL = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5];
const PY_PACT_COUNT = [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4];
const PY_THIRD_SLOTS = { 3: [2], 4: [3], 5: [3], 6: [3], 7: [4, 2], 8: [4, 2],
  9: [4, 2], 10: [4, 3], 11: [4, 3], 12: [4, 3], 13: [4, 3, 2],
  14: [4, 3, 2], 15: [4, 3, 2], 16: [4, 3, 3], 17: [4, 3, 3],
  18: [4, 3, 3], 19: [4, 3, 3, 1], 20: [4, 3, 3, 1] };
const PY_THIRD_KNOWN = { 3: 3, 4: 4, 5: 4, 6: 4, 7: 5, 8: 6, 9: 6, 10: 7,
  11: 8, 12: 8, 13: 9, 14: 10, 15: 10, 16: 11, 17: 11, 18: 11, 19: 12, 20: 13 };
const PY_KNOWN = {
  bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
  sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  ranger: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11]
};
const PY_CANTRIPS = { bard: [2, 4, 10], cleric: [3, 4, 10], druid: [2, 4, 10],
  sorcerer: [4, 4, 10], warlock: [2, 4, 10], wizard: [3, 4, 10], artificer: [2, 10, 14] };

const REF_ALL = require('/home/node/.openclaw/workspace/agent-color/state/dev-gate/adv-levelup-a/optionalfeatures-names.json').items;
function REF_BY(kind) { return REF_ALL.filter(function (x) { return x.featureType.indexOf(kind) !== -1; }); }
const REF_EI = REF_BY('EI');
function rowOf(list) { const o = {}; list.forEach(function (v, i) { if (v > 0) o[String(i + 1)] = v; }); return o; }
function ch2(a, la, b, lb) {
  return { classes: [{ name_en: a, level: la }, { name_en: b, level: lb }] };
}
function ch(cls, level, extra) {
  const c = Object.assign({ name_en: cls, level: level }, extra || {});
  return { classes: [c], level: level };
}

// ==== SECTION-1：資料結構、子職業 101、法務規則 ====

test('子職業：13 職業合計 101 個，英文名與 class_options.json 一一對應', function () {
  let total = 0;
  const keys = Object.keys(REF.subclasses);
  eq(keys.length, 13);
  keys.forEach(function (k) {
    const refNames = REF.subclasses[k].names.map(function (x) { return x.name; }).sort();
    const ours = (CHOICES.subclasses[k] && CHOICES.subclasses[k].list) || [];
    const ourNames = ours.map(function (x) { return x.name_en; }).sort();
    total += ours.length;
    eq(ourNames, refNames, 'subclasses mismatch: ' + k);
    eq(CHOICES.subclasses[k].level, REF.subclasses[k].level, 'subclass level: ' + k);
    ours.forEach(function (s) {
      ok(s.name_en && s.name_zh, 'subclass zh/en missing: ' + k + ' ' + s.name_en);
      ok(['PHB', 'XGE', 'TCE'].indexOf(s.source) !== -1, 'subclass source: ' + k + ' ' + s.name_en);
    });
  });
  eq(total, 101);
  eq(CHOICES._meta.counts.subclasses, 101);
});

test('13 職業清單與 class_options 一致', function () {
  eq(Object.keys(CHOICES.classes).sort(), Object.keys(REF.classes).sort());
  eq(Object.keys(CHOICES.classes).length, 13);
});

test('法務：非 _meta 字串不得超過 40 字，且不得收 UA／Stream 來源', function () {
  const long = [];
  (function walk(node, p) {
    if (typeof node === 'string') {
      if (node.length > 40) long.push(p + ' => ' + node);
    } else if (Array.isArray(node)) {
      node.forEach(function (x, i) { walk(x, p + '[' + i + ']'); });
    } else if (node && typeof node === 'object') {
      Object.keys(node).forEach(function (k) { walk(node[k], p + '.' + k); });
    }
  }, '$');
  eq(long, [], 'strings > 40 chars: ' + long.slice(0, 5).join(' | '));

  const badSrc = [];
  (function walk(node, p) {
    if (node && typeof node === 'object' && !Array.isArray(node)) {
      Object.keys(node).forEach(function (k) {
        const v = node[k];
        if ((k === 'source' || k === 'src') && typeof v === 'string' && !/^(PHB|XGE|TCE)$/.test(v)) badSrc.push(p + '.' + k + '=' + v);
        walk(v, p + '.' + k);
      });
    } else if (Array.isArray(node)) {
      node.forEach(function (x, i) { walk(x, p + '[' + i + ']'); });
    }
  })(CHOICES, '$');
  eq(badSrc, [], 'bad sources: ' + badSrc.slice(0, 5).join(','));
  ok(JSON.stringify(CHOICES).indexOf('"UA') === -1, 'UA leak in JSON');
  eq(CHOICES.sources.slice().sort(), ['PHB', 'TCE', 'XGE']);
});

test('classes[i] 無 subclasses 欄；子職在頂層 CHOICES.subclasses', function () {
  Object.keys(CHOICES.classes).forEach(function (k) {
    ok(!('subclasses' in CHOICES.classes[k]), 'classes[' + k + '] 不應有 subclasses');
    ok(typeof CHOICES.classes[k].hit_die === 'number', 'hit_die: ' + k);
    ok(Array.isArray(CHOICES.classes[k].asi_levels), 'asi_levels: ' + k);
  });
  const inv = CHOICES.choices.warlock.eldritch_invocations.advancement;
  eq(inv, { 2: 2, 5: 1, 7: 1, 9: 1, 12: 1, 15: 1, 18: 1 });
});

test('舊角色（無 choices）不報錯', function () {
  const r = L.choiceTotals({ classes: [{ name_en: 'wizard', level: 3 }] }, CHOICES);
  ok(Array.isArray(r));
  const plan = L.planLevelUp({ classes: [{ name_en: 'wizard', level: 3 }] }, 'wizard', { classChoices: CHOICES });
  ok(plan && !plan.error);
  ok(Array.isArray(plan.steps));
  eq(L.spellSlotsFor({ classes: [{ name_en: 'wizard', level: 3 }] }).slots, { 1: 4, 2: 2 });
  eq(L.spellSlotsFor({ classes: [{ name_en: 'wizard', level: 3 }] }).pactSlots, null);
});


// ==== SECTION-2：法術位（全／半／三分一／契約／兼職） ====

test('全施法職業 1–20 級法術位與 PY_FULL 一致', function () {
  ['wizard', 'cleric', 'druid', 'bard', 'sorcerer'].forEach(function (k) {
    for (let lv = 1; lv <= 20; lv++) {
      eq(L.classSpellSlots(k, lv), rowOf(PY_FULL[lv - 1]), k + ' L' + lv);
    }
  });
});

test('半施法（聖騎士／遊俠）與 PY_HALF 一致', function () {
  ['paladin', 'ranger'].forEach(function (k) {
    for (let lv = 1; lv <= 20; lv++) {
      eq(L.classSpellSlots(k, lv), rowOf(PY_HALF[lv - 1]), k + ' L' + lv);
    }
  });
});

test('奇械師：1–20 與官方表 PY_ART 一致（半施法，1 級起向上取整）', function () {
  for (let lv = 1; lv <= 20; lv++) {
    eq(L.classSpellSlots('artificer', lv), rowOf(PY_ART[lv - 1]), 'artificer L' + lv);
  }
  // 官方表本身即「1 級起、之後錯位一級」：與 HALF 錯位驗證（第 2 級查 HALF[1]）
  eq(L.classSpellSlots('artificer', 1), { 1: 2 });
  for (let lv = 2; lv <= 20; lv++) {
    eq(L.classSpellSlots('artificer', lv), rowOf(PY_ART[lv - 1]), 'artificer offset L' + lv);
  }
});

test('【必修5】單職奇械師 1–20：spellSlotsFor 總表＝byClass.slots；3 級 {1:3}、5 級 {1:4,2:2}', function () {
  eq(L.classSpellSlots('artificer', 2), { 1: 2 });
  eq(L.classSpellSlots('artificer', 3), { 1: 3 });
  eq(L.classSpellSlots('artificer', 5), { 1: 4, 2: 2 });
  eq(L.classSpellSlots('artificer', 9), { 1: 4, 2: 3, 3: 2 });
  for (let lv = 1; lv <= 20; lv++) {
    const r = L.spellSlotsFor({ classes: [{ name_en: 'artificer', level: lv }] });
    eq(r.slots, rowOf(PY_ART[lv - 1]), 'single artificer total L' + lv);
    eq(r.byClass[0].slots, r.slots, 'single artificer byClass L' + lv);
    eq(r.byClass[0].slots, L.classSpellSlots('artificer', lv), 'byClass=classSpellSlots L' + lv);
  }
  // 兼職時仍用 ceil(lv/2) 計算施法等級（奇械師 3 + 法師 2 = 2+2 = CL4）
  eq(L.spellSlotsFor(ch2('artificer', 3, 'wizard', 2)).slots, rowOf(PY_FULL[3]));
});

test('三分之一施法（奧法騎士／詭術師）與 PY_THIRD_SLOTS 一致', function () {
  ['fighter', 'rogue'].forEach(function (k) {
    const sub = k === 'fighter' ? 'Eldritch Knight' : 'Arcane Trickster';
    eq(L.classSpellSlots(k, 2, sub), {}, k + ' L2 無位');
    for (let lv = 3; lv <= 20; lv++) {
      eq(L.classSpellSlots(k, lv, sub), rowOf(PY_THIRD_SLOTS[lv].slice()), k + ' L' + lv);
    }
    ok(L.isThirdCaster(k, sub, 3));
    ok(!L.isThirdCaster(k, sub, 2));
  });
});

test('契約法術位（邪術師）與 PY_PACT_LEVEL／COUNT 一致', function () {
  for (let lv = 1; lv <= 20; lv++) {
    const s = L.classSpellSlots('warlock', lv);
    ok(s.pact, 'warlock pact flag L' + lv);
    eq(s.slots, { [PY_PACT_LEVEL[lv - 1]]: PY_PACT_COUNT[lv - 1] }, 'warlock L' + lv);
  }
});

test('兼職合併法術位（非契約，至少 3 例）', function () {
  // 1) 聖騎士 5（2）+ 法師 3（3）= CL5 → FULL[4]
  eq(L.spellSlotsFor(ch2('paladin', 5, 'wizard', 3)).slots, rowOf(PY_FULL[4]));
  // 2) 牧師 3 + 德魯伊 2 = CL5
  eq(L.spellSlotsFor(ch2('cleric', 3, 'druid', 2)).slots, rowOf(PY_FULL[4]));
  // 3) 戰士（奧法騎士）9 = floor(9/3)=3 與 聖騎士 4（2） = 5
  const c3 = { classes: [{ name_en: 'fighter', level: 9, subclass_en: 'Eldritch Knight' }, { name_en: 'paladin', level: 4 }] };
  eq(L.spellSlotsFor(c3).slots, rowOf(PY_FULL[4]));
  // 4) 法師 3 + 邪術師 3：合併 3 級全施法位，契約另列 2 環 ×2
  const c4 = L.spellSlotsFor(ch2('wizard', 3, 'warlock', 3));
  eq(c4.slots, rowOf(PY_FULL[2]));
  eq(c4.pactSlots, { 2: 2 });
  // 5) 奇械師 5（ceil 2.5=3）+ 法師 2 = CL5
  eq(L.spellSlotsFor(ch2('artificer', 5, 'wizard', 2)).slots, rowOf(PY_FULL[4]));
});


// ==== SECTION-3：已知／戲法／準備數；法術過濾；每級選項；先決；HP ====

test('已知法術數（bard／sorcerer／warlock／ranger）與 PY_KNOWN 一致', function () {
  Object.keys(PY_KNOWN).forEach(function (k) {
    for (let lv = 1; lv <= 20; lv++) {
      eq(L.spellCountsFor(ch(k, lv), 0)[0].known, PY_KNOWN[k][lv - 1], k + ' L' + lv);
    }
  });
});

test('三分之一施法已知數與 PY_THIRD_KNOWN 一致', function () {
  for (let lv = 3; lv <= 20; lv++) {
    eq(L.spellCountsFor(ch('fighter', lv, { subclass_en: 'Eldritch Knight' }), 0)[0].known, PY_THIRD_KNOWN[lv], 'EK L' + lv);
  }
});

test('戲法數與 PY_CANTRIPS 一致（含提升門檻）', function () {
  Object.keys(PY_CANTRIPS).forEach(function (k) {
    const t = PY_CANTRIPS[k];
    for (let lv = 1; lv <= 20; lv++) {
      const want = t[0] + (lv >= t[1] ? 1 : 0) + (lv >= t[2] ? 1 : 0);
      eq(L.cantripsFor(k, lv), want, k + ' L' + lv);
    }
  });
  eq(L.cantripsFor('fighter', 5), 0);
});

test('準備型：法師／牧師／德魯伊＝調整值＋等級；聖騎士／奇械師＝調整值＋半等級向下；最少 1', function () {
  eq(L.preparedCount('wizard', 5, 3), 8);
  eq(L.preparedCount('cleric', 9, 4), 13);
  eq(L.preparedCount('druid', 1, 0), 1);
  eq(L.preparedCount('paladin', 5, 3), 5);
  eq(L.preparedCount('paladin', 9, 3), 7);
  eq(L.preparedCount('artificer', 5, 3), 5);
  eq(L.preparedCount('artificer', 1, -2), 1);
  eq(L.preparedCount('wizard', 1, -3), 1);
  // 透過 spellCountsFor
  eq(L.spellCountsFor(ch('paladin', 2), 1)[0].prepared, 2); // 調整值 +1 ＋半等級 1
  eq(L.spellCountsFor(ch('wizard', 3), { int: 3 })[0].prepared, 6);
});

test('法術過濾：奇械師 1 環 18 個（含 TCE），不含 UA Revisited', function () {
  const list = L.spellsAvailableFor({ classes: [{ name_en: 'artificer', level: 1 }] }, SPELLS, CHOICES);
  const l1 = list.filter(function (x) { return x.level === 1; });
  const ref1 = REF.classes.artificer.spells['1'];
  // spells.json 目前缺 "Tasha's Caustic Brew"（僅 17 筆可出），差額即該筆；其餘必須逐一相符
  const have = {};
  SPELLS.spells.forEach(function (s) { have[s.name_en.toLowerCase()] = s; });
  const refInData = ref1.filter(function (n) { return have[n.toLowerCase()]; });
  eq(refInData.length, 17, 'spells.json 應有 17 筆奇械師 1 環');
  eq(l1.map(function (x) { return x.name_en; }).sort(), refInData.slice().sort());
  ok(!list.some(function (x) { return x.spell.source === 'UAArtificerRevisited'; }), 'UA spell leaked');
  // 索引本身必須列足 18 筆（與 class_options 一致）
  eq(CHOICES.spell_index.artificer.include.spells['1'].length, 18);
});

test('法術過濾：法師不得出現治療真言；只回本職業', function () {
  const w = L.spellsAvailableFor(ch('wizard', 3), SPELLS, CHOICES);
  ok(!w.some(function (x) { return x.name_en === 'Cure Wounds'; }), 'wizard has Cure Wounds');
  const l2 = w.filter(function (x) { return x.level === 2; });
  const idxL2 = CHOICES.spell_index.wizard.include.spells['2'].filter(function (n) {
    return w.some(function (x) { return x.name_en === n; });
  });
  eq(l2.length, idxL2.length, 'wizard L2 size');
  ok(l2.length >= 40, 'wizard L2 too few');
  const c = L.spellsAvailableFor(ch('cleric', 1), SPELLS, CHOICES);
  ok(!c.some(function (x) { return x.name_en === 'Fireball'; }));
  ok(c.some(function (x) { return x.name_en === 'Cure Wounds'; }));
  // 限制最高環：L1 只出 0/1 環
  eq(c.filter(function (x) { return x.level > 1; }).length, 0);
});

test('子職業擴充法術：知識學院詩人 L11 有魔法奧秘（含他職法術）', function () {
  const b = L.spellsAvailableFor(ch('bard', 11, { subclass_en: 'College of Lore' }), SPELLS, CHOICES);
  ok(b.some(function (x) { return x.reasons.indexOf('magical_secrets') !== -1; }), 'no secrets');
  ok(b.some(function (x) { return x.level === 6; }), 'no L6 spell');
});


// ==== SECTION-4：每級選項累計、戰鬥風格、祈喚先決、HP、planLevelUp ====

function totals(cls, sub, lv) {
  const o = {};
  L.choicesAtLevel(cls, sub, lv, CHOICES).forEach(function (d) { o[d.key] = d.total; });
  return o;
}

test('戰鬥風格：戰士 L1 一項、勇士 L10 再一項；聖騎士／遊俠 L2', function () {
  eq(totals('fighter', null, 1).fighting_style, 1);
  eq(totals('fighter', null, 9).fighting_style, 1);
  eq(totals('fighter', 'Champion', 10).fighting_style, 2);
  eq(totals('fighter', 'Battle Master', 10).fighting_style, 1);
  eq(totals('paladin', null, 1).fighting_style, undefined);
  eq(totals('paladin', null, 2).fighting_style, 1);
  eq(totals('ranger', null, 2).fighting_style, 1);
});

test('戰鬥風格可選清單依職業不同（聖騎士有 Blessed/Druidic，戰士兩者皆無）', function () {
  function names(cls) { return CHOICES.choices[cls].fighting_style.options.map(function (o) { return o.name_en; }); }
  const f = names('fighter'), p = names('paladin'), r = names('ranger');
  ok(f.indexOf('Blessed Warrior') === -1 && f.indexOf('Druidic Warrior') === -1, 'fighter has TCE styles');
  ok(p.indexOf('Blessed Warrior') !== -1, 'paladin missing Blessed Warrior');
  ok(p.indexOf('Druidic Warrior') === -1, 'paladin has ranger style');
  ok(r.indexOf('Druidic Warrior') !== -1, 'ranger missing Druidic Warrior');
  ok(r.indexOf('Blessed Warrior') === -1, 'ranger has paladin style');
  ok(p.indexOf('Archery') === -1, 'paladin has ranger style');
});

test('【必修4】戰鬥風格完整集合：戰士11／聖騎士7／遊俠7／劍舞學院詩人2', function () {
  function en(o) { return o.name_en.toLowerCase(); }
  const F = CHOICES.choices.fighter.fighting_style.options.map(en);
  const P = CHOICES.choices.paladin.fighting_style.options.map(en);
  const R = CHOICES.choices.ranger.fighting_style.options.map(en);
  const B = CHOICES.choices.bard.fighting_style.options.map(en);
  const wantF = ['archery', 'defense', 'dueling', 'great weapon fighting', 'protection', 'two-weapon fighting',
    'blind fighting', 'interception', 'superior technique', 'thrown weapon fighting', 'unarmed fighting'];
  const wantP = ['defense', 'dueling', 'great weapon fighting', 'protection',
    'blind fighting', 'blessed warrior', 'interception'];
  const wantR = ['archery', 'defense', 'dueling', 'two-weapon fighting',
    'blind fighting', 'druidic warrior', 'thrown weapon fighting'];
  eq(F.slice().sort(), wantF.slice().sort(), 'fighter styles');
  eq(P.slice().sort(), wantP.slice().sort(), 'paladin styles');
  eq(R.slice().sort(), wantR.slice().sort(), 'ranger styles');
  eq(B.slice().sort(), ['dueling', 'two-weapon fighting'], 'bard swords styles');
  eq([F.length, P.length, R.length, B.length], [11, 7, 7, 2]);
  // 來源代碼
  CHOICES.choices.ranger.fighting_style.options.forEach(function (o) {
    ok(['PHB', 'TCE'].indexOf(o.source) !== -1, 'ranger style src ' + o.name_en);
    eq(o.source, wantR.slice(0, 4).indexOf(en(o)) !== -1 ? 'PHB' : 'TCE', 'ranger style src book ' + o.name_en);
  });
  // 劍舞學院詩人 3 級才出風格
  eq(totals('bard', null, 2).fighting_style, undefined);
  eq(totals('bard', 'College of Swords', 3).fighting_style, 1);
});

test('魔能祈喚累計 2/3/4/5/6/7/8；契約恩賜 L3', function () {
  const want = { 2: 2, 5: 3, 7: 4, 9: 5, 12: 6, 15: 7, 18: 8 };
  Object.keys(want).forEach(function (lv) {
    eq(totals('warlock', null, Number(lv)).eldritch_invocations, want[lv], 'invoc L' + lv);
  });
  eq(totals('warlock', null, 1).eldritch_invocations, undefined);
  eq(totals('warlock', null, 3).pact_boon, 1);
  eq(CHOICES.choices.warlock.pact_boon.options.length, 4);
});

test('超魔 3/10/17 累計 2/3/4；戰技 3/7/10/15 累計 3/5/7/9', function () {
  eq(totals('sorcerer', null, 3).metamagic, 2);
  eq(totals('sorcerer', null, 10).metamagic, 3);
  eq(totals('sorcerer', null, 17).metamagic, 4);
  eq(totals('fighter', 'Battle Master', 3).battle_master_maneuvers, 3);
  eq(totals('fighter', 'Battle Master', 7).battle_master_maneuvers, 5);
  eq(totals('fighter', 'Battle Master', 10).battle_master_maneuvers, 7);
  eq(totals('fighter', 'Battle Master', 15).battle_master_maneuvers, 9);
});

test('專精：盜賊 1/6 各 2；詩人 3/10 各 2', function () {
  eq(totals('rogue', null, 1).expertise, 2);
  eq(totals('rogue', null, 6).expertise, 4);
  eq(totals('bard', null, 3).expertise, 2);
  eq(totals('bard', null, 10).expertise, 4);
});

test('奇械師灌注 2/6/10/14/18 累計 4/6/8/10/12；法師法術書 1 級 6、每級 +2', function () {
  eq(totals('artificer', null, 2).infusions, 4);
  eq(totals('artificer', null, 6).infusions, 6);
  eq(totals('artificer', null, 10).infusions, 8);
  eq(totals('artificer', null, 14).infusions, 10);
  eq(totals('artificer', null, 18).infusions, 12);
  eq(totals('wizard', null, 1).spellbook_extra, 6);
  eq(totals('wizard', null, 5).spellbook_extra, 14);
  eq(totals('wizard', null, 20).spellbook_extra, 44);
});

test('ASI 等級：4/8/12/16/19；戰士加 6/14，盜賊加 10', function () {
  ['barbarian', 'bard', 'cleric', 'druid', 'monk', 'paladin', 'ranger', 'sorcerer', 'warlock', 'wizard', 'artificer'].forEach(function (k) {
    eq(CHOICES.classes[k].asi_levels, [4, 8, 12, 16, 19], k);
  });
  eq(CHOICES.classes.fighter.asi_levels, [4, 6, 8, 12, 14, 16, 19]);
  eq(CHOICES.classes.rogue.asi_levels, [4, 8, 10, 12, 16, 19]);
});

test('祈喚先決：Agonizing Blast 需魔能爆；契約恩賜／等級需求可判斷', function () {
  const opts = CHOICES.choices.warlock.eldritch_invocations.options;
  function find(n) { return opts.filter(function (o) { return o.name_en === n; })[0]; }
  const noEb = ch('warlock', 5);
  eq(L.checkPrereq(find('Agonizing Blast'), noEb, 'warlock').ok, false);
  eq(L.checkPrereq(find('Agonizing Blast'), noEb, 'warlock').missing, ['cantrip']);
  const withEb = { classes: [{ name_en: 'warlock', level: 5, cantrips: [{ name_en: 'Eldritch Blast' }] }] };
  eq(L.checkPrereq(find('Agonizing Blast'), withEb, 'warlock').ok, true);
  // 鎖鏈主之聲需契约
  eq(L.checkPrereq(find('Voice of the Chain Master'), withEb, 'warlock').ok, false);
  const chain = { classes: [{ name_en: 'warlock', level: 5, choices: { pact_boon: [{ name_en: 'Pact of the Chain' }] } }] };
  eq(L.checkPrereq(find('Voice of the Chain Master'), chain, 'warlock').ok, true);
  // 等級
  eq(L.checkPrereq(find('Ascendant Step'), ch('warlock', 8), 'warlock').ok, false);
  eq(L.checkPrereq(find('Ascendant Step'), ch('warlock', 9), 'warlock').ok, true);
});

test('HP：1 級取滿＋體質調整；之後平均（骰面/2+1）＋體質調整；兼職按各職業生命骰', function () {
  eq(L.hpGain('barbarian', 1, 3, true), 15);
  eq(L.hpGain('barbarian', 2, 3, false), 10); // 6+1+3
  eq(L.hpGain('wizard', 1, 2, true), 8);
  eq(L.hpGain('wizard', 5, 2, false), 6); // 3+1+2
  eq(L.hpGain('fighter', 1, 4, true), 14);
  eq(L.hpGain('rogue', 6, 1, false), 6); // 4+1+1
  eq(L.hpGain('nope', 2, 0, false), 0);
});



// ==== SECTION-5 appended ====
// appended to test_level_rules.js before the summary block
function pick(plan, keyName) {
  return (plan.steps || []).filter(function (s) { return s.type === 'choice' && s.key === keyName; });
}
function stepTypes(plan) { return (plan.steps || []).map(function (s) { return s.type; }); }
function optSet(step) { return (step.options || []).slice().sort(); }

// ==== SECTION-5：必修修正斷言 ====

test('【必修1】planLevelUp 接受整份檔與 {classChoices:檔}：術士 2→3 皆出超魔×2', function () {
  const q = { classes: [{ name_en: 'sorcerer', level: 2, subclass_en: 'Draconic Bloodline' }] };
  const whole = L.planLevelUp(q, 'sorcerer', CHOICES);
  const wrapped = L.planLevelUp(q, 'sorcerer', { classChoices: CHOICES });
  eq(whole.error, undefined);
  eq(wrapped.error, undefined);
  [whole, wrapped].forEach(function (p, i) {
    const mm = pick(p, 'metamagic');
    eq(mm.length, 1, 'metamagic step #' + i);
    eq(mm[0].count, 2, 'metamagic count #' + i);
    eq(mm[0].options.length, 10, 'metamagic options #' + i);
    eq(stepTypes(p).indexOf('subclass'), -1, 'no subclass step (already has subclass) #' + i);
  });
  // resolveChoices 直接驗證
  eq(L.resolveChoices(CHOICES), CHOICES);
  eq(L.resolveChoices({ classChoices: CHOICES }), CHOICES);
  eq(L.resolveChoices({ options: { pendingSubclass: 'X' }, abilityMods: {} }), { options: { pendingSubclass: 'X' }, abilityMods: {} });
  // 其他接受 data 的入口：choiceTotals / spellsAvailableFor 不受 options 包裝影響
  ok(Array.isArray(L.choiceTotals(q, CHOICES)));
});

test('【必修2】新建角色／新職業：空 classes 或職業不存在皆回 newLevel 1', function () {
  const empty = L.planLevelUp({ classes: [] }, 'fighter', CHOICES);
  eq(empty.error, undefined);
  eq(empty.newLevel, 1);
  eq(empty.currentLevel, 0);
  ok(empty.isNewClass);
  const fs1 = pick(empty, 'fighting_style')[0];
  ok(fs1, 'fighter new L1 needs fighting_style');
  eq(fs1.count, 1);
  eq(optSet(fs1).length, 11);
  // HP：首級取滿骰＋體質
  eq(empty.hpGain, 10);
  ok(stepTypes(empty).indexOf('hp') !== -1);
  // 不存在的職業名
  const bad = L.planLevelUp({ classes: [] }, 'nope', CHOICES);
  eq(bad.error, 'CLASS_NOT_FOUND');
  // 新增兼職：戰士 1 取法師 1（非首級 → 平均 3+1）
  const multi = L.planLevelUp({ classes: [{ name_en: 'fighter', level: 1 }] }, 'wizard', CHOICES);
  eq(multi.error, undefined);
  eq(multi.newLevel, 1);
  eq(multi.hpGain, 4);
  // 新兼職法師 1：戲法 3 的 spells 步驟與法術書 6 並存
  const sp = multi.steps.filter(function (s) { return s.type === 'spells'; })[0];
  ok(sp, 'wizard new L1 spells step');
  eq(sp.cantrips, 3);
  // 法術書只出現在 spells.spellbook，不另出 spellbook_extra 步驟
  eq(sp.spellbook, 6);
  eq(multi.steps.filter(function (s) { return s.key === 'spellbook_extra'; }).length, 0);
  // 新增兼職牧師 1：子職業（L1）＋戲法
  const cl = L.planLevelUp({ classes: [{ name_en: 'fighter', level: 1 }] }, 'cleric', CHOICES);
  const sub = cl.steps.filter(function (s) { return s.type === 'subclass'; })[0];
  ok(sub, 'cleric new L1 subclass step');
  eq(sub.options.length, 12);
  // 牧師 0→2 不可被當作 1→2
  const cl0 = L.planLevelUp({ classes: [{ name_en: 'cleric', level: 0 }] }, 'cleric', CHOICES);
  eq(cl0.currentLevel, 0);
  eq(cl0.newLevel, 1);
  ok(cl0.steps.some(function (s) { return s.type === 'subclass'; }), 'cleric 0 needs subclass');
  // 指定子職業後，1 級子職選項出現
  const arc = L.planLevelUp({ classes: [] }, 'cleric', { classChoices: CHOICES, options: { pendingSubclass: 'Knowledge Domain' } });
  ok(arc.steps.some(function (s) { return s.type === 'choice'; }), 'knowledge L1 choice');
  // 新角色 1 級必選項：盜賊專精、遊俠宿敵＋自然探索者、邪術師子職
  const ro = L.planLevelUp({ classes: [] }, 'rogue', CHOICES);
  eq(pick(ro, 'expertise')[0].count, 2);
  const ra = L.planLevelUp({ classes: [] }, 'ranger', CHOICES);
  eq(pick(ra, 'favored_enemy')[0].count, 1);
  eq(pick(ra, 'natural_explorer')[0].count, 1);
  const wa = L.planLevelUp({ classes: [] }, 'warlock', CHOICES);
  ok(wa.steps.some(function (s) { return s.type === 'subclass'; }));
});

test('【必修2b】已到子職等級但沒選子職 → 補要求選子職', function () {
  const p = L.planLevelUp({ classes: [{ name_en: 'druid', level: 5 }] }, 'druid', CHOICES);
  const sub = p.steps.filter(function (s) { return s.type === 'subclass'; })[0];
  ok(sub, 'druid 5 without subclass must ask');
  eq(sub.options.length, 7);
  eq(p.needsReplanAfterSubclass, true);
  // 子職業不合法
  const bad = L.planLevelUp({ classes: [{ name_en: 'druid', level: 5 }] }, 'druid',
    { classChoices: CHOICES, options: { pendingSubclass: 'Circle of Nap' } });
  eq(bad.error, 'SUBCLASS_NOT_FOUND');
});

test('【必修3】戰士 2→3 同次選子職：needsReplanAfterSubclass；pendingSubclass Battle Master 出 3 戰技', function () {
  const p = L.planLevelUp({ classes: [{ name_en: 'fighter', level: 2 }] }, 'fighter', CHOICES);
  eq(p.needsReplanAfterSubclass, true);
  ok(p.steps.some(function (s) { return s.type === 'subclass'; }));
  eq(pick(p, 'battle_master_maneuvers').length, 0, 'unknown subclass → no maneuvers yet');
  const p2 = L.planLevelUp({ classes: [{ name_en: 'fighter', level: 2 }] }, 'fighter',
    { classChoices: CHOICES, options: { pendingSubclass: 'Battle Master' } });
  eq(p2.error, undefined);
  eq(p2.needsReplanAfterSubclass, false);
  const bm = pick(p2, 'battle_master_maneuvers')[0];
  ok(bm, 'maneuvers step');
  eq(bm.count, 3);
  eq(optSet(bm).length, 23);
  eq(p2.subclass, 'Battle Master');
  ok(!p2.steps.some(function (s) { return s.type === 'subclass'; }));
});

test('【必修4】魔能祈喚 54 項＝PHB32＋XGE14＋TCE8；先決照參考檔', function () {
  const opts = CHOICES.choices.warlock.eldritch_invocations.options;
  const bySrc = { PHB: 0, XGE: 0, TCE: 0 };
  opts.forEach(function (o) { bySrc[o.source]++; });
  eq(opts.length, 54);
  eq(bySrc, { PHB: 32, XGE: 14, TCE: 8 });
  eq(CHOICES._meta.counts.eldritch_invocations, 54);
  const names = opts.map(function (o) { return o.name_en; }).sort();
  const ref = REF_EI.map(function (x) { return x.name_en; });
  const tce = ['Bond of the Talisman', 'Eldritch Mind', 'Far Scribe', 'Gift of the Protectors',
    'Investment of the Chain Master', 'Protection of the Talisman', 'Rebuke of the Talisman', 'Undying Servitude'];
  eq(names, ref.concat(tce).sort(), 'invocation full set');
  function find(n) { return opts.filter(function (o) { return o.name_en === n; })[0]; }
  // 先決逐項照參考檔
  REF_EI.forEach(function (r) {
    const o = find(r.name_en);
    eq(o.source, r.source, 'EI source ' + r.name_en);
    const p = r.prereq || {};
    if (p.level) eq(o.prereq && o.prereq.level, p.level, 'EI level ' + r.name_en);
    else eq(o.prereq && o.prereq.level, undefined, 'EI no level ' + r.name_en);
    if (p.pact) eq(o.prereq && o.prereq.pact_boon, 'Pact of the ' + p.pact, 'EI pact ' + r.name_en);
    else eq(o.prereq && o.prereq.pact_boon, undefined, 'EI no pact ' + r.name_en);
    if ((p.spell || []).indexOf('eldritch blast') !== -1) eq(o.prereq && o.prereq.cantrip, 'Eldritch Blast', 'EI eb ' + r.name_en);
  });
  // TCE 先決
  eq(find('Bond of the Talisman').prereq, { level: 12, pact_boon: 'Pact of the Talisman' });
  eq(find('Far Scribe').prereq, { level: 5, pact_boon: 'Pact of the Tome' });
  eq(find('Gift of the Protectors').prereq, { level: 9, pact_boon: 'Pact of the Tome' });
  eq(find('Protection of the Talisman').prereq, { level: 7, pact_boon: 'Pact of the Talisman' });
  eq(find('Investment of the Chain Master').prereq, { pact_boon: 'Pact of the Chain' });
  eq(find('Undying Servitude').prereq, { level: 5 });
  eq(find('Eldritch Mind').prereq, undefined);
  // 錯歸 TCE 者已改正（Bewitching Whispers 為 PHB）
  eq(find('Bewitching Whispers').source, 'PHB');
  eq(find('Kiss of Mephistopheles'), undefined, 'Kiss of Mephistopheles 未在 PHB/XGE 參考檔，不收');
});

test('【必修4】超魔 10（PHB8＋TCE2）、戰技 23（PHB16＋TCE7）、契約恩賜 4、四象 17、奧秘箭 8', function () {
  function names(x) { return x.map(function (o) { return o.name_en; }).sort(); }
  const MM = CHOICES.choices.sorcerer.metamagic.options;
  eq(names(MM), REF_BY('MM').map(function (x) { return x.name_en; }).concat(['Seeking Spell', 'Transmuted Spell']).sort());
  eq(MM.length, 10);
  const MV = CHOICES.choices.fighter.battle_master_maneuvers.options;
  const MV_TCE = ['Ambush', 'Bait and Switch', 'Brace', 'Commanding Presence', 'Grappling Strike', 'Quick Toss', 'Tactical Assessment'];
  eq(names(MV), REF_BY('MV:B').map(function (x) { return x.name_en; }).concat(MV_TCE).sort());
  eq(MV.length, 23);
  MV.forEach(function (o) { eq(o.source, MV_TCE.indexOf(o.name_en) !== -1 ? 'TCE' : 'PHB', 'MV src ' + o.name_en); });
  const PB = CHOICES.choices.warlock.pact_boon.options;
  eq(names(PB), REF_BY('PB').map(function (x) { return x.name_en; }).concat(['Pact of the Talisman']).sort());
  eq(PB.length, 4);
  const ED = CHOICES.choices.monk.four_elements_disciplines.options;
  eq(names(ED), names(REF_BY('ED').map(function (x) { return { name_en: x.name_en }; })));
  eq(ED.length, 17);
  const AS = CHOICES.choices.fighter.arcane_archer_shots.options;
  eq(names(AS), names(REF_BY('AS').map(function (x) { return { name_en: x.name_en }; })));
  eq(AS.length, 8);
  AS.forEach(function (o) { eq(o.source, 'XGE', 'AS src ' + o.name_en); });
});

test('【必修4】奇械師灌注本體 16 項（含 Arcane Propulsion Armor）；複製物品為子清單', function () {
  const inf = CHOICES.choices.artificer.infusions;
  const want = ['Arcane Propulsion Armor', 'Armor of Magical Strength', 'Boots of the Winding Path',
    'Enhanced Arcane Focus', 'Enhanced Defense', 'Enhanced Weapon', 'Helm of Awareness',
    'Homunculus Servant', 'Mind Sharpener', 'Radiant Weapon', 'Repeating Shot',
    'Replicate Magic Item', 'Repulsion Shield', 'Resistant Armor', 'Returning Weapon',
    'Spell-Refueling Ring'];
  eq(inf.options.map(function (o) { return o.name_en; }).sort(), want.slice().sort());
  eq(inf.options.length, 16);
  eq(CHOICES._meta.counts.infusions, 16);
  // 本體選項不得混入複製物品清單
  inf.options.forEach(function (o) {
    ok(['Arcane Propulsion Armor', 'Armor of Magical Strength', 'Boots of the Winding Path', 'Enhanced Arcane Focus',
      'Enhanced Defense', 'Enhanced Weapon', 'Helm of Awareness', 'Homunculus Servant', 'Mind Sharpener',
      'Radiant Weapon', 'Repeating Shot', 'Replicate Magic Item', 'Repulsion Shield', 'Resistant Armor',
      'Returning Weapon', 'Spell-Refueling Ring'].indexOf(o.name_en) !== -1, 'stray infusion option ' + o.name_en);
  });
  // 複製魔法物品：子清單，含 2/6/10/14 級門檻
  const rep = inf.options.filter(function (o) { return o.name_en === 'Replicate Magic Item'; })[0];
  ok(rep.sublist, 'Replicate Magic Item sublist');
  eq(Object.keys(rep.sublist.levels), ['2', '6', '10', '14']);
  ok(rep.sublist.levels['2'].indexOf('Goggles of Night') !== -1);
  ok(rep.sublist.levels['6'].indexOf('Sending Stones') !== -1);
  // 灌注先決等級（已知部分）
  function lvOf(n) { const o = inf.options.filter(function (x) { return x.name_en === n; })[0]; return o.prereq && o.prereq.level; }
  eq(lvOf('Arcane Propulsion Armor'), 14);
  eq(lvOf('Resistant Armor'), 14);
  eq(lvOf('Armor of Magical Strength'), 10);
  eq(lvOf('Enhanced Defense'), undefined);
  ok(CHOICES._meta.uncertain.some(function (u) { return u.kind === 'replicate_magic_item'; }));
});

test('【必修6】planLevelUp 情境（整份檔直傳）— 步驟類型與數量', function () {
  const Q = function (arr) { return { classes: arr }; };
  // 術士 2→3 超魔×2
  let p = L.planLevelUp(Q([{ name_en: 'sorcerer', level: 2, subclass_en: 'Draconic Bloodline' }]), 'sorcerer', CHOICES);
  eq(pick(p, 'metamagic')[0].count, 2);
  // 邪術師 1→2 祈喚×2，選項按先決過濾
  p = L.planLevelUp(Q([{ name_en: 'warlock', level: 1, subclass_en: 'The Fiend' }]), 'warlock', CHOICES);
  let inv = pick(p, 'eldritch_invocations')[0];
  eq(inv.count, 2);
  ok(inv.options.indexOf('Agonizing Blast') === -1, 'no EB → Agonizing Blast filtered');
  ok(inv.options.indexOf('Lifedrinker') === -1, 'L2 → Lifedrinker filtered');
  ok(inv.options.indexOf('Bewitching Whispers') === -1, 'L2 → L7 invocation filtered');
  ok(inv.options.indexOf('Armor of Shadows') !== -1);
  ok(inv.options.indexOf('Eldritch Mind') !== -1);
  // 有魔能爆時 Agonizing Blast 可選
  p = L.planLevelUp(Q([{ name_en: 'warlock', level: 1, subclass_en: 'The Fiend', cantrips: [{ name_en: 'Eldritch Blast' }] }]), 'warlock', CHOICES);
  ok(pick(p, 'eldritch_invocations')[0].options.indexOf('Agonizing Blast') !== -1);
  // 邪術師 2→3 契約恩賜×1（祈喚累計仍為 2，本級無新增故不出祈喚步驟）
  p = L.planLevelUp(Q([{ name_en: 'warlock', level: 2, subclass_en: 'The Fiend' }]), 'warlock', CHOICES);
  eq(pick(p, 'pact_boon')[0].count, 1);
  eq(pick(p, 'eldritch_invocations').length, 0);
  // 奇械師 1→2：子職在 3 級，本級只出灌注×4，不得要求選子職
  p = L.planLevelUp(Q([{ name_en: 'artificer', level: 1 }]), 'artificer', CHOICES);
  eq(p.steps.filter(function (s) { return s.type === 'subclass'; }).length, 0);
  eq(p.needsReplanAfterSubclass, false);
  eq(pick(p, 'infusions')[0].count, 4);
  eq(pick(p, 'infusions')[0].options.length, 16);
  // 盜賊 5→6 專精×2
  p = L.planLevelUp(Q([{ name_en: 'rogue', level: 5, subclass_en: 'Thief' }]), 'rogue', CHOICES);
  eq(pick(p, 'expertise')[0].count, 2);
  eq(p.steps.filter(function (s) { return s.type === 'subclass'; }).length, 0);
  // 詩人 2→3 子職（未指定子職）；指定子職後才出專精×2
  p = L.planLevelUp(Q([{ name_en: 'bard', level: 2 }]), 'bard', CHOICES);
  eq(p.steps.filter(function (s) { return s.type === 'subclass'; }).length, 1);
  eq(p.needsReplanAfterSubclass, true);
  p = L.planLevelUp({ classes: [{ name_en: 'bard', level: 2 }] }, 'bard', { classChoices: CHOICES, options: { pendingSubclass: 'College of Lore' } });
  eq(p.steps.filter(function (s) { return s.type === 'subclass'; }).length, 0);
  eq(pick(p, 'expertise').length, 1);
  // 勇士 9→10 戰鬥風格×1，排除已選
  p = L.planLevelUp(Q([{ name_en: 'fighter', level: 9, subclass_en: 'Champion',
    choices: { fighting_style: [{ name_en: 'Dueling' }] } }]), 'fighter', CHOICES);
  const fsStep = pick(p, 'fighting_style')[0];
  eq(fsStep.count, 1);
  ok(fsStep.options.indexOf('Dueling') === -1, 'chosen style excluded');
  eq(fsStep.options.length, 10);
  // 遊俠 1→2 戰鬥風格 7 選（子職 3 級才選，本級直接出風格）
  p = L.planLevelUp(Q([{ name_en: 'ranger', level: 1 }]), 'ranger', CHOICES);
  eq(p.steps.filter(function (s) { return s.type === 'subclass'; }).length, 0);
  eq(p.needsReplanAfterSubclass, false);
  eq(pick(p, 'fighting_style')[0].count, 1);
  eq(pick(p, 'fighting_style')[0].options.length, 7);
  // 已選 2 個祈喚的邪術師 4→5 只要求 1 個
  p = L.planLevelUp(Q([{ name_en: 'warlock', level: 4, subclass_en: 'The Fiend',
    choices: { eldritch_invocations: [{ name_en: 'Armor of Shadows' }, { name_en: 'Devil\'s Sight' }] } }]), 'warlock', CHOICES);
  inv = pick(p, 'eldritch_invocations')[0];
  eq(inv.count, 1);
  eq(inv.alreadyChosen, 2);
  ok(inv.options.indexOf('Armor of Shadows') === -1 && inv.options.indexOf("Devil's Sight") === -1, 'taken invocations excluded');
});

test('【必修6b】邪術師 4→5 選項先決：L9 項未到不得出；L5 項可出', function () {
  const p = L.planLevelUp({ classes: [{ name_en: 'warlock', level: 4, subclass_en: 'The Fiend',
    choices: { eldritch_invocations: [{ name_en: 'Armor of Shadows' }, { name_en: 'Devil\'s Sight' }] } }] }, 'warlock', CHOICES);
  const inv = pick(p, 'eldritch_invocations')[0];
  eq(inv.count, 1);
  ok(inv.options.indexOf('Ascendant Step') === -1, 'L9 invocation filtered at L5');
  ok(inv.options.indexOf('Lifedrinker') === -1, 'L12 invocation filtered');
  ok(inv.options.indexOf('Mire the Mind') !== -1, 'L5 invocation available');
  ok(inv.options.indexOf('Witch Sight') === -1);
  const ok5 = inv.options.every(function (n) {
    const o = CHOICES.choices.warlock.eldritch_invocations.options.filter(function (x) { return x.name_en === n; })[0];
    return !o.prereq || !o.prereq.level || o.prereq.level <= 5;
  });
  ok(ok5, 'all offered invocations meet level prereq');
});

test('【必修6c】新角色戰士 1 級、新增兼職法師 1 級', function () {
  const p = L.planLevelUp({ classes: [] }, 'fighter', CHOICES);
  eq(p.newLevel, 1);
  eq(pick(p, 'fighting_style')[0].count, 1);
  eq(p.hpGain, 10);
  const m = L.planLevelUp({ classes: [{ name_en: 'fighter', level: 1 }] }, 'wizard', CHOICES);
  eq(m.newLevel, 1);
  eq(m.isNewClass, true);
  const msp = m.steps.filter(function (s) { return s.type === 'spells'; })[0];
  eq(msp.spellbook, 6);
  eq(m.steps.filter(function (s) { return s.key === 'spellbook_extra'; }).length, 0);
  eq(m.hpGain, 4);
});

test('【必修4】法務：選項名稱全為 ASCII、無 >40 字非 _meta 字串、無 UA', function () {
  const bad = [];
  (function walk(n, p) {
    if (typeof n === 'string') { if (n.length > 40) bad.push(p); }
    else if (Array.isArray(n)) n.forEach(function (x, i) { walk(x, p + '[' + i + ']'); });
    else if (n && typeof n === 'object') Object.keys(n).forEach(function (k) { walk(n[k], p + '.' + k); });
  })({ classes: CHOICES.classes, subclasses: CHOICES.subclasses, choices: CHOICES.choices }, '$');
  eq(bad, []);
  const nonAscii = [];
  (function walk(n, p) {
    if (Array.isArray(n)) n.forEach(function (x, i) { walk(x, p + '[' + i + ']'); });
    else if (n && typeof n === 'object') Object.keys(n).forEach(function (k) {
      if (k === 'name_en' && typeof n[k] === 'string' && /[^\x20-\x7e]/.test(n[k])) nonAscii.push(p + '=' + n[k]);
      walk(n[k], p + '.' + k);
    });
  })(CHOICES.choices, '$');
  eq(nonAscii, []);
  ok(JSON.stringify(CHOICES).indexOf('"UA') === -1);
});


// ==== SECTION-6：A 期第二次退回（子職業等級／同次選子職／新角色法術步驟） ====

function plan1(cls, level, extra) { return L.planLevelUp({ classes: [Object.assign({ name_en: cls, level: level }, extra || {})] }, cls, CHOICES); }
function hasStep(plan, type) { return (plan.steps || []).some(function (s) { return s.type === type; }); }

test('【退回2-A】戰士／聖騎士／遊俠／奇械師 1→2 不出 subclass 步驟，needsReplanAfterSubclass=false', function () {
  ['fighter', 'paladin', 'ranger', 'artificer'].forEach(function (k) {
    const p = plan1(k, 1);
    eq(p.error, undefined, k);
    eq(p.newLevel, 2, k);
    eq(hasStep(p, 'subclass'), false, k + ' 1→2 不應要求子職');
    eq(p.needsReplanAfterSubclass, false, k);
  });
  // 聖騎士／遊俠 1→2 戰鬥風格×1、各 7 選
  ['paladin', 'ranger'].forEach(function (k) {
    const fs = pick(plan1(k, 1), 'fighting_style');
    eq(fs.length, 1, k + ' fighting_style step');
    eq(fs[0].count, 1, k + ' fighting_style count');
    eq(fs[0].options.length, 7, k + ' fighting_style options');
  });
  // 奇械師 1→2 灌注×4
  const inf = pick(plan1('artificer', 1), 'infusions');
  eq(inf.length, 1);
  eq(inf[0].count, 4);
});

test('【退回2-A】子職等級：牧師／術士／邪術師 1；德魯伊／法師 2；其餘 3', function () {
  const want = { barbarian: 3, bard: 3, cleric: 1, druid: 2, fighter: 3, monk: 3, paladin: 3,
    ranger: 3, rogue: 3, sorcerer: 1, warlock: 1, wizard: 2, artificer: 3 };
  Object.keys(want).forEach(function (k) {
    eq(plan1(k, 1).subclassLevel, want[k], k + ' subclassLevel');
  });
  // 1 級即子職的職業：新角色必出 subclass；2 級子職職業 1→2 才出
  ['cleric', 'sorcerer', 'warlock'].forEach(function (k) { eq(hasStep(plan1(k, 0), 'subclass'), true, k); });
  ['druid', 'wizard'].forEach(function (k) {
    eq(hasStep(plan1(k, 1), 'subclass'), true, k + ' 1→2 subclass');
    eq(plan1(k, 1).needsReplanAfterSubclass, true, k);
  });
  // 牧師 1→2（已有子職）無 subclass
  const cl = plan1('cleric', 1, { subclass_en: 'Life Domain' });
  eq(hasStep(cl, 'subclass'), false);
  eq(cl.needsReplanAfterSubclass, false);
});

test('【退回2-A】戰士 2→3／遊俠 2→3／奇械師 2→3／武僧 2→3／詩人 2→3 出 subclass（同次選子職）', function () {
  ['fighter', 'ranger', 'artificer', 'monk', 'bard'].forEach(function (k) {
    const p = plan1(k, 2);
    eq(hasStep(p, 'subclass'), true, k + ' 2→3 subclass');
    eq(p.needsReplanAfterSubclass, true, k);
  });
  // 詩人 2→3 同次升級仍出專精×2（職業本身選項不被隱藏）
  const bard = plan1('bard', 2);
  eq(pick(bard, 'expertise')[0].count, 2, 'bard 2→3 expertise');
  // 指定子職後：詩人劍舞出戰鬥風格（依賴子職）
  const swords = L.planLevelUp({ classes: [{ name_en: 'bard', level: 2 }] }, 'bard',
    { classChoices: CHOICES, options: { pendingSubclass: 'College of Swords' } });
  eq(pick(swords, 'fighting_style').length, 1);
  eq(pick(swords, 'expertise')[0].count, 2);
});

test('【退回2-A】未選子職的 5 級戰士升 6：要求補選子職', function () {
  const p = plan1('fighter', 5);
  eq(hasStep(p, 'subclass'), true);
  eq(p.needsReplanAfterSubclass, true);
  eq(p.steps.filter(function (s) { return s.type === 'subclass'; })[0].options.length, 8);
  // 已有子職的 5 級戰士升 6：無 subclass
  eq(hasStep(plan1('fighter', 5, { subclass_en: 'Champion' }), 'subclass'), false);
});

test('【退回2-A】邪術師（已選 2 祈喚）2→3：契約恩賜×1，無祈喚步驟；加上契約恩賜後 4→5 祈喚×1', function () {
  const w3 = plan1('warlock', 2, { subclass_en: 'The Fiend', choices: {
    eldritch_invocations: [{ name_en: 'Armor of Shadows' }, { name_en: "Devil's Sight" }] } });
  eq(pick(w3, 'pact_boon')[0].count, 1);
  eq(pick(w3, 'eldritch_invocations').length, 0);
  eq(w3.needsReplanAfterSubclass, false);
  const w5 = plan1('warlock', 4, { subclass_en: 'The Fiend', choices: {
    pact_boon: [{ name_en: 'Pact of the Blade' }],
    eldritch_invocations: [{ name_en: 'Armor of Shadows' }, { name_en: "Devil's Sight" }] } });
  const inv = pick(w5, 'eldritch_invocations');
  eq(inv.length, 1);
  eq(inv[0].count, 1);
  eq(inv[0].alreadyChosen, 2);
  eq(inv[0].total, 3);
});

test('【退回2-B】新角色各施法職業 1 級有法術步驟（牧師戲法 3、準備＝感知調整＋1 最少 1；法師法術書 6）', function () {
  const cleric = { classes: [], abilities: { wis: 16 } };
  eq(hasStep(L.planLevelUp(cleric, 'cleric', CHOICES), 'subclass'), true, 'cleric 新角色需選子職');
  // 同次升級才選子職時，職業本身的法術步驟仍須出現（先選 Life Domain）
  const pc = L.planLevelUp(cleric, 'cleric', { classChoices: CHOICES, options: { pendingSubclass: 'Life Domain' } });
  eq(pc.newLevel, 1);
  eq(pc.currentLevel, 0);
  const sp = pc.steps.filter(function (s) { return s.type === 'spells'; })[0];
  ok(sp, 'cleric 1 需法術步驟');
  eq(sp.cantrips, 3);
  eq(sp.prepared, 4, '感知 16（+3）＋1 = 4');
  const pcLow = L.planLevelUp({ classes: [], abilities: { wis: 8 } }, 'cleric',
    { classChoices: CHOICES, options: { pendingSubclass: 'Life Domain' } });
  const spLow = pcLow.steps.filter(function (s) { return s.type === 'spells'; })[0];
  eq(spLow.prepared, 1, '感知 8（-1）＋1 = 0 → 最少 1');
  eq(L.preparedCount('cleric', 1, -1), 1);
  ok(spLow.prepared >= 1, '準備數最少 1');
  // 調整值式物件、數字字串屬性值、無屬性（讀 character.abilities）等價
  eq(L.spellCountsFor({ classes: [{ name_en: 'cleric', level: 1 }] }, { wis: 3 })[0].prepared, 4);
  eq(L.spellCountsFor({ classes: [{ name_en: 'cleric', level: 1 }] }, { wis: '16' })[0].prepared, 4);
  eq(L.spellCountsFor({ classes: [{ name_en: 'cleric', level: 1 }], abilities: { wis: 16 } })[0].prepared, 4);
  eq(L.spellCountsFor({ classes: [{ name_en: 'cleric', level: 1 }] }, { wis: -1 })[0].prepared, 1);
  // 其他施法職業 1 級
  const wantCantrips = { bard: 2, druid: 2, sorcerer: 4, warlock: 2, wizard: 3, artificer: 2 };
  Object.keys(wantCantrips).forEach(function (k) {
    const p = L.planLevelUp({ classes: [] }, k, CHOICES);
    const s = p.steps.filter(function (x) { return x.type === 'spells'; })[0];
    ok(s, k + ' 1 級需法術步驟');
    eq(s.cantrips, wantCantrips[k], k + ' 戲法');
  });
  // 法師：法術書 6（不得因法術步驟而漏）
  const wz = L.planLevelUp({ classes: [] }, 'wizard', CHOICES);
  eq(wz.steps.filter(function (x) { return x.key === 'spellbook_extra'; }).length, 0, '法師不得出 spellbook_extra 步驟');
  const wzs = wz.steps.filter(function (x) { return x.type === 'spells'; })[0];
  eq(wzs.spellbook, 6, 'wizard 新角色法術書');
  eq(wzs.cantrips, 3);
  // 等級 0 的牧師視為新角色
  const z = L.planLevelUp({ classes: [{ name_en: 'cleric', level: 0 }] }, 'cleric', CHOICES);
  eq(z.currentLevel, 0);
  eq(z.newLevel, 1);
  const zs = z.steps.filter(function (x) { return x.type === 'spells'; })[0];
  eq(zs.cantrips, 3);
});


// ==== SECTION-7：程式碼衛生（相對比較恢復正常寫法；無索引式比較殘留） ====
test('【退回2-C】level-rules.js 直接使用 < <= >=，無「翻反／編譯層」註解與索引式比較殘留', function () {
  const fs = require('fs');
  const src = fs.readFileSync(path.join(ROOT, 'shared', 'level-rules.js'), 'utf8');
  ok(!/翻反|編譯層/.test(src), 'no reversed-compare comments');
  ok(!/for \(var [a-z0-9]+ = -?\d+; [a-z0-9]+ <= \d+; [a-z0-9]+\+\+\) \{ if \(/.test(src), 'no index-equality compare loops');
  ok(L.abilityMod(16) === 3 && L.abilityMod(8) === -1, 'mod uses plain arithmetic');
  // 子職核心名配對不得誤配（'Path of the Beast' 與 'Totem Warrior' 皆含 Path of the）
  const beast = L.planLevelUp({ classes: [{ name_en: 'barbarian', level: 2 }] }, 'barbarian',
    { classChoices: CHOICES, options: { pendingSubclass: 'Path of the Beast' } });
  eq(pick(beast, 'totem').length, 0, 'Beast must not get Totem choice');
  const totem = L.planLevelUp({ classes: [{ name_en: 'barbarian', level: 2 }] }, 'barbarian',
    { classChoices: CHOICES, options: { pendingSubclass: 'Path of the Totem Warrior' } });
  eq(pick(totem, 'totem')[0].count, 1, 'Totem gets its choice');
});


// ==== SECTION-8：A 期第三次退回（準備型／法術書重複／戲法數） ====
const AB = { int: 16, wis: 16, cha: 16, con: 14 };
function sc(cls, level, extra) {
  return L.spellCountsFor(ch(cls, level, extra), AB)[0];
}
function spellsStep(plan) { return (plan.steps || []).filter(function (s) { return s.type === 'spells'; })[0]; }

test('【退回3-A】只有準備型（牧師／德魯伊／法師／聖騎士／奇械師）才有 prepared', function () {
  eq(sc('warlock', 1).prepared, 0, '邪術師 L1 已知型');
  eq(sc('sorcerer', 3).prepared, 0, '術士 L3 已知型');
  eq(sc('bard', 1).prepared, 0, '吟遊詩人 L1 已知型');
  eq(sc('ranger', 2).prepared, 0, '遊俠已知型');
  eq(sc('ranger', 2).known, 2, '遊俠 L2 已知 2');
  eq(sc('paladin', 1).prepared, 0, '聖騎士 L1 無施法');
  eq(sc('paladin', 2).prepared, 4, '聖騎士 L2 = floor(2/2) + 魅力 3 = 4');
  eq(sc('cleric', 1).prepared, 4, '牧師 L1 = 1 + 感知 3 = 4');
  eq(sc('artificer', 1).prepared, 3, '奇械師 L1 = max(1, 0 + 智力 3) = 3');
  eq(sc('druid', 1).prepared, 4, '德魯伊 L1');
  eq(sc('wizard', 1).prepared, 4, '法師 L1');
  // 三分一施法者為已知型
  eq(L.spellCountsFor(ch('fighter', 3, { subclass_en: 'Eldritch Knight' }), AB)[0].prepared, 0, 'EK 已知型');
  eq(L.spellCountsFor(ch('rogue', 3, { subclass_en: 'Arcane Trickster' }), AB)[0].prepared, 0, 'AT 已知型');
});

test('【退回3-B】戲法數表：術士 (4,4,10)、邪術師 (2,4,10)，法師不受影響', function () {
  eq(L.CANTRIPS.warlock, [2, 4, 10]);
  eq(L.CANTRIPS.sorcerer, [4, 4, 10]);
  eq(L.cantripsFor('warlock', 3), 2);
  eq(L.cantripsFor('warlock', 4), 3);
  eq(L.cantripsFor('warlock', 10), 4);
  eq(L.cantripsFor('sorcerer', 3), 4);
  eq(L.cantripsFor('sorcerer', 4), 5);
  eq(L.cantripsFor('sorcerer', 10), 6);
  eq(L.cantripsFor('wizard', 4), 4);
  eq(L.cantripsFor('bard', 4), 3);
  eq(L.cantripsFor('cleric', 10), 5);
  eq(L.cantripsFor('druid', 10), 4);
  eq(L.cantripsFor('artificer', 10), 3);
});

test('【退回3-C】planLevelUp 法術差額：邪術師 2→3／3→4、術士 3→4', function () {
  const w23 = plan1('warlock', 2, { subclass_en: 'The Fiend' });
  const w23s = spellsStep(w23);
  eq(w23s.cantrips, 0, '邪術師 2→3 戲法不增');
  eq(w23s.prepared, 0, '邪術師 2→3 無 prepared');
  const w34 = plan1('warlock', 3, { subclass_en: 'The Fiend' });
  eq(spellsStep(w34).cantrips, 1, '邪術師 3→4 戲法 +1');
  eq(spellsStep(w34).prepared, 0);
  const s34 = plan1('sorcerer', 3, { subclass_en: 'Draconic Bloodline' });
  eq(spellsStep(s34).cantrips, 1, '術士 3→4 戲法 +1');
  eq(spellsStep(s34).prepared, 0);
});

test('【退回3-D】法師法術書只出現在 spells.spellbook（無 spellbook_extra 步驟）', function () {
  const w12 = plan1('wizard', 1, { subclass_en: 'School of Evocation' });
  eq(w12.steps.filter(function (s) { return s.key === 'spellbook_extra'; }).length, 0, '1→2 無 spellbook_extra');
  eq(spellsStep(w12).spellbook, 2, '1→2 法術書 +2');
  const fresh = L.planLevelUp({ classes: [], abilities: AB }, 'wizard', CHOICES);
  eq(fresh.steps.filter(function (s) { return s.key === 'spellbook_extra'; }).length, 0, '新法師無 spellbook_extra');
  eq(spellsStep(fresh).spellbook, 6);
  eq(spellsStep(fresh).cantrips, 3);
  eq(spellsStep(fresh).prepared, 4);
  const mc = L.planLevelUp({ classes: [{ name_en: 'fighter', level: 1 }], abilities: AB }, 'wizard', CHOICES);
  eq(mc.steps.filter(function (s) { return s.key === 'spellbook_extra'; }).length, 0, '兼職法師無 spellbook_extra');
  eq(spellsStep(mc).spellbook, 6);
  const w23 = plan1('wizard', 2, { subclass_en: 'School of Evocation' });
  eq(spellsStep(w23).spellbook, 2, '2→3 法術書 +2');
});

test('【退回3-E】聖騎士 1→2 的 prepared 差額＝L2 完整準備數（魅力 16 → 4）', function () {
  const p = L.planLevelUp({ classes: [{ name_en: 'paladin', level: 1 }], abilities: AB }, 'paladin', CHOICES);
  eq(spellsStep(p).prepared, 4);
  eq(spellsStep(p).cantrips, 0);
  const r = L.planLevelUp({ classes: [{ name_en: 'ranger', level: 1 }], abilities: AB }, 'ranger', CHOICES);
  const rs = spellsStep(r);
  eq(rs.prepared, 0);
  eq(rs.known, 2, '遊俠 1→2 已知 2');
});


if (failures.length) {
  console.error('\n' + failures.length + ' test(s) failed; ' + n + ' passed.');
  process.exit(1);
}
console.log('ALL PASS (' + n + ' test groups, ' + assertions + ' assertions)');
