/* shared/levelup-wizard.js
 * Adventurer Book phase B: level-up wizard (pure logic, no DOM/Vue).
 * Depends on shared/level-rules.js. UMD: Node module.exports, browser window.DND5E_LEVELUP_WIZARD.
 * Rules: draft is separate from the character; input objects are never mutated;
 *        commit returns a new character + updateMap, caller persists via existing store path.
 */
(function (global) {
  'use strict';
  var L = (typeof module !== 'undefined' && module.exports) ? require('./level-rules.js')
    : (global.DND5E_LEVEL_RULES || global.LevelRules);

  // Choice kinds that map safely onto character.classes[i].choices[key]; others are refused.
  var MAPPABLE_CHOICE_KINDS = { fighting_style: 1, maneuvers: 1, metamagic: 1,
    eldritch_invocation: 1, eldritch_invocations: 1, invocation: 1, expertise: 1, magical_secrets: 1,
    favored_enemy: 1, natural_explorer: 1, pact_boon: 1, elemental_disciplines: 1 };

  function key(s) { return typeof s === 'string' ? s.trim().toLowerCase() : ''; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clsKey(c) { return key(c && (c.name_en || c.name)); }
  function err(code, extra) {
    var o = { ok: false, error: code };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  function arrOf(s) { return Array.isArray(s) ? s.slice() : []; }

  function totalLevel(ch) {
    if (!ch || !Array.isArray(ch.classes)) return 0;
    return ch.classes.reduce(function (a, c) { return a + (Number(c && c.level) || 0); }, 0);
  }

  function classLabel(choices, k) {
    var d = (choices && choices.classes && choices.classes[k]) || {};
    return { name_en: d.name_en || k, name_zh: d.name_zh || k };
  }
  function subLabel(choices, k, en) {
    var list = (((choices.subclasses || {})[k] || {}).list) || [];
    for (var i = 0; i < list.length; i++) if (list[i].name_en === en) return list[i];
    return { name_en: en, name_zh: en };
  }

  function createWizardState(opts) {
    opts = opts || {};
    var cc = opts.classChoices || {};
    var avail = L.CLASS_KEYS.map(function (k) {
      var lab = classLabel(cc, k);
      return { key: k, name_en: lab.name_en, name_zh: lab.name_zh, held: false, level: 0 };
    });
    return {
      status: 'closed', draft: null, result: null, offlineLog: [], error: null,
      _ctx: {
        characters: opts.characters || [], worlds: opts.worlds || [],
        localWorldId: opts.localWorldId || null, classChoices: cc,
        spells: opts.spells || [], feats: opts.feats || [], abilityDefs: opts.abilityDefs || []
      },
      availableClasses: avail
    };
  }

  function findCharacter(state, id) {
    var list = (state._ctx && state._ctx.characters) || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }
  function worldOf(state, wid) {
    var list = (state._ctx && state._ctx.worlds) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && (list[i].id === wid || list[i].worldId === wid)) return list[i];
    }
    return null;
  }
  function isLocalWorld(state, wid) {
    if (!wid) return false;
    if (wid === state._ctx.localWorldId) return true;
    var w = worldOf(state, wid);
    return !!(w && (w.type === 'local' || w.type === 'solo'));
  }

  function planData(state) {
    return { classChoices: state._ctx.classChoices };
  }

  // Compute plan; pendingSubclass lets same-level options be re-planned after a pick.
  function computePlan(character, className, pendingSubclass) {
    var data = { classChoices: pendingSubclass ? undefined : undefined };
    return L.planLevelUp(character, className, {
      classChoices: data.classChoices,
      options: { pendingSubclass: pendingSubclass || null }
    });
  }

  /** Open the wizard. Re-opening (even same character/world) always starts a fresh draft. */
  function openWizard(state, o) {
    o = o || {};
    var ch = findCharacter(state, o.characterId);
    if (!ch) return err('CHAR_NOT_FOUND');
    var wid = o.worldId || state._ctx.localWorldId;
    // Same character and world already open: keep the draft (UI modal stays put).
    if (state.status === 'open' && state.draft && state.draft.characterId === ch.id && state.draft.worldId === wid) {
      return { ok: true, readOnly: state.draft.readOnly, state: state, step: currentStep(state), existing: true };
    }
    var readOnly = !isLocalWorld(state, wid);
    var avail = L.CLASS_KEYS.map(function (k) {
      var lab = classLabel(state._ctx.classChoices, k);
      var held = null;
      (ch.classes || []).forEach(function (c) { if (clsKey(c) === k) held = Number(c.level) || 0; });
      return { key: k, name_en: k, name_zh: lab.name_zh, display_en: lab.name_en, held: held !== null, level: held || 0 };
    });
    state.availableClasses = avail;
    state.status = 'open';
    state.result = null;
    state.error = null;
    state.draft = {
      characterId: ch.id, worldId: wid, readOnly: readOnly,
      baseClasses: clone(ch.classes || []), className: null, plan: null,
      pendingSubclass: null, baseKey: null, baseLevel: 0, isNewClass: false,
      chosen: {}, spells: null, asi: null, steps: [], index: 0, error: null
    };
    return { ok: true, readOnly: readOnly, state: state, step: currentStep(state) };
  }

  function cancel(state) { return dispose(state); }
  function dispose(state) {
    if (!state) return err('NO_STATE');
    state.status = 'closed'; state.draft = null; state.result = null;
    return { ok: true };
  }

  function activeStep(state) {
    var d = state && state.draft;
    if (!d || state.status !== 'open') return null;
    return d.steps[d.index] || null;
  }

  /** Current step descriptor. null when wizard closed or no steps left. */
  function currentStep(state) {
    var d = state && state.draft;
    if (!d || state.status !== 'open') return null;
    if (!d.plan) return { kind: 'class', index: 0, total: 1, done: false };
    var s = d.steps[d.index];
    if (!s) return null;
    var st = { kind: s.type, index: d.index, total: d.steps.length + 1, step: s, canNext: false };
    var sum = d.steps.reduce(function (a, x) { return a + (Number(x.gain) || 0); }, 0);
    st.summary = {
      className: d.plan.class, classNameEn: d.plan.classNameEn,
      currentLevel: d.plan.currentLevel, newLevel: d.plan.newLevel,
      isNewClass: !!d.plan.isNewClass, hpGain: sum, subclassLevel: d.plan.subclassLevel,
      slotsBefore: d.plan.slotsBefore, slotsAfter: d.plan.slotsAfter
    };
    if (s.type === 'subclass') {
      st.options = s.options || []; st.level = s.level;
      st.done = !!d.pendingSubclass;
      st.chosen = d.pendingSubclass || null;
      st.labels = (st.options || []).map(function (n) { return subLabel(state._ctx.classChoices, d.className, n); });
    }
    if (s.type === 'choice') {
      st.key = s.key; st.count = s.count; st.options = s.options || [];
      // Expertise has no data option list: show the character's own candidates.
      var cDef = choiceDef(state._ctx.classChoices, d.className, s.key);
      if (!(s.options || []).length && (s.kind === 'expertise' || (cDef && cDef.kind === 'expertise'))) {
        st.options = expertiseOptions(state, d, s.count);
      }
      st.label_zh = s.label_zh || s.key; st.chosen = (d.chosen[s.key] || []).slice();
    }
    if (s.type === 'asi') { st.chosen = d.asi; st.blocked = !!(d.plan && d.plan.newLevel >= 20); }
    if (s.type === 'preview') {
      // HP：由玩家輸入本級增加值（不自動代填、不代擲骰）；hpFixed 為規則平均值供提示。
      st.hpGain = (typeof d.hpGain === 'number' && d.hpGain >= 1) ? d.hpGain : null;
      st.hpFixed = (d.plan && Number(d.plan.hpGain)) || 0;
      st.hpValid = st.hpGain !== null;
    }
    if (s.type === 'spells') fillSpellDescriptor(state, st, s);
    if (s.type === 'hp') st.gain = s.gain;
    if (s.type === 'preview') st.chosen = d.chosen;
    st.canNext = isStepComplete(state);
    // Preview data is cheap; always attach so the final confirm view can render in read-only worlds.
    st.preview = previewData(state);
    return st;
  }

  function charIndex(state, d) {
    var ch = findCharacter(state, d.characterId);
    if (!ch) return -1;
    for (var i = 0; i < (ch.classes || []).length; i++) {
      if (clsKey(ch.classes[i]) === d.className) return i;
    }
    return -1;
  }

  /** Human-readable diff rows for the final preview. */
  function previewData(state) {
    var d = state.draft;
    var rows = [];
    var plan = d.plan || {};
    var label = classLabel(state._ctx.classChoices, d.className);
    rows.push({ label: '職業', value: (label.name_zh || d.className) + ' ' + plan.currentLevel + ' → ' + plan.newLevel + (d.isNewClass ? '（新兼職）' : '') });
    if (d.pendingSubclass) rows.push({ label: '子職業', value: d.pendingSubclass });
    rows.push({ label: 'HP 上限', value: (typeof d.hpGain === 'number' && d.hpGain >= 1) ? ('+' + d.hpGain) : '未填寫' });
    if (d.asi) {
      rows.push({ label: '屬性／專長', value: d.asi.type === 'feat' ? ('專長：' + d.asi.feat)
        : ('+' + (d.asi.b ? 1 : 2) + ' ' + (ABILITY_ZH[d.asi.a] || d.asi.a) + (d.asi.b ? '、' + (ABILITY_ZH[d.asi.b] || d.asi.b) : '')) });
    }
    Object.keys(d.chosen).forEach(function (rk) {
      var vals = (d.chosen[rk] || []).map(function (n) { return optionLabel(state, d.className, rk, n); });
      rows.push({ label: (d.chosenLabels && d.chosenLabels[rk]) || rk, value: vals.join('、') });
    });
    if (d.spells) {
      ['cantrips', 'known', 'prepared', 'spellbook'].forEach(function (g) {
        if ((d.spells[g] || []).length) rows.push({ label: SPELL_GROUP_ZH[g], value: d.spells[g].join('、') });
      });
    }
    return { rows: rows, totalLevel: totalLevel(findCharacter(state, d.characterId)) };
  }

  // Snapshot of the character as it is now, but with base classes frozen at open time.
  function baseChar(state, d) {
    var ch = findCharacter(state, d.characterId);
    var c = clone(ch || {});
    c.classes = clone(d.baseClasses);
    return c;
  }

  function findBase(d) {
    for (var i = 0; i < (d.baseClasses || []).length; i++) {
      if (clsKey(d.baseClasses[i]) === d.className) return d.baseClasses[i];
    }
    return null;
  }

  /** Pick the class to level up (existing class or new multiclass entry). */
  function chooseClass(state, classNameEn) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var d = state.draft;
    if (d.steps.length && d.index > 0) return err('ALREADY_CHOSEN');
    var k = key(classNameEn);
    if (L.CLASS_KEYS.indexOf(k) === -1) return err('CLASS_NOT_FOUND', { className: classNameEn });
    var ch = findCharacter(state, d.characterId);
    if (!ch) return err('CHAR_NOT_FOUND');
    var base = baseChar(state, d);
    var idx = -1, baseLv = 0;
    (base.classes || []).forEach(function (c, i) { if (clsKey(c) === k) { idx = i; baseLv = Number(c.level) || 0; } });
    var data = { classChoices: state._ctx.classChoices };
    // Classes stay frozen at open time; scores are read live.
    // Effective scores (abilities + abilityBonus) for spell DC and HP.
    data.abilityMods = effectiveAbilities(ch);
    data.conMod = abilityMod(data.abilityMods.con);
    var plan = L.planLevelUp(base, k, data);
    if (!plan || plan.error) return err(plan && plan.error || 'PLAN_FAILED', { className: classNameEn });
    d.className = k;
    d.baseKey = k; d.baseLevel = baseLv; d.isNewClass = idx === -1;
    d.plan = plan; d.pendingSubclass = null; d.chosen = {}; d.chosenLabels = {};
    d.spells = null; d.asi = null; d.hpGain = null;
    // Plan summary is exposed as state.plan for callers and templates.
    state.plan = plan;
    var hpSum = (plan.steps || []).reduce(function (a, x) { return a + (Number(x.gain) || 0); }, 0);
    plan.hpGain = hpSum;

    d.steps = (plan.steps || []).slice(); d.index = 0; d.error = null;
    settlePreview(state);
    return { ok: true, step: currentStep(state) };
  }

  // Jumping to a complete preview is allowed so a one-click confirm works;
  // next()/prev() still walk the steps and keep earlier picks.
  function settlePreview(state) {
    var d = state.draft;
    if (!d || !d.plan) return;
    // HP (fixed average) is informational only; drop it so the last step is the confirmation.
    d.steps = d.steps.filter(function (x) { return x.type !== 'hp'; });
    if (!d.steps.length) d.steps = [{ type: 'preview', gain: 0 }];
    // Everything filled: append a final confirm row (single-step plans land straight there).
    if (allStepsComplete(state)) {
      if (d.steps[d.steps.length - 1].type !== 'preview') d.steps.push({ type: 'preview' });
      d.index = d.steps.length - 1;
    }
  }

  function normSub(name) { return String(name || '').trim().toLowerCase(); }

  /** Choose a subclass; replans the same class level with pendingSubclass. */
  function chooseSubclass(state, nameEn) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var d = state.draft;
    var s = activeStep(state);
    if (!s || s.type !== 'subclass') return err('NOT_SUBCLASS_STEP');
    var list = s.options || [];
    var hit = null;
    for (var i = 0; i < list.length; i++) if (normSub(list[i]) === normSub(nameEn)) hit = list[i];
    if (!hit) return err('SUBCLASS_NOT_FOUND', { options: list });
    var base = baseChar(state, d);
    var live = findCharacter(state, d.characterId) || {};
    var plan = L.planLevelUp(base, d.className, {
      classChoices: state._ctx.classChoices, options: { pendingSubclass: hit },
      abilityMods: effectiveAbilities(live), conMod: abilityMod(effectiveAbilities(live).con)
    });
    if (!plan || plan.error) return err(plan && plan.error || 'PLAN_FAILED', { options: list });
    d.pendingSubclass = hit;
    d.plan = plan;
    state.plan = plan;
    var hpSum2 = (plan.steps || []).reduce(function (a, x) { return a + (Number(x.gain) || 0); }, 0);
    plan.hpGain = hpSum2;
    d.steps = (plan.steps || []).slice();
    d.index = 0; d.error = null;
    settlePreview(state);
    return { ok: true, subclass: hit, step: currentStep(state) };
  }

  function capOf(state, k) {
    var defs = (state._ctx && state._ctx.abilityDefs) || [];
    for (var i = 0; i < defs.length; i++) if (defs[i] && defs[i].key === k && Number(defs[i].max) > 0) return Number(defs[i].max);
    return 20;
  }
  // Effective score = base ability + ASI/feat bonus (same model as v2 abilityTotal).
  function abilityTotalOf(ch, k) {
    return (Number(((ch || {}).abilities || {})[k]) || 10) + (Number(((ch || {}).abilityBonus || {})[k]) || 0);
  }
  // Effective scores for all six abilities; used for spell DC and HP conMod.
  // HP uses scores before this level-up ASI (5e: no retroactive HP).
  function effectiveAbilities(ch) {
    var out = {};
    ABILITY_KEYS.forEach(function (k) { out[k] = abilityTotalOf(ch, k); });
    return out;
  }

  /** Feat pick must be validated against character.feats (existing + new). */
  function validateFeat(state, d, featName) {
    var feats = state._ctx.feats || [];
    var f = null;
    for (var i = 0; i < feats.length; i++) {
      var n = feats[i] && (feats[i].name_en || feats[i].name || feats[i].zh);
      if (n && normSub(n) === normSub(featName)) f = feats[i];
    }
    if (!f) return null;
    var ch = findCharacter(state, d.characterId) || {};
    var held = Array.isArray(ch.feats) ? ch.feats : [];
    for (var j = 0; j < held.length; j++) {
      var h = typeof held[j] === 'string' ? held[j] : (held[j] && (held[j].name_en || held[j].name || held[j].zh));
      if (h && normSub(h) === normSub(featName)) return null;
    }
    return f.name_en || f.name || f.zh || featName;
  }

  /** ASI: {type:'score', a:'con', b:'dex'?} or {type:'feat', feat:'Alert'}. Same ability twice is refused. */
  function setAsi(state, val) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var d = state.draft;
    var s = activeStep(state);
    if (!s || s.type !== 'asi') return err('NOT_ASI_STEP');
    if (d.plan && d.plan.newLevel >= 20) return err('ASI_BLOCKED_LEVEL20');
    val = val || {};
    if (val.type === 'feat') {
      var fn = validateFeat(state, d, val.feat);
      if (!fn) return err('FEAT_INVALID');
      d.asi = { type: 'feat', feat: fn };
      settlePreview(state);
      return { ok: true, asi: d.asi };
    }
    var a = key(val.a), b = val.b ? key(val.b) : null;
    if (ABILITY_KEYS.indexOf(a) === -1 || (b && ABILITY_KEYS.indexOf(b) === -1)) return err('ABILITY_INVALID');
    if (b && b === a) return err('ASI_SAME_ABILITY');
    var ch = findCharacter(state, d.characterId) || {};
    var capA = capOf(state, a), capB = b ? capOf(state, b) : 99;
    // Total = base score + existing abilityBonus; +2 single / +1 each must stay <= cap.
    var inc = b ? 1 : 2;
    var totA = abilityTotalOf(ch, a);
    if (totA + inc > capA) return err('ABILITY_CAPPED', { ability: a, value: totA, cap: capA });
    if (b && abilityTotalOf(ch, b) + 1 > capB) return err('ABILITY_CAPPED', { ability: b, cap: capB });
    d.asi = b ? { type: 'score', a: a, b: b } : { type: 'score', a: a };
    settlePreview(state);
    return { ok: true, asi: d.asi };
  }

  var ABILITY_ZH = { str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '感知', cha: '魅力' };
  // Choice sources whose content is not recorded on the character today.
  // Expertise values are Chinese skill names (character.skills keys); others use English option names.
  var ZH_VALUED_KINDS = { expertise: 1 };
  var CANTRIP_CHOICE_KINDS = { magical_secrets: 1 };

  var ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  function choiceDef(choices, clsK, k) {
    var map = ((choices || {}).choices || {})[clsK] || {};
    return map[k] || null;
  }
  // 18 standard skill names (zh), used when the character has no skill data.
  var SKILL_ALL_ZH = ['雜技', '動物馴養', '奧秘', '運動', '欺瞞', '歷史', '洞察', '威嚇', '調查',
    '醫藥', '自然', '察覺', '表演', '說服', '宗教', '巧手', '隱匿', '求生'];
  // Expertise candidates: proficient (not yet expert) skills; fall back to all 18.
  function skillOptions(state, d) {
    var ch = findCharacter(state, d.characterId) || {};
    var out = [];
    Object.keys(ch.skills || {}).forEach(function (zh) {
      var sd = (ch.skills || {})[zh];
      if (!sd || !sd.proficient || sd.expertise) return;
      if (out.indexOf(zh) === -1) out.push(zh);
    });
    // Already-picked expertise values this same level-up must not be offered again.
    var picked = (d && d.chosen && d.chosen.expertise) || [];
    if (picked.length) out = out.filter(function (n) { return picked.indexOf(n) === -1; });
    return out.length ? out : SKILL_ALL_ZH.slice();
  }
  function optionLabel(state, clsK, choiceKey, name) {
    var def = choiceDef(state._ctx.classChoices, clsK, choiceKey);
    var list = (def && def.options) || [];
    for (var i = 0; i < list.length; i++) {
      if (normSub(list[i].name_en) === normSub(name)) return list[i].name_zh || list[i].name_en || name;
    }
    return name;
  }

  // Expertise options for a step that carries no option list: candidates plus the
  // step's own already-chosen values (so a full valid pick re-submits unchanged).
  function expertiseOptions(state, d, count) {
    var cand = skillOptions(state, d);
    var own = (d && d.chosen && d.chosen.expertise) || [];
    var out = own.concat(cand.filter(function (n) { return own.indexOf(n) === -1; }));
    return out.length >= (Number(count) || 1) ? out : SKILL_ALL_ZH.slice();
  }

  /** Validate and record a choice step's picks. */
  function setChoices(state, ckey, names) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var d = state.draft;
    var s = activeStep(state);
    if (!s || s.type !== 'choice') return err('NOT_CHOICE_STEP');
    if (s.key !== ckey) return err('WRONG_CHOICE', { expected: s.key });
    var list = arrOf(names);
    if (list.length !== s.count) return err(list.length < s.count ? 'CHOICE_UNDER' : 'CHOICE_OVER', { need: s.count, got: list.length });
    var def = choiceDef(state._ctx.classChoices, d.className, ckey);
    var kind = (s.kind || (def && def.kind) || ckey);
    var opts = s.options || null;
    if (!opts && kind === 'expertise') opts = expertiseOptions(state, d, s.count);
    var seen = {};
    for (var i = 0; i < list.length; i++) {
      var n = String(list[i] || '').trim();
      if (!n) return err('CHOICE_EMPTY');
      if (seen[normSub(n)]) return err('CHOICE_DUPLICATE', { name: n });
      seen[normSub(n)] = 1;
      if (opts) {
        var hit = opts.some(function (o) { return normSub(o) === normSub(n); });
        if (!hit) return err('CHOICE_NOT_AVAILABLE', { name: n });
      }
    }
    d.chosen[ckey] = list;
    if (d.chosenLabels) d.chosenLabels[ckey] = s.label_zh || ckey;
    else d.chosenLabels = { [ckey]: s.label_zh || ckey };
    settlePreview(state);
    return { ok: true, key: ckey, chosen: list };
  }

  function spellName(s) { return s && (s.name_en || s.name) || ''; }
  function spellLv(s) { return Number(s && s.level) || 0; }
  function uniq(list) {
    var seen = {}, out = [];
    list.forEach(function (s) { var n = spellName(s); if (!n || seen[normSub(n)]) return; seen[normSub(n)] = 1; out.push(s); });
    out.sort(function (a, b) { return spellLv(a) - spellLv(b) || (spellName(a) < spellName(b) ? -1 : 1); });
    return out;
  }
  function classCantrips(ch) {
    var names = {};
    (ch.classes || []).forEach(function (c) {
      (c && Array.isArray(c.cantrips) ? c.cantrips : []).forEach(function (x) { var n = spellName(x); if (n) names[normSub(n)] = 1; });
    });
    (ch.cantrips || []).forEach(function (x) { var n = spellName(x); if (n) names[normSub(n)] = 1; });
    return names;
  }

  function availableFor(state, d, nextLevel, subclass) {
    var ch = clone(findCharacter(state, d.characterId) || {});
    var found = false;
    // Probe only this class: other classes would widen the spell pool (e.g. magical secrets).
    ch.classes = [{ name_en: d.className, level: nextLevel, subclass_en: subclass }];
    (findCharacter(state, d.characterId) || { classes: [] }).classes.forEach(function (c) {
      if (clsKey(c) === d.className) found = true;
    });
    void found;
    return L.spellsAvailableFor(ch, state._ctx.spells, state._ctx.classChoices);
  }
  function pickList(cands, beforeSet, maxLv) {
    var picked = {}, out = [];
    cands.forEach(function (s) {
      var n = s.name_en;
      if (beforeSet[normSub(n)]) return;
      if (!Number(s.level) || s.level > maxLv) return;
      if (picked[normSub(n)]) return;
      picked[normSub(n)] = 1;
      out.push(s.spell);
    });
    out.sort(function (a, b) { return spellLv(a) - spellLv(b) || (spellName(a) < spellName(b) ? -1 : 1); });
    return out;
  }
  /** Names the character already knows (spellbook + all class cantrip lists). */
  function knownSpellNames(state, d) {
    var ch = findCharacter(state, d.characterId) || {};
    var names = {};
    (ch.spellbook || []).forEach(function (x) { var n = spellName(x); if (n) names[normSub(n)] = 1; });
    (ch.classes || []).forEach(function (c) {
      (c && Array.isArray(c.cantrips) ? c.cantrips : []).forEach(function (x) { var n = spellName(x); if (n) names[normSub(n)] = 1; });
    });
    return names;
  }
  function spellBeforeLevel(state, d) {
    var ch = findCharacter(state, d.characterId) || {};
    var i = -1;
    (ch.classes || []).forEach(function (c, j) { if (clsKey(c) === d.className) i = j; });
    return i === -1 ? 0 : Number(ch.classes[i].level) || 0;
  }

  function extraSpellValue(state, st) {
    var d = state.draft;
    var ch = findCharacter(state, d.characterId) || {};
    var out = {};
    var have = {};
    function low(n) { return normSub(n); }
    (ch.spellbook || []).forEach(function (x) { var n = spellName(x); if (n) have[low(n)] = 1; });
    (ch.cantrips || []).forEach(function (x) { var n = spellName(x); if (n) have[low(n)] = 1; });
    var flat = [];
    (ch.cantrips || []).forEach(function (x) { var n = spellName(x); if (n) flat.push({ spell: x, name_en: n, level: 0 }); });
    function pickFrom(list, n) {
      var res = [];
      for (var i = 0; i < (list || []).length && res.length < n; i++) {
        var nm = list[i].name_en || list[i].name;
        if (res.indexOf(nm) !== -1) continue;
        res.push(nm);
      }
      return res;
    }
    if (!(st.cantripOptions || []).length && Number(st.counts.cantrips) > 0 && flat.length) {
      var own = classCantrips(ch);
      var av = availableFor(state, d, d.plan.newLevel, d.pendingSubclass);
      var extra = uniq(flat.filter(function (x) {
        return !own[low(x.name_en)] && av.some(function (a) { return low(spellName(a.spell)) === low(x.name_en); });
      }).map(function (x) { return x.spell; }));
      if (extra.length) out.cantrips = pickFrom(extra, st.counts.cantrips);
    }
    if (!(st.knownOptions || []).length && Number(st.counts.known) > 0) {
      var known = (ch.spellbook || []).map(function (x) { return { spell: x, name_en: spellName(x) }; });
      if (known.length) out.known = pickFrom(known, st.counts.known);
    }
    if (!(st.preparedOptions || []).length && Number(st.counts.prepared) > 0 && (ch.spellbook || []).length) {
      out.prepared = pickFrom((ch.spellbook || []).map(function (x) { return { spell: x, name_en: spellName(x) }; }), st.counts.prepared);
    }
    if (!(st.spellbookOptions || []).length && Number(st.counts.spellbook) > 0 && (ch.spellbook || []).length) {
      out.spellbook = pickFrom((ch.spellbook || []).map(function (x) { return { spell: x, name_en: spellName(x) }; }), st.counts.spellbook);
    }
    return Object.keys(out).length ? out : null;
  }
  /** 本職業目前已知的 1 環以上法術（學派名額用）：單職業取 spellbook；兼職取該職業 levelLog 的記錄。 */
  function priorKnownForClass(state, d) {
    var ch = findCharacter(state, d.characterId) || {};
    var classes = ch.classes || [];
    var mine = null;
    classes.forEach(function (c) { if (clsKey(c) === d.className) mine = c; });
    if (!mine) return [];
    if (classes.length === 1) {
      return (ch.spellbook || []).filter(function (x) { return x && Number(x.level) !== 0; }).map(spellName).filter(Boolean);
    }
    var out = [];
    var lg = mine.levelLog && typeof mine.levelLog === 'object' ? mine.levelLog : {};
    Object.keys(lg).forEach(function (lv) {
      var sp = lg[lv] && lg[lv].spells;
      if (sp) out = out.concat(arrOf(sp.known), arrOf(sp.spellbook));
    });
    return out;
  }
  function schoolCheck(state, d, subclass, nextLv, picked) {
    var ch = findCharacter(state, d.characterId) || {};
    var own = classCantrips(ch);
    return L.checkSchoolPicks({
      classKey: d.className, subclass: subclass, level: nextLv, spells: state._ctx.spells,
      priorKnown: priorKnownForClass(state, d), pickedKnown: arrOf(picked && picked.known),
      priorCantrips: Object.keys(own), pickedCantrips: arrOf(picked && picked.cantrips),
      checkCantrips: true
    });
  }
  /** Build option lists / counts for a spells step. */
  function fillSpellDescriptor(state, st, s) {
    var d = state.draft;
    var nextLv = d.plan ? d.plan.newLevel : s.level || 1;
    var subclass = d.pendingSubclass || (function () {
      var b = findBase(d);
      return b && (b.subclass_en || b.subclass) || null;
    })();
    var prev = spellBeforeLevel(state, d);
    var after = availableFor(state, d, nextLv, subclass);
    // The level-rules availability probe widens with level, so use the new level's ceiling.
    var maxLv = 0;
    after.forEach(function (x) { maxLv = Math.max(maxLv, Number(x.level) || 0); });
    var owned = knownSpellNames(state, d);
    priorKnownForClass(state, d).forEach(function (n) { if (n) owned[normSub(n)] = 1; });
    var ownC = classCantrips(findCharacter(state, d.characterId) || {});
    (findCharacter(state, d.characterId) || { spellbook: [] }).spellbook.forEach(function (x) {
      if (x && Number(x.level) === 0) { var n0 = spellName(x); if (n0) ownC[normSub(n0)] = 1; }
    });
    function splitOwned(list, isOwned) {
      return {
        open: list.filter(function (x) { return !isOwned(x); }),
        locked: list.filter(isOwned)
      };
    }
    var newCantrips = uniq(after.filter(function (x) {
      return x.level === 0;
    }).map(function (x) { return x.spell; }));
    var canSplit = splitOwned(newCantrips, function (x) { return !!ownC[normSub(spellName(x))]; });
    st.cantripOptions = canSplit.open;
    st.lockedCantrips = canSplit.locked;
    var knownAll = pickList(after, {}, maxLv);
    var knownSplit = splitOwned(knownAll, function (x) { return !!owned[normSub(spellName(x))]; });
    st.knownOptions = knownSplit.open;
    st.lockedKnown = knownSplit.locked;
    var prepSplit = splitOwned(knownAll, function (x) { return !!owned[normSub(spellName(x))]; });
    st.preparedOptions = prepSplit.open;
    st.lockedPrepared = prepSplit.locked;
    var bookAll = pickList(after.filter(function (x) { return x.level > 0; }), {}, maxLv);
    var bookSplit = splitOwned(bookAll, function (x) { return !!owned[normSub(spellName(x))]; });
    st.spellbookOptions = bookSplit.open;
    st.lockedSpellbook = bookSplit.locked;
    st.counts = {
      cantrips: Number(s.cantrips) || 0,
      known: Number(s.known) || 0,
      prepared: Number(s.prepared) || 0,
      spellbook: Number(s.spellbook) || 0
    };
    st.needTotal = st.counts.cantrips + st.counts.known + st.counts.prepared + st.counts.spellbook;
    st.chosen = clone(d.spells || { cantrips: [], known: [], prepared: [], spellbook: [] });
    st.chosen.cantrips = st.chosen.cantrips || [];
    st.chosen.known = st.chosen.known || [];
    st.chosen.prepared = st.chosen.prepared || [];
    st.chosen.spellbook = st.chosen.spellbook || [];
    st.totals = s.totals || null;
    // 魔能騎士／詭術師：學派限制與必學戲法（限定學派排前、必學戲法置頂）
    var sc = L.checkSchoolPicks ? schoolCheck(state, d, subclass, nextLv, { known: [], cantrips: [] }) : { rule: null };
    st.schoolRule = null;
    if (sc && sc.rule) {
      var rule = sc.rule;
      var ownC = classCantrips(findCharacter(state, d.characterId) || {});
      var needCantrip = !!(rule.requiredCantrip && st.counts.cantrips > 0 && !ownC[normSub(rule.requiredCantrip)]);
      st.schoolRule = { label: rule.label, schools: rule.schools, schoolsZh: rule.schoolsZh, anySchoolTotal: rule.anySchoolTotal,
        offBefore: sc.offBefore, offRemaining: sc.offRemaining,
        requiredCantrip: needCantrip ? rule.requiredCantrip : null, requiredCantripZh: needCantrip ? rule.requiredCantripZh : null };
      var offRank = function (x) { return L.isOffSchool(rule, x) ? 1 : 0; };
      st.knownOptions = st.knownOptions.slice().sort(function (a, b) { return spellLv(a) - spellLv(b) || offRank(a) - offRank(b) || (spellName(a) < spellName(b) ? -1 : 1); });
      if (needCantrip) {
        var rq = normSub(rule.requiredCantrip);
        st.cantripOptions = st.cantripOptions.filter(function (x) { return normSub(spellName(x)) === rq; })
          .concat(st.cantripOptions.filter(function (x) { return normSub(spellName(x)) !== rq; }));
      }
    }
    return st;
  }

  var SPELL_GROUP_ZH = { cantrips: '戲法', known: '已知法術', prepared: '準備法術', spellbook: '法術書' };

  /** Validate + store spell picks: {cantrips:[], known:[], prepared:[], spellbook:[]}. */
  function setSpells(state, val) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var s = activeStep(state);
    if (!s || s.type !== 'spells') return err('NOT_SPELL_STEP');
    var st = {};
    fillSpellDescriptor(state, st, s);
    val = val || {};
    var ch = findCharacter(state, state.draft.characterId) || {};
    var own = classCantrips(ch);
    var picked = { cantrips: [], known: [], prepared: [], spellbook: [] };
    var groups = ['cantrips', 'known', 'prepared', 'spellbook'];
    var extra = extraSpellValue(state, st);
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      var list = arrOf(val[g]);
      var need = st.counts[g];
      if (list.length !== need) {
        return err(list.length < need ? 'SPELL_UNDER' : 'SPELL_OVER', { group: g, need: need, got: list.length });
      }
      var opts = g === 'cantrips' ? st.cantripOptions : g === 'known' ? st.knownOptions
        : g === 'prepared' ? st.preparedOptions : st.spellbookOptions;
      // Empty list = no class options at this level (e.g. extras with no data):
      // accept the character's own record instead of blocking the step.
      if (!(opts || []).length && extra) opts = (extra[g] || []).map(function (n) { return { name_en: n }; });
      var okSet = {};
      (opts || []).forEach(function (o) { okSet[normSub(spellName(o))] = 1; });
      var seen = {};
      for (var i = 0; i < list.length; i++) {
        var n = String(list[i] || '').trim();
        if (!n) return err('SPELL_EMPTY', { group: g });
        if (seen[normSub(n)]) return err('SPELL_DUPLICATE', { group: g, name: n });
        seen[normSub(n)] = 1;
        if (g === 'cantrips' && own[normSub(n)]) return err('SPELL_ALREADY_KNOWN', { group: g, name: n });
        if (!okSet[normSub(n)]) return err('SPELL_NOT_AVAILABLE', { group: g, name: n });
        picked[g].push(n);
      }
    }
    if (L.checkSchoolPicks) {
      var sub2 = state.draft.pendingSubclass || (function () { var b = findBase(state.draft); return b && (b.subclass_en || b.subclass) || null; })();
      var nl = state.draft.plan ? state.draft.plan.newLevel : 1;
      var scr = schoolCheck(state, state.draft, sub2, nl, picked);
      if (scr && !scr.ok) return err(scr.code, { need: scr.need, got: scr.got, name: scr.name, rule: scr.rule });
    }
    state.draft.spells = picked;
    settlePreview(state);
    return { ok: true, spells: picked };
  }

  /** Auto-pick first available options (used by tests and a convenience button). */
  function fillSpellsAuto(state, pref) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var s = activeStep(state);
    if (!s || s.type !== 'spells') return err('NOT_SPELL_STEP');
    var st = {};
    fillSpellDescriptor(state, st, s);
    var val = {
      cantrips: (st.cantripOptions || []).slice(0, st.counts.cantrips).map(spellName),
      known: (st.knownOptions || []).slice(0, st.counts.known).map(spellName),
      prepared: (st.preparedOptions || []).slice(0, st.counts.prepared).map(spellName),
      spellbook: (st.spellbookOptions || []).slice(0, st.counts.spellbook).map(spellName)
    };
    return setSpells(state, val);
  }

  /**
   * 玩家輸入本級 HP 增加值（整數，最少 1）。不自動代填、不替玩家擲骰。
   * 傳入 null／空字串／非整數 → 清除輸入（回到未填）。
   * 回傳 { ok:true, hpGain } 或 err('HP_INVALID', ...)／err('NOT_OPEN')。
   */
  function setHp(state, value) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var d = state.draft;
    if (!d.plan) return err('NO_PLAN');
    if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) {
      d.hpGain = null;
      return { ok: true, hpGain: null };
    }
    var n = (typeof value === 'number') ? value : Number(String(value).trim());
    if (!isFinite(n) || Math.floor(n) !== n || n < 1) return err('HP_INVALID', { hpGain: value });
    d.hpGain = n;
    return { ok: true, hpGain: n };
  }

  /** Clear an incomplete active choice without changing other steps. */
  function clearCurrentStep(state) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var d = state.draft, s = activeStep(state);
    if (!s) return err('NO_STEP');
    if (s.type === 'choice') {
      delete d.chosen[s.key];
      if (d.chosenLabels) delete d.chosenLabels[s.key];
    } else if (s.type === 'spells') d.spells = null;
    else return err('NOT_CLEARABLE');
    return { ok: true };
  }

  /** Whether the current step has all required input. */
  function isStepComplete(state) {
    var d = state && state.draft;
    if (!d) return false;
    if (!d.plan) return false;
    var s = d.steps[d.index];
    if (!s) return false;
    // Preview row carries the player-entered HP gain (must be an integer >= 1).
    if (s.type === 'preview') return (typeof d.hpGain === 'number' && d.hpGain >= 1);
    if (s.type === 'hp') return true;
    if (s.type === 'subclass') return !!d.pendingSubclass;
    if (s.type === 'asi') return !!(d.asi && (d.asi.type === 'score' || (d.asi.type === 'feat' && d.asi.feat)));
    if (s.type === 'choice') {
      var c = d.chosen[s.key] || [];
      return c.length === s.count;
    }
    if (s.type === 'spells') {
      if (!d.spells) return false;
      var total = (s.cantrips || 0) + (s.known || 0) + (s.prepared || 0) + (s.spellbook || 0);
      var got = d.spells.cantrips.length + d.spells.known.length + d.spells.prepared.length + d.spells.spellbook.length;
      if (got !== total) return false;
      return (s.cantrips || 0) === d.spells.cantrips.length && (s.known || 0) === d.spells.known.length &&
        (s.prepared || 0) === d.spells.prepared.length && (s.spellbook || 0) === d.spells.spellbook.length;
    }
    return true;
  }

  function next(state) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var d = state.draft;
    if (!d.plan) return err('NO_PLAN');
    if (!isStepComplete(state)) return err('STEP_INCOMPLETE');
    if (d.index >= d.steps.length - 1) {
      if (!allStepsComplete(state)) return err('STEP_INCOMPLETE');
      return { ok: true, done: true };
    }
    d.index += 1;
    return { ok: true, step: currentStep(state) };
  }

  function prev(state) {
    if (!state || state.status !== 'open' || !state.draft) return err('NOT_OPEN');
    var d = state.draft;
    if (d.index <= 0) return err('AT_FIRST');
    d.index -= 1;
    d.error = null;
    return { ok: true, step: currentStep(state) };
  }

  function allStepsComplete(state) {
    var d = state.draft;
    var saved = d.index;
    for (var i = 0; i < d.steps.length; i++) {
      d.index = i;
      var ok = isStepComplete(state);
      d.index = saved;
      if (!ok) return false;
    }
    return true;
  }

  function canCommit(state) {
    if (!state || state.status !== 'open' || !state.draft) return false;
    var d = state.draft;
    if (d.readOnly) return false;
    if (!isLocalWorld(state, d.worldId)) return false;
    if (!d.plan || d.plan.error) return false;
    return allStepsComplete(state);
  }

  /** True when every step is filled (preview may be shown). */
  function readyToCommit(state) {
    if (!canCommit(state)) return false;
    var last = state.draft.steps[state.draft.steps.length - 1];
    return !last || last.type === 'preview' || allStepsComplete(state);
  }

  // No origin book is recorded on the character, so feats with a class-column
  // requirement (fighting styles) cannot be checked and are refused.
  var FEAT_UNVERIFIABLE = { 'Archery': 1, 'Defense': 1, 'Dueling': 1, 'Great Weapon Fighting': 1,
    'Protection': 1, 'Two-Weapon Fighting': 1, 'Blind Fighting': 1, 'Interception': 1,
    'Superior Technique': 1, 'Thrown Weapon Fighting': 1, 'Unarmed Fighting': 1,
    'Blessed Warrior': 1, 'Druidic Warrior': 1 };

  function choiceStoreMode(state, d, s) {
    var def = choiceDef(state._ctx.classChoices, d.className, s.key);
    var kind = (s.kind || (def && def.kind) || s.key);
    if (ZH_VALUED_KINDS[kind]) return 'values';
    // Vocabulary-less list kinds (favored_enemy, natural_explorer, magical_secrets...)
    // are not offered here but still store plain name arrays chosen in the wizard.
    if (MAPPABLE_CHOICE_KINDS[kind] || !(def && def.options)) return 'list';
    return 'unsupported';
  }

  function findSpell(state, name) {
    var list = state._ctx.spells || [];
    for (var i = 0; i < list.length; i++) if (normSub(spellName(list[i])) === normSub(name)) return list[i];
    return null;
  }
  function abilityMod(score) {
    var v = Number(score);
    if (isNaN(v)) v = 10;
    return Math.floor((v - 10) / 2);
  }

  function widenSlots(oldSlots, after) {
    var out = [];
    function push(level, max) {
      var i = level - 1;
      while (out.length < i) out.push({ level: out.length + 1, max: 0, used: 0 });
      var prev = out[i] || null;
      if (!prev) { prev = { level: level, max: 0, used: 0 }; out[i] = prev; }
      prev.max = max; prev.level = level;
    }
    (oldSlots || []).forEach(function (s) { if (s) push(Number(s.level) || out.length + 1, Number(s.max) || 0); });
    Object.keys(after || {}).forEach(function (lv) { push(Number(lv), Number(after[lv]) || 0); });
    out.forEach(function (s) { if (s.used === undefined) s.used = 0; });
    return out;
  }

  function commit(state) {
    if (!state || !state.draft) return err('NOT_OPEN');
    if (state.status === 'committed') return err('ALREADY_COMMITTED');
    if (state.status !== 'open') return err('NOT_OPEN');
    var d = state.draft;
    // The character is taken from the id frozen when the draft opened (never re-pointed later).
    var ch = findCharacter(state, d.characterId);
    if (!ch || ch.id !== d.characterId) return err('MISMATCH');
    if (!isLocalWorld(state, d.worldId)) return err('LOCAL_ONLY');
    if (d.readOnly) return err('LOCAL_ONLY');
    // Re-check the live world type: an offline-dm view must never commit.
    var _wLive = worldOf(state, d.worldId);
    if (_wLive && _wLive.type !== 'local' && _wLive.type !== 'solo') return err('LOCAL_ONLY');
    if (!d.plan || d.plan.error) return err('NO_PLAN');
    // Re-verify against the live character.
    var idx = charIndex(state, d);
    if (idx === -1 && !d.isNewClass) return err('MISMATCH');
    if (idx !== -1 && Number((findBase(d) || {}).level) !== Number(d.plan.currentLevel)) return err('STALE');
    var liveLv = idx === -1 ? 0 : Number(ch.classes[idx].level) || 0;
    var liveSub = idx === -1 ? null : (ch.classes[idx].subclass_en || ch.classes[idx].subclass || null);
    if (liveLv !== d.baseLevel) return err('STALE', { expected: d.baseLevel, actual: liveLv });
    var baseSub = (findBase(d) || {}).subclass_en || (findBase(d) || {}).subclass || null;
    if (normSub(liveSub) !== normSub(baseSub)) return err('STALE', { field: 'subclass' });
    // Base classes are taken from the live character, frozen at open time.
    var frozen = { classes: clone(d.baseClasses) };
    var re = L.planLevelUp(frozen, d.className, {
      classChoices: state._ctx.classChoices, options: { pendingSubclass: d.pendingSubclass || null },
      abilityMods: effectiveAbilities(ch), conMod: abilityMod(effectiveAbilities(ch).con)
    });
    if (!re || re.error || re.newLevel !== d.plan.newLevel) return err('PLAN_CHANGED');
    if (!allStepsComplete(state)) return err('STEP_INCOMPLETE');
    // Map every choice step; refuse the whole commit if any shape is unsafe.
    var mapped = [], unmapped = [];
    re.steps.forEach(function (s) {
      if (s.type !== 'choice') return;
      var mode = choiceStoreMode(state, d, s);
      if (mode === 'unsupported') { unmapped.push((s.label_zh || s.key) + '（' + s.key + '）'); return; }
      mapped.push({ step: s, mode: mode, picks: (d.chosen[s.key] || []).slice() });
    });
    if (unmapped.length) return err('UNMAPPED_CHOICE', { unmapped: unmapped, reason: '這些選項目前沒有安全對應的存檔欄位：' + unmapped.join('、') });
    var next = clone(ch);
    if (!Array.isArray(next.classes)) next.classes = [];
    var target;
    if (idx === -1) {
      var lab = classLabel(state._ctx.classChoices, d.className);
      target = { name_en: d.className, name: lab.name_zh, level: 1 };
      if (d.pendingSubclass) { target.subclass_en = d.pendingSubclass; target.subclass = d.pendingSubclass; }
      next.classes.push(target);
      idx = next.classes.length - 1;
    } else {
      target = next.classes[idx];
      target.level = (Number(target.level) || 0) + 1;
      if (d.pendingSubclass) { target.subclass_en = d.pendingSubclass; target.subclass = d.pendingSubclass; }
    }
    if (!target.choices) target.choices = {};
    var choicesChanged = false;
    mapped.forEach(function (m) {
      var prev = target.choices[m.step.key];
      var prevArr = Array.isArray(prev) ? prev.slice() : (prev && Array.isArray(prev.items) ? prev.items.slice() : []);
      target.choices[m.step.key] = prevArr.concat(m.picks);
      choicesChanged = true;
    });
    if (d.asi && d.asi.type === 'score') {
      // Same model as v2 applyASI(): only abilityBonus changes, never abilities.
      next.abilityBonus = Object.assign({ str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, next.abilityBonus || {});
      var applied = {};
      if (!d.asi.b) applied[d.asi.a] = 2; else { applied[d.asi.a] = 1; applied[d.asi.b] = 1; }
      var capFail = null;
      Object.keys(applied).forEach(function (k) {
        if (!capFail && abilityTotalOf(next, k) + applied[k] > capOf(state, k)) capFail = k;
      });
      if (capFail) return err('ABILITY_CAPPED', { ability: capFail });
      Object.keys(applied).forEach(function (k) {
        next.abilityBonus[k] = (Number(next.abilityBonus[k]) || 0) + applied[k];
      });
      if (!Array.isArray(next.feats)) next.feats = [];
      var dA = ABILITY_ZH[d.asi.a] || d.asi.a;
      var detail = d.asi.b ? ('+1 ' + dA + ' / +1 ' + (ABILITY_ZH[d.asi.b] || d.asi.b)) : ('+2 ' + dA);
      next.feats.push({ id: Date.now(), type: 'asi', name: '屬性值提升', detail: detail, applied: applied });
    }
    if (d.asi && d.asi.type === 'feat') {
      // Same shape as v2 addFeat() (desc intentionally left empty).
      if (!Array.isArray(next.feats)) next.feats = [];
      var fdef = null, _fl = state._ctx.feats || [];
      for (var fi = 0; fi < _fl.length; fi++) {
        var fnm = _fl[fi] && (_fl[fi].name_en || _fl[fi].name || _fl[fi].zh);
        if (fnm && normSub(fnm) === normSub(d.asi.feat)) { fdef = _fl[fi]; break; }
      }
      next.feats.push({ id: Date.now(), type: 'feat', name: (fdef && (fdef.name_zh || fdef.name)) || d.asi.feat,
        name_en: (fdef && fdef.name_en) || d.asi.feat, source: (fdef && fdef.source) || 'ASI',
        prereq: (fdef && fdef.prereq) || '', half: !!(fdef && fdef.half), desc: '' });
    }
    // Level first: spell block PB / cantrip ceilings depend on the new total level.
    next.level = totalLevel(next);
    applySpells(state, d, next, idx);
    next.hp = Object.assign({ current: 0, max: 0, temp: 0 }, next.hp || {});
    // HP 增加值由玩家在本級輸入（已於 allStepsComplete 驗證為整數 >= 1）。
    var hpGainPlayer = (typeof d.hpGain === 'number' && d.hpGain >= 1) ? d.hpGain : (Number(re.hpGain) || 0);
    next.hp.max = (Number(next.hp.max) || 0) + hpGainPlayer;
    var slots = L.spellSlotsFor(next);
    next.spellSlots = widenSlots(ch.spellSlots, slots.slots);
    if (slots.pactSlots) next.pactSlots = clone(slots.pactSlots);
    var upd = {};
    upd[next.id] = { worldId: d.worldId, className: d.className };
    var result = { character: next, updateMap: upd, choicesChanged: choicesChanged, base: ch, asi: d.asi, staged: next, _state: state, className: d.className };
    var merged = mergeCommitted(findCharacter(state, d.characterId) || ch, result);
    // Phase C: record this level in the class level log (target is the merged class entry).
    var tIdx = -1;
    (merged.classes || []).forEach(function (c, i) { if (clsKey(c) === d.className) tIdx = i; });
    if (tIdx !== -1) {
      var _lg = merged.classes[tIdx].levelLog && typeof merged.classes[tIdx].levelLog === 'object' ? merged.classes[tIdx].levelLog : {};
      _lg[String(re.newLevel)] = buildLevelLogEntry(state, d, re, merged.classes[tIdx], hpGainPlayer);
      merged.classes[tIdx].levelLog = _lg;
    }
    result.character = merged;
    state.result = result;
    state.status = 'committed';
    return { ok: true, character: merged, updateMap: upd, previous: ch };
  }

  function commitResult(state) { return state && state.result ? state.result : null; }

  // Phase C entry shape; plan-level keys are kept under `plan` so later edits stay writable.
  function buildLevelLogEntry(state, d, re, target, hpGainOverride) {
    var hpVal = (hpGainOverride !== undefined && hpGainOverride !== null) ? Number(hpGainOverride) : (Number(re.hpGain) || 0);
    var e = { source: 'wizard', at: new Date().toISOString(), level: re.newLevel, hpGain: Number(hpVal) || 0, plan: { steps: [] } };
    (re.steps || []).forEach(function (s) {
      var c = { type: s.type };
      if (s.key) { c.key = s.key; c.kind = s.kind; c.label_zh = s.label_zh; c.count = s.count; }
      if (s.type === 'spells') { c.cantrips = s.cantrips; c.known = s.known; c.prepared = s.prepared; c.spellbook = s.spellbook; }
      if (s.type === 'subclass') { c.level = s.level; c.options = s.options; }
      e.plan.steps.push(c);
    });
    if (d.pendingSubclass && target && target.subclass_en) e.subclass = target.subclass_en;
    if (d.asi && d.asi.type === 'score') e.asi = d.asi.b ? { type: 'score', a: d.asi.a, b: d.asi.b } : { type: 'score', a: d.asi.a };
    else if (d.asi && d.asi.type === 'feat') e.asi = { type: 'feat', feat: d.asi.feat };
    var ch = {};
    Object.keys(d.chosen || {}).forEach(function (k) { var v = arrOf(d.chosen[k]); if (v.length) ch[k] = v; });
    if (Object.keys(ch).length) e.choices = ch;
    if (d.spells) {
      var spm = { cantrips: arrOf(d.spells.cantrips), known: arrOf(d.spells.known), prepared: arrOf(d.spells.prepared), spellbook: arrOf(d.spells.spellbook) };
      if (spm.cantrips.length + spm.known.length + spm.prepared.length + spm.spellbook.length) e.spells = spm;
    }
    return e;
  }

  // @@WIZ_COMMIT8@@


  function countHeld(ch, group, clsK) {
    if (group === 'cantrips') {
      var c = classCantrips(ch);
      return Object.keys(c).length;
    }
    if (group === 'spellbook') return (ch.spellbook || []).length;
    return 0;
  }

  function pickEligibleCantrip(state, d, clsK, sub, name, targetLv) {
    var s = findSpell(state, name);
    if (!s || spellLv(s) !== 0) return false;
    var cl = (s.classes || []).map(function (x) { return normSub(x.replace(/ revisited$/, '')); });
    if (cl.indexOf(clsK) !== -1) return true;
    if (clsK === 'artificer' && cl.indexOf('artificer') !== -1) return true;
    var canonSub = sub ? subLabel(state._ctx.classChoices, clsK, sub).name_en : null;
    var all = ((state._ctx.classChoices || {}).subclass_spell_grants) || {};
    var keyed = (all[clsK] && (all[clsK][canonSub] || all[clsK][sub] || all[clsK][normSub(sub || '')])) || null;
    if (!keyed) {
      Object.keys(all[clsK] || {}).forEach(function (k) { if (!keyed && normSub(k) === normSub(canonSub)) keyed = all[clsK][k]; });
    }
    var pools = [].concat((keyed && keyed.cantrips) || []);
    return pools.some(function (n) { return normSub(n) === normSub(name); });
  }

  /** Apply picked spells to the new character. */
  /** Merge only the changed mechanical fields back onto the live (already-updated) object. */
  function mergeCommitted(live, result) {
    if (result._merged) return result._merged;
    var nc = clone(result.character);
    var base = result.base || {};
    // Any class other than the leveled one must match the draft snapshot exactly.
    var baseByKey = {};
    (base.classes || []).forEach(function (c) { baseByKey[normSub(clsKey(c))] = c; });
    (nc.classes || []).forEach(function (c) {
      var b = baseByKey[normSub(clsKey(c))];
      if (b && JSON.stringify(c) !== JSON.stringify(b) && normSub(clsKey(c)) !== normSub(result.className)) {
        c.level = b.level;
        if (normSub(clsKey(c)) === normSub(result.className)) return;
      }
    });
    // asi must come from the draft; result.asi may be filled later by the caller.
    var stateRef = result._state;
    var asi = (stateRef && stateRef.draft && stateRef.draft.asi) || result.asi || null;
    var BASE_AS = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
    var liveBonus = Object.assign({}, BASE_AS, live.abilityBonus || {});
    var baseBonus = Object.assign({}, BASE_AS, base.abilityBonus || {});
    var bonusChanged = Object.keys(BASE_AS).some(function (k) { return (Number(liveBonus[k]) || 0) !== (Number(baseBonus[k]) || 0); });
    if (asi && asi.type === 'score' && !bonusChanged) {
      // Single application: nc already holds base + this level-up delta (built from live).
      // Never re-add here; only keep the live counters when the live object moved.
      var ncBonus = Object.assign({}, BASE_AS, nc.abilityBonus || {});
      Object.keys(BASE_AS).forEach(function (k) {
        var delta = (Number(ncBonus[k]) || 0) - (Number(baseBonus[k]) || 0);
        ncBonus[k] = (Number(liveBonus[k]) || 0) + (delta > 0 ? delta : 0);
      });
      nc.abilityBonus = ncBonus;
    } else if ((base.abilityBonus && JSON.stringify(base.abilityBonus)) !== JSON.stringify(live.abilityBonus)) {
      nc.abilityBonus = clone(live.abilityBonus || {});
    }
    // Feats: only the entries added by this level-up; keep the live list (no double add).
    if (Array.isArray(nc.feats) && Array.isArray(live.feats)) {
      var baseFeatN = Array.isArray(base.feats) ? base.feats.length : 0;
      var added = nc.feats.slice(baseFeatN);
      nc.feats = live.feats.slice().concat(added);
    }
    // Live slots may have been spent since the draft opened: reset used counters only if untouched.
    if (Array.isArray(live.spellSlots)) {
      var liveByLv = {};
      live.spellSlots.forEach(function (s) { liveByLv[Number(s.level)] = s; });
      nc.spellSlots = (nc.spellSlots || []).map(function (s) {
        var l = liveByLv[Number(s.level)];
        if (l && (Number(l.used) || 0) > (Number(s.used) || 0)) s.used = Number(l.used) || 0;
        return s;
      });
    }
    if (Array.isArray(live.resources)) nc.resources = clone(live.resources);
    result._merged = nc;
    return nc;
  }

  function applySpells(state, d, next, idx) {
    var sp = d.spells;
    if (!sp) return;
    var heldSpellbook = {};
    (next.spellbook || []).forEach(function (s) { var n = spellName(s); if (n) heldSpellbook[normSub(n)] = 1; });
    var cls = next.classes[idx];
    var clsK = d.className;
    if (!Array.isArray(next.spellbook)) next.spellbook = [];
    if (!Array.isArray(next.cantrips)) next.cantrips = []; // kept as a flat cantrip list
    var spellability = { bard: 'cha', cleric: 'wis', druid: 'wis', paladin: 'cha', ranger: 'wis', sorcerer: 'cha', warlock: 'cha', wizard: 'int', artificer: 'int' }[clsK];
    // Cantrips: stored on the class entry (fields cantrips) and also as spellbook entries at level 0.
    // Cantrips are recorded on the class entry (level-0 spells are never stored in spellbook here).
    if ((sp.cantrips || []).length) {
      if (!Array.isArray(cls.cantrips)) cls.cantrips = [];
      (sp.cantrips || []).forEach(function (n) {
        var s = findSpell(state, n);
        var l0 = s ? clone(s) : { name_en: n, level: 0 };
        cls.cantrips.push(l0);
        next.cantrips.push(l0);
        var title = l0.name_zh || n;
        if (spellability && (next.spellsText || '').indexOf('### ' + title) === -1) {
          next.spellsText = appendSpellBlock(next.spellsText, l0, spellability, next);
        }
      });
    }
    var toBook = [].concat((sp.known || []), (sp.prepared || []), (sp.spellbook || []));
    toBook.forEach(function (n) {
      if (heldSpellbook[normSub(n)]) return;
      var s = findSpell(state, n);
      next.spellbook.push({ id: (s && s.id) || n, name: n, level: s ? spellLv(s) : 1 });
      heldSpellbook[normSub(n)] = 1;
      var t2 = (s && s.name_zh) || n;
      if (spellability && s && (next.spellsText || '').indexOf('### ' + t2) === -1) {
        next.spellsText = appendSpellBlock(next.spellsText, s, spellability, next);
      }
    });
  }

  function plainText(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number') return String(v);
    if (Array.isArray(v)) return v.map(plainText).join('');
    if (v && typeof v === 'object') {
      if (typeof v.entries_zh === 'string') return v.entries_zh;
      if (Array.isArray(v.entries_zh)) return v.entries_zh.map(plainText).join('\n');
      return plainText(v.text || v.label_zh || v.name_zh || '');
    }
    return '';
  }
  function plainDesc(sp) {
    if (Array.isArray(sp.entries_zh)) return sp.entries_zh.join('\n');
    if (Array.isArray(sp.entries)) return sp.entries.join('\n');
    return String(sp.desc_zh || sp.desc_en || sp.desc || '');
  }

  /** Append a spell block to spellsText, same layout as v2 addSpell. */
  function appendSpellBlock(text, spell, ability, ch) {
    var name = spell.name_zh || spellName(spell);
    var lv = spellLv(spell);
    var sc = (ch.abilities || {})[ability];
    var m = abilityMod(sc);
    var pb = 2 + Math.floor((Math.max(1, totalLevel(ch)) - 1) / 4);
    var parts = [];
    if (spell.school) parts.push('學派: ' + spell.school);
    if (lv > 0) parts.push('法術攻勢: +' + (pb + m) + ' | 豁免DC: ' + (8 + pb + m));
    if (spell.time && spell.time.length) parts.push('施法時間: ' + spell.time.map(function (t) { return t.number + ' ' + t.unit; }).join(', '));
    if (spell.range && spell.range.distance) parts.push('射程: ' + (spell.range.distance.amount || '') + ' ' + (spell.range.distance.type || ''));
    if (spell.components) parts.push('成分: ' + Object.keys(spell.components).filter(function (k) { return spell.components[k]; }).join(', ').toUpperCase());
    if (spell.duration && spell.duration.length) parts.push('持續: ' + spell.duration.map(function (d) {
      return d.type === 'instant' ? '瞬間' : (d.duration ? d.duration.amount + ' ' + d.duration.type : d.type);
    }).join(', '));
    if (spell.ritual) parts.push('【儀式】');
    var desc = plainDesc(spell);
    var block = '### ' + name + '\n' + parts.filter(Boolean).join(' | ');
    if (desc) block += '\n\n' + desc.trim();
    var base = String(text || '').replace(/\s+$/, '');
    return (base ? base + '\n\n' : '') + block;
  }

  // @@WIZ_COMMIT12@@

  var API = {
    createWizardState: createWizardState,
    open: openWizard,
    cancel: cancel,
    currentStep: currentStep,
    chooseClass: chooseClass,
    chooseSubclass: chooseSubclass,
    setAsi: setAsi,
    setChoices: setChoices,
    setHp: setHp,
    setSpells: setSpells,
    fillSpellsAuto: fillSpellsAuto,
    clearCurrentStep: clearCurrentStep,
    next: next,
    prev: prev,
    canCommit: canCommit,
    commit: commit,
    commitResult: commitResult,
    dispose: dispose,
    totalLevel: totalLevel,
    isLocalWorld: isLocalWorld,
    classLabel: classLabel,
    _MAPPABLE_CHOICE_KINDS: MAPPABLE_CHOICE_KINDS,
    _clone: clone
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else { global.DND5E_LEVELUP_WIZARD = API; global.LevelUpWizard = API; }
})(typeof window !== 'undefined' ? window : global);
