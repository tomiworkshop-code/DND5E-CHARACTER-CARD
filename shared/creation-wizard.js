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

  /* 職業熟練（2014 PHB 職業表）。現有 data/classes.json 沒收護甲／武器／工具熟練欄，
   * 只在此處查表（同 CLASS_SAVES 做法）；資料檔補上 armor_zh / weapons_zh / tools_zh（或 armor／weapons／tools）後優先用資料。 */
  var CLASS_PROFICIENCIES = {
    artificer: { armor: ['輕甲', '中甲', '盾牌'], weapons: ['簡單武器'], tools: ['盜賊工具', '工匠工具', '另一種工匠工具'] },
    barbarian: { armor: ['輕甲', '中甲', '盾牌'], weapons: ['簡單武器', '軍用武器'], tools: [] },
    bard: { armor: ['輕甲'], weapons: ['簡單武器', '手弩', '長劍', '刺劍', '短劍'], tools: ['一種樂器', '另兩種樂器'] },
    cleric: { armor: ['輕甲', '中甲', '盾牌'], weapons: ['簡單武器'], tools: [] },
    druid: { armor: ['輕甲', '中甲', '盾牌'], weapons: ['短棍', '匕首', '標槍', '長棍', '彎刀', '鐮刀', '投石索', '長矛'], tools: ['藥草工具'] },
    fighter: { armor: ['輕甲', '中甲', '重甲', '盾牌'], weapons: ['簡單武器', '軍用武器'], tools: [] },
    monk: { armor: [], weapons: ['簡單武器', '短劍'], tools: ['一種工匠工具或樂器'] },
    paladin: { armor: ['輕甲', '中甲', '重甲', '盾牌'], weapons: ['簡單武器', '軍用武器'], tools: [] },
    ranger: { armor: ['輕甲', '中甲', '盾牌'], weapons: ['簡單武器', '軍用武器'], tools: [] },
    rogue: { armor: ['輕甲'], weapons: ['簡單武器', '手弩', '長劍', '刺劍', '短劍'], tools: ['盜賊工具'] },
    sorcerer: { armor: [], weapons: ['匕首', '飛鏢', '投石索', '長棍', '輕弩'], tools: [] },
    warlock: { armor: ['輕甲'], weapons: ['簡單武器'], tools: [] },
    wizard: { armor: [], weapons: ['匕首', '飛鏢', '投石索', '長棍', '輕弩'], tools: [] }
  };
  /* 技能繁中名相容：技能頁 key 以 coreRules.SKILLS 的 zh 為準（本專案是「洞悉」「動物認同」）；
   * 若選項或來源寫成別的譯名（「洞察」「動物馴養」），統一回技能頁 key，才讀得到 char.skills[zh]。 */
  var SKILL_ALIASES = { '洞察': '洞悉', '動物馴養': '動物認同', '遊說': '說服' };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function mod(score) { return Math.floor((num(score, 10) - 10) / 2); }
  function skillKey(zh) { var s = String(zh || '').trim(); return SKILL_ALIASES[s] || s; }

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

  /* =====================================================================
   * U3.1 第 6 步「職業選擇」：技能、專精、1 級職業選項、子職業、法術、熟練、語言
   * 選項／法術規則一律重用 level-rules（DND5E_LEVEL_RULES）與 levelup-wizard
   * 既有的 planLevelUp / spellsAvailableFor / spellCountsFor，不另寫平行規則。
   * ===================================================================== */
  function levelRulesOf() {
    if (typeof module !== 'undefined' && module.exports) {
      try { return require('./level-rules.js'); } catch (e) { return null; }
    }
    return global.DND5E_LEVEL_RULES || global.LevelRules || null;
  }
  function lowStr(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  function classKeyOf(def) { return lowStr(def && (def.name_en || def.name_zh || def.name)); }
  function uniqStr(list) { var seen = {}, out = []; (list || []).forEach(function (x) { var s = String(x == null ? '' : x).trim(); if (!s || seen[s]) return; seen[s] = 1; out.push(s); }); return out; }
  function asArr(v) { return Array.isArray(v) ? v.slice() : (v == null || v === '' ? [] : [v]); }

  /** 職業熟練：資料檔優先（armor／weapons／tools，可帶 _zh），缺則用內建查表。 */
  function classProficiencies(def) {
    var k = classKeyOf(def);
    var table = CLASS_PROFICIENCIES[k] || { armor: [], weapons: [], tools: [] };
    function pick(d) {
      if (!d) return null;
      var a = d.armor_zh !== undefined ? d.armor_zh : (d.armor !== undefined ? d.armor : d.profArmor);
      var w = d.weapons_zh !== undefined ? d.weapons_zh : (d.weapons !== undefined ? d.weapons : d.profWeapon);
      var t = d.tools_zh !== undefined ? d.tools_zh : (d.tools !== undefined ? d.tools : d.profTool);
      if (a === undefined && w === undefined && t === undefined) return null;
      return { armor: uniqStr(asArr(a)), weapons: uniqStr(asArr(w)), tools: uniqStr(asArr(t)) };
    }
    var fromData = pick(def && def.proficiencies) || pick(def);
    if (fromData) return fromData;
    return { armor: table.armor.slice(), weapons: table.weapons.slice(), tools: table.tools.slice() };
  }

  /* 種族語言：races.json 沒有結構化 languages 欄位，只把語言寫在 traits_zh 的「語言／額外語言」敘述裡。
   * 做法：從敘述抓「…語」名詞（過濾「另一種你所選擇的語言／額外自選語言」等自選字眼），
   * 自選額數另計（selfPick），讓 UI 可讓玩家自選。資料檔將來若加上 languages 欄位，優先使用。 */
  function normLang(w) {
    var s = String(w || '').replace(/（若存在於你的戰役）/, '').trim();
    // 去掉前導連接詞（和、以及、或、與、及）
    s = s.replace(/^(?:和|以及|或|與|及|、|，|,)+\s*/, '');
    // 部分種族資料把「煉獄語」寫成「炼狱語」（簡體炼）；統一成繁中
    return s.replace(/^炼/, '煉');
  }
  function langSelfCount(text) {
    var t = String(text || '');
    if (!t) return 0;
    if (/two other languages|two additional languages|two languages of your choice|兩種任選/i.test(t)) return 2;
    if (/another language of your choice|one other language|one extra language|one additional language|額外自選語言|另一種你所選擇的語言|另一種語言/i.test(t)) return 1;
    return 0;
  }
  function extractLangNames(text) {
    var t = String(text || '').trim();
    if (!t) return [];
    var out = [];
    // 句子主體：取句號／換行前；若含「」長句，後半是語源描述可先截到第一個「。」
    var head = t.split(/[。\n]/)[0];
    // 先移除帶頭動詞子句：「你可以說、讀、寫」「你能夠說、讀、寫」「You can speak, read, and write」
    head = head.replace(/^.*?(?:說、讀、寫|speak, read, and write|speak, read and write)\s*/i, '');
    // 去掉「…和/以及/、…、」連接詞與自選語言的描述片段
    head = head.replace(/(?:和|以及|並|或|以及|,)\s*(?:另一種|一種|兩種|一個|兩個|two other|one other|one extra|one additional|another)[^,，、和。]*?(?:語言|language)[^,，、和。]*/gi, '');
    head = head.replace(/(?:和|以及|並|或)?\s*(?:另一種你所選擇的語言|另一個自選語言|一個額外自選語言|自選語言|額外自選語言)/g, '');
    (head.match(/[\u4e00-\u9fff]{1,5}語(?:（若存在於你的戰役）)?/g) || []).forEach(function (w) {
      var s = normLang(w);
      if (s === '語' || /語言$/.test(s) || /種語/.test(s) || /所知/.test(s)) return; // 自選語言碎片、死靈類
      out.push(s);
    });
    // 「通用語和龍語」可能連在一起（無連接詞分隔的寫法）：展開常規「A語B語」
    var expanded = [];
    out.forEach(function (w) {
      if (w.length > 3 && w.indexOf('語') !== w.length - 1) {
        var parts = w.match(/[\u4e00-\u9fff]{1,4}語/g) || [w];
        parts.forEach(function (p) { expanded.push(normLang(p)); });
      } else expanded.push(w);
    });
    out = expanded;
    // 英文種族（Most UA／PS 条目）：「Common and Sylvan」「Common, Merfolk」
    if (!out.length) {
      var en = t.match(/(?:write|speak)[^.\n]*/i);
      if (en) {
        (en[0].match(/\b(Common|Elvish|Draconic|Dwarvish|Giant|Gnomish|Halfling|Orc|Goblin|Sylvan|Abyssal|Celestial|Infernal|Primordial|Aquan|Auran|Ignan|Terran|Undercommon|Deep Speech|Merfolk|Quori|Vampire|Gith|Minotaur|Kor)\b/g) || []).forEach(function (w) {
          var map = { Common: '通用語', Elvish: '精靈語', Draconic: '龍語', Dwarvish: '矮人語', Giant: '巨人語', Gnomish: '地侏語', Halfling: '半身人語', Orc: '獸人語', Goblin: '哥布林語', Sylvan: '木族語', Abyssal: '深淵語', Celestial: '天界語', Infernal: '煉獄語', Primordial: '原始語', Aquan: '水族語', Auran: '氣族語', Ignan: '火族語', Terran: '土族語', Undercommon: '地底通用語', 'Deep Speech': '深潛語', Merfolk: '人魚語', Quori: '奎瑞語', Vampire: '吸血鬼語', Gith: '吉斯人語', Minotaur: '牛頭語', Kor: '寇爾語' };
          out.push(map[w] || w);
        });
      }
    }
    // 去重
    return uniqStr(out);
  }
  /** 種族＋子種族固定語言與自選碼數；資料有 languages 欄優先。 */
  function raceLanguages(raceObj, subObj, rules) {
    var fixed = [], selfPick = 0;
    function fromData(obj) {
      if (!obj) return false;
      var langs = obj.languages_zh || obj.languages;
      if (Array.isArray(langs) && langs.length) { fixed = fixed.concat(langs); return true; }
      return false;
    }
    var usedData = fromData(raceObj) || fromData(subObj);
    if (!usedData) {
      function scan(obj) {
        if (!obj) return;
        (obj.traits_zh || []).forEach(function (tr) {
          if (!tr) return;
          var nm = String(tr.name_zh || '');
          if (nm !== '語言' && nm !== '額外語言') return;
          var desc = String(tr.desc_zh || '');
          var nms = extractLangNames(desc);
          if (nm === '額外語言') {
            // 額外語言：若純粹是「選一樓語言」則 selfPick += 1；若提到具體語言（如「水族語」）也算固定
            if (nms.length && !/選擇|自選/.test(desc)) { fixed = fixed.concat(nms); }
            else selfPick += 1;
          } else {
            fixed = fixed.concat(nms);
            var sc = langSelfCount(desc);
            selfPick = Math.max(selfPick, sc);
          }
        });
      }
      scan(raceObj); scan(subObj);
    }
    // 掃描出來只有「語言」名詞的固定值；若有子種族將語言全換了一輪（如野精靈「木族語、精靈語」），
    // 以子種族為主：主種族固定語言若子種族有「語言」 trait 則不重覆母系預設外的猜。
    fixed = uniqStr(fixed.map(function (x) { return String(x); }));
    return { fixed: fixed, selfPick: selfPick };
  }

  /** 職業技能數量（2014 PHB：吟遊 3、遊俠 3、盜賊 4、其餘 2）。資料可覆寫（skills_count）。 */
  var CLASS_SKILL_COUNT = { artificer: 2, barbarian: 2, bard: 3, cleric: 2, druid: 2, fighter: 2, monk: 2, paladin: 2, ranger: 3, rogue: 4, sorcerer: 2, warlock: 2, wizard: 2 };
  function classSkillCount(def) {
    if (def && Number(def.skills_count) > 0) return Number(def.skills_count);
    var k = classKeyOf(def);
    return CLASS_SKILL_COUNT[k] || 2;
  }
  function allSkillNames(rules) {
    var rv = rulesView(rules);
    var names = [];
    (rv.skills || []).forEach(function (s) { if (s && s.zh) names.push(s.zh); });
    return uniqStr(names).length ? uniqStr(names) : ['特技', '動物認同', '奧秘', '運動', '欺瞞', '歷史', '洞悉', '威嚇', '調查', '醫藥', '自然', '察覺', '表演', '說服', '宗教', '巧手', '隱匿', '求生'];
  }
  /** 職業可選技能池：skills_choices（含「任何技能」＝全部 18 項）；正規化中文鍵。 */
  function classSkillOptions(def, rules) {
    var all = allSkillNames(rules);
    var raw = (def && Array.isArray(def.skills_choices)) ? def.skills_choices : [];
    var any = false, out = [];
    raw.forEach(function (x) { if (String(x).trim() === '任何技能') any = true; else out.push(skillKey(x)); });
    if (any || !raw.length) return any ? all.slice() : out.filter(function (x) { return all.indexOf(x) !== -1; });
    // 以 coreRules.SKILLS 順序排列，維持 18 項一致
    var order = {};
    all.forEach(function (n, i) { order[n] = i; });
    return uniqStr(out).filter(function (x) { return order[x] !== undefined; }).sort(function (a, b) { return order[a] - order[b]; });
  }

  /** 1 級角色空白骨架（供 planLevelUp 規劃「從 0 級升到 1 級」用，不改傳入物件，不含 id）。 */
  function probeCharacter(draft, rules) {
    var rv = rulesView(rules);
    var clsDef = findClass(rv, draft && draft.classKey);
    if (!clsDef) return null;
    var clsKey = lowStr(clsDef.name_en);
    var score = {};
    ABILITY_KEYS.forEach(function (k) { score[k] = num(draft.abilities && draft.abilities[k], 10); });
    var raceObj = draft.race ? findRace(rv, draft.race) : null;
    var subObj = (draft.race && draft.subrace) ? findSubrace(rv, draft.race, draft.subrace) : null;
    var bonus = raceBonusTotal(raceObj, subObj);
    var eff = {};
    ABILITY_KEYS.forEach(function (k) { eff[k] = score[k] + (Number(bonus[k]) || 0); });
    var clsEntry = { name_en: clsDef.name_en || clsDef.name_zh, level: 0 };
    if (draft.subclass) clsEntry.subclass = draft.subclass;
    return {
      classKey: clsKey,
      character: { classes: [clsEntry], abilities: eff, abilityBonus: bonus, skills: {}, profSaves: {},
        spellbook: [], feat: null, profTool: [] },
      abilityMods: eff, conMod: mod(eff.con)
    };
  }

  /** 依 draft 取得 levelup-wizard 風格的 1 級計畫步驟（重用 planLevelUp，不寫平行規則）。
   *  draft: { classKey, subclass?, abilities, background?, customBackground?, race?, subrace?, skills? }
   *  opts:  { classChoices, spells, skills?, needSpells? }
   *  回傳 { ok, plan, steps, classKey, className, classNameZh, subLevel, subclasses, ... } */
  function levelOnePlan(draft, rules, opts) {
    opts = opts || {};
    var L = levelRulesOf();
    var rv = rulesView(rules);
    var clsDef = findClass(rv, draft && draft.classKey);
    if (!clsDef) return { ok: false, error: 'NO_CLASS' };
    var clsKey = lowStr(clsDef.name_en);
    var classChoices = opts.classChoices || {};
    if (!L) return { ok: false, error: 'NO_LEVEL_RULES' };
    var pc = probeCharacter(draft, rules);
    var subClasses = ((classChoices.subclasses || {})[clsKey] || {});
    var subLevel = subClasses.level || clsDef.subclass_level || 0;
    var subList = (subClasses.list && subClasses.list.length ? subClasses.list : ((clsDef.subclasses || []).map(function (s) { return { name_en: s.name_en, name_zh: s.name_zh, source: s.source || '' }; })));
    var pending = draft.subclass || null;
    var plan = L.planLevelUp(pc.character, clsKey, {
      classChoices: classChoices,
      options: { pendingSubclass: pending },
      abilityMods: pc.abilityMods, conMod: pc.conMod
    });
    if (!plan || plan.error) return { ok: false, error: (plan && plan.error) || 'PLAN_FAILED' };
    /* 已選子職業時 planLevelUp 不再出 subclass 步；1 級子職業職業仍要保留選單，玩家才能更換 */
    var needsSubclass = (Number(subLevel) === 1 && subList.length > 0) ||
      !!plan.steps.some(function (s) { return s.type === 'subclass'; });
    var steps = plan.steps.filter(function (s) { return s.type === 'choice' || s.type === 'spells'; });
    return {
      ok: true, classKey: clsKey, className: clsDef.name_en || clsDef.name_zh, classNameZh: clsDef.name_zh || clsDef.name_en,
      subclassLevel: subLevel, subclasses: subList, needsSubclass: needsSubclass, subclassChosen: pending,
      isThirdCaster: L.isThirdCaster ? L.isThirdCaster(clsKey, pending, 1) : false,
      plan: plan, steps: steps, classChoices: classChoices
    };
  }

  /** 選項名稱 → 顯示中文（選項有 name_zh 用 name_zh；專精等以技能中文原名顯示）。 */
  function choiceOptionLabel(choiceDef, name) {
    if (!choiceDef || !choiceDef.options) return String(name || '');
    var hit = null;
    choiceDef.options.forEach(function (o) { if (!hit && lowStr(o.name_en) === lowStr(name)) hit = o; });
    return hit ? (hit.name_zh || hit.name_en || name) : String(name || '');
  }
  /** 取得某個 choice step 的選項清單（陣列 of { name_en, name_zh, alias?, help_zh? }）。
   *  expertise（無 options 的）：只列已熟練技能（可選盜賊工具）與升級精靈同一規則（proficient 且非 expertise）。 */
  function choiceStepOptions(step, draft, rules, opts) {
    opts = opts || {};
    var classChoices = opts.classChoices || {};
    var def = (((classChoices.choices || {})[opts.classKey || '']) || {})[step.key] || null;
    var kind = step.kind || (def && def.kind) || step.key;
    var out = [];
    if (def && Array.isArray(def.options) && def.options.length) {
      def.options.forEach(function (o) { out.push({ name_en: o.name_en, name_zh: o.name_zh || o.name_en, source: o.source || '' }); });
      return { kind: kind, label_zh: (def.label_zh || step.label_zh || step.key), help_zh: def.help_zh || '', options: out, freeText: false };
    }
    if (kind === 'expertise') {
      var sheetSkills = skillsSheet(draft, rules);
      var prof = Object.keys(sheetSkills).filter(function (zh) { return sheetSkills[zh] && sheetSkills[zh].proficient; });
      // 與升級精靈一致：取角色 skills 中 proficient 且未 expertise 的技能；若沒有任何熟練資料則退回全部 18 項。
      var anyProf = prof.length > 0;
      var pool = anyProf ? prof : allSkillNames(rules);
      pool.forEach(function (zh) { out.push({ name_en: zh, name_zh: zh, alias: '', help_zh: '熟練加倍·非首次熟練', source: 'PHB' }); });
      if (lowStr(opts.classKey) === 'rogue') out.push({ name_en: '盜賊工具', name_zh: '盜賊工具', alias: "Thieves' Tools", help_zh: '熟練加倍·非首次熟練：開鎖、拆除陷阱', source: 'PHB' });
      return { kind: kind, label_zh: (def && def.label_zh) || step.label_zh || '專精', help_zh: (def && def.help_zh) || '熟練加倍：既有熟練×2，非首次熟練。', options: out, freeText: false };
    }
    // 無詞彙表的列表型（宿敵／自然探索者等）：自由文字輸入
    return { kind: kind, label_zh: (def && def.label_zh) || step.label_zh || step.key, help_zh: (def && def.help_zh) || '', options: [], freeText: !(def && def.options) };
  }

  /** 目前角色 skills 表（背景技能 + 已選職業技能 + 已熟練標記），與 buildCharacter 同一存法。 */
  function skillsSheet(draft, rules) {
    var rv = rulesView(rules);
    var out = {};
    function prof(zh) {
      var k = skillKey(zh);
      if (!k) return;
      if (!out[k]) out[k] = { proficient: true, expertise: false };
      else out[k].proficient = true;
    }
    var bgSkills = backgroundSkills(draft, rules);
    bgSkills.forEach(prof);
    asArr(draft && draft.classSkills).forEach(prof);
    var exp = asArr(draft && draft.expertise);
    exp.forEach(function (zh) { var k = skillKey(zh); if (out[k]) out[k].expertise = true; });
    return out;
  }

  function backgroundSkills(draft, rules) {
    var rv = rulesView(rules);
    if (!draft || draft.customBackground && String(draft.customBackground).trim()) return [];
    var bg = draft && draft.background ? findBackground(rv, draft.background) : null;
    var fixed = (bg && Array.isArray(bg.grantedSkills)) ? bg.grantedSkills.map(skillKey) : [];
    var picks = asArr(draft && draft.backgroundSkillPicks).map(skillKey);
    return fixed.concat(picks);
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
    // 技能：背景 grantedSkills 設 profSaves 同樣的 { proficient:true, expertise:false } 存法（正規化為技能頁 key）
    function markSkill(zh, expertise) {
      var key = skillKey(zh);
      if (!key) return;
      var cur = char.skills[key];
      if (cur && typeof cur === 'object') { cur.proficient = true; if (cur.expertise === undefined) cur.expertise = false; if (expertise) cur.expertise = true; }
      else char.skills[key] = { proficient: true, expertise: !!expertise };
    }
    backgroundSkills(draft, rules).forEach(function (zh) { markSkill(zh, false); });

    // ---- U3.1：第 6 步「職業選擇」（draft.classSkills / expertise / classChoices / subclass / spells / raceLanguages）----
    var L = levelRulesOf();
    var classChoicesData = draft.classChoices || null;
    asArr(draft.classSkills).forEach(function (zh) { markSkill(zh, false); });
    // 專精（expertise）：choice 步驟的 classChoices.expertise 為主（升級精靈也以 choices.expertise 存）；draft.expertise 兼容
    var expList = asArr(draft.expertise).concat(asArr((draft.classChoices || {}).expertise));
    expList.forEach(function (zh) { markSkill(zh, true); });
    var clsEntry = char.classes[0];
    // 子職業：與既有 classes[].subclass 同形（英文名，例：'Life Domain'）；升級精靈寫 subclass_en，這裡沿用既有欄位 subclass。
    var subclassEn = draft.subclass || '';
    if (subclassEn) clsEntry.subclass = subclassEn;
    // 1 級職業選項（choices）：只寫有詞彙表或可在升級精靈安全存放的 key（同 levelup-wizard.choiceStoreMode）
    var choicesOut = {};
    var picked = draft.classChoices || {};
    Object.keys(picked || {}).forEach(function (ck) {
      var vals = asArr(picked[ck]);
      if (!vals.length) return;
      choicesOut[ck] = vals.slice();
    });
    var spellsPicked = draft.spells || null;
    if (Object.keys(choicesOut).length) clsEntry.choices = choicesOut;
    // 法術（與升級精靈 applySpells 同形）：戲法 → classes[0].cantrips + char.cantrips；法術 → spellbook + spellsText
    var normName = function (n) { return lowStr(n); };
    var spellData = draft._spellIndex && typeof draft._spellIndex === 'object' ? draft._spellIndex : null;
    function findSpellObj(name) {
      if (!spellData) return null;
      var low = lowStr(name); var hit = null;
      Object.keys(spellData).forEach(function (k) { if (!hit && lowStr(k) === low) hit = spellData[k]; });
      return hit;
    }
    var spellAbility = ({ bard: 'cha', cleric: 'wis', druid: 'wis', paladin: 'cha', ranger: 'wis', sorcerer: 'cha', warlock: 'cha', wizard: 'int', artificer: 'int' })[clsKey] || null;
    if (spellsPicked) {
      var cants = asArr(spellsPicked.cantrips);
      if (cants.length) {
        clsEntry.cantrips = [];
        char.cantrips = [];
        cants.forEach(function (n) {
          var s = findSpellObj(n);
          var l0 = s ? clone(s) : { name_en: n, level: 0 };
          clsEntry.cantrips.push(l0);
          char.cantrips.push(l0);
        });
      }
      var toBook = [].concat(asArr(spellsPicked.known), asArr(spellsPicked.prepared), asArr(spellsPicked.spellbook), asArr(draft.subclassGrantSpells));
      var seenBook = {};
      (char.spellbook || []).forEach(function (x) { var nm = (x && (x.name_en || x.name)) || ''; if (nm) seenBook[normName(nm)] = 1; });
      toBook.forEach(function (n) {
        if (seenBook[normName(n)]) return;
        var s = findSpellObj(n);
        char.spellbook.push({ id: (s && s.id) || n, name: n, level: s ? (Number(s.level) || 1) : 1 });
        seenBook[normName(n)] = 1;
      });
    }
    // 職業熟練：護甲／武器／工具（欄位同 character-schema：profArmor / profWeapon / profTool）
    var profs = classProficiencies(clsDef);
    char.profArmor = profs.armor.slice();
    char.profWeapon = profs.weapons.slice();
    char.profTool = profs.tools.slice();
    // 種族語言（races.json trait「語言」解析；加上自選語言）
    var langs = raceLanguages(raceObj, subObj, rules);
    var chosenLangs = asArr(draft.raceLanguages);
    char.languages = uniqStr(langs.fixed.concat(chosenLangs));
    // 法術位與法術施法參數：沿用 level-rules.spellSlotsFor；有法術才寫入
    if (L && clsKey) {
      try {
        var sl = L.spellSlotsFor({ classes: [{ name_en: clsDef.name_en || clsDef.name_zh, level: 1, subclass: subclassEn || null }] });
        if (sl && sl.slots && Object.keys(sl.slots).length) {
          char.spellSlots = char.spellSlots.map(function (s) { s.max = Number(sl.slots[s.level] || 0); return s; });
        }
        if (sl && sl.pactSlots) char.pactSlots = clone(sl.pactSlots);
      } catch (e) { /* 規則表缺漏時保留預設空位 */ }
    }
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
    hitDieMax: hitDieMax, buildCharacter: buildCharacter,
    CLASS_PROFICIENCIES: CLASS_PROFICIENCIES, CLASS_SKILL_COUNT: CLASS_SKILL_COUNT, SKILL_ALIASES: SKILL_ALIASES,
    skillKey: skillKey, classProficiencies: classProficiencies, classSkillCount: classSkillCount,
    classSkillOptions: classSkillOptions, levelOnePlan: levelOnePlan, choiceStepOptions: choiceStepOptions,
    choiceOptionLabel: choiceOptionLabel, skillsSheet: skillsSheet, backgroundSkills: backgroundSkills,
    raceLanguages: raceLanguages
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.DND5E_CREATION_WIZARD = API;
})(typeof window !== 'undefined' ? window : global);
