// Prototype page wiring: combo grid + free mix selects
(function () {
  const R = window.RACES, C = window.CLASSES;
  const card = (r, c) => `<figure class="card">${window.renderDoll(r, c)}
    <figcaption class="tag">${R[r].name}・${C[c].name}</figcaption></figure>`;
  const combos = [];
  for (const r of Object.keys(R)) for (const c of Object.keys(C)) combos.push(card(r, c));
  document.getElementById('grid').innerHTML = combos.join('');
  const rs = document.getElementById('race'), cs = document.getElementById('cls');
  const opt = (o) => Object.entries(o).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
  rs.innerHTML = opt(R);
  cs.innerHTML = opt(C);
  const stage = document.getElementById('stage');
  const draw = () => { stage.innerHTML = card(rs.value, cs.value); };
  rs.addEventListener('change', draw);
  cs.addEventListener('change', draw);
  draw();
})();
