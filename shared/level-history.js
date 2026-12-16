/* shared/level-history.js
 * Adventurer Book phase C: per-class level history + per-level edit (pure logic, no DOM/Vue).
 * Depends on shared/level-rules.js and the rules exposed by shared/levelup-wizard.js.
 * UMD: Node module.exports, browser window.DND5E_LEVEL_HISTORY.
 * Rules: never mutates the input character; every function returns a NEW character object.
 *        Strict mode reuses the wizard's validation; free mode relaxes counts/prereqs only.
 *        DM-hosted worlds are view-only (never written, never pending-sync).
 */
(function (global) {
  'use strict';
  var L = (typeof module !== 'undefined' && module.exports) ? require('./level-rules.js')
    : (global.DND5E_LEVEL_RULES || global.LevelRules);
  var W = (typeof module !== 'undefined' && module.exports) ? require('./levelup-wizard.js')
    : (global.DND5E_LEVELUP_WIZARD || global.LevelUpWizard);

  var ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  var ABILITY_ZH = { str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '感知', cha: '魅力' };
  var SPELL_GROUPS = ['cantrips', 'known', 'prepared', 'spellbook'];
  var SPELL_GROUP_ZH = { cantrips: '戲法', known: '已知法術', prepared: '準備法術', spellbook: '法術書' };
  // Skill values are stored as Chinese sheet keys; English aliases keep older records valid.
  var SKILLS = [
    ['雜技', 'Acrobatics', '敏捷', '平衡、翻滾與靈巧移動'], ['動物馴養', 'Animal Handling', '感知', '安撫、控制或判讀動物'],
    ['奧秘', 'Arcana', '智力', '辨識魔法、法術與奧術知識'], ['運動', 'Athletics', '力量', '攀爬、游泳、跳躍與角力'],
    ['欺瞞', 'Deception', '魅力', '說服他人相信不實內容'], ['歷史', 'History', '智力', '回想歷史、人物與文明知識'],
    ['洞察', 'Insight', '感知', '判讀意圖與情緒'], ['威嚇', 'Intimidation', '魅力', '以威脅或壓迫影響他人'],
    ['調查', 'Investigation', '智力', '搜索線索並推理'], ['醫藥', 'Medicine', '感知', '診斷傷病與穩定傷者'],
    ['自然', 'Nature', '智力', '辨識地形、動植物與自然循環'], ['察覺', 'Perception', '感知', '注意周遭細節與危險'],
    ['表演', 'Performance', '魅力', '以音樂、舞蹈或演出吸引觀眾'], ['說服', 'Persuasion', '魅力', '以誠意、禮節或理由影響他人'],
    ['宗教', 'Religion', '智力', '回想神祇、儀式與宗教知識'], ['巧手', 'Sleight of Hand', '敏捷', '扒竊、藏物與精細手法'],
    ['隱匿', 'Stealth', '敏捷', '躲藏與悄然移動'], ['求生', 'Survival', '感知', '追蹤、覓食、辨向與野外生存']
  ];
  var SOURCE_OK = { PHB: 1, XGE: 1, TCE: 1 };
  // 專精（Expertise）＝在既有熟練上加倍熟練加值，並非首次取得熟練。盜賊 L1／L6、吟遊詩人 L3／L10。
  var EXPERTISE_LABEL_ZH = '專精（熟練加倍）';
  // class-choices 的 label_zh 已載明「熟練加倍」時直接沿用；此常數僅作缺少定義時的回退。
  var EXPERTISE_HELP = '熟練加倍·非首次熟練';
  var FEAT_UNVERIFIABLE = { 'Archery': 1, 'Defense': 1, 'Dueling': 1, 'Great Weapon Fighting': 1,
    'Protection': 1, 'Two-Weapon Fighting': 1, 'Blind Fighting': 1, 'Interception': 1,
    'Superior Technique': 1, 'Thrown Weapon Fighting': 1, 'Unarmed Fighting': 1,
    'Blessed Warrior': 1, 'Druidic Warrior': 1 };

  function low(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function err(code, extra) {
    var o = { ok: false, error: code };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  function arr(s) { return Array.isArray(s) ? s.slice() : []; }
  function uniqNames(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (x) { var n = typeof x === 'string' ? x : '';
      if (!n || seen[low(n)]) return; seen[low(n)] = 1; out.push(n); });
    return out;
  }
  function clsKey(c) { return low(c && (c.name_en || c.name)); }
  function normSub(s) { return low(s); }

  function findChar(ctx, ch) { return ch || null; }

  /** ctx: { classChoices, spells, feats, abilityDefs, worlds?, localWorldId? } */
  function ctxFrom(ctx) {
    ctx = ctx || {};
    return {
      classChoices: ctx.classChoices || ctx.choices || null,
      spells: ctx.spells || [],
      feats: ctx.feats || [],
      abilityDefs: ctx.abilityDefs || [],
      worlds: ctx.worlds || [],
      localWorldId: ctx.localWorldId || null
    };
  }

  function worldOf(ctx, wid) {
    var list = ctx.worlds || [];
    for (var i = 0; i < list.length; i++) if (list[i] && (list[i].id === wid || list[i].worldId === wid)) return list[i];
    return null;
  }
  /** A world is editable only when local (default world id or type local/solo). Unknown ids are safe (local). */
  function isLocalWorld(ctx, wid) {
    if (!wid) return false;
    if (ctx.localWorldId && wid === ctx.localWorldId) return true;
    var w = worldOf(ctx, wid);
    if (!w) return true;
    return !!(w.type === 'local' || w.type === 'solo');
  }
  function isDmWorld(ctx, wid) {
    var w = worldOf(ctx, wid);
    return !!(w && w.type === 'dm');
  }

  function subLevelOf(ctx, clsK) {
    var sc = ((ctx.classChoices || {}).subclasses || {})[clsK] || {};
    if (Number(sc.level) > 0) return Number(sc.level);
    return { barbarian: 3, bard: 3, cleric: 1, druid: 2, fighter: 3, monk: 3, paladin: 3,
      ranger: 3, rogue: 3, sorcerer: 1, warlock: 1, wizard: 2, artificer: 3 }[clsK] || 3;
  }
  function subclassList(ctx, clsK) {
    var sc = ((ctx.classChoices || {}).subclasses || {})[clsK] || {};
    return (sc.list || []).map(function (s) { return s.name_en; });
  }
  function subLabelName(ctx, clsK, en) {
    var list = (((ctx.classChoices || {}).subclasses || {})[clsK] || {}).list || [];
    for (var i = 0; i < list.length; i++) if (low(list[i].name_en) === low(en)) return list[i].name_zh || list[i].name_en;
    return en;
  }
  function classNameZh(ctx, clsK) {
    var d = (((ctx.classChoices || {}).classes || {})[clsK]) || {};
    return d.name_zh || clsK;
  }
  function choiceDef(ctx, clsK, ck) {
    return (((ctx.classChoices || {}).choices || {})[clsK] || {})[ck] || null;
  }
  function choiceLabelZh(ctx, clsK, ck) {
    var d = choiceDef(ctx, clsK, ck);
    return (d && (d.label_zh || d.label)) || ck;
  }
  function optionLabel(ctx, clsK, ck, name) {
    var d = choiceDef(ctx, clsK, ck);
    var list = (d && d.options) || [];
    for (var i = 0; i < list.length; i++) {
      if (low(list[i].name_en) === low(name) || low(list[i].name_zh) === low(name)) return list[i].name_zh || list[i].name_en || name;
    }
    return name;
  }

  function abilityTotal(ch, k) {
    return (Number(((ch || {}).abilities || {})[k]) || 10) + (Number(((ch || {}).abilityBonus || {})[k]) || 0);
  }
  function capOf(ctx, k) {
    var defs = ctx.abilityDefs || [];
    for (var i = 0; i < defs.length; i++) if (defs[i] && defs[i].key === k && Number(defs[i].max) > 0) return Number(defs[i].max);
    return 20;
  }
  function spellNameObj(s) { return s && (s.name_en || s.name) || ''; }

  // ---- spell option candidates (wizard-compatible) ----
  // Availability probe at a class level; only this class is on the probe character.
  function availAt(ctx, clsK, lv, sub) {
    var probe = { classes: [{ name_en: clsK, level: lv, subclass_en: sub || null }] };
    var res = L.spellsAvailableFor(probe, ctx.spells, ctx.classChoices);
    var out = [];
    var mx = 0;
    Object.keys(L.spellSlotsFor(probe).slots || {}).forEach(function (k) { mx = Math.max(mx, Number(k) || 0); });
    (res || []).forEach(function (x) {
      var s = x.spell || x;
      var slv = Number(s.level) || 0;
      if (slv > 0 && slv > mx) return; // no slot for it at this class level yet
      var n = spellNameObj(s);
      if (n) out.push({ name: n, level: Number(s.level) || 0 });
    });
    return out;
  }
  function seenAtOrBelow(entries, key, level) {
    var s = {};
    entries.forEach(function (e) { if (e && e.level <= level) (e[key] || []).forEach(function (n) { s[low(n)] = 1; }); });
    return s;
  }
  function ownedBefore(ctx, entries, level) {
    var s = {};
    entries.forEach(function (e) { if (!e || e.level >= level) return;
      SPELL_GROUPS.forEach(function (g) { (e[g] || []).forEach(function (n) { s[low(n)] = 1; }); });
    });
    return s;
  }
  function spellCandidates(ctx, clsK, lv, sub, group, seen) {
    var av = availAt(ctx, clsK, lv, sub);
    var out = [];
    av.forEach(function (s) {
      if (group === 'cantrips') { if (s.level !== 0) return; }
      else if (s.level < 1) return;
      if (seen && seen[low(s.name)]) return;
      out.push(s.name);
    });
    return uniqNames(out);
  }

  // ---- requirements per class level (mirrors planLevelUp, without subclass-pending replan) ----
  function clampLv(s) { var n = Math.floor(Number(s)); return isNaN(n) ? 0 : n; }
  /** req = { level, subclass?:bool, asi?:bool, choices:[{key,kind,label_zh,count,subclassOption}], spells:{...}, hpGain } */
  function requirements(ctx, clsK, lv, curSub) {
    lv = clampLv(lv);
    var req = { level: lv, subclass: false, asi: false, choices: [], spells: { cantrips: 0, known: 0, prepared: 0, spellbook: 0 }, hpGain: 0 };
    if (lv < 1) return req;
    var clsDef = ((ctx.classChoices || {}).classes || {})[clsK] || {};
    var asi = (clsDef.asi_levels || (L.ASI && L.ASI[clsK]) || [4, 8, 12, 16, 19]);
    var subLv = subLevelOf(ctx, clsK);
    req.subclass = lv === subLv;
    req.asi = asi.indexOf(lv) !== -1 && lv < 20;
    // Probe the step from lv-1 -> lv with the real current subclass (needs the subclass at lv-1).
    var probeLv = lv - 1;
    var probeSub = curSub || null;
    var probe = { classes: [{ name_en: clsK, level: probeLv, subclass_en: probeSub }] };
    var plan = L.planLevelUp(probe, clsK, { classChoices: ctx.classChoices, abilityMods: { int: 10, wis: 10, cha: 10 } });
    var rep = plan && !plan.error && Number(plan.newLevel) === lv;
    if (rep) {
      (plan.steps || []).forEach(function (s) {
        if (s.type === 'choice') req.choices.push({ key: s.key, kind: s.kind, label_zh: s.label_zh || choiceLabelZh(ctx, clsK, s.key), count: Number(s.count) || 0 });
        else if (s.type === 'spells') {
          SPELL_GROUPS.forEach(function (g) { req.spells[g] = Number(s[g]) || 0; });
        } else if (s.type === 'hp') req.hpGain = Number(s.gain) || 0;
        else if (s.type === 'subclass') req.subclass = true;
        else if (s.type === 'asi') req.asi = true;
      });
    }
    req.replicable = !!rep;
    return req;
  }

  var ASCIIC = { 'Eldritch Knight': 'eldritch_knight_school_picks', 'Arcane Trickster': 'arcane_trickster_school_picks' };
  // Subclass option keys (class-choices entries tagged with a specific subclass).
  function subclassOptionKeys(ctx, clsK, sub) {
    var map = ((ctx.classChoices || {}).choices || {})[clsK] || {};
    var out = [];
    Object.keys(map).forEach(function (ck) {
      var d = map[ck];
      var own = d && d.subclass ? low(d.subclass) : null;
      var isAsc = ASCIIC[sub] && ASCIIC[sub] === ck;
      if (!own && !isAsc) return;
      if (own && own !== low(sub)) return;
      out.push(ck);
    });
    return out;
  }

  // ---- legacy inference: rebuild a per-level history from what is recorded today ----
  function featTag(f) {
    if (typeof f === 'string') return f;
    return (f && (f.name_en || f.name || f.zh)) || '';
  }
  /** Split character.choices values across class-level entries by each level's requirement. */
  function spreadEntryChoices(ctx, clsK, entries, charChoices) {
    var flat = {};
    Object.keys(charChoices || {}).forEach(function (ck) { flat[ck] = uniqNames(arr(charChoices[ck]).map(function (x) { return typeof x === 'string' ? x : featTag(x); })); });
    var cursor = {};
    entries.forEach(function (e) {
      var req = requirements(ctx, clsK, e.level);
      req.choices.forEach(function (c) {
        var list = flat[c.key] || [];
        var at = cursor[c.key] || 0;
        var take = list.slice(at, at + (Number(c.count) || 0));
        cursor[c.key] = at + take.length;
        if (take.length) { if (!e.choices) e.choices = {}; e.choices[c.key] = take; }
        if (e.manualChoices === undefined) e.manualChoices = {};
        if (!e.manualChoices[c.key]) e.manualChoices[c.key] = ('inferred');
      });
    });
  }
  /** Per-level grant counts for each choice key over 1..cur (same source as the wizard: level-rules planLevelUp). */
  function grantCounts(ctx, clsK, cur, raw) {
    var out = {};
    for (var lv = 1; lv <= cur; lv++) {
      var sub = null;
      if (lv >= subLevelOf(ctx, clsK) && raw && raw.subclass_en) sub = raw.subclass_en;
      var probe = { classes: [{ name_en: clsK, level: Math.max(0, lv - 1), subclass_en: sub }] };
      var p = L.planLevelUp(probe, clsK, { classChoices: ctx.classChoices, abilityMods: { int: 10, wis: 10, cha: 10 } });
      var got = {};
      ((p && p.steps) || []).forEach(function (s) {
        if (s.type === 'choice' && Number(s.count) > 0) got[low(s.key)] = (got[low(s.key)] || 0) + Number(s.count);
      });
      out[lv] = got;
    }
    return out;
  }
  /** Spread character.classes[i].choices[key] arrays in order across the levels that grant that key. */
  function distributeEntries(ctx, clsK, cur, raw) {
    var counts = grantCounts(ctx, clsK, cur, raw);
    var defs = ((ctx.classChoices || {}).choices || {})[clsK] || {};
    // A legacy sheet may name a choice by its definition's kind (e.g. maneuvers) instead of its key.
    var alias = function (ck) {
      if (defs[ck] || !ck) return ck;
      var hit = null;
      Object.keys(defs).forEach(function (k) { if (!hit && defs[k] && low(defs[k].kind) === low(ck)) hit = k; });
      return hit || ck;
    };
    var placed = {}, unplaced = {}, cursor = {};
    var src = (raw && raw.choices) || {};
    Object.keys(src).forEach(function (ck0) {
      var ck = alias(ck0);
      var list = uniqNames(arr(src[ck0]).map(function (x) { return typeof x === 'string' ? x : featTag(x); }));
      if (!list.length) return;
      var at = 0;
      for (var lv = 1; lv <= cur && at < list.length; lv++) {
        var n = (counts[lv] || {})[low(ck)] || 0;
        if (n <= 0) continue;
        var take = list.slice(at, at + n);
        at += take.length;
        if (!take.length) continue;
        (placed[lv] = placed[lv] || {})[ck] = take;
      }
      if (at < list.length) { cursor[ck] = list.slice(at); unplaced[cur] = unplaced[cur] || {}; unplaced[cur][ck] = cursor[ck]; }
    });
    return { placed: placed, unplaced: unplaced, counts: counts };
  }
  /** Infer one class's level history (1..current level). Never printed/written unless edited. */
  function inferClass(ctx, ch, clsK) {
    clsK = low(clsK);
    var raw = null, li = -1;
    (ch.classes || []).forEach(function (c, i) { if (clsKey(c) === clsK) { raw = c; li = i; } });
    if (!raw) return null;
    var cur = clampLv(raw.level);
    // Levels already stored in levelLog are authoritative: inference fills only the gaps.
    var stored = (hasLog(raw) ? raw.levelLog : {});
    var feats = Array.isArray(ch.feats) ? ch.feats : [];
    var asiPicks = feats.filter(function (f) {
      return f && (f.type === 'feat' || (f.type === 'asi' && f.applied));
    });
    var asiCursor = 0;
    var charChoices = raw.choices || {};
    var entries = [];
    for (var lv = 1; lv <= Math.max(1, cur); lv++) {
      if (stored[String(lv)]) continue; // stored rows are never re-inferred
      var req = requirements(ctx, clsK, lv);
      var e = { level: lv, hpGain: req.hpGain, source: 'inferred', inferred: true };
      if (lv < cur) {
        // The subclass is a class-wide field today; only the acquisition level is known.
        if (req.subclass && raw.subclass_en) {
          e.subclass = raw.subclass_en; e.manualSub = false;
        } else e.manualSub = 'unrecorded';
        if (req.asi) {
          var f = asiPicks[asiCursor];
          if (f) {
            asiCursor++;
            if (f.type === 'feat') { e.asi = { type: 'feat', feat: f.name_en || f.name }; e.manualAsi = false; }
            else if (f.applied) { e.asi = { type: 'score', a: f.applied.a || firstApplied(f), b: f.applied.b, inferredFrom: 'feat' }; e.manualAsi = false; }
            else e.manualAsi = 'unrecorded';
          } else e.manualAsi = 'unrecorded';
        }
        e.manualSpells = 'unrecorded';
        entries.push(e);
      } else {
        // Current level: what is recorded now belongs here.
        if (raw.subclass_en) { e.subclass = raw.subclass_en; e.manualSub = false; }
        else e.manualSub = 'unrecorded';
        var lastAsi = asiCursor < asiPicks.length;
        if (req.asi) {
          var lf = asiPicks[asiCursor];
          if (lf) {
            asiCursor++;
            if (lf.type === 'feat') e.asi = { type: 'feat', feat: lf.name_en || lf.name };
            else if (lf.applied) e.asi = { type: 'score', a: lf.applied.a || firstApplied(lf), b: lf.applied.b, inferredFrom: 'feat' };
            e.manualAsi = false;
          } else e.manualAsi = 'unrecorded';
        }
        void lastAsi;
        // Every current-level choice recorded now goes here (not only this level's requirement),
        // because earlier levels are unknown; strict validation stays on for edits until the
        // user saves a level, which then fills the rest of the inference.
        entries.push(e);
      }
    }
    // Spread requirement picks over every inferred level below the current one (1..cur-1).
    spreadEntryChoices(ctx, clsK, entries.filter(function (x) { return x.level < cur; }), charChoices);
    // Distribute recorded choices by each level's grant counts (level-rules plan), leaving no entry at cur.
    var dist = distributeEntries(ctx, clsK, cur, raw);
    entries.forEach(function (g) {
      var got = dist.placed[g.level];
      if (got && Object.keys(got).length) { if (!g.choices) g.choices = {}; Object.keys(got).forEach(function (ck) { g.choices[ck] = got[ck]; }); }
      if (dist.unplaced[g.level] && Object.keys(dist.unplaced[g.level]).length) g.unplaced = dist.unplaced[g.level];
    });
    // Unassigned pick names (over-count or no level slot) are reported, not dropped silently.
    return { classKey: clsK, classIndex: li, level: cur, subclass: raw.subclass_en || null, entries: entries };
  }
  function firstApplied(f) {
    var a = f && f.applied || {};
    var ks = Object.keys(a);
    return ks[0] || 'str';
  }

  function hasLog(c) { return !!(c && c.levelLog && typeof c.levelLog === 'object' && Object.keys(c.levelLog).length); }
  /** entries(ctx, ch, clsK) -> {classKey, level, entries:[{level, subclass, asi, choices, spells, hpGain, source, manual, needsReview, ...}]} */
  function entries(ctx, ch, clsK) {
    var inf = inferClass(ctx, ch, clsK);
    if (!inf) return null;
    var raw = (ch.classes || [])[inf.classIndex];
    if (!hasLog(raw)) return inf;
    var out = [];
    for (var lv = 1; lv <= Math.max(1, inf.level); lv++) {
      var logged = raw.levelLog[String(lv)];
      var base = inf.entries.filter(function (row) { return row.level === lv; })[0] || { level: lv };
      if (!logged) { out.push(base); continue; }
      // Stored entries stay exactly as written (source/plan/picks); inference never rewrites them.
      var e = clone(logged);
      e.level = lv;
      e.inferred = false;
      e.source = e.source || 'edit';
      if (e.hpGain === undefined) e.hpGain = 0;
      // Unknown fields on a stored row show as 未記錄 instead of borrowing inferred values.
      if (e.subclass === undefined) e.manualSub = 'unrecorded';
      if (e.asi === undefined) e.manualAsi = 'unrecorded';
      if (e.spells === undefined) e.manualSpells = 'unrecorded';
      out.push(e);
    }
    // Merge unlogged (still inferred) early picks from the spreadsheet so the view is complete.
    // The sheet entries the log currently explains (rows without their own pick included), so an edit can
    // keep the level-less copies to the picks they belong to.
    var interp = out.filter(function (x) { return x && x.asi; })
      .map(function (x) { return x.asi.type === 'score' ? 'asi:' + JSON.stringify(sortedInc(incOf(x.asi))) : 'feat:' + low(x.asi.feat || ''); });
    try {
      Object.defineProperty(raw, 'levelLogInterpret', { value: interp, enumerable: false, configurable: true, writable: true });
    } catch (err2) { void err2; }
    return { classKey: inf.classKey, classIndex: inf.classIndex, level: inf.level, subclass: inf.subclass, entries: out, logged: true };
  }

  /** Summary rows ready for the UI (zh labels, badges). No writes. */
  function summarize(ctx0, ch, clsK) {
    var ctx = ctxFrom(ctx0);
    var v = entries(ctx, ch, clsK);
    if (!v) return null;
    var raw = (ch.classes || [])[v.classIndex] || {};
    var sl = subLevelOf(ctx, v.classKey);
    // Subclass in force: the latest one set (own row or an edit) at or before this level. A row is shown
    // once a subclass is known, at its own level, at the subclass level, or where the row carries one.
    // Display only — never written back into stored rows.
    var subInForce = null;
    var subAt = {};
    v.entries.forEach(function (e) {
      if (e && e.subclass) subInForce = e.subclass;
      subAt[e.level] = e.subclass || subInForce || raw.subclass_en || null;
    });
    var rows = v.entries.map(function (e) {
      var req = requirements(ctx, v.classKey, e.level);
      var badges = [];
      if (e.inferred) badges.push('推定');
      if (e.manual || e.source === 'manual') badges.push('已手動修改');
      if (e.needsReview) badges.push('待補');
      var parts = [];
      var shownSub = subAt[e.level];
      if (shownSub && (req.subclass || e.level >= sl || !e.inferred || !!e.subclass)) parts.push(subLabelName(ctx, v.classKey, shownSub));
      else if (!shownSub && (e.level >= sl || req.subclass)) parts.push('未記錄子職業');
      if (e.asi) {
        parts.push(e.asi.type === 'feat' ? ('專長：' + e.asi.feat)
          : ('+' + (e.asi.b ? 1 : 2) + ' ' + (ABILITY_ZH[e.asi.a] || e.asi.a) + (e.asi.b ? '、' + (ABILITY_ZH[e.asi.b] || e.asi.b) : '')));
      } else if (req.asi && e.manualAsi === 'unrecorded') parts.push('ASI 未記錄');
      Object.keys(e.choices || {}).forEach(function (ck) {
        parts.push(choiceLabelZh(ctx, v.classKey, ck) + '：' + arr(e.choices[ck]).map(function (n) { return optionLabel(ctx, v.classKey, ck, n); }).join('、'));
      });
      if (e.spells) {
        SPELL_GROUPS.forEach(function (g) { if ((e.spells[g] || []).length) parts.push(SPELL_GROUP_ZH[g] + '：' + e.spells[g].join('、')); });
      } else if (e.manualSpells === 'unrecorded' && (req.spells.cantrips + req.spells.known + req.spells.prepared + req.spells.spellbook) > 0) parts.push('法術 未記錄');
      return { level: e.level, badges: badges, summary: parts.join(' · '), hpGain: e.hpGain || 0, entry: e };
    });
    return {
      classKey: v.classKey, classNameZh: classNameZh(ctx, v.classKey), level: v.level,
      subclass: raw.subclass_en || v.subclass || null, logged: !!v.logged, rows: rows
    };
  }
  /** All classes on the character, in character order. */
  function buildHistory(ctx0, ch) {
    var ctx = ctxFrom(ctx0);
    if (!ch || !Array.isArray(ch.classes)) return { classes: [] };
    var classes = [];
    ch.classes.forEach(function (c) {
      var s = summarize(ctx, ch, clsKey(c));
      if (s) classes.push(s);
    });
    return { classes: classes };
  }

  // ---- per-level edit: strict validation + derived-field rebuild ----
  function reqChoicesFor(ctx, clsK, e, subAtLevel) {
    var req = requirements(ctx, clsK, e.level, subAtLevel);
    var out = req.choices.filter(function (c) {
      var d = choiceDef(ctx, clsK, c.key);
      return !d || !d.subclass || low(d.subclass) === low(subAtLevel);
    });
    // Subclass grants can recur after acquisition; total is cumulative, not this level's grant.
    subclassOptionKeys(ctx, clsK, subAtLevel).forEach(function (ck) {
      var d = choiceDef(ctx, clsK, ck);
      var tot = d ? Number((d.advancement && d.advancement[e.level]) || 0) : 0;
      if (tot > 0 && !out.some(function (x) { return x.key === ck; })) out.push({ key: ck, kind: d.kind, label_zh: d.label_zh || ck, count: tot, optionOnly: true });
    });
    return out;
  }
  function choiceProbe(ctx, ch, clsK, lv, inf, selected) {
    var probe = clone(ch);
    var raw = probe.classes[inf.classIndex];
    raw.level = lv;
    raw.choices = {};
    inf.entries.forEach(function (e) {
      if (e.level >= lv) return;
      Object.keys(e.choices || {}).forEach(function (key) {
        raw.choices[key] = (raw.choices[key] || []).concat(arr(e.choices[key]));
      });
    });
    Object.keys(selected || {}).forEach(function (key) {
      raw.choices[key] = (raw.choices[key] || []).concat(arr(selected[key]));
    });
    // Do not borrow later-level picks or cantrips from the final sheet.
    raw.cantrips = [];
    inf.entries.forEach(function (e) { if (e.level <= lv) raw.cantrips = raw.cantrips.concat(arr((e.spells || {}).cantrips)); });
    return probe;
  }
  /** Choices offered at exactly this class level, with option prerequisites evaluated at that level. */
  function editChoices(ctx0, ch, clsK, lv, sub, selected) {
    var ctx = ctxFrom(ctx0);
    clsK = low(clsK);
    var inf = entries(ctx, ch, clsK);
    if (!inf) return [];
    var probe = choiceProbe(ctx, ch, clsK, lv, inf, selected);
    var prior = choiceProbe(ctx, ch, clsK, lv, inf, null).classes[inf.classIndex].choices || {};
    return reqChoicesFor(ctx, clsK, { level: lv }, sub).map(function (c) {
      var d = choiceDef(ctx, clsK, c.key) || {};
      var kind = c.kind || d.kind;
      var opts = d.options || null;
      if (!opts && (kind === 'expertise' || d.pool === 'any_skills')) {
        var used = {};
        arr(prior[c.key]).forEach(function (n) { used[low(n)] = 1; });
        var sheet = (ch && ch.skills) || {};
        var anyProf = Object.keys(sheet).some(function (k) { return sheet[k] && sheet[k].proficient; });
        // Expertise needs an existing proficiency (when the sheet records any).
        var profOk = function (s) {
          if (kind !== 'expertise' || !anyProf) return true;
          return !!((sheet[s[0]] || {}).proficient || (sheet[s[1]] || {}).proficient);
        };
        // PHB Knowledge Domain: two of Arcana, History, Nature, Religion.
        var pool = c.key === 'knowledge_skills' ? { Arcana: 1, History: 1, Nature: 1, Religion: 1 } : null;
        opts = SKILLS.filter(function (s) {
          return !used[low(s[0])] && !used[low(s[1])] && (!pool || pool[s[1]]) && profOk(s);
        }).map(function (s) {
          return { name_en: s[0], name_zh: s[0], alias: s[1], ability: s[2], help_zh: s[2] + '技能：' + s[3] + '。' + (kind === 'expertise' ? EXPERTISE_HELP : ''), source: 'PHB' };
        });
        if (kind === 'expertise' && clsK === 'rogue' && !used[low('盜賊工具')]) {
          opts.push({ name_en: '盜賊工具', name_zh: '盜賊工具', alias: "Thieves' Tools", help_zh: '熟練加倍·非首次熟練：開鎖、拆除陷阱', source: 'PHB' });
        }
      }
      var isExpertise = (c.kind || d.kind) === 'expertise';
      return { key: c.key, kind: c.kind || d.kind, label_zh: isExpertise ? (EXPERTISE_LABEL_ZH || c.label_zh || d.label_zh || c.key) : (c.label_zh || d.label_zh || c.key),
        help_zh: isExpertise ? (d.help_zh || EXPERTISE_HELP) : (d.help_zh || ''),
        count: c.count, source: d.src || 'PHB', options: (opts || []).filter(function (o) {
          return o.name_en && (!o.source || SOURCE_OK[o.source]) &&
            L.checkPrereq(o, probe, clsK).ok;
        }) };
    });
  }
  function reqKeyOf(rc) { return low(rc.key); }
  /** Keys held by an entry that depend on the subclass in force: subclass-only picks and subclass spells. */
  function subDependentPicks(ctx, clsK, e, sub) {
    var out = [];
    if (!e || !e.choices) return out;
    var own = sub ? subclassOptionKeys(ctx, clsK, sub) : [];
    var defs = ((ctx.classChoices || {}).choices || {})[clsK] || {};
    Object.keys(e.choices).forEach(function (ck) {
      var d = defs[ck];
      var isSubOnly = !!(d && d.subclass) || own.indexOf(ck) !== -1;
      if (isSubOnly && (!sub || own.indexOf(ck) === -1)) out.push(ck);
    });
    return out;
  }
  /** Rough ability-13 style prerequisite check for a feat at a given class level. */
  function featPrereqOk(ctx, name, clsLevel) {
    var def = featDefOf(ctx, name);
    var p = String((def && def.prereq) || '');
    var m = p.match(/(力量|敏捷|體質|智力|感知|魅力)\s*(\d+)/);
    if (!m) return true;
    var k = { '力量': 'str', '敏捷': 'dex', '體質': 'con', '智力': 'int', '感知': 'wis', '魅力': 'cha' }[m[1]];
    var need = Number(m[2]) || 0;
    // We do not hold the character here; use the class level alone only when the feat also needs a class level.
    var lv = String(p).match(/(?:等級|level)\s*(\d+)/i);
    if (lv && Number(clsLevel) && Number(clsLevel) < Number(lv[1])) return false;
    void need; void k;
    return true;
  }
  /** Before-counting picks on a legacy sheet means a first-time record replaces them: report as affected. */
  function addLegacyBaselineAffected(ctx, clsK, inf, level, edit, affected) {
    var e = inf.entries[level - 1] || {};
    var sub = edit.subclass !== undefined ? (edit.subclass || null) : (e.subclass || null);
    var req = reqChoicesFor(ctx, clsK, { level: level }, sub);
    req.forEach(function (rc) {
      if (edit.choices !== undefined && edit.choices[rc.key] === undefined) return;
      var oldP = arr((e.choices || {})[rc.key]);
      if (oldP.length) affected.push({ level: level, reason: 'choice_changed', detail: choiceLabelZh(ctx, clsK, rc.key) + ' 原有記錄將被取代' });
    });
    var oldS = e.spells;
    if (edit.spells !== undefined && oldS) {
      SPELL_GROUPS.forEach(function (g) {
        if (arr(oldS[g]).length && edit.spells[g] !== undefined) affected.push({ level: level, reason: 'spell_changed', detail: SPELL_GROUP_ZH[g] + '原有記錄將被取代' });
      });
    }
  }
  function resultSub(entries, before, edit) {
    // Subclass in force at entry level: the latest subclass set at or before it.
    var sub = null;
    entries.forEach(function (e) {
      if (e && e.level <= before && e.subclass) sub = e.subclass;
    });
    if (edit && edit.subclass) sub = edit.subclass;
    return sub;
  }

  /** validateEdit(ctx, char, classKey, level, edit, {free}) -> {ok} | {ok:false,error} */
  function validateEdit(ctx0, ch, clsK, level, edit, opts) {
    var ctx = ctxFrom(ctx0);
    opts = opts || {};
    var free = !!opts.free;
    clsK = low(clsK);
    level = clampLv(level);
    if (!ch || !Array.isArray(ch.classes)) return err('CHAR_NOT_FOUND');
    var inf = entries(ctx, ch, clsK);
    if (!inf) return err('CLASS_NOT_FOUND');
    if (level < 1 || level > 20) return err('LEVEL_OVER_MAX', { level: level });
    if (level > inf.level) return err('ABOVE_CURRENT_LEVEL', { level: level, max: inf.level });
    edit = edit || {};
    var usedFeats = {};
    (Array.isArray(ch.feats) ? ch.feats : []).forEach(function (f) {
      if (f && (f.type === 'feat' || (!f.type && featTag(f)))) usedFeats[low(f.name_en || f.name)] = 1;
    });
    // 1) subclass (only at the subclass level)
    var sl = subLevelOf(ctx, clsK);
    var curSubAt = function () {
      var sub = null; inf.entries.forEach(function (e) { if (e.level < level && e.subclass) sub = e.subclass; }); return sub;
    };
    var sub = edit.subclass !== undefined ? edit.subclass : (inf.entries[level - 1] || {}).subclass;
    if (sub !== undefined && sub !== null && sub !== '') {
      sub = String(sub).trim();
      var list = subclassList(ctx, clsK);
      if (!list.some(function (n) { return low(n) === low(sub); })) return err('SUBCLASS_INVALID', { options: list });
      if (!free && level !== sl && low(sub) !== low(curSubAt() || '')) return err('SUBCLASS_WRONG_LEVEL', { level: level, subclassLevel: sl });
    }
    // 2) ASI / feat
    if (edit.asi !== undefined && edit.asi !== null) {
      var a = edit.asi;
      if (a.type !== 'score' && a.type !== 'feat') return err('ASI_INVALID');
      if (!free) {
        var reqA = requirements(ctx, clsK, level);
        var oldA = (inf.entries[level - 1] || {}).asi;
        if (a.type === 'feat' && oldA && oldA.type === 'feat' && low(oldA.feat) !== low(a.feat)) {
          // Replacing an established feat at a non-ASI level is a free edit only.
          if (!free) return err('NOT_ASI_LEVEL', { level: level });
        } else if (a.type === 'score' && oldA && oldA.type === 'score') {
          // Adjusting an established ASI is an edit of that pick, not a new one.
          void 0;
        } else if (!reqA.asi && !(level === inf.level && oldA)) {
          return err('NOT_ASI_LEVEL', { level: level });
        }
      }
      if (a.type === 'feat') {
        var fn = String(a.feat || '').trim();
        if (!fn) return err('FEAT_INVALID');
        if (!free) {
          if (FEAT_UNVERIFIABLE[fn]) return err('FEAT_INVALID', { reason: '無法驗證' });
          if (usedFeats[low(fn)]) return err('FEAT_DUPLICATE', { feat: fn });
          if (ctx.feats.length && !ctx.feats.some(function (f) { return low(f.name_en || f.name) === low(fn); }) && !(a.name_zh)) return err('FEAT_NOT_FOUND', { feat: fn });
        }
      } else {
        var ka = low(a.a), kb = a.b ? low(a.b) : null;
        if (ABILITY_KEYS.indexOf(ka) === -1 || (kb && ABILITY_KEYS.indexOf(kb) === -1)) return err('ABILITY_INVALID');
        if (kb && kb === ka) return err('ASI_SAME_ABILITY');
        if (!free) {
          var b0 = Object.assign({ str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, ch.abilityBonus || {});
          var inc = kb ? 1 : 2;
          var oldAsi0 = (inf.entries[level - 1] || {}).asi;
          // Effective = abilities + abilityBonus minus this level's old ASI (it is being replaced).
          var effOf = function (k) {
            var v = abilityTotal(ch, k);
            if (oldAsi0 && oldAsi0.type === 'score') {
              if (low(oldAsi0.a) === k) v -= oldAsi0.b ? 1 : 2;
              if (oldAsi0.b && low(oldAsi0.b) === k) v -= 1;
            }
            return v;
          };
          // Reversing a recorded feat at the current level can never raise totals illegally.
          var reversing = !!(oldAsi0 && oldAsi0.type === 'feat' && level === inf.level);
          if (!reversing) {
            if (effOf(ka) + inc > capOf(ctx, ka)) return err('ABILITY_CAPPED', { ability: ka });
            if (kb && effOf(kb) + 1 > capOf(ctx, kb)) return err('ABILITY_CAPPED', { ability: kb });
          }
          void b0;
        } else {
          var inc2 = kb ? 1 : 2;
          var curB = Number((ch.abilityBonus || {})[ka]) || 0;
          var oldE = inf.entries[level - 1] || {};
          var oldInc = oldE.asi && oldE.asi.type === 'score' ? ((Number((ch.abilityBonus || {})[ka]) || 0) - (oldE.asi.a === ka ? (oldE.asi.b ? 1 : 2) : (oldE.asi.b === ka ? 1 : 0))) : curB;
          var nm = Number(((ch.abilities || {})[ka]) || 10) + Math.max(0, curB) + Math.min(0, curB - oldInc + inc2);
          if (nm > 30) return err('ABILITY_HARD_CAP', { ability: ka, cap: 30 });
        }
      }
    }
    // 3) choices (record the subclass on the level the pick belongs to, not only at its acquisition level)
    var effectiveSub = sub || curSubAt() || inf.subclass;
    var reqC = editChoices(ctx, ch, clsK, level, effectiveSub, edit.choices);
    if (!free && edit.choices) {
      var recorded = ((inf.entries[level - 1] || {}).choices || {});
      var recordedSub = (inf.entries[level - 1] || {}).subclass || curSubAt() || inf.subclass;
      for (var ck in edit.choices) {
        if (!Object.prototype.hasOwnProperty.call(edit.choices, ck)) continue;
        if (reqC.some(function (c) { return c.key === ck; })) continue;
        // Unchanged legacy picks may be carried forward, never newly introduced at a wrong level.
        if (low(recordedSub) === low(effectiveSub) && JSON.stringify(edit.choices[ck]) === JSON.stringify(recorded[ck])) continue;
        if (arr(edit.choices[ck]).length) return err('CHOICE_WRONG_LEVEL', { key: ck, level: level });
      }
    }
    for (var ci = 0; ci < reqC.length; ci++) {
      var rc = reqC[ci];
      var picked = edit.choices && edit.choices[rc.key] !== undefined ? arr(edit.choices[rc.key]) : arr(((inf.entries[level - 1] || {}).choices || {})[rc.key]);
      if (picked.length && picked.some(function (x) { return typeof x !== 'string'; })) return err('CHOICE_NON_STRING', { key: rc.key });
      if (free) {
        picked = picked.map(function (x) { return String(x).trim(); }).filter(Boolean);
        continue;
      }
      if (picked.length !== Number(rc.count)) return err(picked.length < rc.count ? 'CHOICE_UNDER' : 'CHOICE_OVER', { key: rc.key, need: rc.count, got: picked.length });
      var seen = {};
      var def = choiceDef(ctx, clsK, rc.key);
      var opts = rc.options.length ? rc.options.reduce(function (a, o) { a.push(o.name_en); if (o.alias) a.push(o.alias); return a; }, []) : null;
      for (var pi = 0; pi < picked.length; pi++) {
        var n = String(picked[pi]).trim();
        if (!n) return err('CHOICE_EMPTY', { key: rc.key });
        if (seen[low(n)]) return err('CHOICE_DUPLICATE', { key: rc.key, name: n });
        seen[low(n)] = 1;
        if (opts && !opts.some(function (o) { return low(o) === low(n); })) return err('CHOICE_NOT_AVAILABLE', { key: rc.key, name: n });
      }
      void def;
    }
    // 4) spells
    var reqS = requirements(ctx, clsK, level).spells;
    // The current level often has no plan step: what it adds is recorded on the sheet, unknown.
    var sp = edit.spells !== undefined ? edit.spells : (inf.entries[level - 1] || {}).spells;
    if (!sp) {
      var anyReq = reqS.cantrips + reqS.known + reqS.prepared + reqS.spellbook;
      if (anyReq && edit.spells !== undefined) sp = edit.spells;
      else { sp = null; }
    }
    // Legacy current-level sheets do not know which spells were added at which level; only the
    // groups the caller actually edited are count-checked there (option validity still applies).
    var touched = null;
    if (sp && level === inf.level && edit.spells !== undefined && edit.spells) {
      touched = {};
      SPELL_GROUPS.forEach(function (g) { if (edit.spells[g] !== undefined) touched[g] = 1; });
    }
    if (sp) {
      var ssub = sub || curSubAt();
      var seen0 = ownedBefore(ctx, inf.entries, level);
      var prevAt = seenAtOrBelow(inf.entries.filter(function (e) { return e.level < level; }), 'known', level);
      var spellFail = null;
      try {
      SPELL_GROUPS.forEach(function (g) {
        if (spellFail) return;
        var got = arr(sp[g]);
        if (got.some(function (x) { return typeof x !== 'string'; })) { spellFail = { code: 'SPELL_NON_STRING', group: g }; return; }
        if (free) return;
        if (touched && !touched[g]) { touched[g] = 2; return; }
        if (got.length !== (reqS[g] || 0)) throw { code: got.length < (reqS[g] || 0) ? 'SPELL_UNDER' : 'SPELL_OVER', group: g, need: reqS[g] || 0, got: got.length };
        var cand = spellCandidates(ctx, clsK, level, ssub, g, g === 'cantrips' ? seen0 : prevAt);
        var sg = {};
        got.forEach(function (x) {
          if (!x) throw { code: 'SPELL_EMPTY', group: g };
          if (sg[low(x)]) throw { code: 'SPELL_DUPLICATE', group: g, name: x };
          sg[low(x)] = 1;
          if (g === 'cantrips' && seen0[low(x)]) throw { code: 'SPELL_ALREADY_KNOWN', group: g, name: x };
          if (!cand.some(function (c) { return low(c) === low(x); })) throw { code: 'SPELL_NOT_AVAILABLE', group: g, name: x };
        });
      });
      } catch (ex) { if (ex && ex.code) spellFail = ex; else throw ex; }
      if (spellFail) return err(spellFail.code, spellFail);
      // 魔能騎士／詭術師學派名額與必學戲法（只檢查本次實際驗過的組別）
      if (!free && L.checkSchoolPicks) {
        var chkK = !touched || touched.known === 1;
        var chkC = (!touched || touched.cantrips === 1) && (reqS.cantrips || 0) > 0;
        if (chkK || chkC) {
          var priorK = [];
          inf.entries.forEach(function (e) { if (e && e.level < level) var es = e.spells || {}; priorK = priorK.concat(arr(e.known), arr(e.spellbook), arr(es.known), arr(es.spellbook)); });
          var scr = L.checkSchoolPicks({ classKey: clsK, subclass: ssub, level: level, spells: ctx.spells,
            priorKnown: priorK, pickedKnown: chkK ? arr(sp.known) : [],
            priorCantrips: Object.keys(seen0), pickedCantrips: arr(sp.cantrips), checkCantrips: chkC });
          if (scr && !scr.ok) return err(scr.code, { need: scr.need, got: scr.got, name: scr.name });
        }
      }
    }
    return { ok: true };
  }

  var FEAT_ZH = {};
  function featDefOf(ctx, name) {
    var l = ctx.feats || [];
    for (var i = 0; i < l.length; i++) {
      var n = l[i] && (l[i].name_en || l[i].name || l[i].zh);
      if (n && low(n) === low(name)) return l[i];
    }
    return null;
  }
  function incOf(asi) {
    var o = {};
    if (!asi || asi.type !== 'score') return o;
    o[low(asi.a)] = (o[low(asi.a)] || 0) + (asi.b ? 1 : 2);
    if (asi.b) o[low(asi.b)] = (o[low(asi.b)] || 0) + 1;
    return o;
  }

  function sortedInc(o) { var r = {}; Object.keys(o || {}).sort().forEach(function (k) { if (o[k]) r[k] = o[k]; }); return r; }
  /** Stable key for a sheet ASI (score) or feat copy; mirrors rebuild's pickOf(). */
  function pickKeyOf(asi) {
    return asi.type === 'score' ? 'asi:' + JSON.stringify(sortedInc(incOf(asi))) : 'feat:' + low(asi.feat || '');
  }
  /** Sheet ASI/feat copies in order (the same list inferClass walks). */
  function sheetPicks(ch) {
    return (Array.isArray(ch && ch.feats) ? ch.feats : []).filter(function (f) {
      return f && (f.type === 'feat' || (f.type === 'asi' && f.applied));
    });
  }

  /** Which sheet ASI/feat entry each level of this class explains (as seen in the level history view). */
  function entryInterpretations(ctx, ch, clsK) {
    var raw = null;
    (ch.classes || []).forEach(function (c) { if (clsKey(c) === clsK) raw = c; });
    if (!raw) return [];
    var out = [];
    try {
      var v = entries(ctx, ch, clsK);
      (v && v.entries || []).forEach(function (e) {
        if (!e || !e.asi) return;
        out.push(e.asi.type === 'score' ? 'asi:' + JSON.stringify(sortedInc(incOf(e.asi))) : 'feat:' + low(e.asi.feat || ''));
      });
    } catch (e) { void e; }
    return out;
  }

  /** Edit one class level. Returns {ok, character, affected} or {ok:false,error}. Input is never mutated. */
  function applyEdit(ctx0, ch, clsK, level, edit, opts) {
    var ctx = ctxFrom(ctx0);
    opts = opts || {};
    var free = !!opts.free;
    var wid = opts.worldId || null;
    if (!ch) return err('CHAR_NOT_FOUND');
    if (wid && !isLocalWorld(ctx, wid)) return err(isDmWorld(ctx, wid) ? 'DM_WORLD_READONLY' : 'LOCAL_ONLY');
    var v = validateEdit(ctx, ch, clsK, level, edit, { free: free });
    if (!v.ok) return v;
    clsK = low(clsK);
    level = clampLv(level);
    edit = edit || {};
    var nc = clone(ch);
    var ci = -1;
    (nc.classes || []).forEach(function (c, i) { if (clsKey(c) === clsK) ci = i; });
    if (ci === -1) return err('CLASS_NOT_FOUND');
    var cls = nc.classes[ci];
    var inf = inferClass(ctx, ch, clsK);
    // Inferred rows are only a view of the sheet in editable range (< current level); levels at or
    // above it must not come through as stored filler, whatever earlier checks promoted.
    var infCur = clampLv((((ch.classes || [])[inf.classIndex] || {}).level));
    inf.entries.forEach(function (e) { if (e && e.level >= infCur && e.source === 'inferred') e.inferred = true; });
    var sl = subLevelOf(ctx, clsK);
    var prevLog = cls.levelLog && typeof cls.levelLog === 'object' ? cls.levelLog : {};
    // Rows stored before this edit (the edit level itself becomes a stored 'edit' row).
    var storedAt = function (lv) {
      if (prevLog[String(lv)] && (!inf.entries[lv - 1] || inf.entries[lv - 1].inferred)) inf.entries[lv - 1] = clone(prevLog[String(lv)]);
      return inf.entries[lv - 1] || {};
    };
    var subBefore = null;
    inf.entries.forEach(function (e) { if (e.level < level && e.subclass) subBefore = e.subclass; });
    var oldSubAt = storedAt(level).subclass;
    var newSub = edit.subclass !== undefined ? (edit.subclass ? String(edit.subclass).trim() : null) : oldSubAt;
    var subInForce = newSub || subBefore;
    // "Affected" = replacing what earlier levels already established (subclass / feat / ASI).
    var affected = [];
    var oldE = storedAt(level);
    // The sheet ASI/feat copy this level stood for before the edit (see entries()); computed before
    // any row is promoted, so a single-entry log still knows which copy it replaced.
    var explainedBasis = null;
    if (oldE.asi) {
      explainedBasis = oldE.asi.type === 'score' ? pickKeyOf(oldE.asi) : 'feat:' + low(oldE.asi.feat || '');
    } else {
      // A stored wizard row may say it took an ASI only in its plan; the sheet copy it stood for is
      // then the one inference picked for this level before any promotion.
      var plannedAsi = (oldE.plan && (oldE.plan.steps || []).some(function (s) { return s.type === 'asi'; }));
      if (plannedAsi || oldE.inferred || oldE.source === 'inferred') {
        var orig0 = inf.entries[level - 1];
        if (orig0 && orig0.asi) explainedBasis = orig0.asi.type === 'score' ? pickKeyOf(orig0.asi) : 'feat:' + low(orig0.asi.feat || '');
        // Inference has no row here (this level is stored): fall back to the class's ASI count, which
        // matches the first sheet copy it would have picked for this level.
        if (!explainedBasis && ch) {
          var picks = sheetPicks(ch);
          var asiIdx = 0;
          for (var lvx = 1; lvx <= level; lvx++) {
            if (requirements(ctx, clsK, lvx).asi) {
              if (lvx < level) asiIdx++;
              else {
                var pk = picks[asiIdx];
                explainedBasis = !pk ? null : (pk.type === 'feat' ? 'feat:' + low(pk.name_en || pk.name || '')
                  : pickKeyOf({ type: 'score', a: firstApplied(pk), b: (pk.applied || {}).b ? Object.keys(pk.applied).filter(function (k2) { return k2 !== firstApplied(pk); })[0] : undefined }));
              }
            }
          }
        }
      }
    }
    if (oldSubAt && newSub && low(oldSubAt) !== low(newSub)) affected.push({ level: level, reason: 'subclass_changed', detail: '子職業由 ' + oldSubAt + ' 改為 ' + newSub + '（本級及之後的子職業選項需重檢）' });
    var asiChanged = false;
    if (edit.asi !== undefined) {
      var oldTxt = oldE.asi && oldE.asi.type;
      var newTxt = edit.asi && edit.asi.type;
      var norm = function (v) {
        if (!v) return null;
        if (v.type === 'feat') return { type: 'feat', feat: low(v.feat) };
        return { type: 'score', a: low(v.a), b: v.b ? low(v.b) : null };
      };
      asiChanged = JSON.stringify(norm(edit.asi)) !== JSON.stringify(norm(oldE.asi));
      if (asiChanged && oldE.asi && oldTxt !== newTxt) {
        // First-time record vs replacing an established pick: only a real replacement cascades.
        affected.push({ level: level, reason: 'asi_changed', detail: 'ASI／專長紀錄改寫' });
      }
    }
    // Build the edit entry.
    var entry = {
      level: level, hpGain: (Number(oldE.hpGain) || 0),
      source: 'edit', at: opts.now || Date.now()
    };
    // The sheet ASI/feat copy the row stood for before this edit (see entries()); an edit that
    // replaces the pick must also drop that copy, even when few rows were stored.
    if (explainedBasis) entry.replacesPick = explainedBasis;
    if (free) { entry.manual = true; entry.source = 'manual'; }
    if (newSub) entry.subclass = newSub;
    if (edit.asi !== undefined) {
      if (edit.asi) {
        var a = clone(edit.asi);
        if (a.type === 'feat') { a.feat = String(a.feat).trim(); }
        else { a.a = low(a.a); a.b = a.b ? low(a.b) : undefined; if (!a.b) delete a.b; }
        entry.asi = a;
      }
    } else if (oldE.asi) entry.asi = clone(oldE.asi);
    var chIn = edit.choices !== undefined ? edit.choices : oldE.choices;
    if (chIn) {
      var clean = {};
      Object.keys(chIn).forEach(function (ck) { var l = uniqNames(arr(chIn[ck]).map(String)); if (l.length) clean[ck] = l; });
      entry.choices = clean;
    }
    var spIn = edit.spells !== undefined ? edit.spells : oldE.spells;
    if (spIn) {
      var spm = {};
      SPELL_GROUPS.forEach(function (g) { spm[g] = uniqNames(arr(spIn[g]).map(String)); });
      entry.spells = spm;
    }
    if (!free) addLegacyBaselineAffected(ctx, clsK, inf, level, edit, affected);
    if (free) {
      var valid = {};
      Object.keys(entry.choices || {}).forEach(function (ck) { valid[ck] = arr(entry.choices[ck]).filter(function (n) { return typeof n === 'string' && n.trim(); }); });
      entry.choices = valid;
      entry.manualSub = !!newSub ? false : 'unrecorded';
      entry.manualAsi = entry.asi ? false : 'unrecorded';
      entry.manualSpells = entry.spells ? false : 'unrecorded';
    }
    // levels[1..20] for this class: stored rows are kept untouched, inference fills only the gaps,
    // and only the edited level becomes a real 'edit' row.
    var newLevels = {}, inferredRows = {};
    inf.entries.forEach(function (e) {
      // `e` already is the stored copy when one exists (see storedAt); otherwise it was inferred.
      if (!e.inferred) { newLevels[e.level] = e; return; }
      newLevels[e.level] = clone(e); inferredRows[e.level] = 1;
    });
    Object.keys(prevLog).forEach(function (k) { if (!newLevels[k]) newLevels[k] = clone(prevLog[k]); });
    newLevels[level] = entry;
    delete inferredRows[level];
    // Choice keys this edit emptied/removed or whose names changed versus the stored edit level.
    var replacedKeys = [], sharedKeys = [];
    if (edit.choices && oldE.choices) {
      Object.keys(oldE.choices).forEach(function (ck) {
        var had = arr(oldE.choices[ck]), now = arr(edit.choices[ck]);
        // A pick the edit kept (only a changed subset) is not "removed"; an emptied list is.
        var kept = had.some(function (n) { return now.some(function (m) { return low(m) === low(n); }); });
        if (had.length && !kept) replacedKeys.push(ck);
        if (had.length && now.length && had.some(function (n) { return now.some(function (m) { return low(m) === low(n); }); }) && had.length !== now.length) sharedKeys.push(ck);
      });
    }
    // Later levels that depend on replaced values need review.
    var laterSub = newSub || (function () { var s4 = null; Object.keys(newLevels).forEach(function (kk) { var x = newLevels[kk]; if (x && Number(kk) < level && !x.inferred && x.subclass) s4 = x.subclass; }); return s4; })();
    Object.keys(newLevels).forEach(function (k) {
      var lv = Number(k);
      if (lv <= level || !newLevels[k]) return;
      var e = newLevels[k];
      var reasons = [];
      // A later level must carry the subclass in force after the edit.
      var subNow = newSub || laterSub;
      // Only rows that stored a subclass (the inferred copy is never mutated) and hold subclass-dependent
      // picks are refreshed: later levels must carry the new subclass there.
      var subPicks = subDependentPicks(ctx, clsK, e, subNow);
      // Review only where picks actually depend on the replaced subclass / feat prerequisite.
      if (oldSubAt && low(oldSubAt) !== low(newSub || '') && subPicks.length) reasons.push('subclass_changed');
      // A pick this edit removed from the same class leaves later levels that still hold it invalid.
      var lostKeys = {};
      // Picks shared with later levels (e.g. a maneuver pool that still counts as one list): list them
      // in `affected` so the user can re-pick, but never strip them from the later level.
      var hadByKey = (oldE.choices || {}), nowByKey = (edit.choices || {});
      (sharedKeys || []).forEach(function (ck) {
        if (arr((e.choices || {})[ck]).length) lostKeys[ck] = 1;
      });
      if (!reasons.length && Object.keys(lostKeys).length) reasons.push('choice_changed');
      void hadByKey;
      if (asiChanged && edit.asi && edit.asi.type === 'feat' && oldE.asi && oldE.asi.type === 'feat') {
        if (low(oldE.asi.feat) !== low(edit.asi.feat) && e.asi && e.asi.type === 'feat' && !featPrereqOk(ctx, e.asi.feat, k)) reasons.push('feat_changed');
      }
      // Unaffected later levels are carried over as-is (no review needed, no noise).
      if (!reasons.length) return;
      var why = reasons[0];
      e.needsReview = true;
      e.needsReviewReason = why;
      // Remove picks that no longer satisfy the new prerequisites / subclass.
      var bound = subPicks.slice();
      Object.keys(lostKeys).forEach(function (ck) { if (sharedKeys.indexOf(ck) !== -1) delete lostKeys[ck]; else if (bound.indexOf(ck) === -1) bound.push(ck); });
      // Subclass-bound choices (incl. the maneuver pool) are removed; a pick list shared with later
      // levels was already reported through `lostKeys` above.
      // A reviewed level carries the new subclass (it is only reviewed when its picks depend on it).
      if (why === 'subclass_changed' && subNow) e.subclass = subNow;
      if (bound.length && e.choices) {
        bound.forEach(function (ck) { delete e.choices[ck]; });
        if (!Object.keys(e.choices).length) delete e.choices;
      }
      if (why === 'feat_changed' && e.asi && e.asi.type === 'feat') { e.needsReviewReason = 'feat_changed'; }
      newLevels[k] = e;
      affected.push({ level: lv, reason: why, detail: '第 ' + lv + ' 級標為待補' });
    });
    if (affected.length && !opts.confirmAffected) {
      return { ok: false, error: 'AFFECTED', affected: affected, requiresConfirm: true };
    }
    // Normalize log keys.
    var log = {};
    Object.keys(newLevels).map(Number).sort(function (a2, b2) { return a2 - b2; }).forEach(function (lv) { if (lv >= 1 && newLevels[lv]) log[String(lv)] = newLevels[lv]; });
    cls.levelLog = log;
    // Record which rows were filled by inference right before rebuilding derived fields.
    var inferredList = Object.keys(inferredRows).map(Number);
    Object.defineProperty(cls, 'levelLogInferred', { value: inferredList, enumerable: false, configurable: true, writable: true });
    // Levels above the class's current level cannot be stored (would corrupt the history).
    Object.keys(log).forEach(function (kk) { if (Number(kk) > (Number(cls.level) || 0)) delete log[kk]; });
    // The bookmark is only meaningful for this pass; never let it reach storage or the returned object.
    var writeOut = function () { try { delete cls.levelLogInferred; } catch (err) { void err; } };
    var out = rebuild(ctx, nc, clsK, ch);
    writeOut();
    if (out.ok) out.affected = affected;
    return out;
  }

  function previewEdit(ctx0, ch, clsK, level, edit, opts) {
    var ctx = ctxFrom(ctx0);
    var r = applyEdit(ctx, ch, clsK, level, edit, Object.assign({}, opts || {}, { confirmAffected: true, _preview: true }));
    if (!r.ok) return r;
    return { ok: true, affected: r.affected || [], character: r.character };
  }

  function rebuild(ctx, nc, clsK, ch) {
    var ci = -1;
    (nc.classes || []).forEach(function (c, i) { if (clsKey(c) === clsK) ci = i; });
    var cls = nc.classes[ci];
    // Each sheet entry that the log was derived from was explained by one level (see entries()); that
    // interpretation travels with the view and keeps the shape it belongs to.
    var interpList = cls.levelLogInterpret;
    if (!Array.isArray(interpList) && ch) interpList = entryInterpretations(ctx, ch, clsK);
    var log = cls.levelLog || {};
    var earned = {};
    var feats = [];
    var choices = {};
    var cantrips = [];
    var spells = { cantrips: [], known: [], prepared: [], spellbook: [] };
    var lastSub = null;
    var inferredEarn = [];
    var lvls = Object.keys(log).map(Number).filter(function (n) { return n >= 1; }).sort(function (a, b) { return a - b; });
    // Only stored (non-inferred) rows own a real ASI/feat pick; infer only fills the gaps.
    var reStored = {};
    var asiAtLevel = function (lv) { return !!requirements(ctx, clsK, lv).asi; };
    // Drop the non-enumerable bookmark so it is never saved.
    var inferredMark = cls.levelLogInferred;
    if (Array.isArray(inferredMark)) inferredMark = inferredMark.slice();
    // The bookmark is only meaningful for this pass; never let it reach storage or the returned object.
    var writeOut = function () { try { delete cls.levelLogInferred; } catch (err) { void err; } };
    writeOut();
    // Bookmarked rows were filled by inference this pass; every other row is stored.
    if (Array.isArray(inferredMark)) {
      lvls.forEach(function (lv) { reStored[lv] = 1; });
      inferredMark.forEach(function (lv) { reStored[Number(lv)] = 0; });
    } else {
      // Legacy callers (no bookmark): a row is stored unless it says it was inferred.
      lvls.forEach(function (lv) { var le = log[String(lv)]; reStored[lv] = le && !le.inferred ? 1 : 0; });
    }
    lvls.forEach(function (lv) {
      var isStored = reStored[lv] === 1;
      var e = log[String(lv)];
      if (!e) return;
      if (e.subclass) lastSub = e.subclass;
      if (e.asi && e.asi.type === 'score') {
        var o = incOf(e.asi);
        // A filler (inferred) ASI only mirrors the sheet: it earns its increment only while the sheet
        // still holds a copy no stored row explains (see the tally after this loop).
        var oAbs = {};
        Object.keys(o).forEach(function (k) { oAbs[k] = (earned[k] || 0) + o[k]; if (isStored) earned[k] = oAbs[k]; });
        if (isStored) { if (e.asi) delete e.asi.inferredFrom; feats.push({ id: 'lh' + lv, type: 'asi', name: '屬性值提升', detail: asiDetail(e.asi), applied: clone(o), level: lv }); }
        else inferredEarn.push({ lv: lv, inc: o, before: oAbs });
      } else if (e.asi && e.asi.type === 'feat') {
        if (isStored) {
          var fd = featDefOf(ctx, e.asi.feat);
          feats.push({ id: 'lh' + lv, type: 'feat', name: (fd && (fd.name_zh || fd.name)) || e.asi.feat,
            name_en: (fd && fd.name_en) || e.asi.feat, source: (fd && fd.source) || 'ASI', prereq: (fd && fd.prereq) || '',
            half: !!(fd && fd.half), desc: '', level: lv });
        }
      }
      Object.keys(e.choices || {}).forEach(function (ck) { choices[ck] = (choices[ck] || []).concat(arr(e.choices[ck])); });
      if (!isStored) return; // inferred spell placements were already on the sheet
      if (e.spells) {
        SPELL_GROUPS.forEach(function (g) { spells[g] = spells[g].concat(arr(e.spells[g])); });
        arr(e.spells.cantrips).forEach(function (n) { cantrips.push(entrySpell(ctx, n, 0)); });
      }
    });
    // 1) Set abilityBonus so the total ASI earned by the log is exactly earned[k].
    var liveBonus = Object.assign({ str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }, nc.abilityBonus || {});
    // 2) Feats. The log owns one entry per stored ASI row; level-less ASI/feat shapes on the sheet are
    //    only the existing copies of those picks (wizard/e2 keep them level-less). Drop a copy only when
    //    the log still explains the same thing; other feats (manual picks) are left untouched.
    var pickOf = function (asi) {
      return asi.type === 'score' ? 'asi:' + JSON.stringify(sortedInc(incOf(asi))) : 'feat:' + low(asi.feat || '');
    };
    // Only stored rows own a pick; wizard rows without one only serve entries the sheet already holds.
    // A row recorded from what the sheet already held (isBackfillRow) mirrors the sheet; only skip it when
    // the level was re-recorded in place (its entry names the pick it now carries).
    var explained = {}, explainedNoPick = 0;
    // Rows edited over a sheet pick name the copy they replaced; drop that copy even when the
    // stored log is too sparse to have claimed it (single-entry legacy logs).
    var replacedPicks = {};
    lvls.forEach(function (lv) { var le = log[String(lv)]; if (le && le.replacesPick) replacedPicks[le.replacesPick] = true; });
    // Rows first written by this edit from what the sheet already held only mirror the sheet (their entry
    // notes why), so an edit that replaces an entry is not undone by such a backfilled row.
    lvls.forEach(function (lv) {
      var le = log[String(lv)];
      if (!le) return;
      var stored = reStored[lv] === 1 || !le.inferred; // rows predating the bookmark are stored too
      if (le.asi) {
        var mirror = le.source === 'edit' && le.basis === 'sheet';
        if (stored && !mirror) explained[pickOf(le.asi)] = (explained[pickOf(le.asi)] || 0) + 1;
      }
      else if (stored && asiAtLevel(lv) && !(le.plan && (le.plan.steps || []).length)) explainedNoPick++;
    });
    // Interpretations the view gave the sheet before this pass (see entries()); one per sheet entry.
    var explain = {};
    (Array.isArray(interpList) ? interpList : []).forEach(function (k) { explain[k] = (explain[k] || 0) + 1; });
    var asiTime = function (lv) {
      var r0 = log[String(lv)];
      return r0 && !r0.inferred ? (typeof r0.at === 'number' ? r0.at : Date.parse(String(r0.at || '')) || 0) : 0;
    };
    nc.feats = (Array.isArray(nc.feats) ? nc.feats : []).filter(function (f) {
      if (!f || /^lh/.test(String(f.id || ''))) return false;
      var rk0 = f.applied ? 'asi:' + JSON.stringify(sortedInc(f.applied)) : null;
      if (rk0 && replacedPicks[rk0]) return false;
      if ((f.type !== 'asi' && f.type !== 'feat') || f.level) return true;
      var nm = low(f.name_en || f.name || '');
      if (f.type === 'feat' && nm && replacedPicks['feat:' + nm]) return false;
      if (f.type === 'asi') {
        var rk = f.applied ? 'asi:' + JSON.stringify(sortedInc(f.applied)) : null;
        if (rk && replacedPicks[rk]) return false;
      }
      if (f.type === 'feat') {
        if (nm && explained['feat:' + nm]) return false;
        // Old wizard copies carry Date.now() as id; a nearby log time-stamp explains them.
        var twin = typeof f.id === 'number' && lvls.some(function (lv) {
          var t = asiTime(lv), row = log[String(lv)];
          return t && Math.abs(t - f.id) <= 1500 && row.asi && row.asi.type === 'feat' && low(row.asi.feat) === nm;
        });
        return !twin;
      }
      var key = f.applied ? 'asi:' + JSON.stringify(sortedInc(f.applied)) : null;
      if (key && (explained[key] || 0) > 0) { explained[key] -= 1; return false; }
      if (key && (explain[key] || 0) > 0) { explain[key] -= 1; return false; }
      if (key && explainedNoPick > 0) { explainedNoPick -= 1; return false; }
      return true;
    });
    nc.feats = (nc.feats || []).concat(feats);
    // Filler ASIs add only what a stored row does not already explain: replay the sheet's ASI copies
    // in order and let each stored ASI row claim one; only the leftovers keep their increment.
    if (inferredEarn.length) {
      var sheetLeft = (Array.isArray(nc.feats) ? nc.feats : []).filter(function (f) { return f && f.type === 'asi' && !f.level; })
        .map(function (f) { return f.applied || null; });
      lvls.forEach(function (lv) { var le = log[String(lv)]; if (le && le.asi && le.asi.type === 'score' && reStored[lv] === 1) sheetLeft.push(incOf(le.asi)); });
      inferredEarn.forEach(function (fe) {
        var key = JSON.stringify(sortedInc(fe.inc));
        var at = -1;
        for (var ii = 0; ii < sheetLeft.length; ii++) { if (sheetLeft[ii] && JSON.stringify(sortedInc(sheetLeft[ii])) === key) { at = ii; break; } }
        if (at === -1) return; // no sheet copy left: the filler does not earn it
        sheetLeft.splice(at, 1);
        Object.keys(fe.inc).forEach(function (k) { earned[k] = fe.before[k]; });
      });
      ABILITY_KEYS.forEach(function (k) { earned[k] = earned[k] || 0; });
      ABILITY_KEYS.forEach(function (k) { liveBonus[k] = earned[k] || 0; });
    }
    // Ability bonus = the total earned by the log; inferred ASI copies only explain what is on the sheet.
    lvls.forEach(function (lv) {
      var e = log[String(lv)];
      if (!e || reStored[lv] === 1 || !e.asi) return;
      if (e.asi.type === 'score' && !e.asi.inferredFrom) {
        var o0 = incOf(e.asi);
        Object.keys(o0).forEach(function (k) { liveBonus[k] = (liveBonus[k] || 0) - o0[k]; });
      }
    });
    ABILITY_KEYS.forEach(function (k) { liveBonus[k] = earned[k] || 0; });
    nc.abilityBonus = liveBonus;
    cls.choices = choices;
    if (lastSub) {
      // A recorded subclass at its acquisition level wins over a stale legacy flat field.
      var subLvRec = null;
      for (var li = 0; li < lvls.length; li++) {
        var le = log[String(lvls[li])];
        if (le && le.subclass && (subLvRec === null || lvls[li] === subLevelOf(ctx, clsK))) { subLvRec = le.subclass; if (lvls[li] === subLevelOf(ctx, clsK)) break; }
      }
      // The most recent recorded subclass (after edits it may sit on a later level) wins over older rows.
      var recent = null;
      lvls.forEach(function (lv) { var le2 = log[String(lv)]; if (le2 && le2.subclass) recent = le2.subclass; });
      if (recent) subLvRec = recent;
      if (subLvRec) lastSub = subLvRec;
      cls.subclass_en = lastSub;
      if (cls.subclass) cls.subclass = lastSub;
      var slist = (((ctx.classChoices || {}).subclasses || {})[clsK] || {}).list || [];
      for (var si = 0; si < slist.length; si++) if (low(slist[si].name_en) === low(lastSub)) { cls.subclass_zh = slist[si].name_zh || lastSub; break; }
    }
    if (cantrips.length) cls.cantrips = cantrips; else delete cls.cantrips;
    nc.cantrips = cantrips.slice();
    var book = [];
    var bid = 1;
    [spells.known, spells.prepared, spells.spellbook].forEach(function (list) {
      list.forEach(function (n) {
        if (book.some(function (b) { return low(b.name) === low(n); })) return;
        book.push({ id: bid++, name: n, level: spellLevelOf(ctx, n) });
      });
    });
    nc.spellbook = book;
    return { ok: true, character: nc };
  }
  function asiDetail(asi) {
    var zh = ABILITY_ZH;
    return asi.b ? ('+1 ' + (zh[asi.a] || asi.a) + ' / +1 ' + (zh[asi.b] || asi.b)) : ('+2 ' + (zh[asi.a] || asi.a));
  }
  function spellLevelOf(ctx, n) {
    var l = ctx.spells || [];
    for (var i = 0; i < l.length; i++) if (low(spellNameObj(l[i])) === low(n)) return Number(l[i].level) || 0;
    return 1;
  }
  function entrySpell(ctx, n, lv) {
    var l = ctx.spells || [];
    for (var i = 0; i < l.length; i++) if (low(spellNameObj(l[i])) === low(n)) return { name_en: spellNameObj(l[i]), name: l[i].name_zh || l[i].name || n, level: lv };
    return { name_en: n, name: n, level: lv };
  }

  var API = {
    buildHistory: buildHistory,
    summarize: summarize,
    entries: entries,
    infer: function (ctx0, ch, clsK) { return inferClass(ctxFrom(ctx0), ch, clsKey({ name_en: clsK })); },
    requirements: function (ctx0, clsK, lv) { return requirements(ctxFrom(ctx0), low(clsK), lv); },
    editChoices: editChoices,
    validateEdit: validateEdit,
    previewEdit: previewEdit,
    applyEdit: applyEdit,
    isLocalWorld: isLocalWorld,
    isDmWorld: isDmWorld,
    _clone: clone
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else { global.DND5E_LEVEL_HISTORY = API; global.LevelHistory = API; }
})(typeof window !== 'undefined' ? window : global);
