// Race layers: fabric colour, ears, horns, back parts (tail)
(function () {
  const sw = 'stroke-width="3" stroke-linejoin="round"';
  const roundEars = (c) => `<ellipse cx="42" cy="98" rx="10" ry="13" fill="${c.fabric}" stroke="${c.shade}" ${sw}/>
    <ellipse cx="158" cy="98" rx="10" ry="13" fill="${c.fabric}" stroke="${c.shade}" ${sw}/>`;
  const pointEars = (len) => (c) => `<path d="M48 90 L${48 - len} ${90 - len * 0.7} L44 116 Z" fill="${c.fabric}" stroke="${c.shade}" ${sw}/>
    <path d="M152 90 L${152 + len} ${90 - len * 0.7} L156 116 Z" fill="${c.fabric}" stroke="${c.shade}" ${sw}/>
    <path d="M42 100 L${50 - len * 0.6} ${96 - len * 0.5} M158 100 L${150 + len * 0.6} ${96 - len * 0.5}"
      stroke="${c.shade}" stroke-width="2" stroke-dasharray="4 4"/>`;
  window.RACES = {
    human: { name: '人類', fabric: '#f1d3b5', shade: '#c9a283', ears: roundEars, back: () => '' },
    elf: { name: '精靈', fabric: '#f7e6d3', shade: '#cdb090', ears: pointEars(42), back: () => '' },
    tiefling: {
      name: '提夫林', fabric: '#c7a0b6', shade: '#94687f', ears: pointEars(20),
      horns: (c, hat) => `${hat ? `<g fill="#3f2b36" stroke="#b08d57" stroke-width="3">
        <ellipse cx="80" cy="49" rx="13" ry="5"/><ellipse cx="120" cy="49" rx="13" ry="5"/></g>
        <g fill="none" stroke="#f4ead8" stroke-width="1.5" stroke-dasharray="3 3">
        <ellipse cx="80" cy="49" rx="17" ry="7.5"/><ellipse cx="120" cy="49" rx="17" ry="7.5"/></g>` : ''}
        <g fill="#6b4a5a" stroke="#3f2b36" ${sw}>
        <path d="M72 50 Q50 22 70 6 Q66 30 88 48 Z"/><path d="M128 50 Q150 22 130 6 Q134 30 112 48 Z"/></g>
        <path d="M66 36 l8 -4 M62 26 l8 -2 M134 36 l-8 -4 M138 26 l-8 -2" stroke="#b08d57" stroke-width="2"/>`,
      back: (c) => `<path d="M126 208 Q198 222 192 166" fill="none" stroke="${c.shade}" stroke-width="12" stroke-linecap="round"/>
        <path d="M126 208 Q198 222 192 166" fill="none" stroke="${c.fabric}" stroke-width="7" stroke-linecap="round"/>
        <path d="M192 142 L205 166 L192 174 L179 166 Z" fill="#6b4a5a" stroke="#3f2b36" ${sw}/>`
    }
  };
})();
