// Druid subclass details: Land = sprouting flowerpot at the feet; Moon = stitched crescent moon
// medallion on the right shoulder. Both avoid the free fish tail / horse body.
(function () {
  const S = 'stroke-width="2.5"';
  const pot = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M0 6 Q-2 -6 0 -14" fill="none" stroke="#56704a" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M0 -6 Q-10 -10 -12 -20 Q-2 -18 0 -6 Z" fill="#8fbf6a" stroke="#56704a" stroke-width="1.8"/>
    <path d="M0 -10 Q10 -16 12 -26 Q2 -22 0 -10 Z" fill="#a6cf86" stroke="#56704a" stroke-width="1.8"/>
    <path d="M0 -16 Q-8 -22 -8 -30 Q2 -26 0 -16 Z" fill="#6f9a4a" stroke="#56704a" stroke-width="1.8"/>
    <path d="M-12 6 H12 L8 22 H-8 Z" fill="#b07f5a" stroke="#7a5a3e" ${S}/>
    <path d="M-13 3 H13 V8 H-13 Z" fill="#c79f7a" stroke="#7a5a3e" stroke-width="2"/>
    <path d="M-6 12 V18 M6 12 V18" stroke="#7a5a3e" stroke-width="1.4" stroke-dasharray="2 3"/></g>`;
  // Crescent: a filled felt moon body (two offset arcs) with stitched craters
  const moon = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-4 -18 Q-22 -14 -22 2 Q-22 18 -4 20 Q-14 8 -14 1 Q-14 -8 -4 -18 Z" fill="#e8dca0" stroke="#b08d57" ${S}/>
    <path d="M4 -16 Q20 -10 20 4 Q20 16 6 20 Q12 12 12 2 Q12 -8 4 -16 Z" fill="#f4ead8" stroke="#c4b494" ${S}/>
    <circle cx="0" cy="-4" r="2" fill="#c4b494"/><circle cx="0" cy="6" r="1.6" fill="#c4b494"/></g>`;
  const moonPatch = (x, y) => `<g transform="translate(${x} ${y})">
    <circle r="14" fill="#7f9a6c" stroke="#56704a" ${S}/>
    <path d="M3 -9 A9 9 0 1 0 3 9 A7 7 0 1 1 3 -9 Z" fill="#f4ead8" stroke="none"/>
    <path d="M-6 10 Q0 14 6 10" fill="none" stroke="#f4ead8" stroke-width="1.4" stroke-dasharray="3 2"/></g>`;
  window.CLASSES.druid.subs = Object.assign(window.CLASSES.druid.subs || {}, {
    land: { name: '大地結社', detail: () => pot(24, 166) },
    moon: { name: '明月結社', detail: () => moon(28, 138) + moonPatch(128, 160) }
  });
})();
