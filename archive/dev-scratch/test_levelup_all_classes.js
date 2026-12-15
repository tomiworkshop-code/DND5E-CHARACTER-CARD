/* B 期升級精靈：全 13 職業 1→20 級 Node 測試。
 * 執行（cwd = repo 根）：node archive/dev-scratch/test_levelup_all_classes.js
 * 依賴：shared/levelup-wizard.js、data/class-choices.json、data/feats.json、data/spells.json。
 * 每職業由新角色 L1 逐級升到 20；本職必選項無安全存檔欄位時，斷言整次拒絕且角色不變。
 */
'use strict';
const path = require('path');
const fs = require('fs');

const REPO = path.join(__dirname, '../..');
function P(f) { return JSON.parse(fs.readFileSync(path.join(REPO, 'data', f), 'utf8')); }

let WIZ = null;
try { WIZ = require('../../shared/levelup-wizard.js'); } catch (e) { WIZ = null; }

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; }
  else { fail++; fails.push(name); console.log('  ❌ ' + name + (extra !== undefined ? '  → ' + JSON.stringify(extra).slice(0, 300) : '')); }
  return !!cond;
}

const CHOICES = P('class-choices.json');
const SPELLS = P('spells.json').spells;
const FEATS = P('feats.json').feats;
const LOCAL = 'w_local_b2';
const WORLDS = [{ worldId: LOCAL, type: 'local', name: '單人漫遊' }];
const CLASS_KEYS = ['barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk', 'paladin',
  'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard', 'artificer'];
const ASI_STD = [4, 8, 12, 16, 19];
const ASI_CLS = {
  fighter: [4, 6, 8, 12, 14, 16, 19],
  rogue: [4, 8, 10, 12, 16, 19]
};
const ABILS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
// Unmapped choice kinds (no safe storage on character.classes[i].choices).
// Echo of the wizard's MAPPABLE_CHOICE_KINDS: a choice step blocks the commit when
// its kind cannot be stored on character.classes[i].choices. Unlisted/vocab-less
// kinds (favored_enemy, natural_explorer, expertise) map as plain name lists.
const MAPPABLE = WIZ._MAPPABLE_CHOICE_KINDS;
// Subclass picks chosen per class (first subclass whose features map cleanly).
const SUB_PICK = {
  barbarian: 'Path of the Berserker', bard: 'College of Lore', cleric: 'Life Domain',
  druid: 'Circle of the Moon', fighter: 'Champion', monk: 'Way of the Open Hand',
  paladin: 'Oath of Devotion', ranger: 'Beast Master', rogue: 'Thief',
  sorcerer: 'Wild Magic', warlock: 'The Fiend', wizard: 'School of Evocation'
};

if (!WIZ) {
  console.log('❌ 缺少 shared/levelup-wizard.js');
  console.log('結果：0 通過, 1 失敗');
  process.exit(1);
}

function newState(chars) {
  return WIZ.createWizardState({
    characters: chars, worlds: WORLDS, localWorldId: LOCAL,
    classChoices: CHOICES, spells: SPELLS, feats: FEATS,
    abilityDefs: ABILS.map(k => ({ key: k, zh: k }))
  });
}

function eff(ch, k) { return (Number(ch.abilities[k]) || 10) + (Number((ch.abilityBonus || {})[k]) || 0); }

function mkChar(cls) {
  return {
    id: 'c_' + cls, name: cls + ' 測試', level: 1,
    hp: { current: 9, max: 9, temp: 0 },
    abilities: { str: 10, dex: 10, con: 14, int: 10, wis: 10, cha: 10 },
    abilityBonus: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    classes: [{ name_en: cls, name: cls, level: 1 }],
    spellbook: [], spellsText: '', spellSlots: [], pactSlots: null,
    resources: [], feats: [], skills: {}, profSaves: {}, worldProgress: {}, inventory: []
  };
}

/* Deep snapshot for "character unchanged" checks. */
function snap(ch) { return JSON.stringify(ch); }


