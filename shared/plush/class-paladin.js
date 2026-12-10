// Paladin layers: long blue half-robe over steel cuirass (waist-length front), crest helm, sword + kite shield
(function () {
  const steel = 'fill="#d8d2c0" stroke="#a69e86" stroke-width="3" stroke-linejoin="round"';
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.paladin = {
    name: '聖武士',
    // Long blue mantle that narrows at the skirt so tails / horse bodies read below
    back: () => `<path d="M64 146 Q100 134 136 146 L146 206 Q100 218 54 206 Z" fill="#3f5f8f" stroke="#2a4266" stroke-width="3"/>
      <path d="M146 196 Q100 214 54 196" fill="none" stroke="#e3c27a" stroke-width="2.5" stroke-dasharray="5 5"/>
      <path d="M100 150 V212" stroke="#e3c27a" stroke-width="2"/>`,
    // Steel cuirass, blue front tabard panel with a gold cross, layered fauld plates
    outfit: () => `<path d="M66 148 Q100 136 134 148 L134 192 Q100 204 66 192 Z" ${steel}/>
      <path d="M88 146 L100 176 L112 146 Z" fill="#3f5f8f" stroke="#2a4266" stroke-width="2.5"/>
      <path d="M100 150 V190 M92 166 H108" stroke="#e3c27a" stroke-width="3"/>
      <path d="M68 186 L132 186 M66 192 L134 192" stroke="#a69e86" stroke-width="3"/>
      <path d="M80 152 Q100 146 120 152" fill="none" stroke="#a69e86" stroke-width="2" stroke-dasharray="4 4"/>
      <ellipse cx="72" cy="156" rx="11" ry="12" ${steel}/><ellipse cx="128" cy="156" rx="11" ry="13" ${steel}/>`,
    // Crested open helm: band + gold horsehair crest, horns pierce it
    hat: () => `<path d="M42 92 C42 58 68 34 100 34 C132 34 158 58 158 92 Q100 74 42 92 Z" ${steel}/>
      <path d="M42 88 Q100 70 158 88" fill="none" stroke="#a69e86" stroke-width="2.5" stroke-dasharray="5 5"/>
      <path d="M100 36 Q94 12 100 4 Q106 12 100 36 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="2"/>
      <path d="M92 24 Q100 10 108 24" fill="none" stroke="#3f5f8f" stroke-width="2.5"/>`,
    // Longsword raised on the right + kite shield on the left
    prop: () => `<g transform="rotate(12 154 170)">
      <rect x="149" y="96" width="11" height="76" rx="4" fill="#e6e9ec" stroke="#7e878f" stroke-width="3"/>
      <path d="M154.5 132 V162" stroke="#7e878f" stroke-width="1.5" stroke-dasharray="4 4"/>
      <rect x="138" y="168" width="32" height="9" rx="4" fill="#e3c27a" stroke="#b08d57" stroke-width="2"/>
      <rect x="149" y="176" width="11" height="20" rx="4" fill="#3f5f8f" stroke="#2a4266" stroke-width="2.5"/></g>
      <g transform="translate(30 190)">
      <path d="M-20 -26 H20 V4 Q20 24 0 30 Q-20 24 -20 4 Z" fill="#3f5f8f" stroke="#2a4266" stroke-width="3"/>
      <path d="M-13 -20 H13 V2 Q13 16 0 20 Q-13 16 -13 2 Z" fill="#e3c27a"/>
      <path d="M0 -14 V12 M-8 0 H8" stroke="#3f5f8f" stroke-width="3"/></g>`,
    // Small heraldic banner at the hip
    accessory: () => `<path d="M-2 -14 V18" stroke="#a07a5f" stroke-width="3" stroke-linecap="round"/>
      <path d="M-2 -14 H14 L10 -4 L14 6 H-2 Z" fill="#3f5f8f" stroke="#2a4266" stroke-width="2"/>
      <path d="M4 -9 V1 M0 -4 H8" stroke="#e3c27a" stroke-width="1.8"/>`,
    subs: {}
  };
})();
