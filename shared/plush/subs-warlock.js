// Warlock subclass details: Archfey = crystal butterfly wings + a blossom; Fiend = sulphur sigil
// band on the tail hem + a small flame tail tip; Great Old One = a little tentacle octopus pal.
(function () {
  const S = 'stroke-width="2.5"';
  // Translucent crystal wings behind the shoulders (left side), with stitched veins
  const wings = (x, y) => `<g transform="translate(${x} ${y})" opacity=".9">
    <path d="M6 10 Q-16 -14 -30 -4 Q-24 12 -4 14 Z" fill="#cfe6ec" stroke="#6f9ea8" ${S}/>
    <path d="M6 10 Q-10 4 -22 22 Q-6 26 6 16 Z" fill="#e0f0f2" stroke="#6f9ea8" ${S}/>
    <path d="M2 10 Q-12 -2 -24 2 M2 12 Q-8 10 -16 20" fill="none" stroke="#8ab8c0" stroke-width="1.4" stroke-dasharray="3 2"/>
    <circle cx="6" cy="12" r="4" fill="#c98fd0" stroke="#7a4f8a" stroke-width="1.8"/></g>`;
  // Small five-petal blossom at the left hip
  const bloom = (x, y) => `<g transform="translate(${x} ${y})">
    ${[0, 72, 144, 216, 288].map((d) => `<ellipse cx="0" cy="-8" rx="5" ry="8" transform="rotate(${d})" fill="#e8b0c8" stroke="#a8566a" stroke-width="1.6"/>`).join('')}
    <circle r="4.5" fill="#e3c27a" stroke="#b08d57" stroke-width="1.6"/>
    <path d="M0 10 Q-2 16 2 20" fill="none" stroke="#56704a" stroke-width="1.8"/></g>`;
  // Fiend: sulphur ribbon with sigil patch on the right hip + a flame-tipped tail curling up
  const fiends = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M0 18 Q10 6 4 -2 Q0 4 2 8" fill="none" stroke="#b0563a" stroke-width="4" stroke-linecap="round"/>
    <path d="M4 -2 Q0 -8 -3 -14 Q3 -12 6 -8 Q8 -12 12 -14 Q9 -8 4 -2 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="1.6"/>
    <circle cx="-12" cy="10" r="9" fill="#8a3f3f" stroke="#54262f" ${S}/>
    <path d="M-16 8 L-12 12 L-10 4 L-6 12" fill="none" stroke="#e3c27a" stroke-width="1.6" stroke-linecap="round"/></g>`;
  // Great Old One: a small octopus (round head, tentacle curls, three stitched eyes)
  const octopus = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-16 4 Q-18 -14 0 -16 Q18 -14 16 4 Q8 8 0 6 Q-8 8 -16 4 Z" fill="#8a6fb0" stroke="#4a3a64" ${S}/>
    <path d="M-14 4 Q-18 10 -18 16 M-8 6 Q-10 14 -8 20 M0 6 V18 M8 6 Q10 14 8 20 M14 4 Q18 10 18 16"
      fill="none" stroke="#8a6fb0" stroke-width="3" stroke-linecap="round"/>
    <g fill="#f4ead8" stroke="#4a3a64" stroke-width="1.2"><circle cx="-6" cy="-4" r="2.4"/><circle cx="4" cy="-5" r="2.4"/></g>
    <path d="M-6 -4 H-11 M4 -5 H9" stroke="#4a3a64" stroke-width="1"/>
    <ellipse cx="1" cy="-10" rx="3.5" ry="2.4" fill="#e3c27a" stroke="#4a3a64" stroke-width="1.2"/>
    <circle cx="-9" cy="1" r="3" fill="#c98fd0" opacity=".7"/></g>`;
  window.CLASSES.warlock.subs = Object.assign(window.CLASSES.warlock.subs || {}, {
    archfey: { name: '妖精領主', detail: () => wings(44, 130) + bloom(24, 186) },
    fiend: { name: '魔鬼', detail: () => fiends(174, 182) },
    'great-old-one': { name: '遠古巨物', detail: () => octopus(26, 168) }
  });
})();