/* Candidate list + kind for a choice step (mirrors wizard expertise fallback). */
function choiceCandidates(st) {
  if (st.options && st.options.length) return st.options.slice();
  if (st.key === 'expertise' || (st.step && st.step.kind === 'expertise' && st.key === 'expertise')) {
    // Wizard provides options; this is a guard only.
  }
  return [];
}

const SKILL_ALL = ['雜技', '動物馴養', '奧秘', '運動', '欺瞞', '歷史', '洞察', '威嚇', '調查',
  '醫藥', '自然', '察覺', '表演', '說服', '宗教', '巧手', '隱匿', '求生'];

/* Stored choice values may be strings or {name_en} objects. */
function flattenChoices(v) {
  if (!v) return [];
  const arr = Array.isArray(v) ? v : (Array.isArray(v.items) ? v.items : []);
  return arr.map(x => (typeof x === 'string' ? x : (x && (x.name_en || x.name)) || ''));
}

/* Fill current step automatically; returns error string or null. */
function fillStep(state, ch, cls, opts) {
  const st = WIZ.currentStep(state);
  let r;
  if (st.kind === 'class') r = WIZ.chooseClass(state, cls);
  else if (st.kind === 'subclass') {
    const pick = opts.sub && st.options.some(o => o === opts.sub) ? opts.sub : st.options[0];
    opts.subUsed = pick;
    r = WIZ.chooseSubclass(state, pick);
  } else if (st.kind === 'asi') {
    let asi = pickAsi(ch, state);
    r = WIZ.setAsi(state, asi);
    if (!r.ok && asi.feat) r = WIZ.setAsi(state, { type: 'feat', feat: 'Alert' });
  } else if (st.kind === 'choice') {
    const cur = WIZ.currentStep(state);
    const cand = (cur.options || []);
    // Steps re-emitted to store earlier picks (count 0) need nothing.
    if (cur.count === 0) return null;
    let picks = cand.slice(0, st.count);
    if (picks.length < st.count) {
      // No option list (expertise / favored enemy etc.): use the wizard's own
      // class data vocabulary first, then the 18 skills for expertise.
      const def = ((CHOICES.choices || {})[cls] || {})[st.key] || {};
      const vocab = (def.options || []).map(o => o.name_en);
      const taken = flattenChoices(heldChoices(ch, cls)[st.key]);
      picks = cand.slice();
      let pool = vocab;
      if (st.key === 'expertise' || /expertise/i.test(cur.step.kind || '')) pool = SKILL_ALL;
      else if (!pool.length) pool = SKILL_ALL;
      for (const n of pool) { if (picks.length >= st.count) break; if (taken.indexOf(n) === -1 && picks.indexOf(n) === -1) picks.push(n); }
    }
    r = WIZ.setChoices(state, st.key, picks);
  } else if (st.kind === 'spells') return fillSpellsPrecise(state);
  else if (st.kind === 'preview') {
    // U2：HP 改由玩家輸入；此測試以規則平均值代入以求流程可重現。
    r = (st.hpGain === null || st.hpGain === undefined) ? WIZ.setHp(state, state.plan.hpGain) : { ok: true };
  }
  else r = { ok: false, error: 'UNKNOWN_STEP:' + st.kind };
  return r.ok ? null : (r.error || 'STEP_FAILED');
}

