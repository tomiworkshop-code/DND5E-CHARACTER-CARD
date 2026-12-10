// Race part library C10: half-elf, dwarf, halfling, gnome, human/Keldon, genasi and marks.
// Loads after -9 and before class-*.js. Ends the subrace chain.
(function () {
  const S = window.PLUSH_SUBS || {};
  const R = window.RACES || {};
  const P = window.PlushParts || {};
  const ORN = S.orn, HR = S.hair, MK = S.mark, EL = S.elem, TI = S.tieHair, FC = S.flameCrown;
  const V = (race, id) => (R[race] && R[race].variants && R[race].variants[id]) || null;
  const set = (race, id, o) => {
    if (!R[race]) return;
    R[race].variants = R[race].variants || {};
    R[race].variants[id] = Object.assign({}, R[race].variants[id] || {}, o);
  };

  /* ---- Half-elf: the elven parent's hems, 62% scale, on the half-elf's short ears ---- */
  const fine = (d) => `<g transform="translate(100 128) scale(.62) translate(-100 -128)">${d}</g>`;
  const half = { wood: ORN.leafCrown, high: ORN.band, drow: ORN.whiteHair, aquatic: ORN.shell };
  for (const id of Object.keys(half)) {
    set('half-elf', id, { orn: (c) => fine(half[id](c)) });
  }
  set('half-elf', 'drow', { hair: null });
  set('half-elf', 'aquatic', { ears: P.finEars, hair: HR.bob });

  /* ---- Dwarves: short braid, long double braid, long grey beard (bald crown) ---- */
  set('dwarf', 'hill', { beard: S.beard.braid });
  set('dwarf', 'mountain', { beard: S.beard.long, orn: (c) => `<path d="M62 60 Q100 40 138 60" fill="none" stroke="#a8906a" stroke-width="3"/>
    <circle cx="100" cy="44" r="5" fill="#b08d57" stroke="#7a5f36" stroke-width="1.6"/>` });
  set('dwarf', 'duergar', { beard: S.beard.grey, orn: S.bald });

  /* ---- Halflings: hair / cap / feather, plus bare or hairy feet ---- */
  set('halfling', 'lightfoot', { hair: HR.bob, feet: S.foot.bare });
  set('halfling', 'stout', { hair: HR.cap, feet: S.foot.hairy });
  set('halfling', 'ghostwise', { hair: HR.quill, feet: S.foot.bare });

  /* ---- Gnomes: mushroom, goggles, bald head ---- */
  set('gnome', 'forest', { orn: S.gnome.mushroom, hair: null });
  set('gnome', 'rock', { orn: S.gnome.goggles, hair: null });
  set('gnome', 'deep', { orn: S.bald, hair: null, eye: '#c9c0e0' });

  /* ---- Dragonmarks: a felt badge on the outer cheek, one shape per mark ---- */
  const M = [[  'dwarf', 'mark-warding', 'warding'], ['halfling', 'mark-healing', 'healing'],
    ['halfling', 'mark-hospitality', 'hospitality'], ['gnome', 'mark-scribing', 'scribing'],
    ['half-elf', 'mark-detection', 'detection'], ['half-elf', 'mark-storm', 'storm'],
    ['half-orc', 'mark-finding', 'finding'],
    ['human', 'mark-finding', 'finding'], ['human', 'mark-handling', 'handling'],
    ['human', 'mark-making', 'making'], ['human', 'mark-passage', 'passage'], ['human', 'mark-sentinel', 'sentinel']];
  // `mark` replaces the dataset's tiny arm-line detail (small thumbnail) with the big chest patch.
  for (const [race, id, k] of M) set(race, id, { detail: undefined, mark: MK[k] });
  // 影龍紋: the old cheek badge was a 17x25 thumbnail; use the big chest patch instead.
  set('elf', 'mark-shadow', { mark: MK.shadow });
  // Cap-aware tiefling hair/headdresses (applied late so the earlier ordering cannot win):
  //  - Glasya's tall sawtooth points are hair, not horns: hidden under a helmet.
  //  - Mephistopheles wears a solid felt flame crown (replaces the floating dashed halo).
  set('tiefling', 'glasya', { orn: (c) => TI.saw(c) });
  set('tiefling', 'mephistopheles', { orn: (c) => FC(c) });

  /* ---- Humans: side-locks, Keldon horned war band, Innistrad province bands ---- */
  set('human', 'variant', { orn: S.tribal.sideLocks });
  set('human', 'keldon', { orn: S.tribal.warBand });
  const inn = { gavony: '#8a7a6a', kessig: '#6f5f4a', nephalia: '#7f8a8c', stensia: '#5f4a4a' };
  for (const id of Object.keys(inn)) set('human-innistrad', id, { orn: (c) => S.tribal.band(Object.assign({}, c, { band: inn[id] })) });
  set('human-innistrad', 'kessig', { detail: S.tribal.mantle });

  /* ---- Genasi: four different element hair shapes ---- */
  set('genasi', 'air', { hair: EL.gust });
  set('genasi', 'earth', { hair: EL.chunk });
  set('genasi', 'fire', { hair: EL.blaze });
  set('genasi', 'water', { hair: EL.flow });

  /* ---- Half-orc mark: tusks plus the finding badge ---- */
  set('half-orc', 'mark-finding', { detail: P.tusks, mark: MK.finding });
})(window.PlushParts || (window.PlushParts = {}));
