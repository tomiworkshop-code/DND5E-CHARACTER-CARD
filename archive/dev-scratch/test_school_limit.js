// 回歸：魔能騎士／詭術師學派限制與詭術師必學法師之手（2026-12-16）
const path = require('path'), fs = require('fs');
const REPO = path.join(__dirname, '../..');
const L = require(path.join(REPO, 'shared/level-rules.js'));
const WIZ = require(path.join(REPO, 'shared/levelup-wizard.js'));
const P = f => JSON.parse(fs.readFileSync(path.join(REPO, 'data', f), 'utf8'));
const CHOICES = P('class-choices.json'), SPELLS = P('spells.json').spells, FEATS = P('feats.json').feats;
let pass = 0, fail = 0; const fails = [];
function ok(n, c, x) { if (c) { pass++; console.log('  PASS ' + n); } else { fail++; fails.push(n); console.log('  FAIL ' + n + (x !== undefined ? '  -> ' + JSON.stringify(x).slice(0, 300) : '')); } }
const LOCAL = 'w_local_default';
function mk(cls, lv, sub, book, cantrips) {
  const c = { id: 'c_' + cls + lv + Math.random().toString(36).slice(2, 6), name: '測試', level: lv, hp: { current: 20, max: 20, temp: 0 },
    abilities: { str: 10, dex: 16, con: 14, int: 14, wis: 10, cha: 10 }, abilityBonus: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    classes: [{ name_en: cls, name: cls, level: lv }], spellbook: (book || []).map(n => ({ id: n, name: n, level: 1 })), spellsText: '',
    spellSlots: Array.from({ length: 9 }, (_, i) => ({ level: i + 1, max: 0, used: 0 })), feats: [], skills: {}, profSaves: {}, worldProgress: {}, inventory: [] };
  if (sub) c.classes[0].subclass_en = sub;
  if (cantrips) c.classes[0].cantrips = cantrips.map(n => ({ name_en: n, level: 0 }));
  return c;
}
function st(chars) { return WIZ.createWizardState({ characters: chars, worlds: [{ worldId: LOCAL, type: 'local', name: '單人' }], localWorldId: LOCAL, classChoices: CHOICES, spells: SPELLS, feats: FEATS, abilityDefs: [] }); }
function toSpells(s, cls, sub) {
  WIZ.open(s, { characterId: s.characters ? s.characters[0].id : undefined });
}
function walkToSpells(state, ch, cls, sub) {
  WIZ.open(state, { characterId: ch.id }); WIZ.chooseClass(state, cls);
  for (let g = 0; g < 10; g++) {
    const step = WIZ.currentStep(state);
    if (!step || step.kind === 'spells') return step;
    if (step.kind === 'subclass') { WIZ.chooseSubclass(state, sub); WIZ.next(state); continue; }
    if (step.kind === 'asi') { WIZ.setAsi(state, { type: 'score', a: 'dex' }); WIZ.next(state); continue; }
    if (step.kind === 'choice') { WIZ.setChoices(state, step.key, (step.options || []).slice(0, step.count)); WIZ.next(state); continue; }
    return step;
  }
}
const school = n => (SPELLS.find(s => s.name_en === n) || {}).school;

