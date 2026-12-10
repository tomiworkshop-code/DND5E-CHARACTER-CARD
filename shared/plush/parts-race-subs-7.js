// Race part library C7: element hair (four shapes), humanoid hair/tribal parts, tiefling tail ends.
// Parts only — parts-race-subs-2.js applies them.
(function () {
  const SW = 'stroke-width="3" stroke-linejoin="round"';
  const stitch = (d, color, w) => `<path d="${d}" fill="none" stroke="${color || '#f4ead8'}" stroke-width="${w || 1.5}" stroke-dasharray="3 3"/>`;
  const S = window.PLUSH_SUBS = window.PLUSH_SUBS || {};
  const P = window.PlushParts || (window.PlushParts = {});
  P.S = S;

  /* ================= Element hair: four different shapes ================= */
  // All four are felt CROWNS (not thin strands) that sit on the skull; thick enough to read at 104x124.
  S.elem = {
    // Air: three felt puff-cloud tufts on the crown
    gust: (c) => `<g fill="#e6eef0" stroke="${c.shade}" stroke-width="3.4" stroke-linejoin="round">
      <circle cx="70" cy="40" r="13"/><circle cx="100" cy="30" r="16"/><circle cx="130" cy="40" r="13"/></g>
      <g fill="none" stroke="#7fa4a8" stroke-width="2.2"><path d="M62 36 Q70 30 78 36 M90 24 Q100 18 110 24 M122 36 Q130 30 138 36"/></g>`,
    // Earth: blocky crystal shards with facets
    chunk: (c) => `<g fill="#b08d6a" stroke="${c.shade || '#6f5a3a'}" stroke-width="3.4" stroke-linejoin="round">
      <path d="M58 54 L62 20 L78 30 L74 56 Z"/><path d="M122 56 L128 24 L144 32 L142 54 Z"/><path d="M86 44 L98 10 L112 44 Z"/></g>
      <g fill="none" stroke="#5f4a2a" stroke-width="2"><path d="M64 44 L74 30 M130 46 L138 32 M96 38 L100 18"/></g>`,
    // Water: two-tone wave crest (a felt wave, not strands)
    flow: (c) => `<path d="M50 58 Q54 30 76 26 Q74 40 86 44 Q88 22 108 18 Q126 20 128 42 Q138 32 150 36 Q148 54 150 58 Q126 46 100 48 Q72 46 50 58 Z"
      fill="${c.hair || '#9ec9c4'}" stroke="${c.shade}" ${SW}/>
      <path d="M60 50 Q70 36 80 40 M92 34 Q100 26 112 28 M134 44 Q140 38 146 44" fill="none" stroke="#f0faf8" stroke-width="2.4"/>`,
    // Fire: tall jagged felt flame
    blaze: (c) => `<path d="M60 60 Q56 34 74 32 Q70 20 84 12 Q84 28 94 32 Q94 12 108 4 Q108 26 118 30 Q124 18 134 22 Q130 38 140 60 Q120 48 100 50 Q80 48 60 60 Z"
      fill="#e08a5a" stroke="#a8563a" ${SW}/>
      <path d="M84 44 Q88 34 92 38 M108 40 Q112 26 116 34" fill="none" stroke="#f4d08a" stroke-width="2"/>`
  };

  /* ================= Humanoid variants and Keldon tribal ================= */
  S.tribal = {
    // Human variant: pair of felt side-locks
    sideLocks: (c) => `<path d="M54 66 Q54 40 100 38 Q146 40 146 66 Q136 50 100 48 Q64 50 54 66 Z" fill="#3f3428" stroke="#221c14" stroke-width="2.4"/>
      <path d="M56 66 Q48 92 54 110 Q60 92 64 70 Z M144 66 Q152 92 146 110 Q140 92 136 70 Z" fill="#3f3428" stroke="#221c14" stroke-width="2.2"/>`,
    // Keldon: horned war band with two felt horns
    warBand: (c) => `<path d="M56 68 Q100 46 144 68 L144 78 Q100 58 56 78 Z" fill="#6b4a3a" stroke="#3f2a20" stroke-width="2.4"/>
      ${stitch('M64 72 Q100 54 136 72', '#d8c8a8', 1.4)}
      <path d="M64 52 C46 48 44 24 62 16 C54 30 58 44 70 46 Z M136 52 C154 48 156 24 138 16 C146 30 142 44 130 46 Z" fill="#e0d2b0" stroke="#6b4a3a" stroke-width="2.4"/>`,
    // Innistrad cloth band (colour per province); Kessig additionally gets a fur mantle.
    band: (c) => `<path d="M56 66 Q100 46 144 66 L144 82 Q100 62 56 82 Z" fill="${c.band || '#8a7a6a'}" stroke="${c.shade}" stroke-width="2.2"/>
      ${stitch('M62 70 Q100 52 138 70', '#f4ead8', 1.3)}`,
    mantle: (c) => `<path d="M58 146 Q100 132 142 146 Q138 160 128 156 Q100 148 72 156 Q62 160 58 146 Z" fill="#8a7a6a" stroke="#5f5244" stroke-width="2.2"/>
      <g fill="none" stroke="#c4b8a4" stroke-width="1.4"><path d="M70 148 l4 -8 M84 146 l3 -8 M100 144 v-8 M116 146 l-3 -8 M130 148 l-4 -8"/></g>`
  };

  /* ================= Tiefling tails: same base curve, a different end-piece ========= */
  const tailBase = (c) => `<path d="M126 208 Q198 222 192 166" fill="none" stroke="${c.shade}" stroke-width="12" stroke-linecap="round"/>
    <path d="M126 208 Q198 222 192 166" fill="none" stroke="${c.fabric}" stroke-width="7" stroke-linecap="round"/>`;
  const tip = (c) => `fill="${c.tailTip || '#6b4a5a'}" stroke="${c.tailEdge || '#3f2b36'}"`;
  const T = S.tail2 = {};
  T.spade = (c) => tailBase(c) + `<path d="M192 142 L206 166 L192 176 L178 166 Z" ${tip(c)} ${SW}/>`;
  T.hook = (c) => tailBase(c) + `<path d="M192 166 Q206 150 198 136 Q190 128 184 138 Q194 142 192 156 Z" ${tip(c)} ${SW}/>`;
  T.arrow = (c) => tailBase(c) + `<path d="M180 150 L206 166 L180 182 L188 166 Z" ${tip(c)} ${SW}/>`;
  T.tuft = (c) => tailBase(c) + `<path d="M184 168 Q196 146 188 132 Q196 150 204 152 Q196 164 192 174 Z" ${tip(c)} ${SW}/>`;
  T.ring = (c) => tailBase(c) + `<circle cx="194" cy="164" r="9" fill="none" stroke="${c.tailTip || '#e3c27a'}" stroke-width="4"/>
    <circle cx="194" cy="164" r="4" fill="${c.tailEdge || '#3f2b36'}"/>`;
  T.shard = (c) => tailBase(c) + `<path d="M182 154 L192 138 L206 158 L192 180 Z" ${tip(c)} ${SW}/>
    <path d="M192 146 V172" stroke="#f4ead8" stroke-width="1.2" opacity=".7"/>`;
  T.coin = (c) => tailBase(c) + `<circle cx="194" cy="162" r="11" ${tip(c)} ${SW}/>
    <circle cx="194" cy="162" r="5" fill="none" stroke="${c.tailTip || '#e3c27a'}" stroke-width="1.8"/>`;
})();
