// Artificer layers: work apron, brass goggles, big wrench; repair-tool pouch accessory
(function () {
  const brass = 'fill="#b08d57" stroke="#7a5f36" stroke-width="2.5"';
  const wrench = (s) => `<g transform="scale(${s})"><rect x="-3.5" y="-4" width="7" height="34" rx="3" ${brass}/>
    <path d="M-9 -18 Q-10 -6 0 -4 Q10 -6 9 -18 L4 -18 L4 -11 L-4 -11 L-4 -18 Z" ${brass}/></g>`;
  window.CLASSES = window.CLASSES || {};
  window.CLASSES.artificer = {
    name: '奇械師',
    hatCovers: false,
    back: () => '',
    outfit: () => `<path d="M72 146 Q100 138 128 146 L132 214 Q100 222 68 214 Z" fill="#a9825f" stroke="#7a5a3e" stroke-width="3"/>
      <path d="M76 214 L80 150 M124 214 L120 150" stroke="#7a5a3e" stroke-width="1.5" stroke-dasharray="4 4"/>
      <rect x="84" y="172" width="32" height="22" rx="4" fill="#c79f7a" stroke="#7a5a3e" stroke-width="2.5"/>
      <path d="M88 172 V194 M112 172 V194" stroke="#7a5a3e" stroke-width="1.5" stroke-dasharray="3 3"/>`,
    hat: () => `<path d="M42 74 Q100 50 158 74" fill="none" stroke="#6b4a3a" stroke-width="9" stroke-linecap="round"/>
      <g fill="#9ec3c9" stroke="#7a5f36" stroke-width="4"><circle cx="82" cy="62" r="12"/><circle cx="118" cy="62" r="12"/></g>
      <path d="M94 62 H106" stroke="#7a5f36" stroke-width="4"/>
      <g fill="#fff" opacity=".7"><circle cx="78" cy="58" r="3"/><circle cx="114" cy="58" r="3"/></g>`,
    prop: () => `<g transform="translate(158 168) rotate(20)">${wrench(1.5)}</g>`,
    // Hip pouch with wrench + screwdriver
    accessory: () => `<g><g transform="translate(-5 -6) rotate(-12)">${wrench(.7)}</g>
      <g transform="translate(7 -10) rotate(14)"><rect x="-2" y="-14" width="4" height="14" fill="#c9ced3" stroke="#7e878f" stroke-width="1.5"/>
      <rect x="-4.5" y="-2" width="9" height="12" rx="3" fill="#c98f8f" stroke="#a8565a" stroke-width="2"/></g>
      <rect x="-14" y="0" width="28" height="22" rx="6" fill="#a9825f" stroke="#7a5a3e" stroke-width="2.5"/>
      <path d="M-14 7 H14" stroke="#7a5a3e" stroke-width="2"/><circle cx="0" cy="7" r="3" fill="#b08d57"/>
      <path d="M-10 18 H10" stroke="#f4ead8" stroke-width="1.5" stroke-dasharray="3 3"/></g>`
  };
})();
