// App adapter: character record -> plush doll SVG; Vue components
(function () {
  const CLASS_ALIAS = {
    '野蠻人': 'barbarian', '吟遊詩人': 'bard', '牧師': 'cleric', '德魯伊': 'druid', '戰士': 'fighter',
    '武僧': 'monk', '聖武士': 'paladin', '遊俠': 'ranger', '盜賊': 'rogue', '術士': 'sorcerer',
    '邪術師': 'warlock', '契術師': 'warlock', '法師': 'wizard', '奇械師': 'artificer'
  };
  const SUB_ALIAS = { 'arcane trickster': 'arcane-trickster', '詭術師': 'arcane-trickster' };
  const low = (v) => String(v || '').trim().toLowerCase();
  function classId(c) {
    const en = low(c && c.name_en), zh = String((c && c.name) || '').trim();
    if (window.CLASSES[en]) return en;
    if (CLASS_ALIAS[zh]) return CLASS_ALIAS[zh];
    return window.CLASSES[low(zh)] ? low(zh) : null;
  }
  function raceId(ch) {
    const alias = window.RACE_ALIAS || {};
    for (const v of [ch && ch.race_en, ch && ch.race]) {
      const k = alias[String(v || '').trim()] || alias[low(v)];
      if (k) return k;
    }
    return 'human';
  }
  function build(ch) {
    const list = ((ch && ch.classes) || []).map((c) => ({
      id: classId(c), level: Number(c && c.level) || 1,
      sub: SUB_ALIAS[low(c && (c.subclass_en || c.subclass))] || null
    })).filter((c) => c.id);
    return list.length ? list : [{ id: 'adventurer' }];
  }
  const cache = new Map();
  function dollFor(ch) {
    const key = raceId(ch) + '|' + JSON.stringify(build(ch));
    if (!cache.has(key)) cache.set(key, window.renderDoll(raceId(ch), build(ch)));
    return cache.get(key);
  }
  window.PlushDoll = { dollFor, raceId, build, classId };
  window.PlushUI = {
    install(app) {
      app.component('plush-doll', {
        props: { char: Object, race: String, cls: String },
        computed: {
          svg() {
            if (this.char) return dollFor(this.char);
            return window.renderDoll(this.race || 'human', this.cls || 'adventurer');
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
