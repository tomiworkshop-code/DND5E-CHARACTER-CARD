// Wizard subclass details (I–T): Illusion = theatre half-mask + mirror glint; Necromancy = tiny
// felt skull friend; Transmutation = a golden philosopher's stone with alchemical stamps.
(function () {
  const S = 'stroke-width="2.5"';
  // Illusion: a laughing half-mask with flowing ribbons and a small mirror glint beside it
  const maskm = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-18 -8 Q0 -18 18 -8 Q16 8 0 10 Q-16 8 -18 -8 Z" fill="#cfe6ec" fill-opacity=".9" stroke="#5f9e94" ${S}/>
    <path d="M-12 -4 Q-8 -7 -4 -4 Q-8 -1 -12 -2 Z" fill="#3c2f49"/><path d="M4 -4 Q8 -7 12 -4 Q8 -1 4 -2 Z" fill="#3c2f49"/>
    <path d="M-6 4 Q0 7 6 4" fill="none" stroke="#3c2f49" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M18 -8 Q25 -4 27 4 M-18 -8 Q-25 -4 -27 4" fill="none" stroke="#8a6fb0" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-6 -18 L-4 -13 L1 -11 L-4 -9 L-6 -4 L-8 -9 L-13 -11 L-8 -13 Z" fill="#e3c27a"/></g>`;
  // Necromancy: a small felt skull with stitched crown and two dark sockets, no text
  const skull = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-13 -2 Q-13 -16 0 -16 Q13 -16 13 -2 Q13 6 6 8 V14 H-6 V8 Q-13 6 -13 -2 Z" fill="#f4ead8" stroke="#a89a7a" ${S}/>
    <path d="M-8 -2 Q-6 -7 -2 -2 Q-6 1 -8 -2 Z" fill="#5b436f"/><path d="M2 -2 Q6 -7 8 -2 Q6 1 2 -2 Z" fill="#5b436f"/>
    <path d="M-2 4 L0 7 L2 4 Z" fill="#a89a7a"/>
    <path d="M-6 10 V14 M0 10 V14 M6 10 V14" stroke="#a89a7a" stroke-width="1.4"/>
    <path d="M-9 -12 Q0 -18 9 -12" fill="none" stroke="#8a6fb0" stroke-width="1.6" stroke-dasharray="2 2"/>
    <circle cx="-18" cy="10" r="3" fill="#9ec3c9" stroke="#4a7f86" stroke-width="1.2"/>
    <circle cx="18" cy="6" r="2.2" fill="#9ec3c9" stroke="#4a7f86" stroke-width="1.2"/></g>`;
  // Transmutation: a golden philosopher's stone in a felt cradle with alchemical stamps
  const stone = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-14 10 H14 L10 18 H-10 Z" fill="#8a7a5a" stroke="#5f5238" ${S}/>
    <path d="M0 -20 L12 -8 L8 8 H-8 L-12 -8 Z" fill="#e3c27a" stroke="#b08d57" ${S}/>
    <path d="M0 -14 L7 -7 L5 4 H-5 L-7 -7 Z" fill="#f4ead8" fill-opacity=".55"/>
    <circle r="3" fill="#b0566a" stroke="#7d3f42" stroke-width="1"/>
    <path d="M-4 -9 L4 -9 M0 -13 V-5" stroke="#b08d57" stroke-width="1.4"/>
    <circle cx="-19" cy="-6" r="3.4" fill="#cfe6ec" stroke="#6f9ea8" stroke-width="1.3"/>
    <circle cx="19" cy="-2" r="2.6" fill="#cfe6ec" stroke="#6f9ea8" stroke-width="1.3"/></g>`;
  window.CLASSES.wizard.subs = Object.assign(window.CLASSES.wizard.subs || {}, {
    illusion: { name: '幻術學派', detail: () => maskm(32, 140) },
    necromancy: { name: '死靈學派', detail: () => skull(174, 128) },
    transmutation: { name: '變化學派', detail: () => stone(26, 138) }
  });
})();
