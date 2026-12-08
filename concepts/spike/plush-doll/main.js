// Prototype page wiring: single-class grid, multiclass showcase, free mix
(function () {
  const R = window.RACES, C = window.CLASSES;
  const tagOf = (b) => b.map((x) => {
    const s = x.sub && C[x.id].subs ? C[x.id].subs[x.sub] : null;
    return `${s ? s.name : C[x.id].name} ${x.level}`;
  }).join('＋');
  const card = (r, b) => `<figure class="card">${window.renderDoll(r, b)}
    <figcaption class="tag">${R[r].name}・${tagOf(b)}</figcaption></figure>`;
  const out = [];
  for (const r of Object.keys(R)) for (const c of Object.keys(C)) out.push(card(r, [{ id: c, level: 1 }]));
  document.getElementById('grid').innerHTML = out.join('');
  const multi = [{ id: 'rogue', level: 7, sub: 'arcane-trickster' }, { id: 'artificer', level: 3 }];
  document.getElementById('multi').innerHTML = Object.keys(R).map((r) => card(r, multi)).join('') +
    card('elf', [{ id: 'wizard', level: 5 }, { id: 'fighter', level: 2 }, { id: 'artificer', level: 1 }]);
  const $ = (id) => document.getElementById(id);
  const opt = (o, none) => (none ? '<option value="">無</option>' : '') +
    Object.entries(o).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
  $('race').innerHTML = opt(R);
  $('c1').innerHTML = opt(C);
  $('c2').innerHTML = opt(C, true);
  const subs = () => {
    const s = C[$('c1').value].subs || {};
    $('s1').innerHTML = '<option value="">（未選）</option>' + opt(s);
  };
  const draw = () => {
    const b = [{ id: $('c1').value, level: +$('l1').value || 1, sub: $('s1').value }];
    if ($('c2').value) b.push({ id: $('c2').value, level: +$('l2').value || 1 });
    $('stage').innerHTML = card($('race').value, b);
  };
  $('c1').addEventListener('change', () => { subs(); draw(); });
  for (const id of ['race', 's1', 'l1', 'c2', 'l2']) $(id).addEventListener('input', draw);
  $('c1').value = 'rogue'; subs(); $('s1').value = 'arcane-trickster';
  $('l1').value = 7; $('c2').value = 'artificer'; $('l2').value = 3;
  draw();
})();
