// Extra race fabrics reusing base ear shapes, plus per-race variants (subrace looks).
// Variants only override fabric/shade/ears/horns/tail/small details — the base silhouette is kept,
// so every subrace reads as a variant of its parent.
(function () {
  const R = window.RACES;
  const P = window.PlushParts;
  const U = window.PlushPartsUtil;
  const sw = U.SW;
  const pointEars = P.pointEars;
  const like = (base, name, fabric, shade, extra) => ({ ...R[base], name, fabric, shade, ...(extra || {}) });

  R.dwarf = like('human', '矮人', '#e8c4a2', '#b98f6c', {
    ears: P.roundEars,
    // Felt beard under the chin
    beard: (c) => `<path d="M64 138 Q100 176 136 138 Q120 152 100 152 Q80 152 64 138 Z" fill="#a0603e" stroke="#6e3f28" stroke-width="3"/>
      <path d="M76 146 Q100 166 124 146" fill="none" stroke="#e8c08a" stroke-width="1.5" stroke-dasharray="3 3"/>` });
  R.halfling = like('human', '半身人', '#f4d8bb', '#caa283', { ears: P.roundEars });
  R.gnome = like('elf', '地侏', '#f3dcc8', '#c9a789', { ears: pointEars(22), hair: P.hairGrass });
  R['half-elf'] = like('elf', '半精靈', '#f2dcc4', '#c8a888', { ears: pointEars(26) });
  R['half-orc'] = like('human', '半獸人', '#b9c79e', '#879669', {
    ears: P.shortPrickEars,
    beard: () => '',
    // Tusks only (the shared snout sits on the base race; half-orc gets tusks + green felt)
    detail: P.tusks,
    mouth: () => `<path d="M88 126 q12 6 24 0" fill="none" stroke="#4a3b35" stroke-width="2.5" stroke-linecap="round"/>` });
  R.dragonborn = like('human', '龍裔', '#8fb7b0', '#5e8a83', {
    horns: P.hornsDragon,
    ears: (c) => `<g fill="${c.shade}" stroke="#3f6660" ${sw}>
      <path d="M50 76 L30 56 L56 66 Z"/><path d="M150 76 L170 56 L144 66 Z"/></g>`,
    detail: (c) => P.scalePatch(c, { y: 150, rows: 4 }) });
  // Dragon heritage variants (colours; silhouettes shared)
  const dragonScale = (f, s) => ({ fabric: f, shade: s, detail: (c) => P.scalePatch(c, { y: 150, rows: 4 }) });
  R.dragonborn.variants = {
    red: Object.assign({ name: '紅龍裔' }, dragonScale('#c98a7a', '#96564a')),
    blue: Object.assign({ name: '藍龍裔' }, dragonScale('#8fa8c9', '#5a7296')),
    green: Object.assign({ name: '綠龍裔' }, dragonScale('#8fbf8f', '#5a8a5a')),
    black: Object.assign({ name: '黑龍裔' }, dragonScale('#8a8a8a', '#4a4a4a')),
    white: Object.assign({ name: '白龍裔' }, dragonScale('#e6e6e0', '#a8a8a0')),
    brass: Object.assign({ name: '黃銅龍裔' }, dragonScale('#c9b47a', '#96824a')),
    bronze: Object.assign({ name: '青銅龍裔' }, dragonScale('#a8a878', '#7a7a4a')),
    copper: Object.assign({ name: '赤銅龍裔' }, dragonScale('#c49a7a', '#8f6a4a')),
    gold: Object.assign({ name: '金龍裔' }, dragonScale('#e3c27a', '#b08d57')),
    silver: Object.assign({ name: '銀龍裔' }, dragonScale('#cfd6da', '#96a0a8'))
  };
  // Chinese / English name lookup for the original 9 (full dataset lives in parts-race-dataset.js)
  window.RACE_ALIAS = Object.assign(window.RACE_ALIAS || {}, {
    '人類': 'human', human: 'human', '精靈': 'elf', elf: 'elf', '提夫林': 'tiefling', tiefling: 'tiefling',
    '矮人': 'dwarf', dwarf: 'dwarf', '半身人': 'halfling', halfling: 'halfling', '地侏': 'gnome', gnome: 'gnome',
    '侏儒': 'gnome', '半精靈': 'half-elf', 'half-elf': 'half-elf', '半獸人': 'half-orc', 'half-orc': 'half-orc',
    '龍裔': 'dragonborn', dragonborn: 'dragonborn'
  });
})();
