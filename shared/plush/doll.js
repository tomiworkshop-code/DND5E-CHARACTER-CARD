// Compose plush doll SVG: race body + class outfit, ordered layers
(function () {
  const sw = 'stroke-width="3"';
  // Bun head: round dome, softly rounded flatter chin
  const HEAD = 'M40 118 C40 62 70 36 100 36 C130 36 160 62 160 118 C160 140 134 154 100 154 C66 154 40 140 40 118 Z';
  window.DOLL_HEAD = HEAD;
  // Lower silhouette: default felt hip shadow; special bodies (mermaid/centaur/serpent) supply their own.
  // Body: default felt legs + hip shadow; races with `lower` (merfolk/centaur/naga) replace the
  // lower silhouette but keep the same torso, arms and layer order, so class outfits still fit.
  function torso(r) {
    const f = `fill="${r.fabric}" stroke="${r.shade}" ${sw}`;
    // Subrace colour-set parts (`own`) paint this same torso in their own colours: two-tone felt
    // bands (shifter legs, dragonfolk metal) that keep the one-torso silhouette. No-ops otherwise.
    const own = typeof r.own === 'function' ? String(r.own(r) || '') : '';
    // Race may replace the lower silhouette (trainer/fish tail/horse body/serpent). `legs` is an
    // explicit override; otherwise a `lower` replaces the default legs+shoes entirely (never stacked).
    const lower = typeof r.legs === 'function' ? r.legs(r)
      : typeof r.lower === 'function' ? r.lower(r)
      : window.PlushParts.defaultLegs(r);
    // Halfling feet (bare / hairy) sit over the default felt shoes; omitted races draw nothing.
    const feet = typeof r.feet === 'function' ? String(r.feet(r) || '') : '';
    return `${lower}${feet}
      <ellipse cx="56" cy="172" rx="14" ry="26" transform="rotate(18 56 172)" ${f}/>
      <ellipse cx="144" cy="172" rx="14" ry="26" transform="rotate(-18 144 172)" ${f}/>
      <rect x="64" y="138" width="72" height="80" rx="30" ${f}/>${own}`;
  }
  window.DOLL_TORSO = torso;
  function head(r) {
    const s = r.shade, p = 'transform="rotate(12 130 61)"';
    return `<path d="${HEAD}" fill="${r.fabric}" stroke="${s}" ${sw}/>
      <path d="${HEAD}" transform="translate(100 98) scale(.88) translate(-100 -98)" fill="none" stroke="${s}" stroke-width="2" stroke-dasharray="5 5"/>
      ${r.plainHead ? '' : `<rect x="120" y="52" width="20" height="18" rx="3" fill="${r.patchFill || '#e9c9a6'}" stroke="${s}" stroke-width="2" ${p}/>
      <path d="M124 56l12 10M136 56l-12 10" stroke="${s}" stroke-width="2" ${p}/>`}`;
  }
  function face(r) {
    const eyeCol = (r && r.eye) || '#3f4a6b';
    const eye = (x) => `<circle cx="${x}" cy="102" r="9" fill="${eyeCol}"/>
      <g fill="#f4ead8"><circle cx="${x - 3}" cy="99" r="1.6"/><circle cx="${x + 3}" cy="99" r="1.6"/>
      <circle cx="${x - 3}" cy="105" r="1.6"/><circle cx="${x + 3}" cy="105" r="1.6"/></g>`;
    const mouth = (r && r.mouth) ? r.mouth() :
      `<path d="M90 122q5 6 10 0q5 6 10 0" fill="none" stroke="#4a3b35" stroke-width="2.5" stroke-linecap="round"/>`;
    const feats = (r && r.face) ? r.face(r) : '';
    return eye(78) + eye(122) +
      `<ellipse cx="66" cy="120" rx="9" ry="5" fill="${(r && r.blush) || '#c98f8f'}" opacity=".5"/>
      <ellipse cx="134" cy="120" rx="9" ry="5" fill="${(r && r.blush) || '#c98f8f'}" opacity=".5"/>` + feats + mouth;
  }
  // Main look = highest level (tie: first listed); others add hip accessories (max 2)
  function pickLook(classes) {
    const list = classes.map((c, i) => ({ ...c, i })).filter((c) => window.CLASSES[c.id]);
    list.sort((a, b) => (b.level || 1) - (a.level || 1) || a.i - b.i);
    return { main: list[0], extras: list.slice(1, 3) };
  }
  window.pickLook = pickLook;
  const HIPS = ['translate(128 206)', 'translate(72 206)'];
  // A race `back` is either a function taking the colour set (`back: P.wingsFeather`) or a
  // thunk returning a part function (`back: (c) => P.halo(c) + ...`). Normalise both.
  function backOf(r) {
    if (!r || typeof r.back !== 'function') return '';
    const out = r.back(r);
    return typeof out === 'string' ? out : '';
  }
  // Resolve a race+variant into a flat render-ready look (base race merged with variant overrides)
  function lookFor(raceId, variant) {
    const base = window.RACES[raceId] || window.RACES.human;
    const v = variant && base.variants ? base.variants[variant] : null;
    const look = v ? Object.assign({}, base, v) : base;
    // Flatten thunk-style `back` into the 1-arg form so variants can override it uniformly
    if (typeof look.back === 'function' && look.back.length === 0) {
      const part = look.back();
      look.back = typeof part === 'function' ? part : (() => (typeof part === 'string' ? part : ''));
    }
    if (typeof look.back !== 'function') look.back = () => '';
    // Subrace identity parts read the RENDERED look (own colours, own horns) at call time:
    // orn = headdress drawn after beard (before hat and horns); mark = big dragonmark chest patch;
    // hair = lighter fringe/hair piece, drawn right after the head and hidden under a hat.
    const C = (f) => { const x = typeof f === 'function' ? f(look) : f; return typeof x === 'string' ? x : ''; };
    for (const k of ['detail', 'orn', 'mark', 'hair']) if (typeof look[k] === 'function') { const f = look[k]; look[k] = () => C(f); }
    for (const k of ['own', 'feet']) if (typeof look[k] === 'function') { const f = look[k]; look[k] = () => C(f); }
    if (typeof look.horns === 'function') { const f = look.horns; look.horns = (c, hat) => C((l) => f(l, hat)); }
    if (typeof look.tail === 'function') { const f = look.tail; look.tail = () => C(f); }
    return look;
  }
  window.raceLook = lookFor;
  // Layer order: back > body > outfit > accessories > ears > head > face > beard > hat > horns > prop > detail
  window.renderDoll = function (raceId, build, variant) {
    const classes = typeof build === 'string' ? [{ id: build, level: 1 }] : (Array.isArray(build) ? build : []);
    const { main, extras } = pickLook(classes && classes.length ? classes : [{ id: 'adventurer' }]);
    const r = lookFor(raceId, variant), c = window.CLASSES[main.id];
    const sub = c.subs && main.sub ? c.subs[main.sub] : null;
    const acc = extras.map((e, k) => `<g class="acc" transform="${HIPS[k]}">${window.CLASSES[e.id].accessory(r)}</g>`);
    const hat = c.hat(r), covered = !!hat && c.hatCovers !== false;
    // Under a hat, hair/headdress (`orn`) is dropped: only horns may pierce the cap. The look gets
    // `cap:true` so cap-aware parts can react at render time.
    const look = covered ? Object.assign({}, r, { cap: true }) : r;
    const layers = [backOf(r), r.tail ? r.tail(r) : '', c.back(r), torso(r), `<g class="outfit">${c.outfit(r)}</g>`, ...acc, r.ears(r), head(r), typeof r.hair === 'function' && !covered ? r.hair(r) : '', face(r),
      r.beard ? r.beard(r) : '',
      hat, typeof r.horns === 'function' ? r.horns(look, covered) : '', c.prop(r), sub ? sub.detail(r) : '',
      typeof r.orn === 'function' && !covered ? r.orn(look) : '', typeof r.detail === 'function' ? r.detail(r) : '',
      typeof r.mark === 'function' ? r.mark(r) : ''];
    const label = classes.map((x) => window.CLASSES[x.id].name + (x.level ? x.level : '')).join('＋');
    return `<svg viewBox="-10 -6 220 262" role="img" aria-label="${r.name}${label}布偶">${layers.join('')}</svg>`;
  };
})();
