// Extra race fabrics reusing base ear shapes (U1; detailed parts later)
(function () {
  const R = window.RACES;
  const sw = 'stroke-width="3" stroke-linejoin="round"';
  const pointEars = (len) => (c) => `<path d="M48 90 L${48 - len} ${90 - len * 0.7} L44 116 Z" fill="${c.fabric}" stroke="${c.shade}" ${sw}/>
    <path d="M152 90 L${152 + len} ${90 - len * 0.7} L156 116 Z" fill="${c.fabric}" stroke="${c.shade}" ${sw}/>`;
  const like = (base, name, fabric, shade, extra) => ({ ...R[base], name, fabric, shade, ...(extra || {}) });
  R.dwarf = like('human', '矮人', '#e8c4a2', '#b98f6c', {
    // Felt beard under the chin
    beard: (c) => `<path d="M64 138 Q100 176 136 138 Q120 152 100 152 Q80 152 64 138 Z" fill="#a0603e" stroke="#6e3f28" stroke-width="3"/>
      <path d="M76 146 Q100 166 124 146" fill="none" stroke="#e8c08a" stroke-width="1.5" stroke-dasharray="3 3"/>` });
  R.halfling = like('human', '半身人', '#f4d8bb', '#caa283');
  R.gnome = like('elf', '地侏', '#f3dcc8', '#c9a789', { ears: pointEars(22) });
  R['half-elf'] = like('elf', '半精靈', '#f2dcc4', '#c8a888', { ears: pointEars(26) });
  R['half-orc'] = like('human', '半獸人', '#b9c79e', '#879669', {
    beard: () => `<g fill="#f4ead8" stroke="#879669" stroke-width="2">
      <path d="M86 132 l4 -10 l4 10 Z"/><path d="M106 132 l4 -10 l4 10 Z"/></g>` });
  R.dragonborn = like('human', '龍裔', '#8fb7b0', '#5e8a83', {
    ears: (c) => `<g fill="${c.shade}" stroke="#3f6660" ${sw}>
      <path d="M50 76 L30 56 L56 66 Z"/><path d="M150 76 L170 56 L144 66 Z"/></g>`,
    beard: (c) => `<g fill="none" stroke="${c.shade}" stroke-width="2">
      <path d="M58 70 q6 -6 12 0 M130 70 q6 -6 12 0 M90 52 q10 -8 20 0"/></g>` });
  // Chinese / English name lookup for app data
  window.RACE_ALIAS = {
    '人類': 'human', human: 'human', '精靈': 'elf', elf: 'elf', '提夫林': 'tiefling', tiefling: 'tiefling',
    '矮人': 'dwarf', dwarf: 'dwarf', '半身人': 'halfling', halfling: 'halfling', '地侏': 'gnome', gnome: 'gnome',
    '侏儒': 'gnome', '半精靈': 'half-elf', 'half-elf': 'half-elf', '半獸人': 'half-orc', 'half-orc': 'half-orc',
    '龍裔': 'dragonborn', dragonborn: 'dragonborn'
  };
})();
