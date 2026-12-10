// Cleric subclass details: seven distinct holy-symbol felt medallions, each floating beside the
// shoulders (left x 6-46, right x 154-196). Shapes differ by silhouette, not just colour.
// Knowledge/Light/Life share the right-of-face slot; Life is a pink stitched heart, not a leaf.
(function () {
  const S = 'stroke-width="2.5"';
  const cord = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 8} ${x2} ${y2}" fill="none" stroke="#b08d57" stroke-width="2"/>`;
  // Knowledge: open book
  const book = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M0 -10 Q-14 -16 -24 -8 V12 Q-14 6 0 12 Z" fill="#f4ead8" stroke="#a8565a" ${S}/>
    <path d="M0 -10 Q14 -16 24 -8 V12 Q14 6 0 12 Z" fill="#f4ead8" stroke="#a8565a" ${S}/>
    <path d="M0 -10 V12" stroke="#a8565a" stroke-width="2"/>
    <path d="M-18 -4 Q-9 -7 0 -4 M-18 2 Q-9 -1 0 2 M4 -4 Q12 -7 18 -4" fill="none" stroke="#8a7a70" stroke-width="1.4"/></g>`;
  // Life: pink felt heart holy symbol on a gold ring, dashed blanket-stitch seam (not a leaf)
  const life = (x, y) => `<g transform="translate(${x} ${y})">
    <circle r="20" fill="#f4ead8" stroke="#c4b494" ${S}/>
    <path d="M0 12 C-20 0 -22 -14 -10 -18 C-4 -20 0 -14 0 -9 C0 -14 4 -20 10 -18 C22 -14 20 0 0 12 Z"
      fill="#f2b8c6" stroke="#b8566a" ${S}/>
    <path d="M0 6 C-13 -2 -14 -10 -7 -12 C-3 -13 0 -10 0 -7 C0 -10 3 -13 7 -12 C14 -10 13 -2 0 6 Z"
      fill="none" stroke="#b8566a" stroke-width="1.4" stroke-dasharray="3 2.5"/>
    <circle cx="-14" cy="-12" r="1.8" fill="#b8566a"/><circle cx="14" cy="-12" r="1.8" fill="#b8566a"/>
    <circle r="20" fill="none" stroke="#c4b494" stroke-width="1.4" stroke-dasharray="4 3"/></g>`;
  // Light: sun with rays
  const sun = (x, y) => `<g transform="translate(${x} ${y})">
    <circle r="11" fill="#e3c27a" stroke="#b08d57" ${S}/>
    <g stroke="#e3c27a" stroke-width="4" stroke-linecap="round">
      <path d="M0 -16 V-22 M0 16 V22 M-16 0 H-22 M16 0 H22"/>
      <path d="M-12 -12 L-16 -16 M12 12 L16 16 M12 -12 L16 -16 M-12 12 L-16 16"/></g>
    <circle r="4" fill="#f4ead8"/></g>`;
  // Nature: cluster of three leaves
  const leaves = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M0 16 Q-16 4 -12 -10 Q0 -8 0 16 Z" fill="#8fbf6a" stroke="#56704a" ${S}/>
    <path d="M0 16 Q16 4 12 -10 Q0 -8 0 16 Z" fill="#a6cf86" stroke="#56704a" ${S}/>
    <path d="M0 16 Q-6 -2 0 -18 Q6 -2 0 16 Z" fill="#6f9a4a" stroke="#56704a" ${S}/>
    <path d="M0 16 V-12" stroke="#56704a" stroke-width="1.4"/></g>`;
  // Tempest: lightning bolt with cloud
  const bolt = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-18 -16 Q-18 -24 -6 -24 Q4 -24 6 -16 Q16 -16 16 -8 Q16 0 6 0 H-12 Q-22 0 -22 -8 Q-22 -14 -18 -16 Z" fill="#9fb3c6" stroke="#5f7488" ${S}/>
    <path d="M2 -2 L-8 12 L-1 12 L-6 24 L10 6 L2 6 L7 -2 Z" fill="#e3c27a" stroke="#b08d57" ${S}/></g>`;
  // Trickery: half-mask with flowing tassels
  const mask = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-20 -8 Q0 -18 20 -8 Q16 6 0 8 Q-16 6 -20 -8 Z" fill="#5b436f" stroke="#3c2f49" ${S}/>
    <path d="M-12 -6 Q-7 -9 -4 -6 Q-7 -2 -12 -4 Z" fill="#f4ead8"/><path d="M4 -6 Q7 -9 12 -6 Q7 -2 4 -4 Z" fill="#f4ead8"/>
    <path d="M20 -8 Q30 -4 30 8 M-20 -8 Q-30 -4 -30 8" fill="none" stroke="#8a6fb0" stroke-width="2.5" stroke-linecap="round"/></g>`;
  // War: upright sword in a round boss
  const sword = (x, y) => `<g transform="translate(${x} ${y})">
    <circle r="17" fill="#a8565a" stroke="#7d3f42" ${S}/>
    <path d="M0 -13 L4 -6 V2 L-4 2 V-6 Z" fill="#e6e9ec" stroke="#7e878f" stroke-width="1.6"/>
    <path d="M-9 2 H9" stroke="#b08d57" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M0 2 V11" stroke="#6b4a3a" stroke-width="3.5" stroke-linecap="round"/></g>`;
  window.CLASSES.cleric.subs = Object.assign(window.CLASSES.cleric.subs || {}, {
    knowledge: { name: '知識領域', detail: () => cord(30, 96, 42, 116) + book(30, 132) },
    life: { name: '生命領域', detail: () => cord(28, 92, 40, 112) + life(26, 132) },
    light: { name: '光明領域', detail: () => cord(28, 92, 40, 112) + sun(28, 128) },
    nature: { name: '自然領域', detail: () => cord(172, 92, 160, 112) + leaves(172, 128) },
    tempest: { name: '風暴領域', detail: () => bolt(26, 130) },
    trickery: { name: '詭術領域', detail: () => cord(174, 96, 164, 112) + mask(174, 128) },
    war: { name: '戰爭領域', detail: () => sword(176, 134) }
  });
})();
