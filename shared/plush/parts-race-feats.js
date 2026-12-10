// Race part library B: head/face features — muzzles, bull nose ring, elephant trunk, dragon snout,
// fur ears, tusks, feather texture, wings, clean skull. All felt patches, no glyphs or emoji.
(function () {
  const SW = 'stroke-width="3" stroke-linejoin="round"';
  const F = (c) => `fill="${c.fabric}" stroke="${c.shade}" ${SW}`;
  const stitch = (d, color, w) => `<path d="${d}" fill="none" stroke="${color || '#f4ead8'}" stroke-width="${w || 1.5}" stroke-dasharray="3 3"/>`;
  const P = window.PlushParts || (window.PlushParts = {});
  P.feats = {};

  /* ---------- Small bull muzzle (minotaur): felt oval low on the chin + nose ring ---------- */
  P.bullMuzzle = (c) => `<ellipse cx="100" cy="140" rx="17" ry="10" fill="${c.snout || '#e5c4a4'}" stroke="${c.shade}" stroke-width="2.5"/>
    <ellipse cx="93" cy="138" rx="3" ry="2.2" fill="${c.shade}"/><ellipse cx="107" cy="138" rx="3" ry="2.2" fill="${c.shade}"/>
    <path d="M100 142 q-5 4 -9 1 M100 142 q5 4 9 1" fill="none" stroke="${c.shade}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="100" cy="149" r="5.5" fill="none" stroke="#d8b45a" stroke-width="2.2"/>`;
  P.noseRing = (c) => `<ellipse cx="100" cy="150" rx="5.5" ry="6" fill="none" stroke="#d8b45a" stroke-width="2.4"/>`;

  /* ---------- Elephant trunk (loxodon): short curled felt tube; starts at the muzzle y125, stays
     right of the mouth so the left-side smile is always visible ---------- */
  P.trunkShort = (c) => `<path d="M114 125 Q128 136 124 152 Q121 161 130 162 Q136 161 135 152" fill="none" stroke="${c.shade}" stroke-width="13" stroke-linecap="round"/>
    <path d="M114 125 Q128 136 124 152 Q121 161 130 162 Q136 161 135 152" fill="none" stroke="${c.fabric}" stroke-width="8" stroke-linecap="round"/>
    ${stitch('M118 133 q4 10 2 17', c.shade, 1.5)}
    <ellipse cx="134" cy="156" rx="4" ry="3" fill="${c.shade}" opacity=".7"/>`;
  // Loxodon mouth: small, tucked under the trunk on the left so the trunk never covers it
  P.loxMouth = () => `<path d="M76 126 q6 5 12 0" fill="none" stroke="#4a3b35" stroke-width="2.4" stroke-linecap="round"/>`;

  /* ---------- Kobold / dragonling: small snout, teeth scallop, scale cheek, tail ---------- */
  P.dragonSnout = (c) => `<path d="M88 130 Q100 122 112 130 Q112 142 100 144 Q88 142 88 130 Z" fill="${c.snout || c.fabric}" stroke="${c.shade}" stroke-width="2.5"/>
    <ellipse cx="100" cy="129" rx="3.2" ry="2.2" fill="${c.shade}"/>
    <path d="M92 140 l3 -4 l3 4 l3 -4 l3 4" fill="none" stroke="#f4ead8" stroke-width="1.6" stroke-linejoin="round"/>`;
  P.tailKobold = (c) => `<path d="M126 212 Q188 226 196 176 Q200 156 184 160" fill="none" stroke="${c.shade}" stroke-width="11" stroke-linecap="round"/>
    <path d="M126 212 Q188 226 196 176 Q200 156 184 160" fill="none" stroke="${c.fabric}" stroke-width="6" stroke-linecap="round"/>
    <path d="M184 158 L202 152 L196 168 Z" fill="${c.fabric}" stroke="${c.shade}" stroke-width="2.5"/>`;

  /* ---------- Big furry round ears (bugbear) with tuft inner ---------- */
  P.shaggyEars = (c) => `<path d="M52 84 Q24 66 22 88 Q20 100 36 98 Q30 104 40 106 Q34 112 48 108 Z" ${F(c)}/>
    <path d="M148 84 Q176 66 178 88 Q180 100 164 98 Q170 104 160 106 Q166 112 152 108 Z" ${F(c)}/>
    <path d="M40 86 Q34 80 34 90 Q40 92 44 96" fill="${c.earInner || '#c9a0a0'}"/>
    <path d="M160 86 Q166 80 166 90 Q160 92 156 96" fill="${c.earInner || '#c9a0a0'}"/>
    ${stitch('M46 94 q-6 2 -6 6 M154 94 q6 2 6 6', c.shade, 1.5)}`;
  // Shaggy felt fringe around the jaw (bugbear), stays below the eye band
  P.shaggyJaw = (c) => `<path d="M62 128 q-6 8 2 12 q-2 8 8 8 q0 8 10 6 q2 8 10 4 q2 6 8 4" fill="none" stroke="${c.shade}" stroke-width="2" stroke-linecap="round" opacity=".8"/>
    <path d="M138 128 q6 8 -2 12 q2 8 -8 8 q0 8 -10 6 q-2 8 -10 4 q-2 6 -8 4" fill="none" stroke="${c.shade}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
  // Tusks sticking up from the lower lip
  P.tusksUp = (c) => `<g fill="#f7f2e6" stroke="${c.shade}" stroke-width="2">
    <path d="M82 134 q-2 -9 4 -14 q4 7 1 14 Z"/><path d="M118 134 q2 -9 -4 -14 q-4 7 -1 14 Z"/></g>`;

  /* ---------- Feather texture for bird folk ---------- */
  P.featherTexture = (c) => {
    let out = '';
    for (let k = 0; k < 4; k++) {
      const x = 66 + k * 7, y = 96 + k * 8;
      out += `<path d="M${x} ${y} q4 -4 8 0" fill="none" stroke="${c.mark || c.shade}" stroke-width="1.4" opacity=".7"/>`;
      out += `<path d="M${134 - k * 7} ${y} q-4 -4 -8 0" fill="none" stroke="${c.mark || c.shade}" stroke-width="1.4" opacity=".7"/>`;
    }
    return out;
  };
  // Two big felt wings behind the body; inner edges stop at x68/x132 so the shoulder seams stay
  // clean and the wings meet the body once, with no double disc at the joint.
  P.featherWings = (c, o) => {
    const f = (o && o.fabric) || c.fabric, s = (o && o.shade) || c.shade;
    return `<g fill="${f}" stroke="${s}" ${SW}>
      <path d="M68 152 Q14 122 8 76 Q28 96 42 100 Q34 78 48 58 Q58 94 74 142 Z"/>
      <path d="M132 152 Q186 122 192 76 Q172 96 158 100 Q166 78 152 58 Q142 94 126 142 Z"/></g>
      <path d="M30 120 Q20 98 24 84 M170 120 Q180 98 176 84" fill="none" stroke="${s}" stroke-width="1.6" stroke-dasharray="3 3"/>
      <path d="M16 92 Q30 90 40 98 M184 92 Q170 90 160 98" fill="none" stroke="${s}" stroke-width="1.6"/>`;
  };
  // Three felt crest feathers on the crown (aven/aarakocra/kenku) replacing the floating disc patch
  P.crownFeathers = (c) => `<g fill="${c.crest || c.patchFill || '#e8b45e'}" stroke="${c.shade}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M94 40 Q92 26 74 20 Q88 18 100 34 Z"/><path d="M100 38 Q104 20 104 12 Q112 20 106 38 Z"/>
      <path d="M106 40 Q112 26 128 22 Q118 34 112 42 Z"/></g>`;

  /* ---------- Clean skull: neat stitched sockets + zipper mouth, nothing floating ---------- */
  P.skullClean = (c) => `<path d="M78 110 q16 6 20 22 q2 10 -6 10" fill="none" stroke="${c.shade}" stroke-width="2.2" stroke-dasharray="3 3"/>
    <path d="M122 110 q-16 6 -20 22 q-2 10 6 10" fill="none" stroke="${c.shade}" stroke-width="2.2" stroke-dasharray="3 3"/>
    <path d="M88 128 h24 v8 q-12 5 -24 0 Z" fill="${c.shade}" opacity=".28"/>
    <path d="M90 130 v6 M95 130 v6 M100 130 v6 M105 130 v6 M110 130 v6" stroke="#f4ead8" stroke-width="1.4"/>`;
  P.skullMouth = () => `<path d="M88 127 h24 v6 q-12 4 -24 0 Z" fill="#9a968c" opacity=".45"/>
    <path d="M90 129 v4 M95 129 v4 M100 129 v4 M105 129 v4" stroke="#f4ead8" stroke-width="1.2"/>`;

})();
