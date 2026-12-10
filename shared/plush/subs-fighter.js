// Fighter subclass details: Champion = gold trophy ribbon + laurel sprig; Battle Master =
// tactical d4/d6 felt dice on the hip; Eldritch Knight = rune halo ring over the head.
(function () {
  const S = 'stroke-width="2.5"';
  const trophy = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-10 -8 H10 V0 Q10 10 0 12 Q-10 10 -10 0 Z" fill="#e3c27a" stroke="#b08d57" ${S}/>
    <path d="M-14 -10 Q-20 -8 -19 0 Q-18 4 -13 4 M14 -10 Q20 -8 19 0 Q18 4 13 4" fill="none" stroke="#b08d57" stroke-width="2.2"/>
    <path d="M0 12 V18 M-7 18 H7" stroke="#b08d57" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M-6 -3 H6" stroke="#f4ead8" stroke-width="2" stroke-dasharray="2 2"/></g>`;
  const sprig = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-10 14 Q0 4 10 -6" fill="none" stroke="#6f9a4a" stroke-width="2"/>
    <g fill="#8fbf6a" stroke="#56704a" stroke-width="1.6">
      <path d="M-6 10 Q-12 6 -10 0 Q-4 2 -6 10 Z"/><path d="M0 4 Q-4 -4 0 -8 Q4 -2 0 4 Z"/>
      <path d="M6 -2 Q4 -10 8 -12 Q11 -6 6 -2 Z"/></g></g>`;
  const die = (x, y, rot, col, pips) => `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="-9" y="-9" width="18" height="18" rx="4" fill="${col}" stroke="#4a3b35" ${S}/>
    ${pips.map(([px, py]) => `<circle cx="${px}" cy="${py}" r="1.9" fill="#f4ead8"/>`).join('')}</g>`;
  // Rune halo: a ring of felt rune tiles (filled diamonds/rune slabs), not a bare stroke
  const halo = (x, y) => `<g transform="translate(${x} ${y})" opacity=".95">
    <ellipse rx="54" ry="18" fill="#f4ead8" opacity=".55" stroke="#8a7fa8" stroke-width="3"/>
    ${[-70, -42, -14, 14, 42, 70].map((deg) => {
      const a = deg * Math.PI / 180, px = Math.cos(a) * 54, py = Math.sin(a) * 18 - 3;
      return `<g transform="translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${deg})">
        <rect x="-6.5" y="-6.5" width="13" height="13" rx="3" fill="#9b7fb8" stroke="#5f4a7a" stroke-width="2"/>
        <path d="M-2.5 -2.5 L2.5 2.5 M2.5 -2.5 L-2.5 2.5" stroke="#f4ead8" stroke-width="1.6"/></g>`;
    }).join('')}</g>`;
  window.CLASSES.fighter.subs = Object.assign(window.CLASSES.fighter.subs || {}, {
    champion: { name: '鬥士', detail: () => trophy(126, 178) + sprig(70, 172) },
    'battle-master': { name: '戰鬥大師', detail: () => die(112, 176, -14, '#c98f8f', [[0, 0], [-4, 0], [4, 0], [0, -4], [0, 4]]) + die(88, 192, 18, '#9fb39a', [[-2, -2], [2, 2], [-2, 2], [2, -2]]) },
    'eldritch-knight': { name: '祕法騎士', detail: () => halo(100, 26) }
  });
})();
