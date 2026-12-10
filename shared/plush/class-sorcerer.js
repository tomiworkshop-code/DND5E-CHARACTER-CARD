// Sorcerer layers: flowing crimson robe with gold flame motifs, shoulder mantle, orb of wild magic
(function () {
  const flame = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 6 C-6 4 -7 -4 -2 -8 C-3 -2 3 -2 3 -8 C7 -2 6 4 0 6 Z" fill="${c || '#e3c27a'}" stroke="#b08d57" stroke-width="1.5"/></g>`;
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.sorcerer = {
    name: '術士',
    // High collar mantle with jagged felt edge (adds a dramatic silhouette, no cape)
    back: () => `<path d="M62 150 Q100 130 138 150 L150 176 L136 172 L128 186 L112 176 L100 192 L88 176 L72 186 L64 172 L50 176 Z" fill="#7d3c4c" stroke="#54262f" stroke-width="3" stroke-linejoin="round"/>
      <path d="M70 168 Q100 156 130 168" fill="none" stroke="#e3c27a" stroke-width="2" stroke-dasharray="5 5"/>`,
    // Robe gathered under a wide shoulder yoke; gold hem, flame motifs climbing the skirt
    outfit: () => `<path d="M66 146 Q100 134 134 146 L146 218 Q100 228 54 218 Z" fill="#b0566a" stroke="#7d3c4c" stroke-width="3" stroke-linejoin="round"/>
      <path d="M58 212 Q100 222 142 212" fill="none" stroke="#e3c27a" stroke-width="2.5" stroke-dasharray="5 5"/>
      <path d="M66 150 Q100 140 134 150 L142 164 Q100 152 58 164 Z" fill="#7d3c4c" stroke="#54262f" stroke-width="2.5"/>
      ${flame(82, 186, 1)}${flame(118, 196, .85)}${flame(100, 204, .7)}
      <path d="M80 160 Q100 170 120 160" fill="none" stroke="#e3c27a" stroke-width="2"/>`,
    hat: () => '',
    // Floating orb of wild magic with a mottled crackled surface + felt sparks
    prop: () => `<circle cx="164" cy="150" r="20" fill="#c98fd0" stroke="#7a4f8a" stroke-width="3"/>
      <path d="M152 144 Q164 154 176 142 M152 158 Q164 150 176 160" fill="none" stroke="#f4ead8" stroke-width="2" opacity=".85"/>
      <circle cx="158" cy="142" r="3.5" fill="#fff" opacity=".75"/>
      <g fill="#e3c27a" stroke="#b08d57" stroke-width="1.5">
        <path d="M164 120 L167 126 L173 129 L167 132 L164 138 L160 132 L154 129 L160 126 Z"/>
        <path d="M186 162 L188 166 L192 168 L188 170 L186 174 L184 170 L180 168 L184 166 Z"/></g>`,
    // Tome charm dangling at the hip
    accessory: () => `<path d="M0 -14 V-6" stroke="#b08d57" stroke-width="2"/>
      <rect x="-10" y="-6" width="20" height="22" rx="3" fill="#7d3c4c" stroke="#54262f" stroke-width="2.5"/>
      <path d="M-10 0 H10 M-10 14 H10" stroke="#e3c27a" stroke-width="1.5"/>
      <path d="M-6 7 H6" stroke="#e3c27a" stroke-width="1.5" stroke-dasharray="2 2"/>`,
    subs: {}
  };
})();
