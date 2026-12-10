// Subclass alias table (static, no fetch): characters store subclasses as English full names
// ("Path of the Berserker"), Chinese names ("狂戰士之道" / "狂戰士（PHB）") or bare short names.
// This maps every subclass of the 13 classes (data/classes.json + data/class-choices.json) to a
// kebab short id ("berserker", "arcane-trickster", ...) and enforces "subclass belongs to class".
(function () {
  const CLS = {
    artificer: '奇械師', barbarian: '野蠻人', bard: '吟遊詩人', cleric: '牧師', druid: '德魯伊',
    fighter: '戰士', monk: '武僧', paladin: '聖武士', ranger: '遊俠', rogue: '盜賊',
    sorcerer: '術士', warlock: '邪術師', wizard: '法師'
  };
  // [id, English names..., Chinese names...]; first entry is the canonical short name.
  const TABLE = {
    artificer: [
      ['alchemist', 'Alchemist', '鍊金術師'],
      ['artillerist', 'Artillerist', '炮術師', '砲術師'],
      ['battle-smith', 'Battle Smith', '戰鬥鐵匠'],
      ['armorer', 'Armorer', '護甲師', '裝甲師']
    ],
    barbarian: [
      ['berserker', 'Path of the Berserker', '狂戰士之道', '狂戰士'],
      ['totem-warrior', 'Path of the Totem Warrior', '圖騰武者之道', '圖騰勇士', '圖騰武者'],
      ['ancestral-guardian', 'Path of the Ancestral Guardian', '先祖守護者之道', '先祖守護者'],
      ['storm-herald', 'Path of the Storm Herald', '風暴使者之道', '風暴使者'],
      ['zealot', 'Path of the Zealot', '狂熱者之道', '狂熱者'],
      ['beast', 'Path of the Beast', '野獸之道', '野獸'],
      ['wild-magic', 'Path of Wild Magic', '狂野魔法之道', '狂野魔法']
    ],
    bard: [
      ['lore', 'College of Lore', '知識學院'],
      ['valor', 'College of Valor', '勇氣學院'],
      ['glamour', 'College of Glamour', '魅惑學院'],
      ['swords', 'College of Swords', '劍刃學院', '劍刃'],
      ['whispers', 'College of Whispers', '低語學院', '低語'],
      ['creation', 'College of Creation', '創造學院', '創造'],
      ['eloquence', 'College of Eloquence', '雄辯學院', '雄辯']
    ],
    cleric: [
      ['knowledge', 'Knowledge Domain', '知識領域'],
      ['life', 'Life Domain', '生命領域'],
      ['light', 'Light Domain', '光明領域'],
      ['nature', 'Nature Domain', '自然領域'],
      ['tempest', 'Tempest Domain', '風暴領域'],
      ['trickery', 'Trickery Domain', '詭術領域'],
      ['war', 'War Domain', '戰爭領域'],
      ['forge', 'Forge Domain', '鍛造領域'],
      ['grave', 'Grave Domain', '墳墓領域'],
      ['order', 'Order Domain', '秩序領域'],
      ['peace', 'Peace Domain', '和平領域'],
      ['twilight', 'Twilight Domain', '暮光領域']
    ],
    druid: [
      ['land', 'Circle of the Land', '大地結社', '土地之環', '大地之環'],
      ['moon', 'Circle of the Moon', '明月結社', '月之環'],
      ['dreams', 'Circle of Dreams', '夢境結社', '夢境之環'],
      ['shepherd', 'Circle of the Shepherd', '牧者結社', '牧者之環'],
      ['spores', 'Circle of Spores', '孢子結社', '孢子之環'],
      ['stars', 'Circle of Stars', '星辰結社', '星辰之環'],
      ['wildfire', 'Circle of Wildfire', '野火結社', '野火之環']
    ],
    fighter: [
      ['champion', 'Champion', '鬥士', '併王'],
      ['battle-master', 'Battle Master', '戰鬥大師', '戰闘大師'],
      ['eldritch-knight', 'Eldritch Knight', '祕法騎士', '奧法騎士'],
      ['arcane-archer', 'Arcane Archer', '奧法射手'],
      ['cavalier', 'Cavalier', '騎兵'],
      ['samurai', 'Samurai', '武士'],
      ['psi-warrior', 'Psi Warrior', '靈能戰士'],
      ['rune-knight', 'Rune Knight', '符文騎士']
    ],
    monk: [
      ['open-hand', 'Way of the Open Hand', '開掌之道', '開掌'],
      ['shadow', 'Way of Shadow', '暗影之道', '暗影'],
      ['four-elements', 'Way of the Four Elements', '四象之道', '四象', '四元素之道'],
      ['drunken-master', 'Way of the Drunken Master', '醉拳之道', '醉拳'],
      ['kensei', 'Way of the Kensei', '劍聖之道', '劍聖'],
      ['sun-soul', 'Way of the Sun Soul', '旭日之道', '旭日'],
      ['mercy', 'Way of Mercy', '慈悲之道', '慈悲'],
      ['astral-self', 'Way of the Astral Self', '星我之道', '星我']
    ],
    paladin: [
      ['devotion', 'Oath of Devotion', '奉獻誓言', '奉獻'],
      ['ancients', 'Oath of the Ancients', '遠古誓言', '遠古'],
      ['vengeance', 'Oath of Vengeance', '復仇誓言', '復仇'],
      ['conquest', 'Oath of Conquest', '征服誓言', '征服'],
      ['redemption', 'Oath of Redemption', '救贖誓言', '救贖'],
      ['glory', 'Oath of Glory', '榮耀誓言', '榮耀'],
      ['watchers', 'Oath of the Watchers', '守望誓言', '守望']
    ],
    ranger: [
      ['hunter', 'Hunter', '狩獵者'],
      ['beast-master', 'Beast Master', '馭獸大師', '馭獸師'],
      ['gloom-stalker', 'Gloom Stalker', '幽暗潛伏者'],
      ['horizon-walker', 'Horizon Walker', '地平線行者'],
      ['monster-slayer', 'Monster Slayer', '怪物殺手'],
      ['fey-wanderer', 'Fey Wanderer', '妖精漫遊者'],
      ['swarmkeeper', 'Swarmkeeper', '蟲群守護者']
    ],
    rogue: [
      ['arcane-trickster', 'Arcane Trickster', '詭術師'],
      ['assassin', 'Assassin', '刺客'],
      ['thief', 'Thief', '神偷'],
      ['inquisitive', 'Inquisitive', '審問者'],
      ['mastermind', 'Mastermind', '主謀'],
      ['scout', 'Scout', '斥候'],
      ['swashbuckler', 'Swashbuckler', '劍客'],
      ['phantom', 'Phantom', '幽影'],
      ['soulknife', 'Soulknife', '心靈刃']
    ],
    sorcerer: [
      ['draconic', 'Draconic Bloodline', '龍族血脈', '龍裔血脈'],
      ['wild-magic', 'Wild Magic', '狂野魔法'],
      ['divine-soul', 'Divine Soul', '神聖之魂'],
      ['shadow-magic', 'Shadow Magic', '暗影魔法'],
      ['storm', 'Storm Sorcery', '風暴術法', '風暴術'],
      ['aberrant-mind', 'Aberrant Mind', '異變心靈'],
      ['clockwork', 'Clockwork Soul', '時械之魂']
    ],
    warlock: [
      ['archfey', 'The Archfey', '妖精領主'],
      ['fiend', 'The Fiend', '魔鬼'],
      ['great-old-one', 'The Great Old One', '遠古巨物'],
      ['celestial', 'The Celestial', '天界宗主'],
      ['hexblade', 'The Hexblade', '咒劍宗主'],
      ['fathomless', 'The Fathomless', '深海宗主'],
      ['genie', 'The Genie', '巨靈宗主']
    ],
    wizard: [
      ['abjuration', 'School of Abjuration', '防護學派'],
      ['conjuration', 'School of Conjuration', '咒法學派'],
      ['divination', 'School of Divination', '預言學派'],
      ['enchantment', 'School of Enchantment', '惑控學派'],
      ['evocation', 'School of Evocation', '塑能學派'],
      ['illusion', 'School of Illusion', '幻術學派'],
      ['necromancy', 'School of Necromancy', '死靈學派'],
      ['transmutation', 'School of Transmutation', '變化學派'],
      ['war-magic', 'War Magic', '戰魔法'],
      ['bladesinging', 'Bladesinging', '劍歌'],
      ['scribes', 'Order of Scribes', '抄錄會']
    ]
  };
  // Normalise a name for matching: width fold (full→half), strip source tags 「（PHB）」/「(TCE)」,
  // all brackets/punctuation/spaces; lowercase.
  function norm(v) {
    let s = String(v == null ? '' : v);
    s = s.replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)).replace(/\u3000/g, ' ');
    s = s.replace(/[（(【\[][^）)】\]]*[）)】\]]/g, ''); // drop (PHB) / （PHB）/ 【...】
    s = s.replace(/[^0-9A-Za-z\u4e00-\u9fff]/g, '');   // keep letters, digits, CJK
    return s.toLowerCase();
  }
  const ID_TO_CLS = {}, ID_TO_NAMES = {}, BY_CLS = {};
  for (const cls of Object.keys(TABLE)) {
    BY_CLS[cls] = new Map();
    for (const row of TABLE[cls]) {
      const id = row[0], names = row.slice(1);
      ID_TO_CLS[id] = cls; ID_TO_NAMES[id] = names;
      for (const n of names) {
        const k = norm(n);
        if (!k) continue;
        if (!BY_CLS[cls].has(k)) BY_CLS[cls].set(k, id);
      }
    }
  }
  // Exact name -> class (needed to know which class a bare Chinese/English name belongs to).
  const GLOBAL = new Map();
  for (const cls of Object.keys(BY_CLS)) for (const [k, id] of BY_CLS[cls]) if (!GLOBAL.has(k)) GLOBAL.set(k, { cls, id });
  // Short-name suffix: "Berserker" from "Path of the Berserker" (paths/oaths/colleges/domains/schools).
  // PREFIX is matched on the ORIGINAL lowercase words, because norm() strips spaces.
  const PREFIX = new Set(['path', 'of', 'the', 'college', 'domain', 'way', 'oath', 'circle', 'school', 'order']);
  function short(en) {
    const words = String(en).split(/\s+/).map(norm).filter(Boolean);
    const raw = String(en).split(/\s+/).map((x) => x.toLowerCase()).filter(Boolean);
    let i = 0;
    while (i < words.length - 1 && PREFIX.has(raw[i])) i++;
    return words.slice(i).join('');
  }
  const SUBS = {}; // cls -> { id -> [raw names] }
  for (const cls of Object.keys(TABLE)) {
    SUBS[cls] = {};
    for (const row of TABLE[cls]) SUBS[cls][row[0]] = row.slice(1);
    const shorts = new Map();
    for (const row of TABLE[cls]) {
      const en = row[1];
      const s = short(en);
      if (s && s !== norm(en) && !shorts.has(s)) shorts.set(s, row[0]);
    }
    for (const [s, id] of shorts) { BY_CLS[cls].set(s, id); GLOBAL.set(s, { cls, id }); }
  }
  // Canonical list per class (stable order) for tests/preview.
  const IDS = {};
  for (const cls of Object.keys(TABLE)) IDS[cls] = TABLE[cls].map((r) => r[0]);
  // resolve(cls, raw) -> id | null. Unknown / other-class subclass -> null (never throws).
  function resolve(cls, raw) {
    const c = String(cls || '').toLowerCase();
    if (!BY_CLS[c] || raw == null) return null;
    const k = norm(raw);
    if (!k) return null;
    return BY_CLS[c].has(k) ? BY_CLS[c].get(k) : null;
    // Unknown, or a subclass of another class: null (subclass belongs to one class only).
  }
  // Which class does this exact name belong to (for adapters that only know the name)? -> {cls,id}|null
  function owner(raw) {
    const k = norm(raw);
    return k && GLOBAL.has(k) ? { cls: GLOBAL.get(k).cls, id: GLOBAL.get(k).id } : null;
  }
  function names(id) { return ID_TO_NAMES[id] || []; }
  window.PlushSubclassAlias = { resolve, owner, names, norm, short, classes: CLS, ids: IDS, SUBS };
  window.SUBCLASS_ALIAS = SUBS; // flat cls -> {id: [names]} for quick inspection
})();
