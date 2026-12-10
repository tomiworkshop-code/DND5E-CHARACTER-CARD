// Race part library C9: applies elf / half-elf headdresses (hems, crowns, hair, fin ears).
// Loads after -8 and before class-*.js. Fine details: half-elves use the same hems scaled to 62%.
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

  /* ---- Elves: headdress / hair / crown per subrace ---- */
  const elf = {
    high: ORN.band, wood: ORN.leafCrown, drow: ORN.whiteHair, sea: (c) => ORN.shell(c) + ORN.shellBand(c), eladrin: ORN.flowers,
    'shadar-kai': ORN.net, aereni: ORN.pins, valenar: ORN.sash, joraga: ORN.joragaBand,
    muldaya: ORN.woodRing, tajuru: ORN.wrap, bishtahar: ORN.plume, vadahar: ORN.studs, avariel: ORN.wingTuft
  };
  for (const id of Object.keys(elf)) {
    const v = V('elf', id) || {};
    set('elf', id, Object.assign({}, v, { name: v.name || id, orn: elf[id] }));
  }
  // Sea elf: fin ears + short wet bob; drow/wood drop the short hair (the crown replaces it).
  set('elf', 'sea', { ears: P.finEars, hair: HR.bob });
  set('elf', 'drow', { hair: null });
  set('elf', 'wood', { hair: null });
  // Wild (grugach) elf: leaf crown above the long point ears.
  set('elf', 'grugach', { orn: (c) => `<g fill="#8fbf6a" stroke="#5f8a4a" stroke-width="2">
    <path d="M62 60 Q48 40 52 22 Q66 36 72 54 Z"/><path d="M138 60 Q152 40 148 22 Q134 36 128 54 Z"/></g>
    <path d="M76 46 Q100 38 124 46" fill="none" stroke="#6f8569" stroke-width="2.2"/>` });
  // Shadow-mark elf: a beaded hair net reads together with the cheek badge.
  set('elf', 'mark-shadow', { orn: ORN.net });
})(window.PlushParts || (window.PlushParts = {}));
