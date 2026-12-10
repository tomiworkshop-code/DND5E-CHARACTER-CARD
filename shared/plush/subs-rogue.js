// Rogue subclass details: Thief = little coin pouch with a gold spill; Assassin = red headband
// tails tucked at the back-right of the cowl + a small poison vial at the belt. Existing cowl and
// bandit eye-mask are untouched (the mask is the original design).
(function () {
  const S = 'stroke-width="2.5"';
  // Coin pouch drawn tight, a few coins spilling onto the hip (right side)
  const pouch = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-10 -8 Q-22 4 -16 16 Q0 24 16 16 Q22 4 10 -8 Q0 -4 -10 -8 Z" fill="#8a7a5a" stroke="#5f5238" ${S}/>
    <path d="M-10 -8 Q0 -14 10 -8" fill="none" stroke="#5f5238" stroke-width="4" stroke-linecap="round"/>
    <path d="M-6 -4 Q0 8 6 -4" fill="none" stroke="#3b3740" stroke-width="2" stroke-dasharray="2 2"/>
    <circle cx="-14" cy="16" r="5" fill="#e3c27a" stroke="#b08d57" stroke-width="1.8"/>
    <circle cx="14" cy="20" r="4.5" fill="#e3c27a" stroke="#b08d57" stroke-width="1.8"/>
    <circle cx="2" cy="24" r="5" fill="#e3c27a" stroke="#b08d57" stroke-width="1.8"/>
    <path d="M-16 14 V18 M0 23 V27" stroke="#b08d57" stroke-width="1.4"/></g>`;
  // Red headband: a band strip peeking around the right edge of the cowl, with one short tail
  const band = (x, y) => `<g transform="translate(${x} ${y}) scale(0.85)" overflow="visible">
    <path d="M-16 -4 Q-9 -9 -2 -5" fill="none" stroke="#a8323a" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M-16 -4 Q-22 -8 -24 -7 Q-21 -3 -16 -2 Z" fill="#c14a4a" stroke="#6e1f26" stroke-width="1.8"/>
    <path d="M-16 -1 Q-21 2 -23 6 Q-18 5 -15 1 Z" fill="#a8323a" stroke="#6e1f26" stroke-width="1.8"/></g>`;
  // Stoppered poison vial, left hip (below the face zone)
  const vial = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-6 -12 H6 V-4 Q12 2 10 12 Q0 18 -10 12 Q-12 2 -6 -4 Z" fill="#cfe8b4" stroke="#56704a" ${S}/>
    <path d="M-9 6 Q0 10 9 6 Q0 14 -9 6 Z" fill="#7fb04a" stroke="#56704a" stroke-width="1.4"/>
    <rect x="-4" y="-17" width="8" height="6" rx="2" fill="#8a7a5a" stroke="#5f5238" stroke-width="1.8"/>
    <path d="M3 -18 Q8 -26 12 -22" stroke="#b08d57" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M-4 2 Q-2 6 1 2" fill="none" stroke="#f4ead8" stroke-width="1.2"/></g>`;
  window.CLASSES.rogue.subs = Object.assign(window.CLASSES.rogue.subs || {}, {
    thief: { name: '神偷', detail: () => pouch(172, 170) },
    assassin: { name: '刺客', detail: () => band(140, 66) + vial(20, 180) }
  });
})();
