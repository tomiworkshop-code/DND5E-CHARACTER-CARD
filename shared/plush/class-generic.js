// Interim felt tunic for classes without bespoke layers (colour-coded)
(function () {
  window.CLASSES = window.CLASSES || {};
  const LOOK = {
    barbarian: ['野蠻人', '#a0603e', '#6e3f28'], bard: ['吟遊詩人', '#c98f8f', '#9c6565'],
    cleric: ['牧師', '#e8dcc0', '#b0a07c'], druid: ['德魯伊', '#7f9a6c', '#56704a'],
    monk: ['武僧', '#d9a25a', '#a6763a'], paladin: ['聖武士', '#d8d2c0', '#a69e86'],
    ranger: ['遊俠', '#6f8569', '#4c5f48'], sorcerer: ['術士', '#b0566a', '#7d3c4c'],
    warlock: ['邪術師', '#5b436f', '#3c2f49'], adventurer: ['冒險者', '#b9a48a', '#8a7666']
  };
  const tunic = (f, s) => `<path d="M68 148 Q100 136 132 148 L134 212 Q100 222 66 212 Z" fill="${f}" stroke="${s}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M74 206 Q100 214 126 206" fill="none" stroke="#f4ead8" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M84 146 Q100 160 116 146" fill="none" stroke="${s}" stroke-width="3"/>
    <rect x="66" y="190" width="68" height="9" rx="4" fill="${s}"/><circle cx="100" cy="194" r="5" fill="#b08d57"/>`;
  Object.entries(LOOK).forEach(([id, [name, f, s]]) => {
    if (window.CLASSES[id]) return;
    window.CLASSES[id] = {
      name, generic: true,
      back: () => '',
      outfit: () => tunic(f, s),
      hat: () => '',
      prop: () => '',
      // Small felt pouch in class colour
      accessory: () => `<rect x="-10" y="-8" width="20" height="18" rx="6" fill="${f}" stroke="${s}" stroke-width="2.5"/>
        <path d="M-10 -2 H10" stroke="${s}" stroke-width="2"/><circle cy="2" r="2.5" fill="#b08d57"/>`
    };
  });
})();
