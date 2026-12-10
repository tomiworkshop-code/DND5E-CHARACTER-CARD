// Cleric layers: white tabard with gold hem, stole and sun emblem, mitre-less hood, warhammer
(function () {
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.cleric = {
    name: '牧師',
    // Plain shoulder cope in cathedral blue
    back: () => `<path d="M68 146 Q100 136 132 146 L140 204 Q100 216 60 204 Z" fill="#4a6a8f" stroke="#2f4a6a" stroke-width="3"/>
      <path d="M62 200 Q100 210 138 200" fill="none" stroke="#e3c27a" stroke-width="2" stroke-dasharray="5 5"/>`,
    // Long white tabard over mail; blue stole with sun disc on the chest
    outfit: () => `<path d="M66 148 Q100 136 134 148 L140 214 Q100 224 60 214 Z" fill="#f4ead8" stroke="#c4b494" stroke-width="3" stroke-linejoin="round"/>
      <path d="M62 210 Q100 220 138 210" fill="none" stroke="#e3c27a" stroke-width="2" stroke-dasharray="5 5"/>
      <path d="M82 146 L78 214 M118 146 L122 214" stroke="#4a6a8f" stroke-width="8" stroke-linecap="round"/>
      <g fill="#e3c27a" stroke="#b08d57" stroke-width="1.5"><circle cx="80" cy="160" r="2.5"/><circle cx="80" cy="178" r="2.5"/>
        <circle cx="120" cy="160" r="2.5"/><circle cx="120" cy="178" r="2.5"/></g>
      <circle cx="100" cy="178" r="13" fill="#e3c27a" stroke="#b08d57" stroke-width="2.5"/>
      <circle cx="100" cy="178" r="6" fill="#f4ead8"/>`,
    // Open-topped hood collar with gold trim (keeps the bun head visible)
    hat: () => `<path d="M46 88 C46 62 70 44 100 44 C130 44 154 62 154 88 Q126 72 100 84 Q74 72 46 88 Z" fill="#4a6a8f" stroke="#2f4a6a" stroke-width="3"/>
      <path d="M52 84 Q100 70 148 84" fill="none" stroke="#e3c27a" stroke-width="2.5" stroke-dasharray="5 5"/>
      <circle cx="100" cy="44" r="5" fill="#e3c27a" stroke="#b08d57" stroke-width="1.5"/>`,
    // Upright warhammer with sun-disc head
    prop: () => `<g transform="translate(12 8) rotate(-8 156 180)">
      <rect x="152" y="120" width="9" height="106" rx="4" fill="#a07a5f" stroke="#6b4a3a" stroke-width="2.5"/>
      <rect x="134" y="106" width="46" height="22" rx="6" fill="#b9c0c6" stroke="#7e878f" stroke-width="3"/>
      <circle cx="157" cy="117" r="6" fill="#e3c27a" stroke="#b08d57" stroke-width="1.5"/>
      <path d="M138 112 V122 M176 112 V122" stroke="#7e878f" stroke-width="2"/></g>`,
    // Small psalm book with ribbon at the hip
    accessory: () => `<rect x="-11" y="-6" width="22" height="24" rx="3" fill="#4a6a8f" stroke="#2f4a6a" stroke-width="2.5"/>
      <path d="M-11 -6 H-4 V18 H-11 Z" fill="#2f4a6a"/>
      <circle cx="1" cy="6" r="5" fill="none" stroke="#e3c27a" stroke-width="2"/>
      <path d="M11 2 L18 10 L11 18" fill="none" stroke="#c98f8f" stroke-width="2.5"/>`,
    subs: {}
  };
})();
