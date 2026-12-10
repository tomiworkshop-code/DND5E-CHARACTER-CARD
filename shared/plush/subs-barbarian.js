// Barbarian subclass details: Berserker rage aura with fang charms; Totem Warrior animal totem
// (bear-ear hood tufts + eagle talon charm). Keeps the pelt and axe untouched.
(function () {
  const S = 'stroke-width="2.5"';
  // Red felt rage arcs (two broken rings) around the shoulders — no strokes-only: they are bands
  const rage = () => `<g fill="none" stroke-width="6" stroke-linecap="round" opacity=".75">
    <path d="M22 88 Q34 62 56 66" stroke="#c0453f" stroke-dasharray="14 10"/>
    <path d="M178 88 Q166 62 144 66" stroke="#c0453f" stroke-dasharray="14 10"/>
    <path d="M16 120 Q20 104 30 100" stroke="#e07a6a" stroke-dasharray="8 7"/>
    <path d="M184 120 Q180 104 170 100" stroke="#e07a6a" stroke-dasharray="8 7"/></g>
    <g fill="#e07a6a" stroke="#8f2f2a" stroke-width="2">
      <path d="M40 96 L48 88 L54 100 Z"/><path d="M154 88 L160 100 L146 96 Z"/></g>`;
  // Two fangs threaded on a cord across the left hip (k scales the pair for thumbnail legibility)
  const fangs = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k || 1})">
    <path d="M-12 -10 Q0 -16 12 -10" fill="none" stroke="#5f4530" stroke-width="2.5"/>
    <path d="M-6 -10 L-4 4 L0 -10 Z" fill="#f4ead8" stroke="#a89a7a" stroke-width="1.8"/>
    <path d="M4 -10 L6 6 L10 -10 Z" fill="#f4ead8" stroke="#a89a7a" stroke-width="1.8"/></g>`;
  // Totem: bear-ear hood tufts + paw-print charm patch on the pelt
  const totem = () => `<g fill="#5f4530" stroke="#3f2f22" stroke-width="2.5">
      <path d="M58 40 Q52 22 70 18 Q74 34 66 44 Z"/><path d="M142 40 Q148 22 130 18 Q126 34 134 44 Z"/></g>
    <g transform="translate(120 196)">
      <circle r="12" fill="#a8794f" stroke="#6e4a2a" ${S}/>
      <circle cx="0" cy="1" r="5" fill="#5f4530"/>
      <circle cx="-7" cy="-6" r="2.2" fill="#5f4530"/><circle cx="0" cy="-8" r="2.2" fill="#5f4530"/><circle cx="7" cy="-6" r="2.2" fill="#5f4530"/></g>
    <path d="M74 176 L70 200" stroke="#5f4530" stroke-width="2.5"/><path d="M70 200 L78 192 L70 208 Z" fill="#e3c27a" stroke="#b08d57" stroke-width="1.5"/>`;
  window.CLASSES.barbarian.subs = Object.assign(window.CLASSES.barbarian.subs || {}, {
    berserker: { name: '狂戰士', detail: () => rage() + fangs(70, 206, 1.5) },
    'totem-warrior': { name: '圖騰勇士', detail: () => totem() }
  });
})();
