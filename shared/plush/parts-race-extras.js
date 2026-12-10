// Race part library: composable felt pieces (ears, horns, tails, wings, muzzles, scales, fins,
// lower bodies, halos, element hair, gears, stitches ...). Data-driven; races in parts-race*.js
// compose these instead of redrawing the whole doll.
// Style: Japanese Q-version plush — bun head, 3px outlines, dashed stitching, same layer order.
(function () {
  const SW = 'stroke-width="3" stroke-linejoin="round"';
  const F = (c) => `fill="${c.fabric}" stroke="${c.shade}" ${SW}`;
  const SC = (c) => `stroke="${c.shade}"`;
  // Shorthand: felt patch with optional inner stitch
  const patch = (c, d, extra) => `<path d="${d}" ${F(c)} ${extra || ''}/>`;
  const stitch = (d, color, w) => `<path d="${d}" fill="none" stroke="${color || '#f4ead8'}" stroke-width="${w || 1.5}" stroke-dasharray="3 3"/>`;
  const P = {};

  /* ---------- Ears ---------- */
  P.roundEars = (c) => `<ellipse cx="42" cy="98" rx="10" ry="13" ${F(c)}/>
    <ellipse cx="158" cy="98" rx="10" ry="13" ${F(c)}/>`;
  P.pointEars = (len) => (c) => {
    const L = len || 42;
    return `<path d="M48 90 L${48 - L} ${90 - L * 0.7} L44 116 Z" ${F(c)}/>
    <path d="M152 90 L${152 + L} ${90 - L * 0.7} L156 116 Z" ${F(c)}/>
    ${stitch(`M42 100 L${50 - L * 0.6} ${96 - L * 0.5} M158 100 L${150 + L * 0.6} ${96 - L * 0.5}`, c.shade, 2)}`;
  };
  P.longEars = (c) => `<g transform="rotate(-8 46 92)"><ellipse cx="40" cy="60" rx="11" ry="34" ${F(c)}/>
    <ellipse cx="40" cy="62" rx="5" ry="22" fill="${c.earInner || '#d9a0a0'}" stroke="${c.shade}" stroke-width="1.5"/></g>
    <g transform="rotate(8 154 92)"><ellipse cx="160" cy="60" rx="11" ry="34" ${F(c)}/>
    <ellipse cx="160" cy="62" rx="5" ry="22" fill="${c.earInner || '#d9a0a0'}" stroke="${c.shade}" stroke-width="1.5"/></g>`;
  P.catEars = (c) => `<path d="M52 76 L58 34 L86 62 Z" ${F(c)}/><path d="M148 76 L142 34 L114 62 Z" ${F(c)}/>
    <path d="M62 68 L64 46 L78 60 Z" fill="${c.earInner || '#e5b8b8'}"/>
    <path d="M138 68 L136 46 L122 60 Z" fill="${c.earInner || '#e5b8b8'}"/>`;
  P.finEars = (c) => `<path d="M46 84 Q26 70 22 96 Q34 92 46 100 Z" ${F(c)}/>
    <path d="M154 84 Q174 70 178 96 Q166 92 154 100 Z" ${F(c)}/>
    <path d="M40 88 L30 90 M36 94 L26 98 M160 88 L170 90 M164 94 L174 98" ${SC(c)} stroke-width="1.5"/>`;
  P.shortPrickEars = (c) => `<path d="M48 82 L34 62 L52 72 Z" ${F(c)}/><path d="M152 82 L166 62 L148 72 Z" ${F(c)}/>`;
  P.batEars = (c) => `<path d="M52 78 Q44 40 74 54 Q70 66 66 80 Z" ${F(c)}/>
    <path d="M148 78 Q156 40 126 54 Q130 66 134 80 Z" ${F(c)}/>
    <path d="M58 64 L64 74 M142 64 L136 74" ${SC(c)} stroke-width="1.5"/>`;
  P.featherTufts = (c) => `<g fill="${c.fabric}" stroke="${c.shade}" ${SW}>
    <path d="M56 76 Q30 60 26 40 Q48 50 62 66 Z"/><path d="M144 76 Q170 60 174 40 Q152 50 138 66 Z"/></g>
    <path d="M40 62 L56 68 M160 62 L144 68" ${SC(c)} stroke-width="1.5"/>`;
  P.bearEars = (c) => `<circle cx="40" cy="78" r="15" ${F(c)}/><circle cx="160" cy="78" r="15" ${F(c)}/>
    <circle cx="40" cy="78" r="7" fill="${c.earInner || '#c9a0a0'}"/><circle cx="160" cy="78" r="7" fill="${c.earInner || '#c9a0a0'}"/>`;

  /* ---------- Horns (drawn after hat; hatOpen puts felt grommets) ---------- */
  const grommets = (xs, ry) => `<g fill="#3f2b36" stroke="#b08d57" stroke-width="3">${xs.map((x) => `<ellipse cx="${x}" cy="49" rx="13" ry="${ry || 5}"/>`).join('')}</g>`;
  P.hornsTiefling = (c, hat, o) => {
    const top = (o && o.tint) || '#6b4a5a', edge = (o && o.edge) || '#3f2b36';
    return `${hat ? grommets([80, 120]) : ''}
      <g fill="${top}" stroke="${edge}" ${SW}>
      <path d="M72 50 Q50 22 70 6 Q66 30 88 48 Z"/><path d="M128 50 Q150 22 130 6 Q134 30 112 48 Z"/></g>
      <path d="M66 36 l8 -4 M62 26 l8 -2 M134 36 l-8 -4 M138 26 l-8 -2" stroke="${o && o.ring || '#b08d57'}" stroke-width="2"/>`;
  };
  P.hornsRam = (c, hat) => `${hat ? `<g fill="none" stroke="#b08d57" stroke-width="4"><circle cx="62" cy="70" r="13"/><circle cx="138" cy="70" r="13"/></g>` : ''}
    <g fill="none" stroke="#c9b79a" stroke-width="10" stroke-linecap="round">
    <path d="M66 66 C34 58 30 92 54 98"/><path d="M134 66 C166 58 170 92 146 98"/></g>
    <g fill="none" stroke="#8f7a5e" stroke-width="2" stroke-dasharray="4 4">
    <path d="M66 66 C34 58 30 92 54 98"/><path d="M134 66 C166 58 170 92 146 98"/></g>`;
  P.hornsBull = (c, hat) => `${hat ? `<g fill="#3f2b36" stroke="#b08d57" stroke-width="3"><ellipse cx="68" cy="60" rx="12" ry="5"/><ellipse cx="132" cy="60" rx="12" ry="5"/></g>` : ''}
    <path d="M60 66 Q26 54 40 30 Q44 52 70 58 Z" fill="#efe2c8" stroke="#8f7a5e" ${SW}/>
    <path d="M140 66 Q174 54 160 30 Q156 52 130 58 Z" fill="#efe2c8" stroke="#8f7a5e" ${SW}/>`;
  P.hornsDragon = (c, hat) => `${hat ? `<g fill="#3f2b36" stroke="#b08d57" stroke-width="3"><ellipse cx="72" cy="56" rx="10" ry="4"/><ellipse cx="128" cy="56" rx="10" ry="4"/></g>` : ''}
    <path d="M74 56 Q60 28 78 12 Q76 34 90 52 Z" fill="${c.shade}" stroke="#3f6660" ${SW}/>
    <path d="M126 56 Q140 28 122 12 Q124 34 110 52 Z" fill="${c.shade}" stroke="#3f6660" ${SW}/>`;

  /* ---------- Tails (back layer; drawn behind body) ---------- */
  P.tailTiefling = (c) => `<path d="M126 208 Q198 222 192 166" fill="none" stroke="${c.shade}" stroke-width="12" stroke-linecap="round"/>
    <path d="M126 208 Q198 222 192 166" fill="none" stroke="${c.fabric}" stroke-width="7" stroke-linecap="round"/>
    <path d="M192 142 L205 166 L192 174 L179 166 Z" fill="${c.tailTip || '#6b4a5a'}" stroke="${c.tailEdge || '#3f2b36'}" ${SW}/>`;
  P.tailThin = (c) => `<path d="M126 210 Q196 226 200 176" fill="none" stroke="${c.shade}" stroke-width="9" stroke-linecap="round"/>
    <path d="M126 210 Q196 226 200 176" fill="none" stroke="${c.fabric}" stroke-width="4.5" stroke-linecap="round"/>`;
  P.tailBushy = (c) => `<path d="M128 204 Q192 214 186 150 Q180 120 160 128 Q176 150 168 186 Q150 210 128 210 Z" fill="${c.fabric}" stroke="${c.shade}" ${SW}/>
    ${stitch('M150 196 Q168 178 162 148', c.shade, 2)}`;
  P.tailCat = (c) => `<path d="M128 210 Q190 218 196 166 Q198 148 186 150" fill="none" stroke="${c.shade}" stroke-width="13" stroke-linecap="round"/>
    <path d="M128 210 Q190 218 196 166 Q198 148 186 150" fill="none" stroke="${c.fabric}" stroke-width="8" stroke-linecap="round"/>`;
  P.tailLizard = (c) => `<path d="M128 212 Q206 234 216 190 Q222 168 206 172" fill="none" stroke="${c.shade}" stroke-width="15" stroke-linecap="round"/>
    <path d="M128 212 Q206 234 216 190 Q222 168 206 172" fill="none" stroke="${c.fabric}" stroke-width="9" stroke-linecap="round"/>
    <path d="M150 210 l10 -4 M172 214 l10 -4 M192 210 l8 -6" ${SC(c)} stroke-width="2"/>`;

  /* ---------- Wings (back layer) ---------- */
  P.wingsFeather = (c) => `<g fill="${c.fabric}" stroke="${c.shade}" ${SW}>
    <path d="M66 150 Q18 128 12 88 Q30 108 44 112 Q34 92 46 70 Q54 100 70 140 Z"/>
    <path d="M134 150 Q182 128 188 88 Q170 108 156 112 Q166 92 154 70 Q146 100 130 140 Z"/></g>
    ${stitch('M40 130 Q30 108 34 96 M160 130 Q170 108 166 96', c.shade, 2)}`;
  P.wingsBat = (c) => `<g fill="${c.fabric}" stroke="${c.shade}" ${SW}>
    <path d="M68 146 Q18 154 10 118 Q2 96 22 96 Q16 116 34 120 Q30 100 48 102 Q44 120 66 140 Z"/>
    <path d="M132 146 Q182 154 190 118 Q198 96 178 96 Q184 116 166 120 Q170 100 152 102 Q156 120 134 140 Z"/></g>`;
  P.wingsInsect = (c) => `<g fill="${c.fabric}" stroke="${c.shade}" stroke-width="2.5" opacity=".85">
    <ellipse cx="34" cy="118" rx="30" ry="16" transform="rotate(-30 34 118)"/>
    <ellipse cx="22" cy="158" rx="24" ry="12" transform="rotate(-10 22 158)"/>
    <ellipse cx="166" cy="118" rx="30" ry="16" transform="rotate(30 166 118)"/>
    <ellipse cx="178" cy="158" rx="24" ry="12" transform="rotate(10 178 158)"/></g>
    ${stitch('M10 112 Q26 106 44 118 M190 112 Q174 106 156 118', c.shade, 1.5)}`;

  /* ---------- Muzzle / snout / tusks (after face, before beard) ---------- */
  P.snout = (c) => `<ellipse cx="100" cy="134" rx="20" ry="13" fill="${c.snout || c.fabric}" stroke="${c.shade}" ${SW}/>
    <ellipse cx="94" cy="132" rx="4" ry="3" fill="${c.shade}"/><ellipse cx="106" cy="132" rx="4" ry="3" fill="${c.shade}"/>
    <path d="M100 136 v5 q-6 4 -10 0 M100 141 q6 4 10 0" fill="none" stroke="${c.shade}" stroke-width="2"/>`;
  P.tusks = (c) => `<g fill="#f7f2e6" stroke="${c.shade}" stroke-width="2">
    <path d="M84 136 q-3 -6 2 -12 q5 6 2 12 Z"/><path d="M116 136 q-3 -6 2 -12 q5 6 2 12 Z"/></g>`;
  P.beak = (c) => `<path d="M100 118 Q84 126 88 140 Q100 152 112 140 Q116 126 100 118 Z" fill="${c.beak || '#e8b45e'}" stroke="${c.shade}" ${SW}/>
    ${stitch('M100 122 V142', c.shade, 1.5)}`;
  P.snakeTongue = (c) => `<path d="M98 126 q4 8 0 10 M102 126 q-4 8 0 10" fill="none" stroke="#c96565" stroke-width="2.5" stroke-linecap="round"/>`;

  /* ---------- Scales / markings / fur (paint over body and head edges) ---------- */
  P.scalePatch = (c, o) => {
    const y = (o && o.y) || 164, rows = (o && o.rows) || 3;
    let out = '';
    for (let r = 0; r < rows; r++) for (let k = 0; k < 6; k++) {
      const x = 72 + k * 11 + (r % 2 ? 5.5 : 0);
      out += `<path d="M${x} ${y + r * 9} q5 -6 10 0" fill="none" stroke="${c.mark || c.shade}" stroke-width="1.5" opacity=".7"/>`;
    }
    return out;
  };
  P.spots = (c, o) => {
    const col = (o && o.color) || c.mark || c.shade;
    return `<g fill="${col}" opacity=".55"><circle cx="72" cy="150" r="4"/><circle cx="128" cy="156" r="3"/>
      <circle cx="86" cy="172" r="3.5"/><circle cx="118" cy="176" r="3"/><circle cx="64" cy="70" r="3.5"/><circle cx="136" cy="66" r="3"/></g>`;
  };
  P.stripes = (c, o) => `<g fill="none" stroke="${(o && o.color) || c.mark || c.shade}" stroke-width="4" stroke-linecap="round" opacity=".55">
    <path d="M74 56 q10 8 6 16 M126 56 q-10 8 -6 16 M66 160 q8 10 4 20 M134 160 q-8 10 -4 20"/></g>`;
  P.furRuff = (c) => `<path d="M64 138 q6 12 -2 16 q10 2 14 -4 q4 8 12 6 q6 8 14 0 q8 4 14 -4 q10 2 12 -6 q-8 -6 -4 -18 Z"
    fill="${c.fabric}" stroke="${c.shade}" ${SW} opacity=".9"/>`;
  // Stone / hard-plate speckles (goliath, construct accents)
  P.stoneSpots = (c) => `<g fill="${c.mark || '#8a8178'}" opacity=".6">
    <path d="M64 64 l8 -6 l6 6 Z"/><path d="M126 58 l9 4 l-6 7 Z"/>
    <path d="M74 160 l9 -5 l5 8 Z"/><path d="M124 170 l8 4 l-6 7 Z"/></g>`;
  // Leather straps / belts across the chest (martial felt look)
  P.straps = (c) => `<path d="M70 150 L130 206" fill="none" stroke="#6b4a3a" stroke-width="7" stroke-linecap="round"/>
    <path d="M70 150 L130 206" fill="none" stroke="#a07a5f" stroke-width="1.5" stroke-dasharray="4 4"/>
    <rect x="92" y="170" width="16" height="11" rx="3" fill="#b08d57" stroke="#6b4a3a" stroke-width="2"/>`;
  // Wrapped cloth strips (blindfold-adjacent bandage look)
  P.strips = (c) => `<g fill="none" stroke="${c.strip || '#e6dcc8'}" stroke-width="5" stroke-linecap="round" opacity=".9">
    <path d="M58 130 Q80 124 100 130"/><path d="M100 130 Q124 136 142 128"/><path d="M60 144 Q84 138 100 144"/></g>`;
  P.scar = (c) => `<path d="M126 88 l14 20 M137 86 l-8 6 M132 101 l-8 6" stroke="${c.scar || '#b06a6a'}" stroke-width="2.5" stroke-linecap="round"/>`;

  /* ---------- Gills / fins (aquatic) ---------- */
  P.gills = (c) => `<g fill="none" stroke="${c.gill || '#9ec9c4'}" stroke-width="3" stroke-linecap="round">
    <path d="M64 112 q-8 8 0 16 M58 118 q-6 6 0 12 M136 112 q8 8 0 16 M142 118 q6 6 0 12"/></g>`;
  P.lateralFin2 = (c) => `<path d="M148 174 Q182 168 180 190 Q164 188 150 194 Z" fill="${c.fabric}" stroke="${c.shade}" ${SW} opacity=".85"/>`;
  P.lateralFin = (c) => `<path d="M148 174 Q182 168 180 190 Q164 188 150 194 Z" fill="${c.fabric}" stroke="${c.shade}" ${SW}
    opacity=".85"/><path d="M156 178 L176 176 M154 188 L174 188" ${SC(c)} stroke-width="1.5"/>`;

  /* ---------- Lower body: mermaid tail / horse body (replace hip ellipse shadow) ---------- */
  // Lower-body silhouettes live in parts-race-forms.js; alias (defined after this file loads) keeps old refs.
  P.mermaidTailLegacy = (c) => `<path d="M64 200 Q58 236 84 250 Q100 258 116 250 Q142 236 136 200 Q100 196 64 200 Z"
      fill="${c.fabric}" stroke="${c.shade}" ${SW}/>
    <path d="M100 254 Q84 262 66 250 Q84 274 100 276 Q116 274 134 250 Q116 262 100 254 Z"
      fill="${c.fin || '#9ec9c4'}" stroke="${c.shade}" ${SW}/>`;
  P.horseBodyLegacy = (c) => `<path d="M34 224 Q34 210 56 210 H144 Q166 210 166 224 Q166 238 144 238 H56 Q34 238 34 224 Z"
      fill="${c.fabric}" stroke="${c.shade}" ${SW}/>`;
  P.horseBody = (c) => (P.__horseBodyNew ? P.__horseBodyNew(c) : P.horseBodyLegacy(c));
  /* ---------- Halos / auras (back layer) ---------- */
  P.halo = (c) => `<ellipse cx="100" cy="22" rx="46" ry="11" fill="none" stroke="${(c && c.halo) || '#e3c27a'}" stroke-width="7" opacity=".85"/>
    <ellipse cx="100" cy="22" rx="46" ry="11" fill="none" stroke="#fffaf1" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  P.haloRing = (c) => `<path d="M100 4 L108 22 L100 40 L92 22 Z" fill="none" stroke="${(c && c.halo) || '#e3c27a'}" stroke-width="4"/>`;

  /* ---------- Element hair (after head, before/after hat: drawn as felt locks) ---------- */
  P.hairFlame = (c) => `<g fill="${c.hair || '#e08a5a'}" stroke="${c.shade || '#a8565a'}" ${SW}>
    <path d="M60 62 Q58 30 78 30 Q72 46 84 54 Q78 34 96 26 Q96 48 108 56 Q104 36 122 32 Q118 52 132 60 Q140 48 142 62 Q120 52 100 54 Q80 52 60 62 Z"/></g>`;
  P.hairWater = (c) => `<g fill="none" stroke="${c.hair || '#9ec9c4'}" stroke-width="6" stroke-linecap="round" opacity=".9">
    <path d="M56 60 Q46 30 62 26 M80 40 Q74 20 90 16 M144 60 Q154 30 138 26 M120 40 Q126 20 110 16"/></g>`;
  P.hairCrystal = (c) => `<g fill="${c.hair || '#c9d8e0'}" stroke="${c.shade}" stroke-width="2">
    <path d="M62 46 L70 20 L80 44 Z"/><path d="M120 44 L130 18 L138 46 Z"/><path d="M94 40 L100 14 L108 40 Z"/></g>`;
  P.hairLeaf = (c) => `<g fill="${c.hair || '#8fbf6a'}" stroke="${c.shade}" stroke-width="2">
    <path d="M64 48 Q56 26 74 22 Q78 40 74 52 Z"/><path d="M136 48 Q144 26 126 22 Q122 40 126 52 Z"/></g>`;
  P.hairDark = (c) => `<path d="M54 66 Q56 24 100 24 Q144 24 146 66 Q136 44 100 44 Q64 44 54 66 Z" fill="${c.hair || '#5b436f'}" stroke="${c.shade}" ${SW}/>`;
  // Light wispy fringe: hairline sits at y<=84 so brows/eyes stay clear (法達拉爾).
  P.hairWisp = (c) => `<path d="M56 84 Q60 46 100 44 Q140 46 144 84 Q134 62 100 60 Q66 62 56 84 Z" fill="${c.hair || '#5b436f'}" stroke="${c.shade}" stroke-width="2.2"/>
    ${stitch('M70 76 Q74 60 88 54 M130 76 Q126 60 112 54', '#8f7fa8', 1.4)}`;
  P.hairGrass = (c) => `<g fill="none" stroke="${c.hair || '#8fbf6a'}" stroke-width="4" stroke-linecap="round">
    <path d="M64 44 l-6 -18 M76 38 l-2 -20 M126 38 l2 -20 M136 44 l6 -18"/></g>`;

  /* ---------- Gear / construct / undead details ---------- */
  P.gearPlate = (c) => `<g fill="none" stroke="#7e878f" stroke-width="2.5">
    <path d="M58 96 q42 -10 84 0"/><path d="M72 140 q28 8 56 0"/></g>
    <g fill="#b9c0c6" stroke="#7e878f" stroke-width="2"><circle cx="60" cy="110" r="4"/><circle cx="140" cy="110" r="4"/></g>`;
  P.gearCog = (c) => {
    let t = '';
    for (let i = 0; i < 8; i++) t += `<rect x="-2" y="-17" width="4" height="5" transform="rotate(${i * 45})"/>`;
    return `<g transform="translate(138 44)" fill="#b08d57" stroke="#7a5f36" stroke-width="1.5">${t}<circle r="11"/></g>`;
  };
  P.constructSeams = (c) => `<g fill="none" stroke="${c.shade}" stroke-width="2" stroke-dasharray="2 3" opacity=".8">
    <path d="M70 160 V200 M130 160 V200 M74 180 H126"/></g>
    <circle cx="100" cy="180" r="4" fill="#b08d57" stroke="${c.shade}" stroke-width="1.5"/>`;
  P.boneFace = (c) => `<path d="M78 112 q16 10 20 26 q2 12 -4 12 q-6 2 -8 -6" fill="none" stroke="${c.shade}" stroke-width="2.5"/>
    <path d="M122 112 q-8 6 -8 16 q0 12 8 10" fill="none" stroke="${c.shade}" stroke-width="2.5"/>
    <path d="M84 130 h32 v14 q-16 8 -32 0 Z" fill="${c.shade}" opacity=".25"/>`;
  P.necroStitches = (c) => `<g fill="none" stroke="${c.stitch || '#cf8a8a'}" stroke-width="2">
    <path d="M68 80 l18 6 M70 86 l14 6 M132 80 l-18 6 M130 86 l-14 6"/></g>`;
  P.ghostFade = (c) => `<path d="M70 210 Q76 226 66 230 Q78 236 86 232 Q94 240 100 234 Q106 240 114 232 Q122 236 134 230 Q124 226 130 210 Z"
    fill="${c.fabric}" stroke="${c.shade}" ${SW} opacity=".55"/>`;

  if (!window.PlushParts) window.PlushParts = P; else Object.assign(window.PlushParts, P);
  window.PlushPartsUtil = { patch, stitch, F, SC, SW };
})();
