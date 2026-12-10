// Race part library A: body silhouettes (legs / paws / fish tail / horse body / serpent), scale
// textures and hat "grommets" for horns that must pierce a helmet. Data-driven, same felt style.
(function () {
  const SW = 'stroke-width="3" stroke-linejoin="round"';
  const F = (c) => `fill="${c.fabric}" stroke="${c.shade}" ${SW}`;
  const stitch = (d, color, w) => `<path d="${d}" fill="none" stroke="${color || '#f4ead8'}" stroke-width="${w || 1.5}" stroke-dasharray="3 3"/>`;
  const P = window.PlushParts || (window.PlushParts = {});
  // Alias bookkeeping BELOW, after every new part is declared (function declarations are hoisted,
  // but these are const assignments — exporting before them would capture `undefined`).
  P.legs = {};
  /* ---------- Default felt legs (two felt shoes + hip shadow) ---------- */
  P.defaultLegs = (c) => `<ellipse cx="100" cy="244" rx="64" ry="8" fill="rgba(74,59,53,.15)"/>
    <ellipse cx="82" cy="224" rx="17" ry="14" ${F(c)}/><ellipse cx="118" cy="224" rx="17" ry="14" ${F(c)}/>
    ${stitch('M72 226 q10 6 20 0 M108 226 q10 6 20 0', c.shade, 1.5)}`;

  /* ---------- Webbed feet (triton): felt legs + fan-shaped webbed foot, side fin at the calf ---------- */
  P.webbedFeet = (c) => {
    const fin = c.fin || '#9ec9c4';
    const foot = (x) => `<path d="M${x - 7} 234 Q${x - 15} 246 ${x - 13} 252 Q${x - 5} 249 ${x - 1} 252 Q${x + 3} 249 ${x + 7} 252 Q${x + 13} 249 ${x + 13} 252 Q${x + 9} 244 ${x + 7} 234 Z" ${F(c)}/>
      <path d="M${x - 6} 248 l2 -4 M${x} 250 v-5 M${x + 6} 248 l-2 -4" stroke="${c.shade}" stroke-width="1.4" stroke-linecap="round"/>`;
    return `<ellipse cx="100" cy="245" rx="62" ry="7" fill="rgba(74,59,53,.13)"/>
      <path d="M56 202 Q44 224 54 237 M144 202 Q156 224 146 237" fill="none" stroke="${fin}" stroke-width="5" stroke-linecap="round" opacity=".85"/>
      <path d="M74 214 V236 M126 214 V236" stroke="${c.shade}" stroke-width="20" stroke-linecap="round"/>
      <path d="M74 214 V236 M126 214 V236" stroke="${c.fabric}" stroke-width="15" stroke-linecap="round"/>
      ${foot(74)}${foot(126)}`;
  };

  /* ---------- Fish tail (merfolk / siren): replaces legs + shoes ---------- */
  // One continuous felt tail: narrows below the hips (y200 -> ~y224) and fans into a single
  // forked fluke that closes at y252, all inside the doll viewBox (bottom edge = y256).
  P.fishTail = (c) => {
    const fin = c.fin || '#9ec9c4', mark = c.mark || c.shade;
    return `<path d="M58 200 C58 214 70 220 86 222 C66 234 46 246 38 252 C58 247 78 250 92 252 L96 234 Q100 228 104 234 L108 252 C122 250 142 247 162 252 C154 246 134 234 114 222 C130 220 142 214 142 200 Q100 194 58 200 Z" ${F(c)}/>
      <path d="M72 214 q28 7 56 0 M86 226 q14 5 28 0" fill="none" stroke="${mark}" stroke-width="1.5" opacity=".55"/>
      <path d="M40 250 C66 247 86 250 94 252 M160 250 C134 247 114 250 106 252 M88 190 Q100 196 112 190" fill="none" stroke="${c.shade}" stroke-width="1.6" opacity=".7"/>
      ${stitch('M100 228 V246', c.shade, 1.5)}`;
  };

  /* ---------- Horse body (centaur): barrel torso + two hind legs + tail ---------- */
  // Centaur: felt barrel merges into the human hip (chest rises to y176), four felt legs end in
  // rounded hooves at y250 (inside the viewBox), tail hangs clear of the legs at the right.
  P.horseBody = (c) => `<ellipse cx="100" cy="250" rx="74" ry="6" fill="rgba(74,59,53,.13)"/>
    <path d="M62 184 Q50 198 32 206 Q24 212 28 228 Q32 242 50 244 H150 Q168 242 172 228 Q176 212 168 206 Q150 198 138 184 Q100 176 62 184 Z" ${F(c)}/>
    <path d="M48 208 V238 M78 200 V238 M122 200 V238 M152 208 V238" stroke="${c.shade}" stroke-width="11" stroke-linecap="round"/>
    <path d="M42 238 v8 q0 5 6 5 t6 -5 v-8 Z M72 238 v8 q0 5 6 5 t6 -5 v-8 Z M116 238 v8 q0 5 6 5 t6 -5 v-8 Z M146 238 v8 q0 5 6 5 t6 -5 v-8 Z" fill="${c.hoof || '#5f4530'}" stroke="${c.shade}" stroke-width="1.5"/>
    <path d="M38 217 H162" stroke="${c.shade}" stroke-width="1.5" stroke-dasharray="4 4" opacity=".8"/>
    <path d="M166 210 Q184 196 182 220 Q184 236 168 232" fill="none" stroke="${c.shade}" stroke-width="7" stroke-linecap="round" opacity=".85"/>
    ${stitch('M62 196 Q100 206 138 196', c.shade, 1.5)}
    <path d="M52 226 q12 -8 24 0 q-12 6 -24 0 Z" fill="${c.shade}" opacity=".3"/>`;

  /* ---------- Serpent lower (naga) ---------- */
  P.serpentLower = (c) => `<path d="M66 200 Q56 238 92 246 Q132 252 124 224" fill="none" stroke="${c.shade}" stroke-width="18" stroke-linecap="round"/>
    <path d="M66 200 Q56 238 92 246 Q132 252 124 224" fill="none" stroke="${c.fabric}" stroke-width="12" stroke-linecap="round"/>
    ${stitch('M70 214 Q74 234 94 240', c.mark || c.shade, 1.5)}`;

  /* ---------- Scale rows placed on the face cheeks (kobold etc.) ---------- */
  P.faceScales = (c) => {
    let out = '';
    for (let k = 0; k < 3; k++) {
      const x = 58 + k * 9, y = 108 + k * 6;
      out += `<path d="M${x} ${y} q4.5 -5 9 0" fill="none" stroke="${c.mark || c.shade}" stroke-width="1.5" opacity=".75"/>`;
      out += `<path d="M${142 - x} ${y} q-9 -5 -4.5 0" fill="none" stroke="${c.mark || c.shade}" stroke-width="1.5" opacity=".75"/>`;
    }
    return out;
  };

  /* ---------- Grommets: felt-lined holes punched in a hard helmet for horns ---------- */
  P.grommets = (xs, ry) => `<g fill="#3f2b36" stroke="#b08d57" stroke-width="3">${xs.map((x) => `<ellipse cx="${x}" cy="49" rx="13" ry="${ry || 5}"/>`).join('')}</g>`;

  // Export the new silhouettes under private keys so later files (extras/dataset) can use them.
  // Legacy P.mermaidTail / P.horseBody names keep their historical behaviour.
  P.__fishTail = P.fishTail;
  P.__horseBodyNew = P.horseBody;
  P.__serpentLower = P.serpentLower;
  P.mermaidTail = P.fishTail;
})();
