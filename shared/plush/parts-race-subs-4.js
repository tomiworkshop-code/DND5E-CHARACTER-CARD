// Race part library C4: elven hems/crowns, dwarven beards, halfling hair and feet, gnome hats,
// shifter beast parts. Parts only — parts-race-subs-2.js applies them.
(function () {
  const SW = 'stroke-width="3" stroke-linejoin="round"';
  const F = (c) => `fill="${c.fabric}" stroke="${c.shade}" ${SW}`;
  const stitch = (d, color, w) => `<path d="${d}" fill="none" stroke="${color || '#f4ead8'}" stroke-width="${w || 1.5}" stroke-dasharray="3 3"/>`;
  const P = window.PlushParts || (window.PlushParts = {});
  const S = window.PLUSH_SUBS = window.PLUSH_SUBS || {};
  P.S = S;

  /* ================= Head ornaments: hems, beads, flowers, crowns ================= */
  const stem = '#6f8569';
  // Season flowers on the felt headband (eladrin); drawn as petals + centre, never a glyph.
  const flower = (x, y, col) => `<g fill="${col}" stroke="#a89a7a" stroke-width="1.1">
    <circle cx="${x - 3}" cy="${y}" r="3"/><circle cx="${x + 3}" cy="${y}" r="3"/>
    <circle cx="${x}" cy="${y - 3}" r="3"/><circle cx="${x}" cy="${y + 3}" r="3"/></g>
    <circle cx="${x}" cy="${y}" r="2" fill="#f4ead8" stroke="#a89a7a" stroke-width="1"/>`;
  // A head band needs a filled (signed) area: decorators dangle from the upper arc alone, so each
  // hem is drawn as a closed felt ring 3-8px tall, then stitched.
  S.orn = {
    // High elf: crescent-moon forehead band
    band: (c) => `<path d="M50 72 Q70 60 100 60 Q130 60 150 72 L149 80 Q130 68 100 68 Q70 68 51 80 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="2.2"/>
      ${stitch('M58 72 Q72 63 100 63 Q128 63 142 72', '#fff4d0', 1.4)}
      <path d="M100 50 C114 50 124 60 124 72 C118 64 108 60 100 60 C92 60 82 64 76 72 C76 60 86 50 100 50 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="2"/>`,
    // Wood elf: leaf crown ringing the crown
    leafCrown: (c) => `<g fill="#8fbf6a" stroke="#5f8a4a" stroke-width="2">
      <path d="M58 70 Q64 48 82 44 Q74 58 72 70 Z M70 58 Q80 44 96 42 Q86 52 84 60 Z"/><path d="M142 70 Q136 48 118 44 Q126 58 128 70 Z M130 58 Q120 44 104 42 Q114 52 116 60 Z"/></g>
      <path d="M76 54 Q90 46 100 46 Q110 46 124 54" fill="none" stroke="${stem}" stroke-width="2"/>`,
    // Drow: long white hair falling past the shoulders
    whiteHair: (c) => `<path d="M52 66 Q50 30 100 28 Q150 30 148 66 L150 132 Q142 120 138 100 Q140 76 100 70 Q60 76 62 100 Q58 120 50 132 Z"
      fill="#eef0f2" stroke="#b8bcc4" stroke-width="2.4"/>
      <path d="M58 64 Q100 42 142 64 L141 72 Q100 50 59 72 Z" fill="#d8dce4" stroke="#9aa0aa" stroke-width="1.8"/>${stitch('M66 84 Q66 110 60 124 M134 84 Q134 110 140 124', '#b8c4cc', 1.6)}`,
    // Sea elf: shell ornament at the temple
    shell: (c) => `<g transform="translate(136 82)"><path d="M0 0 Q14 -10 18 4 Q10 6 0 0 Z" fill="#f0d8c0" stroke="#a88a70" stroke-width="2"/>
      <path d="M3 1 L12 4 M6 -2 L14 3 M9 -5 L15 1" stroke="#a88a70" stroke-width="1.2"/></g>`,
    // Eladrin: season flower crown on a green felt band
    flowers: (c) => `<path d="M56 70 Q100 52 144 70 L144 76 Q100 58 56 76 Z" fill="${stem}" stroke="#4f6649" stroke-width="2"/>
      ${flower(66, 68, '#e8a0b0')}${flower(84, 60, '#e3c27a')}${flower(116, 60, '#a8c8e8')}${flower(134, 68, '#c8a8e0')}`,
    // Shadar-kai: beaded hair net draped over the crown
    net: (c) => `<path d="M56 70 Q100 40 144 70 Q120 56 100 54 Q80 56 56 70 Z" fill="none" stroke="#6a6279" stroke-width="2"/>
      ${stitch('M70 62 L74 76 M86 54 L88 70 M100 50 V68 M114 54 L112 70 M130 62 L126 76', '#8a8299', 1.3)}
      <g fill="#b8a8c8" stroke="#6a6279" stroke-width="1"><circle cx="74" cy="76" r="2"/><circle cx="88" cy="70" r="2"/><circle cx="100" cy="68" r="2"/><circle cx="112" cy="70" r="2"/><circle cx="126" cy="76" r="2"/></g>`,
    // Sea elf: pearl-dotted shell headband across the crown
    shellBand: (c) => `<path d="M56 72 Q100 48 144 72 L142 82 Q100 58 58 82 Z" fill="#a8d8cc" stroke="#5f8f8a" stroke-width="2.2"/>
      <g fill="#f8fcfa" stroke="#5f8f8a" stroke-width="1.1"><circle cx="74" cy="68" r="3"/><circle cx="88" cy="62" r="3"/><circle cx="112" cy="62" r="3"/><circle cx="126" cy="68" r="3"/></g>`,
    // Aereni: bone hairpins
    pins: (c) => `<g fill="#f4ead8" stroke="#a89a7a" stroke-width="1.6">
      <path d="M62 76 L58 34 L65 72 Z"/><path d="M142 76 L146 30 L138 72 Z"/></g>
      <circle cx="58" cy="34" r="4" fill="#e3c27a" stroke="#b08d57" stroke-width="1.4"/>
      <circle cx="146" cy="30" r="4" fill="#e3c27a" stroke="#b08d57" stroke-width="1.4"/>`,
    // Valenar: warrior sash headband with a felt knot at the temple
    sash: (c) => `<path d="M50 66 Q100 48 150 66 L150 78 Q100 60 50 78 Z" fill="#b08d57" stroke="#7a5f36" stroke-width="2.4"/>
      ${stitch('M58 70 Q100 56 142 70', '#f4ead8', 1.4)}
      <path d="M146 72 Q158 80 154 94 Q150 86 146 84 Z" fill="#b08d57" stroke="#7a5f36" stroke-width="2"/>`,
    // Joraga: yellow felt head-wrap band with three tribal beads
    joragaBand: (c) => `<path d="M52 68 Q100 48 148 68 L148 80 Q100 60 52 80 Z" fill="#c9b44a" stroke="#8f7a2a" stroke-width="2.2"/>
      <g fill="#6f8569" stroke="#4f6649" stroke-width="1"><circle cx="80" cy="68" r="3.5"/><circle cx="100" cy="64" r="3.5"/><circle cx="120" cy="68" r="3.5"/></g>
      ${stitch('M58 74 Q100 56 142 74', '#f4ead8', 1.2)}`,
    // Mul Daya: wood ring circlet over an olive head-dye band
    woodRing: (c) => `<path d="M64 66 Q100 54 136 66 L134 74 Q100 62 66 74 Z" fill="#8f8a4a" stroke="#6f6a34" stroke-width="1.8"/>
      <ellipse cx="100" cy="54" rx="34" ry="8" fill="none" stroke="#a87b4a" stroke-width="5"/>
      ${stitch('M72 52 Q100 46 128 52', '#e0c09a', 1.4)}`,
    // Tajuru: leaf-vein headwrap
    wrap: (c) => `<path d="M54 74 Q78 58 100 58 Q122 58 146 74 Q124 66 100 66 Q76 66 54 74 Z" fill="#8fbf6a" stroke="#5f8a4a" stroke-width="2.2"/>
      <path d="M100 58 V44 M100 44 L92 36 M100 44 L108 36" stroke="#5f8a4a" stroke-width="1.6"/>`,
    // Bish Taha: headband with a bird plume (feather felt, no glyph)
    plume: (c) => `<path d="M58 70 Q100 56 142 70 L142 77 Q100 63 58 77 Z" fill="#b08d57" stroke="#7a5f36" stroke-width="2"/>
      <path d="M138 60 Q152 22 136 8 Q130 30 130 58 Z" fill="#e6d8c0" stroke="#a89a7a" stroke-width="2"/>
      <path d="M134 56 Q137 30 135 16" fill="none" stroke="#a89a7a" stroke-width="1.2"/>`,
    // Vadahar: felt ear studs only — the heavy purple hair is gone (hair: hairWisp sits at y<84).
    studs: (c) => `<circle cx="162" cy="98" r="3" fill="#e3c27a" stroke="#b08d57" stroke-width="1"/><circle cx="38" cy="98" r="3" fill="#e3c27a" stroke="#b08d57" stroke-width="1"/>`,
    // Avariel: two felt wing tufts on the crown
    wingTuft: (c) => `<path d="M64 62 Q48 48 46 30 Q60 40 72 54 Z M72 54 Q60 44 58 32 Q68 42 78 50 Z" fill="#f4ead8" stroke="#c2b48c" stroke-width="2"/>
      <path d="M136 62 Q152 48 154 30 Q140 40 128 54 Z M128 54 Q140 44 142 32 Q132 42 122 50 Z" fill="#f4ead8" stroke="#c2b48c" stroke-width="2"/>`
  };
})();
