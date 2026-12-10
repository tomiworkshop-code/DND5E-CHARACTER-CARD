// Race part library C8: applies shifter, elf, half-elf, dwarf, halfling, gnome, dragonmark,
// human/genasi/custom arms. Loads after -2 (which does dragonborn + tiefling) and before class-*.
(function () {
  const S = window.PLUSH_SUBS || {};
  const R = window.RACES || {};
  const P = window.PlushParts || {};
  const ORN = S.orn, HR = S.hair;
  const V = (race, id) => (R[race] && R[race].variants && R[race].variants[id]) || null;
  const set = (race, id, o) => {
    if (!R[race]) return;
    R[race].variants = R[race].variants || {};
    R[race].variants[id] = Object.assign({}, R[race].variants[id] || {}, o);
  };
  const nameOf = (race, id, fallback) => (V(race, id) || {}).name || fallback;

  /* ---- Shifter: talon, tusks, plates, goat horns, strong legs, tufted ears, spots ---- */
  const sh = {
    razorclaw: ['鋸爪', { detail: S.beast.claw }],
    longtooth: ['長牙', { detail: S.beast.longTusk }],
    beasthide: ['獸皮', { detail: S.beast.plates }],
    cliffwalk: ['崖行', { horns: S.beast.goatHorns }],
    longstride: ['遠行', { own: S.beast.legs }],
    wildhunt: ['野獵', { detail: S.beast.tuftEars }],
    swiftstride: ['疾行', { ears: S.beast.swiftEars, orn: S.beast.swiftHair }]
  };
  for (const id of Object.keys(sh)) {
    const v = V('shifter', id) || {};
    set('shifter', id, Object.assign({ name: nameOf('shifter', id, sh[id][0]), fabric: v.fabric || '#cbbd9e', shade: v.shade || '#8f7f60' }, sh[id][1]));
  }
  // Base shifter: a hooked tail so the seven subraces never share one bare silhouette.
  if (R.shifter) R.shifter.tail = (c) => S.tail2.hook(c);
})(window.PlushParts || (window.PlushParts = {}));