// ---- 規則層 ----
const at4 = L.schoolRuleFor('rogue', 'Arcane Trickster', 4);
ok('詭術師 4 級：惑控／幻術、不限學派名額 1', at4 && at4.schools.join() === 'E,I' && at4.anySchoolTotal === 1 && at4.requiredCantrip === 'Mage Hand', at4);
ok('魔能騎士 8 級：防護／塑能、名額 2', (r => r && r.schools.join() === 'A,V' && r.anySchoolTotal === 2)(L.schoolRuleFor('fighter', 'Eldritch Knight', 8)));
ok('20 級名額 4', L.schoolRuleFor('fighter', 'Eldritch Knight', 20).anySchoolTotal === 4);
ok('中文子職業名也認得（詭術師／魔能騎士）', !!L.schoolRuleFor('rogue', '詭術師', 3) && !!L.schoolRuleFor('fighter', '魔能騎士', 3));
ok('其他子職業無限制', L.schoolRuleFor('rogue', 'Thief', 5) === null && L.schoolRuleFor('wizard', 'School of Evocation', 5) === null);
ok('Magic Missile 是塑能、Charm Person 是惑控、Disguise Self 是幻術', school('Magic Missile') === 'V' && school('Charm Person') === 'E' && school('Disguise Self') === 'I');
let r = L.checkSchoolPicks({ classKey: 'rogue', subclass: 'Arcane Trickster', level: 4, spells: SPELLS, priorKnown: ['Charm Person', 'Disguise Self', 'Magic Missile'], pickedKnown: ['Shield'] });
ok('詭術師 3 級已用 1 個不限名額 → 4 級再選護盾術被拒', !r.ok && r.code === 'SPELL_SCHOOL_LIMIT', r);
r = L.checkSchoolPicks({ classKey: 'rogue', subclass: 'Arcane Trickster', level: 4, spells: SPELLS, priorKnown: ['Charm Person', 'Disguise Self', 'Magic Missile'], pickedKnown: ['Sleep'] });
ok('4 級選睡眠術（惑控）可以', r.ok, r);
r = L.checkSchoolPicks({ classKey: 'rogue', subclass: 'Arcane Trickster', level: 3, spells: SPELLS, priorKnown: [], pickedKnown: ['Magic Missile', 'Shield', 'Sleep'] });
ok('3 級三個中兩個越界被拒', !r.ok && r.code === 'SPELL_SCHOOL_LIMIT');
r = L.checkSchoolPicks({ classKey: 'fighter', subclass: 'Eldritch Knight', level: 8, spells: SPELLS, priorKnown: ['Shield', 'Magic Missile', 'Sleep', 'Thunderwave', 'Burning Hands'], pickedKnown: ['Find Familiar'] });
ok('魔能騎士 8 級第 2 個不限名額可用', r.ok && r.offRemaining === 1, r);
r = L.checkSchoolPicks({ classKey: 'rogue', subclass: 'Arcane Trickster', level: 3, spells: SPELLS, pickedCantrips: ['Fire Bolt', 'Light', 'Minor Illusion'], checkCantrips: true });
ok('詭術師戲法沒選法師之手被拒', !r.ok && r.code === 'SPELL_REQUIRED_CANTRIP', r);
r = L.checkSchoolPicks({ classKey: 'rogue', subclass: 'Arcane Trickster', level: 10, spells: SPELLS, priorCantrips: ['mage hand'], pickedCantrips: ['Fire Bolt'], checkCantrips: true });
ok('已會法師之手，之後加戲法不必再選', r.ok, r);

