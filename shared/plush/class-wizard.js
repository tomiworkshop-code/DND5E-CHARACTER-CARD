// Wizard layers: patched starry robe, pointed hat, staff with yarn ball
(function () {
  const star = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})"
    d="M0 -6 L1.8 -1.8 L6 0 L1.8 1.8 L0 6 L-1.8 1.8 L-6 0 L-1.8 -1.8 Z" fill="#e3c27a"/>`;
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.wizard = {
    name: '法師',
    back: () => '',
    outfit: () => `<path d="M66 144 Q100 132 134 144 L148 228 Q100 240 52 228 Z" fill="#3f4a6b" stroke="#2c3550" stroke-width="3" stroke-linejoin="round"/>
      <path d="M58 222 Q100 232 142 222" fill="none" stroke="#e3c27a" stroke-width="2" stroke-dasharray="5 5"/>
      <path d="M80 142 L100 166 L120 142" fill="none" stroke="#e3c27a" stroke-width="3"/>
      ${star(84, 188, 1)}${star(118, 204, 0.8)}${star(108, 178, 0.6)}
      <rect x="112" y="150" width="18" height="16" rx="3" fill="#9fb39a" stroke="#6f8569" stroke-width="2"/>
      <path d="M115 153l12 10M127 153l-12 10" stroke="#6f8569" stroke-width="1.5"/>`,
    hat: () => `<path d="M60 52 Q94 14 130 0 Q116 26 140 52 Z" fill="#3f4a6b" stroke="#2c3550" stroke-width="3" stroke-linejoin="round"/>
      <rect x="66" y="40" width="70" height="10" rx="4" fill="#b08d57" transform="rotate(-2 100 45)"/>
      <ellipse cx="100" cy="54" rx="66" ry="12" fill="#3f4a6b" stroke="#2c3550" stroke-width="3"/>
      <ellipse cx="100" cy="54" rx="58" ry="8" fill="none" stroke="#e3c27a" stroke-width="1.5" stroke-dasharray="4 4"/>
      ${star(112, 22, 1.1)}
      <rect x="86" y="20" width="14" height="12" rx="2" fill="#c98f8f" stroke="#a8565a" stroke-width="1.5"/>`,
    prop: () => `<path d="M156 98 L160 236" stroke="#6b4a3a" stroke-width="8" stroke-linecap="round"/>
      <path d="M156 110 L159 226" stroke="#a07a5f" stroke-width="2" stroke-dasharray="4 6"/>
      <circle cx="156" cy="90" r="15" fill="#c98f8f" stroke="#a8565a" stroke-width="3"/>
      <path d="M144 84 Q156 96 168 84 M142 94 Q156 104 170 94 M150 76 Q158 90 154 104"
        fill="none" stroke="#a8565a" stroke-width="2"/>
      <path d="M168 98 Q182 112 174 124" fill="none" stroke="#c98f8f" stroke-width="2.5"/>`,
    // Small spellbook hung at hip
    accessory: () => `<path d="M0 -8 V-2" stroke="#6b4a3a" stroke-width="2"/>
      <rect x="-11" y="-2" width="22" height="26" rx="3" fill="#3f4a6b" stroke="#2c3550" stroke-width="2.5"/>
      <rect x="-11" y="-2" width="5" height="26" fill="#2c3550"/>${star(2, 11, .8)}`
  };
})();
