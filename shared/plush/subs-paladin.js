// Paladin subclass details: Devotion = white-gold halo + lily crest; Ancients = laurel crown and
// ivy cloak leaves; Vengeance = black-red pennant + tilted dark helm with a red glow. Clear of face.
(function () {
  const S = 'stroke-width="2.5"';
  // Halos float above the helmet (above the crest), never over the eyes.
  const halo = (x, y) => `<g transform="translate(${x} ${y}) scale(0.75)" overflow="visible">
    <ellipse rx="30" ry="9" fill="#fbf3d6" fill-opacity=".55" stroke="#e3c27a" stroke-width="2.8" transform="scale(0 1)"/>
    <ellipse rx="30" ry="9" fill="#fbf3d6" fill-opacity=".55" stroke="#e3c27a" ${S}/>
    <path d="M-30 0 Q0 -9 30 0" fill="none" stroke="#f4ead8" stroke-width="3"/>
    <path d="M-22 -3 Q0 -10 22 -3" fill="none" stroke="#d9b45a" stroke-width="1.6" stroke-dasharray="4 3"/></g>`;
  // Heraldic lily (fleur-de-lis) felt patch, left chest over the pauldron
  const lily = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k || 1})">
    <circle r="17" fill="#f4ead8" stroke="#c4b494" ${S}/>
    <path d="M0 -12 Q6 -4 0 10 Q-6 -4 0 -12 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="2"/>
    <path d="M0 2 Q-10 -2 -12 -11 Q-3 -8 0 2 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="2"/>
    <path d="M0 2 Q10 -2 12 -11 Q3 -8 0 2 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="2"/>
    <path d="M-6 6 H6" stroke="#b08d57" stroke-width="2.5" stroke-linecap="round"/>
    <circle r="17" fill="none" stroke="#c4b494" stroke-width="1.4" stroke-dasharray="4 3"/></g>`;
  // Laurel of stitched leaves (Ancient)
  const laurel = (x, y) => `<g transform="translate(${x} ${y}) scale(0.44)" overflow="visible">
    ${[-74, -52, -30, 30, 52, 74].map((d) => {
      const a = d * Math.PI / 180, px = Math.cos(a) * 30, py = Math.sin(a) * 9 - 2;
      return `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${d + 90})">
        <path d="M0 6 Q-5 -1 0 -7 Q5 -1 0 6 Z" fill="#8fbf6a" stroke="#56704a" stroke-width="1.8"/></g>`;
    }).join('')}
    <ellipse rx="30" ry="9" fill="none" stroke="#56704a" stroke-width="1.6" stroke-dasharray="3 4"/></g>`;
  // Ivy sprigs peeking over both shoulders (Ancient cloak)
  const ivy = (x, y, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -0.7 : 0.7} 0.7)">
    <path d="M0 14 Q-2 4 -6 -4" fill="none" stroke="#56704a" stroke-width="2"/>
    <g fill="#8fbf6a" stroke="#56704a" stroke-width="1.6">
      <path d="M-6 -6 Q-14 -8 -14 0 Q-6 2 -6 -6 Z"/><path d="M-4 -6 Q4 -12 8 -6 Q2 0 -4 -6 Z"/>
      <path d="M2 2 Q10 0 10 8 Q2 8 2 2 Z"/><path d="M-2 8 Q-10 10 -8 16 Q-2 14 -2 8 Z"/></g></g>`;
  // Black-red triangular pennant on a pole, left side below the shield rim
  const pennant = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M0 -22 V18" stroke="#4a3b35" stroke-width="3" stroke-linecap="round"/>
    <path d="M0 -21 L26 0 L0 -2 Z" fill="#3a2b33" stroke="#24191f" stroke-width="2"/>
    <path d="M0 -2 L22 0 L0 13 Z" fill="#a8323a" stroke="#6e1f26" stroke-width="2"/>
    <path d="M4 -12 L18 -1" stroke="#e07a6a" stroke-width="1.4" stroke-dasharray="3 3"/>
    <circle cx="0" cy="-22" r="3" fill="#e3c27a" stroke="#b08d57" stroke-width="1.5"/></g>`;
  // Tilted revenge helm: dark visor band with a red glow slit + two red horns
  const tilthelm = (x, y) => `<g transform="translate(${x} ${y}) scale(0.6) rotate(-14)">
    <path d="M-13 4 Q-14 -12 0 -14 Q14 -12 13 4 Q0 10 -13 4 Z" fill="#6b5f66" stroke="#3f363b" ${S}/>
    <path d="M-10 -3 H10" stroke="#a8323a" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M-11 -8 Q-16 -16 -22 -18 Q-16 -11 -14 -6 Z" fill="#a8323a" stroke="#6e1f26" stroke-width="1.8"/>
    <path d="M11 -8 Q16 -16 22 -18 Q16 -11 14 -6 Z" fill="#a8323a" stroke="#6e1f26" stroke-width="1.8"/>
    <path d="M0 -14 V-19" stroke="#3f363b" stroke-width="2.5"/></g>
    <ellipse cx="${x - 10}" cy="${y + 18}" rx="10" ry="3.5" fill="#a8323a" opacity=".25"/>`;
  window.CLASSES.paladin.subs = Object.assign(window.CLASSES.paladin.subs || {}, {
    devotion: { name: '奉獻誓言', detail: () => lily(50, 84, 0.62) + halo(100, 16) },
    ancients: { name: '遠古誓言', detail: () => ivy(54, 150, false) + ivy(146, 150, true) + laurel(100, 16) },
    vengeance: { name: '復仇誓言', detail: () => pennant(8, 176) + tilthelm(36, 128) }
  });
})();
