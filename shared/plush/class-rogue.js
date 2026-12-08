// Rogue layers: leather vest, soft cowl, bandit mask, felt dagger; subclass details
(function () {
  const lea = 'fill="#5a5560" stroke="#3b3740" stroke-width="3" stroke-linejoin="round"';
  const dagger = `<path d="M0 -26 L6 -6 L0 2 L-6 -6 Z" fill="#e6e9ec" stroke="#7e878f" stroke-width="2.5"/>
    <rect x="-9" y="1" width="18" height="6" rx="3" fill="#b08d57"/>
    <rect x="-3.5" y="6" width="7" height="13" rx="3" fill="#6b4a3a"/>`;
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.rogue = {
    name: '盜賊',
    back: () => `<path d="M70 140 Q100 132 130 140 L138 206 Q100 214 62 206 Z" fill="#7a6a8f" stroke="#564a68" stroke-width="3"/>`,
    outfit: () => `<path d="M68 148 Q100 136 132 148 L130 204 Q100 214 70 204 Z" ${lea}/>
      <path d="M78 146 L122 200 M122 146 L78 200" stroke="#3b3740" stroke-width="5"/>
      <path d="M78 146 L122 200" stroke="#8a7a6a" stroke-width="2" stroke-dasharray="4 4"/>
      <rect x="66" y="198" width="68" height="10" rx="5" fill="#3b3740"/>
      <circle cx="100" cy="173" r="5" fill="#b08d57"/>`,
    hat: () => `<path d="M38 102 C38 50 68 27 100 27 C132 27 162 50 162 102 Q100 72 38 102 Z" ${lea}/>
      <path d="M48 96 Q100 70 152 96" fill="none" stroke="#8a7a6a" stroke-width="2" stroke-dasharray="5 5"/>
      <path d="M150 54 Q178 58 182 92 Q168 78 154 76 Z" ${lea}/>
      <path fill-rule="evenodd" fill="#3b3740" d="M56 94 H144 Q150 102 144 112 H56 Q50 102 56 94 Z
        M66 102 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 Z M110 102 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 Z"/>`,
    prop: () => `<g transform="translate(156 186) rotate(-24)">${dagger}</g>`,
    accessory: () => `<g transform="rotate(-18) scale(.75)"><rect x="-8" y="-6" width="16" height="26" rx="5"
      fill="#3b3740"/>${dagger}</g>`,
    subs: {
      'arcane-trickster': {
        name: '詭術師',
        // Floating stitched mage hand
        detail: () => `<g opacity=".82" transform="translate(16 136) rotate(-14)">
          <ellipse cx="-12" cy="4" rx="5" ry="8" transform="rotate(-30 -12 4)" fill="#cfeee6" stroke="#5f9e94" stroke-width="2.5"/>
          <path d="M-10 18 V-6 Q-10 -18 0 -18 Q10 -18 10 -6 V18 Q10 22 0 22 Q-10 22 -10 18 Z" fill="#cfeee6" stroke="#5f9e94" stroke-width="2.5"/>
          <path d="M-8 12 Q0 16 8 12" fill="none" stroke="#5f9e94" stroke-width="1.5" stroke-dasharray="3 3"/></g>
          <path transform="translate(32 106) scale(.9)" d="M0 -6 L1.8 -1.8 L6 0 L1.8 1.8 L0 6 L-1.8 1.8 L-6 0 L-1.8 -1.8 Z" fill="#e3c27a"/>`
      }
    }
  };
})();
