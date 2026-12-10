// Monk layers: bare-armed wrap gi with open chest, red sash, red headband, cloth-bound fists + staff
(function () {
  const wrap = 'fill="#d9a25a" stroke="#8a6034" stroke-width="3" stroke-linejoin="round"';
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.monk = {
    name: '武僧',
    back: () => '',
    // Gi jacket open at the chest, rope belt with knotted red sash tails, forearm wraps
    outfit: () => `<path d="M68 150 Q100 140 132 150 L132 198 Q100 208 68 198 Z" ${wrap}/>
      <path d="M86 140 L100 190 L114 140 Z" fill="#e9b894" stroke="#b58662" stroke-width="2.5"/>
      <path d="M88 146 L96 178 M112 146 L104 178" stroke="#8a6034" stroke-width="2"/>
      <path d="M70 152 L60 190 M130 152 L140 190" stroke="#8a6034" stroke-width="2" stroke-dasharray="4 4"/>
      <path d="M64 192 Q100 202 136 192" fill="none" stroke="#b0563a" stroke-width="8" stroke-linecap="round"/>
      <path d="M118 196 Q128 206 122 216 Q114 208 118 196 Z" fill="#b0563a" stroke="#7d3c2b" stroke-width="2.5"/>
      <path d="M118 206 q8 10 4 22" fill="none" stroke="#b0563a" stroke-width="4" stroke-linecap="round"/>`,
    // Red headband: a band across the brow line with two tails flying to the right
    hat: () => `<path d="M44 66 Q100 54 154 66 L152 76 Q100 66 46 76 Z" fill="#b0563a" stroke="#7d3c2b" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M48 71 Q100 63 152 71 L151 76 Q100 69 48 76 Z" fill="#c98f8f" stroke-dasharray="4 4"/>
      <path d="M152 68 Q176 60 184 68 Q170 72 158 78 Z" fill="#b0563a" stroke="#7d3c2b" stroke-width="2.5"/>
      <path d="M152 74 Q178 76 186 86 Q170 84 158 84 Z" fill="#b0563a" stroke="#7d3c2b" stroke-width="2.5"/>`,
    // Staff held in a wrapped right fist; left fist raised forward
    prop: () => `<g><path d="M168 96 Q166 170 170 240" fill="none" stroke="#7a5f36" stroke-width="7" stroke-linecap="round"/>
      <path d="M168 110 Q167 170 169 226" fill="none" stroke="#a07a5f" stroke-width="2" stroke-dasharray="4 6"/>
      <rect x="156" y="178" width="28" height="20" rx="9" ${wrap}/>
      <path d="M158 184 H182 M158 192 H182" stroke="#8a6034" stroke-width="1.5" stroke-dasharray="3 3"/>
      <rect x="28" y="182" width="26" height="20" rx="9" ${wrap}/>
      <path d="M30 188 H52 M30 196 H52" stroke="#8a6034" stroke-width="1.5" stroke-dasharray="3 3"/></g>`,
    // Small prayer beads at the hip
    accessory: () => `<g fill="#a8565a" stroke="#7d3c2b" stroke-width="1.5">
      <circle cx="-9" cy="2" r="3.5"/><circle cx="-3" cy="-4" r="3.5"/><circle cx="4" cy="-6" r="3.5"/><circle cx="10" cy="0" r="3.5"/>
      <circle cx="8" cy="8" r="3.5"/><circle cx="0" cy="10" r="3.5"/><circle cx="0" cy="2" r="4" fill="#b08d57"/></g>`,
    subs: {}
  };
})();
