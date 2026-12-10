// Wizard subclass details (A–H): each school gets a distinct felt emblem or a tiny companion.
// Abjuration = dome shield ward; Conjuration = little portal ring with a stepping sprite;
// Divination = crystal ball on a stand; Enchantment = spiral heart; Evocation = felt fireball.
(function () {
  const S = 'stroke-width="2.5"';
  // Dome ward: a translucent stitched dome bubble over the left hip with a rim stud
  const dome = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-20 8 Q-22 -20 0 -24 Q22 -20 20 8 Q0 14 -20 8 Z" fill="#cfe6ec" fill-opacity=".6" stroke="#5f9e94" ${S}/>
    <path d="M-14 2 Q-14 -14 0 -18 Q14 -14 14 2" fill="none" stroke="#8ab8c0" stroke-width="1.5" stroke-dasharray="4 3"/>
    <path d="M-20 8 Q0 16 20 8" fill="none" stroke="#5f9e94" stroke-width="3"/>
    <circle cx="0" cy="-6" r="4" fill="#9ec3c9" stroke="#4a7f86" stroke-width="1.6"/></g>`;
  // Portal: felt ring with swirl inside + a tiny stepping sprite at its foot
  const portal = (x, y) => `<g transform="translate(${x} ${y})">
    <ellipse rx="17" ry="22" fill="#b88fc8" stroke="#6f4f8a" ${S}/>
    <ellipse rx="10" ry="15" fill="#3c2f49" stroke="#241b2e" stroke-width="2"/>
    <path d="M0 -10 Q8 -2 0 6 Q-7 0 0 -10 Z" fill="#cfe6ec" stroke="#6f9ea8" stroke-width="1.6"/>
    <circle cx="0" cy="30" r="4" fill="#e3c27a" stroke="#b08d57" stroke-width="1.5"/>
    <path d="M-3 31 L-5 36 M3 31 L5 36" stroke="#b08d57" stroke-width="1.4"/></g>`;
  // Crystal ball: clear glass sphere with a stitched star glint on a small felt stand
  const ball = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-12 14 H12 L8 22 H-8 Z" fill="#b08d57" stroke="#7a5f36" ${S}/>
    <circle r="16" fill="#dbe9ef" fill-opacity=".85" stroke="#6f8f9a" ${S}/>
    <path d="M-12 6 Q-10 -12 6 -13" fill="none" stroke="#f4ead8" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M2 -4 L3.4 -0.6 L7 1 L3.4 2.6 L2 6 L0.6 2.6 L-3 1 L0.6 -0.6 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="1"/>
    <path d="M-6 8 Q0 11 6 8" fill="none" stroke="#8ab8c0" stroke-width="1.4" stroke-dasharray="2 2"/></g>`;
  // Enchantment: felt heart coiled by a spiral line
  const heart = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M0 16 C-22 2 -26 -12 -14 -17 C-6 -20 0 -14 0 -8 C0 -14 6 -20 14 -17 C26 -12 22 2 0 16 Z"
      fill="#e8a8c0" stroke="#a8566a" ${S}/>
    <path d="M0 10 Q6 4 0 -1 Q-6 -6 -2 -11 Q4 -15 8 -9 Q12 -3 6 2" fill="none" stroke="#a8566a" stroke-width="1.6" stroke-dasharray="3 2"/>
    <circle cx="-14" cy="-14" r="2" fill="#f4ead8"/></g>`;
  // Evocation: felt fireball with a stitched swirl and two sparks
  const fire = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M0 -22 Q14 -8 14 4 Q14 18 0 20 Q-14 18 -14 4 Q-14 -6 -6 -12 Q-4 -2 2 -4 Q6 -10 0 -22 Z"
      fill="#e08a5a" stroke="#a8562a" ${S}/>
    <path d="M0 -6 Q7 2 4 10 Q0 16 -5 10 Q-9 4 -2 0" fill="#e3c27a" stroke="#b08d57" stroke-width="1.6"/>
    <circle cx="16" cy="-14" r="2.6" fill="#e3c27a" stroke="#b08d57" stroke-width="1.2"/>
    <circle cx="-16" cy="-8" r="2" fill="#e3c27a" stroke="#b08d57" stroke-width="1.2"/></g>`;
  window.CLASSES.wizard.subs = Object.assign(window.CLASSES.wizard.subs || {}, {
    abjuration: { name: '防護學派', detail: () => dome(31, 146) },
    conjuration: { name: '咒法學派', detail: () => portal(176, 112) },
    divination: { name: '預言學派', detail: () => ball(26, 136) },
    enchantment: { name: '惑控學派', detail: () => heart(179, 146) },
    evocation: { name: '塑能學派', detail: () => fire(24, 146) }
  });
})();
