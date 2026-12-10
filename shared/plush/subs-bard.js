// Bard subclass details: Lore = rolled scroll + quill; Valor = small painted shield + pennant flag.
// Both sit at the hip sides, clear of the lute and the face.
(function () {
  const S = 'stroke-width="2.5"';
  const scroll = (x, y) => `<g transform="translate(${x} ${y}) rotate(-8)">
    <rect x="-13" y="-12" width="26" height="22" rx="4" fill="#f4ead8" stroke="#c4b494" ${S}/>
    <rect x="-15" y="-15" width="30" height="7" rx="3.5" fill="#c98f8f" stroke="#a8565a" ${S}/>
    <path d="M-8 -3 H8 M-8 3 H6 M-8 9 H4" stroke="#8a7a70" stroke-width="1.6" stroke-dasharray="3 2"/>
    <path d="M10 -2 Q22 -12 24 2 Q16 4 10 -2 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="2"/></g>`;
  const shield = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-16 -18 H16 V2 Q16 20 0 26 Q-16 20 -16 2 Z" fill="#8a5f8f" stroke="#5f3f64" ${S}/>
    <path d="M-11 -13 H11 V2 Q11 14 0 19 Q-11 14 -11 2 Z" fill="#e3c27a"/>
    <path d="M0 -9 V15 M-7 2 H7" stroke="#8a5f8f" stroke-width="3"/>
    <path d="M0 -22 V-14" stroke="#a07a5f" stroke-width="2.5"/><path d="M0 -22 H14 L10 -16 L14 -10 H0 Z" fill="#c98f8f" stroke="#a8565a" stroke-width="1.8"/></g>`;
  const pennant = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M0 -24 V18" stroke="#a07a5f" stroke-width="3" stroke-linecap="round"/>
    <path d="M0 -24 H18 L13 -16 L18 -8 H0 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="2"/>
    <circle cx="8" cy="-16" r="2.6" fill="#8a5f8f"/></g>`;
  window.CLASSES.bard.subs = Object.assign(window.CLASSES.bard.subs || {}, {
    lore: { name: '知識學院', detail: () => scroll(26, 192) },
    valor: { name: '勇氣學院', detail: () => shield(30, 186) + pennant(172, 140) }
  });
})();
