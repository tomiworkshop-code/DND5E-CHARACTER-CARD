// Monk subclass details: Open Hand = open-palm felt patch; Shadow = half-face mask with a smoky
// wisp; Four Elements = orbiting fire / water / air felt balls. All clear of eyes and mouth.
(function () {
  const S = 'stroke-width="2.5"';
  const palm = (x, y) => `<g transform="translate(${x} ${y}) rotate(-10)">
    <path d="M-9 8 V-4 Q-9 -9 -5 -9 Q-1 -9 -1 -4 V-12 Q-1 -17 3 -17 Q7 -17 7 -12 V-6
      Q9 -11 12 -8 Q14 -5 12 0 V8 Q10 16 2 16 Q-8 16 -9 8 Z" fill="#e9b894" stroke="#b58662" ${S}/>
    <path d="M-5 4 Q0 8 6 4" fill="none" stroke="#b58662" stroke-width="1.6" stroke-dasharray="3 2"/></g>`;
  const shade = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-18 -8 Q0 -16 18 -8 Q14 6 0 8 Q-14 6 -18 -8 Z" fill="#3c3a4f" stroke="#24222f" ${S}/>
    <path d="M-11 -5 Q-6 -8 -3 -5 Q-6 -2 -11 -4 Z" fill="#c98fd0"/><path d="M3 -5 Q6 -8 11 -5 Q6 -2 3 -4 Z" fill="#c98fd0"/>
    <path d="M-16 4 Q-24 0 -26 -8 M16 4 Q24 0 26 -8" fill="none" stroke="#6f6a8a" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 4"/></g>`;
  const ball = (x, y, r, f, s) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" ${S}/>`;
  window.CLASSES.monk.subs = Object.assign(window.CLASSES.monk.subs || {}, {
    'open-hand': { name: '開掌之道', detail: () => palm(122, 184) },
    shadow: { name: '暗影之道', detail: () => shade(172, 136) },
    'four-elements': {
      name: '四象之道',
      detail: () => ball(24, 142, 9, '#e08a5a', '#a8562a') + ball(176, 118, 8, '#9ec3c9', '#5f8f94')
        + ball(174, 152, 6, '#e8e2d2', '#a89a7a') + ball(30, 170, 5, '#a6cf86', '#56704a')
    }
  });
})();
