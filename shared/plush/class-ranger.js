// Ranger layers: layered green jerkin with fur trim, hooded mantle, quiver, longbow on the back
(function () {
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.ranger = {
    name: '遊俠',
    // Quiver slung right shoulder -> left hip with three arrow flights poking out
    back: () => `<g transform="rotate(24 140 160)">
      <rect x="128" y="118" width="22" height="62" rx="9" fill="#7a5a3e" stroke="#4f3a28" stroke-width="3"/>
      <path d="M128 140 H150 M128 158 H150" stroke="#4f3a28" stroke-width="1.5" stroke-dasharray="3 3"/>
      <path d="M133 118 V100 M139 118 V96 M145 118 V100" stroke="#a07a5f" stroke-width="2"/>
      <path d="M129 100 L133 94 L137 100 Z M135 96 L139 90 L143 96 Z M141 100 L145 94 L149 100 Z" fill="#c98f8f" stroke="#a8565a" stroke-width="1.5"/></g>`,
    // Layered jerkin: wide collar, buckled shoulder straps, two-tone chest panel, belt
    outfit: () => `<path d="M68 148 Q100 138 132 148 L132 200 Q100 210 68 200 Z" fill="#56704a" stroke="#3c4f34" stroke-width="3" stroke-linejoin="round"/>
      <path d="M78 152 Q100 144 122 152 L118 190 Q100 196 82 190 Z" fill="#8a7a5a" stroke="#5f5238" stroke-width="2.5"/>
      <path d="M76 150 L70 196 M124 150 L130 196" stroke="#3c4f34" stroke-width="2" stroke-dasharray="4 4"/>
      <path d="M70 146 L86 132 Q100 128 114 132 L130 146 Q100 140 70 146 Z" fill="#b08d70" stroke="#7a5a3e" stroke-width="2.5"/>
      <circle cx="86" cy="164" r="4" fill="#b08d57" stroke="#7a5f36" stroke-width="1.5"/>
      <circle cx="114" cy="164" r="4" fill="#b08d57" stroke="#7a5f36" stroke-width="1.5"/>
      <path d="M66 194 Q100 204 134 194" fill="none" stroke="#4f3a28" stroke-width="7" stroke-linecap="round"/>
      <rect x="94" y="190" width="14" height="10" rx="2" fill="#b08d57" stroke="#7a5f36" stroke-width="1.5"/>`,
    // Deep hood with pointed peak and a long back drape (falls to the shoulders)
    hat: () => `<path d="M38 106 C30 62 62 30 100 30 C138 30 170 62 162 106 Q100 76 38 106 Z" fill="#4c5f48" stroke="#32422f" stroke-width="3" stroke-linejoin="round"/>
      <path d="M48 100 Q100 72 152 100" fill="none" stroke="#8a7a5a" stroke-width="2" stroke-dasharray="5 5"/>
      <path d="M100 32 Q104 14 118 8 Q108 24 112 36 Z" fill="#4c5f48" stroke="#32422f" stroke-width="2.5"/>
      <path d="M126 62 Q146 70 150 92 Q134 86 122 86 Z" fill="#4c5f48" stroke="#32422f" stroke-width="2.5"/>`,
    // Longbow held at the right, curved limb + string, nocked arrow
    prop: () => `<g><path d="M160 92 Q188 150 160 226" fill="none" stroke="#7a5f36" stroke-width="6" stroke-linecap="round"/>
      <path d="M160 92 Q182 150 160 226" fill="none" stroke="#a07a5f" stroke-width="1.5" stroke-dasharray="4 6"/>
      <path d="M160 92 L152 226" stroke="#f4ead8" stroke-width="1.5"/>
      <path d="M152 150 L172 146" stroke="#a07a5f" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M172 146 L178 140 L176 150 Z" fill="#b9c0c6" stroke="#7e878f" stroke-width="1.5"/>
      <path d="M152 150 Q146 144 148 138 Q154 142 152 150 Z" fill="#c98f8f" stroke="#a8565a" stroke-width="1.5"/></g>`,
    // Spare quiver / hunting horn at the hip
    accessory: () => `<path d="M-10 -12 Q0 -18 8 -10 Q16 -2 12 10 Q4 16 -4 12 Q-14 4 -10 -12 Z" fill="#8a7a5a" stroke="#5f5238" stroke-width="2.5"/>
      <path d="M8 -10 L14 -16 L18 -8 Z" fill="#b08d57" stroke="#7a5f36" stroke-width="1.5"/>
      <path d="M-8 6 Q0 10 8 6" fill="none" stroke="#f4ead8" stroke-width="1.5" stroke-dasharray="3 3"/>`,
    subs: {}
  };
})();
