// Plush icon set, part 2 (adds to PlushIcons.I)
(function () {
  const I = window.PlushIcons.I;
  const O = 'stroke="#4a3b35" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const S = 'fill="none" stroke="#fffaf1" stroke-width="1.4" stroke-dasharray="2.6 2.6" stroke-linecap="round"';
  const Ow = (w) => O.replace('stroke-width="2.4"', `stroke-width="${w}"`);
  const Sc = (c) => S.replace('#fffaf1', c);
  const btn = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 2.6}" fill="#b08d57" stroke="#4a3b35" stroke-width="1.4"/>`;
  const star = 'M24 5 L29 17 L42 18 L32 27 L35 40 L24 33 L13 40 L16 27 L6 18 L19 17 Z';
  I.star = `<path d="${star}" fill="#e3c27a" ${O}/><path d="M24 12 L27 20 L35 21 L29 26 L31 34 L24 29 L17 34 L19 26 L13 21 L21 20 Z" ${S}/>`;
  I.sparkle = `<path d="M24 4 L28 20 L44 24 L28 28 L24 44 L20 28 L4 24 L20 20 Z" fill="#e3c27a" ${O}/>
    <path d="M38 6 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 Z" fill="#c0a5d0" ${Ow(1.4)}/>`;
  I.globe = `<circle cx="24" cy="24" r="17" fill="#8fb7b0" ${O}/><path d="M7 24 H41 M24 7 Q14 24 24 41 Q34 24 24 7" fill="none" stroke="#4a3b35" stroke-width="1.6"/>
    <circle cx="24" cy="24" r="13" ${S}/>`;
  I.pin = `<path d="M24 43 Q10 28 10 19 Q10 6 24 6 Q38 6 38 19 Q38 28 24 43 Z" fill="#c98f8f" ${O}/>
    <circle cx="24" cy="19" r="7" fill="#f4ead8" ${O}/><path d="M24 36 Q14 25 14 19" ${S}/>`;
  I.book = `<path d="M6 10 Q15 6 24 11 Q33 6 42 10 V39 Q33 35 24 40 Q15 35 6 39 Z" fill="#3f4a6b" ${O}/>
    <path d="M24 11 V40" stroke="#4a3b35" stroke-width="2"/><path d="M10 14 Q16 11 21 14 M27 14 Q32 11 38 14" ${S}/>
    <path transform="translate(15 26) scale(.6)" d="M0 -6 L1.8 -1.8 L6 0 L1.8 1.8 L0 6 L-1.8 1.8 L-6 0 L-1.8 -1.8 Z" fill="#e3c27a"/>`;
  I.bag = `<path d="M16 16 Q16 6 24 6 Q32 6 32 16" fill="none" ${Ow(3)}/>
    <path d="M9 18 Q24 12 39 18 L37 40 Q24 44 11 40 Z" fill="#a0603e" ${O}/><path d="M13 22 Q24 18 35 22" ${S}/>${btn(24, 28, 3)}`;
  I.shield = `<path d="M24 5 L40 11 V22 Q40 36 24 43 Q8 36 8 22 V11 Z" fill="#9fb39a" ${O}/>
    <path d="M24 10 L35 14 V22 Q35 32 24 38 Q13 32 13 22 V14 Z" ${S}/>${btn(24, 23, 4)}`;
  I.sword = `<path d="M30 6 L42 6 L42 18 L22 34 L14 26 Z" fill="#e6e9ec" ${O}/><path d="M38 10 L19 29" stroke="#7e878f" stroke-width="1.4" stroke-dasharray="3 3"/>
    <path d="M10 24 L24 38" stroke="#b08d57" stroke-width="5" stroke-linecap="round"/><path d="M15 33 L7 41" stroke="#6b4a3a" stroke-width="5" stroke-linecap="round"/>`;
  I.heart = `<path d="M24 41 Q6 29 6 17 Q6 8 15 8 Q21 8 24 14 Q27 8 33 8 Q42 8 42 17 Q42 29 24 41 Z" fill="#c98f8f" ${O}/>
    <path d="M24 35 Q11 26 11 17 Q11 13 15 13" ${S}/>`;
  I.warning = `<path d="M24 6 L43 39 H5 Z" fill="#e3c27a" ${O}/><path d="M24 17 V28" stroke="#4a3b35" stroke-width="3.4" stroke-linecap="round"/>${btn(24, 34, 2.4)}`;
  I.levelup = `<path d="M24 6 L40 22 H31 V41 H17 V22 H8 Z" fill="#9fb39a" ${O}/><path d="M24 12 L33 21 H27 V37 H21 V21 H15 Z" ${S}/>`;
  I.scroll = `<path d="M12 8 H34 Q38 8 38 13 V36 Q38 41 33 41 H14" fill="#f4ead8" ${O}/>
    <path d="M12 8 Q7 8 7 13 Q7 17 12 17 H16 V10" fill="#e6d8c3" ${O}/><path d="M18 18 H32 M18 25 H32 M18 32 H28" stroke="#ab9781" stroke-width="2" stroke-linecap="round"/>`;
  I.cloud = `<path d="M13 37 Q5 37 5 29 Q5 22 13 21 Q14 11 24 11 Q33 11 35 20 Q43 20 43 28 Q43 37 35 37 Z" fill="#dac8e4" ${O}/>
    <path d="M13 32 Q10 32 10 29 M24 16 Q30 16 31 22" ${Sc('#87679e')}/>`;
  I.door = `<path d="M11 42 V12 Q11 6 24 6 Q37 6 37 12 V42 Z" fill="#8a5a3b" ${O}/><path d="M15 39 V13 Q15 10 24 10 Q33 10 33 13 V39" ${S}/>${btn(30, 26, 2.4)}`;
  I.online = `<circle cx="24" cy="34" r="4" fill="#a283b7" ${O}/><path d="M14 26 Q24 16 34 26 M8 19 Q24 4 40 19" fill="none" stroke="#87679e" stroke-width="3.4" stroke-linecap="round"/>`;
  I.tent = `<path d="M4 40 L24 8 L44 40 Z" fill="#d9a25a" ${O}/><path d="M24 8 L24 40 M18 40 L24 26 L30 40" fill="#8a5a3b" ${O}/><path d="M11 36 L24 15" ${S}/>`;
  I.back = `<circle cx="24" cy="24" r="17" fill="#e6d8c3" ${O}/><path d="M27 15 L18 24 L27 33" fill="none" stroke="#4a3b35" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  I.check = `<circle cx="24" cy="24" r="17" fill="#9fb39a" ${O}/><path d="M16 24 L22 30 L33 18" fill="none" stroke="#4a3b35" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  I.menu = `<g fill="#c0a5d0" ${O}><rect x="7" y="9" width="34" height="8" rx="4"/><rect x="7" y="20" width="34" height="8" rx="4"/><rect x="7" y="31" width="34" height="8" rx="4"/></g>`;
  I.bolt = `<path d="M28 4 L10 27 H22 L18 44 L38 19 H26 Z" fill="#e3c27a" ${O}/>`;
  I.save = `<rect x="7" y="7" width="34" height="34" rx="6" fill="#5b436f" ${O}/><rect x="14" y="7" width="18" height="11" fill="#f4ead8" ${O}/><rect x="13" y="25" width="22" height="12" rx="3" ${S}/>`;
})();
