// Plush felt icon set (original): fabric fill, outline, dashed stitch
(function () {
  const O = 'stroke="#4a3b35" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const S = 'fill="none" stroke="#fffaf1" stroke-width="1.4" stroke-dasharray="2.6 2.6" stroke-linecap="round"';
  const Ow = (w) => O.replace('stroke-width="2.4"', `stroke-width="${w}"`);
  const Sc = (c) => S.replace('#fffaf1', c);
  const btn = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 2.6}" fill="#b08d57" stroke="#4a3b35" stroke-width="1.4"/>`;
  const I = {};
  I.home = `<path d="M8 24 L24 9 L40 24 V40 H8 Z" fill="#d9a25a" ${O}/><path d="M12 25 L24 14 L36 25 V36 H12 Z" ${S}/>
    <path d="M20 40 V30 Q24 26 28 30 V40" fill="#8a5a3b" ${O}/>${btn(26, 35, 1.4)}`;
  I.character = `<path d="M10 22 C10 11 17 6 24 6 C31 6 38 11 38 22 C38 28 32 31 24 31 C16 31 10 28 10 22 Z" fill="#f1d3b5" ${O}/>
    <circle cx="19" cy="20" r="2.4" fill="#3f4a6b"/><circle cx="29" cy="20" r="2.4" fill="#3f4a6b"/>
    <path d="M14 33 Q24 28 34 33 L36 43 H12 Z" fill="#c98f8f" ${O}/><path d="M16 37 H32" ${S}/>`;
  I.world = `<path d="M6 12 L17 8 L31 12 L42 8 V36 L31 40 L17 36 L6 40 Z" fill="#cfe0c3" ${O}/>
    <path d="M17 8 V36 M31 12 V40" stroke="#4a3b35" stroke-width="1.6"/>
    <path d="M10 26 q4 -4 8 0 t8 0 t8 0" fill="none" stroke="#6f8569" stroke-width="2"/>
    <path d="M33 19 l4 4 m0 -4 l-4 4" stroke="#a8565a" stroke-width="2.4" stroke-linecap="round"/>`;
  I.dice = `<path d="M24 5 L41 15 V33 L24 43 L7 33 V15 Z" fill="#a283b7" ${O}/>
    <path d="M24 5 L24 24 M7 15 L24 24 L41 15" stroke="#4a3b35" stroke-width="1.6"/>
    <path d="M24 10 L36 17 V31 L24 38 L12 31 V17 Z" ${S}/>${btn(18, 27, 2)}${btn(30, 27, 2)}${btn(24, 15, 2)}`;
  I.session = `<rect x="5" y="20" width="38" height="16" rx="6" fill="#8a5a3b" ${O}/><path d="M9 28 H39" ${S}/>
    <path d="M17 6 L28 12 V24 L17 30 L6 24 V12 Z" fill="#a283b7" ${O}/>${btn(17, 18, 2)}
    <rect x="28" y="10" width="13" height="13" rx="3" fill="#f4ead8" ${O}/>${btn(34.5, 16.5, 1.8)}`;
  I.settings = `<path d="M24 5 l4 5 l6 -2 l1 6 l6 2 l-2 6 l5 4 l-5 4 l2 6 l-6 2 l-1 6 l-6 -2 l-4 5 l-4 -5 l-6 2 l-1 -6 l-6 -2 l2 -6 l-5 -4 l5 -4 l-2 -6 l6 -2 l1 -6 l6 2 Z" fill="#9fb39a" ${O}/>
    <circle cx="24" cy="26" r="7" fill="#f4ead8" ${O}/>${btn(22, 24, 1.3)}${btn(26, 24, 1.3)}${btn(22, 28, 1.3)}${btn(26, 28, 1.3)}`;
  I.plus = `<circle cx="24" cy="24" r="17" fill="#9fb39a" ${O}/><circle cx="24" cy="24" r="13" ${S}/>
    <path d="M24 16 V32 M16 24 H32" stroke="#4a3b35" stroke-width="3.4" stroke-linecap="round"/>`;
  I.close = `<circle cx="24" cy="24" r="16" fill="#e6d8c3" ${O}/>
    <path d="M18 18 L30 30 M30 18 L18 30" stroke="#4a3b35" stroke-width="3.2" stroke-linecap="round"/>`;
  I.edit = `<path d="M10 38 L12 30 L32 10 L38 16 L18 36 Z" fill="#e3c27a" ${O}/><path d="M28 14 L34 20" stroke="#4a3b35" stroke-width="2"/>
    <path d="M10 38 L12 30 L18 36 Z" fill="#4a3b35"/><path d="M16 30 L31 15" ${S}/>`;
  I.trash = `<path d="M12 14 H36 L33 41 H15 Z" fill="#c98f8f" ${O}/><path d="M9 13 H39" ${O}/>
    <path d="M19 9 H29 V13 H19 Z" fill="#c98f8f" ${O}/><path d="M20 19 V36 M28 19 V36" ${S}/>`;
  I.lock = `<path d="M15 21 V15 Q15 7 24 7 Q33 7 33 15 V21" fill="none" ${Ow(3.4)}/>
    <rect x="10" y="20" width="28" height="22" rx="6" fill="#d9a25a" ${O}/><rect x="14" y="24" width="20" height="14" rx="4" ${S}/>${btn(24, 31, 3)}`;
  window.PlushIcons = {
    I,
    svg(name) {
      const body = I[name] || I.sparkle || '';
      return `<svg viewBox="0 0 48 48" width="100%" height="100%" focusable="false">${body}</svg>`;
    }
  };
})();