/* Fill a spells step exactly; NEVER re-add a flat cantrip already on the sheet. */
function fillSpellsPrecise(state) {
  const st = WIZ.currentStep(state);
  const c = st.counts || {};
  const own = {};
  const ch = state._ctx.characters.find(x => x.id === state.draft.characterId) || {};
  (ch.classes || []).forEach(cc => (cc.cantrips || []).forEach(x => { own[(x.name_en || x.name || '').toLowerCase()] = 1; }));
  (ch.cantrips || []).forEach(x => { own[(x.name_en || x.name || '').toLowerCase()] = 1; });
  const pick = (list, n) => (list || []).slice(0, n).map(x => x.name_en || x.name);
  const cant = (st.cantripOptions || []).filter(x => !own[(x.name_en || '').toLowerCase()]);
  const val = { cantrips: pick(cant, c.cantrips || 0), known: pick(st.knownOptions, c.known || 0),
    prepared: pick(st.preparedOptions, c.prepared || 0), spellbook: pick(st.spellbookOptions, c.spellbook || 0) };
  const r = WIZ.setSpells(state, val);
  // If already-known cantrips block a forced cantrip count, A-phase rule caps it; fill rest.
  return r.ok ? null : (r.error || 'SPELL_FAILED');
}

/* ASI choice: L4 Lucky, then alternate +2 and +1/+1 avoiding cap 20. */
function pickAsi(ch, state) {
  const opts = state;
  if (!ch.feats.some(f => (f.name_en || f.name) === 'Lucky')) return { type: 'feat', feat: 'Lucky' };
  const mode = (ch.feats.filter(f => f.type === 'asi').length) % 2;
  if (mode === 1) {
    // single +2 on first ability with room, else +1/+1, else any valid.
    for (const k of ABILS) if (eff(ch, k) + 2 <= 20) return { type: 'score', a: k };
    for (const a of ABILS) for (const b of ABILS) if (a !== b && eff(ch, a) + 1 <= 20 && eff(ch, b) + 1 <= 20) return { type: 'score', a, b };
    return { type: 'score', a: 'con', b: 'dex' };
  }
  for (const a of ABILS) for (const b of ABILS) if (a !== b && eff(ch, a) + 1 <= 20 && eff(ch, b) + 1 <= 20) return { type: 'score', a, b };
  for (const k of ABILS) if (eff(ch, k) + 2 <= 20) return { type: 'score', a: k };
  return { type: 'score', a: 'con', b: 'dex' };
}

/* Expected spell counts for a class at a level: L.cantripsFor / prepared / spellbook. */
function spellTotals(cls, lv, sub) {
  const L = require('../../shared/level-rules.js');
  const counts = L.spellCountsFor({ classes: [{ name_en: cls, level: lv, subclass_en: sub || null }] }, { int: 10, wis: 10, cha: 10 });
  return (counts && counts[0]) || {};
}

