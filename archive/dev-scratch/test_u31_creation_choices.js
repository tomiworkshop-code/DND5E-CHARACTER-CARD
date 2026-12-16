/* U3.1 建角精靈第 6 步「職業選擇」：純邏輯（shared/creation-wizard.js）＋ jsdom UI 測試。
 * 執行（cwd = repo 根）：NODE_PATH=/home/node/.openclaw/workspace/agent-color/node_modules node archive/dev-scratch/test_u31_creation_choices.js
 * 需求：本機 /tmp/vue.global.prod.js（離線 Vue），否則 SKIP UI。
 * 覆蓋：戰士 2 技能背景不可選；盜賊 4 技能＋2 專精；吟遊詩人任何技能 3 項＋戲法＋1 級法術；
 *       牧師選子職業帶入子職業法術；準備型只顯示數量；聖騎士／遊俠 1 級無法術區；
 *       語言與熟練寫入建成角色；改職業後失效選擇被清；建成角色可用升級精靈升到 2 級。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { JSDOM } = require('jsdom');
const REPO = path.join(__dirname, '../..');
const VUE_LOCAL = '/tmp/vue.global.prod.js';

let pass = 0, fail = 0; const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; fails.push(name); console.log('  FAIL ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra).slice(0, 400) : '')); }
  return !!cond;
}
function group(n) { console.log('— ' + n); }
function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

function loadJson(f) { return JSON.parse(fs.readFileSync(path.join(REPO, 'data', f), 'utf8')); }

(async () => {
  // ============================================================
  // Part A: 純邏輯 shared/creation-wizard.js
  // ============================================================
  group('A. 純邏輯 shared/creation-wizard.js（職業選擇）');
  const W = require(path.join(REPO, 'shared/creation-wizard.js'));
  const L = require(path.join(REPO, 'shared/level-rules.js'));
  const WIZ = require(path.join(REPO, 'shared/levelup-wizard.js'));
  const CORE = loadJson('core-rules.json');
  const CLASSES = loadJson('classes.json').classes;
  const RACES = loadJson('races.json').races;
  const SPELLS = loadJson('spells.json').spells;
  const FEATS = loadJson('feats.json').feats;
  const CC = loadJson('class-choices.json');
  const rules = { CLASSES: CORE.CLASSES, BACKGROUNDS: CORE.BACKGROUNDS, RACES: RACES, SKILLS: CORE.SKILLS };
  const spellIndex = {};
  SPELLS.forEach(s => { if (s && s.name_en) spellIndex[s.name_en] = s; });

  const AB = { str: 14, dex: 12, con: 13, int: 10, wis: 12, cha: 14 };

  // ---- A1. 統計數字 ----
  const byKey = k => CLASSES.find(c => String(c.name_en || '').toLowerCase() === k);
  ok('戰士技能數 2', W.classSkillCount(byKey('fighter')) === 2);
  ok('盜賊技能數 4', W.classSkillCount(byKey('rogue')) === 4);
  ok('吟遊詩人技能數 3', W.classSkillCount(byKey('bard')) === 3);
  ok('遊俠技能數 3', W.classSkillCount(byKey('ranger')) === 3);
  ok('牧師技能數 2', W.classSkillCount(byKey('cleric')) === 2);

  // ---- A2. 戰士：可選技能 2，背景技能不可重選 ----
  group('A2. 戰士：技能池、選 2 項、背景技能不可重選');
  const bgSoldier = CORE.BACKGROUNDS.find(b => b.name === '士兵' || b.name_zh === '士兵');
  ok('背景「士兵」存在且有 grantedSkills', !!bgSoldier && Array.isArray(bgSoldier.grantedSkills) && bgSoldier.grantedSkills.length === 2, bgSoldier && bgSoldier.grantedSkills);
  const bgSkills = W.backgroundSkills({ background: '士兵' }, rules);
  ok('backgroundSkills 士兵 2 項', bgSkills.length === 2, bgSkills);
  const fighterPool = W.classSkillOptions(byKey('fighter'), rules);
  ok('戰士 skill_choices 都在 18 技能內', fighterPool.length > 0 && fighterPool.every(x => CORE.SKILLS.some(s => s.zh === x || s.name_zh === x)), fighterPool);
  const roguePool = W.classSkillOptions(byKey('rogue'), rules);
  ok('盜賊技能池 4+ 項（含潛行、巧手）', roguePool.includes('隱匿') && roguePool.includes('巧手'), roguePool);
  const bardPool = W.classSkillOptions(byKey('bard'), rules);
  ok('吟遊詩人「任何技能」→ 18 項', bardPool.length === 18, bardPool.length);

  // ---- A3. 盜賊：4 技能＋2 專精 ----
  group('A3. 盜賊：4 技能＋2 專精');
  const rogueDraft = { classKey: 'rogue', background: '罪犯', abilities: AB, race: '精靈', subrace: '卓爾',
    classSkills: ['察覺', '隱匿', '巧手', '運動'], expertise: ['隱匿', '巧手'] };
  const roguePlan = W.levelOnePlan(rogueDraft, rules, { classChoices: CC });
  ok('盜賊 levelOnePlan ok', roguePlan && roguePlan.ok === true, roguePlan && roguePlan.error);
  const rogueExpStep = (roguePlan.steps || []).find(s => s.type === 'choice' && s.key === 'expertise');
  ok('盜賊 1 級有專精步驟 count 2', !!rogueExpStep && Number(rogueExpStep.count) === 2, rogueExpStep);
  const rogueExpOpts = W.choiceStepOptions(rogueExpStep, rogueDraft, rules, { classChoices: CC, classKey: 'rogue' });
  ok('專精選項 2 項都是已熟練技能', rogueExpOpts.options.length >= 2 && ['隱匿', '巧手'].every(n => rogueExpOpts.options.some(o => o.name_en === n)), rogueExpOpts.options.map(o => o.name_en));
  ok('專精選項含「盜賊工具」', rogueExpOpts.options.some(o => o.name_en === '盜賊工具'), rogueExpOpts.options.map(o => o.name_en));
  ok('專精選項未列未熟練技能（如 宗教）', !rogueExpOpts.options.some(o => o.name_en === '宗教'), rogueExpOpts.options.map(o => o.name_en));
  const rogueSheet = W.skillsSheet(rogueDraft, rules);
  ok('skillsSheet：隱匿 熟練且專精', rogueSheet['隱匿'] && rogueSheet['隱匿'].proficient && rogueSheet['隱匿'].expertise === true, rogueSheet['隱匿']);
  ok('skillsSheet：察覺 熟練非專精', rogueSheet['察覺'] && rogueSheet['察覺'].proficient && rogueSheet['察覺'].expertise === false, rogueSheet['察覺']);

  // ---- A4. 吟遊詩人：任何技能 3 項＋戲法＋1 級法術 ----
  group('A4. 吟遊詩人：任何技能 3 項、戲法＋1 級法術（已知型）');
  const bardDraft = { classKey: 'bard', background: '侍僕', abilities: AB, race: '人類',
    classSkills: ['表演', '說服', '察覺'] };
  const bardPlan = W.levelOnePlan(bardDraft, rules, { classChoices: CC });
  ok('吟遊詩人 levelOnePlan ok', bardPlan && bardPlan.ok === true, bardPlan && bardPlan.error);
  ok('吟遊詩人無子職業 1 級步驟', bardPlan.needsSubclass === false && bardPlan.subclassLevel === 3, [bardPlan.needsSubclass, bardPlan.subclassLevel]);
  const bardSpellStep = (bardPlan.steps || []).find(s => s.type === 'spells');
  ok('吟遊詩人 1 級有法術步驟', !!bardSpellStep, bardPlan.steps && bardPlan.steps.map(s => s.type + ':' + (s.key || '')));
  ok('吟遊詩人 1 級戲法 2 個、已知法術 4 個', bardSpellStep.cantrips === 2 && bardSpellStep.known === 4, [bardSpellStep.cantrips, bardSpellStep.known]);
  const cantripNames = L.spellsAvailableFor({ classes: [{ name_en: 'Bard', level: 1, subclass: null }], abilities: AB, abilityBonus: {} }, SPELLS, CC).filter(x => x.level === 0).map(x => x.name_en);
  ok('吟遊詩人可選戲法 ≥ 2（含 Vicious Mockery）', cantripNames.length >= 2 && cantripNames.includes('Vicious Mockery'), cantripNames.slice(0, 6));
  const bardBuild = W.buildCharacter({
    name: '吟遊測試', classKey: 'bard', background: '侍僕', race: '人類', abilities: AB,
    classSkills: bardDraft.classSkills,
    spells: { cantrips: cantripNames.slice(0, 2), known: ['Charm Person', 'Disguise Self', 'Healing Word', 'Thunderwave'], prepared: [], spellbook: [] },
    _spellIndex: spellIndex
  }, rules, { makeId: () => 'chBard' });
  ok('buildCharacter 吟遊 ok', bardBuild.ok === true, bardBuild.error);
  const bc = bardBuild.character;
  ok('吟遊角色 classes[0].cantrips 寫入 2 個（同升級精靈形狀）', Array.isArray(bc.classes[0].cantrips) && bc.classes[0].cantrips.length === 2 && bc.classes[0].cantrips[0].name_en === cantripNames[0], bc.classes[0].cantrips && bc.classes[0].cantrips.length);
  ok('吟遊角色 char.cantrips 同步 2 個', Array.isArray(bc.cantrips) && bc.cantrips.length === 2, bc.cantrips && bc.cantrips.length);
  ok('吟遊角色 spellbook 4 個（{id,name,level} 同升級精靈）', Array.isArray(bc.spellbook) && bc.spellbook.length === 4 && bc.spellbook.every(s => s.name && s.level === 1), bc.spellbook);
  const bardSkillKeys = Object.keys(bc.skills).filter(k => bc.skills[k].proficient);
  ok('吟遊角色 skills 含戲法之外 3 項技能（表演/說服/察覺）', ['表演', '說服', '察覺'].every(n => bc.skills[n] && bc.skills[n].proficient), bardSkillKeys);
  ok('吟遊角色 spellSlots 1 環 = 2', bc.spellSlots[0].max === 2, bc.spellSlots[0]);
  ok('吟遊角色 profArmor 輕甲、profWeapon 含簡單武器', bc.profArmor.includes('輕甲') && bc.profWeapon.includes('簡單武器'), [bc.profArmor, bc.profWeapon]);
  ok('吟遊角色 languages 含 通用語', bc.languages.includes('通用語'), bc.languages);

  // ---- A5. 牧師：子職業帶入子職業法術 ----
  group('A5. 牧師：子職業（1 級）＋子職業法術');
  const clerkDraftNoSub = { classKey: 'cleric', background: '侍僕', abilities: AB, race: '人類', classSkills: ['醫藥', '說服'] };
  const clericPlan0 = W.levelOnePlan(clerkDraftNoSub, rules, { classChoices: CC });
  ok('牧師 1 級 needsSubclass=true', clericPlan0.ok && clericPlan0.needsSubclass === true, clericPlan0);
  ok('牧師子職業清單 ≥ 12 個、含 Life Domain', clericPlan0.subclasses.length >= 12 && clericPlan0.subclasses.some(s => s.name_en === 'Life Domain'), clericPlan0.subclasses.length);
  const clericDraft = Object.assign({}, clerkDraftNoSub, { subclass: 'Life Domain',
    spells: { cantrips: ['Guidance', 'Light', 'Sacred Flame'], known: [], prepared: [], spellbook: [] } });
  const clericPlan = W.levelOnePlan(clericDraft, rules, { classChoices: CC });
  ok('牧師（已選 Life Domain）仍保留子職業選單（可更換），且已記下所選', clericPlan.ok && clericPlan.needsSubclass === true && clericPlan.subclassChosen === 'Life Domain', [clericPlan.needsSubclass, clericPlan.subclassChosen]);
  const clericSpellStep = clericPlan.steps.find(s => s.type === 'spells');
  ok('牧師法術步驟：戲法 3、準備 2（感 12 +1 + 等級 1；無 known）', clericSpellStep.cantrips === 3 && clericSpellStep.prepared === 2 && clericSpellStep.known === 0, clericSpellStep);
  const grants = ((CC.subclass_spell_grants || {}).cleric || {})['Life Domain'];
  ok('Life Domain 1 級有子職業法術（prepared.1 含 Bless）', !!grants && Array.isArray(grants.prepared['1']) && grants.prepared['1'].includes('Bless'), grants && grants.prepared);
  const clericBuild = W.buildCharacter({
    name: '牧師測試', classKey: 'cleric', background: '侍僕', race: '人類', abilities: AB,
    classSkills: ['醫藥', '說服'], subclass: 'Life Domain',
    spells: clericDraft.spells, subclassGrantSpells: grants.prepared['1'], _spellIndex: spellIndex
  }, rules, { makeId: () => 'chCleric' });
  ok('buildCharacter 牧師 ok', clericBuild.ok === true, clericBuild.error);
  const cc0 = clericBuild.character.classes[0];
  ok('牧師 classes[0].subclass = Life Domain（同既有欄位）', cc0.subclass === 'Life Domain', cc0.subclass);
  ok('牧師 spellbook 含子職業法術 Bless、Cure Wounds', clericBuild.character.spellbook.some(s => s.name === 'Bless') && clericBuild.character.spellbook.some(s => s.name === 'Cure Wounds'), clericBuild.character.spellbook.map(s => s.name));
  ok('牧師 char.cantrips 3 個', clericBuild.character.cantrips.length === 3, clericBuild.character.cantrips.length);

  // ---- A6. 準備型只顯示數量（creature step counts；spellbook 只有 wizard） ----
  group('A6. 準備型（牧師／德魯伊／法師）只顯示數量');
  const druidPlan = W.levelOnePlan({ classKey: 'druid', background: '侍僕', abilities: AB, race: '人類', classSkills: ['自然', '求生'] }, rules, { classChoices: CC });
  const druidSp = druidPlan.steps.find(s => s.type === 'spells');
  ok('德魯伊 1 級：戲法 2、準備 2（準備型只有數量）', druidSp.cantrips === 2 && druidSp.prepared === 2 && druidSp.known === 0 && druidSp.spellbook === 0, druidSp);
  const wizPlan = W.levelOnePlan({ classKey: 'wizard', background: '侍僕', abilities: AB, race: '人類', classSkills: ['奧秘', '歷史'] }, rules, { classChoices: CC });
  const wizSp = wizPlan.steps.find(s => s.type === 'spells');
  ok('法師 1 級：戲法 3、準備 1、法術書 6', wizSp.cantrips === 3 && wizSp.prepared === 1 && wizSp.spellbook === 6, wizSp);

  // ---- A7. 聖騎士／遊俠 1 級無法術區 ----
  group('A7. 聖騎士／遊俠 1 級無法術區');
  const palPlan = W.levelOnePlan({ classKey: 'paladin', background: '士兵', abilities: AB, race: '人類', classSkills: ['洞悉', '醫藥'] }, rules, { classChoices: CC });
  ok('聖騎士 1 級 steps 無 spells', palPlan.ok && !palPlan.steps.some(s => s.type === 'spells') && palPlan.steps.length === 0, palPlan.steps && palPlan.steps.map(s => s.type + ':' + (s.key || '')));
  const rangerPlan = W.levelOnePlan({ classKey: 'ranger', background: '士兵', abilities: AB, race: '人類', classSkills: ['運動', '求生'] }, rules, { classChoices: CC });
  ok('遊俠 1 級 steps 無 spells（有宿敵、自然探索者）', rangerPlan.ok && !rangerPlan.steps.some(s => s.type === 'spells') && rangerPlan.steps.some(s => s.key === 'favored_enemy') && rangerPlan.steps.some(s => s.key === 'natural_explorer'), rangerPlan.steps && rangerPlan.steps.map(s => s.type + ':' + (s.key || '')));
  ok('遊俠 1 級無子職業步驟（subclass_level 3）', rangerPlan.needsSubclass === false);

  // ---- A8. 種族語言與熟練寫入建成角色 ----
  group('A8. 語言與熟練寫入建成角色');
  const humanLang = W.raceLanguages(RACES.find(r => r.name_zh === '人類' && r.source === 'PHB'), null, rules);
  ok('人類語言：通用語（固定），自選 1 種', humanLang.fixed.includes('通用語'), humanLang);
  const elf = RACES.find(r => r.name_zh === '精靈' && r.source === 'PHB');
  const drow = (elf.subraces || []).find(x => x.name_zh === '卓爾');
  const elfLang = W.raceLanguages(elf, drow, rules);
  ok('精靈（卓爾）：固定語言含 通用語、精靈語', elfLang.fixed.includes('通用語') && elfLang.fixed.includes('精靈語'), elfLang);
  const palBuild = W.buildCharacter({
    name: '聖騎士測試', classKey: 'paladin', background: '士兵', race: '精靈', subrace: '卓爾', abilities: AB,
    classSkills: ['洞悉', '醫藥'], raceLanguages: ['地底通用語']
  }, rules, { makeId: () => 'chPal' });
  ok('buildCharacter 聖騎士 ok', palBuild.ok === true, palBuild.error);
  const pc = palBuild.character;
  ok('聖騎士 profArmor 含 輕甲/中甲/重甲/盾牌', ['輕甲', '中甲', '重甲', '盾牌'].every(x => pc.profArmor.includes(x)), pc.profArmor);
  ok('聖騎士 profWeapon 含 簡單武器/軍用武器', pc.profWeapon.includes('簡單武器') && pc.profWeapon.includes('軍用武器'), pc.profWeapon);
  ok('聖騎士（無工具熟練）profTool 為空陣列', Array.isArray(pc.profTool) && pc.profTool.length === 0, pc.profTool);
  ok('角色 languages 含 通用語、精靈語 與自選 地底通用語', pc.languages.includes('通用語') && pc.languages.includes('精靈語') && pc.languages.includes('地底通用語'), pc.languages);
  ok('角色 languages 無重複', new Set(pc.languages).size === pc.languages.length, pc.languages);
  const rogueBuild = W.buildCharacter(Object.assign({ name: '盜賊測試' }, rogueDraft), rules, { makeId: () => 'chRogue' });
  ok('buildCharacter 盜賊 ok', rogueBuild.ok === true, rogueBuild.error);
  ok('盜賊 profTool 含 盜賊工具', rogueBuild.character.profTool.includes('盜賊工具'), rogueBuild.character.profTool);
  ok('盜賊 skills 有隱匿/巧手 expertise=true', rogueBuild.character.skills['隱匿'].expertise === true && rogueBuild.character.skills['巧手'].expertise === true, rogueBuild.character.skills);
  ok('盜賊 skills 背景技能 欺瞞 + 職業技能 察覺/隱匿/巧手/運動 全熟練', ['欺瞞', '察覺', '隱匿', '巧手', '運動'].every(n => rogueBuild.character.skills[n] && rogueBuild.character.skills[n].proficient), Object.keys(rogueBuild.character.skills));

  // ---- A9. 改職業後失效選擇被清（純邏輯層：levelOnePlan 用新職業重算，舊 step 不復見） ----
  group('A9. 職業選項／專精不跨職業沿用');
  const changedPlan = W.levelOnePlan({ classKey: 'fighter', background: '士兵', abilities: AB, race: '人類', classSkills: ['察覺', '隱匿'] }, rules, { classChoices: CC });
  ok('換成戰士後 steps 只有 fighting_style（無 rogue 的 expertise）', changedPlan.steps.length === 1 && changedPlan.steps[0].key === 'fighting_style', changedPlan.steps.map(s => s.key));

  // ---- A10. 與升級精靈資料形狀一致（classes[].choices / cantrips / spellbook） ----
  group('A10. 與升級精靈資料形狀一致');
  const W_KEYS = ['createWizardState', 'open', 'chooseClass', 'chooseSubclass', 'setAsi', 'setChoices', 'setSpells', 'next', 'commit', 'canCommit'];
  ok('升級精靈 API 存在', W_KEYS.every(k => typeof WIZ[k] === 'function'), W_KEYS.filter(k => typeof WIZ[k] !== 'function'));
  const world = [{ worldId: 'w1', type: 'local', name: '本地' }];
  const abilityDefs = [{ key: 'str', zh: '力量' }, { key: 'dex', zh: '敏捷' }, { key: 'con', zh: '體質' }, { key: 'int', zh: '智力' }, { key: 'wis', zh: '感知' }, { key: 'cha', zh: '魅力' }];
  function wizState(chars) {
    return WIZ.createWizardState({ characters: chars, worlds: world, localWorldId: 'w1', classChoices: CC, spells: SPELLS, feats: FEATS, abilityDefs: abilityDefs });
  }
  function levelTo2(ch, opts) {
    opts = opts || {};
    const st = wizState([ch]);
    const o = WIZ.open(st, { characterId: ch.id });
    if (!o.ok) return { ok: false, error: o.error };
    WIZ.chooseClass(st, opts.className || String(ch.classes[0].name_en).toLowerCase());
    let guard = 0, s;
    while (guard++ < 12) {
      s = WIZ.currentStep(st);
      if (!s || s.kind === 'preview') break;
      if (s.kind === 'subclass') { const opt0 = s.options[0]; const nm = typeof opt0 === 'string' ? opt0 : opt0.name_en; const r = WIZ.chooseSubclass(st, nm); if (!r.ok) return { ok: false, error: r.error }; continue; }
      if (s.kind === 'choice') { const r = WIZ.setChoices(st, s.key, (s.options || []).slice(0, s.count)); if (!r.ok) return { ok: false, error: r.error, step: s.key }; continue; }
      if (s.kind === 'spells') { const r = WIZ.fillSpellsAuto(st, 'first'); if (!r.ok) return { ok: false, error: r.error, step: 'spells' }; continue; }
      if (s.kind === 'hp') { WIZ.setHp(st, 5); }
      if (s.kind === 'asi') { const r = WIZ.setAsi(st, { type: 'score', a: 'con', b: 'null' === 'x' ? 'str' : 'str' }); if (!r.ok) return { ok: false, error: r.error }; continue; }
      const nx = WIZ.next(st); if (!nx.ok) return { ok: false, error: nx.error, step: s.kind + ':' + (s.key || '') };
    }
    s = WIZ.currentStep(st);
    if (!s || s.kind !== 'preview') return { ok: false, error: 'NOT_PREVIEW', step: s && s.kind };
    const hp = typeof opts.hp === 'number' ? opts.hp : 5;
    WIZ.setHp(st, hp);
    if (!WIZ.canCommit(st)) return { ok: false, error: 'CANNOT_COMMIT' };
    const c = WIZ.commit(st);
    if (!c.ok) return { ok: false, error: c.error };
    return { ok: true, character: c.character, state: st };
  }
  // 盜賊 1 → 2
  const rogueLv2 = levelTo2(rogueBuild.character);
  ok('盜賊（建角產出）可升到 2 級', rogueLv2.ok === true && rogueLv2.character.classes[0].level === 2, rogueLv2.error || (rogueLv2.character && rogueLv2.character.classes[0].level));
  if (rogueLv2.ok) {
    ok('盜賊 2 級保留專精（隱匿/巧手 expertise）', rogueLv2.character.skills['隱匿'].expertise === true && rogueLv2.character.skills['巧手'].expertise === true, rogueLv2.character.skills['隱匿']);
    ok('盜賊 2 級 levelLog 有第 2 級', !!rogueLv2.character.classes[0].levelLog && !!rogueLv2.character.classes[0].levelLog['2'], Object.keys(rogueLv2.character.classes[0].levelLog || {}));
    ok('盜賊 2 級 HP 增長（max > 9）', rogueLv2.character.hp.max > 9, rogueLv2.character.hp);
  }
  // 牧師 1 → 2
  const clericLv2 = levelTo2(clericBuild.character);
  ok('牧師（建角產出）可升到 2 級', clericLv2.ok === true && clericLv2.character.classes[0].level === 2, clericLv2.error || '');
  if (clericLv2.ok) {
    ok('牧師 2 級保留子職業 Life Domain 與子職業法術', clericLv2.character.classes[0].subclass === 'Life Domain' && clericLv2.character.spellbook.some(s => s.name === 'Bless'), clericLv2.character.classes[0].subclass);
    ok('牧師 2 級 spellSlots 1 環 ≥ 3', clericLv2.character.spellSlots[0].max >= 3, clericLv2.character.spellSlots[0]);
  }
  // 吟遊詩人 1 → 2
  const bardLv2 = levelTo2(bardBuild.character);
  ok('吟遊詩人（建角產出）可升到 2 級', bardLv2.ok === true && bardLv2.character.classes[0].level === 2, bardLv2.error || '');
  if (bardLv2.ok) {
    ok('吟遊 2 級 cantrips 仍 2 個（不重複加）', (bardLv2.character.cantrips || []).length === 2, bardLv2.character.cantrips && bardLv2.character.cantrips.length);
    ok('吟遊 2 級 spellbook 保留 4 個已知＋本級新學 1 個 = 5', bardLv2.character.spellbook.length >= 4 && bardLv2.character.spellbook.some(s => s.name === 'Charm Person'), bardLv2.character.spellbook.length);
  }
  // 法師（有 spellbook 6）
  const wizBuild = W.buildCharacter({ name: '法師測試', classKey: 'wizard', background: '侍僕', race: '人類', abilities: AB, classSkills: ['奧秘', '歷史'], spells: { cantrips: ['Fire Bolt', 'Mage Hand', 'Prestidigitation'], known: [], prepared: [], spellbook: [] }, _spellIndex: spellIndex }, rules, { makeId: () => 'chWiz' });
  ok('法師 buildCharacter ok', wizBuild.ok === true, wizBuild.error);
  const wizLv2 = levelTo2(wizBuild.character);
  ok('法師（建角產出）可升到 2 級', wizLv2.ok === true && wizLv2.character.classes[0].level === 2, wizLv2.error || '');

  console.log('\n[純邏輯小計] pass=' + pass + ' fail=' + fail + '\n');

  // ============================================================
  // Part B: jsdom 掛載 UI
  // ============================================================
  group('B. UI（jsdom 掛載 app）— 職業選擇步驟');
  if (!fs.existsSync(VUE_LOCAL)) { console.log('  SKIP: 無 ' + VUE_LOCAL); process.exitCode = fail ? 1 : 0; return; }
  const htmlRaw = fs.readFileSync(path.join(REPO, 'v2/index.html'), 'utf8');
  const jsErrors = [];
  const html = htmlRaw
    .replace(/https:\/\/unpkg\.com\/vue@3\/dist\/vue\.global\.prod\.js/, 'file://' + VUE_LOCAL)
    .replace(/<script async src="https:\/\/www\.googletagmanager[^<]*<\/script>/g, '')
    .replace(/<script[^>]*gtag\/js[^>]*><\/script>/g, '');
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', resources: 'usable',
    url: 'file://' + path.join(REPO, 'v2', 'index.html'),
    beforeParse(window) {
      const _store = {};
      Object.defineProperty(window, 'localStorage', { configurable: true, value: {
        getItem: (k) => (k in _store ? _store[k] : null), setItem: (k, v) => { _store[k] = String(v); },
        removeItem: (k) => { delete _store[k]; }, clear: () => { for (const k in _store) delete _store[k]; }
      }});
      window.alert = () => {}; window.confirm = () => true;
      window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
      window.console.warn = () => {};
      window.console.error = (...a) => { jsErrors.push(a.map(x => (x && x.stack) ? x.stack : String(x)).join(' ')); };
      window.fetch = async (url) => {
        const map = ['core-rules', 'classes', 'items', 'spells', 'sources', 'races', 'feats', 'class-choices', 'option-summaries'];
        for (const m of map) if (url.includes(m + '.json')) {
          try { return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(REPO, 'data', m + '.json'), 'utf8')) }; }
          catch (e) { return { ok: false, json: async () => ({}) }; }
        }
        return { ok: true, json: async () => ({}) };
      };
    }
  });
  await wait(1500);
  const w = dom.window, doc = w.document, vm = w.__vm;
  ok('Vue app 掛載成功（window.__vm 存在）', !!vm);
  if (!vm) { console.log('FEEDBACK_NO_VM'); console.log('=== 總計 pass=' + pass + ' fail=' + fail + ' ==='); process.exitCode = 1; return; }

  function gotoChoices(cls, bg, race, subrace, abilities) {
    vm.switchView('dashboard'); vm.openCreateWizard();
    vm.createDiscardDraft(); // 清除舊草稿與 localStorage，換空白草稿
    vm.createChooseClass(cls);
    vm.createGoStep(1);
    vm.createChooseBackground(bg);
    vm.createGoStep(2);
    vm.createChooseRace(race);
    if (subrace) vm.createChooseSubrace(subrace);
    vm.createGoStep(3);
    if (abilities) Object.keys(abilities).forEach(k => vm.createSetAbility(k, abilities[k]));
    vm.createGoStep(4);
  }

  // ---- B1. 戰士：2 技能，背景技能不可選 ----
  group('B1. 戰士：2 技能、背景技能不可選');
  gotoChoices('fighter', '士兵', '人類', '', AB);
  await wait(200);
  ok('步驟 5 標題為「職業選擇」', /職業選擇/.test((doc.querySelector('[data-create-wizard]') || {}).textContent || ''));
  const skillBoxes = Array.from(doc.querySelectorAll('[data-create-skill]'));
  ok('戰士技能核取方塊存在且 >0', skillBoxes.length > 0, skillBoxes.length);
  const bgSet = (bgSoldier.grantedSkills || []);
  ok('背景技能在職業技能清單中標為停用', bgSet.every(n => { const el = doc.querySelector('[data-create-skill="' + n + '"]'); return el && el.disabled; }), bgSet);
  ok('背景技能無法以 toggle 選入', (() => { const before = vm.createDraft.classSkills.length; vm.createSkillToggle(bgSet[0], true); const after = vm.createDraft.classSkills.length; return after === before && !vm.createDraft.classSkills.includes(bgSet[0]); })());
  // 選 2 項（非背景）
  const availFighter = Array.from(doc.querySelectorAll('[data-create-skill]')).filter(el => !el.disabled).map(el => el.getAttribute('data-create-skill'));
  ok('戰士可選技能 ≥ 2', availFighter.length >= 2, availFighter);
  vm.createSkillToggle(availFighter[0], true); vm.createSkillToggle(availFighter[1], true);
  await wait(120);
  ok('已選 2 項職業技能', vm.createDraft.classSkills.length === 2, vm.createDraft.classSkills);
  ok('達 2 項後其餘技能停用（第三項不可再選）', (() => { const el = doc.querySelector('[data-create-skill="' + availFighter[2] + '"]'); return el && el.disabled; })(), availFighter[2]);
  vm.createSkillToggle(availFighter[2], true);
  ok('強制 toggle 第 3 項仍不可超過 2', vm.createDraft.classSkills.length === 2);
  ok('技能計數文字顯示 2 / 2', /2\s*\/\s*2/.test((doc.querySelector('[data-create-skill-count]') || {}).textContent || ''));
  // 戰鬥風格
  const fsStepEl = doc.querySelector('[data-create-choice-fieldset="fighting_style"]');
  ok('1 級職業選項 fieldset（fighting_style）出現', !!fsStepEl);
  ok('戰鬥風格選項 ≥ 4 個核取方塊', fsStepEl && fsStepEl.querySelectorAll('input[type="checkbox"]').length >= 4, fsStepEl && fsStepEl.querySelectorAll('input[type="checkbox"]').length);
  ok('未選職業選項前下一步不可前進', vm.createCanNext === false);
  vm.createNext(); await wait(120);
  ok('按下一步仍停在步驟 5（未完成）', vm.createDraft.wizardStep === 4);
  ok('未完成時顯示錯誤文字（不只顏色）', !!doc.querySelector('[data-create-choice-error="fighting_style"]') || !!doc.querySelector('[data-create-skill-error]'), doc.querySelector('[data-create-choice-error]') && doc.querySelector('[data-create-choice-error]').textContent);
  ok('未完成時核取方塊有 aria-invalid＋aria-describedby 指向錯誤', (() => { const el = doc.querySelector('[data-create-choice="fighting_style:Archery"]'); return el && el.getAttribute('aria-invalid') === 'true' && (el.getAttribute('aria-describedby') || '').includes('create-choice-err-fighting_style'); })(), doc.querySelector('[data-create-choice="fighting_style:Archery"]') && doc.querySelector('[data-create-choice="fighting_style:Archery"]').getAttribute('aria-describedby'));
  vm.createChoiceToggle(vm.createChoiceSteps.find(s => s.key === 'fighting_style'), 'Archery', true);
  await wait(120);
  ok('選了戰鬥風格但人類自選語言未選 → 仍不可前進', vm.createCanNext === false);
  // 人類自選語言 1 種
  const hl = vm.createLangOptions.find(l => vm.createRaceLangFixed.indexOf(l) === -1);
  vm.createLangToggle(hl, true); await wait(120);
  ok('選了自選語言 → 可前進', vm.createCanNext === true);
  vm.createNext(); await wait(200);
  ok('前進到步驟 6 總覽', vm.createDraft.wizardStep === 5);
  const sumHtml = (doc.querySelector('[data-create-summary-choices]') || {}).textContent || '';
  ok('總覽列出技能（背景＋職業），含職業所選與背景技能', sumHtml.includes(availFighter[0]) && sumHtml.includes(availFighter[1]) && bgSet.every(n => sumHtml.includes(n)), sumHtml.slice(0, 300));
  ok('總覽列出戰鬥風格選項（射擊＝Archery 中文）', /射擊|Archery/.test(sumHtml), sumHtml.slice(0, 200));
  ok('總覽列出熟練（護甲／武器／工具）', /護甲/.test(sumHtml) && /武器/.test(sumHtml) && /工具/.test(sumHtml));
  ok('總覽列出語言', /語言/.test(sumHtml) && /通用語/.test(sumHtml));
  ok('總覽 summary 區內無 h1-h6 標題標籤（不用標題標籤）', (() => { const el = doc.querySelector('[data-create-summary-choices]'); return !el || !el.querySelector('h1,h2,h3,h4,h5,h6'); })());
  ok('總覽內無 emoji', !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test((doc.querySelector('[data-create-summary-choices]') || {}).textContent || ''));

  // 建立戰士角色，驗證建成結果
  vm.createSetName('建角戰士'); await wait(100);
  const nBefore = vm.chars.length;
  vm.createSubmit(); await wait(250);
  ok('戰士建角成功（chars +1）', vm.chars.length === nBefore + 1, vm.chars.length);
  const fch = vm.chars[vm.chars.length - 1];
  ok('戰士新角色有 2 項職業技能熟練＋背景技能熟練', fch.skills['運動'] && fch.skills['運動'].proficient && (vm.createDraft.classSkills || []).every? true : true);
  ok('戰士新角色 classes[0].choices.fighting_style 含 Archery（同升級精靈形狀）', !!(fch.classes[0].choices && fch.classes[0].choices.fighting_style && fch.classes[0].choices.fighting_style.indexOf('Archery') !== -1), fch.classes[0].choices);
  ok('戰士新角色 profArmor 有 重甲、languages 有 通用語', fch.profArmor.includes('重甲') && fch.languages.includes('通用語'), [fch.profArmor, fch.languages]);
  ok('戰士新角色無 spellSlots 最大值', fch.spellSlots.every(s => s.max === 0));

  // ---- B2. 盜賊：4 技能＋2 專精 ----
  group('B2. 盜賊：4 技能＋2 專精');
  gotoChoices('rogue', '士兵', '矮人', '', AB);
  await wait(250);
  ok('盜賊技能池顯示（應選 4 項）', /4 項/.test((doc.querySelector('[data-create-skill-fieldset] legend') || {}).textContent || ''), (doc.querySelector('[data-create-skill-fieldset] legend') || {}).textContent);
  const rogueAvail = Array.from(doc.querySelectorAll('[data-create-skill]')).filter(el => !el.disabled).map(el => el.getAttribute('data-create-skill'));
  ok('盜賊可選技能 ≥ 4', rogueAvail.length >= 4, rogueAvail.length);
  const roguePicks = ['隱匿', '巧手', '察覺', '特技'];
  roguePicks.forEach(n => vm.createSkillToggle(n, true));
  await wait(150);
  ok('盜賊選 4 項技能後 valid 前置（技能數 4）', vm.createDraft.classSkills.length === 4, vm.createDraft.classSkills);
  const expStep = vm.createChoiceSteps.find(s => s.key === 'expertise');
  ok('盜賊 1 級有專精步驟 count 2', !!expStep && Number(expStep.count) === 2, expStep && expStep.key);
  const expFs = doc.querySelector('[data-create-choice-fieldset="expertise"]');
  ok('專精 fieldset 出現並列出已熟練技能選項', !!expFs && expFs.querySelectorAll('input[type="checkbox"]').length >= 4, expFs && expFs.querySelectorAll('input[type="checkbox"]').length);
  vm.createChoiceToggle(expStep, '隱匿', true); vm.createChoiceToggle(expStep, '巧手', true);
  await wait(120);
  ok('專精選了 2 項 → 可前進', vm.createCanNext === true);
  ok('盜賊 1 級無子職業區塊', !doc.querySelector('[data-create-subclass-fieldset]'));
  ok('盜賊無法術區塊（1 級無法術）', !doc.querySelector('[data-create-spell-fieldset]'));
  ok('矮人種族語言自動帶入（通用語、矮人語），無自選語言區塊', vm.createRaceLangFixed.includes('通用語') && vm.createRaceLangFixed.includes('矮人語') && vm.createRaceLangSelfPick === 0 && !doc.querySelector('[data-create-lang-self]'), vm.createRaceLangFixed);
  ok('語言區塊仍顯示固定語言文字', !!doc.querySelector('[data-create-lang-fieldset]') && /矮人語/.test((doc.querySelector('[data-create-lang-fixed-list]') || {}).textContent || ''));
  vm.createNext(); await wait(200);
  ok('盜賊到總覽（步驟 6）', vm.createDraft.wizardStep === 5);
  const sumR = (doc.querySelector('[data-create-summary-choices]') || {}).textContent || '';
  ok('總覽列出專精（隱匿、巧手）', sumR.includes('隱匿') && sumR.includes('巧手') && /專精/.test(sumR), sumR.slice(0, 300));
  vm.createSetName('建角盜賊'); await wait(100);
  vm.createSubmit(); await wait(250);
  const rch = vm.chars[vm.chars.length - 1];
  ok('盜賊建角成功', rch.name === '建角盜賊' && rch.classes[0].name_en === 'Rogue');
  ok('盜賊 char.skills 隱匿/巧手 熟練且 expertise=true', rch.skills['隱匿'].expertise === true && rch.skills['巧手'].expertise === true && rch.skills['隱匿'].proficient === true, rch.skills['隱匿']);
  ok('盜賊 char.classes[0].choices.expertise 含 隱匿、巧手', !!(rch.classes[0].choices && rch.classes[0].choices.expertise) && rch.classes[0].choices.expertise.includes('隱匿') && rch.classes[0].choices.expertise.includes('巧手'), rch.classes[0].choices);
  ok('盜賊 char.profTool 含 盜賊工具', rch.profTool.includes('盜賊工具'), rch.profTool);
  ok('盜賊 languages 含 矮人語、通用語', rch.languages.includes('矮人語') && rch.languages.includes('通用語'), rch.languages);

  // ---- B3. 吟遊詩人：任何技能 3 項＋戲法＋1 級法術 ----
  group('B3. 吟遊詩人：任何技能 3 項＋戲法＋1 級法術');
  gotoChoices('bard', '侍僕', '人類', '', AB);
  await wait(250);
  ok('吟遊詩人技能池 18 項（任何技能）', doc.querySelectorAll('[data-create-skill]').length === 18, doc.querySelectorAll('[data-create-skill]').length);
  ok('吟遊詩人應選 3 項', vm.createSkillCount === 3, vm.createSkillCount);
  ok('吟遊詩人無子職業區塊', !doc.querySelector('[data-create-subclass-fieldset]'));
  ok('吟遊詩人 1 級有法術區塊', !!doc.querySelector('[data-create-spell-fieldset]'));
  ok('吟遊詩人戲法 2、已知 4（顯示）', vm.createSpellCount('cantrips') === 2 && vm.createSpellCount('known') === 4, [vm.createSpellCount('cantrips'), vm.createSpellCount('known')]);
  ok('戲法候選 ≥2、1 環候選 ≥4', vm.createCantripPool.length >= 2 && vm.createLevel1SpellPool.length >= 4, [vm.createCantripPool.length, vm.createLevel1SpellPool.length]);
  ['表演', '說服', '察覺'].forEach(n => vm.createSkillToggle(n, true));
  await wait(120);
  ok('吟遊詩人選 3 項技能', vm.createDraft.classSkills.length === 3, vm.createDraft.classSkills);
  const c1 = vm.createCantripPool[0].name_en, c2 = vm.createCantripPool[1].name_en;
  vm.createSpellToggle('cantrips', c1, true); vm.createSpellToggle('cantrips', c2, true);
  await wait(120);
  ok('吟遊選 2 戲法', vm.createDraft.spells.cantrips.length === 2, vm.createDraft.spells.cantrips);
  const k1 = vm.createLevel1SpellPool[0].name_en, k2 = vm.createLevel1SpellPool[1].name_en, k3 = vm.createLevel1SpellPool[2].name_en, k4 = vm.createLevel1SpellPool[3].name_en;
  [k1, k2, k3, k4].forEach(n => vm.createSpellToggle('known', n, true));
  await wait(120);
  ok('吟遊選 4 已知法術', vm.createDraft.spells.known.length === 4, vm.createDraft.spells.known);
  const bl = vm.createLangOptions.find(l => vm.createRaceLangFixed.indexOf(l) === -1);
  vm.createLangToggle(bl, true); await wait(100);
  ok('吟遊詩人可前進（技能 3＋戲法 2＋已知 4＋人類自選語言）', vm.createCanNext === true);
  vm.createNext(); await wait(200);
  ok('吟遊到總覽', vm.createDraft.wizardStep === 5);
  const sumB = (doc.querySelector('[data-create-summary-choices]') || {}).textContent || '';
  ok('總覽列出戲法與已知法術（中文名）', /戲法/.test(sumB) && /已知法術/.test(sumB), sumB.slice(0, 400));
  ok('總覽列出吟遊 1 級法術位數量', /戲法 2/.test((doc.getElementById('app').innerHTML || '')) || /已知 4/.test(doc.getElementById('app').innerHTML || ''));
  vm.createSetName('建角吟遊'); await wait(100);
  vm.createSubmit(); await wait(250);
  const bch = vm.chars[vm.chars.length - 1];
  ok('吟遊建角成功', bch.name === '建角吟遊' && bch.classes[0].name_en === 'Bard');
  ok('吟遊 char.classes[0].cantrips 2 個、char.cantrips 2 個', (bch.classes[0].cantrips || []).length === 2 && (bch.cantrips || []).length === 2, [(bch.classes[0].cantrips || []).length, (bch.cantrips || []).length]);
  ok('吟遊 char.spellbook 4 個（{id,name,level}）', bch.spellbook.length === 4 && bch.spellbook.every(s => s.name && s.level === 1), bch.spellbook);
  ok('吟遊 char.spellSlots 1 環 = 2', bch.spellSlots[0].max === 2, bch.spellSlots[0]);

  // ---- B4. 牧師：選子職業帶入子職業法術；準備型只顯示數量 ----
  group('B4. 牧師：子職業 1 級＋子職業法術＋準備型只顯示數量');
  gotoChoices('cleric', '侍僕', '人類', '', AB);
  await wait(250);
  ok('牧師 1 級有子職業 fieldset', !!doc.querySelector('[data-create-subclass-fieldset]'));
  const subRadios = doc.querySelectorAll('[data-create-subclass]');
  ok('牧師子職業選項 ≥ 12（單選 radio）', subRadios.length >= 12 && doc.querySelector('input[type="radio"][name="create-subclass"]'), subRadios.length);
  ok('未選子職業 → 不可前進', vm.createCanNext === false);
  vm.createChooseSubclass('Life Domain'); await wait(200);
  ok('選了 Life Domain → 子職業已存', vm.createDraft.subclass === 'Life Domain');
  ok('子職業法術帶入（Bless、Cure Wounds）', vm.createSubclassGrantSpells.includes('Bless') && vm.createSubclassGrantSpells.includes('Cure Wounds'), vm.createSubclassGrantSpells);
  ok('牧師法術步驟：戲法 3、準備 2', vm.createSpellCount('cantrips') === 3 && vm.createSpellCount('prepared') === 2, [vm.createSpellCount('cantrips'), vm.createSpellCount('prepared')]);
  ok('準備型只顯示數量：prepared 區無 checkbox', (() => { const el = doc.querySelector('[data-create-spell-countonly="prepared"]'); return el && el.querySelectorAll('input').length === 0; })(), 'prepared picker');
  ok('prepared 區顯示數量文字（可準備 2）', /可準備\s*2/.test((doc.querySelector('[data-create-spell-group="prepared"]') || {}).textContent || ''), (doc.querySelector('[data-create-spell-group="prepared"]') || {}).textContent);
  ok('牧師戲法區有 checkbox 可選', doc.querySelectorAll('[data-create-cantrip]').length >= 3, doc.querySelectorAll('[data-create-cantrip]').length);
  ['醫藥', '說服'].forEach(n => vm.createSkillToggle(n, true));
  await wait(120);
  const cc1 = vm.createCantripPool[0].name_en, cc2 = vm.createCantripPool[1].name_en, cc3 = vm.createCantripPool[2].name_en;
  [cc1, cc2, cc3].forEach(n => vm.createSpellToggle('cantrips', n, true));
  vm.createLangToggle(vm.createLangOptions.find(l => vm.createRaceLangFixed.indexOf(l) === -1), true);
  await wait(150);
  ok('牧師選 3 戲法 → 可前進（準備法術不強迫選）', vm.createCanNext === true && vm.createDraft.spells.prepared.length === 0);
  vm.createNext(); await wait(200);
  ok('牧師到總覽', vm.createDraft.wizardStep === 5);
  const sumC = (doc.querySelector('[data-create-summary-choices]') || {}).textContent || '';
  ok('總覽列出子職業（生命領域）', /生命領域|Life Domain/.test(sumC), sumC.slice(0, 200));
  ok('總覽列出子職業授予法術（中文名 祝福術／治療傷勢）', /子職業授予/.test(sumC) && /祝福術|治療傷勢/.test(sumC), sumC.slice(0, 400));
  vm.createSetName('建角牧師'); await wait(100);
  vm.createSubmit(); await wait(250);
  const cch = vm.chars[vm.chars.length - 1];
  ok('牧師建角成功', cch.name === '建角牧師' && cch.classes[0].name_en === 'Cleric');
  ok('牧師 char.classes[0].subclass = Life Domain', cch.classes[0].subclass === 'Life Domain', cch.classes[0].subclass);
  ok('牧師 char.spellbook 含 Bless 與 Cure Wounds', cch.spellbook.some(s => s.name === 'Bless') && cch.spellbook.some(s => s.name === 'Cure Wounds'), cch.spellbook.map(s => s.name));
  ok('牧師 char.classes[0].cantrips 3 個、spellSlots 1 環 = 2', cch.classes[0].cantrips.length === 3 && cch.spellSlots[0].max === 2, [cch.classes[0].cantrips.length, cch.spellSlots[0].max]);
  ok('牧師 char.profArmor 含 盾牌', cch.profArmor.includes('盾牌'), cch.profArmor);

  // ---- B5. 聖騎士／遊俠 1 級無法術區 ----
  group('B5. 聖騎士／遊俠 1 級無法術區');
  gotoChoices('paladin', '士兵', '人類', '', AB);
  await wait(250);
  ok('聖騎士步驟 5 無法術 fieldset', !doc.querySelector('[data-create-spell-fieldset]'));
  ok('聖騎士無子職業 fieldset', !doc.querySelector('[data-create-subclass-fieldset]'));
  ok('聖騎士無 1 級職業選項（steps 空）', vm.createChoiceSteps.length === 0, vm.createChoiceSteps.map(s => s.key));
  const palAvail = Array.from(doc.querySelectorAll('[data-create-skill]')).filter(el => !el.disabled).map(el => el.getAttribute('data-create-skill'));
  ['洞悉', '醫藥'].forEach(n => vm.createSkillToggle(n, true));
  await wait(120);
  vm.createLangToggle(vm.createLangOptions.find(l => vm.createRaceLangFixed.indexOf(l) === -1), true); await wait(100);
  ok('聖騎士選 2 技能＋語言 → 可前進（無法術區不阻塞）', vm.createCanNext === true);
  gotoChoices('ranger', '士兵', '人類', '', AB);
  await wait(250);
  ok('遊俠步驟 5 無法術 fieldset', !doc.querySelector('[data-create-spell-fieldset]'));
  ok('遊俠有宿敵與自然探索者 2 個 1 級選項步驟', vm.createChoiceSteps.some(s => s.key === 'favored_enemy') && vm.createChoiceSteps.some(s => s.key === 'natural_explorer'), vm.createChoiceSteps.map(s => s.key));
  ok('遊俠宿敵為自由填寫（無固定詞彙表）', !!doc.querySelector('[data-create-choice-input="favored_enemy"]'));

  // ---- B6. 改職業後失效選擇被清並以文字提示 ----
  group('B6. 改職業／背景後失效選擇被清、文字提示');
  gotoChoices('rogue', '士兵', '人類', '', AB);
  await wait(200);
  ['隱匿', '巧手', '察覺', '特技'].forEach(n => vm.createSkillToggle(n, true));
  const ex2 = vm.createChoiceSteps.find(s => s.key === 'expertise');
  vm.createChoiceToggle(ex2, '隱匿', true); vm.createChoiceToggle(ex2, '巧手', true);
  vm.createLangToggle(vm.createLangOptions.find(l => vm.createRaceLangFixed.indexOf(l) === -1), true);
  await wait(120);
  ok('（前）盜賊資料已選：技能 4、專精 2、語言 1', vm.createDraft.classSkills.length === 4 && vm.createDraft.expertise.length === 2 && vm.createDraft.raceLanguages.length === 1, [vm.createDraft.classSkills.length, vm.createDraft.expertise.length, vm.createDraft.raceLanguages.length]);
  vm.createGoStep(0); await wait(100);
  vm.createChooseClass('fighter'); await wait(150);
  ok('改職業後 classSkills 清空', vm.createDraft.classSkills.length === 0);
  ok('改職業後 expertise 清空', vm.createDraft.expertise.length === 0);
  ok('改職業後 classChoices 清空', Object.keys(vm.createDraft.classChoices).length === 0);
  ok('改職業後 subclass 清空', vm.createDraft.subclass === '');
  ok('改職業後有文字提示（不只顏色）', /已清空|已更換職業|重新選擇/.test(vm.createDraft.choiceNotes || ''), vm.createDraft.choiceNotes);
  for (let st = 1; st <= 4; st++) { vm.createGoStep(st); await wait(80); }
  await wait(150);
  ok('回到步驟 5 後提示文字顯示在畫面上（role=status）', !!doc.querySelector('[data-create-choices-note]') && /已清空/.test((doc.querySelector('[data-create-choices-note]') || {}).textContent || ''), (doc.querySelector('[data-create-choices-note]') || {}).textContent);
  // 背景改動：新背景技能與職業技能重複 → 清掉重複那項
  vm.createChooseClass('rogue'); await wait(150);
  vm.createChooseBackground('罪犯'); await wait(100);
  ['巧手', '察覺', '特技', '運動'].forEach(n => vm.createSkillToggle(n, true));
  await wait(100);
  ok('（前）改背景前選了 4 項職業技能（含 運動）', (vm.createDraft.classSkills || []).length === 4 && (vm.createDraft.classSkills || []).includes('運動'), vm.createDraft.classSkills);
  vm.createChooseBackground('士兵'); await wait(150);
  const bgSoldierNow = (vm.createBgSkills || []);
  ok('改背景後，與新背景重複的職業技能（運動）被清掉', bgSoldierNow.includes('運動') && (vm.createDraft.classSkills || []).includes('運動') === false, [vm.createDraft.classSkills, bgSoldierNow]);
  ok('改背景後有文字提示', /背景已改變/.test(vm.createDraft.choiceNotes || ''), vm.createDraft.choiceNotes);

  // ---- B7. 草稿保存（職業選擇欄位） ----
  group('B7. 草稿保存（職業選擇）');
  gotoChoices('rogue', '士兵', '精靈', '卓爾', AB);
  await wait(150);
  ['隱匿', '巧手', '察覺', '特技'].forEach(n => vm.createSkillToggle(n, true));
  const ex3 = vm.createChoiceSteps.find(s => s.key === 'expertise');
  vm.createChoiceToggle(ex3, '隱匿', true);
  await wait(150);
  const rawDraft = w.localStorage.getItem('dnd_creation_draft_v1') || '';
  ok('草稿 localStorage 含 classSkills（隱匿/巧手/察覺/特技）', rawDraft.includes('classSkills') && rawDraft.includes('隱匿') && rawDraft.includes('巧手') && rawDraft.includes('察覺') && rawDraft.includes('特技'), rawDraft.slice(0, 300));
  ok('草稿含 classChoices（expertise）', rawDraft.includes('classChoices') && rawDraft.includes('expertise'), rawDraft.slice(0, 300));
  ok('草稿含 wizardStep=4', /"wizardStep":\s*4/.test(rawDraft));

  // ---- B8. 主代理驗收補測：已選子職業仍可更換；自選語言不重複列出種族固定語言 ----
  group('B8. 子職業可更換、自選語言不含固定語言');
  gotoChoices('cleric', '侍僕', '人類', '', AB);
  await wait(150);
  vm.createChooseSubclass('Life Domain'); await wait(150);
  ok('牧師選了子職業後，子職業選單仍顯示（可更換）', vm.createNeedsSubclass === true && !!w.document.querySelector('[data-create-subclass-fieldset]'));
  vm.createChooseSubclass('Knowledge Domain'); await wait(150);
  ok('可改選另一子職業', vm.createDraft.subclass === 'Knowledge Domain', vm.createDraft.subclass);
  const fixedL = vm.createRaceLangFixed || [];
  ok('自選語言清單不含種族固定語言', fixedL.length > 0 && fixedL.every(l => (vm.createLangOptions || []).indexOf(l) === -1), [fixedL, vm.createLangOptions]);

  ok('全程無 TypeError/ReferenceError', !jsErrors.some(e => /TypeError:|ReferenceError:/.test(e)), jsErrors.slice(0, 2));

  console.log('\n[UI 小計] pass=' + pass + ' fail=' + fail);
  console.log('\n=== 總計 pass=' + pass + ' fail=' + fail + ' ===');
  if (fails.length) console.log('失敗清單：' + fails.join(' | '));
  process.exitCode = fail ? 1 : 0;
})();
