// Sorcerer subclass details: Draconic = dragon-scale cheek patches + a small folded wing;
// Wild Magic = a rainbow spiral of felt sparks. Face/eyes untouched; wing sits on the right.
(function () {
  const S = 'stroke-width="2.5"';
  // Scale patch: three overlapping felt tiles, outer cheek only (x 146-176, below the eye line)
  const scales = (x, y, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)">
    <path d="M0 12 Q-6 4 0 -2 Q6 4 0 12 Z" fill="#a86a4f" stroke="#6e3f2a" stroke-width="1.8"/>
    <path d="M8 8 Q2 0 8 -6 Q14 0 8 8 Z" fill="#c98f6a" stroke="#6e3f2a" stroke-width="1.8"/>
    <path d="M-2 2 Q-8 -6 -2 -12 Q4 -6 -2 2 Z" fill="#c98f6a" stroke="#6e3f2a" stroke-width="1.8"/>
    <path d="M6 18 Q0 10 6 4 Q12 10 6 18 Z" fill="#e0b48a" stroke="#6e3f2a" stroke-width="1.8"/></g>`;
  // Small dragon wing (felt bat-wing panel) behind the right shoulder
  const wing = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M0 18 Q10 -6 30 -16 Q26 -6 28 2 Q18 0 20 10 Q10 8 8 20 Z" fill="#8a4f5f" stroke="#54262f" stroke-width="2.6"/>
    <path d="M2 14 Q12 -2 26 -12 M6 14 Q12 4 16 2 M8 14 Q12 8 14 10" fill="none" stroke="#e3c27a" stroke-width="1.4"/>
    <circle cx="0" cy="18" r="3" fill="#c98f6a" stroke="#6e3f2a" stroke-width="1.5"/></g>`;
  // Rainbow spiral: a felt coil with coloured segments and outer sparkles
  const spiral = (x, y) => `<g transform="translate(${x} ${y})">
    <circle r="21" fill="#f4ead8" stroke="#c4b494" ${S}/>
    <path d="M0 0 Q4 -12 14 -6 Q22 2 12 12 Q0 20 -10 10 Q-16 0 -8 -8" fill="none" stroke="#e07a6a" stroke-width="4" stroke-linecap="round"/>
    <path d="M-8 -8 Q0 -14 10 -12" fill="none" stroke="#e3c27a" stroke-width="4" stroke-linecap="round"/>
    <path d="M-16 0 Q-18 8 -12 14" fill="none" stroke="#8fbf6a" stroke-width="4" stroke-linecap="round"/>
    <path d="M-8 16 Q0 20 8 18" fill="none" stroke="#9ec3c9" stroke-width="4" stroke-linecap="round"/>
    <g fill="#c98fd0" stroke="#7a4f8a" stroke-width="1.2">
      <path d="M24 -14 L26 -9 L31 -7 L26 -5 L24 0 L22 -5 L17 -7 L22 -9 Z"/>
      <path d="M-24 12 L-23 16 L-19 17 L-23 18 L-24 22 L-25 18 L-29 17 L-25 16 Z"/></g></g>`;
  window.CLASSES.sorcerer.subs = Object.assign(window.CLASSES.sorcerer.subs || {}, {
    draconic: { name: '龍族血脈', detail: () => scales(151, 123, false) + wing(160, 62) },
    'wild-magic': { name: '狂野魔法', detail: () => spiral(27, 142) }
  });
})();