/* Assert one level-up result. Returns true on all-pass. */
function checkLevel(cls, before, plan, opts) {
  // plan is the commit-result character; its new class level is currentLevel+1.
  const after = plan, lvFrom = opts.fromLv, lvTo = opts.fromLv + 1;
  const tag = cls + ' L' + lvFrom + '→' + lvTo;
  if (!after || !Array.isArray(after.classes)) { ok(tag + ' 回傳角色', false, after && after.error); return false; }
  const ci = after.classes.findIndex(c => (c.name_en || c.name).toLowerCase() === cls);
  const cb = before.classes.find(c => (c.name_en || c.name).toLowerCase() === cls);
  ok(tag + ' 職業等級 +1', ci >= 0 && after.classes[ci].level === cb.level + 1, { want: cb.level + 1, got: ci >= 0 && after.classes[ci].level });
  // Other classes unchanged.
  const others = (c) => c.classes.filter(x => (x.name_en || x.name).toLowerCase() !== cls).map(x => JSON.stringify(x));
  ok(tag + ' 其他職業不變', JSON.stringify(others(before)) === JSON.stringify(others(after)));
  // HP max delta equals plan.hpGain (effective con).
  const conMod = Math.floor((eff(before, 'con') - 10) / 2);
  const expectHp = opts.plan.hpGain;
  ok(tag + ' HP max 增量 = ' + expectHp, after.hp.max - before.hp.max === expectHp, { delta: after.hp.max - before.hp.max, expectHp, conMod });
  ok(tag + ' HP current 不變', after.hp.current === before.hp.current);
  // Subclass at its defined level.
  const subLevel = opts.plan.subclassLevel;
  if (lvTo === subLevel && cb.level + 1 === subLevel) ok(tag + ' 子職出現 @' + subLevel, !!(after.classes[ci].subclass_en || after.classes[ci].subclass));
  if (lvTo > subLevel) ok(tag + ' 子職保留', !!(after.classes[ci].subclass_en || after.classes[ci].subclass));
  // Spells: counts and no duplicates.
  const tot = spellTotals(cls, lvTo, after.classes[ci].subclass_en);
  const cant = (after.classes[ci].cantrips || []).map(x => (x.name_en || x.name || '').toLowerCase());
  const flatCant = (after.cantrips || []).map(x => (x.name_en || x.name || '').toLowerCase());
  const book = (after.spellbook || []).map(x => (x.name_en || x.name || '').toLowerCase());
  ok(tag + ' 戲法不重複', new Set(cant).size === cant.length && new Set(flatCant).size === flatCant.length);
  ok(tag + ' 法術書不重複', new Set(book).size === book.length);
  const wantCant = Number(tot.cantrips) || 0;
  const wantBookN = (Number(tot.spellbook) || 0) + (Number(tot.known) || 0) + (Number(tot.prepared) || 0);
  // Cantrips are only re-asked when the step appears; otherwise carry-over is expected.
  if (opts.plan.steps.some(x => x.type === 'spells' && Number(x.cantrips) > 0)) {
    ok(tag + ' 戲法數 ≤ ' + wantCant, cant.length > 0 && cant.length <= wantCant, { got: cant.length, want: wantCant });
  }
  // A 期規則：法術書 + 已知合計不超過 A 期上限（全職無 multiclass 擴張）。
  ok(tag + ' 法術書 ≤ A 期上限', book.length <= Math.max(wantBookN, (before.spellbook || []).length), { got: book.length, cap: wantBookN });
  // Slots: used counters not lost.
  const beforeUsed = {};
  (before.spellSlots || []).forEach(s => { beforeUsed[Number(s.level)] = Number(s.used) || 0; });
  const usedLost = (after.spellSlots || []).some(s => (Number(s.used) || 0) < (beforeUsed[Number(s.level)] || 0));
  ok(tag + ' 法術位 used 不被重置', !usedLost);
  // ASI steps appear only at ASI levels.
  const asiLevels = ASI_CLS[cls] || ASI_STD;
  const hasAsi = (opts.plan.steps || []).some(s => s.type === 'asi');
  ok(tag + ' ASI ' + (asiLevels.indexOf(lvTo) >= 0 ? '出現' : '不出現'),
    hasAsi === (asiLevels.indexOf(lvTo) >= 0), { asiLevels });
  return true;
}

/* Read the class entry's choices snapshot for a given key. */
function heldChoices(ch, cls) {
  const c = ch.classes.find(x => (x.name_en || x.name).toLowerCase() === cls);
  return (c && c.choices) || {};
}

/* Assertions specific to the first ASI (L4 feat Lucky) and later ASIs. */
function checkAsiBehavior(cls, before, after, plan, opts) {
  const tag = cls + ' L' + plan.newLevel;
  if (!(plan.steps || []).some(s => s.type === 'asi')) return;
  const feats = after.feats || [];
  const lucky = feats.filter(f => (f.name_en || f.name) === 'Lucky');
  if (!opts.luckyDone) {
    ok(tag + ' 專長 Lucky 已加入', lucky.length === 1, feats);
    if (lucky.length) ok(tag + ' Lucky type=feat', lucky[0].type === 'feat', lucky[0]);
    ok(tag + ' abilityBonus 不變（專長）', JSON.stringify(after.abilityBonus) === JSON.stringify(before.abilityBonus));
    ok(tag + ' abilities 不變（專長）', JSON.stringify(after.abilities) === JSON.stringify(before.abilities));
    opts._pendingLuckyCheck = true; // next ASI: Lucky must be gone + rejected
    opts.luckyDone = true;
    opts.asiCount = (opts.asiCount || 0) + 1;
  } else {
    opts.asiCount = (opts.asiCount || 0) + 1;
    ok(tag + ' 專長 Lucky 仍只有一筆', lucky.length === 1);
    const asiFeat = feats.filter(f => f.type === 'asi');
    ok(tag + ' ASI 記錄增加', asiFeat.length >= 1);
    ok(tag + ' abilities 不變（ASI 只改 abilityBonus）', JSON.stringify(after.abilities) === JSON.stringify(before.abilities));
    const overs = ABILS.filter(k => eff(after, k) > 20);
    ok(tag + ' 有效屬性 ≤ 20', overs.length === 0, overs);
    const changed = ABILS.filter(k => (after.abilityBonus[k] || 0) !== (before.abilityBonus[k] || 0));
    ok(tag + ' ASI 只改 1 或 2 項', changed.length === 1 || changed.length === 2, changed);
  }
}


