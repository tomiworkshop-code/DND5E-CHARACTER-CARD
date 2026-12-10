// Race part library C3: head ornaments (dragonborn crests + cheek fins), metallic sheen,
// elven/dwarven headwear, halfling hair and feet, gnome hats, shifter beast parts.
// Parts only — parts-race-subs-2.js applies them. Read via window.PLUSH_SUBS at call time.
(function () {
  const SW = 'stroke-width="3" stroke-linejoin="round"';
  const F = (c) => `fill="${c.fabric}" stroke="${c.shade}" ${SW}`;
  const stitch = (d, color, w) => `<path d="${d}" fill="none" stroke="${color || '#f4ead8'}" stroke-width="${w || 1.5}" stroke-dasharray="3 3"/>`;
  const P = window.PlushParts || (window.PlushParts = {});
  const S = window.PLUSH_SUBS = window.PLUSH_SUBS || {};
  P.S = S;

  /* ================= Dragonborn: crests, cheek fins, nose horn, metallic sheen ========= */
  // Head crest / frill drawn after the head (crown and jaw). subs-10 applies every crest as `orn`
  // (after the head, hidden under a hat): crests never poke through a helmet, only horns do.
  S.crest = {
    fin: (c) => `<path d="M84 38 L100 12 L116 38 Z" fill="#7f8a7a" stroke="${c.shade}" ${SW}/>
      <path d="M84 38 L100 12 L116 38 Z" fill="none" stroke="#3f4a3f" stroke-width="1.4" stroke-dasharray="4 3"/>`,
    spiny: (c) => `<g fill="#5f8a6a" stroke="${c.shade}" stroke-width="2">${[0, 1, 2, 3, 4].map((i) => `<path d="M${78 + i * 11} 42 L${80 + i * 11} ${26 - (i === 2 ? 4 : 0)} L${84 + i * 11} 42 Z"/>`).join('')}</g>`,
    sail: (c) => `<path d="M56 52 C58 26 76 14 100 14 C124 14 142 26 144 52 Z" fill="#d8c0b0" stroke="${c.shade}" ${SW}/>
      <path d="M60 48 Q100 34 140 48 M64 38 Q100 24 136 38" fill="none" stroke="#a8907a" stroke-width="1.4" stroke-dasharray="4 3"/>`,
    spade: (c) => `<g fill="#c8a0a0" stroke="${c.shade}" stroke-width="2.4"><path d="M86 42 L66 38 L74 30 Z"/><path d="M94 40 L88 18 L102 26 Z"/><path d="M106 40 L112 18 L126 30 Z"/><path d="M114 42 L134 38 L126 30 Z"/></g>`,
    ridged: (c) => `<path d="M80 40 Q100 20 120 40 L112 34 Q100 26 88 34 Z" fill="#6f6a62" stroke="${c.shade}" stroke-width="2.4"/>
      <path d="M86 34 L90 26 M94 30 L98 20 M104 30 L102 20 M112 34 L110 26" stroke="#4f4a42" stroke-width="1.6"/>`,
    back: (c) => `<path d="M78 44 Q76 22 100 18 Q124 22 122 44 Z" fill="#e0ccb8" stroke="${c.shade}" ${SW}/>`,
    ridge: (c) => `<path d="M84 40 Q100 18 116 40 Q100 32 84 40 Z" fill="#c9c0b0" stroke="${c.shade}" stroke-width="2.2"/>
      <path d="M92 32 L96 24 M108 32 L104 24" stroke="#8f8678" stroke-width="1.6"/>`,
    short: (c) => `<path d="M88 40 L100 26 L112 40 Z" fill="#8fa8c9" stroke="${c.shade}" stroke-width="2.2"/>
      <path d="M88 40 L100 26 L112 40 Z" fill="none" stroke="#e6e8ea" stroke-width="1.3" stroke-dasharray="3 3"/>`,
    twin: (c) => `<g fill="#c98a7a" stroke="${c.shade}" stroke-width="2.4"><path d="M88 40 Q78 24 92 14 Q94 28 96 40 Z"/><path d="M112 40 Q122 24 108 14 Q106 28 104 40 Z"/></g>`,
    goldfan: (c) => `<path d="M74 44 Q84 12 100 6 Q116 12 126 44 Q100 34 74 44 Z" fill="#e3c27a" stroke="${c.shade}" ${SW}/>
      <path d="M84 40 L86 20 M100 40 V12 M116 40 L114 20" stroke="#b08d57" stroke-width="1.6"/>
      <circle cx="100" cy="28" r="4" fill="#f4ead8" stroke="#b08d57" stroke-width="1.4"/>`,
    sunFan: (c) => `<path d="M64 46 Q68 26 82 18 Q92 12 100 10 Q108 12 118 18 Q132 26 136 46 Q118 36 100 36 Q82 36 64 46 Z" fill="#f6e6ac" stroke="${c.shade}" ${SW}/>
      <path d="M72 42 L76 28 M86 38 L88 20 M100 38 V14 M114 38 L112 20 M128 42 L124 28" stroke="#c9a86a" stroke-width="1.5"/>`,
    curl: (c) => `<path d="M80 42 Q100 6 120 42 Q116 24 100 16 Q84 24 80 42 Z" fill="#d0d8de" stroke="${c.shade}" ${SW}/>
      <path d="M90 34 Q96 18 108 20" fill="none" stroke="#8f9aa2" stroke-width="1.6" stroke-dasharray="3 3"/>`
  };
  // Cheek fins / whiskers at the jaw corner (outside the eye band); felt nose horn over the snout.
  S.cheek = {
    fins: (c) => `<g fill="${c.fabric}" stroke="${c.shade}" stroke-width="2.2"><path d="M54 116 Q38 110 34 128 Q46 122 56 124 Z"/><path d="M146 116 Q162 110 166 128 Q154 122 144 124 Z"/></g>`,
    whiskers: (c) => `<path d="M60 124 Q42 120 34 130 M60 128 Q44 130 38 140 M140 124 Q158 120 166 130 M140 128 Q156 130 162 140" fill="none" stroke="${c.shade}" stroke-width="2" stroke-linecap="round"/>`
  };
  S.noseHorn = (c) => `<path d="M96 126 L100 114 L104 126 Z" fill="#efe2c8" stroke="${c.shade}" stroke-width="2"/>`;
  // Metal sheen (metal dragonfolk only): a second lighter ellipse UNDER the body layer, so it
  // shows as a crescent on each flank; the head is painted over it, so only flanks change.
  const sheen = (fill) => `<ellipse cx="100" cy="180" rx="30" ry="40" fill="${fill}" class="metal"/>`;
  S.sheenFill = { brass: '#f4e6bc', bronze: '#d6e0cc', copper: '#f6d8c4', gold: '#fbeeb6', silver: '#f6fafc' };
  S.metalUnder = (key) => (c) => (S.sheenFill[key] ? sheen(S.sheenFill[key]) : '');
  // Dragon-only horn silhouettes (applied to the heritage in subs-2.js).
  S.dragonHorns = {
    // Brass: one wide fan crown (single sheet, rib-stitched, flat top edge).
    dFanCrown: (c) => `<path d="M58 54 Q58 30 74 12 Q100 4 126 12 Q142 30 142 54 Q100 46 58 54 Z" fill="#f2dca8" stroke="${c.shade}" ${SW}/>
      <path d="M76 22 L70 50 M92 10 L90 50 M108 10 L110 50 M124 22 L130 50" fill="none" stroke="#e3c27a" stroke-width="1.6" opacity=".8"/>`,
    // Bronze: two horns swept BACK behind the head (wider than tall), no crest fan.
    dBackHorn: (c) => `<path d="M74 52 Q44 46 32 22 Q50 34 66 36 Q58 42 78 48 Z M126 52 Q156 46 168 22 Q150 34 134 36 Q142 42 122 48 Z"
        fill="#e3d2a4" stroke="#8a7a4a" ${SW}/>
      <path d="M60 40 Q50 34 44 28 M140 40 Q150 34 156 28" fill="none" stroke="#c9a86a" stroke-width="1.6" opacity=".8"/>`
  };
  // Fish-fin plates under the jaw (bronze dragonborn): felt spines, clear of the mouth.
  S.jawFin = (c) => `<g fill="#d8c08a" stroke="${c.shade}" stroke-width="2"><path d="M74 128 Q60 132 58 146 Q70 140 78 134 Z"/>
    <path d="M126 128 Q140 132 142 146 Q130 140 122 134 Z"/></g>
    <path d="M70 132 L64 141 M130 132 L136 141" stroke="#8a6a3a" stroke-width="1.2"/>`;
  // Sawtooth hair horns (Glasya): sharp felt spikes hanging round the head sides (cap-aware orn).
  S.tieHair = { saw: (c) => `<g fill="${c.shade}" stroke="#2a1a2a" stroke-width="2">
    <path d="M60 60 L52 92 L66 70 Z M66 68 L62 104 L76 76 Z M134 60 L142 92 L128 70 Z M140 68 L144 104 L130 76 Z"/></g>` };
  // Felt flame crown (Mephistopheles): solid little flames stitched onto the skull (no floaty halo).
  S.flameCrown = (c) => `<g fill="#b08d57" stroke="#5f4038" stroke-width="2">
    <path d="M86 46 Q84 28 96 20 Q94 36 100 40 Q102 24 112 18 Q110 38 118 46 Z"/>
    <path d="M74 48 Q74 38 82 34 Q80 46 84 48 Z M126 48 Q126 38 118 34 Q120 46 116 48 Z"/></g>
    <path d="M92 42 Q94 32 98 28 M108 42 Q106 32 102 26" fill="none" stroke="#f4e2b8" stroke-width="1.2"/>`;
})();
