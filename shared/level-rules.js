/* shared/level-rules.js
 * D&D 5E (2014) 升級與可選項規則引擎 — 純函數，資料一律由參數傳入。
 * UMD 風格：Node (`require('./shared/level-rules')`) 與瀏覽器全域 (`window.DND5E_LEVEL_RULES`) 皆可用。
 * 不讀檔、不 fetch、不改傳入物件。
 */
(function (global) {
  'use strict';

  var CLASS_KEYS = ['artificer', 'barbarian', 'bard', 'cleric', 'druid', 'fighter',
    'monk', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'];

  // ---- 法術位表（與 dm-zi-v4/mcp/class_mechanics.py FULL/HALF/THIRD_SLOTS/PACT 一致）----
  var FULL = [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3],
    [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
    [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1],
    [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1],
    [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 3, 2, 2, 1, 1]];
  var HALF = [[], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2],
    [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
    [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1],
    [4, 3, 3, 3, 2], [4, 3, 3, 3, 2]];
  // 奇械師（TCE）：1 級即有 2 個 1 環位；2 級查 HALF[1]（錯位）；之後同 HALF[level-1]
  var ARTIFICER = [[2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2],
    [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
    [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1],
    [4, 3, 3, 3, 2], [4, 3, 3, 3, 2]];
  var THIRD_SLOTS = {
    3: [2], 4: [3], 5: [3], 6: [3], 7: [4, 2], 8: [4, 2], 9: [4, 2],
    10: [4, 3], 11: [4, 3], 12: [4, 3], 13: [4, 3, 2], 14: [4, 3, 2],
    15: [4, 3, 2], 16: [4, 3, 3], 17: [4, 3, 3], 18: [4, 3, 3],
    19: [4, 3, 3, 1], 20: [4, 3, 3, 1]
  };
  var THIRD_KNOWN = { 3: 3, 4: 4, 5: 4, 6: 4, 7: 5, 8: 6, 9: 6, 10: 7,
    11: 8, 12: 8, 13: 9, 14: 10, 15: 10, 16: 11, 17: 11, 18: 11, 19: 12, 20: 13 };
  var PACT_LEVEL = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5];
  var PACT_COUNT = [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4];

  var SUBCLASS_LEVEL = { barbarian: 3, bard: 3, cleric: 1, druid: 2, fighter: 3,
    monk: 3, paladin: 3, ranger: 3, rogue: 3, sorcerer: 1, warlock: 1, wizard: 2, artificer: 3 };
  var ASI = { barbarian: [4, 8, 12, 16, 19], bard: [4, 8, 12, 16, 19], cleric: [4, 8, 12, 16, 19],
    druid: [4, 8, 12, 16, 19], fighter: [4, 6, 8, 12, 14, 16, 19], monk: [4, 8, 12, 16, 19],
    paladin: [4, 8, 12, 16, 19], ranger: [4, 8, 12, 16, 19], rogue: [4, 8, 10, 12, 16, 19],
    sorcerer: [4, 8, 12, 16, 19], warlock: [4, 8, 12, 16, 19], wizard: [4, 8, 12, 16, 19],
    artificer: [4, 8, 12, 16, 19] };
  var CASTER_TYPE = { bard: 'full', cleric: 'full', druid: 'full', sorcerer: 'full', wizard: 'full',
    paladin: 'half', ranger: 'half', artificer: 'half', warlock: 'pact' };
  var SPELL_ABILITY = { bard: 'cha', cleric: 'wis', druid: 'wis', paladin: 'cha',
    ranger: 'wis', sorcerer: 'cha', warlock: 'cha', wizard: 'int', artificer: 'int' };
  var THIRD_SUBCLASSES = { fighter: ['Eldritch Knight', '奧法騎士', '奧術騎士'],
    rogue: ['Arcane Trickster', '詭術師', '奧術騙徒'] };
  var THIRD_SCHOOLS = { fighter: ['abjuration', 'evocation'], rogue: ['enchantment', 'illusion'] };

  var KNOWN = {
    bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
    sorcerer: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
    warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
    ranger: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11]
  };
  // 戲法：[起始數, 首次提升門檻, 再次提升門檻]
  var CANTRIPS = { bard: [2, 4, 10], cleric: [3, 4, 10], druid: [2, 4, 10],
    sorcerer: [4, 4, 10], warlock: [2, 4, 10], wizard: [3, 4, 10], artificer: [2, 10, 14] };
  // 準備型施法者（PHB 2014／TCE）；其餘施法職業為已知型（prepared 恆為 0）
  var PREPARED_CASTERS = { cleric: true, druid: true, wizard: true, paladin: true, artificer: true };

  function key(en) {
    return typeof en === 'string' ? en.trim().toLowerCase() : '';
  }
  /** 屬性調整值：輸入屬性值（10 → 0、16 → +3）。非數字視為 10。 */
  function mod(score) {
    var v = Number(score);
    if (isNaN(v)) v = 10;
    return Math.trunc((v - 10) / 2);
  }
  function clsList(character) {
    var out = [];
    if (!character || !Array.isArray(character.classes)) return out;
    character.classes.forEach(function (c) {
      if (!c) return;
      var k = key(c.name_en || c.name);
      if (CLASS_KEYS.indexOf(k) === -1) return;
      // 0 級（尚未獲得此職業等級）保留為 0，其餘視為 1 級起
      var lv = Math.max(0, Math.min(20, c.level === 0 || c.level === '0' ? 0 : (Number(c.level) || 1)));
      out.push({ key: k, level: lv, subclass: (c.subclass_en || c.subclass || '').trim() || null, raw: c });
    });
    return out;
  }
  function isThird(c) {
    if (!c.subclass) return false;
    if ((Number(c.level) || 0) < 3) return false; // 與 class_mechanics.third_caster 一致：L3 起
    var list = THIRD_SUBCLASSES[c.key] || [];
    var s = c.subclass.toLowerCase();
    return list.some(function (n) { return n.toLowerCase() === s; });
  }
  function casterLevel(c) {
    if (isThird(c)) return Math.floor(c.level / 3);
    if (CASTER_TYPE[c.key] === 'full') return c.level;
    if (c.key === 'artificer') return Math.ceil(c.level / 2); // TCE：1 級即有 2 個 1 環位
    if (CASTER_TYPE[c.key] === 'half') return levelAtLeast(c.level, 2) ? Math.floor(c.level / 2) : 0;
    return 0;
  }
  function normSlots(row) {
    var out = {};
    for (var i = 0; i < row.length; i++) if (row[i] > 0) out[String(i + 1)] = row[i];
    return out;
  }
  function sortKeys(o) {
    var out = [];
    Object.keys(o).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) { out.push(n); });
    // 回傳物件，但鍵插入序為數字升序（JS 物件數字鍵本身已升序，此處僅保證）
    var obj = {};
    out.forEach(function (n) { obj[n] = o[n]; });
    return obj;
  }

  /** 單職業法術位（不含兼職合併）。warlock 回契約法術位。 */
  function classSpellSlots(classKey, level, subclass) {
    var k = key(classKey);
    level = Math.max(0, Math.min(20, Number(level) || 0));
    var c = { key: k, level: level, subclass: subclass || null };
    if (level < 1) return {};
    if (k === 'warlock') return { pact: true, slots: sortKeys({ [PACT_LEVEL[level - 1]]: PACT_COUNT[level - 1] }) };
    if (isThird(c)) return sortKeys(normSlots(THIRD_SLOTS[level] || []));
    var row;
    if (k === 'artificer') return sortKeys(normSlots(ARTIFICER[level - 1] || []));
    else if (CASTER_TYPE[k] === 'half') row = HALF[level - 1];
    else if (CASTER_TYPE[k] === 'full') row = FULL[level - 1];
    else return {};
    return sortKeys(normSlots(row || []));
  }

  /**
   * 角色總法術位。回傳 { slots:{n:count}, pactSlots:{n:count}|null, byClass:[...] }
   * 兼職：非契約施法等級相加後查 FULL 表；邪術師契約法術位另列。
   */
  function spellSlotsFor(character) {
    var list = clsList(character);
    var total = 0, pact = null, byClass = [], seen = false, single = list.length === 1;
    list.forEach(function (c) {
      var s = classSpellSlots(c.key, c.level, c.subclass);
      byClass.push({ class: c.key, level: c.level, slots: s.pact ? null : s, pact: s.pact ? s.slots : null });
      if (s.pact) { pact = s.slots; seen = true; return; }
      var cl = casterLevel(c);
      if (cl > 0) { total += cl; seen = true; }
    });
    var slots = {};
    if (total > 0) slots = sortKeys(normSlots(FULL[Math.min(total, 20) - 1]));
    // 單職時總表即該職業表（奇械師 1 級即有 2 個 1 環位，casterLevel 取整會差一環位）
    if (single && byClass.length === 1 && !byClass[0].pact) {
      slots = sortKeys(normSlots(Object.keys(byClass[0].slots).sort(function (a, b) { return a - b; })
        .map(function (kk) { return byClass[0].slots[kk]; })));
    }
    return { slots: slots, pactSlots: pact, byClass: byClass, any: seen };
  }

  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function cantripsFor(classKey, level) {
    var t = CANTRIPS[key(classKey)];
    if (!t) return 0;
    level = Number(level) || 1;
    return t[0] + (levelAtLeast(level, t[1]) ? 1 : 0) + (levelAtLeast(level, t[2]) ? 1 : 0);
  }

  // abilityMod：屬性調整值（如 +3）；最少 1。
  function preparedCount(classKey, level, abilityMod) {
    var half = key(classKey) === 'paladin' || key(classKey) === 'artificer';
    var numLevel = Number(level);
    if (numLevel < 1) numLevel = 1;
    var perLevel = half ? Math.floor(numLevel / 2) : numLevel;
    var total = (Number(abilityMod) || 0) + perLevel;
    return total < 1 ? 1 : total;
  }

  /**
   * 法術數量。abilityMods 可為 {int:..,wis:..,cha:..} 或數字（視為該職業施法屬性）。
   */
  function spellCountsFor(character, abilityMods) {
    var list = clsList(character);
    var out = [];
    list.forEach(function (c) {
      var r = { class: c.key, level: c.level, subclass: c.subclass, cantrips: 0, known: 0, prepared: 0, spellbook: 0 };
      var third = isThird(c);
      if (third) {
        r.cantrips = (c.key === 'rogue' ? 3 : 2) + (levelAtLeast(c.level, 10) ? 1 : 0);
        r.known = THIRD_KNOWN[c.level] || 0;
        out.push(r); return;
      }
      if (!SPELL_ABILITY[c.key]) { out.push(r); return; }
      var ab = SPELL_ABILITY[c.key];
      // 調整值：物件取該屬性；{WIS:16} 或 11 以上的值視為屬性值先換算
      var am = 0;
      if (abilityMods && typeof abilityMods === 'object') {
        if (hasOwn(abilityMods, ab.toUpperCase())) { am = mod(abilityMods[ab.toUpperCase()]); }
        else if (hasOwn(abilityMods, ab)) {
          var mv = abilityMods[ab];
          am = Number(mv) >= 4 ? mod(Number(mv)) : (Number(mv) || 0); // ≥4 視為屬性值；-5..3 視為調整值
        }
      } else if (typeof abilityMods === 'number') {
        am = abilityMods >= 11 ? mod(abilityMods) : abilityMods;
      } else {
        if (!character.abilities || !hasOwn(character.abilities, ab)) am = 0; // 無資料：×0 加成
        else {
          var scoreIn = character.abilities[ab];
          am = hasOwn(character.abilities, ab.toUpperCase()) ? mod(character.abilities[ab.toUpperCase()]) : mod(scoreIn === undefined ? 10 : scoreIn);
        }
      }
      if (!abilityMods && character.choices && Number(character.choices.prepared_bonus) > 0) am += Number(character.choices.prepared_bonus);
      r.cantrips = cantripsFor(c.key, c.level);
      if (KNOWN[c.key]) r.known = KNOWN[c.key][c.level - 1];
      // 聖騎士 L1 尚未施法；已知型（吟遊／術士／邪術／遊俠）只算 known
      if (PREPARED_CASTERS[c.key] && !(c.key === 'paladin' && c.level < 2)) r.prepared = preparedCount(c.key, c.level, am);
      if (c.key === 'wizard') r.spellbook = 6 + 2 * (c.level - 1);
      out.push(r);
    });
    return out;
  }

  // ---- 法術可選清單 ----
  function spellName(s) { return s.name_en || s.name || ''; }
  function spellLevel(s) { return Number(s.level) || 0; }
  function spellClasses(s) {
    return (s.classes || []).map(function (x) { return key(x).replace(' revisited', ''); });
  }
  function maxSlotFor(character) {
    var r = spellSlotsFor(character);
    var m = 0;
    Object.keys(r.slots).forEach(function (k) { m = Math.max(m, Number(k)); });
    if (r.pactSlots) Object.keys(r.pactSlots).forEach(function (k) { m = Math.max(m, Number(k)); });
    return m;
  }
  function grantFor(choices, cls, subclass, option, currentLevel) {
    var grants = (choices.subclass_spell_grants || {})[cls] || {};
    if (!subclass) return {};
    var g = null;
    Object.keys(grants).forEach(function (n) { if (n.toLowerCase() === String(subclass).toLowerCase()) g = grants[n]; });
    if (!g) return {};
    var src = option && g._options && g._options[option] ? g._options[option] : g;
    return src || {};
  }

  /**
   * 回傳角色可選法術（以 spellsData.spells 陣列）。
   * 條件：本職業（class-choices.spell_index include，缺則用 spells.json classes 且排除 exclude）；
   * 子職業額外清單／魔法奧秘（bard L10+、知識學院 L6+）為全職業表；
   * 環級 ≤ 可施放最高環級（戲法永遠可選）。
   */
  function spellsAvailableFor(character, spellsData, choices) {
    var spells = (spellsData && spellsData.spells) || spellsData || [];
    var list = clsList(character);
    var maxLv = maxSlotFor(character);
    var out = {};
    function add(s, why) {
      var n = spellName(s);
      if (!out[n]) out[n] = { spell: s, name_en: n, level: spellLevel(s), reasons: [] };
      if (why && out[n].reasons.indexOf(why) === -1) out[n].reasons.push(why);
    }
    list.forEach(function (c) {
      var g = grantFor(choices, c.key, c.subclass, (c.raw && c.raw.choices && c.raw.choices._option) || null, c.level);
      // 子職業改用另一職業的法術表（奧法騎士／奧法詭術師 → wizard）：清單、排除名單與 classes 比對全部改用該職業，
      // 不是全職業開放（舊版把 expanded_class_list 當成「任何職業」，會混入 Psion／UA 等非法師法術）。
      var listKey = key(g.expanded_class_list || '');
      if (CLASS_KEYS.indexOf(listKey) === -1) listKey = c.key;
      var idx = choices && choices.spell_index && choices.spell_index[listKey];
      var include = idx && idx.include;
      var exclude = idx && idx.exclude ? idx.exclude : [];
      var exSet = {};
      exclude.forEach(function (n) { exSet[n.toLowerCase()] = 1; });
      var incSet = null;
      if (include) {
        incSet = {};
        (include.cantrips || []).forEach(function (n) { incSet[n.toLowerCase()] = 1; });
        Object.keys(include.spells || {}).forEach(function (lv) {
          (include.spells[lv] || []).forEach(function (n) { incSet[n.toLowerCase()] = 1; });
        });
      }
      var extra = {};
      ['known', 'prepared', 'list'].forEach(function (k) {
        Object.keys(g[k] || {}).forEach(function (lv) { if (levelAtLeast(c.level, Number(lv))) (g[k][lv] || []).forEach(function (n) { extra[n.toLowerCase()] = 1; }); });
      });
      var secrets = (c.key === 'bard' && (levelAtLeast(c.level, 10) || (/lore/i.test(c.subclass || '') && levelAtLeast(c.level, 6))));
      spells.forEach(function (s) {
        var n = spellName(s);
        if (!n) return;
        var lv = spellLevel(s);
        if (c.key === 'artificer' && /revisited/i.test(String(s.source || ''))) return; // 奇械師只收 TCE 正式版
        if (lv > 0 && lv > maxLv) return;
        var low = n.toLowerCase();
        if (secrets) { add(s, 'magical_secrets'); return; }
        if (extra[low]) { add(s, 'subclass'); return; }
        var why = listKey === c.key ? 'class' : 'expanded_class_list';
        if (exSet[low]) return;
        if (incSet) { if (incSet[low]) add(s, why); return; }
        var cl = spellClasses(s);
        if (cl.indexOf(listKey) !== -1 || (listKey === 'artificer' && cl.indexOf('artificer') !== -1)) add(s, why);
      });
    });
    return Object.keys(out).map(function (n) { return out[n]; }).sort(function (a, b) {
      return a.level - b.level || (a.name_en < b.name_en ? -1 : a.name_en > b.name_en ? 1 : 0);
    });
  }
  function classMaxLevel(c) {
    if (isThird(c)) {
      var row = THIRD_SLOTS[c.level] || [];
      return row.length;
    }
    if (c.key === 'warlock') return PACT_LEVEL[c.level - 1];
    var slots = classSpellSlots(c.key, c.level, null);
    return Object.keys(slots).length;
  }

  // ---- 可選項 ----
  function advTotal(advancement, level) {
    var t = 0;
    Object.keys(advancement || {}).forEach(function (lv) { if (levelAtLeast(level, Number(lv))) t += Number(advancement[lv]) || 0; });
    return t;
  }

  /** 指定職業（可含子職業）在該等級的所有可選項定義（含總數）。 */
  function choicesAtLevel(classKey, subclass, level, choices) {
    var k = key(classKey);
    level = Number(level) || 1;
    var defs = (choices && choices.choices && choices.choices[k]) || {};
    var out = [];
    Object.keys(defs).forEach(function (ck) {
      var d = defs[ck];
      if (d.mode === 'tce') return;
      if (d.subclass) {
        if (!subclass || String(subclass).toLowerCase() !== d.subclass.toLowerCase()) return;
        if (!levelAtLeast(level, (choices.subclasses && choices.subclasses[k] && choices.subclasses[k].level) || 1)) return;
      }
      var total = advTotal(d.advancement, level);
      if (d.subclass_champion && k === 'fighter') {
        var champ = /champion|勇士/i.test(subclass || '');
        if (champ) total += advTotal(d.subclass_champion, level);
      }
      var def = {
        key: ck, kind: d.kind, label_zh: d.label_zh || '',
        total: total, count_mode: d.count_mode || 'total',
        options: d.options || null, source: d.src || 'PHB',
        advancement: d.advancement || null
      };
      if (ck === 'magical_secrets') {
        var lore = /lore|知識學院/i.test(subclass || '');
        var loreTotal = lore ? advTotal(d.lore_advancement, level) : 0;
        def.total = advTotal(d.advancement, level) + loreTotal;
        def.count_mode = 'per_level';
      }
      if (ck === 'spellbook_extra') {
        def.total = levelAtLeast(level, 1) ? 6 + 2 * (level - 1) : 0;
        def.count_mode = 'per_level';
      }
      if (def.total > 0 || ck === 'spellbook_extra') out.push(def);
    });
    return out;
  }

  /** 先決條件檢查。prereq: {level, pact_boon, cantrip, class_level:{key:n}} */
  function checkPrereq(option, character, classKey) {
    var p = option && option.prereq;
    if (!p) return { ok: true, missing: [] };
    var list = clsList(character);
    var missing = [];
    var relevant = classKey ? list.filter(function (c) { return c.key === key(classKey); }) : list;
    var level = relevant.reduce(function (a, c) { return Math.max(a, c.level); }, 0);
    if (p.level && !levelAtLeast(level, p.level)) missing.push('level');
    if (p.class_level) {
      Object.keys(p.class_level).forEach(function (k) {
        var c = list.filter(function (x) { return x.key === k; })[0];
        if (!c || !levelAtLeast(c.level, p.class_level[k])) missing.push('class_level:' + k);
      });
    }
    var picked = [];
    list.forEach(function (c) {
      var cs = c.raw && (c.raw.choices || c.raw['choices']);
      if (!cs) return;
      Object.keys(cs).forEach(function (ck) {
        var v = cs[ck];
        if (Array.isArray(v)) v.forEach(function (x) { if (x && x.name_en) picked.push(x.name_en.toLowerCase()); else if (typeof x === 'string') picked.push(x.toLowerCase()); });
        else if (v && Array.isArray(v.items)) v.items.forEach(function (x) { if (x && x.name_en) picked.push(x.name_en.toLowerCase()); });
        else if (v && v.name_en) picked.push(v.name_en.toLowerCase());
      });
    });
    if (p.pact_boon && picked.indexOf(p.pact_boon.toLowerCase()) === -1) missing.push('pact_boon');
    if (p.cantrip) {
      var has = false;
      list.forEach(function (c) {
        if (!c.raw || !Array.isArray(c.raw.cantrips)) return;
        if (c.raw.cantrips.some(function (x) { return String(x.name_en || x).toLowerCase() === p.cantrip.toLowerCase(); })) has = true;
      });
      if (!has && picked.indexOf(p.cantrip.toLowerCase()) === -1) missing.push('cantrip');
    }
    return { ok: missing.length === 0, missing: missing };
  }

  function pickedNames(c) {
    var out = {};
    var cs = c.raw && c.raw.choices;
    if (!cs) return out;
    Object.keys(cs).forEach(function (ck) {
      var v = cs[ck];
      var arr = Array.isArray(v) ? v : (v && Array.isArray(v.items) ? v.items : (v ? [v] : []));
      out[ck] = arr.map(function (x) { return x && x.name_en ? x.name_en : x; }).filter(Boolean);
    });
    return out;
  }

  /** 各類選項到目前等級的總數與已選數。回傳 [{class,key,kind,label_zh,total,chosen,missing}] */
  function choiceTotals(character, choices) {
    var out = [];
    clsList(character).forEach(function (c) {
      var defs = choicesAtLevel(c.key, c.subclass, c.level, choices);
      var picked = pickedNames(c);
      defs.forEach(function (d) {
        if (d.count_mode === 'per_level' && d.key === 'spellbook_extra') return;
        var chosen = chosenFor(c, d, picked);
        out.push({ class: c.key, key: d.key, kind: d.kind, label_zh: d.label_zh, total: d.total, chosen: chosen, missing: Math.max(0, d.total - chosen) });
      });
    });
    return out;
  }

  function choiceTotalAt(c, d, level, choices) {
    if (d.key === 'spellbook_extra') return levelAtLeast(level, 1) ? 6 + 2 * (level - 1) : 0;
    var found = choicesAtLevel(c.key, c.subclass, level, choices).filter(function (x) { return x.key === d.key; })[0];
    return found ? found.total : 0;
  }

  function chosenFor(c, d, picked) {
    var cs = c.raw && c.raw.choices;
    if (!cs) return 0;
    if (Array.isArray(cs[d.key])) return cs[d.key].length;
    var v = cs[d.key];
    if (v && Array.isArray(v.items)) return v.items.length;
    if (v && typeof v === 'object' && (v.name_en || v.option)) return 1;
    return 0;
  }

  // 每個職業 1 級必選（子職業以外的職業選項，鍵為 class-choices 的 ck）
  var CLASS_L1_CHOICES = {
    cleric: ['_subclass'], sorcerer: ['_subclass'], warlock: ['_subclass'],
    fighter: ['fighting_style'], rogue: ['expertise'], ranger: ['favored_enemy', 'natural_explorer'],
    paladin: [], monk: [], barbarian: [], bard: [], druid: [], wizard: [], artificer: []
  };
  var SUBCLASS_AT_1 = { cleric: 1, sorcerer: 1, warlock: 1 };
  var CASTER_SUB_REQUIRED_L1 = { cleric: true, sorcerer: true, warlock: true };

  /** level 是否 >= need（兩者視為 0–20 的等級數）。 */
  function levelAtLeast(level, need) {
    return (Number(level) || 0) >= (Number(need) || 0);
  }
  /** 法術步驟：有任何新增才加入（skipChoices 時不加入）。 */
  function pushSpellsStep(steps, spellsStep, skipChoices) {
    if (skipChoices) return;
    var sum = spellsStep.cantrips + spellsStep.known + spellsStep.prepared + spellsStep.spellbook;
    if (sum === 0) return;
    steps.push(spellsStep);
  }
  /** a - b（不小於 0）。 */
  function countAbove(a, b) {
    var d = (Number(a) || 0) - (Number(b) || 0);
    return d > 0 ? d : 0;
  }
  /** 子職業是否於 1 級取得。 */
  function subclassAtLevelOne(subLevel) {
    return Number(subLevel) === 1;
  }
  /** 子職業名正規化後的核心關鍵詞（去除 College of／Circle of 等前綴）。 */
  function subKey(name) {
    return String(name || '').toLowerCase()
      .replace(/^(college of|circle of|school of|oath of|path of|way of|the)\s+/g, '')
      .trim();
  }
  /** 判斷某子職是否即選項資料所指的子職業（d.subclass）。 */
  function subclassMatches(subclass, dsub) {
    if (!subclass || !dsub) return false;
    var a = String(subclass).toLowerCase(), b = String(dsub).toLowerCase();
    if (a === b) return true;
    var ka = subKey(a), kb = subKey(b);
    if (ka === kb) return true;
    // 其餘近似名不自動配對（避免 'Path of the Beast' 誤得別的圖騰選項）
    return false;
  }
  /**
   * 子職業需求（純函式）。：
   * null＝不需要選；{required:true, options}＝要求選子職；
   * {pendingOk:name}＝已由 pendingSubclass 指定；{error:'SUBCLASS_NOT_FOUND', options}＝名稱不合法。
   */
  function subclassRequirement(character, c, cur, next, subLevel, choices, opts) {
    if (c.subclass) return null;
    var sl = Number(subLevel) || 0;
    if (next < sl) return null;
    // next >= 子職業等級（含等級已過、需補選）→ 要求選子職
    return subclassWanted(c, choices, opts);
  }
  function subclassWanted(c, choices, opts) {
    var pend = ((opts || {}).pendingSubclass || '').trim();
    var subList = subclassList(choices, c.key);
    if (!pend) return { required: true, options: subList, pendingOk: null };
    var hit = null;
    for (var hi = 0; hi < subList.length; hi++) {
      if (String(subList[hi]).toLowerCase() === pend.toLowerCase()) { hit = subList[hi]; break; }
    }
    if (!hit) return { error: 'SUBCLASS_NOT_FOUND', options: subList };
    return { required: false, pendingOk: hit };
  }
  function subclassList(choices, k) {
    var c0 = choices || {};
    return ((((c0.subclasses || {})[k] || {}).list) || []).map(function (s) { return s.name_en; });
  }
  function hpGain(classKey, newLevel, conMod, isFirstCharacterLevel) {
    var die = { barbarian: 12, fighter: 10, paladin: 10, ranger: 10, bard: 8, cleric: 8, druid: 8,
      monk: 8, rogue: 8, warlock: 8, artificer: 8, sorcerer: 6, wizard: 6 }[key(classKey)];
    if (!die) return 0;
    var m = Number(conMod) || 0;
    if (isFirstCharacterLevel) return die + m;
    return Math.floor(die / 2) + 1 + m;
  }

  function findClass(character, classNameEn) {
    var list = clsList(character);
    for (var i = 0; i < character.classes.length; i++) {
      var c = character.classes[i];
      if (!c) continue;
      if (key(c.name_en || c.name) === key(classNameEn)) return i;
    }
    return -1;
  }

  /**
   * 取出 class-choices 檔本體：可接受整份檔（頂層含 choices/classes），
   * 或 {classChoices: 檔}。皆缺時以整份 data 視為檔。
   */
  function resolveChoices(data) {
    data = data || {};
    if (data.classChoices && data.classChoices.choices) return data.classChoices;
    // 整份檔的判別：頂層 choices 內含職業鍵（避免把 {options:{...}} 誤判為檔）
    var ch = data.choices;
    if (ch && typeof ch === 'object' && !Array.isArray(ch) &&
        Object.keys(ch).some(function (x) { return CLASS_KEYS.indexOf(x) !== -1; })) return data;
    return data;
  }

  /**
   * 規劃升下一級。回傳 { class, currentLevel, newLevel, steps:[{type,...}], slotsBefore, slotsAfter, hpGain }
   * steps.type: subclass | asi | choice | spells | hp
   */
  function planLevelUp(character, classNameEn, data) {
    data = data || {};
    var opts = data.options || {};
    var choices = resolveChoices(data);
    if (!character || !Array.isArray(character.classes)) return { error: 'CLASS_NOT_FOUND', class: classNameEn };
    var idx = findClass(character, classNameEn);
    var k = key(classNameEn);
    if (idx === -1) {
      // 合法職業名但角色未持有：視為新增兼職（新職業由 1 級起）
      if (CLASS_KEYS.indexOf(k) === -1) return { error: 'CLASS_NOT_FOUND', class: classNameEn };
      return newClassPlan(character, k, choices, data, opts);
    }
    var raw = character.classes[idx];
    var c = { key: k, level: Math.max(0, Math.min(20, Number(raw.level) || 0)), subclass: (raw.subclass_en || raw.subclass || '').trim() || null, raw: raw };
    var clsDef = (choices.classes || {})[c.key] || {};
    var subLevel = SUBCLASS_LEVEL[k] ||
      ((((choices.subclasses || {})[k] || {}).level) || 3);
    if (c.subclass === '__pending__') c.subclass = null;
    var cur = c.level, next = cur + 1;
    if (next > 20) return { error: 'LEVEL_MAX', class: c.key, currentLevel: cur };
    if (cur < 1) return newClassPlan(character, c.key, choices, data, opts, idx);
    var steps = [];
    var asi = (clsDef.asi_levels || ASI[c.key] || []);
    var needsReplan = false;
    // 同一次升級才選子職業：先要求選子職，子職帶來的選項待 pendingSubclass 重算
    if (!c.subclass) {
      var subR = subclassRequirement(character, c, cur, next, subLevel, choices, opts);
      if (subR && subR.error) return { error: subR.error, class: c.key, options: subR.options };
      if (subR && subR.required) {
        steps.push({ type: 'subclass', class: c.key, level: next, options: subR.options });
        needsReplan = true;
      } else if (subR && subR.pendingOk) {
        c.subclass = subR.pendingOk;
        raw = Object.assign({}, raw, { subclass_en: subR.pendingOk });
        c = { key: k, level: cur, subclass: subR.pendingOk, raw: raw };
      }
    }
    if (asi.indexOf(next) !== -1) steps.push({ type: 'asi', class: c.key, choice: 'score_or_feat' });
    return finishPlan(character, c, clsDef, cur, next, steps, choices, data,
      { asiLevels: asi.slice(), subclassLevel: subLevel, needsReplanAfterSubclass: needsReplan, noChoices: needsReplan });
  }

  /**
   * 共用尾段：計算可選項差額、法術數、HP，組出完整回傳。
   * noChoices：同次升級才選子職時，只略過「依賴子職業」的選項，職業本身選項照出。
   */
  function finishPlan(character, c, clsDef, cur, next, steps, choices, data, extra) {
    var asi = (extra && extra.asiLevels) || (clsDef.asi_levels || ASI[c.key] || []);
    var raw = c.raw;
    var subPending = !!(extra && extra.noChoices);
    var rawDefs = (choices && choices.choices && choices.choices[c.key]) || {};

    // 法術數（戲法／已知／準備／法術書）
    var abilityMods = (data.abilityMods !== undefined ? data.abilityMods : character.abilities);
    // 角色尚未獲得此職業等級（cur=0，新角色／新兼職）：以「全 0 基線」比較，令步驟呈現完整數量
    var scBefore = cur >= 1
      ? spellCountsFor({ classes: [{ name_en: c.key, level: cur, subclass: c.subclass }] }, abilityMods)[0] || {}
      : { cantrips: 0, known: 0, prepared: 0, spellbook: 0 };
    var scAfter = spellCountsFor({ classes: [{ name_en: c.key, level: next, subclass: c.subclass }] }, abilityMods)[0] || {};
    var spellsStep = { type: 'spells', class: c.key,
      cantrips: countAbove(scAfter.cantrips, scBefore.cantrips),
      known: countAbove(scAfter.known, scBefore.known),
      prepared: countAbove(scAfter.prepared, scBefore.prepared),
      spellbook: countAbove(scAfter.spellbook, scBefore.spellbook),
      totals: { cantrips: scAfter.cantrips || 0, known: scAfter.known || 0, prepared: scAfter.prepared || 0, spellbook: scAfter.spellbook || 0 } };
    pushSpellsStep(steps, spellsStep, !!(extra && extra.noSpellsStep));

    var before = classSpellSlots(c.key, cur, c.subclass);
    var after = classSpellSlots(c.key, next, c.subclass);
    var picked = pickedNames(c);
    // 可選項：比較 cur 與 next 總數差
    var defsNext = choicesAtLevel(c.key, c.subclass, next, choices);
    var infDef = null;
    for (var ii = 0; ii < defsNext.length; ii++) { if (defsNext[ii].key === 'infusions') { infDef = defsNext[ii]; } }
    if (infDef) {
      var chosen0 = 0;
      var cs0 = c.raw && c.raw.choices;
      if (cs0 && cs0.infusions) {
        if (Array.isArray(cs0.infusions)) { chosen0 = cs0.infusions.length; }
        else if (cs0.infusions.items) { chosen0 = cs0.infusions.items.length; }
      }
      var infAdd = countAbove(infDef.total, advTotal(infDef.advancement, cur));
      if (infAdd !== 0) {
        steps.push({ type: 'choice', class: c.key, key: 'infusions', kind: infDef.kind, label_zh: infDef.label_zh,
          count: infAdd, alreadyChosen: chosen0, total: infDef.total,
          options: infDef.options ? infDef.options.map(function (o) { return o.name_en; }) : null });
      }
    }
    var defsNext2 = [];
    for (var di2 = 0; di2 < defsNext.length; di2++) { if (defsNext[di2].key !== 'infusions') { defsNext2.push(defsNext[di2]); } }
    defsNext = defsNext2;
    // 法術書數量只由 spells 步驟的 spellbook 欄位承載，不另出 spellbook_extra 選項步驟
    defsNext.forEach(function (d) {
      if (subPending && rawDefs[d.key] && rawDefs[d.key].subclass) return;
      if (d.count_mode === 'per_level' && d.key === 'spellbook_extra') return;
      var prevTotal = choiceTotalAt(c, d, cur, choices);
      var add = countAbove(d.total, prevTotal);
      if (add > 0) {
        var already = picked[d.key] ? picked[d.key].length : 0;
        var takenLow = {};
        (picked[d.key] || []).forEach(function (n) { if (typeof n === 'string') takenLow[n.toLowerCase()] = 1; });
        // 依先決過濾（等級／契約恩賜／戲法），以新等級 next 判斷
        var probe = { classes: [] };
        (character.classes || []).forEach(function (x) {
          if (x === c.raw) probe.classes.push(Object.assign({}, x, { level: next, subclass_en: c.subclass || x.subclass_en }));
          else probe.classes.push(x);
        });
        if (probe.classes.indexOf(c.raw) === -1) probe.classes.push({ name_en: c.key, level: next, subclass_en: c.subclass, cantrips: raw.cantrips, choices: raw.choices });
        var opts = d.options ? d.options.filter(function (o) {
          if (takenLow[String(o.name_en).toLowerCase()]) return false;
          return checkPrereq(o, probe, c.key).ok;
        }).map(function (o) { return o.name_en; }) : null;
        steps.push({ type: 'choice', class: c.key, key: d.key, kind: d.kind, label_zh: d.label_zh,
          count: add, alreadyChosen: already, total: d.total, options: opts });
      }
    });
var conMod = data.conMod;
    if (conMod === undefined) conMod = mod((character.abilities || {}).con);
    var firstCharLevel = (extra && extra.firstCharLevel !== undefined) ? extra.firstCharLevel : (cur === 0);
    var hp = hpGain(c.key, next, conMod, firstCharLevel);
    steps.push({ type: 'hp', gain: hp });
    var subLevel = (extra && extra.subclassLevel) ||
      SUBCLASS_LEVEL[c.key] || ((((choices.subclasses || {})[c.key] || {}).level) || 3);
    if (c.subclass) { ensureSubclassChoice(steps, c, cur, next, choices, extra); }
    var out = {
      class: c.key, classNameEn: (clsDef.name_en || c.key), currentLevel: cur, newLevel: next,
      asiLevels: asi.slice(),
      subclassLevel: subLevel, subclass: c.subclass || null, steps: steps,
      slotsBefore: before, slotsAfter: after,
      hpGain: hp,
      needsReplanAfterSubclass: !!(extra && extra.needsReplanAfterSubclass),
      totalLevel: (Number(character.level) || 0) || clsList(character).reduce(function (a, x) { return a + x.level; }, 0) - cur + next
    };
    if (extra && extra.isNewClass) out.isNewClass = true;
    return out;
  }

  /**
   * 子職業選項：取得子職的那一級補上「該子職專屬」選項（已選過的略過）。
   * 此處只處理 d.subclass 選項；職業本身選項已由 finishPlan 主迴圈處理。
   */
  function ensureSubclassChoice(steps, c, cur, next, choices, extra) {
    var subLv = Number((extra && extra.subclassLevel) || 0);
    if (subLv <= 0 || next !== subLv) { return; }
    var rawDefs = (choices && choices.choices && choices.choices[c.key]) || {};
    var defs = (choicesAtLevel(c.key, c.subclass, subLv, choices) || []).filter(function (d) {
      return rawDefs[d.key] && rawDefs[d.key].subclass && subclassMatches(c.subclass, rawDefs[d.key].subclass);
    });
    var picked = pickedNames(c);
    defs.forEach(function (d) {
      if (d.count_mode === 'per_level' && d.key === 'spellbook_extra') return;
      var taken = picked[d.key] ? picked[d.key].length : 0;
      var missing = Math.max(0, d.total - taken);
      if (missing === 0) { return; }
      if (steps.some(function (s) { return s.type === 'choice' && s.key === d.key; })) { return; }
      steps.push({ type: 'choice', class: c.key, key: d.key, kind: d.kind, label_zh: d.label_zh,
        count: missing, alreadyChosen: taken, total: d.total,
        options: d.options ? d.options.map(function (o) { return o.name_en; }) : null });
    });
  }
  /**
   * 新職業（新角色或新增兼職）取 1 級的步驟：
   * 子職業（牧師／術士／邪術師 L1）、戰鬥風格、專精、宿敵／自然探索者、戲法與法術、
   * 法師法術書 6、HP（首級取滿骰＋體質；兼職第 1 級取平均）。
   */
  function newClassPlan(character, k, choices, data, opts, idx) {
    opts = opts || {};
    if (!opts.pendingSubclass) {
      // 角色若已記錄子職業，沿用
      var ex = (character.classes || []).filter(function (x) {
        return x && (key(x.name_en || x.name) === k) && (x.subclass_en || x.subclass);
      })[0];
      if (ex) opts = Object.assign({}, opts, { pendingSubclass: (ex.subclass_en || ex.subclass) });
    }
    var clsDef = (choices.classes || {})[k] || {};
    var subLevel = SUBCLASS_LEVEL[k] || ((((choices.subclasses || {})[k] || {}).level) || 3);
    var firstCharLevel = !(Array.isArray(character.classes) && character.classes.some(function (x) {
      return x && (Number(x.level) || 0) > 0;
    }));
    var steps = [];
    var subclass = null;
    if (!subclass && subclassAtLevelOne(subLevel)) {
      var want = (opts.pendingSubclass || '').trim();
      var list = subclassList(choices, k);
      if (want) {
        var hit = list.filter(function (n) { return n.toLowerCase() === want.toLowerCase(); })[0];
        if (!hit) return { error: 'SUBCLASS_NOT_FOUND', class: k, pendingSubclass: want, options: list };
        subclass = hit;
      } else {
        steps.push({ type: 'subclass', class: k, level: 1, options: list });
      }
    }

    var l1 = CLASS_L1_CHOICES[k] || [];
    var raw = (idx !== undefined && character.classes[idx]) ||
      { name_en: k, level: 1, subclass_en: subclass || undefined };
    // 法術書數量只由 spells 步驟的 spellbook 欄位承載，不另出 spellbook_extra 選項步驟
    var c = { key: k, level: 1, subclass: subclass, raw: raw };
    l1.forEach(function (ck) {
      if (ck === '_subclass') return;
      var d = (choicesAtLevel(k, subclass, 1, choices) || []).filter(function (x) { return x.key === ck; })[0];
      if (!d || !levelAtLeast(d.total, 1)) return;
      steps.push({ type: 'choice', class: k, key: d.key, kind: d.kind, label_zh: d.label_zh,
        count: d.total, alreadyChosen: 0, total: d.total,
        options: d.options ? d.options.map(function (o) { return o.name_en; }) : null });
    });
    if (subclass) {
      (choicesAtLevel(k, subclass, 1, choices) || []).forEach(function (d) {
        if (l1.indexOf(d.key) !== -1) return;
        if (d.key === 'spellbook_extra') return;
        steps.push({ type: 'choice', class: k, key: d.key, kind: d.kind, label_zh: d.label_zh,
          count: d.total, alreadyChosen: 0, total: d.total,
          options: d.options ? d.options.map(function (o) { return o.name_en; }) : null });
      });
    }
    // 新角色 1 級：法術步驟必出（戲法／準備／已知）；法師書本由 finishPlan 的法術書步驟補足
    return finishPlan(character, c, clsDef, 0, 1, steps, choices, data,
      { isNewClass: true, firstCharLevel: firstCharLevel, subclassLevel: subLevel });
  }

  // ---- 三分之一施法者的學派限制（PHB：魔能騎士＝防護／塑能；詭術師＝惑控／幻術） ----
  // 已知法術（1 環以上）須屬限定學派；3、8、14、20 級各給 1 個「不限學派」名額（累計）。
  // 戲法不受學派限制；詭術師必須會「法師之手」。以累計名額判斷，換法術或補記錄都適用。
  var SCHOOL_ZH = { A: '防護', C: '咒法', D: '預言', E: '惑控', V: '塑能', I: '幻術', N: '死靈', T: '變化', P: '靈能' };
  var SCHOOL_RULES = {
    fighter: { match: /eldritch\s*knight|魔能騎士|奧法騎士/i, schools: ['A', 'V'], label: '魔能騎士' },
    rogue: { match: /arcane\s*trickster|詭術師/i, schools: ['E', 'I'], label: '詭術師', requiredCantrip: 'Mage Hand', requiredCantripZh: '法師之手' }
  };
  var ANY_SCHOOL_LEVELS = [3, 8, 14, 20];
  function schoolRuleFor(classKey, subclass, level) {
    var r = SCHOOL_RULES[key(classKey)];
    level = Number(level) || 0;
    if (!r || !subclass || !r.match.test(String(subclass)) || level < 3) return null;
    var free = 0;
    ANY_SCHOOL_LEVELS.forEach(function (l) { if (level >= l) free++; });
    return {
      class: key(classKey), label: r.label, schools: r.schools.slice(),
      schoolsZh: r.schools.map(function (x) { return SCHOOL_ZH[x]; }),
      anySchoolTotal: free, anySchoolLevels: ANY_SCHOOL_LEVELS.slice(),
      requiredCantrip: r.requiredCantrip || null, requiredCantripZh: r.requiredCantripZh || null
    };
  }
  function spellSchoolOf(spellsData, name) {
    var list = (spellsData && spellsData.spells) || spellsData || [];
    var low = String(name || '').trim().toLowerCase();
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s && String(s.name_en || s.name || '').toLowerCase() === low) return { school: s.school || null, level: Number(s.level) || 0 };
    }
    return null;
  }
  /**
   * opts: { classKey, subclass, level, spells, priorKnown:[名], pickedKnown:[名], priorCantrips:[名], pickedCantrips:[名], checkCantrips:bool }
   * 回傳 { ok:true, rule, offBefore, offPicked, offRemaining } 或 { ok:false, code, ... }；無限制時 rule=null。
   */
  function checkSchoolPicks(opts) {
    opts = opts || {};
    var rule = schoolRuleFor(opts.classKey, opts.subclass, opts.level);
    if (!rule) return { ok: true, rule: null };
    function isOff(n) {
      var info = spellSchoolOf(opts.spells, n);
      if (!info || !info.school || info.level === 0) return false; // 查不到或戲法：不計
      return rule.schools.indexOf(info.school) === -1;
    }
    var seen = {};
    var offBefore = 0;
    (opts.priorKnown || []).forEach(function (n) { var k = String(n).toLowerCase(); if (seen[k]) return; seen[k] = 1; if (isOff(n)) offBefore++; });
    var offPicked = 0;
    (opts.pickedKnown || []).forEach(function (n) { if (isOff(n)) offPicked++; });
    var remaining = Math.max(0, rule.anySchoolTotal - offBefore);
    var base = { rule: rule, offBefore: offBefore, offPicked: offPicked, offRemaining: remaining };
    if (offPicked > remaining) {
      var r = { ok: false, code: 'SPELL_SCHOOL_LIMIT', need: remaining, got: offPicked };
      Object.keys(base).forEach(function (k) { r[k] = base[k]; });
      return r;
    }
    if (opts.checkCantrips && rule.requiredCantrip) {
      var req = rule.requiredCantrip.toLowerCase();
      var has = (opts.priorCantrips || []).concat(opts.pickedCantrips || []).some(function (n) { return String(n).toLowerCase() === req; });
      if (!has) {
        var r2 = { ok: false, code: 'SPELL_REQUIRED_CANTRIP', name: rule.requiredCantrip };
        Object.keys(base).forEach(function (k) { r2[k] = base[k]; });
        return r2;
      }
    }
    base.ok = true;
    return base;
  }
  function isOffSchool(rule, spell) {
    if (!rule || !spell || !spell.school || !(Number(spell.level) > 0)) return false;
    return rule.schools.indexOf(spell.school) === -1;
  }

  var API = {
    CLASS_KEYS: CLASS_KEYS.slice(),
    FULL: FULL, HALF: HALF, THIRD_SLOTS: THIRD_SLOTS, PACT_LEVEL: PACT_LEVEL, PACT_COUNT: PACT_COUNT,
    KNOWN: KNOWN, CANTRIPS: CANTRIPS, THIRD_KNOWN: THIRD_KNOWN,
    abilityMod: mod,
    classSpellSlots: classSpellSlots,
    spellSlotsFor: spellSlotsFor,
    spellCountsFor: spellCountsFor,
    cantripsFor: cantripsFor,
    preparedCount: preparedCount,
    spellsAvailableFor: spellsAvailableFor,
    choicesAtLevel: choicesAtLevel,
    choiceTotals: choiceTotals,
    checkPrereq: checkPrereq,
    hpGain: hpGain,
    planLevelUp: planLevelUp,
    resolveChoices: resolveChoices,
    SCHOOL_ZH: SCHOOL_ZH,
    schoolRuleFor: schoolRuleFor,
    checkSchoolPicks: checkSchoolPicks,
    isOffSchool: isOffSchool,
    isThirdCaster: function (cls, subclass, level) {
      return isThird({ key: key(cls), level: Number(level) || 1, subclass: subclass || null });
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else { global.DND5E_LEVEL_RULES = API; global.LevelRules = API; }
})(typeof window !== 'undefined' ? window : global);
