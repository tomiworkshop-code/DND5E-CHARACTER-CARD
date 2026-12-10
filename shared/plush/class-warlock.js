// Warlock layers: dark layered coat with ragged hem, high collar hood, pact tome + candle
(function () {
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.warlock = {
    name: '邪術師',
    // Ragged cape with pointed torn hem
    back: () => `<path d="M64 144 Q100 132 136 144 L148 206 L136 198 L130 214 L118 202 L106 218 L94 202 L82 214 L70 198 L52 206 Z" fill="#3c2f49" stroke="#241b2e" stroke-width="3" stroke-linejoin="round"/>
      <path d="M72 186 Q100 176 128 186" fill="none" stroke="#8a6fb0" stroke-width="2" stroke-dasharray="5 5"/>`,
    // Long dark coat open at the waist (tails visible), high collar, purple trim and glowing clasp
    outfit: () => `<path d="M66 146 Q100 134 134 146 L140 196 Q100 208 60 196 Z" fill="#5b436f" stroke="#3c2f49" stroke-width="3" stroke-linejoin="round"/>
      <path d="M94 144 L100 200 L106 144 Z" fill="#3c2f49" stroke="#241b2e" stroke-width="2"/>
      <path d="M60 190 Q100 202 140 190" fill="none" stroke="#8a6fb0" stroke-width="2.5" stroke-dasharray="5 5"/>
      <path d="M70 150 L64 186 M130 150 L136 186" stroke="#3c2f49" stroke-width="2" stroke-dasharray="4 4"/>
      <circle cx="100" cy="164" r="6" fill="#c98fd0" stroke="#7a4f8a" stroke-width="2"/>
      <path d="M100 158 V154" stroke="#c98fd0" stroke-width="2"/>`,
    // Deep cowl with tall points; keeps the bun head peeking out
    hat: () => `<path d="M42 100 C38 58 66 32 100 32 C134 32 162 58 158 100 Q100 78 42 100 Z" fill="#3c2f49" stroke="#241b2e" stroke-width="3" stroke-linejoin="round"/>
      <path d="M52 92 Q100 70 148 92" fill="none" stroke="#8a6fb0" stroke-width="2" stroke-dasharray="5 5"/>
      <path d="M100 34 Q94 16 80 10 Q90 26 88 38 Z" fill="#3c2f49" stroke="#241b2e" stroke-width="2.5"/>
      <path d="M100 34 Q106 16 120 10 Q110 26 112 38 Z" fill="#3c2f49" stroke="#241b2e" stroke-width="2.5"/>`,
    // Floating pact tome with an eye glare and a candle beside it
    prop: () => `<g transform="rotate(-10 160 160)">
      <rect x="146" y="150" width="32" height="42" rx="4" fill="#3c2f49" stroke="#241b2e" stroke-width="3"/>
      <path d="M146 158 H178 V184 H146 Z" fill="none" stroke="#8a6fb0" stroke-width="1.5" stroke-dasharray="3 3"/>
      <ellipse cx="162" cy="171" rx="9" ry="5" fill="#c98fd0" stroke="#7a4f8a" stroke-width="1.8"/>
      <circle cx="162" cy="171" r="2.5" fill="#241b2e"/>
      <path d="M178 150 L186 134" stroke="#b08d57" stroke-width="2" stroke-linecap="round"/></g>
      <path d="M138 118 Q152 96 166 118 Z" fill="#f4ead8" stroke="#c4b494" stroke-width="2.5"/>
      <path d="M152 98 Q148 88 156 82 Q154 92 160 98 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="1.8"/>`,
    // Pendant charm + chain at the hip
    accessory: () => `<path d="M-8 -14 Q0 -6 8 -14" fill="none" stroke="#8a6fb0" stroke-width="2"/>
      <path d="M0 -8 L6 2 L0 12 L-6 2 Z" fill="#c98fd0" stroke="#7a4f8a" stroke-width="2"/>
      <circle cx="0" cy="2" r="2" fill="#241b2e"/>`,
    subs: {}
  };
})();
