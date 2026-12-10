// Barbarian layers: bare chest + fur mantle, horned pelt cloak, twin belt straps, great axe
(function () {
  const fur = 'fill="#b08d70" stroke="#7a5a3e" stroke-width="3" stroke-linejoin="round"';
  const skin = 'fill="#e9b894" stroke="#b58662" stroke-width="3" stroke-linejoin="round"';
  // Ragged fur edging: a chain of scallops along a horizontal span.
  const furEdge = (x0, x1, y, h) => {
    let d = `M${x0} ${y}`;
    for (let x = x0; x < x1; x += 10) d += ` q5 ${h} 10 0`;
    return d;
  };
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.barbarian = {
    name: '野蠻人',
    hatCovers: false,
    // Pelt cloak: broad shoulders, scalloped fur hem, hanging bone tusk
    back: () => `<path d="M62 146 Q100 132 138 146 L158 212 Q130 226 100 222 Q70 226 42 212 Z" ${fur}/>
      <path d="${furEdge(46, 150, 208, 12)}" fill="none" stroke="#7a5a3e" stroke-width="2"/>
      <path d="M52 168 Q100 156 148 168" fill="none" stroke="#f4ead8" stroke-width="2" stroke-dasharray="5 5"/>
      <path d="M138 196 Q148 188 156 198 Q148 210 138 204 Z" fill="#f4ead8" stroke="#a89a7a" stroke-width="2"/>`,
    // Muscled bare torso: felt skin with chest shading, fur mantle and crossed leather straps
    outfit: () => `<path d="M70 150 Q100 140 130 150 L132 196 Q100 206 68 196 Z" ${skin}/>
      <path d="M84 160 Q92 174 84 188 M116 160 Q108 174 116 188" fill="none" stroke="#b58662" stroke-width="2.5"/>
      <path d="M74 170 Q100 162 126 170" fill="none" stroke="#b58662" stroke-width="2"/>
      <path d="M64 146 Q100 132 136 146 L138 164 Q100 150 62 164 Z" ${fur}/>
      <path d="${furEdge(64, 136, 162, 8)}" fill="none" stroke="#7a5a3e" stroke-width="2"/>
      <path d="M76 158 L122 196 M124 158 L78 196" stroke="#5f4530" stroke-width="6" stroke-linecap="round"/>
      <rect x="66" y="192" width="68" height="10" rx="5" fill="#5f4530"/>
      <circle cx="100" cy="197" r="5" fill="#b08d57"/>`,
    hat: () => '',
    // Double-bladed great axe leaning at the right hip
    prop: () => `<path d="M160 128 L152 234" stroke="#6b4a3a" stroke-width="7" stroke-linecap="round"/>
      <path d="M161 134 L154 226" stroke="#a07a5f" stroke-width="2" stroke-dasharray="4 6"/>
      <path d="M163 132 Q192 112 198 144 Q176 138 165 146 Z" fill="#b9c0c6" stroke="#7e878f" stroke-width="3"/>
      <path d="M157 132 Q128 112 122 144 Q144 138 155 146 Z" fill="#b9c0c6" stroke="#7e878f" stroke-width="3"/>
      <path d="M168 130 L150 130" stroke="#6b4a3a" stroke-width="8" stroke-linecap="round"/>`,
    // Spiked arm band worn at the hip
    accessory: () => `<path d="M-13 -4 Q0 -12 13 -4 L13 4 Q0 12 -13 4 Z" fill="#e9b894" stroke="#b58662" stroke-width="2.5"/>
      <path d="M-8 -8 L-11 -16 M0 -10 V-18 M8 -8 L11 -16" stroke="#b9c0c6" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M-13 0 Q0 6 13 0" fill="none" stroke="#5f4530" stroke-width="2" stroke-dasharray="3 3"/>`,
    subs: {}
  };
})();
