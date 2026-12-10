// Race part library C: subrace identity PARTS (horns, crests, hems, beards, marks, feet, tails).
// Shape-first: every named subrace gets at least one silhouette change that reads at 104x124.
// Loaded after parts-race-dataset.js and before class-*.js. parts-race-subs-2.js applies these
// parts to RACES; the library is published on window.PLUSH_SUBS (and P.S) for call-time lookup.
// Style: Japanese Q-version plush — flat felt patches, dashed stitching, 3px outlines, no glyphs.
(function () {
  const SW = 'stroke-width="3" stroke-linejoin="round"';
  const F = (c) => `fill="${c.fabric}" stroke="${c.shade}" ${SW}`;
  const stitch = (d, color, w) => `<path d="${d}" fill="none" stroke="${color || '#f4ead8'}" stroke-width="${w || 1.5}" stroke-dasharray="3 3"/>`;
  // P.S is this library's public handle; later files read it at call time, never at load time.
  const S = window.PLUSH_SUBS = window.PLUSH_SUBS || {};
  const P = window.PlushParts || (window.PlushParts = {});
  P.S = S;

  // Pearl beads along a felt rim: [x,y] list -> small circles
  S.beads = (pts, col) => `<g fill="${col || '#f4ead8'}" stroke="#a89a7a" stroke-width="1.2">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4"/>`).join('')}</g>`;

  /* ================= Horns: one shape family per heritage ================= */
  // Two-tone felt fill so the silhouette survives colour stripping; stroke ties to the race.
  // `hat` adds felt-lined holes (grommets) so horns stay visible under a warrior helmet.
  const horn = (o) => (c, hat) => `${hat ? P.grommets(o.xs, o.ry) : ''}
    <path d="${o.d}" fill="${o.fill || '#efe2c8'}" stroke="${o.edge || c.shade}" ${SW}/>
    <path d="${o.ink}" fill="none" stroke="${o.line || '#e3c27a'}" stroke-width="1.6" opacity=".75"/>`;
  S.horns = {
    // Dragonborn: straight horns (up)
    dStraight: horn({ xs: [70, 130], ry: 4, fill: '#efe2c8',
      d: 'M70 56 Q62 28 76 8 Q72 32 82 54 Z M130 56 Q138 28 124 8 Q128 32 118 54 Z',
      ink: 'M68 40 L76 30 M132 40 L124 30' }),
    // Dragonborn: curled ram horns (blue)
    dCurl: horn({ xs: [64, 136], ry: 4, fill: '#e3d6b4',
      d: 'M64 62 C26 56 18 94 48 100 C40 88 42 74 60 70 Z M136 62 C174 56 182 94 152 100 C160 88 158 74 140 70 Z',
      ink: 'M44 92 C40 82 46 72 60 70 M156 92 C160 82 154 72 140 70' }),
    // Dragonborn: forked horns (green)
    dFork: horn({ xs: [72, 128], ry: 4, fill: '#e9d2a0',
      d: 'M74 56 L68 20 Q64 12 54 10 Q64 16 66 22 L72 20 Q76 10 86 6 Q78 18 78 24 L84 54 Z M126 56 L132 20 Q136 12 146 10 Q136 16 134 22 L128 20 Q124 10 114 6 Q122 18 122 24 L116 54 Z',
      ink: 'M70 34 L66 20 M130 34 L134 20' }),
    // Dragonborn: swept back horns (black)
    dSweep: horn({ xs: [70, 130], ry: 4, fill: '#d8d8d8', edge: '#9a9a9a',
      d: 'M78 54 Q66 22 58 10 Q78 20 90 50 Z M122 54 Q134 22 142 10 Q122 20 110 50 Z',
      ink: 'M72 40 Q66 26 60 16 M128 40 Q134 26 140 16' }),
    // Dragonborn: short stubs (white)
    dStub: horn({ xs: [74, 126], ry: 3, fill: '#efe2c8',
      d: 'M76 54 Q68 38 78 30 Q82 40 84 52 Z M124 54 Q132 38 122 30 Q118 40 116 52 Z',
      ink: 'M78 46 L80 36 M122 46 L120 36' }),
    // Dragonborn: upward-swept lyre horns (brass)
    dLyre: horn({ xs: [66, 134], ry: 4, fill: '#f2dca8',
      d: 'M66 60 C34 62 24 34 48 24 C34 42 44 58 66 54 Z M134 60 C166 62 176 34 152 24 C166 42 156 58 134 54 Z',
      ink: 'M44 46 C44 36 52 30 60 32 M156 46 C156 36 148 30 140 32' }),
    // Dragonborn: hooked horns (bronze)
    dHook: horn({ xs: [70, 130], ry: 4, fill: '#e3d2a4', edge: '#b08d6a',
      d: 'M72 56 Q58 36 76 24 Q66 40 84 50 Z M128 56 Q142 36 124 24 Q134 40 116 50 Z',
      ink: 'M68 44 Q66 34 74 30 M132 44 Q134 34 126 30' }),
    // Dragonborn: long forward antler-curve (copper)
    dAntler: horn({ xs: [70, 130], ry: 4, fill: '#f0d8b0',
      d: 'M72 56 C42 44 46 18 74 16 Q50 30 78 46 Z M128 56 C158 44 154 18 126 16 Q150 30 122 46 Z',
      ink: 'M62 34 Q58 24 66 22 M138 34 Q142 24 134 22' }),
    // Dragonborn: branching antler (gold)
    dBranch: horn({ xs: [68, 132], ry: 4, fill: '#f4e2a8',
      d: 'M72 56 L66 16 Q60 6 50 4 Q62 10 62 16 L72 18 Q74 4 86 0 Q78 14 78 20 L82 54 Z M128 56 L134 16 Q140 6 150 4 Q138 10 138 16 L128 18 Q126 4 114 0 Q122 14 122 20 L118 54 Z',
      ink: 'M70 34 L68 18 M130 34 L132 18' }),
    // Dragonborn: crescent horns, inward curved (silver)
    dCrescent: horn({ xs: [70, 130], ry: 4, fill: '#eef0f2', edge: '#b8c4cc',
      d: 'M78 54 C70 30 84 14 104 12 C88 22 84 36 88 54 Z M122 54 C130 30 116 14 96 12 C112 22 116 36 112 54 Z',
      ink: 'M82 40 C80 26 90 16 98 15 M118 40 C120 26 110 16 102 15' }),
    // Tiefling: small horns (Dispater)
    tSmall: horn({ xs: [80, 120], ry: 5, fill: '#5a4a5f', edge: '#332a37', line: '#9fb39a',
      d: 'M78 52 Q68 38 78 26 Q84 38 86 50 Z M122 52 Q132 38 122 26 Q116 38 114 50 Z',
      ink: 'M78 44 L80 32 M122 44 L120 32' }),
    // Tiefling: short crown of small felt spikes (Glasya); the tall sawtooth hair is an `orn`.
    tCrown: horn({ xs: [80, 100, 120], ry: 4, fill: '#6a4a6a', edge: '#3a2a3a', line: '#d9a25a',
      d: 'M76 56 L72 36 L84 46 L88 34 L96 46 L100 32 L106 46 L114 36 L118 48 L128 36 L124 56 Z',
      ink: 'M68 46 L66 38 M100 30 V22 M132 46 L134 38' }),
    // Tiefling: ice crystals (Levistus)
    tIce: horn({ xs: [70, 130], ry: 4, fill: '#cfe0e6', edge: '#7d919d', line: '#5a6a7a',
      d: 'M70 54 L64 34 L74 40 L72 22 L80 40 L88 34 L84 54 Z M130 54 L136 34 L126 40 L128 22 L120 40 L112 34 L116 54 Z',
      ink: 'M72 44 L70 34 M128 44 L130 34' }),
    // Tiefling: flame horns (Zariel): two-tone flame tips over a felt base
    tFlame: horn({ xs: [72, 128], ry: 4, fill: '#7a4030', edge: '#4a2418', line: '#e3c27a',
      d: 'M72 54 Q58 34 70 18 Q64 4 82 0 Q74 14 84 20 Q78 36 90 52 Z M128 54 Q142 34 130 18 Q136 4 118 0 Q126 14 116 20 Q122 36 110 52 Z',
      ink: 'M74 40 Q70 24 78 14 M126 40 Q130 24 122 14' }),
    // Tiefling: crystal shard horns (Baalzebul)
    tShard: horn({ xs: [70, 130], ry: 4, fill: '#c9a86a', edge: '#826f5a', line: '#4f3a28',
      d: 'M74 54 L58 16 L78 30 L82 8 L88 30 L96 22 L88 54 Z M126 54 L142 16 L122 30 L118 8 L112 30 L104 22 L112 54 Z',
      ink: 'M76 44 L70 26 M124 44 L130 26' }),
    // Tiefling: banded twin horns (Mephistopheles); the felt flame crown is an `orn` (cap-aware).
    tHalo: horn({ xs: [70, 130], ry: 4, fill: '#6b4438', edge: '#33221e', line: '#d9a25a',
      d: 'M74 56 Q62 36 72 14 Q68 34 84 50 Z M126 56 Q138 36 128 14 Q132 34 116 50 Z',
      ink: 'M70 40 H80 M68 30 H78 M130 40 H120 M132 30 H122' }),
    // Tiefling: ringed horns (Mammon): straight felt horns threaded with gold bands
    tRing: horn({ xs: [70, 130], ry: 4, fill: '#8a6a3a', edge: '#4f3a20', line: '#e3c27a',
      d: 'M72 54 Q66 30 74 10 Q72 32 82 52 Z M128 54 Q134 30 126 10 Q128 32 118 52 Z',
      ink: 'M68 38 H78 M68 24 H76 M132 38 H122 M132 24 H124' }),
    // Tiefling: bat-ear fins + felt studs (Fierna)
    tFin: (c, hat) => `${hat ? P.grommets([84, 116], 4) : ''}
      <path d="M80 56 Q58 40 56 18 Q72 30 84 34 Q90 44 90 54 Z" fill="#7a4a62" stroke="#4a2a3a" ${SW}/>
      <path d="M120 56 Q142 40 144 18 Q128 30 116 34 Q110 44 110 54 Z" fill="#7a4a62" stroke="#4a2a3a" ${SW}/>
      <path d="M64 34 L78 40 M136 34 L122 40" stroke="#e3c27a" stroke-width="1.6"/>
      <g fill="#f4ead8" stroke="#4a2a3a" stroke-width="1"><circle cx="66" cy="48" r="2.4"/><circle cx="74" cy="52" r="2.4"/><circle cx="134" cy="48" r="2.4"/><circle cx="126" cy="52" r="2.4"/></g>`
  };
  // Dragonborn silhouettes used by subs-2 (dragon heritage), beside the shared tiefling set.
  S.dragonHorns = {
    // Brass: one wide fan crown (a single sheet, rib-stitched, flat top edge).
    dFanCrown: horn({ xs: [64, 136], ry: 4, fill: '#f2dca8',
      d: 'M58 54 Q58 30 74 12 Q100 4 126 12 Q142 30 142 54 Q100 46 58 54 Z',
      ink: 'M76 22 L70 50 M92 10 L90 50 M108 10 L110 50 M124 22 L130 50' }),
    // Bronze: two horns swept BACK behind the head (wider than they are tall).
    dBackHorn: horn({ xs: [70, 130], ry: 4, fill: '#e3d2a4', edge: '#8a7a4a',
      d: 'M74 52 Q44 46 32 22 Q50 34 66 36 Q58 42 78 48 Z M126 52 Q156 46 168 22 Q150 34 134 36 Q142 42 122 48 Z',
      ink: 'M60 40 Q50 34 44 28 M140 40 Q150 34 156 28' })
  };
})();