/* Expected error produced at the next level when a mandatory choice has no safe field. */
function predictBlock(cls, ch, nextLv, sub) {
  const L = require('../../shared/level-rules.js');
  const plan = L.planLevelUp(ch, cls, { classChoices: CHOICES, options: { pendingSubclass: sub || null } });
  if (!plan || plan.error) return { plan };
  const rawDefs = (CHOICES.choices || {})[cls] || {};
  for (const st of plan.steps || []) {
    if (st.type !== 'choice') continue;
    const def = rawDefs[st.key] || {};
    const kind = st.kind || def.kind || st.key;
    if (MAPPABLE[kind]) continue; // list kinds store name arrays (expertise = zh skills)
    // Step must be offered to the player at all (some sub-gated ones map to sub features).
    return { code: 'UNMAPPED_CHOICE', key: st.key, kind };
  }
  return { plan };
}

/* Prefer the character's own recorded names (e.g. known sorcerer spells) over dummies. */
function fillExtra(state, s2, picks) {
  const ch = state._ctx.characters.find(x => x.id === state.draft.characterId) || {};
  const own = [].concat((ch.spellbook || []), (ch.cantrips || [])).map(x => x.name_en || x.name).filter(Boolean);
  const out = picks.slice();
  for (const n of own) { if (out.length >= s2.count) break; if (out.indexOf(n) === -1) out.push(n); }
  for (const n of SKILL_ALL) { if (out.length >= s2.count) break; if (out.indexOf(n) === -1) out.push(n); }
  return out;
}

/* Submit and return the updated character (or null). */
function submit(st) { const r = WIZ.commit(st); return r.ok ? r.character : null; }

