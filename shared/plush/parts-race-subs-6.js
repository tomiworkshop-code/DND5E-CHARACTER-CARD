// Race part library C6: dragonmark cheek badges (twelve distinct shapes), element hair,
// humanoid variants and Keldon tribal parts, tiefling tail ends. Parts only.
(function () {
  const SW = 'stroke-width="3" stroke-linejoin="round"';
  const S = window.PLUSH_SUBS = window.PLUSH_SUBS || {};
  const P = window.PlushParts || (window.PlushParts = {});
  P.S = S;

  /* ================= Dragonmarks: felt badge on the outer cheek ================= */
  // Each mark is a distinct SHAPE (spiral, ring, petal, cog, gate, shield, drop, cup, quill,
  // eye, bolt, crescent) on a 28x30 felt patch (reads at 104x124). Drawn on the `mark` layer,
  // which paints AFTER fighter/wizard outfits, so the chest patch stays visible in any class.
  // Chest band x80-120 / y150-184 keeps clear of eyes and mouth; the mark() wrapper scales each
  // 17x25 design up 1.6x around its centre.
  const UP = 'transform="translate(146 150) scale(1.6) translate(-149.5 -129.5)"';
  const badge = (inner, ink, line) => `<g class="dmk">
    <rect x="132" y="150" width="28" height="30" rx="5" fill="#f4ead8" stroke="${ink}" stroke-width="2.4"/>
    <g fill="none" stroke="${line}" stroke-width="1.6" stroke-dasharray="3 2.6"><rect x="136" y="154" width="20" height="22" rx="3.5"/></g>
    <g ${UP}>${inner}</g></g>`;
  S.mark = {
    finding: (c) => badge(`<circle cx="149.5" cy="129.5" r="7" fill="#a8c0a0" stroke="#5f7a52" stroke-width="1.6"/><path d="M149.5 121 L152 129.5 L149.5 138 L147 129.5 Z" fill="#5f7a52"/><circle cx="149.5" cy="129.5" r="1.6" fill="#f4ead8"/>`, '#7f9a6c', '#a8c0a0'),
    handling: (c) => badge(`<g fill="#c9a86a"><ellipse cx="149.5" cy="123" rx="2.4" ry="4"/><ellipse cx="156" cy="129.5" rx="2.4" ry="4" transform="rotate(72 156 129.5)"/><ellipse cx="149.5" cy="136" rx="2.4" ry="4"/><ellipse cx="143" cy="129.5" rx="2.4" ry="4" transform="rotate(72 143 129.5)"/></g><circle cx="149.5" cy="129.5" r="2" fill="#b08d57"/>`, '#b08d57', '#d8bc84'),
    making: (c) => badge(`<g fill="#b08d57">${[0, 45, 90, 135].map((a) => `<rect x="148.2" y="121" width="2.6" height="4" transform="rotate(${a} 149.5 129.5)"/>`).join('')}</g>
      <circle cx="149.5" cy="129.5" r="4.2" fill="none" stroke="#b08d57" stroke-width="2"/>`, '#b08d57', '#d8bc84'),
    passage: (c) => badge(`<path d="M144 139 V128 Q144 121 149.5 121 Q155 121 155 128 V139" fill="none" stroke="#9ec3c9" stroke-width="2.4"/><path d="M143 135 H156" stroke="#9ec3c9" stroke-width="1.8"/>`, '#7fa8ae', '#b8d4d8'),
    sentinel: (c) => badge(`<path d="M149.5 121 L155 124 V131 Q155 137 149.5 140 Q144 137 144 131 V124 Z" fill="#a8565a" stroke="#7d3f42" stroke-width="1.4"/><path d="M147 130 L149 133 L152 127" fill="none" stroke="#f4ead8" stroke-width="1.6"/>`, '#a8565a', '#c88a8a'),
    warding: (c) => badge(`<path d="M149.5 121 Q154 125 154 129 Q154 135 149.5 139 Q145 135 145 129 Q145 125 149.5 121 Z" fill="none" stroke="#7f9a6c" stroke-width="1.8"/><path d="M149.5 125 Q152 128 149.5 134 Q147 128 149.5 125 Z" fill="#7f9a6c"/>`, '#7f9a6c', '#a8c0a0'),
    healing: (c) => badge(`<path d="M146 138 Q143 126 149.5 121 Q156 126 153 138 Q149.5 135 146 138 Z" fill="#c98f8f" stroke="#9c6a6a" stroke-width="1.4"/><path d="M149.5 126 V135" stroke="#f4ead8" stroke-width="1.2"/>`, '#c98f8f', '#dcb0b0'),
    hospitality: (c) => badge(`<path d="M145 124 H154 V132 Q149.5 137 145 132 Z" fill="#d9a25a" stroke="#a87a3a" stroke-width="1.4"/><path d="M149.5 121 V124" stroke="#a87a3a" stroke-width="1.6"/>`, '#d9a25a', '#e8c08a'),
    scribing: (c) => badge(`<path d="M154 121 Q144 128 144 139 Q151 136 154 121 Z" fill="#8fa8c9" stroke="#5f7296" stroke-width="1.4"/><path d="M152 124 L146 137" stroke="#f4ead8" stroke-width="1"/>`, '#8fa8c9', '#b8c8e0'),
    detection: (c) => badge(`<ellipse cx="149.5" cy="129.5" rx="6" ry="3.6" fill="none" stroke="#9fb39a" stroke-width="1.8"/><circle cx="149.5" cy="129.5" r="2" fill="#9fb39a"/>`, '#7f9a7a', '#c0d0bc'),
    storm: (c) => badge(`<path d="M151 120 L145 129.5 H149 L146 139 L154 128 H150 Z" fill="#8fa8c9" stroke="#5f7296" stroke-width="1.2"/>`, '#8fa8c9', '#b8c8e0'),
    shadow: (c) => badge(`<path d="M152 121 Q144 126 144 134 Q148 139 152 136 Q147 131 152 121 Z" fill="#6f5f86" stroke="#4a3f5c" stroke-width="1.4"/>`, '#6f5f86', '#a89ac0')
  };
})();
