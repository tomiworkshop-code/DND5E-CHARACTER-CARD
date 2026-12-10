// Race part library C5: beards, halfling hair and feet, gnome hats, shifter beast parts.
// Parts only — parts-race-subs-2.js applies them.
(function () {
  const SW = 'stroke-width="3" stroke-linejoin="round"';
  const F = (c) => `fill="${c.fabric}" stroke="${c.shade}" ${SW}`;
  const stitch = (d, color, w) => `<path d="${d}" fill="none" stroke="${color || '#f4ead8'}" stroke-width="${w || 1.5}" stroke-dasharray="3 3"/>`;
  const P = window.PlushParts || (window.PlushParts = {});
  const S = window.PLUSH_SUBS = window.PLUSH_SUBS || {};
  P.S = S;

  /* ================= Beards, hair per subrace ================= */
  S.beard = {
    // Hill dwarf: short braided beard with a gold bead
    braid: (c) => `<path d="M68 140 Q100 168 132 140 Q124 156 100 160 Q76 156 68 140 Z" fill="#a0603e" stroke="#6e3f28" stroke-width="2.4"/>
      <path d="M88 156 Q100 178 112 156 Q100 172 88 156 Z" fill="#a0603e" stroke="#6e3f28" stroke-width="2.2"/>
      <circle cx="100" cy="174" r="4.5" fill="#e3c27a" stroke="#b08d57" stroke-width="1.6"/>`,
    // Mountain dwarf: long double braid with gold beads
    long: (c) => `<path d="M62 138 Q100 186 138 138 Q124 160 100 164 Q76 160 62 138 Z" fill="#7a4a2e" stroke="#4f2e1a" stroke-width="2.6"/>
      <path d="M78 156 Q66 188 76 226 Q84 196 86 160 Z" fill="#7a4a2e" stroke="#4f2e1a" stroke-width="2.2"/>
      <path d="M122 156 Q134 188 124 226 Q116 196 114 160 Z" fill="#7a4a2e" stroke="#4f2e1a" stroke-width="2.2"/>
      ${stitch('M70 176 L80 190 M74 200 L82 212 M130 176 L120 190 M126 200 L118 212', '#a06a44', 1.4)}
      <circle cx="76" cy="226" r="4" fill="#e3c27a" stroke="#b08d57" stroke-width="1.4"/><circle cx="124" cy="226" r="4" fill="#e3c27a" stroke="#b08d57" stroke-width="1.4"/>`,
    // Duergar: long straight grey beard
    grey: (c) => `<path d="M66 138 Q100 176 134 138 L128 200 Q100 220 72 200 Z" fill="#9a9894" stroke="#5f5c58" stroke-width="2.4"/>
      ${stitch('M82 160 V192 M100 166 V206 M118 160 V192', '#c4c2be', 1.4)}`
  };
  S.hair = {
    // Lightfoot halfling: short bob with a small jaunty felt cap
    bob: (c) => `<path d="M52 70 Q52 32 100 30 Q148 32 148 70 Q140 50 100 48 Q60 50 52 70 Z" fill="#8a5a3a" stroke="#5f3a22" stroke-width="2.4"/>
      ${stitch('M60 64 Q66 54 74 52 M140 64 Q134 54 126 52', '#c08a5a', 1.3)}
      <path d="M82 34 Q100 18 122 30 Q100 22 82 34 Z" fill="#9fb39a" stroke="#5f8a6a" stroke-width="1.8"/>`,
    // Stout halfling: flat red cap
    cap: (c) => `<path d="M54 66 Q56 34 100 32 Q144 34 146 66 Q144 54 100 50 Q60 52 54 66 Z" fill="#a8565a" stroke="#7d3f42" stroke-width="2.4"/>
      <path d="M50 66 Q100 52 150 66" fill="none" stroke="#7d3f42" stroke-width="3"/>
      <circle cx="100" cy="36" r="4" fill="#e3c27a" stroke="#b08d57" stroke-width="1.4"/>`,
    // Ghostwise halfling: feather hair ornament
    quill: (c) => `<path d="M54 66 Q56 34 100 32 Q144 34 146 66 Q136 48 100 46 Q64 48 54 66 Z" fill="#6b5a4a" stroke="#3f3428" stroke-width="2.4"/>
      <path d="M128 44 Q144 18 132 4 Q124 22 122 42 Z" fill="#e6d8c0" stroke="#a89a7a" stroke-width="2"/>
      <path d="M128 40 Q130 22 132 10" fill="none" stroke="#a89a7a" stroke-width="1.1"/>`
  };
  // Halfling feet: bare felt with toe stitches, or hairy (stout) over the shoe.
  S.foot = {
    bare: (c) => `<ellipse cx="80" cy="228" rx="19" ry="12" ${F(c)}/><ellipse cx="120" cy="228" rx="19" ry="12" ${F(c)}/>
      ${stitch('M72 226 q8 4 16 0 M112 226 q8 4 16 0', c.shade, 1.6)}
      <g fill="${c.shade}"><circle cx="66" cy="230" r="2"/><circle cx="134" cy="230" r="2"/></g>`,
    hairy: (c) => `<g fill="${c.footHair || '#7a5a3a'}" stroke="${c.shade}" stroke-width="2">
      <path d="M64 236 Q62 210 80 208 Q92 210 96 224 Q80 220 64 236 Z"/><path d="M136 236 Q138 210 120 208 Q108 210 104 224 Q120 220 136 236 Z"/></g>
      <ellipse cx="80" cy="230" rx="16" ry="8" ${F(c)}/><ellipse cx="120" cy="230" rx="16" ry="8" ${F(c)}/>
      <g fill="none" stroke="${c.footHair || '#7a5a3a'}" stroke-width="1.6"><path d="M74 222 l-2 -6 M80 220 v-6 M86 222 l2 -6 M114 222 l-2 -6 M120 220 v-6 M126 222 l2 -6"/></g>`
  };

  /* ================= Gnome headwear + bald scalp ================= */
  S.gnome = {
    // Forest gnome: spotted mushroom cap
    mushroom: (c) => `<path d="M48 76 Q44 34 100 30 Q156 34 152 76 Q100 62 48 76 Z" fill="#c98a7a" stroke="#8f5a4a" stroke-width="2.6"/>
      <g fill="#f4ead8" stroke="#8f5a4a" stroke-width="1"><circle cx="76" cy="54" r="4"/><circle cx="104" cy="46" r="5"/><circle cx="126" cy="58" r="3.5"/><circle cx="90" cy="66" r="3"/></g>
      <path d="M48 76 Q100 64 152 76" fill="none" stroke="#8f5a4a" stroke-width="2" stroke-dasharray="4 3"/>`,
    // Rock gnome: brass goggles pushed up on the forehead
    goggles: (c) => `<path d="M52 60 Q100 40 148 60" fill="none" stroke="#6b4a3a" stroke-width="4"/>
      <g fill="#cfe0e6" stroke="#b08d57" stroke-width="3"><circle cx="78" cy="52" r="12"/><circle cx="122" cy="52" r="12"/></g>
      <g fill="none" stroke="#7e878f" stroke-width="1.4"><circle cx="78" cy="52" r="7"/><circle cx="122" cy="52" r="7"/></g>
      <rect x="88" y="47" width="24" height="6" rx="3" fill="#b08d57" stroke="#7a5f36" stroke-width="1.4"/>`
  };
  // Deep gnome: bald head with stitched scalp seams (drawn after the head).
  S.bald = (c) => `<path d="M68 62 Q80 40 100 38 Q120 40 132 62" fill="none" stroke="${c.shade}" stroke-width="1.6" stroke-dasharray="4 4"/>
    ${stitch('M100 40 V66', c.shade, 1.4)}`;
  /* ================= Shifter: distinct beast parts ================= */
  S.beast = {
    // Razorclaw: big slotted talon gauntlet on the hands + three stitched claw scars on the right cheek.
    claw: (c) => `<g fill="#6f6450" stroke="#3f3628" stroke-width="2.4">
      <path d="M42 178 Q50 168 62 172 L64 196 Q52 202 40 196 Z"/><path d="M138 172 Q150 168 158 178 L160 196 Q148 202 136 196 Z"/></g>
      <g fill="#f4ead8" stroke="#9a8a68" stroke-width="1.6"><path d="M46 202 L42 214 L52 204 Z"/><path d="M54 204 L54 216 L60 204 Z"/>
      <path d="M146 202 L150 214 L140 204 Z"/><path d="M138 204 L138 216 L132 204 Z"/></g>
      <g stroke="#b06a6a" stroke-width="2.6" stroke-linecap="round"><path d="M146 104 L152 120"/><path d="M151 102 L157 118"/><path d="M156 104 L161 118"/></g>`,
    // Longtooth: upward tusks at the lip corners (small; mouth stays visible)
    longTusk: (c) => `<g fill="#f7f2e6" stroke="#9a8a68" stroke-width="1.8"><path d="M78 132 q-4 -8 1 -14 q5 5 3 13 Z"/><path d="M122 132 q4 -8 -1 -14 q-5 5 -3 13 Z"/></g>`,
    // Beasthide: thick layered plate pauldrons + a shaggy felt fur collar across the shoulders.
    plates: (c) => `<g fill="#8a7a5a" stroke="#4f4632" stroke-width="2.2">
      <path d="M50 152 Q66 138 84 152 Q70 164 50 162 Z"/><path d="M150 152 Q134 138 116 152 Q130 164 150 162 Z"/>
      <path d="M52 166 Q70 154 88 168 Q70 178 52 176 Z"/><path d="M148 166 Q130 154 112 168 Q130 178 148 176 Z"/></g>
      <g fill="none" stroke="#d8c8a8" stroke-width="1.3"><path d="M56 156 L80 156 M120 156 L144 156 M58 170 L84 170 M116 170 L142 170"/></g>
      <path d="M64 146 Q70 136 78 142 Q84 132 92 140 Q100 130 108 140 Q116 132 122 142 Q130 136 136 146 Q120 154 100 154 Q80 154 64 146 Z"
        fill="#b8a37a" stroke="#6f6450" stroke-width="2"/>`,
    // Cliffwalk: goat horns with ridges (grommets keep them visible under a helmet)
    goatHorns: (c, hat) => `${hat ? P.grommets([74, 126], 4) : ''}
      <path d="M60 58 C30 54 26 22 52 14 C40 30 44 48 66 50 Z M140 58 C170 54 174 22 148 14 C160 30 156 48 134 50 Z"
        fill="#e0d2b0" stroke="${c.shade}" ${SW}/>
      <path d="M46 30 L54 34 M50 20 L58 26 M154 30 L146 34 M150 20 L142 26" stroke="#a8906a" stroke-width="1.6"/>`,
    // Longstride: strong striped hind legs, painted over the hips
    legs: (c) => `<path d="M68 196 q8 14 4 30 M84 198 q6 14 2 28 M132 196 q-8 14 -4 30 M116 198 q-6 14 -2 28"
      fill="none" stroke="${c.fur || '#8f7f60'}" stroke-width="6" stroke-linecap="round" opacity=".55"/>`,
    // Wildhunt: tufted ear tips
    tuftEars: (c) => `<path d="M58 34 Q52 18 60 8 Q64 22 66 30 M142 34 Q148 18 140 8 Q136 22 134 30" fill="none" stroke="${c.shade}" stroke-width="3" stroke-linecap="round"/>`,
    // Swiftstride: tall pointed ears + swept-back streamlined felt hair tufts (cap-aware `orn`).
    swiftEars: (c) => `<path d="M50 86 L34 40 L58 70 Z" ${F(c)} class="swiftEar"/><path d="M150 86 L166 40 L142 70 Z" ${F(c)} class="swiftEar"/>
      <path d="M46 74 L40 52 M154 74 L160 52" stroke="${c.shade}" stroke-width="2"/>`,
    swiftHair: (c) => `<g fill="${c.shade}" stroke="#4f4632" stroke-width="2" opacity=".95">
      <path d="M70 50 Q84 34 100 36 Q116 34 130 50 Q142 44 152 50 Q140 54 130 52 Q116 46 100 48 Q84 46 70 52 Q60 54 48 50 Q60 44 70 50 Z"/>
      <path d="M136 46 Q150 30 160 34 Q154 42 144 48 Z"/></g>`,
  };

})();