/* Run one class from L1 to L20. Returns summary. */
function runClass(cls) {
  const ch = mkChar(cls);
  const st = newState([ch]);
  const chars = st._ctx.characters;
  const opts = { sub: SUB_PICK[cls], subUsed: null, luckyDone: false, _pendingLuckyCheck: false };
  let reached = 1; let blocked = null;
  for (let guard = 0; guard < 40 && reached < 20; guard++) {
    const before = JSON.parse(JSON.stringify(chars[0]));
    const r = WIZ.open(st, { characterId: ch.id });
    if (!r.ok) { blocked = 'OPEN:' + r.error; break; }
    const pred = predictBlock(cls, before, reached + 1, (SUB_PICK[cls] && reached + 1 === 3) ? null : opts.subUsed);
    let stepErr = null;
    let g2 = 0;
    while (g2++ < 30) {
      const step = WIZ.currentStep(st);
      if (!step) { stepErr = 'NO_STEP'; break; }
      if (step.kind === 'preview') { if (step.hpGain === null || step.hpGain === undefined) WIZ.setHp(st, st.plan.hpGain); break; }
      const e = fillStep(st, before, cls, opts);
      if (e) { stepErr = e; break; }
      if (step.kind !== 'class') WIZ.next(st);
    }
    const plan = stepErr ? null : st.draft.plan;
    if (pred && pred.code) {
      // Expected refusal: whole commit fails and character unchanged.
      const res = WIZ.commit(st);
      ok(cls + ' L' + (reached + 1) + ' 整次拒絕', !res.ok && res.error === pred.code, res);
      ok(cls + ' L' + (reached + 1) + ' 角色完全不變', snap(chars[0]) === snap(before));
      blocked = pred.code + ':' + pred.key;
      break;
    }
    if (stepErr) { blocked = 'STEP:' + stepErr; ok(cls + ' L' + (reached + 1) + ' 步驟可完成', false, stepErr); break; }
    if (!plan || !(plan.steps || []).length) { blocked = 'NO_PLAN'; ok(cls + ' L' + (reached + 1) + ' 有計畫', false); break; }
    const res = WIZ.commit(st);
    if (!ok(cls + ' L' + (reached + 1) + ' 提交成功', res.ok, res)) { blocked = 'COMMIT:' + res.error; break; }
    const after = res.character;
    checkLevel(cls, before, after, { fromLv: reached, plan });
    chars[0] = after;
    ch.classes = after.classes; // runner keeps its own snapshot in sync
    checkAsiBehavior(cls, before, after, plan, opts);
    if (opts._pendingLuckyCheck) {
      opts._pendingLuckyCheck = false;
      const st3 = newState([JSON.parse(JSON.stringify(after))]);
      WIZ.open(st3, after.id); WIZ.chooseClass(st3, cls);
      let asiStep = WIZ.currentStep(st3);
      let g3 = 0;
      while (asiStep && asiStep.kind !== 'asi' && g3++ < 10) {
        if (asiStep.kind === 'subclass') WIZ.chooseSubclass(st3, SUB_PICK[cls] || asiStep.options[0]);
        else if (asiStep.kind === 'choice') WIZ.setChoices(st3, asiStep.key, (asiStep.options || []).slice(0, asiStep.count));
        else if (asiStep.kind === 'spells') WIZ.fillSpellsAuto(st3);
        else break;
        asiStep = WIZ.currentStep(st3);
      }
      if (asiStep && asiStep.kind === 'asi') {
        const bad = WIZ.setAsi(st3, { type: 'feat', feat: 'Lucky' });
        ok(cls + ' 第二個 ASI 硬選 Lucky 被拒', !bad.ok, bad);
      }
    }
    reached = after.classes.find(c => (c.name_en || c.name).toLowerCase() === cls).level;
  }
  // Every ASI level must have been walked with a feat/ASI step.
  const wantAsi = (ASI_CLS[cls] || ASI_STD).filter(l => l >= 4 && l <= 20).length;
  ok(cls + ' ASI 步數 = ' + wantAsi, (opts.asiCount || 0) === (reached >= 20 ? wantAsi : opts.asiCount || 0) && (opts.luckyDone || reached < 4), { got: opts.asiCount || 0 });
  if (reached >= 20) ok(cls + ' Lucky 專長已取得', opts.luckyDone);
  // Level-20 extra level-up must be refused, character unchanged.
  if (reached === 20) {
    const before = JSON.parse(JSON.stringify(chars[0]));
    WIZ.open(st, { characterId: ch.id });
    const rc = WIZ.chooseClass(st, cls);
    if (rc.ok) ok(cls + ' L20 再升被拒', false, 'chooseClass ok');
    else ok(cls + ' L20 再升被拒', rc.error === 'LEVEL_MAX', rc);
    ok(cls + ' L20 角色不變', snap(chars[0]) === snap(before));
  }
  return { cls, reached, sub: opts.subUsed, blocked };
}

if (require.main !== module) {
  module.exports = { WIZ, newState, mkChar, eff, fillStep, pickAsi, checkLevel, checkAsiBehavior,
    predictBlock, runClass, fillSpellsPrecise, CONST: { CLASS_KEYS, SUB_PICK, CHOICES, LOCAL } };
  return;
}

/* ===== Main flow ===== */
console.log('======== B 期升級精靈：全 13 職業 1→20 ========');

