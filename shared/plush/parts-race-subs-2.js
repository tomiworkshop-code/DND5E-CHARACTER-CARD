// Race part library C2: applies the subrace parts to RACES variants, by group. Load order (after
// parts-race-dataset.js, before class-*.js): parts-race-subs.js, -3, -4, -5, -6, -7, -8, -2.
// The library lives on window.PLUSH_SUBS; parts are read at render time (inside detail / horns /
// back / own closures), never captured at load time.
(function () {
  const S = window.PLUSH_SUBS || {};
  const R = window.RACES || {};
  const P = window.PlushParts || {};
  const H = S.horns, C = S.crest;
  // Dragon-only silhouettes (brass fan crown / bronze back-swept horns) live on S.dragonHorns.
  const HK = (k) => (S.dragonHorns && S.dragonHorns[k]) || H[k];
  const V = (race, id) => (R[race] && R[race].variants && R[race].variants[id]) || null;
  // Merge onto an existing variant, or create one (base-only races still get their subraces).
  const set = (race, id, o) => {
    if (!R[race]) return;
    R[race].variants = R[race].variants || {};
    R[race].variants[id] = Object.assign({}, R[race].variants[id] || {}, o);
  };

  /* ---- Dragonborn: ten different horn shapes + crest / fins / nose horn / metal felt ---- */
  const dragon = {
    red: ['dStraight', 'fin', 3, '#c08a7a'],
    blue: ['dCurl', 'spiny', 4, '#7f94b4'],
    green: ['dFork', 'sail', 5, '#7fa87f'],
    black: ['dSweep', 'spade', 3, '#6f6f6f'],
    white: ['dStub', 'ridged', 4, '#c8ccc8'],
    brass: ['dFanCrown', 'ridge', 3, '#c9b47a', 'brass'],
    bronze: ['dBackHorn', 'twin', 4, '#a8a878', 'bronze'],
    copper: ['dAntler', 'goldfan', 5, '#c49a7a', 'copper'],
    gold: ['dBranch', 'sunFan', 3, '#e3c27a', 'gold'],
    silver: ['dCrescent', 'curl', 4, '#cfd6da', 'silver']
  };
  for (const id of Object.keys(dragon)) {
    const [k, crest, rows, sn, metal] = dragon[id];
    const e = {
      horns: (c, hat) => HK(k)(c, hat),
      detail: (c) => P.scalePatch(c, { y: 146 + rows * 2, rows }),
      orn: (c) => C[crest](c),
      snout: sn
    };
    if (metal) e.back = (c) => S.metalUnder(metal)(c);
    set('dragonborn', id, e);
  }
  // Extra silhouette cues: white gets the felt nose horn, black the cheek fins, blue the whiskers.
  set('dragonborn', 'white', { detail: (c) => P.scalePatch(c, { y: 154, rows: 4 }) + S.noseHorn(c) });
  set('dragonborn', 'black', { detail: (c) => P.scalePatch(c, { y: 152, rows: 3 }) + S.cheek.fins(c) });
  set('dragonborn', 'blue', { detail: (c) => P.scalePatch(c, { y: 154, rows: 4 }) + S.cheek.whiskers(c) });
  // Bronze: back-swept horns + low crown + jaw fish-fins, so it never reads as brass.
  set('dragonborn', 'bronze', { detail: (c) => P.scalePatch(c, { y: 154, rows: 4 }) + S.jawFin(c) });
  // Base dragonborn (no heritage): straight horns so the warrior helmet and sword still show them.
  if (R.dragonborn) {
    R.dragonborn.horns = (c, hat) => H.dStraight(c, hat);
    R.dragonborn.detail = (c) => P.scalePatch(c, { y: 150, rows: 4 });
    R.dragonborn.orn = (c) => C.fin(c);
  }

  /* ---- Tiefling: one horn silhouette and one tail end per overlord ---- */
  const tie = {
    asmodeus: ['dStraight', 'spade', '#6b4a5a'],
    baalzebul: ['tShard', 'hook', '#c9a86a'],
    dispater: ['tSmall', 'arrow', '#5a4a5f'],
    fierna: ['tFin', 'tuft', '#7a4a62'],
    glasya: ['tCrown', 'ring', '#6a4a6a'],
    levistus: ['tIce', 'shard', '#cfe0e6'],
    mammon: ['tRing', 'coin', '#e3c27a'],
    mephistopheles: ['tHalo', 'hook', '#b08d57'],
    zariel: ['tFlame', 'spade', '#e08a5a'],
    abyssal: ['tSmall', 'shard', '#9ec3c9']
  };
  const NAMES = { dispater: '狄斯帕特', glasya: '格萊希亞', levistus: '萊維斯圖斯', mammon: '瑪門', mephistopheles: '梅菲斯托費勒斯' };
  for (const id of Object.keys(tie)) {
    const [k, tail, tip] = tie[id];
    set('tiefling', id, { horns: (c, hat) => H[k](c, hat), tail: (c) => S.tail2[tail](c), tailTip: tip, tailEdge: '#3f2b36',
      name: (V('tiefling', id) || {}).name || NAMES[id] });
  }
  // Cap-aware hair/headdresses (orn is drawn after the head but hidden under a hat):
  //  - Glasya's sawtooth points live here, so a helmet covers them instead of poking through.
  //  - Mephistopheles wears a solid felt flame crown (was a floating dashed halo).
  set('tiefling', 'glasya', { orn: (c) => S.tieHair.saw(c) });
  set('tiefling', 'mephistopheles', { orn: (c) => S.flameCrown(c) });
  set('tiefling', 'variant', { horns: (c, hat) => H.dCrescent(Object.assign({}, c, { shade: '#9a7f88' }), hat), tailTip: '#cbb0b8' });
})(window.PlushParts || (window.PlushParts = {}));
