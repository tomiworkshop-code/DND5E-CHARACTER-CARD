// Race dataset: every race name in data/races.json mapped to a plush look, and every named subrace
// mapped to a variant id on its parent race. Purely presentational; character records are untouched.
// Naming: raceId = kebab English name (world-context races keep their context, e.g. elf-joraga).
// API: PlushRaces.resolveRace(name) / resolveSubrace(race, sub) / variantId(race, sub) / raceNameMapped
(function () {
  const R = window.RACES = window.RACES || {};
  const P = window.PlushParts;
  const U = window.PlushPartsUtil;

  // ---- shared simple parts -------------------------------------------------
  // Fish-tail lower body (merfolk family) comes from parts-race-forms.js; explicit per-race colour.
  const fishTail = (f, s, fin) => (c) => (P.__fishTail || P.fishTail)(Object.assign({}, c, { fabric: f, shade: s, fin: fin || '#9ec9c4', mark: s }));
  const scales = (o) => (c) => P.scalePatch(c, Object.assign({ y: 152, rows: 3 }, o || {}));

  // ---- Shifter / Shifter variants -----------------------------------------
  R.shifter = { name: 'Shifters', fabric: '#cbbd9e', shade: '#8f7f60', ears: P.catEars, back: P.tailBushy, detail: P.furRuff,
    variants: {
      razorclaw: { name: '鋸爪', detail: (c) => P.furRuff(c) + `<g fill="#f4ead8" stroke="${c.shade}" stroke-width="1.5"><path d="M84 132 l3 -8 l3 8 Z"/><path d="M110 132 l3 -8 l3 8 Z"/></g>` },
      longtooth: { name: '長牙', detail: (c) => P.furRuff(c) + P.tusks(c) },
      beasthide: { name: '獸皮', fabric: '#bfae8a', shade: '#7f6f4a', detail: (c) => P.furRuff(c) + scales({ color: '#8f7f4a' })(c) },
      cliffwalk: { name: '崖行', fabric: '#cfc0a2', shade: '#9a8a68', detail: (c) => P.furRuff(c) + P.spots(c, { color: '#8f7f4a' }) },
      longstride: { name: '遠行', fabric: '#d6c8a8', shade: '#9f9168', detail: (c) => P.furRuff(c) + P.stripes(c, { color: '#8f7f4a' }) },
      wildhunt: { name: '野獵', detail: (c) => P.furRuff(c) + P.catEars(c) },
      swiftstride: { name: '疾行', fabric: '#d2c4a4', shade: '#9b8b62', detail: (c) => P.furRuff(c) + P.spots(c, { color: '#7f9a6c' }) }
    } };

  // ---- Warforged -----------------------------------------------------------
  R.warforged = { name: '戰俑', fabric: '#c9cdd2', shade: '#7e878f', ears: P.shortPrickEars, patchFill: '#b08d57',
    detail: (c) => P.constructSeams(c) + P.gearCog(c), eye: '#b0563a',
    variants: {
      envoy: { name: '使者', detail: (c) => P.constructSeams(c) + P.gearCog(c) },
      juggernaut: { name: '巨像', fabric: '#b9bfc6', shade: '#6f7a84', detail: (c) => P.constructSeams(c) + `<path d="M60 156 L140 156 L140 170 L60 170 Z" fill="#9aa2aa" stroke="${c.shade}" stroke-width="2.5"/>` },
      skirmisher: { name: '游擊', fabric: '#d3d7dc', shade: '#8a949c', detail: (c) => P.constructSeams(c) + `<path d="M140 120 q14 -6 12 10" fill="none" stroke="${c.shade}" stroke-width="2"/>` }
    } };

  // ---- Changeling / Revenant / Kalashtar / Aetherborn / Vedalken / Simic / Gith ---
  R.changeling = { name: 'changeling', fabric: '#e6dfe0', shade: '#b0a5aa', ears: P.pointEars(28),
    detail: (c) => `<path d="M72 150 q28 10 56 0" fill="none" stroke="${c.shade}" stroke-width="2" stroke-dasharray="4 4"/>` + P.spots(c, { color: '#c9a0a0' }) };
  R.revenant = { name: 'Revenant', fabric: '#c4c8bc', shade: '#84887c', ears: P.roundEars, eye: '#a85a5a',
    beard: () => '', detail: P.necroStitches };
  R.kalashtar = { name: 'Kalashtar', fabric: '#e3dcf0', shade: '#a89bc0', ears: P.pointEars(24),
    detail: (c) => `<g fill="#a283b7" opacity=".7"><ellipse cx="100" cy="44" rx="4" ry="8"/><ellipse cx="130" cy="52" rx="3" ry="6"/></g>` };
  R.aetherborn = { name: 'Aetherborn', fabric: '#c9b8d8', shade: '#8a76a0', ears: P.pointEars(30), eye: '#7ae0d6',
    detail: (c) => `<g fill="none" stroke="#e3c27a" stroke-width="1.8" opacity=".8">
      <path d="M76 150 q8 8 2 16 q10 4 4 12"/><path d="M124 152 q-8 8 -2 16 q-10 4 -4 12"/></g>` };
  R.vedalken = { name: '維多肯', fabric: '#9fc5cf', shade: '#5f8f9c', ears: P.pointEars(26),
    detail: (c) => `<path d="M64 66 q36 -12 72 0" fill="none" stroke="${c.shade}" stroke-width="3"/>` + P.spots(c, { color: '#5f8f9c' }) };
  R['simic-hybrid'] = { name: '析米克混合體', fabric: '#b8ccb0', shade: '#7a9470', ears: P.finEars, eye: '#b0563a',
    detail: (c) => P.gills(c) + P.scalePatch(c, { y: 146, rows: 3, color: '#6f8569' }),
    variants: { krasis: { name: '混合體' } } };
  R.gith = { name: '吉斯人', fabric: '#d9cf9e', shade: '#9f9164', ears: P.pointEars(34),
    variants: {
      githyanki: { name: '吉斯洋基', hair: P.hairDark, detail: (c) => P.straps(c) },
      githzerai: { name: '吉斯澤萊', fabric: '#cfd8c0', shade: '#8f9a80', detail: (c) => `<path d="M66 70 q34 -10 68 0" fill="none" stroke="${c.shade}" stroke-width="2" stroke-dasharray="4 4"/>` }
    } };

  // ---- Goblinoid family ----------------------------------------------------
  R.goblin = { name: '哥布林', fabric: '#a8bf7a', shade: '#718750', ears: P.longEars, eye: '#c9b44a',
    detail: (c) => `<g fill="#f4ead8" stroke="${c.shade}" stroke-width="1.5"><path d="M112 132 l3 -8 l3 8 Z"/></g>` };
  R['goblin-zendikar'] = { name: 'Goblin (Zendikar)', fabric: '#c9b470', shade: '#8f7f48', ears: P.longEars,
    detail: (c) => P.stripes(c, { color: '#a8563a' }),
    variants: {
      grotag: { name: 'Grotag' }, lavastep: { name: 'Lavastep', fabric: '#c9a07a', shade: '#946a4a', detail: (c) => P.spots(c, { color: '#a8563a' }) },
      tuktuk: { name: 'Tuktuk', fabric: '#bfae6a', shade: '#87784a', detail: (c) => P.stripes(c, { color: '#6f8569' }) }
    } };
  R['goblin-ixalan'] = { name: 'Goblin (Ixalan)', fabric: '#b8b470', shade: '#828050', ears: P.longEars, detail: P.stripes };
  R.bugbear = { name: '熊地精', fabric: '#a89a7a', shade: '#6f6450', ears: P.shaggyEars,
    detail: (c) => P.furRuff(c) + P.shaggyJaw(c) + P.tusksUp(c) };
  R.hobgoblin = { name: '大哥布林', fabric: '#c47a5a', shade: '#8f533a', ears: P.pointEars(24),
    detail: (c) => `<path d="M66 64 q34 -14 68 0" fill="none" stroke="${c.shade}" stroke-width="3"/>` };
  R.kobold = { name: '狗頭人', fabric: '#c49a6a', shade: '#8a6a44', ears: P.pointEars(30), horns: P.hornsBull,
    back: P.tailKobold, face: P.dragonSnout, mouth: () => '',
    detail: (c) => scales({ color: '#8a6a44' })(c) + P.faceScales(c) };
  R.gnoll = { name: '豺狼人', fabric: '#c0a878', shade: '#89744c', ears: P.pointEars(26), detail: P.furRuff };
  R['khenra'] = { name: '胡狼人', fabric: '#c9b088', shade: '#8f7a56', ears: P.longEars, detail: P.furRuff };

  // ---- Giants / others -----------------------------------------------------
  R.goliath = { name: '歌利亞', fabric: '#b9b0a8', shade: '#857c74', ears: P.roundEars, detail: P.stoneSpots };
  R.firbolg = { name: '費爾伯格', fabric: '#cfc0a8', shade: '#948468', ears: P.pointEars(28), hair: P.hairLeaf, detail: P.furRuff };
  R.aasimar = { name: '阿斯莫', fabric: '#f2e4cf', shade: '#bda986', ears: P.roundEars, back: P.halo, eye: '#e3c27a',
    variants: {
      protector: { name: '守護者', back: (c) => P.halo(c) + P.wingsFeather({ fabric: '#f4ead8', shade: '#cdb090' }) },
      scourge: { name: '天譴', back: P.wingsFeather, detail: (c) => `<g fill="#e3c27a"><circle cx="60" cy="150" r="3"/><circle cx="140" cy="160" r="2.5"/></g>` },
      fallen: { name: '墮落', fabric: '#b8a8b0', shade: '#807078', back: (c) => `<ellipse cx="100" cy="22" rx="40" ry="9" fill="none" stroke="#5a4a5a" stroke-width="6"/>`, eye: '#a8565a' }
    } };
  R.tabaxi = { name: '斑貓人', fabric: '#dcc39a', shade: '#a88b60', ears: P.catEars, back: P.tailCat, detail: P.stripes };
  // Minotaur: small bull muzzle patch low on the chin + nose ring; mouth tucked under it.
  const bullFace = (c) => P.bullMuzzle(c);
  const bullMouth = () => `<path d="M92 146 q8 5 16 0" fill="none" stroke="#4a3b35" stroke-width="2.4" stroke-linecap="round"/>`;
  R['minotaur'] = { name: '米諾陶', fabric: '#c4a07a', shade: '#8f6f4a', ears: P.pointEars(20), horns: P.hornsBull,
    hatOpen: true, face: bullFace, mouth: bullMouth };
  R['minotaur-krynn'] = { name: 'Minotaur (Krynn)', fabric: '#b89a72', shade: '#87704a', ears: P.pointEars(20), horns: P.hornsBull,
    hatOpen: true, face: bullFace, mouth: bullMouth };
  R['minotaur-amonkhet'] = { name: '米諾陶(阿芒凱)', fabric: '#d0b08a', shade: '#9a7f5c', ears: P.pointEars(20), horns: P.hornsBull,
    hatOpen: true, face: bullFace, mouth: bullMouth };
  R.centaur = { name: '半人馬', fabric: '#c8a078', shade: '#8f6f4a', ears: P.pointEars(18), lower: P.horseBody, detail: P.furRuff };
  R.satyr = { name: '薩特', fabric: '#c9a888', shade: '#8f7458', ears: P.pointEars(26), horns: P.hornsRam, hatOpen: true,
    detail: P.furRuff };
  // Tailless/finless lower bodies: the new tail takes no `back` so nothing is drawn twice.
  R.merfolk = { name: '人魚', fabric: '#a8d0cc', shade: '#5f8f90', ears: P.finEars, lower: fishTail('#a8d0cc', '#5f8f90'),
    eye: '#5fa0b0' };
  R['merfolk-zendikar'] = { name: 'Merfolk (Zendikar)', fabric: '#a8c4d8', shade: '#5f7f9a', ears: P.finEars,
    lower: fishTail('#a8c4d8', '#5f7f9a'), variants: {
      cosi: { name: 'Cosi' }, emeria: { name: 'Emeria', fabric: '#b8c0d8', shade: '#7280a0', lower: fishTail('#b8c0d8', '#7280a0') },
      ula: { name: 'Ula', fabric: '#98c0c8', shade: '#54829a', lower: fishTail('#98c0c8', '#54829a') }
    } };
  R['merfolk-ixalan'] = { name: 'Merfolk (Ixalan)', fabric: '#9fb8d0', shade: '#5f7a96', ears: P.finEars, lower: fishTail('#9fb8d0', '#5f7a96'),
    variants: { green: { name: 'Green', fabric: '#a8c89a', shade: '#6a8a58', lower: fishTail('#a8c89a', '#6a8a58') }, blue: { name: 'Blue' } } };
  R.triton = { name: '梭螺魚人', fabric: '#a8c8d8', shade: '#5f88a0', ears: P.finEars, legs: P.webbedFeet,
    detail: (c) => P.gills(c), back: (c) => P.lateralFin2(Object.assign({}, c, { fin: '#9ec9c4' })) };
  R.siren = { name: '賽壬', fabric: '#d0b8c8', shade: '#90788a', ears: P.pointEars(24), back: (c) => P.wingsFeather({ fabric: '#d0b8c8', shade: '#90788a' }) + P.wingsFeather({ fabric: '#e6d0dc', shade: '#a890a0' }),
    lower: fishTail('#d0b8c8', '#90788a') };
  R.aven = { name: '艾文', fabric: '#c9d0d8', shade: '#8890a0', ears: P.featherTufts, plainHead: true,
    detail: (c) => P.beak(c) + P.featherTexture(c), back: (c) => P.crownFeathers(c) + P.featherWings(c),
    variants: { ibis: { name: '朱鷺首', fabric: '#d8d0c0', shade: '#969080' }, hawk: { name: '鷹首', fabric: '#c0a888', shade: '#8a7458' } } };
  R['aarakocra'] = { name: '阿蘭寇拉鷹人', fabric: '#e3dcc8', shade: '#a89e84', ears: P.featherTufts, plainHead: true,
    detail: (c) => P.beak(c) + P.featherTexture(c), back: (c) => P.crownFeathers(Object.assign({}, c, { crest: '#d8b878' })) + P.featherWings(c) };
  R.kenku = { name: '天狗', fabric: '#8a8078', shade: '#4f4842', ears: P.featherTufts, plainHead: true,
    back: (c) => P.crownFeathers(Object.assign({}, c, { crest: '#9a9088' })) + P.featherWings(c),
    detail: (c) => P.beak(Object.assign({}, c, { beak: '#a8a0a0' })) + P.featherTexture(c) };
  R.kor = { name: 'Kor', fabric: '#d0c0b0', shade: '#968678', ears: P.pointEars(18),
    detail: (c) => `<path d="M72 58 q28 -10 56 0" fill="none" stroke="${c.shade}" stroke-width="3"/>` };
  R.tortle = { name: '龜人', fabric: '#9fbf8f', shade: '#688a58', ears: P.shortPrickEars,
    back: (c) => `<ellipse cx="100" cy="196" rx="46" ry="34" fill="#8f7f4a" stroke="#5f5430" stroke-width="3"/>
      <path d="M62 196 q38 -18 76 0 M62 196 q38 18 76 0 M100 162 v68" fill="none" stroke="#5f5430" stroke-width="2"/>`,
    detail: scales({ y: 150, color: '#688a58' }) };
  R.grung = { name: '格龍蛙人', fabric: '#8fbf6a', shade: '#5a8a3a', ears: P.shortPrickEars, eye: '#c9c04a',
    detail: (c) => `<g fill="none" stroke="${c.shade}" stroke-width="2"><circle cx="100" cy="128" r="9"/><path d="M91 128 h18"/></g>` + P.spots(c, { color: '#a8563a' }) };
  R.bullywug = { name: '狂蛙人', fabric: '#a8bf7a', shade: '#6f8548', ears: P.shortPrickEars,
    detail: (c) => `<g fill="${c.fabric}" stroke="${c.shade}" stroke-width="2.5"><circle cx="86" cy="44" r="11"/><circle cx="114" cy="44" r="11"/></g>
      <circle cx="86" cy="44" r="4" fill="#4a3b35"/><circle cx="114" cy="44" r="4" fill="#4a3b35"/>` };
  R.lizardfolk = { name: '蜥蜴人', fabric: '#9fbf8f', shade: '#64875a', ears: P.shortPrickEars, back: P.tailLizard,
    detail: (c) => scales({ color: '#64875a' })(c) + P.straps(c) };
  R.troglodyte = { name: '戰蜥人', fabric: '#a8b08a', shade: '#6f7858', ears: P.shortPrickEars, back: P.tailLizard,
    detail: (c) => scales({ color: '#6f7858' })(c) + P.furRuff(c), mouth: () => `<path d="M86 124 q14 8 28 0" fill="none" stroke="#4a3b35" stroke-width="2.5"/>` };
  R.viashino = { name: 'Viashino', fabric: '#a89f6a', shade: '#6f6842', ears: P.shortPrickEars, back: P.tailLizard,
    detail: scales({ color: '#8f7f4a' }) };
  R['yuan-ti'] = { name: '純血蛇人', fabric: '#a8c09a', shade: '#6f8a62', ears: P.shortPrickEars,
    detail: (c) => scales({ color: '#5f8a62' })(c) + P.snakeTongue(c), mouth: () => '' };
  R.naga = { name: '納迦', fabric: '#9fc0a0', shade: '#5f8a62', ears: P.shortPrickEars, lower: P.serpentLower,
    detail: (c) => scales({ color: '#5f8a62' })(c) + P.snakeTongue(c), mouth: () => '' };
  R.kuo = { name: '寇濤魚人', fabric: '#a0b8b0', shade: '#5f7f78', ears: P.finEars, detail: (c) => P.gills(c) + P.lateralFin2(c) };
  R.grimlock = { name: '石盲蠻族', fabric: '#b0aca0', shade: '#75726a', ears: P.roundEars, eye: '#d8d8d0',
    detail: (c) => P.boneFace(c) + P.strips(c) };
  R.skeleton = { name: '骷髏', fabric: '#eeeae0', shade: '#9a968c', ears: P.roundEars, eye: '#4a3b35',
    beard: () => '', mouth: P.skullMouth, detail: P.skullClean };
  R.zombie = { name: '殭屍', fabric: '#b8c09a', shade: '#7a8458', ears: P.roundEars, eye: '#e6e0c0',
    detail: (c) => P.necroStitches(c) + P.spots(c, { color: '#8f7a5a' }) };
  R.vampire = { name: '吸血鬼', fabric: '#d8d0d8', shade: '#988a98', ears: P.pointEars(42), eye: '#b03a3a',
    detail: (c) => `<g fill="#f4ead8" stroke="${c.shade}" stroke-width="1.5"><path d="M88 132 l3 -9 l3 9 Z"/><path d="M106 132 l3 -9 l3 9 Z"/></g>` };
  R['vampire-zendikar'] = { name: 'Vampire (Zendikar)', fabric: '#c8c0cc', shade: '#8a7f94', ears: P.pointEars(46), eye: '#a8568a',
    detail: (c) => P.necroStitches(c) };
  R['vampire-ixalan'] = { name: 'Vampire (Ixalan)', fabric: '#d0c4b8', shade: '#948474', ears: P.pointEars(44), eye: '#b05a5a',
    detail: (c) => `<g fill="none" stroke="#8f7f4a" stroke-width="2"><path d="M64 60 q10 -8 20 0 M116 60 q10 -8 20 0"/></g>` };
  R['loxodon'] = { name: '洛卡桑', fabric: '#a8a49c', shade: '#6f6c64', ears: P.roundEars,
    back: (c) => `<ellipse cx="34" cy="102" rx="22" ry="30" fill="${c.fabric}" stroke="${c.shade}" stroke-width="3"/>
      <ellipse cx="166" cy="102" rx="22" ry="30" fill="${c.fabric}" stroke="${c.shade}" stroke-width="3"/>`,
    mouth: P.loxMouth, detail: (c) => P.trunkShort(c) };
  R['orc'] = { name: '獸人', fabric: '#9fae7a', shade: '#6a7a4a', ears: P.shortPrickEars,
    detail: (c) => P.tusks(c) + P.furRuff(c), mouth: () => `<path d="M86 124 q14 8 28 0" fill="none" stroke="#4a3b35" stroke-width="2.5"/>` };
  R['orc-ixalan'] = { name: 'Orc (Ixalan)', fabric: '#b0a87a', shade: '#7a7450', ears: P.shortPrickEars,
    detail: (c) => P.tusks(c) + P.stripes(c, { color: '#7a7450' }) };
  R.revenant2 = null; delete R.revenant2;

  /* ---------- Core-race variants (dwarf / halfling / gnome / half-elf / half-orc / human / tiefling) ---------- */
  // Mark (Dragonmark) variants no longer draw a tiny arm rune: parts-race-subs-10.js paints the
  // shared big chest patch (PLUSH_SUBS.mark). Kept as a no-op so older variant data stays valid.
  const mark = () => () => '';
  // Variants that omit `beard` inherit the parent dwarf's felt beard (lookFor merges base + variant).
  const darkBeard = (f, e) => (c) => `<path d="M64 138 Q100 176 136 138 Q120 152 100 152 Q80 152 64 138 Z" fill="${f}" stroke="${e}" stroke-width="3"/>`;
  R.dwarf.variants = {
    hill: { name: '丘陵矮人' },
    mountain: { name: '高山矮人', beard: darkBeard('#8a5a3a', '#5f3a22') },
    duergar: { name: '灰矮人', fabric: '#a8a4a0', shade: '#75726a', beard: darkBeard('#7a7672', '#4f4c48'), eye: '#b06a6a' },
    'mark-warding': { name: '守護龍紋', detail: mark('#7f9a6c') }
  };
  R.halfling.variants = {
    lightfoot: { name: '輕足半身人', fabric: '#f4d8bb', shade: '#caa283' },
    stout: { name: '強魄半身人', fabric: '#e6c8a8', shade: '#b89a78', detail: (c) => P.spots(c, { color: '#b08d57' }) },
    ghostwise: { name: '鬼智半身人', fabric: '#e2dcc8', shade: '#a89f88', eye: '#7f9a8c' },
    'mark-healing': { name: '治療龍紋', detail: mark('#c98f8f') },
    'mark-hospitality': { name: '款待龍紋', detail: mark('#d9a25a') }
  };
  R.gnome.variants = {
    forest: { name: '森林地侏', fabric: '#d8e6c8', shade: '#94a888', hair: P.hairLeaf },
    rock: { name: '岩石地侏', fabric: '#e3d0b4', shade: '#b09a78', detail: P.stoneSpots },
    deep: { name: '地底地侏', fabric: '#b8b0b8', shade: '#7d747c', hair: P.hairDark, eye: '#c9c0e0' },
    'mark-scribing': { name: '抄寫龍紋', detail: mark('#8fa8c9') }
  };
  R['half-elf'].variants = {
    wood: { name: '木精靈血統', fabric: '#ebdcbc', shade: '#a89a68', hair: P.hairLeaf },
    high: { name: '月／日精靈血統', fabric: '#f4e8d6', shade: '#c4a882', hair: P.hairDark },
    drow: { name: '卓爾血統', fabric: '#bfaec6', shade: '#7a6a90', hair: P.hairDark, eye: '#b05a8a' },
    aquatic: { name: '水生精靈血統', fabric: '#d2e6df', shade: '#82a8a2', ears: P.finEars, detail: (c) => P.gills(c) },
    'mark-detection': { name: '偵查龍紋', detail: mark('#9fb39a') },
    'mark-storm': { name: '暴風龍紋', detail: mark('#8fa8c9') }
  };
  R['half-orc'].variants = {
    'mark-finding': { name: '尋覓龍紋', detail: (c) => P.tusks(c) + mark('#7f9a6c')(c) }
  };
  R.human.variants = {
    variant: { name: '人類變體', detail: (c) => `<path d="M74 58 q26 -8 52 0" fill="none" stroke="${c.shade}" stroke-width="2" stroke-dasharray="3 3"/>` },
    'mark-finding': { name: '尋覓龍紋', detail: mark('#7f9a6c') },
    'mark-handling': { name: '馴獸龍紋', detail: mark('#c9a86a') },
    'mark-making': { name: '製作龍紋', detail: mark('#b08d57') },
    'mark-passage': { name: '通行龍紋', detail: mark('#9ec3c9') },
    'mark-sentinel': { name: '哨兵龍紋', detail: mark('#a8565a') },
    keldon: { name: '凱爾頓', fabric: '#dcc8a8', shade: '#a8906c', detail: (c) => `<path d="M70 62 q30 -8 60 0" fill="none" stroke="#a8563a" stroke-width="3"/>` }
  };
  /* ---------- Genasi: four elements ---------- */
  R.genasi = { name: '元素裔', fabric: '#e8dcc8', shade: '#b0a084', ears: P.pointEars(22),
    variants: {
      air: { name: '氣元素裔', fabric: '#d8e6e6', shade: '#94aeae', hair: P.hairWater, detail: (c) => `<g fill="#cfe0e6" opacity=".7"><ellipse cx="70" cy="60" rx="10" ry="5"/><ellipse cx="132" cy="66" rx="8" ry="4"/></g>` },
      earth: { name: '土元素裔', fabric: '#c9b08a', shade: '#8f7a56', hair: P.hairCrystal, detail: P.stoneSpots },
      fire: { name: '火元素裔', fabric: '#e0a080', shade: '#a8563a', hair: P.hairFlame, detail: (c) => `<g fill="#e3c27a" opacity=".8"><path d="M126 150 q6 -10 4 0 q6 -6 2 4 Z"/><path d="M70 170 q6 -10 4 0 q6 -6 2 4 Z"/></g>` },
      water: { name: '水元素裔', fabric: '#a8c8cc', shade: '#5f8f94', hair: P.hairWater, detail: P.gills }
    } };

  /* ---------- World-context humanoids (share silhouettes, distinct colour) ---------- */
  R['human-innistrad'] = { name: '人類(依尼翠)', fabric: '#ded6c8', shade: '#a89f8c', ears: P.roundEars, hatCovers: true,
    variants: {
      gavony: { name: '加渥尼', fabric: '#ded6c8', shade: '#a89f8c' },
      kessig: { name: '凱錫革', fabric: '#cfc8b0', shade: '#968c70', detail: P.furRuff },
      nephalia: { name: '涅非利亞', fabric: '#cfd6d8', shade: '#8f9a9c' },
      stensia: { name: '史頓襄', fabric: '#d2c0c0', shade: '#948080', eye: '#a8565a' }
    } };
  R['human-amonkhet'] = { name: '人類(阿芒凱)', fabric: '#e2cfae', shade: '#a89474', ears: P.roundEars,
    detail: (c) => `<g fill="none" stroke="#b08d57" stroke-width="3"><circle cx="100" cy="42" r="9"/><path d="M100 51 V58"/></g>` };
  R['human-ixalan'] = { name: 'Human (Ixalan)', fabric: '#cfae8c', shade: '#95785a', ears: P.roundEars,
    detail: (c) => `<g fill="#a8563a" opacity=".65"><path d="M70 64 q10 -6 20 0 M110 62 q10 -6 20 0"/></g>` };

  /* ---------- Alias table: every race_zh / race_en string in data/races.json ---------- */
  const A = window.RACE_ALIAS;
  const put = (k, id) => { A[k] = id; };
  [['阿蘭寇拉鷹人', 'aarakocra'], ['Aarakocra', 'aarakocra'],
   ['元素裔', 'genasi'], ['Genasi', 'genasi'],
   ['精靈(贊迪卡)', 'elf'], ['Elf (Zendikar)', 'elf'], ['贊迪卡精靈', 'elf'],
   ['精靈(卡拉德許)', 'elf'], ['Elf (Kaladesh)', 'elf'], ['卡拉德許精靈', 'elf'],
   ['歌利亞', 'goliath'], ['Goliath', 'goliath'],
   ['Shifter', 'shifter'], ['換形者', 'shifter'],
   ['熊地精', 'bugbear'], ['Bugbear', 'bugbear'],
   ['阿斯莫', 'aasimar'], ['Aasimar', 'aasimar'], ['阿思莫', 'aasimar'],
   ['費爾伯格', 'firbolg'], ['Firbolg', 'firbolg'],
   ['哥布林', 'goblin'], ['Goblin', 'goblin'],
   ['大哥布林', 'hobgoblin'], ['Hobgoblin', 'hobgoblin'],
   ['天狗', 'kenku'], ['Kenku', 'kenku'],
   ['狗頭人', 'kobold'], ['Kobold', 'kobold'],
   ['蜥蜴人', 'lizardfolk'], ['Lizardfolk', 'lizardfolk'],
   ['獸人', 'orc'], ['Orc', 'orc'],
   ['斑貓人', 'tabaxi'], ['Tabaxi', 'tabaxi'],
   ['梭螺魚人', 'triton'], ['Triton', 'triton'],
   ['純血蛇人', 'yuan-ti'], ['Yuan-ti Pureblood', 'yuan-ti'], ['Yuan-Ti Pureblood', 'yuan-ti'],
   ['Changeling', 'changeling'], ['變身靈', 'changeling'],
   ['Warforged', 'warforged'], ['戰俑', 'warforged'], ['構裝體', 'warforged'],
   ['Revenant', 'revenant'], ['亡魂', 'revenant'],
   ['Minotaur (Krynn)', 'minotaur-krynn'], ['米諾陶(Krynn)', 'minotaur-krynn'],
   ['Merfolk', 'merfolk'], ['Merfolk (Zendikar)', 'merfolk-zendikar'], ['人魚(贊迪卡)', 'merfolk-zendikar'],
   ['Goblin (Zendikar)', 'goblin-zendikar'], ['哥布林(贊迪卡)', 'goblin-zendikar'],
   ['Kor', 'kor'],
   ['Vampire (Zendikar)', 'vampire-zendikar'], ['吸血鬼(贊迪卡)', 'vampire-zendikar'],
   ['Aetherborn', 'aetherborn'], ['以太裔', 'aetherborn'],
   ['Dwarf (Kaladesh)', 'dwarf'], ['矮人(卡拉德許)', 'dwarf'],
   ['維多肯', 'vedalken'], ['Vedalken', 'vedalken'],
   ['人類(依尼翠)', 'human-innistrad'], ['Human (Innistrad)', 'human-innistrad'],
   ['人類(阿芒凱)', 'human-amonkhet'], ['Human (Amonkhet)', 'human-amonkhet'],
   ['艾文', 'aven'], ['Aven', 'aven'], ['鳥人', 'aven'], ['艾文(阿芒凱)', 'aven'],
   ['胡狼人', 'khenra'], ['Khenra', 'khenra'],
   ['米諾陶(阿芒凱)', 'minotaur-amonkhet'], ['Minotaur (Amonkhet)', 'minotaur-amonkhet'],
   ['納迦', 'naga'], ['Naga', 'naga'],
   ['Gith', 'gith'], ['吉斯人', 'gith'],
   ['龜人', 'tortle'], ['Tortle', 'tortle'],
   ['格龍蛙人', 'grung'], ['Grung', 'grung'],
   ['狂蛙人', 'bullywug'], ['Bullywug', 'bullywug'],
   ['豺狼人', 'gnoll'], ['Gnoll', 'gnoll'],
   ['石盲蠻族', 'grimlock'], ['Grimlock', 'grimlock'],
   ['寇濤魚人', 'kuo'], ['Kuo-Toa', 'kuo'], ['寇濤魚人', 'kuo'],
   ['骷髏', 'skeleton'], ['Skeleton', 'skeleton'],
   ['戰蜥人', 'troglodyte'], ['Troglodyte', 'troglodyte'],
   ['殭屍', 'zombie'], ['Zombie', 'zombie'],
   ['Human (Ixalan)', 'human-ixalan'], ['人類(伊夏蘭)', 'human-ixalan'],
   ['Vampire (Ixalan)', 'vampire-ixalan'], ['吸血鬼(伊夏蘭)', 'vampire-ixalan'],
   ['Orc (Ixalan)', 'orc-ixalan'], ['獸人(伊夏蘭)', 'orc-ixalan'],
   ['Goblin (Ixalan)', 'goblin-ixalan'], ['哥布林(伊夏蘭)', 'goblin-ixalan'],
   ['賽壬', 'siren'], ['Siren', 'siren'],
   ['Merfolk (Ixalan)', 'merfolk-ixalan'], ['人魚(伊夏蘭)', 'merfolk-ixalan'],
   ['Centaur', 'centaur'], ['半人馬', 'centaur'],
   ['Minotaur', 'minotaur'], ['米諾陶', 'minotaur'],
   ['地侏(地底)', 'gnome'], ['Gnome (Deep)', 'gnome'],
   ['人魚', 'merfolk'], ['Merfolk', 'merfolk'],
   ['Kalashtar', 'kalashtar'],
   ['Loxodon', 'loxodon'], ['象族', 'loxodon'], ['洛卡桑', 'loxodon'],
   ['Simic Hybrid', 'simic-hybrid'], ['析米克混合體', 'simic-hybrid'],
   ['Viashino', 'viashino'],
   ['薩特', 'satyr'], ['Satyr', 'satyr'],
   ['吸血鬼', 'vampire'], ['Vampire', 'vampire']
  ].forEach(([k, id]) => put(k, id));

  /* ---------- Subrace variant table: keyed by parent race id ---------- */
  // (parent) -> { (zh|en|subname) -> variantId }. Built explicitly, then exposed.
  const S = {
    elf: {
      '高等': 'high', 'High': 'high', '高等精靈': 'high', 'High Elf': 'high', '日精靈': 'high', '月精靈': 'high',
      '木': 'wood', 'Wood': 'wood', '木精靈': 'wood', 'Wood Elf': 'wood',
      '卓爾': 'drow', 'Drow': 'drow', '卓爾精靈': 'drow', 'Drow Elf': 'drow',
      '雅靈': 'eladrin', 'Eladrin': 'eladrin',
      '翼精靈': 'avariel', 'Avariel': 'avariel',
      '野精靈': 'grugach', 'Grugach': 'grugach',
      '海': 'sea', 'Sea': 'sea', '海精靈': 'sea', 'Sea Elf': 'sea',
      '影靈': 'shadar-kai', 'Shadar-kai': 'shadar-kai', '影族': 'shadar-kai',
      '艾瑞尼': 'aereni', 'Aereni': 'aereni',
      '維歐諾爾': 'valenar', 'Valenar': 'valenar',
      '影龍紋': 'mark-shadow', 'Mark of Shadow': 'mark-shadow',
      '玖瑞加族': 'joraga', '玖瑞加': 'joraga', 'Joraga Nation': 'joraga',
      '慕達雅族': 'muldaya', '慕達雅': 'muldaya', 'Mul Daya Nation': 'muldaya',
      '特裘如族': 'tajuru', '特裘如': 'tajuru', 'Tajuru Nation': 'tajuru',
      '畢莎塔爾與塔拉哈爾': 'bishtahar', 'Bishtahar and Tirahar': 'bishtahar',
      '法達拉爾': 'vadahar', 'Vadahar': 'vadahar'
    },
    dwarf: {
      '丘陵': 'hill', 'Hill': 'hill', '丘陵矮人': 'hill', 'Hill Dwarf': 'hill',
      '高山': 'mountain', 'Mountain': 'mountain', '高山矮人': 'mountain', 'Mountain Dwarf': 'mountain',
      '灰': 'duergar', 'Duergar': 'duergar', '灰矮人': 'duergar',
      'Mark of Warding': 'mark-warding', '守護龍紋': 'mark-warding'
    },
    halfling: {
      '輕足': 'lightfoot', 'Lightfoot': 'lightfoot',
      '強魄': 'stout', 'Stout': 'stout',
      '鬼智': 'ghostwise', 'Ghostwise': 'ghostwise',
      '治療龍紋': 'mark-healing', 'Mark of Healing': 'mark-healing',
      '款待龍紋': 'mark-hospitality', 'Mark of Hospitality': 'mark-hospitality'
    },
    gnome: {
      '林': 'forest', 'Forest': 'forest', '森林地侏': 'forest',
      '岩': 'rock', 'Rock': 'rock', '岩石地侏': 'rock',
      '地底': 'deep', 'Deep': 'deep', '地底/斯奈布力': 'deep', '斯奈布力': 'deep', 'Svirfneblin': 'deep',
      'Deep/Svirfneblin': 'deep', 'Deep Gnome': 'deep',
      'Mark of Scribing': 'mark-scribing', '抄寫龍紋': 'mark-scribing', 'Mark of Scribing/Mark of Scribing': 'mark-scribing'
    },
    'half-elf': {
      '木精靈血統': 'wood', 'Wood Elf Descent': 'wood',
      '月精靈或日精靈血統': 'high', 'Moon Elf or Sun Elf Descent': 'high',
      '卓爾血統': 'drow', 'Drow Descent': 'drow',
      '水生精靈血統': 'aquatic', 'Aquatic Elf Descent': 'aquatic',
      '偵查龍紋': 'mark-detection', 'Mark of Detection': 'mark-detection',
      '暴風龍紋': 'mark-storm', 'Mark of Storm': 'mark-storm'
    },
    dragonborn: {
      'red': 'red', 'Red': 'red', '紅': 'red', '紅龍': 'red', '紅龍裔': 'red',
      'blue': 'blue', 'Blue': 'blue', '藍': 'blue', '藍龍': 'blue',
      'green': 'green', 'Green': 'green', '綠': 'green', '綠龍': 'green',
      'black': 'black', 'Black': 'black', '黑': 'black', '黑龍': 'black',
      'white': 'white', 'White': 'white', '白': 'white', '白龍': 'white',
      'brass': 'brass', 'Brass': 'brass', '黃銅': 'brass', '黃銅龍': 'brass',
      'bronze': 'bronze', 'Bronze': 'bronze', '青銅': 'bronze', '青銅龍': 'bronze',
      'copper': 'copper', 'Copper': 'copper', '赤銅': 'copper', '赤銅龍': 'copper',
      'gold': 'gold', 'Gold': 'gold', '金': 'gold', '金龍': 'gold',
      'silver': 'silver', 'Silver': 'silver', '銀': 'silver', '銀龍': 'silver'
    },
    'half-orc': {
      '尋覓龍紋': 'mark-finding', 'Mark of Finding': 'mark-finding'
    },
    human: {
      '變體': 'variant', 'Variant': 'variant',
      '尋覓龍紋': 'mark-finding', 'Mark of Finding': 'mark-finding',
      'Mark of Handling': 'mark-handling', '馴獸龍紋': 'mark-handling',
      'Mark of Making': 'mark-making', '製作龍紋': 'mark-making',
      'Mark of Passage': 'mark-passage', '通行龍紋': 'mark-passage',
      'Mark of Sentinel': 'mark-sentinel', '哨兵龍紋': 'mark-sentinel',
      '凱爾頓': 'keldon', 'Keldon': 'keldon'
    },
    genasi: {
      '氣': 'air', 'Air': 'air', '風': 'air',
      '土': 'earth', 'Earth': 'earth',
      '火': 'fire', 'Fire': 'fire',
      '水': 'water', 'Water': 'water'
    },
    tiefling: {
      '變體': 'variant', 'Variant': 'variant',
      'Abyssal': 'abyssal', '深淵': 'abyssal', '深淵血統': 'abyssal',
      'Asmodeus': 'asmodeus', '阿斯莫德': 'asmodeus',
      'Baalzebul': 'baalzebul', '巴力西卜': 'baalzebul',
      'Dispater': 'dispater', '狄斯帕特': 'dispater',
      'Fierna': 'fierna', '菲爾娜': 'fierna',
      'Glasya': 'glasya', '格萊希亞': 'glasya',
      'Levistus': 'levistus', '萊維斯圖斯': 'levistus',
      'Mammon': 'mammon', '瑪門': 'mammon',
      'Mephistopheles': 'mephistopheles', '梅菲斯托費勒斯': 'mephistopheles',
      'Zariel': 'zariel', '扎瑞爾': 'zariel'
    },
    aasimar: {
      '墮落': 'fallen', 'Fallen': 'fallen',
      '守護者': 'protector', 'Protector': 'protector',
      '天譴': 'scourge', 'Scourge': 'scourge'
    },
    gith: {
      'Githyanki': 'githyanki', '吉斯洋基': 'githyanki',
      'Githzerai': 'githzerai', '吉斯澤萊': 'githzerai'
    },
    aven: {
      '朱鷺首': 'ibis', 'Ibis-Headed': 'ibis',
      '鷹首': 'hawk', 'Hawk-Headed': 'hawk'
    },
    'merfolk-zendikar': { 'Cosi Creed': 'cosi', 'Emeria Creed': 'emeria', 'Ula Creed': 'ula', 'Cosi': 'cosi', 'Emeria': 'emeria', 'Ula': 'ula' },
    'goblin-zendikar': { 'Grotag Tribe': 'grotag', 'Lavastep Tribe': 'lavastep', 'Tuktuk Tribe': 'tuktuk', 'Grotag': 'grotag', 'Lavastep': 'lavastep', 'Tuktuk': 'tuktuk' },
    'merfolk-ixalan': { 'Green': 'green', 'Blue': 'blue' },
    'human-innistrad': { '加渥尼': 'gavony', 'Gavony': 'gavony', '凱錫革': 'kessig', 'Kessig': 'kessig', '涅非利亞': 'nephalia', 'Nephalia': 'nephalia', '史頓襄': 'stensia', 'Stensia': 'stensia' },
    shifter: {
      'Razorclaw': 'razorclaw', 'Wildhunt': 'wildhunt', 'Beasthide': 'beasthide', 'Cliffwalk': 'cliffwalk',
      'Longstride': 'longstride', 'Longtooth': 'longtooth', 'Swiftstride': 'swiftstride',
      '鋸爪': 'razorclaw', '野獵': 'wildhunt', '獸皮': 'beasthide', '崖行': 'cliffwalk', '遠行': 'longstride', '長牙': 'longtooth', '疾行': 'swiftstride'
    },
    warforged: { 'Envoy': 'envoy', 'Juggernaut': 'juggernaut', 'Skirmisher': 'skirmisher', '使者': 'envoy', '巨像': 'juggernaut', '游擊': 'skirmisher' }
  };

  /* ---------- Resolution ---------- */
  const norm = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' ');
  const stripCtx = (s) => String(s || '').replace(/[（(][^）)]*[）)]/g, '').trim();
  function raceNameMapped(name) {
    const n = String(name || '').trim();
    if (!n) return false;
    return !!(A[n] || A[norm(n)] || A[stripCtx(n)] || A[norm(stripCtx(n))] || R[n]);
  }
  // Returns [raceId, context] — context from 世界觀括號 e.g. 精靈(贊迪卡) / Elf (Zendikar)
  function resolveRace(name) {
    const n = String(name || '').trim();
    if (!n) return ['human', ''];
    const raw = A[n] || A[norm(n)] || R[n] || null;
    if (raw) return [raw, ''];
    // With 世界觀括號: pick base race but remember context
    const ctx = (String(n).match(/[（(]([^）)]*)[）)]/) || [])[1] || '';
    const base = stripCtx(n);
    const bid = A[base] || A[norm(base)] || R[base] || null;
    if (bid) return [bid, ctx];
    return ['human', ''];
  }
  // Parse a stored subrace string in any known shape:
  //   海 / 海（MTF）/ 海（海｜MTF）/ 海（Sea｜MTF）/ 木精靈 / Wood Elf / 海精靈
  function parseSubrace(sub) {
    const s = String(sub == null ? '' : sub).trim();
    if (!s) return { name: '', extra: '', raw: '' };
    const m = s.match(/^([^（(]+?)\s*[（(]((?:[^｜）(]+｜)?[^）)]+)[）)]$/);
    if (m) {
      const parts = m[2].split('｜');
      return { name: m[1].trim(), extra: (parts.length > 1 ? parts[1] : parts[0]).trim(), raw: s };
    }
    return { name: s, extra: '', raw: s };
  }
  // Match a subrace entry to a variant id on its parent race
  function resolveSubrace(raceId, subName, subEn) {
    // Parent may be a race id (elf) or a display name (精靈 / Merfolk (Zendikar)); alias table wins so
    // world-context parents keep their own variant table (merfolk-zendikar etc.)
    const key = String(raceId || '').trim();
    const target = A[key] || A[norm(key)] || A[stripCtx(key)] || A[norm(stripCtx(key))] || (R[key] ? key : 'human');
    const table = S[target] || {};
    const cands = [];
    for (const v of [subName, subEn]) {
      if (v == null) continue;
      const t = String(v).trim();
      if (!t) continue;
      cands.push(t, stripCtx(t));
    }
    const p = parseSubrace(subName), pe = parseSubrace(subEn);
    cands.push(p.name, pe.name);
    for (const c of cands) {
      if (table[c]) return { id: table[c], race: target };
      if (table[norm(c)]) return { id: table[norm(c)], race: target };
    }
    // Try alternate parents with the same subrace (e.g. 精靈(贊迪卡) requested as 精靈)
    for (const parent of Object.keys(S)) if (parent !== target && S[parent][subName]) return { id: S[parent][subName], race: parent };
    // No explicit entry: fall back to base look but mark unresolved (tests verify this never happens for races.json data)
    return { id: '', race: target };
  }
  function subraceMapped(raceName, subName, subEn) {
    const r = resolveSubrace(raceName, subName, subEn);
    return !!r.id && !!(R[r.race] && R[r.race].variants && R[r.race].variants[r.id]);
  }

  // Also register aliases for the variant-bearing world races' zh names used inside races.json
  put('精靈', 'elf'); put('矮人', 'dwarf'); put('半身人', 'halfling'); put('地侏', 'gnome');
  put('半精靈', 'half-elf'); put('半獸人', 'half-orc'); put('龍裔', 'dragonborn');
  put('人類', 'human'); put('提夫林', 'tiefling');

  window.PlushRaces = { resolveRace, resolveSubrace, parseSubrace, subraceMapped, raceNameMapped, SUBRACE: S };
})();