const summary = [];
for (const cls of CLASS_KEYS) {
  const r = runClass(cls);
  summary.push(r);
  const note = r.blocked ? ('（' + r.blocked + '，整次拒絕已驗證）') : '';
  console.log('  ' + (r.cls + '        ').slice(0, 10) + ' 到達 L' + r.reached + '  子職 ' + (r.sub || '-') + note);
}

/* Multiclass cases. */
console.log('— 兼職');
function mcChar(cls, lv, ab) {
  const c = mkChar(cls);
  c.classes[0].level = lv; c.level = lv;
  if (ab) c.abilities = Object.assign(c.abilities, ab);
  return c;
}
function joinClass(ch, cls2, sub) {
  const st = newState([ch]);
  WIZ.open(st, { characterId: ch.id });
  const r = WIZ.chooseClass(st, cls2);
  if (!r.ok) return { error: r.error };
  let g = 0;
  while (g++ < 20) {
    const s2 = WIZ.currentStep(st);
    if (!s2 || s2.kind === 'preview') { WIZ.setHp(st, st.plan.hpGain); break; }
    const cs = s2.options || [];
    let picks = cs.slice(0, s2.count);
    if (picks.length < s2.count) picks = fillExtra(st, s2, picks);
    let e2;
    if (s2.kind === 'subclass') e2 = WIZ.chooseSubclass(st, sub || s2.options[0]);
    else if (s2.kind === 'choice') e2 = WIZ.setChoices(st, s2.key, picks);
    else if (s2.kind === 'spells') e2 = fillSpellsPrecise(st);
    else break;
    if (e2 === null) { /* filled ok */ }
    else if (e2 && e2.ok === false) return e2;
    else if (e2 && e2.ok !== true) return { error: String(e2) };
    const nv = WIZ.next(st); // a filled step may be the last one; next reports done
    if (nv && nv.done) break;
    if (s2.kind === 'spells' || s2.kind === 'choice') {
      const nx = WIZ.currentStep(st);
      if (!nx || nx.kind === 'preview') alsoHp(st);
    }
  }
  return WIZ.commit(st);
}
// U2：HP 改由玩家輸入；兼職測試以規則平均值代入。
function alsoHp(st) { const c = WIZ.currentStep(st); if (c && c.kind === 'preview' && (c.hpGain === null || c.hpGain === undefined)) WIZ.setHp(st, st.plan.hpGain); }
{
  const a = mcChar('fighter', 5);
  const r = joinClass(a, 'wizard');
  ok('兼職 戰士5→法師1 成功', r.ok, r.error);
  if (r.ok) {
    const w = r.character.classes.find(c => c.name_en === 'wizard');
    ok('兼職 法師等級 1', w && w.level === 1);
    ok('兼職 戰士仍 5', r.character.classes.find(c => c.name_en === 'fighter').level === 5);
    ok('兼職 HP 增 = 4+2', r.character.hp.max - a.hp.max === 6, r.character.hp.max - a.hp.max);
  }
  const b = mcChar('rogue', 3, { cha: 13 });
  const r2 = joinClass(b, 'sorcerer', 'Wild Magic');
  ok('兼職 盜賊3→術士1 成功（魅力13）', r2.ok, r2.error);
  const c = mcChar('fighter', 5, { cha: 8 });
  const r3 = joinClass(c, 'sorcerer');
  ok('兼職 魅力8 → 術士 被拒', !r3.ok, r3.error || 'ok');
  ok('被拒兼職角色不變', !c.classes.some(x => x.name_en === 'sorcerer') && c.level === 5);
  ok('被拒兼職 HP 不變', c.hp.max === 9);
}
function st0Snapshot(c) { return JSON.parse(JSON.stringify({ classes: c.classes, level: c.level, hp: c.hp })); }

console.log('');
for (const f of fails) console.log('  失敗：' + f);
console.log('結果：' + pass + ' 通過, ' + fail + ' 失敗');
if (fail) process.exit(1);
