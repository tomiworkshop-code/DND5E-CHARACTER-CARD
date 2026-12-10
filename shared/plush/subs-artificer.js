// Artificer subclass details (felt patches on the work apron; helpers stand to the sides).
// Ports: x 42-58 / 142-158 (body); helpers x 2-38 / 164-205; eyes y88-116 and mouth y118-130 clear.
(function () {
  const S = 'stroke-width="2.5"';
  // Alchemist: bubbling flask on the left, acid-green droplet patch on the apron chest
  const flask = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-4 -16 H4 V-6 L10 8 Q10 16 0 16 Q-10 16 -10 8 L-4 -6 Z" fill="#cfe8b4" stroke="#6f9a4a" ${S}/>
    <path d="M-10 4 Q-4 -1 0 4 Q4 9 10 4 L10 8 Q10 16 0 16 Q-10 16 -10 8 Z" fill="#9fd06a" stroke="none"/>
    <rect x="-6" y="-20" width="12" height="5" rx="2" fill="#b08d57" stroke="#7a5f36" stroke-width="2"/>
    <circle cx="-3" cy="9" r="1.8" fill="#f4ead8"/><circle cx="3" cy="12" r="1.4" fill="#f4ead8"/></g>`;
  const drop = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -7 Q6 0 6 5 Q6 10 0 10 Q-6 10 -6 5 Q-6 0 0 -7 Z"
    fill="#9fd06a" stroke="#6f9a4a" stroke-width="2"/>`;
  // Artillerist: mini cannon on the left, arcane-round patch on the chest
  const cannon = (x, y) => `<g transform="translate(${x} ${y}) rotate(-18)">
    <rect x="-12" y="-8" width="26" height="13" rx="5" fill="#8a8f96" stroke="#5a5f66" ${S}/>
    <rect x="10" y="-10" width="8" height="17" rx="3" fill="#6f747b" stroke="#4a4f56" ${S}/>
    <circle cx="-12" cy="0" r="6" fill="#a8565a" stroke="#7d3f42" ${S}/>
    <rect x="-4" y="5" width="6" height="10" rx="2" fill="#7a5f36" stroke="#4f3a28" stroke-width="2"/>
    <circle cx="-18" cy="12" r="5" fill="#7a5f36" stroke="#4f3a28" ${S}/>
    <path d="M18 -14 Q26 -20 30 -12" fill="none" stroke="#e3c27a" stroke-width="2.5" stroke-dasharray="3 3"/></g>`;
  // Battle Smith: little tin-hound companion (gears + jaw), stands on the right
  const hound = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-14 6 L-14 18 M-6 6 L-6 18 M4 6 L4 18 M12 6 L12 18" stroke="#6f747b" stroke-width="4" stroke-linecap="round"/>
    <rect x="-18" y="-8" width="34" height="18" rx="8" fill="#b9c0c6" stroke="#7e878f" ${S}/>
    <path d="M-18 -8 L-24 -18 L-12 -12 Z" fill="#b9c0c6" stroke="#7e878f" ${S}/>
    <rect x="14" y="-4" width="12" height="11" rx="4" fill="#b9c0c6" stroke="#7e878f" ${S}/>
    <circle cx="20" cy="0" r="2.2" fill="#3f4a6b"/>
    <circle cx="-6" cy="1" r="5" fill="#b08d57" stroke="#7a5f36" stroke-width="2"/>
    <path d="M-6 -3 V5 M-10 1 H-2" stroke="#7a5f36" stroke-width="1.4"/>
    <path d="M18 7 H24 M18 10 H23" stroke="#7e878f" stroke-width="1.4"/></g>`;
  // Armorer: a big segmented power pauldron swallowing the right shoulder (far outside the apron,
  // so it reads at 104x124) with a glowing arcane core and riveted rim
  const plate = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-16 10 Q-30 -6 -6 -18 Q18 -26 30 -6 Q32 8 14 14 Q-2 18 -16 10 Z" fill="#8a8f96" stroke="#4a4f56" ${S}/>
    <path d="M-22 2 Q-6 -10 24 -4" fill="none" stroke="#e6e9ec" stroke-width="2.6"/>
    <path d="M-26 -4 Q-18 -14 0 -18" fill="none" stroke="#4a4f56" stroke-width="2.4" stroke-dasharray="5 4"/>
    <path d="M-18 12 Q0 18 22 10" fill="none" stroke="#4a4f56" stroke-width="1.6" stroke-dasharray="4 3"/>
    <circle cx="6" cy="-4" r="7" fill="#9ec3c9" stroke="#4a7f86" stroke-width="2"/>
    <circle cx="6" cy="-4" r="2.6" fill="#f4ead8"/>
    <g fill="#b08d57"><circle cx="-14" cy="8" r="2"/><circle cx="20" cy="8" r="2"/></g></g>`;
  const gaunt = (x, y) => `<g transform="translate(${x} ${y}) scale(.7)">
    <path d="M-10 4 V-6 Q-10 -14 0 -14 Q10 -14 10 -6 V4 Q10 10 0 10 Q-10 10 -10 4 Z" fill="#8a8f96" stroke="#5a5f66" ${S}/>
    <path d="M-6 0 H6 M-6 5 H6" stroke="#e6e9ec" stroke-width="1.6"/><circle cx="0" cy="-7" r="2" fill="#b08d57"/></g>`;
  window.CLASSES.artificer.subs = Object.assign(window.CLASSES.artificer.subs || {}, {
    alchemist: { name: '鍊金術師', detail: () => flask(24, 146) + drop(104, 182, 1.2) },
    artillerist: { name: '炮術師', detail: () => cannon(24, 156) + `<circle cx="106" cy="170" r="7" fill="#c98f8f" stroke="#7d3f42" stroke-width="2"/><path d="M102 170 H110 M106 166 V174" stroke="#f4ead8" stroke-width="1.8"/>` },
    'battle-smith': { name: '戰鬥鐵匠', detail: () => hound(180, 186) },
    armorer: { name: '護甲師', detail: () => plate(168, 144) + gaunt(88, 186) }
  });
})();
