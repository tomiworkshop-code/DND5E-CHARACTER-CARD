// Bard layers: half cape with frilled collar, slashed doublet, soft feathered cap, lute
(function () {
  const plum = 'fill="#8a5f8f" stroke="#5f3f64" stroke-width="3" stroke-linejoin="round"';
  // Prerender a small felt "music note" patch: head + stem + flag (no glyph font)
  const note = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="0" rx="5" ry="3.6" transform="rotate(-20 0 0)" fill="#e3c27a"/>
    <path d="M4.5 -1 V-14" stroke="#e3c27a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M4.5 -14 Q12 -14 11 -6" fill="none" stroke="#e3c27a" stroke-width="2.4" stroke-linecap="round"/></g>`;
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.bard = {
    name: '吟遊詩人',
    // Short cape draped from the right shoulder, frilled hem
    back: () => `<path d="M70 146 Q100 136 130 146 L142 198 Q100 212 58 198 Z" fill="#5f4a7a" stroke="#3f3054" stroke-width="3"/>
      <path d="M52 200 q6 10 12 0 q6 10 12 0 q6 10 12 0 q6 10 12 0 q6 10 12 0 q6 10 12 0" fill="none"
        stroke="#3f3054" stroke-width="2"/>`,
    // Slashed doublet with puffed felt shoulders and double frill collar
    outfit: () => `<path d="M70 150 Q100 140 130 150 L130 200 Q100 210 70 200 Z" ${plum}/>
      <path d="M70 150 L80 136 Q100 130 120 136 L130 150 Q100 144 70 150 Z" ${plum}/>
      <path d="M81 156 l0 16 M119 156 l0 16" stroke="#e3c27a" stroke-width="3" stroke-dasharray="3 4"/>
      <path d="M84 168 L100 196 L116 168" fill="none" stroke="#f4ead8" stroke-width="2.5" stroke-dasharray="4 4"/>
      <path d="M82 140 Q100 152 118 140" fill="none" stroke="#f4ead8" stroke-width="3"/>
      <ellipse cx="84" cy="142" rx="7" ry="5" fill="#c98f8f" stroke="#a8565a" stroke-width="2"/>
      <ellipse cx="116" cy="142" rx="7" ry="5" fill="#c98f8f" stroke="#a8565a" stroke-width="2"/>
      <ellipse cx="74" cy="150" rx="10" ry="8" ${plum}/><ellipse cx="126" cy="150" rx="10" ry="8" ${plum}/>
      <rect x="70" y="192" width="60" height="9" rx="4" fill="#3f3054"/>
      ${note(104, 192, .8)}`,
    // Soft beret-style cap with a felt feather swept back
    hat: () => `<path d="M40 92 C40 54 68 30 100 30 C132 30 160 54 160 92 Q100 70 40 92 Z" ${plum}/>
      <path d="M48 88 Q100 66 152 88" fill="none" stroke="#e3c27a" stroke-width="2" stroke-dasharray="5 5"/>
      <path d="M136 50 Q166 26 158 6 Q150 30 126 44 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="2.5"/>
      <path d="M146 30 Q150 20 156 12" fill="none" stroke="#b08d57" stroke-width="1.5" stroke-dasharray="3 3"/>`,
    // Lute held at the right side: teardrop body, sound hole, neck and head
    prop: () => `<g transform="rotate(28 140 190)">
      <ellipse cx="140" cy="196" rx="24" ry="28" fill="#b08d57" stroke="#7a5f36" stroke-width="3"/>
      <ellipse cx="140" cy="196" rx="12" ry="14" fill="#7a5f36"/>
      <path d="M140 196 V172" stroke="#f4ead8" stroke-width="1.5"/>
      <path d="M132 168 L132 124" stroke="#a07a5f" stroke-width="8" stroke-linecap="round"/>
      <path d="M132 124 L128 112 Q128 104 136 108 L138 118 Z" fill="#6b4a3a" stroke="#3f2b22" stroke-width="2.5"/>
      <path d="M128 160 H112 M128 180 H114" stroke="#f4ead8" stroke-width="1.5" stroke-dasharray="3 3"/></g>`,
    // Small scroll-and-quill at the hip
    accessory: () => `<rect x="-12" y="-6" width="24" height="22" rx="4" fill="#f4ead8" stroke="#c4b494" stroke-width="2.5"/>
      <path d="M-12 0 H12 M-12 6 H12" stroke="#c4b494" stroke-width="1.5" stroke-dasharray="3 3"/>
      <path d="M6 -8 Q16 -20 18 -6 Q10 -4 6 -8 Z" fill="#8a5f8f" stroke="#5f3f64" stroke-width="2"/>`,
    subs: {}
  };
})();
