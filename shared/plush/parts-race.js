// Race layers: fabric colour, ears, horns, back parts (tail), and subrace variants for the
// original 9 races. Variants override only colour/ears/horns/tail/small details.
(function () {
  const sw = 'stroke-width="3" stroke-linejoin="round"';
  const P = window.PlushParts;
  window.RACES = window.RACES || {};

  // ---- Human ----------------------------------------------------------------
  window.RACES.human = {
    name: '人類', fabric: '#f1d3b5', shade: '#c9a283', ears: P.roundEars, back: () => '',
    variants: {}
  };
  // ---- Elf ------------------------------------------------------------------
  window.RACES.elf = {
    name: '精靈', fabric: '#f7e6d3', shade: '#cdb090', ears: P.pointEars(42), back: () => '',
    variants: {
      high: { name: '高等精靈', fabric: '#f7e6d3', shade: '#c0a074', detail: (c) => `<g fill="#e3c27a" stroke="#b08d57" stroke-width="1.5"><circle cx="100" cy="48" r="4"/></g>` },
      wood: { name: '木精靈', fabric: '#e9ddb8', shade: '#a89a68', hair: P.hairLeaf, detail: (c) => P.stripes(c, { color: '#7f9a6c' }) },
      drow: { name: '卓爾', fabric: '#b6a3c9', shade: '#6f5f86', eye: '#b05a8a', detail: (c) => `<g fill="#f4ead8" opacity=".7"><circle cx="100" cy="70" r="1.6"/><circle cx="108" cy="64" r="1.2"/></g>` },
      sea: { name: '海精靈', fabric: '#cfe6df', shade: '#7fa9a4', ears: P.finEars, detail: (c) => P.gills(c) },
      'shadar-kai': { name: '影靈', fabric: '#b9b0c4', shade: '#6a6279', hair: P.hairDark, detail: P.necroStitches },
      eladrin: { name: '雅靈', fabric: '#d9e6d0', shade: '#8fa87e', hair: P.hairLeaf, detail: (c) => `<g fill="#e3c27a" opacity=".8"><circle cx="130" cy="74" r="2"/><circle cx="138" cy="88" r="1.4"/></g>` },
      avariel: { name: '翼精靈', fabric: '#f2ead6', shade: '#c2b48c', back: P.wingsFeather },
      grugach: { name: '野精靈', fabric: '#dfd2a8', shade: '#9e8f62', ears: P.pointEars(50), hair: P.hairLeaf },
      aereni: { name: '艾瑞尼', fabric: '#efe2cf', shade: '#c0a582', hair: P.hairDark, detail: (c) => P.necroStitches(c) },
      valenar: { name: '維歐諾爾', fabric: '#eadbbf', shade: '#b39a70', detail: (c) => `<path d="M64 146 q36 -8 72 0" fill="none" stroke="#b08d57" stroke-width="3"/>` },
      'mark-shadow': { name: '影龍紋', fabric: '#d3cddc', shade: '#8a8299', detail: (c) => `<path d="M126 150 q10 8 4 18 q12 4 6 14" fill="none" stroke="#6f5f86" stroke-width="2.5"/>` },
      joraga: { name: '玖瑞加', fabric: '#d8e0b8', shade: '#98a56c', hair: P.hairLeaf, detail: (c) => P.stripes(c, { color: '#6f8569' }) },
      muldaya: { name: '慕達雅', fabric: '#e6dcc0', shade: '#ae9f74', hair: P.hairLeaf, detail: (c) => P.spots(c, { color: '#8f7f4a' }) },
      tajuru: { name: '特裘如', fabric: '#cfe0c8', shade: '#87a081', hair: P.hairLeaf, detail: (c) => P.spots(c, { color: '#5f7f5a' }) },
      bishtahar: { name: '畢莎塔爾與塔拉哈爾', fabric: '#efe8d8', shade: '#c4b494', detail: (c) => `<g fill="#b08d57"><circle cx="100" cy="58" r="3"/></g>` },
      vadahar: { name: '法達拉爾', fabric: '#ded6c2', shade: '#a89a7a', hair: P.hairWisp }
    }
  };
  // ---- Tiefling -------------------------------------------------------------
  const tieHorn = (tint, edge, ring) => (c, hat) => P.hornsTiefling(c, hat, { tint, edge, ring });
  window.RACES.tiefling = {
    name: '提夫林', fabric: '#c7a0b6', shade: '#94687f', ears: P.pointEars(20),
    horns: P.hornsTiefling, back: P.tailTiefling,
    variants: {
      asmodeus: { name: '阿斯莫德', horns: tieHorn('#6b4a5a', '#3f2b36', '#b08d57') },
      baalzebul: { name: '巴力西卜', fabric: '#b6a28a', shade: '#826f5a', horns: tieHorn('#8a6a4a', '#4f3a28', '#c9a86a') },
      dispater: { name: '狄斯帕特', fabric: '#c2b0c0', shade: '#8b7890', horns: tieHorn('#5a4a5f', '#332a37', '#9fb39a') },
      fierna: { name: '菲爾娜', fabric: '#d0a8b8', shade: '#9c7084', horns: tieHorn('#7a4a62', '#4a2a3a', '#e3c27a') },
      glasya: { name: '格萊希亞', fabric: '#c4a8c0', shade: '#96788f', horns: tieHorn('#6a4a6a', '#3a2a3a', '#d9a25a') },
      levistus: { name: '萊維斯圖斯', fabric: '#b6c6d0', shade: '#7d919d', horns: tieHorn('#5a6a7a', '#2f3c48', '#cfe0e6') },
      mammon: { name: '瑪門', fabric: '#c9b48a', shade: '#94805a', horns: tieHorn('#8a6a3a', '#4f3a20', '#e3c27a') },
      mephistopheles: { name: '梅菲斯托費勒斯', fabric: '#b89a8a', shade: '#84685c', horns: tieHorn('#5f4038', '#33221e', '#b08d57') },
      zariel: { name: '扎瑞爾', fabric: '#d0a08a', shade: '#9a6a56', horns: tieHorn('#7a4030', '#4a2418', '#e3c27a') },
      abyssal: { name: '深淵', fabric: '#a89ac0', shade: '#6f6290', horns: tieHorn('#3f3560', '#221c38', '#9ec3c9') },
      variant: { name: '提夫林變體', fabric: '#cbb0b8', shade: '#9a7f88', detail: (c) => P.stripes(c, { color: '#94687f' }) }
    }
  };
})();
