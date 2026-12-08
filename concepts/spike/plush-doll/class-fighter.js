// Fighter layers: cape, tin armour, open helmet, button shield + felt sword
(function () {
  const tin = 'fill="#b9c0c6" stroke="#7e878f" stroke-width="3" stroke-linejoin="round"';
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.fighter = {
    name: '戰士',
    back: () => `<path d="M66 146 Q100 136 134 146 L150 234 Q100 246 50 234 Z" fill="#a8565a" stroke="#7d3f42" stroke-width="3"/>
      <path d="M58 228 Q100 238 142 228" fill="none" stroke="#f4ead8" stroke-width="2" stroke-dasharray="5 5"/>`,
    outfit: () => `<path d="M68 150 Q100 136 132 150 L130 202 Q100 214 70 202 Z" ${tin}/>
      <path d="M100 146 V208" stroke="#7e878f" stroke-width="2"/>
      <g fill="#e6e9ec"><circle cx="78" cy="160" r="3"/><circle cx="122" cy="160" r="3"/>
      <circle cx="80" cy="192" r="3"/><circle cx="120" cy="192" r="3"/></g>
      <rect x="66" y="200" width="68" height="11" rx="5" fill="#6b4a3a"/>
      <rect x="93" y="198" width="14" height="15" rx="3" fill="#b08d57"/>`,
    hat: (r) => `<path d="M41 94 C41 56 68 31 100 31 C132 31 159 56 159 94 L154 101 Q100 80 46 101 Z" ${tin}/>
      <path d="M50 90 Q100 68 150 90" fill="none" stroke="#7e878f" stroke-width="2" stroke-dasharray="5 5"/>
      ${r && r.horns ? '' : `<path d="M100 32 Q94 10 116 4 Q108 18 112 32 Z" fill="#c98f8f" stroke="#a8565a" stroke-width="2"/>`}`,
    prop: () => `<g><circle cx="42" cy="188" r="27" fill="#9fb39a" stroke="#6f8569" stroke-width="3"/>
      <circle cx="42" cy="188" r="20" fill="none" stroke="#f4ead8" stroke-width="2" stroke-dasharray="4 4"/>
      <circle cx="42" cy="188" r="10" fill="#b08d57"/>
      <g fill="#6b4a3a"><circle cx="38" cy="184" r="2"/><circle cx="46" cy="184" r="2"/>
      <circle cx="38" cy="192" r="2"/><circle cx="46" cy="192" r="2"/></g></g>
      <g transform="rotate(20 153 196)">
      <rect x="147" y="112" width="12" height="74" rx="5" fill="#e6e9ec" stroke="#7e878f" stroke-width="3"/>
      <path d="M153 120 V178" stroke="#7e878f" stroke-width="1.5" stroke-dasharray="4 4"/>
      <rect x="136" y="184" width="34" height="9" rx="4" fill="#b08d57"/>
      <rect x="148" y="192" width="10" height="20" rx="4" fill="#6b4a3a"/></g>`,
    // Mini button shield worn at hip
    accessory: () => `<circle r="12" fill="#9fb39a" stroke="#6f8569" stroke-width="2.5"/>
      <circle r="5" fill="#b08d57"/><circle r="8.5" fill="none" stroke="#f4ead8" stroke-width="1.5" stroke-dasharray="3 3"/>`
  };
})();