// ---- 精靈：盜賊 2→3 選詭術師 ----
{
  const ch = mk('rogue', 2); const s = st([ch]);
  const step = walkToSpells(s, ch, 'rogue', 'Arcane Trickster');
  ok('走到法術步驟', step && step.kind === 'spells', step && step.kind);
  ok('步驟帶學派規則（惑控／幻術、名額 1、必選法師之手）', step.schoolRule && step.schoolRule.schoolsZh.join() === '惑控,幻術' && step.schoolRule.offRemaining === 1 && step.schoolRule.requiredCantrip === 'Mage Hand', step.schoolRule);
  ok('法師之手排第一', step.cantripOptions[0].name_en === 'Mage Hand');
  ok('已知法術：限定學派排前', ['E', 'I'].includes(step.knownOptions[0].school));
  let x = WIZ.setSpells(s, { cantrips: ['Fire Bolt', 'Light', 'Minor Illusion'], known: ['Charm Person', 'Disguise Self', 'Sleep'] });
  ok('沒選法師之手被拒', !x.ok && x.error === 'SPELL_REQUIRED_CANTRIP', x);
  x = WIZ.setSpells(s, { cantrips: ['Mage Hand', 'Fire Bolt', 'Light'], known: ['Magic Missile', 'Shield', 'Sleep'] });
  ok('兩個越界法術被拒', !x.ok && x.error === 'SPELL_SCHOOL_LIMIT', x);
  x = WIZ.setSpells(s, { cantrips: ['Mage Hand', 'Fire Bolt', 'Light'], known: ['Magic Missile', 'Charm Person', 'Sleep'] });
  ok('一個越界＋兩個惑控可以', x.ok, x);
  const ch2 = mk('rogue', 2); const s2 = st([ch2]); walkToSpells(s2, ch2, 'rogue', 'Arcane Trickster');
  const auto = WIZ.fillSpellsAuto(s2);
  ok('自動填也合法（含法師之手、最多 1 個越界）', auto.ok && auto.spells.cantrips.includes('Mage Hand') && auto.spells.known.filter(n => !['E', 'I'].includes(school(n))).length <= 1, auto);
}
// ---- 精靈：詭術師 3→4 ----
{
  const ch = mk('rogue', 3, 'Arcane Trickster', ['Charm Person', 'Disguise Self', 'Magic Missile'], ['Mage Hand', 'Fire Bolt', 'Light']);
  const s = st([ch]); const step = walkToSpells(s, ch, 'rogue');
  ok('3→4 法術步驟：已知 +1、戲法 0', step && step.counts.known === 1 && step.counts.cantrips === 0, step && step.counts);
  ok('名額已用完（剩 0）、不再要求法師之手', step.schoolRule && step.schoolRule.offRemaining === 0 && !step.schoolRule.requiredCantrip, step.schoolRule);
  let x = WIZ.setSpells(s, { cantrips: [], known: ['Shield'] });
  ok('4 級選護盾術（防護）被拒', !x.ok && x.error === 'SPELL_SCHOOL_LIMIT', x);
  x = WIZ.setSpells(s, { cantrips: [], known: ['Silent Image'] });
  ok('4 級選無聲幻影（幻術）可以', x.ok, x);
}
// ---- 精靈：魔能騎士 2→3 ----
{
  const ch = mk('fighter', 2); const s = st([ch]);
  const step = walkToSpells(s, ch, 'fighter', 'Eldritch Knight');
  ok('魔能騎士法術步驟帶防護／塑能規則、無必學戲法', step && step.schoolRule && step.schoolRule.schoolsZh.join() === '防護,塑能' && !step.schoolRule.requiredCantrip, step && step.schoolRule);
  ok('魔能騎士自動填合法', WIZ.fillSpellsAuto(s).ok);
  const x = WIZ.setSpells(s, { cantrips: (step.cantripOptions || []).slice(0, step.counts.cantrips).map(o => o.name_en), known: ['Sleep', 'Charm Person', 'Shield'] });
  ok('魔能騎士選兩個惑控被拒', !x.ok && x.error === 'SPELL_SCHOOL_LIMIT', x);
}
// ---- 非限制職業不受影響 ----
{
  const ch = mk('wizard', 1); const s = st([ch]); WIZ.open(s, { characterId: ch.id }); WIZ.chooseClass(s, 'wizard');
  const step = WIZ.currentStep(s);
  ok('法師沒有學派規則', !step.schoolRule, step && step.schoolRule);
}
// ---- 靜態：UI 與錯誤訊息 ----
const html = fs.readFileSync(path.join(REPO, 'v2/index.html'), 'utf8'), app = fs.readFileSync(path.join(REPO, 'v2/app.js'), 'utf8');
ok('UI 有學派規則說明', /data-lu-school-rule/.test(html) && /data-lu-school-left/.test(html));
ok('UI 法術標學派、法師之手標必選', /data-lu-school=/.test(html) && /data-lu-required/.test(html));
ok('勾選框以 levelupSpellBlocked 停用', /:disabled="levelupSpellBlocked\(g, s\)"/.test(html));
ok('錯誤訊息中文化', /SPELL_SCHOOL_LIMIT:/.test(app) && /SPELL_REQUIRED_CANTRIP:/.test(app));
console.log(fail ? ('FAIL ' + pass + ' passed, ' + fail + ' failed\n - ' + fails.join('\n - ')) : ('ALL PASS ' + pass));
process.exit(fail ? 1 : 0);
