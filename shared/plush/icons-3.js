// Plush icon set, part 3: misc UI symbols (replaces emoji glyphs)
(function () {
  const I = window.PlushIcons.I;
  const O = 'stroke="#4a3b35" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const S = 'fill="none" stroke="#fffaf1" stroke-width="1.4" stroke-dasharray="2.6 2.6" stroke-linecap="round"';
  const Ow = (w) => O.replace('stroke-width="2.4"', `stroke-width="${w}"`);
  const Sc = (c) => S.replace('#fffaf1', c);
  const btn = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 2.6}" fill="#b08d57" stroke="#4a3b35" stroke-width="1.4"/>`;
  I.owl = `<path d="M10 20 L8 8 L18 14 Q24 11 30 14 L40 8 L38 20 Q42 40 24 42 Q6 40 10 20 Z" fill="#a0603e" ${O}/>
    <circle cx="18" cy="23" r="5.5" fill="#f4ead8" ${Ow(1.6)}/><circle cx="30" cy="23" r="5.5" fill="#f4ead8" ${Ow(1.6)}/>
    <circle cx="18" cy="23" r="2.2" fill="#3f4a6b"/><circle cx="30" cy="23" r="2.2" fill="#3f4a6b"/><path d="M22 30 L24 34 L26 30 Z" fill="#e3c27a"/><path d="M16 36 Q24 40 32 36" ${S}/>`;
  I.fist = `<rect x="11" y="14" width="26" height="22" rx="9" fill="#f1d3b5" ${O}/><path d="M18 14 V22 M24 14 V22 M30 14 V22" stroke="#4a3b35" stroke-width="1.6"/>
    <path d="M14 36 L14 43 H34 L34 36" fill="#c98f8f" ${O}/><path d="M15 30 Q24 33 33 30" ${Sc('#c9a283')}/>`;
  I.target = `<circle cx="24" cy="24" r="18" fill="#f4ead8" ${O}/><circle cx="24" cy="24" r="12" fill="#c98f8f" ${Ow(1.8)}/>
    <circle cx="24" cy="24" r="5.5" fill="#f4ead8" ${Ow(1.6)}/>${btn(24, 24, 2)}`;
  I.eye = `<path d="M4 24 Q24 6 44 24 Q24 42 4 24 Z" fill="#f4ead8" ${O}/><circle cx="24" cy="24" r="8" fill="#8fb7b0" ${Ow(1.8)}/><circle cx="24" cy="24" r="3" fill="#3f4a6b"/>`;
  I.camera = `<rect x="5" y="14" width="38" height="26" rx="7" fill="#87679e" ${O}/><path d="M16 14 L19 8 H29 L32 14" fill="#87679e" ${O}/>
    <circle cx="24" cy="27" r="8" fill="#f4ead8" ${O}/><rect x="9" y="18" width="30" height="18" rx="5" ${S}/>`;
  I.mail = `<rect x="5" y="11" width="38" height="27" rx="5" fill="#f4ead8" ${O}/><path d="M6 13 L24 27 L42 13" fill="none" ${O}/>
    <circle cx="24" cy="27" r="4" fill="#a8565a" stroke="#4a3b35" stroke-width="1.4"/>`;
  I.people = `<circle cx="16" cy="17" r="7" fill="#f1d3b5" ${O}/><circle cx="32" cy="17" r="7" fill="#c7a0b6" ${O}/>
    <path d="M5 40 Q5 27 16 27 Q27 27 27 40 Z" fill="#9fb39a" ${O}/><path d="M21 40 Q21 27 32 27 Q43 27 43 40 Z" fill="#a283b7" ${O}/>`;
  I.hand = `<path d="M14 44 Q8 34 9 24 L12 22 L16 30 V10 Q16 7 19 7 Q22 7 22 10 V22 V7 Q22 4 25 4 Q28 4 28 7 V22 V9 Q28 6 31 6 Q34 6 34 9 V24 V14 Q34 11 37 11 Q40 11 40 14 V30 Q40 40 32 44 Z" fill="#f1d3b5" ${O}/>`;
  I.megaphone = `<path d="M8 19 H16 L36 8 V40 L16 29 H8 Z" fill="#d9a25a" ${O}/><path d="M14 29 L18 41 H24 L21 30" fill="#8a5a3b" ${O}/>
    <path d="M40 18 Q44 24 40 30" fill="none" ${O}/><path d="M20 20 L32 13 V35 L20 28" ${S}/>`;
  I.cup = `<path d="M8 16 H34 V30 Q34 40 21 40 Q8 40 8 30 Z" fill="#f4ead8" ${O}/><path d="M34 20 Q42 20 42 26 Q42 32 34 32" fill="none" ${O}/>
    <path d="M14 8 Q12 11 14 13 M21 6 Q19 10 21 13 M28 8 Q26 11 28 13" fill="none" stroke="#ab9781" stroke-width="2" stroke-linecap="round"/><path d="M12 22 H30" stroke="#c98f8f" stroke-width="3"/>`;
  I.swap = `<path d="M8 16 H34 M28 10 L34 16 L28 22" fill="none" stroke="#87679e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M40 32 H14 M20 26 L14 32 L20 38" fill="none" stroke="#6f8569" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  I.bulb = `<path d="M24 5 Q38 5 38 19 Q38 27 31 32 V36 H17 V32 Q10 27 10 19 Q10 5 24 5 Z" fill="#e3c27a" ${O}/>
    <rect x="17" y="36" width="14" height="7" rx="3" fill="#ab9781" ${O}/><path d="M17 12 Q14 16 15 21" ${S}/>`;
  I.scales = `<path d="M24 6 V40 M14 42 H34 M8 12 H40" fill="none" ${Ow(3)}/>
    <path d="M3 26 L8 13 L13 26 Z M35 26 L40 13 L45 26 Z" fill="none" stroke="#4a3b35" stroke-width="1.6"/>
    <path d="M2 26 Q8 33 14 26 Z M34 26 Q40 33 46 26 Z" fill="#d9a25a" ${O}/>${btn(24, 7, 3)}`;
  I.clock = `<circle cx="24" cy="24" r="18" fill="#f4ead8" ${O}/><circle cx="24" cy="24" r="14" ${Sc('#ab9781')}/>
    <path d="M24 13 V24 L31 29" fill="none" ${Ow(3)}/>${btn(24, 24, 2)}`;
  I.ruler = `<path d="M6 34 L34 6 L42 14 L14 42 Z" fill="#9fb39a" ${O}/><path d="M14 30 l4 4 M19 25 l3 3 M24 20 l4 4 M29 15 l3 3" stroke="#4a3b35" stroke-width="1.8" stroke-linecap="round"/>`;
  I.note = `<rect x="8" y="5" width="28" height="38" rx="4" fill="#f4ead8" ${O}/><path d="M14 15 H30 M14 22 H30 M14 29 H24" stroke="#ab9781" stroke-width="2" stroke-linecap="round"/>
    <path d="M28 40 L30 32 L42 20 L46 24 L34 36 Z" fill="#e3c27a" ${Ow(1.8)}/>`;
  I.user = `<circle cx="24" cy="16" r="9" fill="#f1d3b5" ${O}/><path d="M7 42 Q7 27 24 27 Q41 27 41 42 Z" fill="#a283b7" ${O}/><path d="M12 38 Q14 31 24 31" ${S}/>`;
  I.chevron = `<path d="M12 18 L24 30 L36 18" fill="none" stroke="#87679e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  I['star-off'] = `<path d="M24 5 L29 17 L42 18 L32 27 L35 40 L24 33 L13 40 L16 27 L6 18 L19 17 Z" fill="#efe6d8" stroke="#d3c0a6" stroke-width="2.4" stroke-linejoin="round"/>`;
  I.question = `<circle cx="24" cy="24" r="18" fill="#dac8e4" ${O}/><path d="M18 19 Q18 12 24 12 Q30 12 30 18 Q30 23 24 25 V29" fill="none" ${Ow(3.4)}/>${btn(24, 35, 2.4)}`;
  I.flask = `<path d="M19 6 H29 M20 6 V18 L9 38 Q8 42 13 42 H35 Q40 42 39 38 L28 18 V6" fill="#f4ead8" ${O}/><path d="M13 32 H35 L38 39 Q38 40 35 40 H13 Q10 40 10 39 Z" fill="#9fb39a"/>`;
  I.handshake = `<path d="M4 20 L14 12 L24 18 L34 12 L44 20 L36 32 Q30 38 24 34 Q18 38 12 32 Z" fill="#f1d3b5" ${O}/><path d="M18 24 L26 30 M22 21 L30 27" stroke="#4a3b35" stroke-width="1.8" stroke-linecap="round"/>`;
  I.gem = `<path d="M10 16 L18 7 H30 L38 16 L24 42 Z" fill="#8fb7b0" ${O}/><path d="M10 16 H38 M18 7 L24 16 L30 7 M24 16 V42" fill="none" stroke="#4a3b35" stroke-width="1.5"/>`;
})();
