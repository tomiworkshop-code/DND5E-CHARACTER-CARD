// App adapter: character record -> plush doll SVG; Vue components
(function () {
  const CLASS_ALIAS = {
    '野蠻人': 'barbarian', '吟遊詩人': 'bard', '牧師': 'cleric', '德魯伊': 'druid', '戰士': 'fighter',
    '武僧': 'monk', '聖武士': 'paladin', '聖騎士': 'paladin', '遊俠': 'ranger', '盜賊': 'rogue', '術士': 'sorcerer',
    '邪術師': 'warlock', '契術師': 'warlock', '法師': 'wizard', '奇械師': 'artificer'
  };
  // Subclass naming policy: the PLUSH table (subclass-alias.js) is the single source of subclass ids.
  // Bare subtypes that share a word with a class name (e.g. barbarian's "Path of Wild Magic" and
  // sorcerer's "Wild Magic") are resolved by CLASS first, so no cross-class collision is possible.
  const low = (v) => String(v || '').trim().toLowerCase();
  // Subclass -> kebab short id, data-driven from subclass-alias.js (all 13 classes).
  // Only the main (outfit) class draws subclass detail, so the id is validated against that class;
  // unknown or other-class subclasses become null instead of throwing.
  function subId(cid, c) {
    const raw = c && (c.subclass_en || c.subclass);
    const A = window.PlushSubclassAlias;
    if (!cid || raw == null) return null;
    if (A) return A.resolve(cid, raw);
    const k = low(raw);
    return k === 'arcane trickster' || k === '詭術師' ? 'arcane-trickster' : null;
  }
  function classId(c) {
    const en = low(c && c.name_en), zh = String((c && c.name) || '').trim();
    if (window.CLASSES[en]) return en;
    if (CLASS_ALIAS[zh]) return CLASS_ALIAS[zh];
    return window.CLASSES[low(zh)] ? low(zh) : null;
  }
  // Resolve ch.race (zh / en / untranslated en / world-context brackets) to a plush look id.
  function raceId(ch) {
    if (!ch) return 'human';
    if (window.PlushRaces) return window.PlushRaces.resolveRace(ch.race_en || ch.race)[0];
    const alias = window.RACE_ALIAS || {};
    for (const v of [ch.race_en, ch.race]) {
      const k = alias[String(v || '').trim()] || alias[low(v)];
      if (k) return k;
    }
    return 'human';
  }
  // Resolve ch.subrace (海 / 海（MTF）/ 海（海｜MTF）/ 木精靈 / Sea) to a variant id of that race.
  function variantId(race, sub) {
    if (sub == null) return '';
    const s = String(sub).trim();
    if (!s) return '';
    const API = window.PlushRaces;
    if (!API) return '';
    const rid = raceId({ race });
    const r = API.resolveSubrace(race, s);
    // Return the PARENT id (first segment) so renderDoll(raceId, build, variant) works unchanged;
    // dollFor uses the resolved race+variant pair directly.
    return rid + ':' + (r.id || '');
  }
  function build(ch) {
    const list = ((ch && ch.classes) || []).map((c) => {
      const cid = classId(c);
      return { id: cid, level: Number(c && c.level) || 1, sub: subId(cid, c) };
    }).filter((c) => c.id);
    return list.length ? list : [{ id: 'adventurer' }];
  }
  const cache = new Map();
  // Cache key must include the variant so 精靈·木 and 精靈·海（MTF） don't collide.
  function dollFor(ch) {
    const rid = raceId(ch);
    const sub = ch && ch.subrace ? String(ch.subrace).trim() : '';
    const v = sub ? (window.PlushRaces ? (window.PlushRaces.resolveSubrace(rid, sub).id || '') : '') : '';
    const key = rid + '|' + v + '|' + JSON.stringify(build(ch));
    if (!cache.has(key)) cache.set(key, window.renderDoll(rid, build(ch), v || undefined));
    return cache.get(key);
  }
  // Uploaded avatar always wins over the generated doll (records are read-only here).
  function avatarFor(ch) {
    const a = ch && (ch.avatar || ch.avatarUrl || ch.portrait);
    return typeof a === 'string' && a.trim() ? a : null;
  }
  window.PlushDoll = { dollFor, raceId, build, classId, variantId };
  window.PlushUI = {
    avatarFor,
    install(app) {
      app.component('plush-doll', {
        props: { char: Object, race: String, cls: String, sub: String },
        computed: {
          svg() {
            if (this.char) return dollFor(this.char);
            const v = this.sub ? variantId(this.race || 'human', this.sub) : '';
            return window.renderDoll(this.race || 'human', this.cls || 'adventurer', v ? v.split(':')[1] : undefined);
          }
        },
        template: '<span class="plush-doll" v-html="svg"></span>'
      });
      app.component('plush-icon', {
        props: { name: String },
        computed: { svg() { return (window.PlushIcons || {}).svg(this.name); } },
        template: '<span class="plush-icon" aria-hidden="true" v-html="svg"></span>'
      });
    }
  };
})();
