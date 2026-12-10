// Ranger subclass details: Hunter = fang-and-claw trophy necklace across the chest (below the hood
// edge); Beast Master = a small felt wolf and hawk companion standing at the side. Face stays clear.
(function () {
  const S = 'stroke-width="2.5"';
  // Trophy cord: a soft cord dipping to the chest with a big fang and two small claws (k = size)
  const fang = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k || 1})">
    <path d="M-24 0 Q0 20 24 0" fill="none" stroke="#5f4530" stroke-width="2.5"/>
    <path d="M-6 6 L-3 18 L2 6 Z" fill="#f4ead8" stroke="#a89a7a" stroke-width="1.8"/>
    <path d="M-16 3 Q-20 10 -18 12 Q-14 9 -16 3 Z" fill="#e6d8b8" stroke="#a89a7a" stroke-width="1.5"/>
    <path d="M16 3 Q20 10 18 12 Q14 9 16 3 Z" fill="#e6d8b8" stroke="#a89a7a" stroke-width="1.5"/>
    <circle cx="0" cy="10" r="4" fill="#b08d57" stroke="#7a5f36" stroke-width="1.5"/></g>`;
  // Small sitting wolf: fluffy chest, pointed ears, stitched muzzle (right side)
  const wolf = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-16 16 Q-22 2 -12 -4 Q0 -12 12 -4 Q22 2 16 16 Q0 22 -16 16 Z" fill="#9aa3ad" stroke="#5f6874" ${S}/>
    <path d="M-12 -6 L-16 -18 L-4 -12 Z" fill="#9aa3ad" stroke="#5f6874" stroke-width="2"/>
    <path d="M12 -6 L16 -18 L4 -12 Z" fill="#9aa3ad" stroke="#5f6874" stroke-width="2"/>
    <path d="M-9 -2 Q0 -8 9 -2" fill="#d8dde2"/>
    <circle cx="-5" cy="2" r="1.8" fill="#3f4a6b"/><circle cx="5" cy="2" r="1.8" fill="#3f4a6b"/>
    <path d="M-2 8 Q0 10 2 8" fill="none" stroke="#3f4a6b" stroke-width="1.4"/>
    <path d="M-9 16 Q-6 20 -2 16" fill="none" stroke="#5f6874" stroke-width="1.4" stroke-dasharray="2 2"/></g>`;
  // Perched hawk with folded wings (left side)
  const hawk = (x, y) => `<g transform="translate(${x} ${y})">
    <path d="M-10 18 Q-14 2 -4 -2 Q6 -6 12 2 Q18 12 8 18 Q-2 22 -10 18 Z" fill="#b08d70" stroke="#6e4a2a" ${S}/>
    <path d="M10 2 Q18 0 20 -8 Q22 2 16 8 Z" fill="#b08d70" stroke="#6e4a2a" stroke-width="2"/>
    <path d="M-6 4 Q2 10 8 4 Q2 2 -6 4 Z" fill="#8a6a4a"/>
    <circle cx="12" cy="-2" r="1.8" fill="#3f4a6b"/>
    <path d="M18 0 L23 2 L18 4 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="1.2"/>
    <path d="M-2 6 Q-4 12 -8 16 M4 8 Q4 14 2 18" stroke="#6e4a2a" stroke-width="1.4" stroke-dasharray="2 2"/></g>`;
  window.CLASSES.ranger.subs = Object.assign(window.CLASSES.ranger.subs || {}, {
    hunter: { name: '狩獵者', detail: () => fang(100, 142, 1.25) },
    'beast-master': { name: '馭獸大師', detail: () => hawk(26, 166) + wolf(176, 182) }
  });
})();
