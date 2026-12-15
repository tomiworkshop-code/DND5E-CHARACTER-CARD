/* shared/creation-wizard.js
 * 冒險者之書 U3 —— 建角精靈純邏輯（無 DOM／Vue、不改傳入物件、RNG 可注入）。
 * UMD：Node module.exports；browser window.DND5E_CREATION_WIZARD。
 * 只做 U3 精靈需要的 1 級角色計算；規則引擎（level-rules／levelup-wizard）與存檔形狀不變。
 */
(function (global) {
  'use strict';

  var ABILITY_KEYS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  var ABILITY_ZH = { str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '感知', cha: '魅力' };

  /* 2014 規則 27 點購點：8–15 級距花費（PHB 第 1 章） */
  var POINT_BUY_COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
  var POINT_BUY_MIN = 8, POINT_BUY_MAX = 15, POINT_BUY_TOTAL = 27;

  /* 標準陣列（2014 規則建議套裝） */
  var STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

  /* 手動輸入範圍 */
  var ABILITY_MIN = 3, ABILITY_MAX = 20;

  /* 每個職業的豁免熟練（PHB／TCE，2014 規則）。現有 data/classes.json 沒收此欄，
   * 只在此處查表；不改任何既有資料檔。 */
  var CLASS_SAVES = {
    artificer: ['con', 'int'], barbarian: ['str', 'con'], bard: ['dex', 'cha'],
    cleric: ['wis', 'cha'], druid: ['int', 'wis'], fighter: ['str', 'con'],
    monk: ['str', 'dex'], paladin: ['wis', 'cha'], ranger: ['str', 'dex'],
    rogue: ['dex', 'int'], sorcerer: ['con', 'cha'], warlock: ['wis', 'cha'],
    wizard: ['int', 'wis']
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function mod(score) { return Math.floor((num(score, 10) - 10) / 2); }

  /* -------- 27 點購點 -------- */
  function pointBuyCost(score) {
    var s = num(score, NaN);
    if (!(s in POINT_BUY_COST)) return null;
    return POINT_BUY_COST[s];
  }
  function pointBuyTotal(abilities) {
    if (!abilities || typeof abilities !== 'object') return null;
    var total = 0;
    for (var i = 0; i < ABILITY_KEYS.length; i++) {
      var c = pointBuyCost(abilities[ABILITY_KEYS[i]]);
      if (c === null) return null;
      total += c;
    }
    return total;
  }
  function pointBuyRemaining(abilities) {
    var t = pointBuyTotal(abilities);
    return t === null ? null : POINT_BUY_TOTAL - t;
  }
  /* 依剩餘點數，可否把某一項 +1／-1（給 UI 按鈕 disabled 用） */
  function canPointBuyStep(abilities, key, delta) {
    var cur = num(abilities && abilities[key], NaN);
    if (ABILITY_KEYS.indexOf(key) === -1) return false;
    if (pointBuyCost(cur) === null) return false;
    var next = cur + (delta > 0 ? 1 : -1);
    if (next < POINT_BUY_MIN || next > POINT_BUY_MAX) return false;
    var rem = pointBuyRemaining(abilities);
    if (rem === null) return false;
    var diff = pointBuyCost(next) - pointBuyCost(cur);
    return rem - diff >= 0; // 減少花費永遠可（剩餘點數會回升）
  }

  /* -------- 手動輸入驗證 -------- */
  function validateScores(abilities) {
    var errors = {};
    if (!abilities || typeof abilities !== 'object') {
      ABILITY_KEYS.forEach(function (k) { errors[k] = ABILITY_ZH[k] + '必須填寫 ' + ABILITY_MIN + '–' + ABILITY_MAX + ' 的整數'; });
      return errors;
    }
    ABILITY_KEYS.forEach(function (k) {
      var v = abilities[k];
      if (v === '' || v === null || v === undefined) { errors[k] = ABILITY_ZH[k] + '必須填寫'; return; }
      var n = Number(v);
      if (!isFinite(n) || Math.floor(n) !== n) { errors[k] = ABILITY_ZH[k] + '必須是整數'; return; }
      if (n < ABILITY_MIN || n > ABILITY_MAX) { errors[k] = ABILITY_ZH[k] + '必須在 ' + ABILITY_MIN + '–' + ABILITY_MAX + ' 之間'; return; }
    });
    return errors;
  }

  /* -------- 隨機擲骰：4d6 去最低，共 6 組 -------- */
  function rollAbilitySet(rng) {
    var r = typeof rng === 'function' ? rng : Math.random;
    var out = [];
    for (var i = 0; i < 6; i++) {
      var dice = [];
      for (var d = 0; d < 4; d++) {
        var x = Math.floor(num(r(), 0) * 6) + 1;
        if (x < 1) x = 1; if (x > 6) x = 6;
        dice.push(x);
      }
      var sorted = dice.slice().sort(function (a, b) { return a - b; });
      var sum = sorted[1] + sorted[2] + sorted[3];
      out.push({ dice: dice, total: sum });
    }
    return out;
  }

  /* -------- 分配驗證：每個數只用一次 -------- */
  /* pool: 數字或 {total} 的陣列；assign: { str:.., dex:.., ... }，未分配可為 ''／null */
  function validateAssignment(pool, assign) {
    var poolVals = (pool || []).map(function (p) { return typeof p === 'object' && p !== null ? num(p.total, NaN) : num(p, NaN); });
    if (poolVals.length !== 6) return { ok: false, error: 'POOL_SIZE', message: '需要 6 個數值才能分配' };
    var used = [], vals = [];
    for (var i = 0; i < ABILITY_KEYS.length; i++) {
      var k = ABILITY_KEYS[i];
      var v = assign && assign[k];
      if (v === '' || v === null || v === undefined) return { ok: false, error: 'INCOMPLETE', message: '尚有屬性未分配' };
      vals.push(num(v, NaN));
    }
    var counts = {};
    poolVals.forEach(function (p) { counts[String(p)] = (counts[String(p)] || 0) + 1; });
    for (var j = 0; j < vals.length; j++) {
      var val = vals[j];
      if (!isFinite(val)) return { ok: false, error: 'NOT_NUMBER', message: '有屬性尚未分配數值' };
      var key = String(val);
      if (!counts[key]) return { ok: false, error: 'NOT_IN_POOL', message: '數值 ' + val + ' 不在池中，每個數只能用一次' };
      counts[key]--;
    }
    for (var key2 in counts) if (counts[key2] !== 0) return { ok: false, error: 'PERMUTE', message: '請把 6 個數值全部各用一次' };
    return { ok: true, values: vals };
  }

  /* -------- 種族固定能力加值（races.json 的 abilityBonus；子種族同理） --------
   * 半精靈等需要「自選加值」的種族（abilityChoose）只寫固定部分，自選不自動加。 */
  function raceFixedBonuses(raceObj) {
    var out = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
    var b = raceObj && raceObj.abilityBonus;
    if (b && typeof b === 'object') ABILITY_KEYS.forEach(function (k) { out[k] = num(b[k], 0); });
    return out;
  }
  function raceBonusTotal(raceObj, subraceObj) {
    var a = raceFixedBonuses(raceObj), b = raceFixedBonuses(subraceObj);
    var out = {};
    ABILITY_KEYS.forEach(function (k) { out[k] = a[k] + b[k]; });
    return out;
  }
  /* 該種族／子種族是否有「自選加值」欄位（不自動加，由 UI 提示玩家日後到能力值頁調整） */
  function raceHasChoosableBonus(raceObj, subraceObj) {
    function has(o) { return !!(o && Array.isArray(o.abilityChoose) && o.abilityChoose.length); }
    return has(raceObj) || has(subraceObj);
  }

  /* -------- 生命骰 -------- */
  function hitDieMax(def) {
    var hd = def && (def.hit_dice || def.hit_die);
    if (typeof hd === 'number') return hd;
    var m = String(hd || '').match(/d(\d+)/i);
    return m ? Number(m[1]) : 8;
  }

  /* -------- 建立 1 級角色（沿用 createNewChar 形狀） --------
   * draft: { name, classKey, classLabel, background, customBackground, race, subrace, abilities, alignment }
   * rules: { classes: (coreRules.CLASSES), races: (data/races.json races), backgrounds: (coreRules.BACKGROUNDS), skills: (coreRules.SKILLS) }
   * deps:  { makeId(), now() }（可省略；供測試注入）
   * 不改 draft／rules 傳入物件。 */
  function findClass(rules, key) {
    var list = (rules && rules.classes) || [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!c) continue;
      if (String(c.name_en || '').toLowerCase() === String(key || '').toLowerCase() || c.name_zh === key || c.name === key) return c;
    }
    return null;
  }
  function findRace(rules, name) {
    var list = (rules && rules.races) || [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r && ((r.name_zh && r.name_zh === name) || (r.name_en && r.name_en === name))) return r;
    }
    return null;
  }
  function findSubrace(rules, raceName, subraceLabel) {
    if (!subraceLabel) return null;
    var list = (rules && rules.races) || [];
    var label = String(subraceLabel);
    // 儲存字串規則：「名」或「名（來源）」；比對時容許來源代碼在括號內。
    var m = label.match(/^(.*?)（(?:(.*?)｜)?([^｜）]+)）$/);
    var wantedName = m ? m[1] : label;
    var wantedSrc = m ? m[3] : '';
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r || !((r.name_zh && r.name_zh === raceName) || (r.name_en && r.name_en === raceName))) continue;
      var subs = r.subraces || [];
      for (var j = 0; j < subs.length; j++) {
        var s = subs[j];
        if (!s) continue;
        var nm = String(s.name_zh || s.name_en || '').trim();
        if (!nm) continue;
        if (nm !== wantedName) continue;
        var src = s.source || r.source || '';
        if (wantedSrc && wantedSrc !== '—' && String(src) !== String(wantedSrc)) continue;
        return s;
      }
    }
    return null;
  }
  function findBackground(rules, name) {
    var list = (rules && rules.backgrounds) || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].name === name) return list[i];
    return null;
  }

  /* 查表用視角：不改傳入的 rules 物件（可能被 Object.freeze） */
  function rulesView(rules) {
    rules = rules || {};
    return {
      classes: rules.classes || rules.CLASSES || [],
      backgrounds: rules.backgrounds || rules.BACKGROUNDS || [],
      skills: rules.skills || rules.SKILLS || [],
      races: rules.races || rules.RACES || []
    };
  }

  function buildCharacter(draft, rules, deps) {
    draft = draft || {}; deps = deps || {};
    rules = rulesView(rules);
    var clsDef = findClass(rules, draft.classKey);
    if (!clsDef) return { ok: false, error: 'NO_CLASS', message: '請先選擇職業' };
    if (!clsDef.name_en && !clsDef.name_zh) return { ok: false, error: 'NO_CLASS', message: '職業資料不完整' };
    var scores = {};
    for (var i = 0; i < ABILITY_KEYS.length; i++) {
      var k = ABILITY_KEYS[i];
      var n = Number(draft.abilities && draft.abilities[k]);
      if (!isFinite(n) || Math.floor(n) !== n || n < ABILITY_MIN || n > ABILITY_MAX) {
        return { ok: false, error: 'BAD_ABILITY', message: ABILITY_ZH[k] + '必須在 ' + ABILITY_MIN + '–' + ABILITY_MAX + ' 之間' };
      }
      scores[k] = n;
    }
    var name = String(draft.name || '').trim();
    if (!name) return { ok: false, error: 'NO_NAME', message: '請填寫角色名稱' };
    var clsKey = String(clsDef.name_en || '').toLowerCase();
    var raceObj = draft.race ? findRace(rules, draft.race) : null;
    var subObj = (draft.race && draft.subrace) ? findSubrace(rules, draft.race, draft.subrace) : null;
    var bonuses = raceBonusTotal(raceObj, subObj);
    var conTotal = scores.con + bonuses.con;
    var hdMax = hitDieMax(clsDef);
    var hpMax = Math.max(1, hdMax + mod(conTotal));

    var id = typeof deps.makeId === 'function' ? deps.makeId() : ('c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
    var char = {
      id: id,
      name: name,
      race: draft.race || '',
      subrace: draft.subrace || '',
      alignment: draft.alignment || '',
      // 與既有編輯表單／新增兼職完全同形：name_en 用資料原字（如 'Fighter'），app 多處以 === 比對
      classes: [{ name_en: clsDef.name_en || clsDef.name_zh, level: 1, subclass: '' }],
      abilities: { str: scores.str, dex: scores.dex, con: scores.con, int: scores.int, wis: scores.wis, cha: scores.cha },
      abilityBonus: bonuses,
      hp: { current: hpMax, max: hpMax, temp: 0 },
      ac: 10,
      initiative: 0,
      inventory: [],
      spellbook: [],
      spellSlots: Array.from({ length: 9 }, function (_, idx) { return { level: idx + 1, max: 0, used: 0 }; }),
      familiars: [],
      skills: {},
      profSaves: {},
      worldProgress: {}
    };
    // 背景：沿用角色既有欄位 background（name 或自訂名稱）
    var bg = null;
    if (draft.customBackground) {
      var cname = String(draft.customBackground).trim();
      if (cname) char.background = cname;
    } else if (draft.background) {
      bg = findBackground(rules, draft.background);
      char.background = bg ? bg.name : String(draft.background);
    }
    // 豁免熟練：職業兩項（既有 profSaves[key]=true 存法）
    (CLASS_SAVES[clsKey] || []).forEach(function (k) { char.profSaves[k] = true; });
    // 技能：背景 grantedSkills 設 profSaves 同樣的 { proficient:true, expertise:false } 存法
    (bg && Array.isArray(bg.grantedSkills) ? bg.grantedSkills : []).forEach(function (zh) {
      if (!zh) return;
      var cur = char.skills[zh];
      if (cur && typeof cur === 'object') { cur.proficient = true; if (cur.expertise === undefined) cur.expertise = false; }
      else char.skills[zh] = { proficient: true, expertise: false };
    });
    return { ok: true, character: char };
  }

  var API = {
    ABILITY_KEYS: ABILITY_KEYS.slice(), ABILITY_ZH: ABILITY_ZH,
    POINT_BUY_COST: POINT_BUY_COST, POINT_BUY_MIN: POINT_BUY_MIN, POINT_BUY_MAX: POINT_BUY_MAX, POINT_BUY_TOTAL: POINT_BUY_TOTAL,
    STANDARD_ARRAY: STANDARD_ARRAY.slice(), ABILITY_MIN: ABILITY_MIN, ABILITY_MAX: ABILITY_MAX,
    CLASS_SAVES: CLASS_SAVES,
    abilityMod: mod, pointBuyCost: pointBuyCost, pointBuyTotal: pointBuyTotal, pointBuyRemaining: pointBuyRemaining,
    canPointBuyStep: canPointBuyStep, validateScores: validateScores, rollAbilitySet: rollAbilitySet,
    validateAssignment: validateAssignment,
    raceFixedBonuses: raceFixedBonuses, raceBonusTotal: raceBonusTotal, raceHasChoosableBonus: raceHasChoosableBonus,
    hitDieMax: hitDieMax, buildCharacter: buildCharacter
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.DND5E_CREATION_WIZARD = API;
})(typeof window !== 'undefined' ? window : global);
