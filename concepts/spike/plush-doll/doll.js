// Compose plush doll SVG: race body + class outfit, ordered layers
(function () {
  const sw = 'stroke-width="3"';
  function body(r) {
    const f = `fill="${r.fabric}" stroke="${r.shade}" ${sw}`;
    return `<ellipse cx="100" cy="244" rx="64" ry="8" fill="rgba(74,59,53,.15)"/>
      <ellipse cx="82" cy="224" rx="17" ry="14" ${f}/><ellipse cx="118" cy="224" rx="17" ry="14" ${f}/>
      <ellipse cx="56" cy="172" rx="14" ry="26" transform="rotate(18 56 172)" ${f}/>
      <ellipse cx="144" cy="172" rx="14" ry="26" transform="rotate(-18 144 172)" ${f}/>
      <rect x="64" y="138" width="72" height="80" rx="30" ${f}/>`;
  }
  function head(r) {
    const s = r.shade, p = 'transform="rotate(12 130 61)"';
    return `<path d="M40 126 C40 64 70 36 100 36 C130 36 160 64 160 126 C160 146 144 151 100 151 C56 151 40 146 40 126 Z" fill="${r.fabric}" stroke="${s}" ${sw}/>
      <path d="M40 126 C40 64 70 36 100 36 C130 36 160 64 160 126 C160 146 144 151 100 151 C56 151 40 146 40 126 Z" transform="translate(100 98) scale(.88) translate(-100 -98)" fill="none" stroke="${s}" stroke-width="2" stroke-dasharray="5 5"/>
      <rect x="120" y="52" width="20" height="18" rx="3" fill="#e9c9a6" stroke="${s}" stroke-width="2" ${p}/>
      <path d="M124 56l12 10M136 56l-12 10" stroke="${s}" stroke-width="2" ${p}/>`;
  }
  function face() {
    const eye = (x) => `<circle cx="${x}" cy="102" r="9" fill="#3f4a6b"/>
      <g fill="#f4ead8"><circle cx="${x - 3}" cy="99" r="1.6"/><circle cx="${x + 3}" cy="99" r="1.6"/>
      <circle cx="${x - 3}" cy="105" r="1.6"/><circle cx="${x + 3}" cy="105" r="1.6"/></g>`;
    return eye(78) + eye(122) +
      `<ellipse cx="66" cy="120" rx="9" ry="5" fill="#c98f8f" opacity=".5"/>
      <ellipse cx="134" cy="120" rx="9" ry="5" fill="#c98f8f" opacity=".5"/>
      <path d="M90 122q5 6 10 0q5 6 10 0" fill="none" stroke="#4a3b35" stroke-width="2.5" stroke-linecap="round"/>`;
  }
  // Layer order: back parts > body > outfit > ears > head > face > hat > horns > prop
  window.renderDoll = function (raceId, clsId) {
    const r = window.RACES[raceId], c = window.CLASSES[clsId];
    const layers = [r.back(r), c.back(r), body(r), c.outfit(r), r.ears(r), head(r), face(),
      c.hat(r), r.horns ? r.horns(r, !!c.hat(r)) : '', c.prop(r)];
    return `<svg viewBox="-10 -6 220 262" role="img" aria-label="${r.name}${c.name}布偶">${layers.join('')}</svg>`;
  };
})();
