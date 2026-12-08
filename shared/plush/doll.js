// Compose plush doll SVG: race body + class outfit, ordered layers
(function () {
  const sw = 'stroke-width="3"';
  // Bun head: round dome, softly rounded flatter chin
  const HEAD = 'M40 118 C40 62 70 36 100 36 C130 36 160 62 160 118 C160 140 134 154 100 154 C66 154 40 140 40 118 Z';
  window.DOLL_HEAD = HEAD;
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
    return `<path d="${HEAD}" fill="${r.fabric}" stroke="${s}" ${sw}/>
      <path d="${HEAD}" transform="translate(100 98) scale(.88) translate(-100 -98)" fill="none" stroke="${s}" stroke-width="2" stroke-dasharray="5 5"/>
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
  // Main look = highest level (tie: first listed); others add hip accessories (max 2)
  function pickLook(classes) {
    const list = classes.map((c, i) => ({ ...c, i })).filter((c) => window.CLASSES[c.id]);
    list.sort((a, b) => (b.level || 1) - (a.level || 1) || a.i - b.i);
    return { main: list[0], extras: list.slice(1, 3) };
  }
  window.pickLook = pickLook;
  const HIPS = ['translate(128 206)', 'translate(72 206)'];
  // Layer order: back > body > outfit > accessories > ears > head > face > hat > horns > prop > detail
  window.renderDoll = function (raceId, build) {
    const classes = typeof build === 'string' ? [{ id: build, level: 1 }] : build;
    const { main, extras } = pickLook(classes.length ? classes : [{ id: 'adventurer' }]);
    const r = window.RACES[raceId] || window.RACES.human, c = window.CLASSES[main.id];
    const sub = c.subs && main.sub ? c.subs[main.sub] : null;
    const acc = extras.map((e, k) => `<g class="acc" transform="${HIPS[k]}">${window.CLASSES[e.id].accessory(r)}</g>`);
    const hat = c.hat(r), covered = !!hat && c.hatCovers !== false;
    const layers = [r.back(r), c.back(r), body(r), c.outfit(r), ...acc, r.ears(r), head(r), face(), r.beard ? r.beard(r) : '',
      hat, r.horns ? r.horns(r, covered) : '', c.prop(r), sub ? sub.detail(r) : ''];
    const label = classes.map((x) => window.CLASSES[x.id].name + (x.level ? x.level : '')).join('＋');
    return `<svg viewBox="-10 -6 220 262" role="img" aria-label="${r.name}${label}布偶">${layers.join('')}</svg>`;
  };
})();
