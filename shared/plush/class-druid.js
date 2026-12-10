// Druid layers: short leaf-green tunic with bark belt (tail free), leaf crown, living-wood staff
(function () {
  window.CLASSES = window.CLASSES || {};
  // A four-lobed felt leaf, drawn around (0,0)
  const leaf = (x, y, s, rot, col) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <path d="M0 6 C-8 2 -8 -8 0 -12 C8 -8 8 2 0 6 Z" fill="${col || '#8fbf6a'}" stroke="#56704a" stroke-width="2"/>
    <path d="M0 4 V-9" stroke="#56704a" stroke-width="1.3"/></g>`;
  window.CLASSES.druid = {
    name: '德魯伊',
    // Field cloak ending at the waist so fish tails / horse bodies stay visible
    back: () => `<path d="M66 146 Q100 134 134 146 L140 190 Q100 200 60 190 Z" fill="#6f8569" stroke="#4c5f48" stroke-width="3"/>
      <path d="M62 186 Q100 196 138 186" fill="none" stroke="#f4ead8" stroke-width="2" stroke-dasharray="5 5"/>`,
    // Short leaf-fibre tunic, rope belt with dangling acorn pouch, mottled patches
    outfit: () => `<path d="M68 148 Q100 136 132 148 L132 198 Q100 208 68 198 Z" fill="#7f9a6c" stroke="#56704a" stroke-width="3" stroke-linejoin="round"/>
      <path d="M76 196 L82 152 M124 196 L118 152" stroke="#56704a" stroke-width="1.5" stroke-dasharray="4 4"/>
      <path d="M66 192 Q100 202 134 192" fill="none" stroke="#6b4a3a" stroke-width="7" stroke-linecap="round"/>
      <path d="M66 192 Q100 202 134 192" fill="none" stroke="#a07a5f" stroke-width="2" stroke-dasharray="3 5"/>
      <path d="M118 196 Q124 208 118 214 Q110 208 118 196 Z" fill="#b08d70" stroke="#7a5a3e" stroke-width="2.5"/>
      ${leaf(88, 172, .7, -30)}${leaf(110, 184, .6, 25)}`,
    // Woven leaf crown (open top; falls away under a hat like any headdress)
    hat: () => `<path d="M44 90 Q100 60 156 90" fill="none" stroke="#6b4a3a" stroke-width="3.5" stroke-linecap="round"/>
      ${leaf(52, 76, .8, -50)}${leaf(70, 64, .9, -25)}${leaf(92, 57, .9, -6)}${leaf(114, 60, .9, 16)}${leaf(136, 68, .85, 34)}${leaf(152, 82, .8, 55)}
      <path d="M44 90 Q100 60 156 90" fill="none" stroke="#56704a" stroke-width="1.5" stroke-dasharray="4 4"/>`,
    // Living-wood staff with a sprouting felt leaf at the top
    prop: () => `<path d="M158 104 Q152 140 158 180 Q158 214 154 236" fill="none" stroke="#7a5f36" stroke-width="7" stroke-linecap="round"/>
      <path d="M158 104 Q152 140 158 180" fill="none" stroke="#a07a5f" stroke-width="2" stroke-dasharray="4 6"/>
      <path d="M157 112 Q146 104 146 92" fill="none" stroke="#7a5f36" stroke-width="4" stroke-linecap="round"/>
      ${leaf(146, 84, 1.1, -35)}${leaf(164, 96, .9, 40)}`,
    // Herb satchel with sprig at the hip
    accessory: () => `<rect x="-13" y="-2" width="26" height="20" rx="6" fill="#a9825f" stroke="#7a5a3e" stroke-width="2.5"/>
      <path d="M-13 4 H13" stroke="#7a5a3e" stroke-width="2"/>
      ${leaf(-6, -8, .7, -25)}${leaf(6, -10, .7, 15)}<circle cx="0" cy="10" r="2.5" fill="#e3c27a"/>`,
    subs: {}
  };
})();
