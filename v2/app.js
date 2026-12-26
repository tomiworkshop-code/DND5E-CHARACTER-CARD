/* ============================================================
   DND5E Character Card V2 — 應用主邏輯 (extracted from index.html)
   於全域作用域執行；依賴 head 中載入的 Vue 與 character-schema.js。
   ============================================================ */
    const { createApp, ref, computed, watch, onMounted } = Vue;
/* ===== 內嵌職業資料（離線可用，不靠外部 fetch） ===== */

    window.uid = () => Date.now().toString(36) + Math.random().toString(36).substr(2);

    /* ===== 存檔邏輯已抽至 shared/store.js（window.DND5E_STORE）；下方為委派綁定 ===== */
    const STORE = window.DND5E_STORE;
    const LS_IDENTITIES      = STORE.LS.IDENTITIES;
    const LS_INSTANCES       = STORE.LS.INSTANCES;
    const LS_WORLDS          = STORE.LS.WORLDS;
    const LS_ACTIVE_WORLD    = STORE.LS.ACTIVE_WORLD;
    const LS_ACTIVE_INSTANCE = STORE.LS.ACTIVE_INSTANCE;
    const LS_SCHEMA_VER      = STORE.LS.SCHEMA_VER;
    const LS_SETTINGS        = STORE.LS.SETTINGS;
    const DEFAULT_WORLD_ID   = STORE.DEFAULT_WORLD_ID;
    const loadSettings          = STORE.loadSettings;
    const pickIdentityFields    = STORE.pickIdentityFields;
    const pickMechanicalFields  = STORE.pickMechanicalFields;
    const pickInstanceNarrative = STORE.pickInstanceNarrative;
    const composeC              = STORE.composeC;
    const decomposeC            = STORE.decomposeC;
    const migrateToV2           = STORE.migrateToV2;







    /* 來源群組顯示定義（順序即顯示順序），改用 emoji 以符合 V2 風格 */
    const SOURCE_GROUP_DEFS = [
      { key:"core",      icon:"book", label:"核心規則" },
      { key:"adventure", icon:"world", label:"冒險模組" },
      { key:"setting",   icon:"globe", label:"戰役設定" },
      { key:"ua",        icon:"flask", label:"試行內容（UA / 直播）" },
      { key:"other",     icon:"question", label:"其他 / 未分類" }
    ];

    /* ===== 規則版本（掘世界層；出團時依世界 ruleVersion 載入對應資料集）=====
     * 決策（Tommy 2026-09-10）：版本屬於世界，不掛角色；出團時轉換，畫面跟右上全域設定。
     * 2014 走 data/ 根目錄（向後相容）；其餘版本走 data/<版本>/，缺檔自動回退 2014。 */
    const RULE_VERSIONS = [
      { id: '2014', label: '5e (2014)' },
      { id: '2024', label: '5.5e (2024)' },
      { id: '5.5R', label: '5.5R（待定義）' }
    ];
    const DEFAULT_RULE_VERSION = '2014';
    const ruleVersionLabel = (id) => (RULE_VERSIONS.find(v => v.id === id)?.label) || (id || DEFAULT_RULE_VERSION);
    function ruleDataUrls(ver, file){
      return (!ver || ver === DEFAULT_RULE_VERSION)
        ? ['../data/' + file]
        : ['../data/' + ver + '/' + file, '../data/' + file];
    }
    /* 依版本取資料檔；版本專屬檔若標 _meta.inherit:'2014' 代表「本版差異尚未提供」，自動回退 2014 canonical。 */
    async function loadRuleJson(ver, file){
      const urls = ruleDataUrls(ver, file);
      for (let i = 0; i < urls.length; i++){
        try {
          const r = await fetch(urls[i]);
          if (!r.ok) continue;
          const d = await r.json();
          if (d && d._meta && d._meta.inherit && d._meta.inherit !== ver && i < urls.length - 1) continue;
          return d;
        } catch(e){ /* try next url */ }
      }
      return null;
    }

    const app = createApp({
      setup() {
        const coreRules = Vue.reactive({ CLASSES:[], SKILLS:[], CONDITIONS:[], COMMON_LANGUAGES:[], ARMOR_OPTIONS:[], WEAPON_OPTIONS:[], TOOL_OPTIONS:[], RACES:[], ALIGNMENTS:[], BACKGROUNDS:[] });
        
        /* 版本感知資料載入：依傳入版本載 core-rules/classes/spells/items/sources/races/feats。
         * 2014 走 data/ 根目錄；其餘版本走 data/<版本>/ 並在缺檔時回退 2014。
         * 出團（切換到不同版本的世界）時會重新載入對應資料集。 */
        const loadedRuleVersion = ref(null);
        async function loadRuleData(ver){
          ver = ver || DEFAULT_RULE_VERSION;
          try {
            const core = await loadRuleJson(ver, 'core-rules.json');
            if (core) Object.assign(coreRules, core);
            // core-rules.json 的 CLASSES 沒有 features，需補抓 classes.json 完整特性
            const classData = await loadRuleJson(ver, 'classes.json');
            if (classData && classData.classes) {
              coreRules.CLASSES.forEach(baseDef => {
                const fullDef = classData.classes.find(c => c?.name_en === baseDef?.name_en);
                if (fullDef) {
                  baseDef.features = fullDef.features || [];
                  (baseDef.subclasses || []).forEach(baseSc => {
                    const fullSc = (fullDef.subclasses || []).find(sc => sc?.name_en === baseSc?.name_en);
                    if (fullSc) baseSc.features = fullSc.features || [];
                  });
                }
              });
            }
          } catch(e){ console.error('Failed to load core rules', e); }
          try { const d = await loadRuleJson(ver, 'spells.json'); availableSpells.value = (d && (d.spells || d)) || []; dataState.spells = availableSpells.value; }
          catch(e){ console.error('無法讀取法術資料', e); }
          try { const d = await loadRuleJson(ver, 'items.json'); availableItems.value = (d && (d.items || [])) || []; dataState.items = availableItems.value; }
          catch(e){ console.error('無法讀取物品資料', e); availableItems.value = []; }
          try { const d = await loadRuleJson(ver, 'sources.json'); dataState.sources = (d && (d.sources || d)) || []; }
          catch(e){ console.error('無法讀取來源資料', e); }
          try { const d = await loadRuleJson(ver, 'races.json'); dataState.races = (d && (d.races || d)) || []; }
          catch(e){ console.error('無法讀取種族資料', e); }
          try { const d = await loadRuleJson(ver, 'feats.json'); availableFeats.value = (d && (d.feats || d)) || []; dataState.feats = availableFeats.value; }
          catch(e){ console.error('無法讀取專長資料', e); availableFeats.value = []; }
          try { reconcileSettings(); } catch(e){}
          loadedRuleVersion.value = ver;
        }
        const isMenuOpen = ref(false);
        const currentView = ref('dashboard');
        const chars = ref([]);
        const worlds = ref(JSON.parse(localStorage.getItem(LS_WORLDS)) || [{ id: DEFAULT_WORLD_ID, name: '單人漫遊', type: 'local', desc: '本地沙盒世界。在此處的所有數值變更會直接保存，無需等待 DM 批准。' }]);
        const selectedWorldObj = computed(() => worlds.value.find(w => w.id === selectedWorldKey.value) || worlds.value[0]);
        /* 目前出團世界的規則版本（畫面跟右上全域選定世界）；缺值→ 2014。 */
        const activeRuleVersion = computed(() => (selectedWorldObj.value && selectedWorldObj.value.ruleVersion) || DEFAULT_RULE_VERSION);

        const selectedCharId = ref(null);
        const selectedWorldKey = ref(DEFAULT_WORLD_ID);
        const activeModule = ref(null);
        const isEditMode = ref(false);
        const isWorldEditMode = ref(false);
        const worldEditTemp = Vue.reactive({ name: '', location: '', time: '', quest: '' });
        const startWorldEdit = () => {
          // 名稱屬於世界定義層（全域），location/time/quest 屬於角色在該世界的進度存檔槽
          worldEditTemp.name = selectedWorldObj.value.name || '';
          worldEditTemp.location = activeWorldProgress.value.location || '';
          worldEditTemp.time = activeWorldProgress.value.time || '';
          worldEditTemp.quest = activeWorldProgress.value.quest || '';
          isWorldEditMode.value = true;
        };
        const saveWorldEdit = () => {
          // 世界名稱 name 寫回全域世界定義；進度（location/time/quest）寫入角色層 activeWorldProgress
          selectedWorldObj.value.name = worldEditTemp.name;
          activeWorldProgress.value.location = worldEditTemp.location;
          activeWorldProgress.value.time = worldEditTemp.time;
          activeWorldProgress.value.quest = worldEditTemp.quest;
          isWorldEditMode.value = false;
        };
        const activeRecordTab = ref('log');
        const newRecordText = ref('');
        const recordTabs = [
          { id: 'log', icon: 'scroll', label: '戰報與大事紀' },
          { id: 'quest', icon: 'book', label: '任務與遭遇' },
          { id: 'npc', icon: 'handshake', label: '陣營與NPC' },
          { id: 'clue', icon: 'gem', label: '線索與寶物' }
        ];
        const addWorldRecord = () => {
          // 筆記屬於角色在該世界的進度存檔槽（activeWorldProgress），不再寫入全域世界物件
          if(!newRecordText.value.trim()) return;
          const wp = activeWorldProgress.value;
          if(!wp.records) wp.records = { log:[], quest:[], npc:[], clue:[] };
          if(!wp.records[activeRecordTab.value]) wp.records[activeRecordTab.value] = [];
          wp.records[activeRecordTab.value].unshift({ id: Date.now(), text: newRecordText.value, time: new Date().toLocaleString() });
          newRecordText.value = '';
        };
        const removeWorldRecord = (id) => {
          const wp = activeWorldProgress.value;
          if(wp.records && wp.records[activeRecordTab.value]) {
            wp.records[activeRecordTab.value] = wp.records[activeRecordTab.value].filter(n => n.id !== id);
          }
        };

        /* ===== PR-Local-3：本地擲骰器 + 戰報落帳 + 一鍵套用 HP（設計文件 §2.4、D5、R4） =====
         * 擲骰純算委派 shared/services/dice.js（純函式）；結果寫入該世界 records.log 戰報。
         * 一鍵套用 HP：直接改 char.hp.current → 觸發既有 watch(chars) → decomposeC 落帳並
         * bump version_m（本地權威）；不新開落帳路徑。依 R4：僅 local/offline-dm 開放。 */
        const diceState = Vue.reactive({
          expr: '1d20',        // 自訂骰式
          mode: 'normal',      // normal | adv | dis
          hpAmount: 0,         // 手填 HP 套用金額
          lastResult: null,    // 最後一次擲骰結果
          history: []          // 最近擲骰（UI 即時顯示，上限 20）
        });

        // 擲骰結果落帳到目前世界的戰報 records.log（反應寫入 → watch 自動持久化）。
        const pushWorldLog = (text, kind) => {
          const wp = activeWorldProgress.value;
          if (!wp) return;
          if (!wp.records) wp.records = { log: [], quest: [], npc: [], clue: [] };
          if (!Array.isArray(wp.records.log)) wp.records.log = [];
          wp.records.log.unshift({
            id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
            text: text,
            time: new Date().toLocaleString(),
            kind: kind || 'log'
          });
        };

        // 核心：擲骰 → 結構化結果 + 寫戰報。回傳結果物件（或 null）。
        const rollExpr = (expr, mode) => {
          const D = window.DND5E_DICE;
          if (!D) { alert('擲骰模組未載入'); return null; }
          let res;
          try { res = D.roll(expr, { mode: mode || diceState.mode }); }
          catch (e) { alert('骰式錯誤：' + (e && e.message ? e.message : e)); return null; }
          diceState.lastResult = res;
          diceState.history.unshift(res);
          if (diceState.history.length > 20) diceState.history.length = 20;
          const name = (selectedChar.value && selectedChar.value.name) || '冒險者';
          pushWorldLog(name + ' 擲骰：' + res.formula, 'dice');
          return res;
        };
        const rollQuick = (expr) => rollExpr(expr, diceState.mode);
        const rollCustom = () => rollExpr(diceState.expr, diceState.mode);
        const setDiceMode = (m) => { diceState.mode = (diceState.mode === m ? 'normal' : m); };

        // 一鍵套用 HP 只在 local / offline-dm 開放（R4：避免連線世界偽造 version_m 領先）。
        const canApplyHp = computed(() => sessionMode.value !== 'connected');

        // 套用數值到 HP：delta 為增量（傷害負/治療正）；opts.set=true 則直接設為該值。
        // 一律走 char.hp.current 反應→ watch(chars) → decomposeC bump version_m（不繞過）。
        const applyHp = (delta, opts) => {
          if (!canApplyHp.value) { alert('連線 DM 模式下停用一鍵套用（避免偽造版本領先）。HP 變更請由 DM 下指令。'); return; }
          const c = selectedChar.value;
          if (!c) { alert('請先選擇角色'); return; }
          if (!c.hp || typeof c.hp !== 'object') c.hp = { current: 0, max: 0 };
          const max = Number(c.hp.max) || 0;
          const before = Number(c.hp.current) || 0;
          let after = (opts && opts.set) ? (Number(delta) || 0) : before + (Number(delta) || 0);
          if (after < 0) after = 0;
          if (max > 0 && after > max) after = max;   // max=0 視為未設上限
          if (after === before) { pushWorldLog('HP 無變化（' + before + '）', 'hp'); return; }
          c.hp.current = after;   // reactive → decomposeC 落帳並 bump version_m
          const verb = after >= before ? '治療' : '受傷';
          pushWorldLog('HP ' + verb + '：' + before + ' → ' + after, 'hp');
        };
        // 從最後一次擲骰套用：sign<0 傷害（扣血）、sign>=0 治療（加血）。
        const applyHpFromDice = (sign) => {
          const res = diceState.lastResult;
          if (!res) { alert('尚無擲骰結果，請先擲骰'); return; }
          applyHp((sign < 0 ? -1 : 1) * res.total);
        };
        // 手填金額套用（傷害/治療按鈕）。
        const applyHpManual = (sign) => {
          const amt = Math.abs(Number(diceState.hpAmount) || 0);
          if (!amt) { alert('請輸入套用金額'); return; }
          applyHp((sign < 0 ? -1 : 1) * amt);
          diceState.hpAmount = 0;
        };
        /* ===== B 期：升級精靈接線（純邏輯在 shared/levelup-wizard.js）===== */
        // Reactive wrapper; the fetched data lives in a non-reactive holder and is swapped in whole.
        const _levelupHolder = { data: null };
        const levelupData = Vue.reactive({ choices: null, error: '', loaded: false });
        const levelupOpen = ref(false);
        const levelupState = Vue.shallowRef(null);
        const levelupStep = ref(null);
        const levelupError = ref('');
        const levelupResult = ref(null);
        const levelupSelCharId = ref('');
        const levelupAsiA = ref('str');
        const levelupAsiB = ref('');
        const levelupAsiMode = ref('score');
        const levelupAsiFeat = ref('');
        // UI-only partial picks; the wizard stores a step only when its count is complete.
        const levelupPartial = Vue.reactive({ id: '', choice: [], spells: { cantrips: [], known: [], prepared: [], spellbook: [] } });
        // U2：HP 由玩家在本級輸入（不自動代填、不代擲骰）；字串保留輸入框原值，整數 >= 1 才有效。
        const levelupHpInput = ref('');

        const loadLevelupData = async () => {
          try {
            const d = await loadRuleJson(activeRuleVersion.value, 'class-choices.json');
            if (!d || !d.choices) throw new Error('class-choices.json 缺少 choices');
            // 以 reactive 物件承載，Vue 才能追蹤載入完成。
            _levelupHolder.data = d;
            levelupData.choices = d;
            levelupData.loaded = true; levelupData.error = '';
          } catch (e) {
            levelupData.loaded = false;
            levelupData.error = '升級規則資料載入失敗：' + (e && e.message ? e.message : e);
          }
          return levelupData.loaded;
        };
        loadLevelupData();
        // Optional short summaries; absence only falls back to neutral help text.
        const optionSummaries = Vue.reactive({ subclasses: {}, options: {}, skills: {}, subclassFeatures: {} });
        loadRuleJson(activeRuleVersion.value, 'option-summaries.json').then(d => {
          if (d) { optionSummaries.subclasses = d.subclasses || {}; optionSummaries.options = d.options || {}; optionSummaries.skills = d.skills || {}; optionSummaries.subclassFeatures = d.subclassFeatures || {}; }
        }).catch(() => {});
        const subclassSummary = (clsK, nameEn) => {
          const own = (optionSummaries.subclasses[clsK] || {})[nameEn];
          if (own) return own;
          const def = (coreRules.CLASSES || []).find(k => String(k.name_en || '').toLowerCase() === clsK);
          const s = def && (def.subclasses || []).find(x => x.name_en === nameEn);
          return (s && s.desc_zh) || '';
        };
        const optionSummary = (clsK, ck, nameEn) => ((optionSummaries.options[clsK] || {})[ck] || {})[nameEn] || '';
        const skillDesc = (zh) => optionSummaries.skills[zh] || '';
        function timelineProgressNote(ch, raw, lv) {
          const rules = (typeof window !== 'undefined' && window.DND5E_LEVEL_RULES) || null;
          if (!rules || !rules.spellSlotsFor) return '';
          const key = raw && (raw.name_en || raw.name);
          if (!key) return '';
          const probe = (n) => ({ classes: [{ name_en: key, level: n, subclass: classSubclassEn(raw) || null }] });
          const slotsOf = (n) => {
            try { return (rules.spellSlotsFor(probe(n)).slots) || {}; } catch (e) { return {}; }
          };
          const prev = slotsOf(lv - 1);
          const now = slotsOf(lv);
          const bits = [];
          Object.keys(now).forEach(k => {
            const gain = (Number(now[k]) || 0) - (Number(prev[k]) || 0);
            if (gain > 0) bits.push(k + ' 環 +' + gain);
          });
          let cantrip = '';
          if (rules.cantripsFor) {
            const gain = (Number(rules.cantripsFor(key, lv)) || 0) - (Number(rules.cantripsFor(key, lv - 1)) || 0);
            if (gain > 0) cantrip = '戲法已知 +' + gain;
          }
          if (!bits.length && !cantrip) return '';
          return '施法進度（只算此職業）：' + [cantrip].concat(bits).filter(Boolean).join('、');
        }
        // Optional one-line spell summaries keyed by spells.json name_en (prose only; absence is silent).
        const spellSummaries = Vue.reactive({ spells: {} });
        const loadSpellSummaries = () => loadRuleJson(activeRuleVersion.value, 'spell-summaries.json').then(d => {
          if (d) spellSummaries.spells = (d.spells && typeof d.spells === 'object') ? d.spells : (d._meta ? {} : d);
        }).catch(() => {});
        loadSpellSummaries();
        // reload summaries whenever the rule version changes (file is shared across versions)
        watch(loadedRuleVersion, () => { loadSpellSummaries(); });
        const spellSummary = (x) => {
          if (!x) return '';
          const map = spellSummaries.spells || {};
          const norm = (v) => String(v || '').trim().toLowerCase();
          if (typeof x === 'string') {
            if (map[x]) return map[x];
            const nx = norm(x);
            if (!nx) return '';
            for (const k in map) { if (norm(k) === nx) return map[k]; }
            return '';
          }
          if (typeof x !== 'object') return '';
          const ne = x.name_en || x.nameEn;
          if (ne) {
            if (map[ne]) return map[ne];
            for (const k in map) { if (norm(k) === norm(ne)) return map[k]; }
          }
          const list = availableSpells.value || [];
          const idN = norm(x.id), nameN = norm(x.name), zhN = norm(x.name_zh);
          if (!idN && !nameN && !zhN) return '';
          const hit = list.find(s => s && ((idN && norm(s.id) === idN) || (nameN && (norm(s.name_en) === nameN || norm(s.name_zh) === nameN)) || (zhN && (norm(s.name_zh) === zhN || norm(s.name_en) === zhN))));
          const en = hit && hit.name_en;
          if (en) return map[en] || map[norm(en)] || '';
          return '';
        };
        function spellLibraryHit(spell) {
          const list = availableSpells.value || [];
          const norm = (v) => String(v || '').trim().toLowerCase();
          if (!spell) return null;
          if (typeof spell !== 'object') {
            const n = norm(spell);
            return list.find(s => s && (norm(s.name_en) === n || norm(s.name_zh) === n || norm(s.id) === n)) || null;
          }
          const idN = norm(spell.id), nameN = norm(spell.name), zhN = norm(spell.name_zh), enN = norm(spell.name_en);
          return list.find(s => s && ((idN && norm(s.id) === idN) || (enN && norm(s.name_en) === enN) || (nameN && (norm(s.name_zh) === nameN || norm(s.name_en) === nameN)) || (zhN && (norm(s.name_zh) === zhN || norm(s.name_en) === zhN)))) || null;
        }
        const spellEffect = (spell) => {
          const hit = spellLibraryHit(spell);
          const fromLib = hit && (Array.isArray(hit.entries_zh) ? hit.entries_zh.filter(Boolean).join('\n') : (hit.desc_zh || hit.desc || ''));
          return String(fromLib || (spell && spell.desc) || '').trim();
        };
        const levelupRetryLoad = () => loadLevelupData();
        const levelupWiz = () => window.DND5E_LEVELUP_WIZARD || null;
        // Lazy: only evaluated once the wizard is open (avoids touching sessionMode at setup).
        const levelupBtnEnabled = computed(() => !!(levelupData.loaded && selectedWorldObj.value && selectedChar.value));
        const levelupCanCommit = computed(() => {
          const W = levelupWiz();
          // 追蹤 levelupStep（每次 refresh 換新物件）以確保輸入 HP 後重算提交閘門。
          void levelupStep.value;
          if (!levelupOpen.value || !W || !levelupState.value) return false;
          // DM-hosted worlds are preview-only (both connected and offline-dm views).
          const w = selectedWorldObj.value;
          if (!w || w.type === 'dm') return false;
          if (!W.canCommit(levelupState.value)) return false;
          return sessionMode.value === 'local';
        });
        // U2：本級 HP 增加值（玩家輸入）。未填／非整數／< 1 → null。
        const levelupHpGain = computed(() => {
          // 追蹤 levelupStep（每次 refresh 換新物件）以確保輸入 HP 後重算。
          void levelupStep.value;
          const st = levelupState.value;
          const d = st && st.draft;
          return (d && typeof d.hpGain === 'number' && d.hpGain >= 1) ? d.hpGain : null;
        });
        function levelupHpSet(val, el) {
          // 輸入框是受控的：Vue 重繪後 value 會回到 levelupHpInput；用 el.value 作唯一來源。
          if (el && el.value !== undefined) val = el.value;
          levelupHpInput.value = (val === null || val === undefined) ? '' : String(val);
          const W = levelupWiz(); const st = levelupState.value;
          if (!W || !st || !st.draft || !st.draft.plan) return;
          const r = W.setHp(st, val);
          if (r.ok) { levelupError.value = ''; levelupRefreshStep(); return; }
          // 非法值（如 0、負數、小數）：不存入草稿，只提示；確認鍵維持停用。
          levelupError.value = 'HP 增加值須為 1 或以上的整數。';
          levelupRefreshStep();
        }
        // 規則平均值（供提示文字参考用；不代填入）。
        const levelupHpAverage = computed(() => {
          const st = levelupState.value;
          return (st && st.plan && Number(st.plan.hpGain)) || 0;
        });
        // 本級職業生命骰（d6／d8／d10／d12）與體質調整值，供 HP 說明文字用。
        const levelupHpHint = computed(() => {
          const st = levelupState.value;
          const plan = st && st.plan;
          const ch = selectedChar.value;
          const out = { die: '', avgDie: '', conMod: 0, avg: levelupHpAverage.value };
          if (!plan) return out;
          const dice = { barbarian: 12, fighter: 10, paladin: 10, ranger: 10, bard: 8, cleric: 8, druid: 8, monk: 8, rogue: 8, warlock: 8, artificer: 8, sorcerer: 6, wizard: 6 };
          const d = dice[plan.class] || 0;
          if (d) { out.die = 'd' + d; out.avgDie = String(Math.floor(d / 2) + 1); }
          const conScore = (ch && ch.abilities && Number(ch.abilities.con) || 10) + (ch && ch.abilityBonus && Number(ch.abilityBonus.con) || 0);
          out.conMod = Math.floor((conScore - 10) / 2);
          out.conText = (out.conMod >= 0 ? '+' : '') + out.conMod;
          return out;
        });
        // U2：角色頁「職業與等級」各職業逐級列表底部加「升一級」；下一級 = 該職業最高級 + 1（兼職可選既有職業或新兼職）。
        const levelupNextLevel = computed(() => {
          const ch = selectedChar.value;
          const list = (ch && ch.classes) || [];
          let max = 0;
          list.forEach(c => { max = Math.max(max, Number(c && c.level) || 0); });
          return Math.min(20, max + 1);
        });
        const levelupPageStartLabel = computed(() => {
          const ch = selectedChar.value;
          const nm = (ch && ch.name) || '此角色';
          return nm + ' 升至第 ' + levelupNextLevel.value + ' 級';
        });
        const levelupPageShow = computed(() => {
          const ch = selectedChar.value;
          if (!ch) return false;
          const list = ch.classes || [];
          if (!list.length) return true; // 無職業資料仍可由新兼職起步
          return levelupNextLevel.value <= 20 && list.some(c => (Number(c && c.level) || 0) < 20);
        });
        const levelupIsDmWorld = computed(() => {
          const w = selectedWorldObj.value;
          return !!(w && w.type === 'dm');
        });
        const levelupPageEnabled = computed(() => levelupBtnEnabled.value && !levelupIsDmWorld.value && sessionMode.value === 'local');
        // U2：舊「升級」按鈕改為導向「職業與等級」頁並展開升級區。
        function levelupGoToPage() {
          if (!levelupBtnEnabled.value) return;
          if (currentView.value !== 'characters') currentView.value = 'characters';
          if (activeModule.value !== 'classes') activeModule.value = 'classes';
          isEditMode.value = false;
          if (levelupIsDmWorld.value || sessionMode.value !== 'local') return;
          if (!levelupOpen.value) openLevelupWizard();
        }
        const levelupSummary = computed(() => {
          const st = levelupState.value;
          if (!st || !st.plan) return null;
          return { plan: st.plan, lines: levelupPreviewLines(st) };
        });
        function levelupPreviewLines(st) {
          const rows = [];
          const plan = st.plan;
          if (!plan) return rows;
          const lab = levelupLab(plan.class);
          rows.push({ label: '職業等級', value: lab + ' ' + plan.currentLevel + ' → ' + plan.newLevel });
          rows.push({ label: 'HP 上限', value: '+' + (plan.hpGain || 0) });
          const d = st.draft;
          if (d && d.asi) {
            const aZh = levelupAbilityZh();
            rows.push({ label: '屬性／專長', value: d.asi.type === 'feat' ? ('專長：' + d.asi.feat) : ('+' + (d.asi.b ? 1 : 2) + ' ' + (aZh[d.asi.a] || d.asi.a) + (d.asi.b ? '、' + (aZh[d.asi.b] || d.asi.b) : '')) });
          }
          if (d && d.pendingSubclass) rows.push({ label: '子職業', value: d.pendingSubclass });
          return rows;
        }
        function levelupAbilityZh() {
          const out = {};
          (abilityDefs || []).forEach(a => { out[a.key] = a.zh; });
          return out;
        }
        const levelupAbilityDefs = computed(() => abilityDefs || []);
        const levelupFeatOptions = computed(() => (availableFeats.value || []).filter(f => f && f.name_en));
        const levelupClasses = computed(() => {
          const st = levelupState.value;
          return (st && st.availableClasses) || [];
        });
        function levelupSpellOptions(open, locked) {
          return (open || []).map(s => Object.assign({}, s, { luLocked: false })).concat((locked || []).map(s => Object.assign({}, s, { luLocked: true })));
        }
        const levelupSpellGroups = (step) => [
          { key: 'cantrips', label: '戲法', count: step.counts.cantrips || 0, options: levelupSpellOptions(step.cantripOptions, step.lockedCantrips) },
          { key: 'known', label: '已知法術', count: step.counts.known || 0, options: levelupSpellOptions(step.knownOptions, step.lockedKnown) },
          { key: 'prepared', label: '準備法術', count: step.counts.prepared || 0, options: levelupSpellOptions(step.preparedOptions, step.lockedPrepared) },
          { key: 'spellbook', label: '法術書', count: step.counts.spellbook || 0, options: levelupSpellOptions(step.spellbookOptions, step.lockedSpellbook) }
        ];
        function levelupAsiText(asi) {
          const zh = levelupAbilityZh();
          return '+' + (asi.b ? 1 : 2) + ' ' + (zh[asi.a] || asi.a) + (asi.b ? '、' + (zh[asi.b] || asi.b) : '');
        }
        function levelupLab(clsKey) {
          const c = levelupData.choices && levelupData.choices.classes && levelupData.choices.classes[clsKey];
          return (c && c.name_zh) || clsKey;
        }
        function levelupClassName(k) {
          const W = levelupWiz();
          return (W && W.classLabel(levelupData.choices, k).name_zh) || k;
        }
        function levelupClassLevel(clsK) {
          const ch = selectedChar.value;
          if (!ch) return 0;
          const hit = (ch.classes || []).find(c => c && String(c.name_en || c.name || '').toLowerCase() === clsK);
          return hit ? (Number(hit.level) || 0) : 0;
        }
        const levelupOptionLabel = (clsK, choiceKey, name) => {
          const def = (((levelupData.choices || {}).choices || {})[clsK] || {})[choiceKey] || null;
          const hit = def && (def.options || []).find(o => String(o.name_en).toLowerCase() === String(name).toLowerCase());
          return hit ? (hit.name_zh || hit.name_en || name) : name;
        };

        function levelupErrorText(code) {
          const map = {
            CHAR_NOT_FOUND: '找不到角色。', NOT_OPEN: '精靈未開啟。', ALREADY_COMMITTED: '這次升級已提交。',
            LOCAL_ONLY: 'DM 託管世界只能預覽，升級請由 DM 執行。', MISMATCH: '角色資料已變更，請重新開啟精靈。',
            STALE: '角色的職業等級已改變，請重新開啟精靈。', PLAN_CHANGED: '升級計畫已失效，請重新開啟精靈。',
            STEP_INCOMPLETE: '尚有步驟未完成。', CHOICE_UNDER: '選項數量不足。', CHOICE_OVER: '選項數量超出上限。',
            CHOICE_DUPLICATE: '有重複的選項。', CHOICE_NOT_AVAILABLE: '選項不符先決條件或不可選。',
            SPELL_UNDER: '法術數量不足。', SPELL_OVER: '法術數量超出上限。', SPELL_DUPLICATE: '法術重複。',
            SPELL_NOT_AVAILABLE: '法術不在本職業可選清單。', SPELL_ALREADY_KNOWN: '此戲法已會。',
            SPELL_SCHOOL_LIMIT: '超出不限學派名額：魔能騎士須選防護或塑能系，詭術師須選惑控或幻術系（3、8、14、20 級各多 1 個不限學派名額）。',
            SPELL_REQUIRED_CANTRIP: '詭術師的戲法必須包含「法師之手」。',
            ASI_SAME_ABILITY: '兩個屬性不可相同。', ABILITY_CAPPED: '屬性已達上限。', FEAT_INVALID: '專長不可選。',
            SUBCLASS_NOT_FOUND: '子職業名稱不合法。', UNMAPPED_CHOICE: '部分選項目前無法安全存檔，整個提交已取消。',
            HP_INVALID: 'HP 增加值須為 1 或以上的整數。'
          };
          return map[code] || ('升級未完成（' + code + '）。');
        }
        function levelupRefreshStep() {
          const W = levelupWiz();
          const st = levelupState.value;
          if (!W || !st) { levelupStep.value = null; return; }
          levelupStep.value = W.currentStep(st);
          levelupSyncPartial(levelupStep.value);
        }
        function levelupSyncPartial(step, force) {
          const id = step ? [step.kind, step.index, step.key || ''].join(':') : '';
          if (!force && id === levelupPartial.id) return;
          levelupPartial.id = id;
          levelupPartial.choice = step && step.kind === 'choice' ? (step.chosen || []).slice() : [];
          const sp = step && step.kind === 'spells' ? (step.chosen || {}) : {};
          levelupPartial.spells = { cantrips: (sp.cantrips || []).slice(), known: (sp.known || []).slice(), prepared: (sp.prepared || []).slice(), spellbook: (sp.spellbook || []).slice() };
        }
        const levelupHasPick = (list, name) => (list || []).some(x => String(x).toLowerCase() === String(name).toLowerCase());
        function levelupResetInputs() {
          levelupAsiA.value = 'str'; levelupAsiB.value = ''; levelupAsiMode.value = 'score'; levelupError.value = '';
        }
        function openLevelupWizard() {
          const W = levelupWiz();
          if (!W) { levelupError.value = '升級精靈模組未載入。'; return; }
          if (!levelupData.loaded) { levelupError.value = levelupData.error || '升級規則資料未載入。'; return; }
          const ch = selectedChar.value;
          if (!ch) { levelupError.value = '請先選擇角色。'; return; }
          levelupSelCharId.value = ch.id;
          const st = W.createWizardState({
            characters: chars.value, worlds: worlds.value, localWorldId: DEFAULT_WORLD_ID,
            classChoices: levelupData.choices, spells: availableSpells.value || [], feats: availableFeats.value || [],
            abilityDefs: abilityDefs || []
          });
          const r = W.open(st, { characterId: ch.id, worldId: selectedWorldKey.value });
          if (!r.ok) { levelupError.value = levelupErrorText(r.error); return; }
          levelupState.value = st;
          levelupResult.value = null;
          levelupPartial.id = '';
          levelupHpInput.value = '';
          levelupOpen.value = true;
          levelupResetInputs();
          levelupRefreshStep();
        }
        function cancelLevelup() {
          const W = levelupWiz();
          if (W && levelupState.value) W.cancel(levelupState.value);
          levelupState.value = null; levelupStep.value = null; levelupOpen.value = false; levelupError.value = '';
          levelupPartial.id = ''; levelupHpInput.value = '';
        }
        function levelupChooseClass(clsK) {
          const W = levelupWiz(); if (!W || !levelupState.value) return;
          const r = W.chooseClass(levelupState.value, clsK);
          if (!r.ok) { levelupError.value = levelupErrorText(r.error); return; }
          levelupError.value = '';
          levelupRefreshStep();
        }
        function levelupChooseSubclass(name) {
          const W = levelupWiz(); if (!W || !levelupState.value) return;
          const r = W.chooseSubclass(levelupState.value, name);
          if (!r.ok) { levelupError.value = levelupErrorText(r.error); return; }
          levelupError.value = '';
          levelupRefreshStep();
        }
        function levelupApplyAsi() {
          const W = levelupWiz(); if (!W || !levelupState.value) return;
          let val;
          if (levelupAsiMode.value === 'feat') val = { type: 'feat', feat: levelupAsiFeat.value };
          else val = { type: 'score', a: levelupAsiA.value, b: levelupAsiB.value || undefined };
          const r = W.setAsi(levelupState.value, val);
          if (!r.ok) { levelupError.value = levelupErrorText(r.error); return; }
          levelupError.value = '';
          levelupRefreshStep();
        }
        function levelupToggleChoice(choiceKey, name) {
          const W = levelupWiz(); const st = levelupState.value; const step = levelupStep.value;
          if (!W || !st || !step || step.kind !== 'choice') return;
          const cur = levelupPartial.choice.slice();
          const i = cur.findIndex(x => String(x).toLowerCase() === String(name).toLowerCase());
          if (i === -1) {
            if (cur.length >= step.count) { levelupError.value = '已達應選數量（' + step.count + '），請先取消其他選項。'; return; }
            cur.push(name);
          } else cur.splice(i, 1);
          levelupPartial.choice = cur;
          if (cur.length !== step.count) {
            if (W.clearCurrentStep) W.clearCurrentStep(st);
            levelupError.value = '';
            levelupStep.value = W.currentStep(st);
            return;
          }
          const r = W.setChoices(st, choiceKey, cur);
          if (!r.ok) { levelupError.value = levelupErrorText(r.error); return; }
          levelupError.value = '';
          levelupRefreshStep();
        }
        function levelupSpellFull(g) {
          return !!(g && g.count > 0 && ((levelupPartial.spells || {})[g.key] || []).length >= g.count);
        }
        /* 魔能騎士／詭術師學派限制：學派中文、是否越界、越界名額是否用完 */
        const levelupLR = () => (typeof window !== 'undefined' && window.DND5E_LEVEL_RULES) || null;
        function levelupSchoolZh(s) {
          const L = levelupLR();
          return (s && s.school && L && L.SCHOOL_ZH && L.SCHOOL_ZH[s.school]) || '';
        }
        function levelupSpellOff(s) {
          const step = levelupStep.value; const L = levelupLR();
          return !!(step && step.schoolRule && L && L.isOffSchool && L.isOffSchool(step.schoolRule, s));
        }
        function levelupOffPicked() {
          const step = levelupStep.value; if (!step || !step.schoolRule) return 0;
          const opts = step.knownOptions || [];
          return ((levelupPartial.spells || {}).known || []).filter(n => {
            const s = opts.find(o => String(o.name_en).toLowerCase() === String(n).toLowerCase());
            return s && levelupSpellOff(s);
          }).length;
        }
        function levelupSpellTakenElsewhere(g, s) {
          const sp = levelupPartial.spells || {};
          const n = String(s.name_en || '').toLowerCase();
          return ['cantrips', 'known', 'prepared', 'spellbook'].some(k => k !== g.key && (sp[k] || []).some(x => String(x).toLowerCase() === n));
        }
        function levelupSpellBlocked(g, s) {
          if (s && s.luLocked) return true;
          if (levelupHasPick((levelupPartial.spells || {})[g.key], s.name_en)) return false;
          if (levelupSpellTakenElsewhere(g, s)) return true;
          if (levelupSpellFull(g)) return true;
          const step = levelupStep.value;
          return !!(g.key === 'known' && step && step.schoolRule && levelupSpellOff(s) && levelupOffPicked() >= step.schoolRule.offRemaining);
        }
        function levelupToggleSpell(group, name, ev) {
          const W = levelupWiz(); const st = levelupState.value; const step = levelupStep.value;
          if (!W || !st || !step || step.kind !== 'spells') return;
          const sel = levelupPartial.spells || {};
          const cur = { cantrips: (sel.cantrips || []).slice(), known: (sel.known || []).slice(), prepared: (sel.prepared || []).slice(), spellbook: (sel.spellbook || []).slice() };
          const arr = cur[group];
          const i = arr.findIndex(x => String(x).toLowerCase() === String(name).toLowerCase());
          if (i === -1) {
            const alreadyElsewhere = ['cantrips', 'known', 'prepared', 'spellbook'].some(k => k !== group && cur[k].some(x => String(x).toLowerCase() === String(name).toLowerCase()));
            if (alreadyElsewhere) {
              if (ev && ev.target) ev.target.checked = false;
              levelupError.value = '這個已經在其他欄選過，不能再選一次。';
              return;
            }
            if (arr.length >= (step.counts[group] || 0)) {
              /* 已選滿：狀態沒變，Vue 不會重繪，原生勾選框要自己還原，否則看起來像沒有上限 */
              if (ev && ev.target) ev.target.checked = false;
              levelupError.value = '已達應選數量，請先取消其他選項。';
              return;
            }
            if (group === 'known' && step.schoolRule) {
              const sp = (step.knownOptions || []).find(o => String(o.name_en).toLowerCase() === String(name).toLowerCase());
              if (sp && levelupSpellOff(sp) && levelupOffPicked() >= step.schoolRule.offRemaining) {
                if (ev && ev.target) ev.target.checked = false;
                levelupError.value = step.schoolRule.label + '的已知法術須為' + step.schoolRule.schoolsZh.join('或') + '系；不限學派名額已用完。';
                return;
              }
            }
            arr.push(name);
          } else arr.splice(i, 1);
          levelupPartial.spells = cur;
          const groups = ['cantrips', 'known', 'prepared', 'spellbook'];
          if (groups.some(g => cur[g].length !== (step.counts[g] || 0))) {
            if (W.clearCurrentStep) W.clearCurrentStep(st);
            levelupError.value = '';
            levelupStep.value = W.currentStep(st);
            return;
          }
          const r = W.setSpells(st, cur);
          if (!r.ok) { levelupError.value = levelupErrorText(r.error); return; }
          levelupError.value = '';
          levelupRefreshStep();
        }
        function levelupNext() {
          const W = levelupWiz(); if (!W || !levelupState.value) return;
          const r = W.next(levelupState.value);
          if (!r.ok) {
            levelupError.value = levelupErrorText(r.error);
            // 焦點移到第一個可操作的選項或提交鍵（錯誤已顯示在 #lu-error）。
            const box = document.getElementById('levelup-wizard');
            if (box) {
              const focus = box.querySelector('#lu-choice-options input, #lu-spell-options input, #lu-asi-a, #lu-subclass-options input, [data-levelup-commit]');
              if (focus && focus.focus) focus.focus();
            }
            return;
          }
          levelupError.value = '';
          levelupRefreshStep();
        }
        function levelupPrev() {
          const W = levelupWiz(); if (!W || !levelupState.value) return;
          const r = W.prev(levelupState.value);
          if (r.ok) { levelupError.value = ''; levelupRefreshStep(); }
        }
        function levelupSelectedCharChanged() {
          if (levelupOpen.value) cancelLevelup();
        }
        function commitLevelup() {
          const W = levelupWiz(); const st = levelupState.value;
          if (!W || !st || !levelupOpen.value) return;
          // Hard guard: never write from a DM-hosted world (UI + logic both enforce).
          const _w = selectedWorldObj.value;
          if (!_w || _w.type === 'dm') { levelupError.value = levelupErrorText('LOCAL_ONLY'); return; }
          const ch = levelupSelectedChar();
          if (!ch) { levelupError.value = levelupErrorText('CHAR_NOT_FOUND'); return; }
          const r = W.commit(st);
          if (!r.ok) { levelupError.value = levelupErrorText(r.error); return; }
          const nc = r.character;
          Object.keys(nc).forEach(k => { ch[k] = nc[k]; });
          levelupResult.value = { name: ch.name || '角色', className: levelupClassName((st.plan && st.plan.class) || '') };
          levelupOpen.value = false;
          levelupHpInput.value = '';
          levelupState.value = null; levelupStep.value = null; levelupError.value = '';
        }
        function levelupSelectedChar() {
          const id = (levelupState.value && levelupState.value.draft && levelupState.value.draft.characterId) || levelupSelCharId.value;
          return (chars.value || []).find(c => c && c.id === id) || null;
        }

        /* ===== C 期：等級紀錄與逐級修改（純邏輯在 shared/level-history.js）===== */
        const SPELL_GROUPS_UI = ['cantrips', 'known', 'prepared', 'spellbook'];
        const levelHistory = Vue.reactive({
          open: false, classKey: '', editOpen: false, editLevel: 0, error: '', affected: [], affectedPayload: '', result: '', recordedEdit: null,
          edit: { subclass: '', asiType: 'keep', asiA: 'str', asiB: '', feat: '', choices: {}, spells: { cantrips: [], known: [], prepared: [], spellbook: [] } },
          free: false
        });
        const levelHistoryLib = () => window.DND5E_LEVEL_HISTORY || null;
        const lhCtx = () => ({ classChoices: levelupData.choices, spells: availableSpells.value || [], feats: availableFeats.value || [],
          abilityDefs: abilityDefs || [], worlds: worlds.value, localWorldId: DEFAULT_WORLD_ID });
        // DM-hosted worlds are view-only: both the UI and the logic refuse writes.
        const levelHistoryReadOnly = computed(() => {
          const w = selectedWorldObj.value;
          const lib = levelHistoryLib();
          if (!levelHistoryLib()) return true;
          return !lib.isLocalWorld(lhCtx(), selectedWorldKey.value) || sessionMode.value === 'connected';
        });
        const levelHistoryData = computed(() => {
          const lib = levelHistoryLib();
          const ch = selectedChar.value;
          if (!lib || !ch) return { classes: [] };
          return lib.buildHistory(lhCtx(), ch);
        });
        const levelHistoryClasses = computed(() => levelHistoryData.value.classes || []);
        const levelHistoryActive = computed(() =>
          levelHistoryClasses.value.find(c => c.classKey === levelHistory.classKey) || levelHistoryClasses.value[0] || null);
        function _levelHistoryToggle() {
          levelHistory.open = !levelHistory.open;
          levelHistory.error = ''; levelHistory.result = '';
          const first = levelHistoryClasses.value[0];
          if (first && !levelHistoryClasses.value.some(c => c.classKey === levelHistory.classKey)) levelHistory.classKey = first.classKey;
        }
        function levelHistoryTab(k) { levelHistory.classKey = k; levelHistory.error = ''; }
        function levelHistoryAbilityText(e) {
          if (!e || !e.asi) return '';
          if (e.asi.type === 'feat') return '專長：' + e.asi.feat;
          const zh = levelupAbilityZh();
          return '+' + (e.asi.b ? 1 : 2) + ' ' + (zh[e.asi.a] || e.asi.a) + (e.asi.b ? '、' + (zh[e.asi.b] || e.asi.b) : '');
        }
        function levelHistoryOptionLabel(clsK, ck, name) {
          return levelupOptionLabel(clsK, ck, name);
        }
        // R1 #4: rows inferred from a legacy sheet show their distributed picks and leftovers.
        function levelHistoryEntryChoices(row) {
          const e = row && row.entry;
          if (!e) return { items: [], unplaced: [] };
          const clsK = levelHistoryGoodKey.value;
          const items = Object.keys(e.choices || {}).map(ck => ({
            key: ck, label: levelHistoryChoiceLabel(clsK, ck),
            names: (e.choices[ck] || []).map(n => levelHistoryOptionLabel(clsK, ck, n))
          }));
          const unplaced = Object.keys(e.unplaced || {}).map(ck => ({
            key: ck, label: levelHistoryChoiceLabel(clsK, ck),
            names: (e.unplaced[ck] || []).map(n => levelHistoryOptionLabel(clsK, ck, n))
          }));
          return { items, unplaced };
        }
        function levelHistoryChoiceLabel(clsK, ck) {
          const ctx = lhCtx();
          const d = ((ctx.classChoices || {}).choices || {})[clsK] || {};
          const def = d[ck] || {};
          return def.label_zh || ck;
        }
        function levelHistoryEditLevel(clsK, level) {
          const lib = levelHistoryLib();
          if (!lib || !selectedChar.value) return;
          if (levelHistoryReadOnly.value) { levelHistory.error = 'DM 託管世界只能查看，不可修改。'; return; }
          const cls = (selectedChar.value.classes || []).find(c => String(c.name_en || c.name || '').toLowerCase() === clsK);
          const view = lib.entries(lhCtx(), selectedChar.value, clsK);
          const row = view && view.entries.find(e => e.level === level);
          const e = row || {};
          levelHistory.classKey = clsK;
          levelHistory.editLevel = level;
          levelHistory.free = false;
          levelHistory.affected = [];
          levelHistory.error = '';
          levelHistory.edit = {
            subclass: e.subclass || (cls && cls.subclass_en) || '',
            asiType: e.asi ? e.asi.type : 'keep',
            asiA: (e.asi && e.asi.type === 'score' && e.asi.a) || 'str',
            asiB: (e.asi && e.asi.type === 'score' && e.asi.b) || '',
            feat: (e.asi && e.asi.type === 'feat' && e.asi.feat) || '',
            choices: {},
            spells: { cantrips: [], known: [], prepared: [], spellbook: [] }
          };
          Object.keys(e.choices || {}).forEach(ck => { levelHistory.edit.choices[ck] = (e.choices[ck] || []).slice(); });
          levelHistory.subLevel = 0;
          levelHistory.subOptions = [];
          levelHistory.choiceDefs = [];
          levelHistory.spellCounts = null;
          levelHistory.classKey = clsK;
          SPELL_GROUPS_UI.forEach(g => { levelHistory.edit.spells[g] = ((e.spells && e.spells[g]) || []).slice(); });
          levelHistory.recordedEdit = JSON.parse(JSON.stringify(levelHistory.edit));
          levelHistory.affectedPayload = '';
          levelHistory.editOpen = true;
        }
        function levelHistoryResetEdit() {
          if (!levelHistory.editOpen || levelHistoryReadOnly.value || !levelHistory.recordedEdit) return;
          levelHistory.edit = JSON.parse(JSON.stringify(levelHistory.recordedEdit));
          levelHistory.affected = []; levelHistory.affectedPayload = ''; levelHistory.error = '';
        }
        function levelHistoryClearChoice(ck) {
          if (levelHistoryReadOnly.value) return;
          levelHistory.edit.choices[ck] = [];
        }
        function levelHistoryCancelEdit() {
          levelHistory.editOpen = false; levelHistory.affected = []; levelHistory.affectedPayload = ''; levelHistory.error = '';
        }
        function levelHistoryToggleChoice(ck, name) {
          const cur = (levelHistory.edit.choices[ck] || []).slice();
          const i = cur.findIndex(x => String(x).toLowerCase() === String(name).toLowerCase());
          if (i === -1) cur.push(name); else cur.splice(i, 1);
          levelHistory.edit.choices[ck] = cur;
        }
        function levelHistoryHasChoice(ck, name) {
          return (levelHistory.edit.choices[ck] || []).some(x => String(x).toLowerCase() === String(name).toLowerCase());
        }
        function levelHistoryToggleSpell(g, name) {
          const cur = (levelHistory.edit.spells[g] || []).slice();
          const i = cur.findIndex(x => String(x).toLowerCase() === String(name).toLowerCase());
          if (i === -1) cur.push(name); else cur.splice(i, 1);
          levelHistory.edit.spells[g] = cur;
        }
        const levelHistoryGoodKey = computed(() => (levelHistoryActive.value && levelHistoryActive.value.classKey) || levelHistory.classKey);
        // Requirements / candidate lists shown by the edit dialog (no writes).
        const levelHistoryEditInfo = computed(() => {
          const lib = levelHistoryLib();
          const empty = { req: null, subOptions: [], choiceDefs: [], spellCounts: null, subLevel: 0, canSubclass: false };
          if (!lib || !levelHistory.editOpen) return empty;
          const clsK = levelHistoryGoodKey.value;
          if (!clsK) return empty;
          const ctx = lhCtx();
          const lvl = levelHistory.editLevel;
          const subSel = levelHistory.edit.subclass || null;
          const req = lib.requirements(ctx, clsK, lvl, subSel);
          const subConf = (((ctx.classChoices || {}).subclasses || {})[clsK]) || {};
          const subLv = Number(subConf.level) || 0;
          const subOptions = (subConf.list || []).filter(x => !x.source || ['PHB', 'XGE', 'TCE'].includes(x.source))
            .map(x => ({ ...x, help: `${x.name_zh || x.name_en}：${subclassSummary(clsK, x.name_en) || (levelupClassName(clsK) + '的子職業路線。')}選定後，後續子職業選項會依此路線篩選。來源：${x.source || 'PHB'}。` }));
          const canSubclass = !!subOptions.length && lvl === subLv;
          const subNow = lvl >= subLv ? subSel : null;
          const choiceDefs = lib.editChoices(ctx, selectedChar.value, clsK, lvl, subNow, levelHistory.edit.choices).map(c => ({
            ...c, label: c.label_zh || c.key,
            help: `${levelupClassName(clsK)}第 ${lvl} 級取得 ${c.count} 項${c.label_zh || c.key}；這裡只記錄本級新增的選擇。來源：${c.source}。`,
            options: c.options.map(o => ({ ...o, help: `${o.help_zh || o.desc_zh || optionSummary(clsK, c.key, o.name_en) || ((c.label_zh || c.key) + '的可選項目；詳細效果請查閱來源。')}${o.prereq ? ' 已符合此級先決條件。' : ''}來源：${o.source || c.source}。` }))
          }));
          // Current level: the level's own spell additions are not in any plan, so only show what is recorded.
          const isCurrent = levelHistoryActive.value && lvl === levelHistoryActive.value.level;
          const spellCounts = req.spells || null;
          return { req, subOptions, choiceDefs, spellCounts, subLevel: subLv, canSubclass, isCurrent };
        });
        const levelHistorySubclassHelp = computed(() => {
          const o = levelHistoryEditInfo.value.subOptions.find(x => x.name_en === levelHistory.edit.subclass);
          return o ? o.help : '選擇此職業的子職業路線；不選則保持未記錄。';
        });
        const levelHistoryFeatHelp = computed(() => {
          const f = levelupFeatOptions.value.find(x => x.name_en === levelHistory.edit.feat);
          if (!f) return '請選一項專長；詳情以來源資料為準。';
          const summary = (f.desc_zh || '').trim();
          return `${summary || '此專長的詳細效果尚無本地摘要。'}${f.prereq ? ' 先決條件：' + f.prereq + '。' : ''}（${f.source || 'PHB'}）`;
        });
        function levelHistoryEditPayload() {
          const ed = levelHistory.edit;
          const out = { choices: {}, spells: {} };
          const visible = new Set(levelHistoryEditInfo.value.choiceDefs.map(c => c.key));
          const recorded = levelHistory.recordedEdit || { choices: {}, subclass: '' };
          const sameSub = String(recorded.subclass || '').toLowerCase() === String(ed.subclass || '').toLowerCase();
          Object.keys(Object.assign({}, recorded.choices, ed.choices)).forEach(ck => {
            // Hidden picks are never introduced by the dialog; legacy ones survive only if unchanged.
            const list = visible.has(ck) || levelHistory.free ? (ed.choices[ck] || []) : (sameSub ? (recorded.choices[ck] || []) : []);
            if (list.length || (recorded.choices[ck] || []).length) out.choices[ck] = list.slice();
          });
          SPELL_GROUPS_UI.forEach(g => { if ((ed.spells[g] || []).length) out.spells[g] = ed.spells[g].slice(); });
          if (ed.subclass && levelHistoryEditInfo.value.canSubclass) out.subclass = ed.subclass;
          if (levelHistoryEditInfo.value.req && levelHistoryEditInfo.value.req.asi) {
            if (ed.asiType === 'score') out.asi = ed.asiB ? { type: 'score', a: ed.asiA, b: ed.asiB } : { type: 'score', a: ed.asiA };
            else if (ed.asiType === 'feat') out.asi = { type: 'feat', feat: ed.feat };
          }
          return out;
        }
        function levelHistorySave() {
          const lib = levelHistoryLib();
          const ch = selectedChar.value;
          if (!lib || !ch) return;
          if (levelHistoryReadOnly.value) { levelHistory.error = 'DM 託管世界只能查看，不可修改。'; return; }
          const payload = levelHistoryEditPayload();
          const first = lib.applyEdit(lhCtx(), ch, levelHistory.classKey, levelHistory.editLevel, payload, { free: levelHistory.free, worldId: selectedWorldKey.value });
          if (!first.ok && first.error === 'AFFECTED') {
            levelHistory.affected = first.affected || [];
            levelHistory.affectedPayload = JSON.stringify(payload);
            levelHistory.error = '此修改會影響之後等級，請確認。';
            return;
          }
          if (!first.ok) { levelHistory.error = levelHistoryErrorText(first.error); return; }
          levelHistoryCommit(first.character);
        }
        function levelHistoryConfirmAffected() {
          const lib = levelHistoryLib();
          const ch = selectedChar.value;
          if (!lib || !ch || levelHistoryReadOnly.value) return;
          if (levelHistory.affectedPayload !== JSON.stringify(levelHistoryEditPayload())) {
            levelHistory.affected = []; levelHistory.affectedPayload = '';
            levelHistory.error = '選項已變更，請重新按「套用修改」檢查影響。'; return;
          }
          const r = lib.applyEdit(lhCtx(), ch, levelHistory.classKey, levelHistory.editLevel, levelHistoryEditPayload(),
            { free: levelHistory.free, worldId: selectedWorldKey.value, confirmAffected: true });
          if (!r.ok) { levelHistory.error = levelHistoryErrorText(r.error); return; }
          levelHistoryCommit(r.character);
        }
        function levelHistoryCommit(nc) {
          const ch = selectedChar.value;
          Object.keys(nc).forEach(k => { ch[k] = nc[k]; });
          levelHistory.editOpen = false; levelHistory.affected = []; levelHistory.affectedPayload = ''; levelHistory.error = '';
          levelHistory.result = '第 ' + levelHistory.editLevel + ' 級紀錄已更新。';
        }
        function levelHistoryErrorText(code) {
          const map = {
            DM_WORLD_READONLY: 'DM 託管世界只能查看，不可修改。', CHAR_NOT_FOUND: '找不到角色。', CLASS_NOT_FOUND: '找不到此職業。',
            LEVEL_OVER_MAX: '等級不可超過 20。', ABOVE_CURRENT_LEVEL: '不可修改尚未到達的等級。',
            NOT_ASI_LEVEL: '此等級不是 ASI／專長等級。', ABILITY_CAPPED: '屬性已達上限 20。', ASI_SAME_ABILITY: '兩個屬性不可相同。',
            FEAT_INVALID: '專長不可選或無法驗證。', FEAT_DUPLICATE: '此專長已擁有。', FEAT_NOT_FOUND: '找不到此專長。',
            SUBCLASS_INVALID: '子職業名稱不合法。', SUBCLASS_WRONG_LEVEL: '只有子職業等級可設定子職業。',
            CHOICE_UNDER: '選項數量不足。', CHOICE_OVER: '選項數量超出上限。', CHOICE_DUPLICATE: '有重複的選項。',
            CHOICE_NOT_AVAILABLE: '選項不符合此級的先決條件或不在可選清單。', CHOICE_WRONG_LEVEL: '此選項並非本職業在此級取得。', SPELL_UNDER: '法術數量不足。', SPELL_OVER: '法術數量超出上限。',
            SPELL_DUPLICATE: '法術重複。', SPELL_NOT_AVAILABLE: '法術不可選。', SPELL_ALREADY_KNOWN: '此戲法已會。',
            SPELL_SCHOOL_LIMIT: '超出不限學派名額：魔能騎士須選防護或塑能系，詭術師須選惑控或幻術系。', SPELL_REQUIRED_CANTRIP: '詭術師的戲法必須包含「法師之手」。'
          };
          return map[code] || ('修改未完成（' + code + '）。');
        }

        /* U2: level-by-level timeline (display only; no writes). */
        function timelineRowsForClass(ctx, lib, ch, raw, clsK, mainKey) {
          const sum = lib.summarize(ctx, ch, clsK);
          if (!sum) return null;
          const inf = lib.entries(ctx, ch, clsK) || { entries: [] };
          const def = timelineClassDef(raw);
          const catalog = subclassCatalog(raw);
          const subDef = catalog.list.find(s => s && s.name_en === classSubclassEn(raw));
          const subLv = Number(catalog.level || 0);
          const subZh = timelineSubZh(def, raw) || '';
          const partial = (ch.classes || []).length > 1;
          const isMain = !!mainKey && clsK === mainKey;
          const rows = [];
          for (let lv = 1; lv <= Math.max(1, sum.level); lv++) {
            const row = (sum.rows || []).find(r => r.level === lv) || { level: lv, badges: [], summary: '', entry: null };
            const e = (inf.entries || []).find(x => x.level === lv) || null;
            const req = lib.requirements ? lib.requirements(ctx, clsK, lv) : { choices: [], asi: false, subclass: false, spells: {} };
            const feats = ((def && def.features) || []).filter(x => Number(x.level) === lv);
            const sfeats = lv >= subLv && subDef ? ((subDef.features || []).filter(x => Number(x.level) === lv)) : [];
            // Subclass shows only once: at its acquisition level or where this row records one.
            const ownSub = !!(e && e.subclass && String(e.subclass) !== String(raw.subclass_en || raw.subclass || ''));
            const subclass = (subZh && (lv === subLv || ownSub)) ? subZh : '';
            // Settings: recorded class options + spells as zh labels (ASI already in summary).
            const settings = [];
            const asiText = levelHistoryAbilityText(e);
            if (asiText) settings.push(asiText);
            levelTimelineChoiceText(ctx, lib, clsK, e).forEach(t => settings.push(t));
            const inferred = !!(row.entry && row.entry.inferred);
            const badges = (row.badges || []).filter((b, i, a) => a.indexOf(b) === i);
            if (inferred && badges.indexOf('推定') === -1) badges.push('推定');
            rows.push({ level: lv, inferred,
              badges, subclass, partial, isMain,
              progress: timelineProgressNote(ch, raw, lv),
              features: feats.map(x => ({ name: x.name_zh || x.name_en, desc: x.desc_zh || x.desc || x.desc_en || '', source: 'class' }))
                .concat(sfeats.map(x => ({ name: (x.name_zh || x.name_en) + '（子職業）', desc: x.desc_zh || x.desc || x.desc_en || '', source: 'subclass' }))),
              settings, missing: timelineMissing(ctx, lib, clsK, e, req, subclass || subZh), row });
          }
          return { classIndex: (ch.classes || []).indexOf(raw), classKey: clsK, labelZh: sum.classNameZh || timelineClassZh(def) || clsK,
            level: sum.level, partial, isMain, subclassZh: subZh, subclassBlock: timelineSubclassBlock(raw), logged: !!sum.logged, rows };
        }
        function timelineMainKey(ch) {
          // Main class = highest level; ties go to the class listed first.
          const list = (ch && Array.isArray(ch.classes)) ? ch.classes : [];
          let best = null, bestLv = -1;
          list.forEach(c => { const lv = Number(c.level) || 0;
            if (lv > bestLv) { bestLv = lv; best = String(c.name_en || c.name || '').toLowerCase(); } });
          return best || '';
        }
        function levelTimelineRows() {
          const lib = levelHistoryLib();
          const ch = selectedChar.value;
          const clsList = (ch && Array.isArray(ch.classes)) ? ch.classes : [];
          if (!lib || !ch) return { classes: [], partial: clsList.length > 1 };
          const ctx = lhCtx();
          const mainKey = timelineMainKey(ch);
          const out = clsList.map(raw => {
            const clsK = String(raw.name_en || raw.name || '').toLowerCase();
            return timelineRowsForClass(ctx, lib, ch, raw, clsK, mainKey);
          }).filter(Boolean);
          return { classes: out.filter(c => c.classKey === mainKey).concat(out.filter(c => c.classKey !== mainKey)), partial: clsList.length > 1 };
        }

        /* 子職業區塊（職業頁時間軸標題下）：只顯示已存的資料，不補寫規則原文。
         * 名稱／來源取自 subclassCatalog（class-choices + classes.json）；desc_zh 只在已存時顯示；
         * 特性只列現有 features（name_zh + 既有 desc）；subclass_spell_grants 只列法術名。 */
        function timelineSubclassBlock(raw) {
          const en = classSubclassEn(raw);
          if (!en) return null;
          const cat = subclassCatalog(raw);
          const sc = cat.list.find(s => s && s.name_en === en) || null;
          const clsK = String((raw && (raw.name_en || raw.name)) || '').toLowerCase();
          const grantsAll = ((levelupData.choices || {}).subclass_spell_grants || {})[clsK] || {};
          let grant = null;
          Object.keys(grantsAll).forEach(k => { if (!grant && String(k).toLowerCase() === String(en).toLowerCase()) grant = grantsAll[k]; });
          const spellNames = [];
          const pushSpell = (n) => { const s = String(n || '').trim(); if (s && spellNames.indexOf(s) === -1) spellNames.push(s); };
          if (grant && typeof grant === 'object') {
            ['known', 'prepared', 'list', 'cantrips'].forEach(group => {
              const byLv = grant[group];
              if (!byLv || typeof byLv !== 'object') return;
              Object.keys(byLv).forEach(lvKey => {
                const arr = byLv[lvKey];
                if (!Array.isArray(arr)) return;
                arr.forEach(pushSpell);
              });
            });
            ['_options'].forEach(group => {
              const opt = grant[group];
              if (!opt || typeof opt !== 'object') return;
              Object.keys(opt).forEach(ok => {
                const o = opt[ok];
                if (!o || typeof o !== 'object') return;
                ['known', 'prepared', 'list', 'cantrips'].forEach(g2 => {
                  const byLv = o[g2];
                  if (!byLv || typeof byLv !== 'object') return;
                  Object.keys(byLv).forEach(lvKey => { const arr = byLv[lvKey]; if (Array.isArray(arr)) arr.forEach(pushSpell); });
                });
              });
            });
          }
          const feats = (sc && Array.isArray(sc.features)) ? sc.features.map(f => ({
            name: (f && (f.name_zh || f.name_en)) || '',
            desc: (f && (f.desc_zh || f.desc || f.desc_en)) || ''
          })).filter(f => f.name) : [];
          const lv = Number(raw && raw.level) || 0;
          const paraphrased = ((optionSummaries.subclassFeatures || {})[clsK] || {})[en] || [];
          const shownFeats = (feats.length ? feats : paraphrased.map(f => ({
            name: (f && f.name_zh) || '',
            desc: (f && f.summary) || '',
            level: f && f.level
          }))).filter(f => f.name && (!(Number(f.level) > 0) || Number(f.level) <= lv));
          const spellZh = (n) => {
            const list = (availableSpells && availableSpells.value) || [];
            const hit = list.find(s => s && String(s.name_en || '').toLowerCase() === String(n).toLowerCase());
            return (hit && hit.name_zh) || n;
          };
          return {
            nameZh: (sc && (sc.name_zh || sc.name_en)) || en,
            nameEn: en,
            source: (sc && sc.source) || '',
            descZh: (sc && sc.desc_zh) || subclassSummary(clsK, en) || '',
            features: shownFeats,
            spells: spellNames.map(spellZh)
          };
        }
        function timelineClassDef(raw) {
          // Same source as the classes sheet: coreRules.CLASSES (core-rules + classes.json features).
          const en = String((raw && (raw.name_en || raw.name)) || '').toLowerCase();
          return (coreRules.CLASSES || []).find(k => String(k.name_en || '').toLowerCase() === en) || null;
        }
        function subclassCatalog(raw) {
          const en = String((raw && (raw.name_en || raw.name)) || '').toLowerCase();
          const def = timelineClassDef(raw);
          const cat = (((levelupData.choices || {}).subclasses || {})[en]) || {};
          const seen = {};
          const list = [];
          (cat.list || []).concat((def && def.subclasses) || []).forEach(s => {
            const k = s && s.name_en;
            if (!k || seen[k]) return;
            seen[k] = 1;
            const full = def && (def.subclasses || []).find(x => x && x.name_en === k);
            list.push(full ? Object.assign({}, s, full) : s);
          });
          return { def, list, level: Number(cat.level || (def && def.subclass_level) || 0), label: (def && def.subclass_label) || '子職業' };
        }
        function classSubclassEn(raw) { return (raw && (raw.subclass_en || raw.subclass)) || ''; }
        function setClassSubclass(raw, name) {
          if (!raw) return;
          raw.subclass = name || '';
          raw.subclass_en = name || '';
        }
        function timelineClassZh(def) { return def ? (def.name_zh || def.name_en) : ''; }
        function timelineSubZh(def, raw) {
          const en = classSubclassEn(raw);
          if (!en) return '';
          const sc = subclassCatalog(raw).list.find(s => s && s.name_en === en);
          return (sc && (sc.name_zh || sc.name_en)) || en;
        }
        // Recorded class options and spells for one level, as zh labels.
        function levelTimelineChoiceText(ctx, lib, clsK, e) {
          if (!e) return [];
          const out = [];
          const root = (ch, k) => String(ch || '').split('_')[0].toLowerCase();
          const defs = ((ctx.classChoices || {}).choices || {})[clsK] || {};
          Object.keys(e.choices || {}).forEach(ck => {
            const rootK = root(ck);
            const hit = Object.keys(defs).filter(k => root(k) === rootK).sort((a, b) => Number(b.length) - Number(a.length))[0];
            if (hit && hit !== ck && String(hit).length >= String(ck).length) return; // merged into a fuller key
            const label = levelHistoryChoiceLabel(clsK, rootK);
            const names = (e.choices[ck] || []).map(n => levelupOptionLabel(clsK, ck, n)).join('、');
            if (names) out.push(label + '：' + names);
          });
          ['cantrips', 'known', 'prepared', 'spellbook'].forEach(g => {
            const list = (e.spells || {})[g] || [];
            if (!list.length) return;
            out.push({ cantrips: '戲法', known: '已知法術', prepared: '準備法術', spellbook: '法術書' }[g] + '：' + list.join('、'));
          });
          return out;
        }
        function timelineSpellReplenish(g) {
          // Wizard spellbook is durable storage, not a per-level learned new spell.
          return g === 'spellbook';
        }
        // Names left over after per-level distribution: possibly already picked, never counted as done.
        function levelTimelineUnplaced(e) {
          return Object.keys((e && e.unplaced) || {}).filter(ck => ((e.unplaced[ck] || []).length > 0));
        }
        // Unfilled picks at this level. Inferred (legacy) rows are still checked except spells.
        function timelineMissing(ctx, lib, clsK, e, req, subZh) {
          const out = [];
          if (!e) return out;
          const inferred = !!e.inferred;
          const raw = (selectedChar.value && (selectedChar.value.classes || []).filter(c => String(c.name_en || c.name || '').toLowerCase() === clsK)[0]) || {};
          ((req && req.choices) || []).forEach(c => {
            const got = ((e.choices || {})[c.key] || []).length;
            const need = Number(c.count) || 0;
            if (need > 0 && got < need) out.push((c.label_zh || c.key) + ' ' + got + '/' + need);
          });
          if (req && req.asi && e.asi == null && e.manualAsi === 'unrecorded') out.push('ASI／專長');
          levelTimelineUnplaced(e).forEach(ck => out.push(levelHistoryChoiceLabel(clsK, ck) + '（可能已選但未定位）'));
          const subEn = raw.subclass_en || raw.subclass || '';
          if (req && req.subclass && !e.subclass && !subEn) out.push('子職業');
          // 法術改在法術頁設定，不在等級時間軸標成尚未設定。
          void subZh; void lib;
          return out;
        }
        const levelTimeline = computed(() => levelTimelineRows());
        const availableSpells = ref([]);
        const newSpellQuery = ref('');
        const spellFilterLevel = ref('');
        const spellFilterClass = ref('own');
        const customSpell = ref({ name: '', level: '1' });
        const availableItems = ref([]);
        const itemSearch = ref('');
        const customItem = ref({ name: '', qty: 1, desc: '' });
        const featOpen = ref({});
        /* 專長/強化（feat）選擇器狀態 */
        const availableFeats = ref([]);
        const featSearch = ref('');
        const featAsi = Vue.reactive({ a: 'str', b: '' }); // ASI 兩項屬性選擇（b 空=單項+2）
        const customFeat = ref({ name: '', desc: '' });
        const hasStatEffect = (name, desc, rawItem = null) => {
          let text = String(name || '') + ' ' + String(desc || '');
          if (rawItem) {
            if (rawItem.bonus) return true;
            if (Array.isArray(rawItem.entries_zh)) text += ' ' + rawItem.entries_zh.join('');
          }
          const keywords = ['+1', '+2', '+3', '防禦等級', '豁免', '值變為', 'AC:'];
          return keywords.some(k => text.includes(k));
        };
        const descOpen = ref({});
        const toggleDesc = (id) => { descOpen.value[id] = !descOpen.value[id]; };
        const needsExpand = (text) => {
          if (!text) return false;
          return text.length > 150 || text.split('\n').length > 4;
        };

        function armorAcParts(char) {
          const dexScore = abilityTotal('dex');
          const dexMod = abilityMod(dexScore);
          const conMod = abilityMod(abilityTotal('con'));
          const wisMod = abilityMod(abilityTotal('wis'));
          const keys = (char.classes || []).map(c => String(rulesClassKey(c) || '').toLowerCase());
          let armor = null;
          let shield = false;
          let bonus = 0;
          (char.inventory || []).filter(i => i && i.equipped).forEach(item => {
            const cat = String(item.category || '');
            const text = [item.name, item.name_zh, item.desc, ...(item.entries_zh || [])].join(' ');
            const base = Number(item.ac);
            const matchArmor = text.match(/AC:\s*(\d+)/i);
            const acBase = !isNaN(base) && base > 0 ? base : (matchArmor ? parseInt(matchArmor[1], 10) : 0);
            if (acBase && cat.includes('護甲')) {
              let val = acBase;
              let note = cat + ' ' + acBase;
              if (cat.includes('中型')) {
                const add = Math.min(2, Math.max(0, dexMod));
                val += add;
                note += ' + 敏捷 ' + fmtMod(dexMod) + '（最多 +2）';
              } else if (cat.includes('重型')) {
                note += '（重甲不加敏捷）';
              } else {
                val += dexMod;
                note += ' + 敏捷 ' + fmtMod(dexMod);
              }
              if (!armor || val > armor.val) armor = { val, note };
            }
            if (cat.includes('盾牌') || /\bshield\b/i.test(String(item.name_en || item.name || ''))) shield = true;
            const matchBonus = text.match(/AC\s*\+(\d+)/i) || text.match(/防禦等級.*?\+(\d+)/);
            if (matchBonus && !(acBase && cat.includes('護甲') && Number(item.ac) === acBase && /ac \+\d+/i.test(String(item.bonus || '')))) {
              bonus += parseInt(matchBonus[1], 10);
            }
          });
          let val;
          let note;
          if (armor) {
            val = armor.val;
            note = armor.note;
          } else if (keys.includes('barbarian')) {
            val = 10 + dexMod + conMod;
            note = '未穿甲 10 + 敏捷 ' + fmtMod(dexMod) + ' + 體質 ' + fmtMod(conMod);
          } else if (keys.includes('monk') && !shield) {
            val = 10 + dexMod + wisMod;
            note = '未穿甲 10 + 敏捷 ' + fmtMod(dexMod) + ' + 感知 ' + fmtMod(wisMod);
          } else {
            val = 10 + dexMod;
            note = '未穿甲 10 + 敏捷 ' + fmtMod(dexMod);
          }
          if (shield && !(keys.includes('monk') && !armor)) {
            val += 2;
            note += ' + 盾 2';
          }
          if (bonus) {
            val += bonus;
            note += ' + 其他 ' + fmtMod(bonus);
          }
          return { val, note };
        }
        const computedAC = computed(() => {
          const char = selectedChar.value;
          if (!char) return 10;
          return armorAcParts(char).val;
        });
        const acFormula = computed(() => {
          const char = selectedChar.value;
          if (!char) return '';
          return armorAcParts(char).note;
        });

        const abilityTotal = (key) => {
          const char = selectedChar.value;
          if (!char) return 10;
          const baseSum = (Number(char.abilities?.[key]) || 10) + (Number(char.abilityBonus?.[key]) || 0);
          
          // 動態計算裝備影響
          const zhMap = { str:'力量', dex:'敏捷', con:'體質', int:'智力', wis:'感知', cha:'魅力' };
          const zh = zhMap[key];
          const equipped = (char.inventory || []).filter(i => i.equipped);
          
          let override = 0;
          equipped.forEach(item => {
            let text = String(item?.name || '') + ' ' + String(item?.desc || '');
            const match = text.match(new RegExp(zh + '值變為(\\d+)'));
            if (match) {
              const val = parseInt(match[1], 10);
              if (val > override) override = val;
            }
          });
          
          return override > baseSum ? override : baseSum;
        };
        const abilityMod = (score) => Math.floor((score - 10) / 2);
        const fmtMod = (m) => m >= 0 ? '+' + m : m;
        const abilityDefs = [
          {key:'str', zh:'力量'}, {key:'dex', zh:'敏捷'}, {key:'con', zh:'體質'},
          {key:'int', zh:'智力'}, {key:'wis', zh:'感知'}, {key:'cha', zh:'魅力'}
        ];


        
        const isGlobalSwitcherOpen = ref(false);
        const switcherStep = ref('char'); // 'char' 或 'world'
        const switcherTempCharId = ref(null);
        const switcherTempChar = computed(() => chars.value.find(c => c.id === switcherTempCharId.value));
        
        const openGlobalSwitcher = () => { switcherStep.value = 'char'; isGlobalSwitcherOpen.value = true; };
        const selectSwitcherChar = (ch) => { switcherTempCharId.value = ch.id; switcherStep.value = 'world'; };
        const confirmSwitcherWorld = (worldKey) => { selectedCharId.value = switcherTempCharId.value; selectedWorldKey.value = worldKey; isGlobalSwitcherOpen.value = false; };
        const createNewWorld = () => { alert('新增/加入世界 功能開發中...'); };

        /* ===== 內容來源設定：資料狀態 + 設定 reactive ===== */
        // dataState 集中存放各類來源資料（sources/races/spells/items），供來源篩選計算使用
        const dataState = Vue.reactive({ sources:[], races:[], spells:[], items:[], feats:[] });
        // settings：全域共用的內容檢視設定（非 per-character）
        const settings = Vue.reactive(loadSettings());

        function persistSettings(){
          try{
            localStorage.setItem(LS_SETTINGS, JSON.stringify({
              enabledSources: settings.enabledSources || [],
              includeUntranslated: settings.includeUntranslated,
              seen: settings.seen || []
            }));
          }catch(e){}
        }
        /* 軟體中出現的所有來源代碼（manifest + 實際資料） */
        function allSourceCodes(){
          const set = new Set();
          (dataState.sources || []).forEach(s => { if(s && s.code) set.add(s.code); });
          (dataState.races  || []).forEach(r => {
            if(r.source) set.add(r.source);
            (r.subraces || []).forEach(sr => { set.add(sr.source || r.source); });
          });
          (dataState.spells || []).forEach(s => { if(s.source) set.add(s.source); });
          (dataState.items  || []).forEach(i => { if(i.source) set.add(i.source); });
          (dataState.feats  || []).forEach(f => { if(f.source) set.add(f.source); });
          set.delete(undefined); set.delete(null); set.delete("");
          return Array.from(set);
        }
        /* 資料載入後調和：首次預設全開；日後新增來源預設視為啟用 */
        function reconcileSettings(){
          const all = allSourceCodes();
          if(!Array.isArray(settings.enabledSources)){
            settings.enabledSources = all.slice();
          } else {
            all.forEach(code => {
              if(!settings.seen.includes(code) && !settings.enabledSources.includes(code)){
                settings.enabledSources.push(code);
              }
            });
          }
          settings.seen = all.slice();
          persistSettings();
        }
        /* ===== 篩選判斷 ===== */
        function isSourceEnabled(code){
          if(!code) return true;                          /* 無來源（如部分物品）視為啟用 */
          if(!Array.isArray(settings.enabledSources)) return true;
          if(settings.enabledSources.includes(code)) return true;
          /* 未被記錄過的來源（sources.json 漏列 / 內建簡表 / 舊存檔）預設視為啟用 */
          if(!Array.isArray(settings.seen) || !settings.seen.includes(code)) return true;
          return false;
        }
        function isUntranslated(o){
          return !!(o && o.name_en && o.name_zh && o.name_zh === o.name_en);
        }
        /* 可選清單篩選：來源啟用 + （若不含未繁中則排除未繁中） */
        function passesFilter(o){
          if(!o) return false;
          if(!isSourceEnabled(o.source)) return false;
          if(!settings.includeUntranslated && isUntranslated(o)) return false;
          return true;
        }

        /* ===== 設定面板：來源目錄與分組 ===== */
        const sourceCatalog = computed(() => {
          const map = {};
          (dataState.sources || []).forEach(s => { if(s && s.code) map[s.code] = Object.assign({}, s); });
          allSourceCodes().forEach(code => {
            if(!map[code]) map[code] = { code, name_zh:code, name_en:code, group:"other", official:false, counts:null };
          });
          return Object.values(map);
        });
        const sourceGroups = computed(() => {
          const cat = sourceCatalog.value;
          return SOURCE_GROUP_DEFS.map(g => ({
            key:g.key, label:g.label, icon:g.icon,
            sources: cat.filter(s => (s.group || "other") === g.key).sort((a,b)=>a.code.localeCompare(b.code))
          })).filter(g => g.sources.length);
        });
        const enabledCount = computed(() => (settings.enabledSources || []).filter(code => allSourceCodes().includes(code)).length);
        const totalSourceCount = computed(() => allSourceCodes().length);
        function sourceCountsText(s){
          if(!s || !s.counts) return "";
          const c0 = s.counts;
          return "種 " + (c0.races||0) + " · 法 " + (c0.spells||0) + " · 物 " + (c0.items||0);
        }
        function sourceLabelOf(s){
          if(!s) return "";
          const zh = s.name_zh || s.code;
          return zh + (s.name_en && s.name_en !== zh ? "（" + s.name_en + "）" : "");
        }
        function toggleSource(code){
          if(!Array.isArray(settings.enabledSources)) settings.enabledSources = [];
          const i = settings.enabledSources.indexOf(code);
          if(i >= 0) settings.enabledSources.splice(i,1); else settings.enabledSources.push(code);
          persistSettings();
        }
        function selectAllSources(on){
          settings.enabledSources = on ? allSourceCodes() : [];
          persistSettings();
        }
        function groupAllEnabled(g){ return g.sources.length > 0 && g.sources.every(s => isSourceEnabled(s.code)); }
        function toggleGroup(g){
          if(!Array.isArray(settings.enabledSources)) settings.enabledSources = [];
          const on = !groupAllEnabled(g);
          g.sources.forEach(s => {
            const i = settings.enabledSources.indexOf(s.code);
            if(on && i < 0) settings.enabledSources.push(s.code);
            if(!on && i >= 0) settings.enabledSources.splice(i,1);
          });
          persistSettings();
        }
        // 設定變動時自動持久化（includeUntranslated 等）
        watch(settings, () => { persistSettings(); }, { deep: true });

        /* 種族選單：採用完整 races.json（86 種）並依【內容來源設定】篩選；無資料時回退到基礎 10 種 */
        const raceOptions = computed(() => {
          const full = (dataState.races || []).filter(r => r && (r.name_zh || r.name) && passesFilter(r));
          if (!full.length) return (coreRules.RACES || []);
          const seen = new Set();
          const list = [];
          full.forEach(r => {
            const label = r.name_zh || r.name;
            if (seen.has(label)) return;
            seen.add(label);
            list.push({ name: label, name_en: r.name_en || '', source: r.source || '' });
          });
          list.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
          return list;
        });

        /* ===== 種族 → 子種族 =====
         * 主種族仍用上方 raceOptions；子種族依「所選主種族」到 races.json 找同名主種族（可能多筆，
         * 例如 精靈 PHB／贊迪卡／卡拉德許），合併其 subraces。每筆子種族保留自身 source，並以
         * 父種族 source 判斷「來源有別於父」；篩選一律用子種族自己的 source，不會被父種族放行。
         * 同名不同來源（例如 海精靈 MTF／UAElfSubraces）以 label 帶來源代碼區分，值用 id 對應。
         * 舊存檔 legacy subrace 字串不需要解析成 id；只要原樣保留並在選單另列「（現有）」。
         * 只有名稱為空的佔位子種族一律略過，不製造空選單。 */
        const SUBRACE_SRC_ZH = {
          PHB: '玩家手冊', MTF: '魔鄧肯', SCAG: '劍灣', DMG: '城主指南', VGM: '沃羅',
          EEPC: '元素邪惡', UAElfSubraces: 'UA 精靈', UAEladrinAndGith: 'UA 雅靈吉斯',
          UAWGE: 'UA 龍紋', PSZ: '贊迪卡', PSK: '卡拉德許', PSD: '多重宇宙',
          TTP: '龜人', GGR: '拉尼卡'
        };
        function subraceSourceZh(src){
          if (!src) return '';
          return SUBRACE_SRC_ZH[src] || src;
        }
        function raceParentsOf(raceName){
          const name = String(raceName || '').trim();
          if (!name) return [];
          return (dataState.races || []).filter(r => r && ((r.name_zh && r.name_zh === name) || (r.name_en && r.name_en === name)));
        }
        function subraceSourceOf(sr, parent){
          return (sr && sr.source) || (parent && parent.source) || '';
        }
        /* 可用子種族選項（已依既有來源／翻譯設定過濾），每個含 id / name / name_en / source / label。 */
        function buildSubraceMenu(raceName){
          const parents = raceParentsOf(raceName);
          if (!parents.length) return [];
          const out = [];
          const seenIds = new Set();
          parents.forEach(parent => {
            (parent.subraces || []).forEach(sr => {
              if (!sr) return;
              const name = String(sr.name_zh || sr.name_en || '').trim();
              if (!name) return; // 佔位／空白子種族不列入，避免空選單
              const own = { id: sr.id || '', name: name, name_en: sr.name_en || '', source: subraceSourceOf(sr, parent) };
              if (!passesFilter(own)) return;
              if (own.id && seenIds.has(own.id)) return;
              if (own.id) seenIds.add(own.id);
              const parts = [own.name_en && own.name_en !== own.name ? own.name_en : ''];
              if (own.source && own.source !== (parent.source || '')) parts.push(subraceSourceZh(own.source));
              const label = own.name + (parts.filter(Boolean).length ? '（' + parts.filter(Boolean).join('｜') + '）' : '');
              out.push({ id: own.id, name: own.name, name_en: own.name_en, source: own.source, parentSource: parent.source || '', label: label });
            });
          });
          out.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant') || String(a.source).localeCompare(String(b.source)));
          return out;
        }
        /* 儲存用字串：同名不同來源時寫成「海（MTF）」，以免歧義；唯一名稱時只寫名稱。 */
        function subraceStoreLabel(opt){
          if (!opt) return '';
          const menu = buildSubraceMenu(selectedChar.value && selectedChar.value.race);
          const sameName = menu.filter(o => o.name === opt.name);
          if (sameName.length <= 1) return opt.name;
          return opt.name + '（' + (opt.source || '—') + '）';
        }
        function sameSubraceOption(name, source, stored){
          const st = String(stored == null ? (selectedChar.value && selectedChar.value.subrace) || '' : stored).trim();
          if (!st) return false;
          if (st === name) return true;
          // 同名不同來源時儲存為「海（MTF）」；亦相容子代理草稿的「海（海｜MTF）」
          const m = st.match(/^(.*?)（(?:(.*?)｜)?([^｜）]+)）$/);
          if (m) {
            if (m[1] !== name && m[2] !== name) return false;
            return !source || String(m[3]) === String(source);
          }
          return false;
        }
        function currentSubraceEntry(){
          const ch = selectedChar.value;
          if (!ch || !ch.subrace) return null;
          const menu = buildSubraceMenu(ch.race);
          const hit = menu.find(o => sameSubraceOption(o.name, o.source) || sameSubraceOption(o.name, o.source, ch.subrace) || o.name === ch.subrace);
          if (hit) return hit;
          // 舊存檔字串（無來源、可能已不再收錄）→ 原樣列出為「現有」
          return { id: 'legacy:' + ch.subrace, name: ch.subrace, name_en: '', source: '', legacy: true, label: ch.subrace + '（現有）' };
        }
        const selectedSubraceOption = computed(() => currentSubraceEntry());
        /* 種族＋子種族的顯示字串（檢視／卡片／快照用；不改資料） */
        function raceDisplay(ch){
          if (!ch) return '';
          const r = ch.race || '';
          if (!ch.subrace) return r;
          if (!r) return ch.subrace;
          // legacy 字串常已含「精靈」二字（如「木精靈」），避免疊字
          if (String(ch.subrace).startsWith(r)) return ch.subrace;
          return r + '·' + ch.subrace;
        }
        /* 切換主種族：清掉不再相符的子種族（保留相容者） */
        function setRace(name){
          const ch = selectedChar.value;
          if (!ch) return;
          ch.race = name;
          if (ch.subrace) {
            const menu = buildSubraceMenu(name);
            const entry = currentSubraceEntry();
            const keep = entry && !entry.legacy && menu.some(o => o.name === entry.name && o.source === entry.source);
            const legacySame = entry && entry.legacy && menu.some(o => o.name === entry.name);
            if (!keep && !legacySame) ch.subrace = '';
          }
        }
        /* 選定子種族（寫入既有 subrace 字串欄位，不新增平行欄位） */
        function pickSubrace(idOrName){
          const ch = selectedChar.value;
          if (!ch) return;
          const menu = buildSubraceMenu(ch.race);
          const opt = menu.find(o => o.id && o.id === idOrName) || menu.find(o => o.name === idOrName);
          if (!opt) return;
          ch.subrace = subraceStoreLabel(opt);
        }
        function pickSubraceOption(opt){
          if (!opt) return;
          if (opt.legacy) return;
          const ch = selectedChar.value;
          if (!ch) return;
          // 直接以已解析的選項寫回，避免同名（海 MTF／UA）在二次解析時錯配
          ch.subrace = subraceStoreLabel(opt);
        }
        function clearSubrace(){
          const ch = selectedChar.value;
          if (ch) ch.subrace = '';
        }

        function characterSpellClasses() {
          const ch = selectedChar.value;
          const names = [];
          ((ch && ch.classes) || []).forEach(c => {
            const en = String((c && (c.name_en || c.name)) || '').trim();
            if (en && names.indexOf(en) === -1) names.push(en);
          });
          return names;
        }
        function spellMatchesCharacterClass(sp) {
          const names = characterSpellClasses();
          if (!names.length) return true;
          const tags = (sp && sp.classes) || [];
          return tags.some(t => names.some(n => {
            const a = String(t).toLowerCase();
            const b = n.toLowerCase();
            return a === b || a.indexOf(b + ' ') === 0;
          }));
        }
        const spellClassFilterLabel = computed(() => {
          const names = characterSpellClasses();
          if (!names.length) return '尚未設職業';
          return names.map(en => {
            const def = (coreRules.CLASSES || []).find(k => String(k.name_en || '').toLowerCase() === en.toLowerCase());
            return (def && def.name_zh) || en;
          }).join('、');
        });
        const filteredAvailableSpells = computed(() => {
          let q = newSpellQuery.value.toLowerCase().trim();
          let level = spellFilterLevel.value;
          const ownOnly = spellFilterClass.value !== 'all' && characterSpellClasses().length > 0;
          return availableSpells.value.filter(sp => {
            if (!passesFilter(sp)) return false;
            if (ownOnly && !spellMatchesCharacterClass(sp)) return false;
            if (level !== '' && String(sp?.level) !== String(level)) return false;
            if (q) {
              const zh = (sp?.name_zh || sp?.name || '').toLowerCase();
              const en = (sp?.name_en || '').toLowerCase();
              if (!zh.includes(q) && !en.includes(q)) return false;
            }
            return true;
          }).sort((a, b) => spellLevelRank(a) - spellLevelRank(b) || spellSortName(a).localeCompare(spellSortName(b), 'zh-Hant')).slice(0, 100);
        });
        
        function spellLevelRank(sp) {
          const n = Number(sp && sp.level);
          return Number.isFinite(n) ? n : 99;
        }
        function spellSortName(sp) {
          return String((sp && (sp.name || sp.name_zh || sp.name_en || sp.id)) || '');
        }
        const sortedSpellbook = computed(() => {
          const book = (selectedChar.value && selectedChar.value.spellbook) || [];
          return book.map((spell, idx) => ({ spell, idx })).sort((a, b) => {
            const d = spellLevelRank(a.spell) - spellLevelRank(b.spell);
            return d || spellSortName(a.spell).localeCompare(spellSortName(b.spell), 'zh-Hant');
          });
        });

        const isSpellInBook = (sp) => {
          if(!selectedChar.value || !selectedChar.value.spellbook) return false;
          return selectedChar.value.spellbook.some(b => b?.name === sp?.name_zh || b?.name === sp?.name || b?.name === sp?.name_en);
        };

        const filteredAvailableItems = computed(() => {
          let q = itemSearch.value.toLowerCase().trim();
          return availableItems.value.filter(item => {
            if (!passesFilter(item)) return false;
            if (!q) return true;
            const zh = (item?.name_zh || item?.name || '').toLowerCase();
            const en = (item?.name_en || '').toLowerCase();
            return zh.includes(q) || en.includes(q);
          }).slice(0, 100);
        });

        
        /* ===== 專長 / 強化（feat & ASI）===== */
        /* 升級精靈寫在 class.levelLog 的 ASI／專長（不是 char.feats）也要顯示在專長頁。
         * 轉成與 char.feats 同形的顯示項；已存在於 char.feats 的不重複。 */
        const levelLogFeats = computed(() => {
          const ch = selectedChar.value;
          const out = [];
          if (!ch || !Array.isArray(ch.classes)) return out;
          const norm = (v) => String(v || '').trim().toLowerCase();
          const zhOf = (k) => (abilityDefs.find(d => d.key === k)?.zh) || k;
          ch.classes.forEach((cl, ci) => {
            const log = (cl && cl.levelLog && typeof cl.levelLog === 'object') ? cl.levelLog : {};
            Object.keys(log).forEach((lvKey) => {
              const e = log[lvKey];
              const a = e && e.asi;
              if (!a) return;
              const lv = Number(e.level) || Number(lvKey) || 0;
              const clsName = cl.name_zh || cl.name || cl.name_en || '';
              if (a.type === 'feat' && a.feat) {
                const f = a.feat;
                const fdef = (availableFeats.value || []).find(x => x && (norm(x.name_en) === norm(f) || norm(x.name_zh) === norm(f) || norm(x.name) === norm(f))) || null;
                out.push({ id: 'll-' + ci + '-' + lvKey, type: 'feat', name: (fdef && (fdef.name_zh || fdef.name_en)) || f,
                  name_en: (fdef && fdef.name_en) || (/^[A-Za-z]/.test(f) ? f : ''), source: (fdef && fdef.source) || '升級精靈',
                  prereq: (fdef && fdef.prereq) || '', half: !!(fdef && fdef.half), desc: (fdef && (fdef.desc_zh || fdef.desc)) || '',
                  fromLevelLog: true, levelLogLevel: lv, levelLogClass: clsName });
              } else if (a.type === 'score' && a.a) {
                const applied = {};
                if (a.b) { applied[a.a] = 1; applied[a.b] = 1; } else { applied[a.a] = 2; }
                const detail = a.b ? ('+1 ' + zhOf(a.a) + ' / +1 ' + zhOf(a.b)) : ('+2 ' + zhOf(a.a));
                out.push({ id: 'll-' + ci + '-' + lvKey, type: 'asi', name: '屬性值提升', detail, applied,
                  fromLevelLog: true, levelLogLevel: lv, levelLogClass: clsName });
              }
            });
          });
          return out;
        });
        /* 顯示清單：char.feats 優先，再補上 class.levelLog 的 ASI／專長（不重複）。 */
        const charFeats = computed(() => {
          const base = (selectedChar.value && Array.isArray(selectedChar.value.feats)) ? selectedChar.value.feats : [];
          const extra = levelLogFeats.value.filter((x) => !base.some((f) => {
            if (!f) return false;
            if (f.type !== x.type) return false;
            if (x.type === 'asi') {
              const d1 = String(f.detail || '').replace(/\s+/g, '');
              const d2 = String(x.detail || '').replace(/\s+/g, '');
              if (d1 && d1 === d2) return true;
              const ap = f.applied || {};
              const ax = x.applied || {};
              const keys = Object.keys(ap).concat(Object.keys(ax));
              return keys.length > 0 && keys.every((k) => ap[k] === ax[k]) && keys.length === Object.keys(ax).length;
            }
            const n1 = String(f.name_en || f.name || '').toLowerCase().trim();
            const n2 = String(x.name_en || x.name || '').toLowerCase().trim();
            return !!n1 && n1 === n2;
          }));
          return base.concat(extra);
        });
        // 依 classes.json 的 "Ability Score Improvement" 特性計算已賺得的強化名額（自動含戰士6/14、盜賊10 等額外）
        const asiEarned = computed(() => {
          let n = 0;
          (selectedChar.value?.classes || []).forEach(cl => {
            const def = (coreRules.CLASSES || []).find(k => k.name_en === (cl?.name_en || cl?.name));
            const lv = Number(cl?.level) || 0;
            if (def && Array.isArray(def.features)) {
              n += def.features.filter(f => f && f.name_en === 'Ability Score Improvement' && f.level && f.level <= lv).length;
            }
          });
          return n;
        });
        const featsRemaining = computed(() => Math.max(0, asiEarned.value - charFeats.value.length));
        const filteredAvailableFeats = computed(() => {
          const q = featSearch.value.toLowerCase().trim();
          return (availableFeats.value || []).filter(ft => {
            if (!passesFilter(ft)) return false;
            if (!q) return true;
            const zh = (ft?.name_zh || '').toLowerCase();
            const en = (ft?.name_en || '').toLowerCase();
            return zh.includes(q) || en.includes(q);
          });
        });
        const isFeatOwned = (ft) => charFeats.value.some(f => f && (f.name_en === ft?.name_en || f.name === (ft?.name_zh || ft?.name_en)));
        const abilityZh = (k) => (abilityDefs.find(d => d.key === k)?.zh) || k;
        function ensureFeatsArr(){
          if (!selectedChar.value) return null;
          if (!Array.isArray(selectedChar.value.feats)) selectedChar.value.feats = [];
          if (!selectedChar.value.abilityBonus) selectedChar.value.abilityBonus = { str:0,dex:0,con:0,int:0,wis:0,cha:0 };
          return selectedChar.value.feats;
        }
        function addFeat(ft){
          const arr = ensureFeatsArr(); if(!arr) return;
          if (featsRemaining.value <= 0) { alert('目前沒有可用的強化名額（需先在職業提升等級）'); return; }
          if (isFeatOwned(ft)) { alert('已擁有此專長'); return; }
          arr.push({ id: Date.now(), type:'feat', name: ft.name_zh || ft.name_en, name_en: ft.name_en || '', source: ft.source || '', prereq: ft.prereq || '', half: !!ft.half, desc: ft.desc_zh || ft.desc || '' });
        }
        function addCustomFeat(){
          const arr = ensureFeatsArr(); if(!arr) return;
          if (featsRemaining.value <= 0) { alert('目前沒有可用的強化名額'); return; }
          const nm = (customFeat.value.name||'').trim(); if(!nm) return;
          arr.push({ id: Date.now(), type:'feat', name: nm, name_en:'', source:'自訂', prereq:'', half:false, desc: customFeat.value.desc||'', custom:true });
          customFeat.value.name=''; customFeat.value.desc='';
        }
        function applyASI(){
          const arr = ensureFeatsArr(); if(!arr) return;
          if (featsRemaining.value <= 0) { alert('目前沒有可用的強化名額'); return; }
          const a = featAsi.a, b = featAsi.b;
          if (!a) { alert('請選擇要提升的屬性'); return; }
          if (b && b === a) { alert('兩項 +1 請選擇不同屬性'); return; }
          const applied = {};
          if (!b) { applied[a] = 2; }
          else { applied[a] = 1; applied[b] = 1; }
          const bonus = selectedChar.value.abilityBonus;
          const base = selectedChar.value.abilities || {};
          for (const k in applied) {
            const cur = (Number(base[k])||10) + (Number(bonus[k])||0);
            if (cur + applied[k] > 20) { alert('屬性總值上限為 20，此提升會超過 '+abilityZh(k)+' 上限'); return; }
          }
          for (const k in applied) { bonus[k] = (Number(bonus[k])||0) + applied[k]; }
          const detail = !b ? ('+2 '+abilityZh(a)) : ('+1 '+abilityZh(a)+' / +1 '+abilityZh(b));
          arr.push({ id: Date.now(), type:'asi', name:'屬性值提升', detail, applied });
        }
        function removeFeatEntry(idx){
          const arr = ensureFeatsArr(); if(!arr || idx<0 || idx>=arr.length) return;
          const e = arr[idx];
          if (e && e.type === 'asi' && e.applied) {
            const bonus = selectedChar.value.abilityBonus || {};
            for (const k in e.applied) { bonus[k] = (Number(bonus[k])||0) - e.applied[k]; }
          }
          arr.splice(idx, 1);
        }

        const totalLevel = computed(() => {
          if (!selectedChar.value || !selectedChar.value.classes) return 1;
          return selectedChar.value.classes.reduce((sum, cl) => sum + (Number(cl.level) || 0), 0) || 1;
        });
        const profBonus = computed(() => Math.ceil(totalLevel.value / 4) + 1);
        const skillValue = (zh) => {
          if (!selectedChar.value || !selectedChar.value.skills) return 0;
          const def = coreRules.SKILLS.find(s => s.zh === zh);
          if (!def) return 0;
          const skData = selectedChar.value.skills[zh];
          if (!skData) return abilityMod(abilityTotal(def.attr));
          // 「覆寫」語意 = 直接取代（沿用既有 UI「覆寫」行為，不與熟練/專精相加）
          if (skData.override !== null && skData.override !== '' && skData.override !== undefined) return Number(skData.override);
          // 主控屬性調整值 + (熟練?熟練加值:0)*(專精?2:1)
          const profPart = skData.proficient ? profBonus.value * (skData.expertise ? 2 : 1) : 0;
          return abilityMod(abilityTotal(def.attr)) + profPart;
        };
        // 技能主控屬性（中/英 key）— 供技能頁旁註「隱匿→敏捷」
        const skillAttr = (zh) => { const def = coreRules.SKILLS.find(s => s.zh === zh); return def ? def.attr : ''; };
        const skillAttrZh = (zh) => { const def = coreRules.SKILLS.find(s => s.zh === zh); return def ? (def.attrZh || def.attr) : ''; };
        // 豁免檢定六大屬性清單（技能頁「豁免檢定」區塊用）
        const SAVE_LIST = [
          { key:'str', zh:'力量' }, { key:'dex', zh:'敏捷' }, { key:'con', zh:'體質' },
          { key:'int', zh:'智力' }, { key:'wis', zh:'感知' }, { key:'cha', zh:'魅力' }
        ];
        // 豁免值 = 該屬性調整值 + (熟練?熟練加值:0)；熟練綁 profSaves[key]
        const saveValue = (key) => {
          if (!selectedChar.value) return 0;
          const prof = !!(selectedChar.value.profSaves && selectedChar.value.profSaves[key]);
          return abilityMod(abilityTotal(key)) + (prof ? profBonus.value : 0);
        };

        /* ===== 盜賊工具熟練（職業自帶）與專精（熟練加倍）=====
         * 只做「呈現」：不改角色自有工具熟練、不寫背包、不新增平行欄位。
         * - 有效來源：任一職業（含兼職）為盜賊 Lv1+，或以盜賊為主要職業；視為職業自帶盜賊工具熟練。
         * - profTool 只讀不改；裝備（inventory）中的盜賊工具屬物品，兩者分開顯示。
         * - 專精：讀 classes[].choices.expertise（level-history 寫入）與各級 levelLog 記錄。 */
        const ROGUE_TOOL_NAMES = ['盜賊工具', "Thieves' Tools", 'Thieves’ Tools', 'Thieves Tools'];
        const isRogueToolName = (n) => ROGUE_TOOL_NAMES.some(t => String(n || '').trim().toLowerCase() === t.toLowerCase());
        const rogueLevel = computed(() => {
          const rows = (selectedChar.value && selectedChar.value.classes) || [];
          let best = 0;
          rows.forEach(cl => {
            const k = String((cl && (cl.name_en || cl.name)) || '').toLowerCase();
            if (k === 'rogue' || k === '盜賊') best = Math.max(best, Number(cl.level) || 0);
          });
          return best;
        });
        const hasRogueToolProfFromClass = computed(() => rogueLevel.value >= 1);
        /* profTool 內已明確列出盜賊工具（不覆寫，只回報） */
        function profToolHasRogueTool(){
          const arr = (selectedChar.value && selectedChar.value.profTool) || [];
          return arr.some(t => isRogueToolName(typeof t === 'string' ? t : (t && t.name)));
        }
        /* 盜賊專精選擇（含各級 levelLog 保存的 expertise 值） */
        function rogueExpertisePicks(){
          const ch = selectedChar.value;
          if (!ch) return [];
          const out = [];
          const push = (name, from, lv) => {
            const n = String(name || '').trim();
            if (!n) return;
            if (out.some(x => x.name === n)) return;
            out.push({ name: n, kind: isRogueToolName(n) ? 'tool' : 'skill', expertise: true, doubled: true, from: from, level: lv || null });
          };
          (ch.classes || []).forEach(cl => {
            const k = String((cl && (cl.name_en || cl.name)) || '').toLowerCase();
            if (k !== 'rogue' && k !== '盜賊') return;
            const lv = Number(cl.level) || 0;
            const own = cl.choices || {};
            (own.expertise || []).forEach(n => push(n, 'choice', lv));
            const log = cl.levelLog || {};
            Object.keys(log).forEach(g => {
              const e = log[g] || {};
              (e.choices && e.choices.expertise || []).forEach(n => push(n, 'levelLog', Number(e.level) || Number(g)));
            });
          });
          return out;
        }
        /* 角色頁「工具熟練」－職業自帶部分：盜賊盜賊工具；沿用 profTool 其他已列工具 */
        const rogueEffectiveTools = computed(() => {
          const list = [];
          if (!selectedChar.value) return list;
          if (hasRogueToolProfFromClass.value) {
            list.push({ name: '盜賊工具', from: 'class', label: '盜賊（職業自帶）', note: '開鎖、拆除陷阱、巧手相關，屬職業熟練，不是背包裝備。' });
          }
          const arr = (selectedChar.value.profTool) || [];
          arr.forEach(t => {
            const n = typeof t === 'string' ? t : (t && (t.name || t.name_zh));
            if (!n || isRogueToolName(n)) return;
            list.push({ name: n, from: 'profTool', label: '已記錄工具熟練', note: '角色自帶的工具熟練，不是背包裝備。' });
          });
          const exp = rogueExpertisePicks().filter(p => p.kind === 'tool');
          list.forEach(x => { if (exp.some(p => p.name === x.name)) x.expertise = true; });
          return list;
        });
        
        const isDMWorld = computed(() => selectedWorldKey.value !== DEFAULT_WORLD_ID);

        /* ===== PR-Local-1/2：sessionMode 狀態機（設計文件 §2.2） =====
         * 衍生 computed（不新增平行真相，由既有狀態推導）：
         *   connected  ：已連線 DM 房間 且「目前檢視的世界 == 連線目標世界」（機制面 DM 權威）
         *   local      ：本地單機（w_local_default / type local|solo），玩家完整權威——即便房間仍連著
         *   offline-dm ：檢視 DM 世界但未連線 or 與連線目標不同（可離線先跑、之後補提案）
         * 零破壞：只讀不寫；不觸發任何連線/落帳副作用。
         *
         * PR-Local-2 修正（PR-Local-1 QA note）：舊版只看 room.status==='connected' 就一律回
         * connected，導致「已連 DM 房間卻切去看本地世界／別的 DM 世界」徽章仍顯示連線。
         * 改成依「目前檢視世界」與「連線目標世界(room.meta.worldId)」是否一致判定。 */
        // 目前連線中的 DM 世界 key（room.meta.worldId）；未連線→null。唯讀，不觸發副作用。
        const connectedWorldId = computed(() =>
          (room.status === 'connected' && room.meta && room.meta.worldId) ? room.meta.worldId : null);
        const sessionMode = computed(() => {
          const w = selectedWorldObj.value;
          const t = w && w.type;
          const key = selectedWorldKey.value;
          const isLocalView = key === DEFAULT_WORLD_ID || t === 'local' || t === 'solo';
          // 自足計算連線目標世界 key（不外借 connectedWorldId，方便獨立測試/抽取）。
          const cwid = (room.status === 'connected' && room.meta && room.meta.worldId) ? room.meta.worldId : null;
          // 檢視世界 == 連線中的 DM 世界（id 或 worldId 皆比對，兼容既有存檔）→ connected
          const matchesConnected = cwid && (key === cwid || (w && w.worldId === cwid));
          if (matchesConnected) return 'connected';
          // 檢視本地世界 → local（即便房間仍連著別的 DM 世界）
          if (isLocalView) return 'local';
          // 檢視 DM 世界但未連線 or 與連線目標不同 → offline-dm（離線待提案）
          if (t === 'dm') return 'offline-dm';
          return 'local';
        });

        /* 模式徽章（header/世界卡）：🏠本地 / 📡連線 / 🕳️離線待提案 */
        const sessionModeBadge = computed(() => {
          switch (sessionMode.value) {
            case 'connected':  return { key:'connected',  icon:'online', label:'連線 DM',   cls:'bg-purple-100 text-purple-700 border border-purple-200' };
            case 'offline-dm': return { key:'offline-dm', icon:'clock', label:'離線待提案', cls:'bg-amber-100 text-amber-700 border border-amber-200' };
            default:           return { key:'local',      icon:'home', label:'本地單人', cls:'bg-gray-200 text-gray-700' };
          }
        });

        const selectedChar = computed(() => {
          if (!selectedCharId.value) return null;
          return chars.value.find(c => c.id === selectedCharId.value) || null;
        });

        // 你現在選中的角色在目前世界的進度存檔槽（每個角色獨立，不再共用世界物件）。
        // 若不存在則自動初始化；若 selectedChar 為 null 則回傳一個暫存空物件避免 template 報錯。
        const activeWorldProgress = computed(() => {
          const char = selectedChar.value;
          const key = selectedWorldKey.value;
          if (!char) return { location:'', time:'', quest:'', records:{ log:[], quest:[], npc:[], clue:[] } };
          if (!char.worldProgress) char.worldProgress = {};
          if (!char.worldProgress[key]) {
            char.worldProgress[key] = { location:'', time:'', quest:'', records:{ log:[], quest:[], npc:[], clue:[] } };
          }
          const wp = char.worldProgress[key];
          if (!wp.records) wp.records = { log:[], quest:[], npc:[], clue:[] };
          return wp;
        });

        /* ===== 出團作戰台：角色即時戰鬥資料與快操作（常駐於出團頁頂部） ===== */
        // 總等級（多職加總）
        const charTotalLevel = computed(() => {
          const c = selectedChar.value; if (!c) return 0;
          return ((c.classes) || []).reduce((a, cl) => a + (Number(cl && cl.level) || 0), 0) || (c.classes && c.classes.length ? 1 : 0);
        });
        // 職業摘要文字
        const charClassSummary = computed(() => {
          const c = selectedChar.value; if (!c) return '';
          return ((c.classes) || []).map(cl => (cl && (cl.name || cl.name_en) ? ((cl.name || cl.name_en) + (cl.level ? ' ' + cl.level : '')) : '')).filter(Boolean).join(' / ');
        });
        // 先攻：手設優先，否則用敏捷調整值
        const charInitiative = computed(() => {
          const c = selectedChar.value; if (!c) return 0;
          if (c.initiative !== undefined && c.initiative !== null && c.initiative !== '' && Number(c.initiative) !== 0) return Number(c.initiative);
          return abilityMod(abilityTotal('dex'));
        });
        // 被動察覺 = 10 + 察覺技能值
        const charPassivePerception = computed(() => selectedChar.value ? 10 + skillValue('察覺') : 10);
        // HP 百分比（進度條顏色用）
        const charHpPct = computed(() => {
          const c = selectedChar.value; if (!c || !c.hp || !c.hp.max) return 0;
          return Math.max(0, Math.min(100, Math.round((Number(c.hp.current) || 0) / (Number(c.hp.max) || 1) * 100)));
        });
        // 目前開啟中的狀態異常清單
        const activeConditionsList = computed(() => {
          const c = selectedChar.value; if (!c || !c.conditions) return [];
          return Object.keys(c.conditions).filter(k => c.conditions[k]);
        });
        // 出團情境條（世界/規則版本/位置/時間/任務）
        const sessionContext = computed(() => {
          const wp = activeWorldProgress.value || {};
          return {
            worldName: (selectedWorldObj.value && selectedWorldObj.value.name) || '未選定世界',
            ruleLabel: ruleVersionLabel(activeRuleVersion.value),
            location: wp.location || '未設定',
            time: wp.time || '未設定',
            quest: wp.quest || '自由探索'
          };
        });
        // HP 微調（對戰台快鈕用；連線 DM 模式下鎖定，避免偽造版本領先）
        const nudgeHp = (delta) => {
          const c = selectedChar.value; if (!c) return;
          if (!canApplyHp.value) { alert('連線 DM 模式下停用本地 HP 調整（避免偽造版本領先）。HP 變更請由 DM 下指令。'); return; }
          if (!c.hp) c.hp = { current: 0, max: 0, temp: 0 };
          const max = Number(c.hp.max) || 0;
          let next = (Number(c.hp.current) || 0) + delta;
          if (next < 0) next = 0;
          if (max && next > max) next = max;
          c.hp.current = next;
        };
        // 激勵（inspiration）開關
        const toggleInspiration = () => { const c = selectedChar.value; if (c) c.inspiration = !c.inspiration; };
        // 專注（concentration）開關
        const toggleConcentration = () => { const c = selectedChar.value; if (c) c.concentration = !c.concentration; };
        // 力竭（exhaustion）循環 0→5（依 2014 規則 6 階，含 0）
        const cycleExhaustion = () => { const c = selectedChar.value; if (c) c.exhaustion = (((Number(c.exhaustion) || 0) + 1) % 7); };
        // 狀態異常開關
        const isConditionOn = (name) => { const c = selectedChar.value; return !!(c && c.conditions && c.conditions[name]); };
        const toggleCondition = (name) => {
          const c = selectedChar.value; if (!c) return;
          if (!c.conditions) c.conditions = {};
          c.conditions[name] = !c.conditions[name];
        };

        /* ===== ⚡ 職業資源與技能引擎整合 ===== */
        function rulesClassKey(cl) {
          const raw = String((cl && (cl.name_en || cl.name)) || '').trim();
          const en = raw.toLowerCase();
          const hit = (coreRules.CLASSES || []).find(k => String(k.name_en || '').toLowerCase() === en || k.name_zh === raw || k.name === raw);
          return (hit && hit.name_en) || raw;
        }
        function syncSpellSlots(char) {
          const L = (typeof window !== 'undefined' && window.DND5E_LEVEL_RULES) || null;
          if (!L || !char || !Array.isArray(char.classes)) return;
          const probe = {
            classes: char.classes.map(c => ({ name_en: rulesClassKey(c), level: c.level, subclass_en: (c.subclass_en || c.subclass || '') })),
            abilities: char.abilities || {}
          };
          let slots = {};
          try { slots = (L.spellSlotsFor(probe).slots) || {}; } catch (e) { return; }
          if (!Array.isArray(char.spellSlots) || char.spellSlots.length < 9) {
            char.spellSlots = Array.from({ length: 9 }, (_, i) => ({ level: i + 1, max: 0, used: 0 }));
          }
          char.spellSlots.forEach(s => {
            const max = Number(slots[s.level] || slots[String(s.level)] || 0);
            if (Number(s.max) !== max) s.max = max;
            if ((Number(s.used) || 0) > max) s.used = max;
          });
        }
        const preparedSpellNote = computed(() => {
          const ch = selectedChar.value;
          const L = (typeof window !== 'undefined' && window.DND5E_LEVEL_RULES) || null;
          if (!L || !ch) return '';
          const probe = {
            classes: (ch.classes || []).map(c => ({ name_en: rulesClassKey(c), level: c.level, subclass_en: (c.subclass_en || c.subclass || '') })),
            abilities: ch.abilities || {}
          };
          let rows = [];
          try { rows = L.spellCountsFor(probe) || []; } catch (e) { return ''; }
          return rows.filter(r => r.prepared > 0).map(r => {
            const def = (coreRules.CLASSES || []).find(k => String(k.name_en || '').toLowerCase() === r.class);
            const name = (def && def.name_zh) || r.class;
            return name + '可準備 ' + r.prepared + ' 個（等級 + 施法屬性調整值，最少 1）。法術位只看施法等級，不看屬性。';
          }).join(' ');
        });
        const syncClassResources = (char) => {
          if (!char) return;
          if (!Array.isArray(char.resources)) {
            char.resources = [];
          }

          const getEngine = () => {
            if (typeof deriveClassResources === 'function') return deriveClassResources;
            if (typeof window !== 'undefined' && window.deriveClassResources) return window.deriveClassResources;
            if (typeof window !== 'undefined' && window.DND5E_CLASS_RESOURCE_ENGINE?.deriveClassResources) {
              return window.DND5E_CLASS_RESOURCE_ENGINE.deriveClassResources;
            }
            return null;
          };

          const engine = getEngine();
          if (!engine) return;

          let derived = [];
          try {
            derived = engine(char) || [];
          } catch (e) {
            console.warn('deriveClassResources failed:', e);
            return;
          }

          if (!derived || !derived.length) return;

          derived.forEach(dRes => {
            const existing = char.resources.find(r => r.id === dRes.id || (r.classKey === dRes.classKey && r.label === dRes.label));
            if (!existing) {
              // 補充未存在的職業預設資源
              char.resources.push({ ...dRes });
            } else {
              // 既有資源：同步規則屬性（max, reset, kind, diceValue, note 等），不蓋掉玩家已使用的 current
              if (!existing.id) existing.id = dRes.id;
              existing.classKey = dRes.classKey;
              existing.className = dRes.className;
              if (dRes.subclassKey) existing.subclassKey = dRes.subclassKey;
              if (dRes.subclassName) existing.subclassName = dRes.subclassName;
              existing.max = dRes.max;
              existing.reset = dRes.reset;
              existing.kind = dRes.kind;
              existing.diceValue = dRes.diceValue;
              existing.note = dRes.note;
              if (existing.current === undefined || existing.current === null) {
                existing.current = dRes.current;
              }
            }
          });
        };

        watch(selectedChar, (newChar) => {
          if (newChar) {
            if (!newChar.hp || typeof newChar.hp !== 'object') newChar.hp = { current: 0, max: 0, temp: 0 };
            syncClassResources(newChar);
            syncSpellSlots(newChar);
          }
        }, { immediate: true, deep: true });

        const nudgeResource = (res, delta) => {
          if (!res) return;
          const cur = Number(res.current) || 0;
          const max = (res.max !== undefined && res.max !== null && res.max !== '') ? Number(res.max) : 999;
          let next = cur + delta;
          if (next < 0) next = 0;
          if (max > 0 && next > max) next = max;
          res.current = next;
        };

        const rollResourceDice = (res) => {
          if (!res) return;
          if (res.kind === 'dice' && res.diceValue) {
            const result = rollExpr(res.diceValue);
            if (result) {
              const name = (selectedChar.value && selectedChar.value.name) || '角色';
              alert(`${name} 點擊「${res.label}」擲骰 (${res.diceValue})：\n總計: ${result.total}\n詳情: ${result.formula}`);
            }
          } else {
            alert(`「${res.label}」非骰子型資源或未設定骰式`);
          }
        };

        const restResetResources = (type) => {
          const c = selectedChar.value;
          if (!c || (type !== 'short' && type !== 'long')) return;
          // A connected world's mechanical state belongs to the DM, including HP and resources.
          if (!canApplyHp.value) {
            alert('連線 DM 模式下休息須由 DM 確認；本地不會改動 HP 或資源。');
            return;
          }
          let count = 0;
          (Array.isArray(c.resources) ? c.resources : []).forEach(res => {
            if (type === 'short' && res.reset === 'short') {
              res.current = res.max;
              count++;
            } else if (type === 'long' && (res.reset === 'short' || res.reset === 'long')) {
              res.current = res.max;
              count++;
            }
          });
          const label = type === 'short' ? '短休' : '長休';
          if (type === 'short') {
            pushWorldLog(`${c.name || '冒險者'} 完成${label}，已重置 ${count} 項職業資源`, 'log');
            return;
          }
          // 2014 rules: full HP and spell slots, up to half the character's total Hit Dice
          // (minimum one) regained. Temporary HP expires at the end of a long rest.
          const beforeHp = c.hp && Number(c.hp.current);
          const maxHp = c.hp && Number(c.hp.max);
          if (c.hp && Number.isFinite(maxHp) && maxHp > 0) {
            c.hp.current = maxHp;
            c.hp.temp = 0;
            if (c.deathSaves) {
              c.deathSaves.success = 0;
              c.deathSaves.fail = 0;
            }
          }
          let restoredSlots = 0;
          (Array.isArray(c.spellSlots) ? c.spellSlots : []).forEach(slot => {
            if (slot && Number(slot.max) > 0) {
              restoredSlots += Math.max(0, Number(slot.used) || 0);
              slot.used = 0;
            }
          });
          const totalLevel = (Array.isArray(c.classes) ? c.classes : []).reduce(
            (sum, cl) => sum + (Number.isFinite(Number(cl && cl.level)) ? Math.max(0, Number(cl.level)) : 0), 0);
          let restoredDice = 0;
          if (totalLevel > 0 && Number.isFinite(Number(c.hitDiceUsed))) {
            const used = Math.min(totalLevel, Math.max(0, Number(c.hitDiceUsed) || 0));
            restoredDice = Math.min(used, Math.max(1, Math.floor(totalLevel / 2)));
            c.hitDiceUsed = used - restoredDice;
          }
          const hpNote = c.hp && Number.isFinite(maxHp) && maxHp > 0
            ? `，HP ${Number.isFinite(beforeHp) ? beforeHp : 0}→${maxHp}` : '，HP 上限未設定';
          pushWorldLog(`${c.name || '冒險者'} 完成${label}${hpNote}，恢復 ${restoredSlots} 個法術位、${restoredDice} 顆生命骰，重置 ${count} 項職業資源`, 'log');
        };

        const isAddingResource = ref(false);
        const customResourceForm = ref({
          label: '',
          max: 1,
          reset: 'short',
          kind: 'counter',
          diceValue: '',
          note: ''
        });

        const addCustomResource = () => {
          const c = selectedChar.value;
          if (!c) return;
          if (!Array.isArray(c.resources)) c.resources = [];
          const label = (customResourceForm.value.label || '').trim();
          if (!label) {
            alert('請輸入資源名稱');
            return;
          }
          const maxVal = Number(customResourceForm.value.max) || 1;
          c.resources.push({
            id: 'custom_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            label: label,
            current: maxVal,
            max: maxVal,
            reset: customResourceForm.value.reset || 'short',
            kind: customResourceForm.value.kind || 'counter',
            diceValue: customResourceForm.value.diceValue || '',
            note: customResourceForm.value.note || '',
            custom: true
          });
          customResourceForm.value = { label: '', max: 1, reset: 'short', kind: 'counter', diceValue: '', note: '' };
          isAddingResource.value = false;
        };

        const removeResource = (idx) => {
          const c = selectedChar.value;
          if (c && Array.isArray(c.resources)) {
            c.resources.splice(idx, 1);
          }
        };

        const getResourceBadge = (res) => {
          if (!res) return '';
          if (res.custom) return '[自訂]';
          let clsName = res.className;
          let subName = res.subclassName;

          if (clsName && !subName && selectedChar.value && Array.isArray(selectedChar.value.classes)) {
            const clsObj = selectedChar.value.classes.find(c => {
              const def = (coreRules.CLASSES || []).find(k => k.name_en === (c?.name_en || c?.name));
              const zhName = def ? def.name_zh : (c?.name_zh || c?.name_en || c?.name);
              return zhName === clsName || (c.name_en && c.name_en.toLowerCase() === (res.classKey || '').toLowerCase());
            });
            if (clsObj) {
              const def = (coreRules.CLASSES || []).find(k => k.name_en === (clsObj?.name_en || clsObj?.name));
              let sc = null;
              if (def && def.subclasses && clsObj.subclass) {
                sc = def.subclasses.find(x => x?.name_en === clsObj.subclass || x?.name_zh === clsObj.subclass);
              }
              const scName = sc ? sc.name_zh : (clsObj.subclass_zh || clsObj.subclass || clsObj.subclass_en || '');
              if (scName) {
                subName = scName;
              }
            }
          }

          if (clsName && subName) return `[${clsName} - ${subName}]`;
          if (clsName) return `[${clsName}]`;
          return '[職業]';
        };

        const getResetLabel = (reset) => {
          if (reset === 'short') return '短休';
          if (reset === 'long') return '長休';
          return '無';
        };

        watch([isEditMode, activeModule, selectedChar, () => coreRules.SKILLS], ([edit, mod, char, rulesSkills]) => {
          if (mod === 'skills' && char) {
            if (!char.skills) char.skills = {};
            if (rulesSkills && rulesSkills.length) {
              rulesSkills.forEach(s => {
                if (!char.skills[s.zh]) char.skills[s.zh] = { proficient: false, expertise: false, override: null };
                else if (typeof char.skills[s.zh].expertise !== 'boolean') char.skills[s.zh].expertise = false;
              });
            }
            // 豁免檢定熟練容器（相容舊存檔／新建角色）
            if (!char.profSaves || typeof char.profSaves !== 'object') char.profSaves = {};
          }
          if (edit && mod === 'stats' && char) {
            if (!char.abilities) {
              char.abilities = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
            }
            if (!char.abilityBonus) {
              char.abilityBonus = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
            }
          }
          if (edit && mod === 'inventory' && char) {
            if (char.inventory && char.inventory.length > 0 && typeof char.inventory[0] === 'string') {
              char.inventory = char.inventory.map(item => ({ name: item, qty: 1, desc: '' }));
            }
          }
        }, { immediate: true });

        // 當選擇的角色改變時，重設世界選擇器並關閉內頁
        watch(selectedCharId, (newId) => {
          selectedWorldKey.value = DEFAULT_WORLD_ID;
          activeModule.value = null;
        });

        // 當世界切換時，退出內頁以防狀態混亂（可選，增加安全感）
        // 換角色或換世界（或離開本地模式）即丟棄升級草稿。
        watch([selectedCharId, selectedWorldKey], () => {
          if (levelupOpen.value) cancelLevelup();
        });
        watch(selectedWorldKey, () => {
          if (activeModule.value !== 'story') {
             // activeModule.value = null; // 暫不強制關閉，讓使用者在不同世界間快速比對數值也是一種好體驗
          }
        });

        const requestDMApproval = () => {
          alert(`已發送修改申請至 DM 世界：${selectedWorldKey.value}。請等待 DM 批准。`);
          console.log(`[Action] Requesting DM approval for ${activeModule.value} in world ${selectedWorldKey.value}`);
        };

        /* 規則版本資料載入觸發：置於此處確保 activeRuleVersion / selectedWorldKey 等皆已宣告（避免 TDZ）。
         * 出團／切換世界→ 若規則版本變動，重新載入對應版本資料集。 */
        watch(activeRuleVersion, (v) => { if (v !== loadedRuleVersion.value) loadRuleData(v); });
        // 啟動時讀取 V1 既有的本地存檔資料（規則資料集改由 loadRuleData 依世界版本載入）
        onMounted(() => {
          loadRuleData(activeRuleVersion.value);
          /* TC-A2：載入時輕量初始化 auth —— 收尾 redirect 登入並反映既有登入狀態（不開 RTDB）。
           * fire-and-forget：ensureAuthInit 內部已吞例外並回傳 false，這裡再 .catch 防未捕獲 rejection。 */
          ensureAuthInit().catch(() => {});
          
          migrateToV2();
          /* PR-Local-1 / 決策點 D1：統一本地世界 id（__solo__ → w_local_default）。
           * 必須在 composeC 前執行，讓舊 worldProgress['__solo__'] 進度先併入新 id。
           * 冪等、不覆蓋；重複執行無副作用。 */
          try { if (typeof STORE.migrateSoloWorldId === 'function') STORE.migrateSoloWorldId(); } catch(e) { console.warn('migrateSoloWorldId skipped:', e); }
          let identities = JSON.parse(localStorage.getItem(LS_IDENTITIES) || "[]");
          let instances = JSON.parse(localStorage.getItem(LS_INSTANCES) || "{}");
          
          if (identities.length === 0) {
            // Failsafe
            let dc = window.DND5E_CHAR.defaultChar();
            dc.id = window.uid();
            let iid = dc.id + "@" + DEFAULT_WORLD_ID;
            identities.push({ characterId: dc.id, identity: pickIdentityFields(dc), version_n: 1 });
            instances[iid] = {
              instanceId: iid, characterId: dc.id, worldId: DEFAULT_WORLD_ID,
              mechanical: pickMechanicalFields(dc), narrative: pickInstanceNarrative(dc),
              version_m: 1, version_n: 1, updatedAt: Date.now()
            };
            localStorage.setItem(LS_IDENTITIES, JSON.stringify(identities));
            localStorage.setItem(LS_INSTANCES, JSON.stringify(instances));
          }

          const composed = [];
          for (let ident of identities) {
             let inst = instances[ident.characterId + "@" + DEFAULT_WORLD_ID]; // fallback to default world for now
             if (inst) composed.push(composeC(ident, inst));
          }
          chars.value = composed;
          
          if (!selectedCharId.value) {
            selectedCharId.value = localStorage.getItem("dnd_active") || chars.value[0].id;
          }

        });

        // 統計模塊：計算所有角色、接觸過的世界與戰報數量
        const stats = computed(() => {
          let totalChars = chars.value.length;
          let worldSet = new Set();
          let eventCount = 0;

          chars.value.forEach(ch => {
            if (ch.worldProgress) {
              Object.keys(ch.worldProgress).forEach(k => {
                if (k !== DEFAULT_WORLD_ID) worldSet.add(k);
                // 計算每個世界桶內的筆記數量（新的 records 分類結構：log/quest/npc/clue）
                const recs = ch.worldProgress[k] && ch.worldProgress[k].records;
                if (recs) {
                  ['log','quest','npc','clue'].forEach(cat => {
                    if (Array.isArray(recs[cat])) eventCount += recs[cat].length;
                  });
                }
              });
            }
          });

  
        watch(chars, (newVal) => {
          let identities = JSON.parse(localStorage.getItem(LS_IDENTITIES) || "[]");
          let instances = JSON.parse(localStorage.getItem(LS_INSTANCES) || "{}");
          let changed = false;

          /* worldId 一致性：已連線 DM 房間時，「當前選定角色」的落帳 instance 跟隨 DM 世界，
           * 與 applyCommand/handleRemoteSave 用同一個 instance；其他角色仍落帳本地預設世界。 */
          const _syncWid = (c) => (room.status === 'connected' && room.meta && room.meta.worldId &&
            selectedChar.value && c.id === selectedChar.value.id) ? room.meta.worldId : DEFAULT_WORLD_ID;

          /* PR-Local-4：per-instance 模式判定，供 decomposeC 決定是否寫 offlineLog。
           * 該 instance 落帳世界 == 連線中的 DM 世界 → connected（不記 log，維持 DM 權威流程）；
           * 本地預設世界 → local；其餘（曾連過的 DM 世界但目前非連線目標）→ offline-dm。 */
          const _modeForWid = (wid) =>
            (room.status === 'connected' && room.meta && room.meta.worldId === wid) ? 'connected'
            : (wid === DEFAULT_WORLD_ID ? 'local' : 'offline-dm');
          newVal.forEach(c => {
             const wid = _syncWid(c);
             let ident = identities.find(i => i.characterId === c.id);
             let inst = instances[c.id + "@" + wid];
             // 新增角色尚無 identity/instance 種子紀錄 → 先建立，避免存檔被略過（新角色不見 bug）
             if (!ident) {
               ident = { characterId: c.id, identity: pickIdentityFields(c), version_n: 1 };
               identities.push(ident);
               changed = true;
             }
             if (!inst) {
               const iid = c.id + "@" + wid;
               inst = {
                 instanceId: iid, characterId: c.id, worldId: DEFAULT_WORLD_ID,
                 mechanical: pickMechanicalFields(c),
                 narrative: pickInstanceNarrative(c),
                 worldProgress: JSON.parse(JSON.stringify(c.worldProgress || {})),
                 version_m: 1, version_n: 1, updatedAt: Date.now()
               };
               instances[iid] = inst;
               changed = true;
             }
             if (decomposeC(c, ident, inst, { mode: _modeForWid(wid), source: 'local-edit' })) {
               changed = true;
             }
          });

          if (changed) {
            localStorage.setItem(LS_IDENTITIES, JSON.stringify(identities));
            localStorage.setItem(LS_INSTANCES, JSON.stringify(instances));
          }
        }, { deep: true });

        watch(worlds, (newVal) => {
          localStorage.setItem(LS_WORLDS, JSON.stringify(newVal));
        }, { deep: true });

        watch(selectedCharId, (newVal) => {
          if (newVal) localStorage.setItem("dnd_active", newVal);
        });

        return {
            totalChars,
            totalWorlds: worldSet.size,
            totalEvents: eventCount
          };
        });

        const viewTitle = computed(() => {
          switch(currentView.value) {
            case 'dashboard': return '個人儀表板';
            case 'characters': return '我的角色';
            case 'create': return '建角精靈';
            case 'worlds': return '冒險世界';
            case 'session': return '出團';
            case 'settings': return '設定';
            default: return '冒險者檔案';
          }
        });

        /* ===== 頭像上傳：讀檔 → canvas 縮圖 → 寫入 selectedChar.avatar（控制體積避免擐爆 localStorage） ===== */
        const onAvatarPick = (ev) => {
          const f = ev.target && ev.target.files && ev.target.files[0];
          if (!f) return;
          if (!/^image\//.test(f.type)) { alert('請選擇圖片檔案喔~'); return; }
          if (f.size > 8 * 1024 * 1024) { alert('圖片請小於 8MB喔~'); return; }
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              try {
                const MAX = 512; // 長邊最大 512px
                let w = img.width, h = img.height;
                if (w > h && w > MAX) { h = Math.round(h * MAX / w); w = MAX; }
                else if (h >= w && h > MAX) { w = Math.round(w * MAX / h); h = MAX; }
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                // 輸出 jpeg（品質 0.85），大幅縮小 dataURL 體積
                if (selectedChar.value) selectedChar.value.avatar = canvas.toDataURL('image/jpeg', 0.85);
              } catch (e) {
                // 縮圖失敗則直接用原始 dataURL 備援
                if (selectedChar.value) selectedChar.value.avatar = reader.result;
              }
            };
            img.onerror = () => { if (selectedChar.value) selectedChar.value.avatar = reader.result; };
            img.src = reader.result;
          };
          reader.readAsDataURL(f);
          // 清空 input，讓同一張圖可連續重選
          ev.target.value = '';
        };

        const switchView = (view) => {
          currentView.value = view;
          isMenuOpen.value = false;
          activeModule.value = null; // 切換大視圖時關閉內頁
          
          // 全域選定的角色應跨分頁保留（右上角切換器為唯一來源），不再於切換視圖時清空
          if (view === 'characters' && !selectedCharId.value && chars.value.length > 0) {
            // 如果切換到角色視圖且沒有選定角色，預設選擇第一個
            selectedCharId.value = chars.value[0].id;
          }
        };

        const openSessionSection = (section) => {
          switchView('session');
          Vue.nextTick(() => {
            const ids = { online: 'online-room-entry', records: 'world-records-board' };
            const el = document.getElementById(ids[section] || 'local-dice-entry');
            if (el) el.scrollIntoView({ block: 'start' });
            if (section === 'online') document.getElementById('online-room-id')?.focus({ preventScroll: true });
          });
        };

        /* ===== 資料備份與還原（JSON 匯出 / 匯入） ===== */
        const exportData = () => {
          try {
            // 純資料組裝抽至 shared/services/backup.js（window.DND5E_BACKUP）；UI 保留 Blob/anchor 下載
            const payload = window.DND5E_BACKUP.buildBackupPayload((k) => localStorage.getItem(k));
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const d = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            const stamp = `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`;
            const a = document.createElement('a');
            a.href = url;
            a.download = `dnd5e-backup-${stamp}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          } catch (e) {
            alert('匯出失敗：' + (e && e.message ? e.message : e));
          }
        };

        const importData = (ev) => {
          const f = ev.target && ev.target.files && ev.target.files[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              // 解析+驗證抽至 shared/services/backup.js（window.DND5E_BACKUP）
              const BK = window.DND5E_BACKUP;
              const d = BK.parseBackupPayload(reader.result);

              // TC-04：不再無腦全覆蓋，改為 version-aware merge（備份視為另一來源/遠端）
              const imported = BK.extractCollections(d);
              const local = BK.readLocalCollections((k) => localStorage.getItem(k));

              // 偵測衝突（本機已存在且版本號有差異的角色）
              const conflicts = BK.detectConflicts(local, imported);
              const resolutions = {};
              for (const c of conflicts) {
                const keep = !confirm('角色【' + (c.name || c.characterId) + '】已存在本機，且備份進度不同。\n\n按「確定」：用此備份覆蓋本機這個角色；\n按「取消」：不覆蓋，改依版本自動合併（DM／較新的機制進度仍受保護）。');
                // 確定 = 覆蓋；取消 = 不覆蓋，交由版本感知合併決定（文案已與實際行為對齊，TC-04.5）
                if (!keep) resolutions[c.characterId] = 'overwrite';
              }

              // 合併：verison-aware（同 instanceId → DND5E_CHAR.mergeInstance），另附使用者裁決
              const merged = BK.mergeBackup(local, imported, { resolutions });

              const setJSON = (key, val) => {
                if (val === null || val === undefined) return;
                localStorage.setItem(key, JSON.stringify(val));
              };
              setJSON(LS_IDENTITIES, merged.identities);
              setJSON(LS_INSTANCES,  merged.instances);
              if (merged.worlds) setJSON(LS_WORLDS, merged.worlds);
              if (merged.activeWorld) localStorage.setItem(LS_ACTIVE_WORLD, merged.activeWorld);

              const importedCount = (imported.identities || []).length;
              alert('匯入完成（已合併 ' + importedCount + ' 個角色，衝突 ' + conflicts.length + ' 個）！即將重新載入。');
              location.reload();
            } catch (e) {
              alert('匯入失敗：' + (e && e.message ? e.message : e));
            }
          };
          reader.readAsText(f);
          ev.target.value = '';
        };

        /* ===== 刪除：角色（Identity）/ 世界存檔（instance）TC-04.5 ===== */
        // 判斷某世界是否為 DM 世界：只認「實際存在的來源標記」（type:'dm' / roomId / dmId）。
        // 目前單機流程尚未寫入任何 DM 標記（見§7.4/§7.12，DM 世界須經 joinRoom 建立），
        // 故目前實際均會回到「本地世界」（較安全的不可復原警告）。不假造欄位。
        const isDmWorldObj = (w) => !!(w && (w.type === 'dm' || w.roomId || w.dmId));

        const deleteCharacter = (charId) => {
          const id = charId || (selectedChar.value && selectedChar.value.id);
          if (!id) return;
          const ch = chars.value.find(c => c.id === id);
          const nm = (ch && ch.name) || id;
          if (!confirm('確定刪除角色【' + nm + '】？\n\n這會一併清除該角色在「所有世界」的存檔紀錄，且無法復原。')) return;
          if (!confirm('再次確認：永久刪除【' + nm + '】及其所有世界進度？')) return;
          STORE.deleteIdentity(id);
          chars.value = chars.value.filter(c => c.id !== id);
          if (selectedCharId.value === id) {
            selectedCharId.value = chars.value.length ? chars.value[0].id : null;
            selectedWorldKey.value = DEFAULT_WORLD_ID;
            activeModule.value = null;
          }
          if (switcherTempCharId.value === id) { switcherTempCharId.value = null; switcherStep.value = 'char'; }
          isGlobalSwitcherOpen.value = false;
        };

        // 移除目前角色在目前世界的紀錄（單一 instance）。同世界其他角色不受影響。
        const removeCurrentWorldRecord = () => {
          const char = selectedChar.value;
          const wid = selectedWorldKey.value;
          if (!char) return;
          if (wid === DEFAULT_WORLD_ID) { alert('「單人漫遊」為預設沙盒存檔，無法移除。'); return; }
          const w = worlds.value.find(x => x.id === wid);
          const isDM = isDmWorldObj(w);
          const wp = char.worldProgress && char.worldProgress[wid];
          const wname = (w && w.name) || (wp && wp.name) || wid;
          let msg;
          if (isDM) {
            msg = '移除角色【' + char.name + '】在世界【' + wname + '】的本機紀錄？\n\n此世界存檔由 DM 端託管，日後重新入座（掃 QR／握手）可從 DM 版恢復進度。\n\n同世界的其他角色不受影響。';
          } else {
            msg = '移除角色【' + char.name + '】在世界【' + wname + '】的紀錄？\n\n注意：本地世界紀錄刪除後無法復原，建議先到設定頁匯出備份。\n\n同世界的其他角色不受影響。';
          }
          if (!confirm(msg)) return;
          STORE.deleteInstance(char.id + '@' + wid);
          // 同步反應式狀態（目前 per-world 進度存於 char.worldProgress，watcher 會再持久化）
          if (char.worldProgress && Object.prototype.hasOwnProperty.call(char.worldProgress, wid)) {
            delete char.worldProgress[wid];
          }
          if (selectedWorldKey.value === wid) selectedWorldKey.value = DEFAULT_WORLD_ID;
          activeModule.value = null;
        };

        /* ===== P2-A：Firebase 房間（連線基建 + 加入 + 唯讀收訊） =====
         * ⚠️ 延遲初始化：頁面載入不連線；只有按「加入房間」才 init()+signInAnon()。
         * fbApp 為純閉包變數（不可放進 ref：Vue Proxy 包裹 firebase db 會壞掉）。
         */
        const ROOM = (typeof window !== 'undefined') ? window.DND5E_ROOM : null;
        let fbApp = null;
        let roomUnsubs = [];

        /* ===== TC-A2：Google 登入（設定頁） =====
         * auth 沿用「閉包」由 DND5E_AUTH 持有（比照 fbApp，不放進 Vue ref）。
         * authState 只存「純資料快照」供 UI 顯示；匿名帳號視為「未登入」（user=null）。
         * 安全鐵律 R3：本步只做登入，絕不觸碰本地 identities/instances/worlds 資料。 */
        const AUTH = (typeof window !== 'undefined') ? window.DND5E_AUTH : null;
        const authState = Vue.reactive({
          ready: false,          // initAuth 是否完成（含 redirect 收尾）
          user: null,            // { uid, email, displayName, photoURL } 或 null（含匿名）
          busy: false,
          error: '',
          lastCloudSync: null    // 預留：TC-A3 雲備份最後同步時間（本步隱藏）
        });
        let _authInited = false;
        /* 只把「已用 Google 登入」視為 user；匿名/未登入一律 null（跑團匿名不算登入）。 */
        const toUserSnap = (u) => (u && !u.isAnonymous) ? {
          uid: u.uid, email: u.email || '', displayName: u.displayName || '', photoURL: u.photoURL || ''
        } : null;
        /* 延遲初始化：僅初始化 auth（不開 RTDB），註冊狀態監聽並收尾 redirect 登入。 */
        const ensureAuthInit = async () => {
          if (!AUTH || !window.DND5E_FIREBASE) return false;
          if (_authInited) return true;
          try {
            /* 順序鐵律：務必「先」await initAuth 建立 _auth（並收尾 redirect 登入），
             * 「成功後」才註冊 onAuthChanged——因 auth.js 的 onAuthChanged 在 _auth 未建立時會 throw。 */
            await AUTH.initAuth(window.DND5E_FIREBASE.firebaseConfig);
            AUTH.onAuthChanged((u) => {
              authState.user = toUserSnap(u);
              authState.ready = true;
              /* TC-A3：登入後讀雲端 meta 顯示「最後雲端同步」；登出則清空。 */
              if (authState.user) { refreshCloudMeta(); } else { authState.lastCloudSync = null; }
            });
            _authInited = true;   // 成功後才鎖定；失敗時保持 false，讓使用者可再次點擊重試
            authState.ready = true;
            authState.error = '';
            return true;
          } catch (e) {
            _authInited = false;  // 不卡死：允許重試
            authState.error = '登入模組初始化失敗：' + (e && e.message ? e.message : e);
            return false;
          }
        };
        const signInGoogleUI = async () => {
          if (!AUTH) { authState.error = '登入模組未載入'; return; }
          if (authState.busy) return;
          authState.busy = true; authState.error = '';
          try {
            const ok = await ensureAuthInit();
            if (!ok) { throw new Error(authState.error || '登入模組尚未就緒'); }
            const res = await AUTH.signInGoogle();
            // redirect fallback：res.user 為 null，重導回來後由 getRedirectResult + onAuthChanged 更新
            if (res && res.user) authState.user = toUserSnap(res.user);
          } catch (e) {
            authState.error = '登入失敗：' + (e && e.message ? e.message : e);
          } finally {
            authState.busy = false;
          }
        };
        const signOutUI = async () => {
          if (!AUTH) return;
          authState.busy = true; authState.error = '';
          try { await AUTH.signOut(); authState.user = null; }
          catch (e) { authState.error = '登出失敗：' + (e && e.message ? e.message : e); }
          finally { authState.busy = false; authState.lastCloudSync = null; }
        };

        /* ===== TC-A3：手動雲備份 / 還原（設定頁 ☁️） =====
         * service = shared/services/cloud-backup.js（window.DND5E_CLOUD），沿用 DND5E_AUTH 的 db + uid。
         * 安全鐵律 R4：「從雲端還原」執行前【強制先自動做一份本地保險】（下載 JSON + 存 LS 快照）。
         * 安全鐵律 R3：一律走 DND5E_BACKUP.mergeBackup（version-aware），merge 完成才落地寫入。 */
        const CLOUD = (typeof window !== 'undefined') ? window.DND5E_CLOUD : null;
        const cloudState = Vue.reactive({ busy: false, error: '' });
        const LS_CLOUD_RESTORE_BACKUP = 'dnd_cloud_restore_backup';

        /* 把 ISO / 毫秒時間格式化為「YYYY-MM-DD HH:mm」供設定頁顯示。 */
        const fmtSyncTime = (v) => {
          if (!v) return null;
          const d = new Date(v);
          if (isNaN(d.getTime())) return null;
          const pad = (n) => String(n).padStart(2, '0');
          return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
        };
        /* 讀雲端 meta.exportedAt → 更新設定頁「最後雲端同步」（未登入/失敗則清空）。 */
        const refreshCloudMeta = async () => {
          if (!CLOUD || !AUTH || !AUTH.currentUid || !AUTH.currentUid()) { authState.lastCloudSync = null; return; }
          try {
            const meta = await CLOUD.loadMeta({});
            authState.lastCloudSync = meta ? fmtSyncTime(meta.exportedAt) : null;
          } catch (e) { /* 顯示用途，失敗靜默 */ }
        };

        /* ☁️ 備份到雲端：buildBackupPayload → 寫 users/{uid}/backup/payload+meta。 */
        const backupToCloudUI = async () => {
          if (!CLOUD) { cloudState.error = '雲備份模組未載入'; return; }
          if (!AUTH || !AUTH.currentUid || !AUTH.currentUid()) { cloudState.error = '請先用 Google 登入'; return; }
          if (cloudState.busy) return;
          cloudState.busy = true; cloudState.error = '';
          try {
            const res = await CLOUD.saveToCloud({ appVersion: (typeof window !== 'undefined' && window.APP_VERSION) || '' });
            authState.lastCloudSync = fmtSyncTime(res && res.meta && res.meta.exportedAt) || fmtSyncTime(new Date());
            alert('已備份到雲端');
          } catch (e) {
            cloudState.error = '雲端備份失敗：' + (e && e.message ? e.message : e);
          } finally {
            cloudState.busy = false;
          }
        };

        /* ☁️ 從雲端還原：R4 先自動保險備份 → 讀雲端 → 衝突對照 → mergeBackup → 落地 reload。 */
        const restoreFromCloudUI = async () => {
          if (!CLOUD) { cloudState.error = '雲備份模組未載入'; return; }
          if (!AUTH || !AUTH.currentUid || !AUTH.currentUid()) { cloudState.error = '請先用 Google 登入'; return; }
          if (cloudState.busy) return;
          cloudState.busy = true; cloudState.error = '';
          try {
            const BK = window.DND5E_BACKUP;
            /* R4｜防誤救回：還原前【強制先自動做一份本地保險】——
             *   ① 存一份 dnd_cloud_restore_backup 到 localStorage（就地快照）；
             *   ② 觸發既有本地匯出邏輯下載一份 JSON（雙保險）。 */
            try {
              const snap = BK.buildBackupPayload((k) => localStorage.getItem(k));
              localStorage.setItem(LS_CLOUD_RESTORE_BACKUP, JSON.stringify(snap));
            } catch (e) { /* LS 快照失敗不擋還原下載，但記錄 */ }
            try { exportData(); } catch (e) {}

            /* 讀雲端並取回 imported/local（不落地）。 */
            const cloud = await CLOUD.loadFromCloud({});
            if (!cloud || !cloud.found) {
              alert('雲端目前沒有備份可還原。');
              cloudState.busy = false; return;
            }
            const imported = cloud.imported;
            const local = cloud.local;

            /* 衝突對照（沿用既有 confirm 對照 UI 語意；R3：mergeBackup 不無腦覆蓋）。 */
            const conflicts = BK.detectConflicts(local, imported);
            const resolutions = {};
            for (const c of conflicts) {
              const keep = !confirm('角色【' + (c.name || c.characterId) + '】已存在本機，且雲端進度不同。\n\n按「確定」：用雲端版本覆蓋本機這個角色；\n按「取消」：不覆蓋，改依版本自動合併（DM／較新的機制進度仍受保護）。');
              if (!keep) resolutions[c.characterId] = 'overwrite';
            }

            /* R3：merge 完成才落地。mergeBackup 回傳新物件，不動 local 快照。 */
            const merged = BK.mergeBackup(local, imported, { resolutions });
            const setJSON = (key, val) => {
              if (val === null || val === undefined) return;
              localStorage.setItem(key, JSON.stringify(val));
            };
            setJSON(LS_IDENTITIES, merged.identities);
            setJSON(LS_INSTANCES,  merged.instances);
            if (merged.worlds) setJSON(LS_WORLDS, merged.worlds);
            if (merged.activeWorld) localStorage.setItem(LS_ACTIVE_WORLD, merged.activeWorld);

            const importedCount = (imported.identities || []).length;
            alert('已從雲端還原（合併 ' + importedCount + ' 個角色，衝突 ' + conflicts.length + ' 個）！\n（還原前已自動下載一份本機保險備份）即將重新載入。');
            location.reload();
          } catch (e) {
            cloudState.error = '雲端還原失敗：' + (e && e.message ? e.message : e);
            cloudState.busy = false;
          }
        };

        const room = Vue.reactive({
          status: 'idle',      // idle | connecting | connected | error
          roomId: '', showConflict: false, conflictSave: null,
          playerId: '',
          meta: null,
          error: '',
          inputRoomId: '',
          players: {},
          messages: [], appliedCommands: new Set() // {type:'broadcast'|'inbox', from, text, ts, _key}
        });

        /* 讀網址 ?room= 自動帶入房號（根入口會帶此參數轉來） */
        try {
          const _qs = new URLSearchParams(location.search);
          const _r = _qs.get('room');
          if (_r && ROOM) room.inputRoomId = ROOM.normRoomId(_r);
        } catch (e) {}

        /* players 快照：Tier1（name/level/characterId/hp/ac）＋ Step 3.5「完整快照」
         * full 區（mechanical + narrative 摘要），供 DM v2 roster 檢視（dm-v2-spec §3）。
         * ⚠️ 相容不破壞：Tier1 頂層欄位維持原樣（既有玩家版/roster 讀取不受影響）；
         *   full 為「新增」巢狀欄位，且整段以 try/catch 包住 —— 任何計算異常都只是
         *   略過 full、退回純 Tier1，絕不讓 join/快照上傳流程中斷。 */
        const buildPlayerSnapshot = () => {
          const c = selectedChar.value;
          if (!c) return { name: '(未選角色)', level: 1 };
          const level = (c.classes || []).reduce((s, cl) => s + (Number(cl.level) || 0), 0) || 1;
          const snap = {
            name: c.name || '冒險者',
            level: level,
            characterId: c.id || '',
            hp: { current: (c.hp && Number(c.hp.current)) || 0, max: (c.hp && Number(c.hp.max)) || 0, temp: (c.hp && Number(c.hp.temp)) || 0 },
            ac: (computedAC && computedAC.value) || c.ac || 10
          };
          try {
            const clamp = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) : s; };
            const abilities = {};
            ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach((k) => { abilities[k] = abilityTotal(k); });
            /* 豁免（六大屬性；含熟練旗標） */
            const saves = SAVE_LIST.map((s) => ({
              key: s.key, zh: s.zh, value: saveValue(s.key),
              prof: !!(c.profSaves && c.profSaves[s.key])
            }));
            /* 技能（全 18 項；帶熟練/專精旗標，DM 一眼看出強項） */
            const skills = (coreRules.SKILLS || []).map((def) => {
              const sk = (c.skills && c.skills[def.zh]) || {};
              return {
                zh: def.zh, attr: def.attr, value: skillValue(def.zh),
                proficient: !!sk.proficient, expertise: !!sk.expertise
              };
            });
            /* 魔寵（陣列；相容單一 familiar 舊存檔） */
            let famArr = Array.isArray(c.familiars) ? c.familiars : (c.familiar ? [c.familiar] : []);
            const familiars = famArr.slice(0, 8).map((f) => ({
              name: (f && f.name) || '', type: (f && f.type) || '',
              ac: (f && f.ac) || 10,
              hp: { current: (f && f.hp && Number(f.hp.current)) || 0, max: (f && f.hp && Number(f.hp.max)) || 0 },
              notes: clamp(f && f.notes, 200)
            }));
            /* 背包重點：已裝備優先，其餘補齊，最多 40 筆（避免 payload 過大） */
            const inv = Array.isArray(c.inventory) ? c.inventory : [];
            const normItem = (it) => (typeof it === 'string')
              ? { name: it, qty: 1, equipped: false }
              : { name: (it && it.name) || '', qty: (it && Number(it.qty)) || 1, equipped: !!(it && it.equipped) };
            const invNorm = inv.map(normItem);
            const inventory = invNorm.filter((i) => i.equipped)
              .concat(invNorm.filter((i) => !i.equipped)).slice(0, 40);
            /* 敘事摘要（各欄位截斷，避免超大文字上雲） */
            const st = c.story || {};
            const narrative = {
              appearance: clamp(st.appearance, 500), personality: clamp(st.personality, 500),
              ideals: clamp(st.ideals, 300), bonds: clamp(st.bonds, 300),
              flaws: clamp(st.flaws, 300), backstory: clamp(st.backstory, 1200)
            };
            snap.full = {
              race: c.race || '', subrace: c.subrace || '', alignment: c.alignment || '',
              background: c.background || '', speed: c.speed || '',
              classes: (c.classes || []).map((cl) => ({ name: (cl && cl.name) || '', level: (cl && Number(cl.level)) || 0 })),
              profBonus: profBonus.value,
              initiative: Number(c.initiative) || abilityMod(abilities.dex),
              abilities: abilities,
              passivePerception: 10 + skillValue('察覺'),
              saves: saves,
              skills: skills,
              familiars: familiars,
              inventory: inventory,
              narrative: narrative,
              updatedAt: Date.now()
            };
            /* Step 3.3：附帶當前存檔的版本，供 DM 就地定案時判斷 version_m 基準
             * （DM 回送的 version_m 需 >= 玩家本機才會靜默採用，否則轉衝突 UI）。 */
            try {
              var _wid = (room && room.meta && room.meta.worldId) ? room.meta.worldId : DEFAULT_WORLD_ID;
              var _inst = STORE.loadInstances()[c.id + '@' + _wid];
              snap.full.sync = { version_m: _inst ? (_inst.version_m || 0) : 0, version_n: _inst ? (_inst.version_n || 0) : 0 };
            } catch (e2) { snap.full.sync = { version_m: 0, version_n: 0 }; }
          } catch (e) {
            /* 略過 full，退回純 Tier1（絕不中斷上傳） */
            try { console.warn('buildPlayerSnapshot full 區建構失敗，退回 Tier1：', e && e.message ? e.message : e); } catch (_) {}
          }
          return snap;
        };

        /* §5.6 首入座綁 worldId：於本機建立/更新 DM 世界條目 + 綁 active instance（不覆蓋既有本地世界） */
        
        /* 當前同步世界 id：已連線 DM 房間→ room.meta.worldId；否則 DEFAULT_WORLD_ID。
         * applyCommand 落帳、handleRemoteSave 讀取必須用同一個 instance（worldId 一致性）。 */
        const currentWorldId = () => (room.meta && room.meta.worldId) ? room.meta.worldId : DEFAULT_WORLD_ID;

        /* 指令去重持久化：per room+player 存已套用的 push key，
         * 避免重連 onCommand child_added 重放歷史指令而重複重算。 */
        const appliedStorageKey = () => 'dnd_applied_cmds_' + (room.roomId || '') + '_' + (room.playerId || '');
        const loadAppliedCommands = () => {
          try {
            const raw = localStorage.getItem(appliedStorageKey());
            const arr = raw ? JSON.parse(raw) : [];
            return new Set(Array.isArray(arr) ? arr : []);
          } catch (e) { return new Set(); }
        };
        const persistAppliedCommands = () => {
          try { localStorage.setItem(appliedStorageKey(), JSON.stringify([...room.appliedCommands])); } catch (e) {}
        };

        const applyCommand = (cmd) => {
          const char = selectedChar.value;
          if (!char) return;
          let text = '';
          const cName = char.name || '角色';
          let changed = false;

          switch(cmd.type) {
            case 'damage': {
              if(!char.hp) char.hp = {current:10, max:10};
              const before = Number(char.hp.current) || 0;
              char.hp.current = Math.max(0, before - (Number(cmd.amount)||0));
              text = `DM 已調整 HP：${before}→${char.hp.current}（${cmd.damageType || cmd.note || '傷害'}）`;
              changed = true;
              break;
            }
            case 'heal': {
              if(!char.hp) char.hp = {current:10, max:10};
              const before = Number(char.hp.current) || 0;
              char.hp.current = Math.min(char.hp.max, before + (Number(cmd.amount)||0));
              text = `DM 已調整 HP：${before}→${char.hp.current}（${cmd.note || '治療'}）`;
              changed = true;
              break;
            }
            case 'gold': {
              if(!char.coins) char.coins = {cp:0, sp:0, gp:0, pp:0};
              char.coins.gp = Math.max(0, (Number(char.coins.gp)||0) + (Number(cmd.amount)||0));
              text = `${cName} 金錢變更 ${cmd.amount} gp`;
              if (cmd.note) text += '（' + cmd.note + '）';
              changed = true;
              break;
            }
            case 'xp': {
              char.xp = (Number(char.xp)||0) + (Number(cmd.amount)||0);
              text = `${cName} 獲得 ${cmd.amount} XP（目前 ${char.xp}）`;
              if (cmd.note) text += '（' + cmd.note + '）';
              changed = true;
              break;
            }
            /* 相容 DM 兩種契約：新版送 'give-item'；舊版世界建置器送 'item'。
             * 兩者皆讀 cmd.itemName / cmd.qty，寫入背包。 */
            case 'item':
            case 'give-item': {
              if(!char.inventory) char.inventory = [];
              const qty = Number(cmd.qty)||1;
              char.inventory.push({ name: cmd.itemName || '未知物品', qty: qty, desc: cmd.note || '' });
              text = `${cName} 獲得物品：${cmd.itemName || '未知物品'}${qty > 1 ? ' ×' + qty : ''}`;
              changed = true;
              break;
            }
            /* DM 情報／劇情回調／旗標回饋：type:'info'（cmd.note 或 cmd.flag.label）。
             * 僅作為通知顯示，不改任何機制數值（changed 維持 false，不寫 instance／不 bump 版本）。 */
            case 'info': {
              let note = '';
              if (cmd.note) note = String(cmd.note);
              else if (cmd.flag && cmd.flag.label) {
                note = String(cmd.flag.label) + (cmd.flag.done ? '（已完成）' : '');
              }
              const tag = cmd.source ? `【${cmd.source}】` : 'DM 情報';
              text = note ? `${tag}${cmd.source ? '：' : ' '}${note}` : (cmd.source ? tag : 'DM 情報');
              break;
            }
            default:
              text = `未知指令: ${cmd.type}`;
          }

          /* 紅線 R4：DM 指令造成的機制變更「不得」bump 玩家端 version_m，
           * 否則玩家假性領先→之後拒絕 DM 權威存檔。
           * 做法：把變更「直接落帳到 store instance 且保留既有版本」，
           * 如此稍後 reactive watch 的 decomposeC 比對 old==new → 偵測不到差異 → 不 bump。
           * 玩家 version_m 只在「玩家自己主動編輯」時遷增（watch 偵測到 char 與 instance 有差異）。 */
          if (changed && window.DND5E_STORE && char.id) {
            const wid = currentWorldId();
            const inst = STORE.loadInstances()[char.id + '@' + wid];
            STORE.writeInstanceFromChar(char, wid, {
              version_m: inst ? (inst.version_m || 0) : 0,
              version_n: inst ? (inst.version_n || 0) : 0
            });
          }

          room.messages.push({
            type: 'inbox',
            from: '系統 (指令套用)',
            text: text,
            ts: cmd.ts || Date.now(),
            _key: cmd._key + '_log'
          });
        };

        /* 把 DM 權威存檔（remote = 攤平 char 形狀：機制欄位在頂層 + _sync）
         * 真正套用到 live char 與 store instance。
         * 合流一律委派 DND5E_CHAR.mergeInstance；用 extractZone/applyZone 把 merged 結果
         * 明確套回 char（不用 Object.assign(char, merged.mechanical)——mergeInstance 回傳的
         * 是攤平 char，根本沒有 .mechanical，舊寫法會套到 undefined / stale 子物件）。 */
        const adoptRemoteSave = (save, opts) => {
          const char = selectedChar.value;
          const C = window.DND5E_CHAR;
          if (!char || !save || !C) return;
          const wid = (room.meta && room.meta.worldId) || DEFAULT_WORLD_ID;
          /* force：衝突「採用 DM（覆寫本機）」路徑。此時本機 version_m 恆 > DM，
           * 若走 mergeInstance 的版本閘（rm >= local 才套機制區）→ 機制/敘事區永不套 → no-op。
           * 故繞閘：直接以 DM save 為準，用 schema helper（extractZone/applyZone）明確套 DM 的
           * 機制/敘事區（不自寫合併規則），並把 _sync 對齊 DM 版本（避免下次又被判本機領先→假衝突）。 */
          if (opts && opts.force) {
            C.applyZone(char, 'mechanical', C.extractZone(save, 'mechanical'));
            C.applyZone(char, 'narrative', C.extractZone(save, 'narrative'));
            C.ensureSync(char);
            const rs = save._sync || {};
            char._sync.version_m = rs.version_m || 0;
            char._sync.version_n = rs.version_n || 0;
            STORE.writeInstanceFromChar(char, wid, {
              version_m: char._sync.version_m,
              version_n: char._sync.version_n
            });
            return;
          }
          const localInst = STORE.loadInstances()[char.id + '@' + wid];
          // local flat：優先取權威 store instance（巢狀→攤平）；缺 instance（首次入世界）
          // → 由 char 現值攤平且版本歸 0，讓 DM save 必定被採用（rm >= 0）。
          let localFlat;
          if (localInst) {
            localFlat = STORE.instanceToFlat(localInst);
          } else {
            localFlat = C.extractZone(char, 'mechanical');
            Object.assign(localFlat, C.extractZone(char, 'narrative'));
            localFlat._sync = { version_m: 0, version_n: 0 };
          }
          const merged = C.mergeInstance(localFlat, save);   // 回傳「攤平 char 形狀」
          // 用 applyZone 把 merged 的機制/敘事欄位真正套回 live char（HP/金錢/物品/等級/xp…→ DM 值）
          C.applyZone(char, 'mechanical', C.extractZone(merged, 'mechanical'));
          C.applyZone(char, 'narrative', C.extractZone(merged, 'narrative'));
          C.ensureSync(char);
          char._sync.version_m = (merged._sync && merged._sync.version_m) || 0;
          char._sync.version_n = (merged._sync && merged._sync.version_n) || 0;
          // 落回 store instance：採 DM 版本，不 bump（DM 權威）
          STORE.writeInstanceFromChar(char, wid, {
            version_m: char._sync.version_m,
            version_n: char._sync.version_n
          });
        };

        const handleRemoteSave = (save) => {
          const char = selectedChar.value;
          if (!char || !save) return;
          const wid = (room.meta && room.meta.worldId) || DEFAULT_WORLD_ID;
          const localInst = STORE.loadInstances()[char.id + '@' + wid];

          const localVm = localInst ? (localInst.version_m || 0) : 0;
          const remoteVm = (save._sync && save._sync.version_m) || 0;

          if (localVm > remoteVm) {
            // 玩家機制版本真的領先（來自玩家自己的編輯）→ 不靜默覆寫，跳衝突 UI 轉提案。
            room.conflictSave = save;
            room.showConflict = true;
            return;
          }
          // DM 較新或相等（含「恢復」情境）→ 採用 DM 權威。
          adoptRemoteSave(save);
        };

        const bindDmWorld = (meta, rid) => {
          if (!meta || !meta.worldId) return;
          try {
            /* world.rules.allowPactFamiliar 預設 false（familiar-preset-spec §5）。
             * 保留任何既有 rules（如 DM 日後開啟），僅在缺欄時補 false。 */
            const _existW = (worlds.value || []).find((w) => w && (w.worldId === meta.worldId || w.id === meta.worldId));
            const _rules = Object.assign({ allowPactFamiliar: false }, (_existW && _existW.rules) || {});
            /* 名字優先序：DM 開房帶來的 meta.worldName → 既有本地世界名 → 退回 worldId（舊房相容）。 */
            const _wname = meta.worldName || (_existW && _existW.name) || meta.worldId;
            /* 規則版本（掛世界層）：DM 開房 meta.ruleVersion → 既有本地世界設定 → 預設 2014。 */
            const _rver = meta.ruleVersion || (_existW && _existW.ruleVersion) || DEFAULT_RULE_VERSION;
            STORE.upsertWorld({ worldId: meta.worldId, name: _wname, type: 'dm', roomId: rid, dmId: meta.dmId || null, rules: _rules, ruleVersion: _rver });
            worlds.value = STORE.loadWorlds() || worlds.value;
            if (selectedChar.value && selectedChar.value.id) {
              STORE.bindActiveWorld(selectedChar.value.id, meta.worldId);
            }
            /* Bug#2：玩家開團（joinRoom）後必須在角色的 worldProgress 建立／更新該 worldId 節點，
             * 否則離開房間後「冒險」分頁看不到這個世界（Tommy 回報）。
             * 不存在→新增（含 name / lastPlayed）；已存在→更新 lastPlayed timestamp。
             * 寫完後以 STORE.writeInstanceFromChar 持久化（不傳 versions，不 bump 版本）。 */
            const _pc = selectedChar.value;
            if (_pc && _pc.id) {
              if (!_pc.worldProgress) _pc.worldProgress = {};
              const _wid = meta.worldId;
              const _now = Date.now();
              const _pname = meta.worldName || _wid;
              if (!_pc.worldProgress[_wid]) {
                _pc.worldProgress[_wid] = {
                  name: _pname, location: '', time: (meta.eraName || ''), quest: (meta.questName || ''),
                  records: { log: [], quest: [], npc: [], clue: [] },
                  lastPlayed: _now
                };
              } else {
                const _wp = _pc.worldProgress[_wid];
                /* 名字：若原本是空的、或等於 worldId（舊房遺留），用 meta.worldName 補正。 */
                if (!_wp.name || _wp.name === _wid) _wp.name = _pname;
                if (!_wp.records) _wp.records = { log: [], quest: [], npc: [], clue: [] };
                _wp.lastPlayed = _now;
              }
              /* 持久化進度節點到 store instance（chars 的 deep watch 也會再落一次）。 */
              try { STORE.writeInstanceFromChar(_pc, _wid, {}); } catch (e) {}
            }
          } catch (e) { console.error('bindDmWorld failed', e); }
        };

        const joinRoom = async () => {
          if (!ROOM || !window.DND5E_FIREBASE) { room.status = 'error'; room.error = '連線模組未載入'; return; }
          const rid = ROOM.normRoomId(room.inputRoomId);
          if (!rid) { room.error = '請輸入房號'; return; }
          if (room.status === 'connecting') return;
          room.status = 'connecting'; room.error = '';
          try {
            if (!fbApp) fbApp = ROOM.init(window.DND5E_FIREBASE.firebaseConfig);
            /* TC-A2：若已登入（Google 或匿名）沿用穩定 uid，否則才匿名登入。
             * rooms/* 契約完全不變；匿名照舊可玩，登入是加值（uid 跨裝置一致）。 */
            let uid = (fbApp.auth && fbApp.auth.currentUser) ? fbApp.auth.currentUser.uid : null;
            if (!uid) uid = await ROOM.signInAnon(fbApp.auth);
            room.playerId = uid;
            const meta = await ROOM.roomMeta(fbApp.db, rid);
            if (!meta) { room.status = 'error'; room.error = '找不到房間「' + rid + '」，請確認房號是否正確。'; return; }
            room.meta = meta;
            room.roomId = rid;
            /* 指令去重持久化：重連時先載回已套用的 push key，避免 onCommand 重放歷史指令重算。 */
            room.appliedCommands = loadAppliedCommands();
            await ROOM.joinRoom(fbApp.db, rid, uid, buildPlayerSnapshot());
            bindDmWorld(meta, rid);
            /* 唯讀訂閱：廣播 + 自己的密報 + 隊伍名單 */
            roomUnsubs.push(ROOM.onBroadcast(fbApp.db, rid, (m) => { room.messages.push(Object.assign({ type: 'broadcast' }, m)); }));
            roomUnsubs.push(ROOM.onInbox(fbApp.db, rid, uid, (m) => { room.messages.push(Object.assign({ type: 'inbox' }, m)); }));
            roomUnsubs.push(ROOM.onPlayers(fbApp.db, rid, (ps) => { room.players = ps || {}; }));
            roomUnsubs.push(ROOM.onCommand(fbApp.db, rid, uid, (cmd) => {
              if (room.appliedCommands.has(cmd._key)) return;
              room.appliedCommands.add(cmd._key);
              persistAppliedCommands();
              applyCommand(cmd);
            }));
            const cId = selectedChar.value ? selectedChar.value.id : null;
            if (cId) {
              roomUnsubs.push(ROOM.onSave(fbApp.db, rid, cId, (save) => {
                if (save) handleRemoteSave(save);
              }));
            }
            room.status = 'connected';
          } catch (e) {
            room.status = 'error';
            room.error = '加入失敗：' + (e && e.message ? e.message : e);
          }
        };

        const sendRoomRequest = async (req) => {
          if (!ROOM || !fbApp || room.status !== 'connected') return;
          try {
            await ROOM.sendRequest(fbApp.db, room.roomId, room.playerId, req);
            alert('請求已送出');
          } catch(e) {
            alert('送出失敗: ' + e.message);
          }
        };
        const resolveConflict = (action) => {
          if (action === 'adopt_dm') {
            // 採用 DM（覆寫本機）：衝突情境下本機 version_m 領先，必須繞過 mergeInstance 版本閘，
            // 強制以 DM 存檔為準（force），否則機制/敘事區永不套用→按鈕靜默無效。
            if (room.conflictSave) adoptRemoteSave(room.conflictSave, { force: true });
          } else if (action === 'keep_local') {
            // 保留本機 → 不靜默覆寫 DM 權威，轉為提案送 DM 審核（請求通道）。
            const c = selectedChar.value;
            const localHp = (c && c.hp) ? c.hp.current : '?';
            const lvl = ((c && c.classes) || []).reduce((a, cl) => a + (Number(cl.level) || 0), 0);
            try {
              sendRoomRequest({ kind: 'ask', text: `【存檔提案】玩家本機進度較新（HP=${localHp}、等級=${lvl}），請 DM 審核是否採用本機版本。` });
            } catch (e) {}
          }
          room.showConflict = false;
          room.conflictSave = null;
        };
        const leaveRoom = () => {


          roomUnsubs.forEach((fn) => { try { fn(); } catch (e) {} });
          roomUnsubs = [];
          room.status = 'idle';
          room.roomId = '';
          room.meta = null;
          room.error = '';
          room.players = {};
          room.messages = [];
        };

        /* 衝突面板實際列出本機 vs DM 的關鍵欄位差異（不是固定文案）。
         * conflictSave = 攤平 char 形狀（機制欄位在頂層）。 */
        const conflictDiff = Vue.computed(() => {
          const c = selectedChar.value;
          const s = room.conflictSave;
          if (!c || !s) return [];
          const rows = [];
          const push = (label, local, dm) => { if (String(local) !== String(dm)) rows.push({ label, local, dm }); };
          const lvl = (arr) => (arr || []).reduce((a, cl) => a + (Number(cl.level) || 0), 0);
          push('HP', (c.hp && c.hp.current != null) ? c.hp.current : '-', (s.hp && s.hp.current != null) ? s.hp.current : '-');
          push('等級', lvl(c.classes), lvl(s.classes));
          push('金錢(gp)', (c.coins && c.coins.gp) || 0, (s.coins && s.coins.gp) || 0);
          push('物品數', (c.inventory || []).length, (s.inventory || []).length);
          push('XP', c.xp || 0, s.xp || 0);
          return rows;
        });

        /* 請求新增物品表單（kind:'add'），與現有 ask 並存。 */
        const addRequestForm = Vue.reactive({ itemName: '', qty: 1, reason: '' });
        const submitAddRequest = () => {
          const name = String(addRequestForm.itemName || '').trim();
          if (!name) { alert('請輸入物品名稱'); return; }
          sendRoomRequest({
            kind: 'add',
            itemName: name,
            qty: Number(addRequestForm.qty) || 1,
            reason: String(addRequestForm.reason || '').trim()
          });
          addRequestForm.itemName = ''; addRequestForm.qty = 1; addRequestForm.reason = '';
        };

        /* ===== 魔寵範本匯入 (Familiar Preset Import) — familiar-preset-spec §5/§6 ===== */
        const FAM_PRESETS = (typeof window !== 'undefined') ? window.DND5E_FAMILIAR_PRESETS : null;
        /* 主權閘門 ctx：接既有狀態，不新造平行狀態。
         *   mode:    DM 世界(isDmWorldObj) → 'dm'，否則本地/單人 → 'local'
         *   started: 已連線 DM 房間(room.status==='connected') = 開團 → 機制面鎖定
         *   allowPactFamiliar: world.rules.allowPactFamiliar（預設 false） */
        const familiarImportCtx = computed(() => {
          const w = selectedWorldObj.value;
          return {
            mode: isDmWorldObj(w) ? 'dm' : 'local',
            started: room.status === 'connected',
            allowPactFamiliar: !!(w && w.rules && w.rules.allowPactFamiliar)
          };
        });
        /* 依 tier 分組，附逐項閘門判定 */
        const familiarPresetGroups = computed(() => {
          if (!FAM_PRESETS || !FAM_PRESETS.PRESETS) return [];
          const ctx = familiarImportCtx.value;
          const groups = {};
          const order = [];
          FAM_PRESETS.PRESETS.forEach((p) => {
            if (!groups[p.tier]) {
              groups[p.tier] = { tier: p.tier, label: (FAM_PRESETS.TIER_LABELS && FAM_PRESETS.TIER_LABELS[p.tier]) || p.tier, items: [] };
              order.push(p.tier);
            }
            const gate = FAM_PRESETS.canImportFamiliar(p, ctx);
            groups[p.tier].items.push({ preset: p, allowed: gate.ok, reason: gate.reason });
          });
          return order.map((k) => groups[k]);
        });
        const familiarImport = Vue.reactive({ pickerOpen: false, confirmPreset: null });
        const openFamiliarPresetPicker = () => { familiarImport.pickerOpen = true; };
        const closeFamiliarPresetPicker = () => { familiarImport.pickerOpen = false; familiarImport.confirmPreset = null; };
        const askImportFamiliarPreset = (entry) => {
          if (!entry || !entry.allowed) return;
          familiarImport.confirmPreset = entry.preset;
        };
        const confirmImportFamiliarPreset = () => {
          const preset = familiarImport.confirmPreset;
          const char = selectedChar.value;
          if (!preset || !char || !FAM_PRESETS) { familiarImport.confirmPreset = null; return; }
          /* 對話框開啟期間狀態可能改變（例如剛開團）→ 再驗一次閘門 */
          const gate = FAM_PRESETS.canImportFamiliar(preset, familiarImportCtx.value);
          if (!gate.ok) { alert(gate.reason || '目前無法匯入此範本。'); familiarImport.confirmPreset = null; return; }
          /* append 一隻新魔寵：帶入機制面，name/story/notes 留空 */
          const newFam = FAM_PRESETS.applyPreset(window.DND5E_CHAR.defaultFamiliar(), preset);
          if (!char.familiars) char.familiars = [];
          char.familiars.push(newFam);
          familiarImport.confirmPreset = null;
          familiarImport.pickerOpen = false;
        };

        /* ===== U3 建角精靈（純邏輯在 shared/creation-wizard.js） ===== */
        const CW = (typeof window !== 'undefined' && window.DND5E_CREATION_WIZARD) || null;
        const CREATE_STEPS = [
          { key: 'class', label: '職業' },
          { key: 'background', label: '背景' },
          { key: 'race', label: '種族與子種族' },
          { key: 'abilities', label: '能力值' },
          { key: 'choices', label: '職業選擇' },
          { key: 'summary', label: '總覽' }
        ];
        const CREATE_DRAFT_KEY = 'dnd_creation_draft_v1';

        function createBlankDraft() {
          return {
            active: false, wizardStep: 0, classKey: '', background: '', customBackground: '', backgroundSkillPicks: [],
            race: '', subrace: '', abilityMode: 'manual',
            abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
            arrayPool: [15, 14, 13, 12, 10, 8], arrayAssign: { str: '', dex: '', con: '', int: '', wis: '', cha: '' },
            rollPool: [], rollAssign: { str: '', dex: '', con: '', int: '', wis: '', cha: '' },
            abilityErrors: {}, name: '', alignment: '',
            /* U3.1 第 6 步（職業選擇）：classSkills 技能、expertise 專精、classChoices 1 級選項、
             * subclass 子職業(en)、spells { cantrips, known, prepared, spellbook }、raceLanguages 自選語言、
             * choiceNotes 改動提示、choicesErrors 欄位驗證錯誤、choicesAttempted 是否已按下一步 */
            classSkills: [], expertise: [], classChoices: {}, subclass: '',
            spells: { cantrips: [], known: [], prepared: [], spellbook: [] },
            raceLanguages: [], choiceNotes: '', choicesErrors: {}, choicesAttempted: false,
            showDraftPrompt: false
          };
        }
        const createDraft = ref(createBlankDraft());
        const createStepEl = ref(null);

        function createLoadDraft() {
          try {
            const raw = localStorage.getItem(CREATE_DRAFT_KEY);
            if (!raw) return null;
            const d = JSON.parse(raw);
            if (!d || typeof d !== 'object') return null;
            return d;
          } catch (e) { return null; }
        }
        function createSaveDraft() {
          try {
            const d = createDraft.value;
            if (!d || !d.active) return;
            const copy = Object.assign({}, d, { showDraftPrompt: false });
            localStorage.setItem(CREATE_DRAFT_KEY, JSON.stringify(copy));
          } catch (e) {}
        }
        function createClearDraftStorage() {
          try { localStorage.removeItem(CREATE_DRAFT_KEY); } catch (e) {}
        }
        function createDraftHasContent(d) {
          return !!(d && (d.classKey || d.background || d.customBackground || d.race || d.subrace || d.name));
        }

        /* 職業卡資料（名稱、生命骰、主要屬性、豁免熟練；資料沒有就不顯示） */
        function createClassDef(key) {
          return (coreRules.CLASSES || []).find(c => String(c.name_en || '').toLowerCase() === String(key || '').toLowerCase()) || null;
        }
        function createClassSavesText(def) {
          if (!def || !CW) return '';
          const k = String(def.name_en || '').toLowerCase();
          const list = CW.CLASS_SAVES[k] || [];
          return list.map(x => CW.ABILITY_ZH[x] || x).join('、');
        }
        function createClassPrimaryText(def) {
          if (!def) return '';
          const raw = def.primary_abilities || def.primaryAbility || def.primary || '';
          if (!raw) return '';
          if (Array.isArray(raw)) return raw.map(x => CW.ABILITY_ZH[x] || x).join('、');
          return String(raw);
        }

        /* 種族／子種族：沿用既有 buildSubraceMenu / subraceStoreLabel 規則（不另寫一套） */
        const createSelectedRaceObj = computed(() => {
          const nm = createDraft.value.race;
          if (!nm) return null;
          return (dataState.races || []).find(r => r && ((r.name_zh && r.name_zh === nm) || (r.name_en && r.name_en === nm))) || null;
        });
        const createSubraceMenu = computed(() => buildSubraceMenu(createDraft.value.race));
        const createSelectedSubraceObj = computed(() => {
          const nm = createDraft.value.subrace;
          if (!nm) return null;
          const hit = createSubraceMenu.value.find(o => sameSubraceOption(o.name, o.source, nm) || o.name === nm);
          if (!hit) return null;
          return findSubraceObj(createDraft.value.race, hit);
        });
        function findSubraceObj(raceName, opt) {
          const parents = (dataState.races || []).filter(r => r && ((r.name_zh && r.name_zh === raceName) || (r.name_en && r.name_en === raceName)));
          for (const p of parents) {
            for (const s of (p.subraces || [])) {
              if (!s) continue;
              const nm = String(s.name_zh || s.name_en || '').trim();
              if (!nm || nm !== opt.name) continue;
              const src = s.source || p.source || '';
              if (opt.source && String(src) !== String(opt.source)) continue;
              return s;
            }
          }
          return null;
        }
        function createRaceBonus() {
          if (!CW) return { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
          return CW.raceBonusTotal(createSelectedRaceObj.value, createSelectedSubraceObj.value);
        }
        function createRaceHasChoose() {
          if (!CW) return false;
          return CW.raceHasChoosableBonus(createSelectedRaceObj.value, createSelectedSubraceObj.value);
        }
        function createAbilityTotal(key) {
          const d = createDraft.value;
          const base = Number(d.abilities && d.abilities[key]);
          const bonus = createRaceBonus()[key] || 0;
          return (isFinite(base) ? base : 0) + bonus;
        }

        /* 步驟完成狀態與可否前進（共 6 步：0 職業、1 背景、2 種族、3 能力值、4 職業選擇、5 總結） */
        function createStepComplete(idx) {
          const d = createDraft.value;
          if (idx === 1) return !!(d.classKey && createClassDef(d.classKey));
          if (idx === 2) {
            if (String(d.customBackground || '').trim()) return true;
            if (!d.background) return false;
            const b = (coreRules.BACKGROUNDS || []).find(x => x && x.name === d.background);
            if (b && b.skillPick) return (d.backgroundSkillPicks || []).length === Number(b.skillPick.count);
            return true;
          }
          if (idx === 3) return !!d.race;
          if (idx === 4) return createAbilityValid();
          if (idx === 5) return createChoicesValid();
          if (idx === 6) return !!String(d.name || '').trim();
          return true;
        }
        function createAbilityValid() {
          const d = createDraft.value;
          if (!CW) return false;
          if (d.abilityMode === 'manual') return Object.keys(CW.validateScores(d.abilities)).length === 0;
          if (d.abilityMode === 'pointbuy') {
            const rem = CW.pointBuyRemaining(d.abilities);
            return rem !== null && rem >= 0;
          }
          if (d.abilityMode === 'array') return CW.validateAssignment(d.arrayPool, d.arrayAssign).ok;
          if (d.abilityMode === 'roll') return d.rollPool.length === 6 && CW.validateAssignment(d.rollPool, d.rollAssign).ok;
          return false;
        }
        const createAbilityRemaining = computed(() => CW ? CW.pointBuyRemaining(createDraft.value.abilities) : null);
        const createCanNext = computed(() => createStepComplete(createDraft.value.wizardStep + 1));

        /* 導覽 */
        function createGoStep(idx) {
          const d = createDraft.value;
          const target = Number(idx);
          if (!(target >= 0 && target <= 5)) return;
          // 只能跳回已到過的步驟或下一步（不可越級跳過未完成）
          if (target > d.wizardStep && !createCanNext.value) return;
          if (target > d.wizardStep + 1) return;
          d.wizardStep = target;
          createSaveDraft();
          Vue.nextTick(() => {
            const el = createStepEl.value;
            if (el && el.focus) el.focus();
          });
        }
        function createNext() {
          const d = createDraft.value;
          /* 在職業選擇步驟：未完成時按下「下一步」才顯示錯誤文字（不即時） */
          if (d.wizardStep === 4 && !createChoicesValid()) {
            d.choicesAttempted = true;
            createSaveDraft();
            return;
          }
          createGoStep(d.wizardStep + 1);
        }
        function createPrev() { createGoStep(createDraft.value.wizardStep - 1); }
        /* 職業技能選取（checkbox；背景已技能停用；數量達上限後其餘不可再選） */
        function createSkillToggle(zh, checked) {
          const d = createDraft.value;
          if (!CW) return;
          const key = CW.skillKey(zh);
          if (createBgSkillKeys().indexOf(key) !== -1) return; // 背景已具備不可選
          const cur = (d.classSkills || []).slice();
          const i = cur.findIndex(x => CW.skillKey(x) === key);
          if (checked === undefined) checked = i === -1;
          if (checked) {
            if (i !== -1) return;
            if (cur.length >= createSkillCount.value) return;
            cur.push(zh);
          } else if (i !== -1) cur.splice(i, 1);
          /* 專精須以熟練為前提：若取消的職業技能正在專精清單中且也不再由背景提供 → 一併清掉並提示 */
          let note = '';
          const expNow = ((d.classChoices || {}).expertise || d.expertise || []);
          if (!checked && expNow.length) {
            const stillProf = cur.map(s => CW.skillKey(s)).indexOf(key) !== -1 || createBgSkillKeys().indexOf(key) !== -1;
            if (!stillProf && expNow.map(x => CW.skillKey(x)).indexOf(key) !== -1) {
              const keptExp = expNow.filter(x => CW.skillKey(x) !== key);
              d.expertise = keptExp.slice();
              d.classChoices = Object.assign({}, d.classChoices, { expertise: keptExp.slice() });
              note = '「' + zh + '」已取消熟練，專精也一併清掉。';
            }
          }
          d.classSkills = cur;
          if (note) d.choiceNotes = note;
          createSaveDraft();
        }
        function createSkillChecked(zh) {
          if (!CW) return false;
          const key = CW.skillKey(zh);
          return (createDraft.value.classSkills || []).some(x => CW.skillKey(x) === key);
        }
        function createSkillDisabled(zh) {
          if (!CW) return true;
          const key = CW.skillKey(zh);
          if (createBgSkillKeys().indexOf(key) !== -1) return true;
          if (createSkillChecked(zh)) return false;
          return (createDraft.value.classSkills || []).length >= createSkillCount.value;
        }
        /* 字體大小：技能項的 aria-label 由 <label for> 提供；錯誤區塊 id */
        function createChoiceErrorId(step) { return 'create-choice-err-' + (step && step.key ? step.key : 'x'); }
        function createSpellErrorId(group) { return 'create-spell-err-' + group; }
        function createStepLabel(i) {
          const done = createStepComplete(i + 1);
          return done ? '已完成' : '未完成';
        }

        /* 開啟精靈 */
        function openCreateWizard() {
          const saved = createLoadDraft();
          if (saved && createDraftHasContent(saved)) {
            createDraft.value = Object.assign(createBlankDraft(), saved, { active: true, showDraftPrompt: true });
          } else {
            createDraft.value = createBlankDraft();
            createDraft.value.active = true;
            createDraft.value.showDraftPrompt = false;
          }
          switchView('create');
          if (currentView.value !== 'create') currentView.value = 'create';
          Vue.nextTick(() => { const el = createStepEl.value; if (el && el.focus) el.focus(); });
        }
        function createResumeDraft() {
          const d = createDraft.value;
          d.showDraftPrompt = false;
          d.active = true;
          createDraft.value = Object.assign(createBlankDraft(), d);
          Vue.nextTick(() => { const el = createStepEl.value; if (el && el.focus) el.focus(); });
        }
        function createDiscardDraft() {
          createClearDraftStorage();
          const d = createDraft.value;
          const fresh = createBlankDraft();
          fresh.active = true;
          createDraft.value = fresh;
          Vue.nextTick(() => { const el = createStepEl.value; if (el && el.focus) el.focus(); });
        }
        function createDiscardAndClear() {
          createDiscardDraft();
        }

        /* 步驟 1：職業 */
        function createChooseClass(key) {
          const d = createDraft.value;
          const prev = d.classKey;
          if (prev && prev !== key) createInvalidateChoices('已更換職業');
          d.classKey = key || '';
          createSaveDraft();
        }

        /* 步驟 2：背景 */
        function createChooseBackground(name) {
          const d = createDraft.value;
          const prev = d.background;
          d.background = name || '';
          d.backgroundSkillPicks = [];
          if (name) d.customBackground = '';
          if (prev !== d.background) createReconcileAfterBackground();
          createSaveDraft();
        }
        function createSetCustomBackground(v) {
          const d = createDraft.value;
          const prev = d.background;
          d.customBackground = v || '';
          if (d.customBackground) { d.background = ''; d.backgroundSkillPicks = []; }
          if (prev !== d.background) createReconcileAfterBackground();
          createSaveDraft();
        }
        const createSelectedBg = computed(() => {
          const d = createDraft.value;
          if (d.customBackground && String(d.customBackground).trim()) {
            return { name: String(d.customBackground).trim(), grantedSkills: [], note: '', custom: true };
          }
          if (!d.background) return null;
          return (coreRules.BACKGROUNDS || []).find(b => b && b.name === d.background) || null;
        });
        const createBgSkills = computed(() => {
          const b = createSelectedBg.value;
          const fixed = (b && Array.isArray(b.grantedSkills)) ? b.grantedSkills.slice() : [];
          return fixed.concat(createDraft.value.backgroundSkillPicks || []);
        });
        const createBgPickOptions = computed(() => {
          const b = createSelectedBg.value;
          if (!b || !b.skillPick) return [];
          if (b.skillPick.from === 'any') return (coreRules.SKILLS || []).map(s => s.zh).filter(Boolean);
          return b.skillPick.from || [];
        });
        function createToggleBgPick(zh) {
          const d = createDraft.value;
          const b = createSelectedBg.value;
          const need = b && b.skillPick ? Number(b.skillPick.count) : 0;
          const cur = (d.backgroundSkillPicks || []).slice();
          const i = cur.indexOf(zh);
          if (i !== -1) cur.splice(i, 1);
          else if (cur.length < need) cur.push(zh);
          d.backgroundSkillPicks = cur;
          createSaveDraft();
        }

        /* ===== U3.1 第 6 步「職業選擇」：技能、專精、1 級選項、子職業、法術、熟練、語言 =====
         * 選項／法術規則全部重用 shared/creation-wizard.js → level-rules.planLevelUp / spellsAvailableFor，
         * 不另寫平行規則；寫入形狀同升級精靈（classes[].choices / subclass / cantrips / spellbook）。 */
        const createClassChoicesData = () => (levelupData && levelupData.choices) || null;
        /* 技能底稿：背景技能不重複、正規化為背景技能 key */
        function createBgSkillKeys() {
          if (!CW) return [];
          return (createBgSkills.value || []).map(s => CW.skillKey(s));
        }
        const createChoicePlan = computed(() => {
          const d = createDraft.value;
          if (!CW || !d.classKey) return null;
          const cc = createClassChoicesData();
          if (!cc) return null;
          return CW.levelOnePlan({
            classKey: d.classKey, subclass: d.subclass || '', abilities: d.abilities,
            background: d.background, customBackground: d.customBackground, race: d.race, subrace: d.subrace,
            classSkills: d.classSkills, expertise: d.expertise
          }, { classes: coreRules.CLASSES, backgrounds: coreRules.BACKGROUNDS, races: dataState.races || [], skills: coreRules.SKILLS },
            { classChoices: cc });
        });
        /* 本職業可選技能池（含「任何技能」全部 18 項），背景已具備的額外標記 */
        const createSkillPool = computed(() => {
          const def = createClassDef(createDraft.value.classKey);
          if (!CW || !def) return [];
          const all = CW.classSkillOptions(def, { classes: coreRules.CLASSES, skills: coreRules.SKILLS });
          const bg = createBgSkillKeys();
          return all.map(zh => ({ zh, bg: bg.indexOf(CW.skillKey(zh)) !== -1 }));
        });
        const createSkillCount = computed(() => {
          const def = createClassDef(createDraft.value.classKey);
          return (CW && def) ? CW.classSkillCount(def) : 0;
        });
        const createSkillRemaining = computed(() => Math.max(0, createSkillCount.value - ((createDraft.value.classSkills || []).length)));
        const createSkillError = computed(() => {
          const d = createDraft.value;
          if (!d.choicesAttempted) return '';
          const n = (d.classSkills || []).length;
          const need = createSkillCount.value;
          if (n < need) return '還需選 ' + (need - n) + ' 項職業技能（應選 ' + need + ' 項，已選 ' + n + ' 項）。';
          if (n > need) return '已超過應選數量（應選 ' + need + ' 項）。';
          return '';
        });
        /* 1 級選項步驟（planLevelUp 已把法術步驟分離出來，這裡只看 choice 步） */
        const createChoiceSteps = computed(() => {
          const plan = createChoicePlan.value;
          if (!plan || !plan.ok) return [];
          return (plan.steps || []).filter(s => s.type === 'choice');
        });
        const createNeedsSubclass = computed(() => !!(createChoicePlan.value && createChoicePlan.value.ok && createChoicePlan.value.needsSubclass));
        const createSubclassList = computed(() => (createChoicePlan.value && createChoicePlan.value.ok) ? (createChoicePlan.value.subclasses || []) : []);
        const createSubclassChosenLabel = computed(() => {
          const hit = createSubclassList.value.find(s => String(s.name_en).toLowerCase() === String(createDraft.value.subclass || '').toLowerCase());
          return hit ? (hit.name_zh || hit.name_en) : (createDraft.value.subclass || '');
        });
        /* 每一個 choice step 的選項清單（含專精規則）；回傳給模板 */
        function createChoiceOptions(step) {
          if (!CW || !step) return { kind: step && step.kind, label_zh: step && step.label_zh, help_zh: '', options: [], freeText: false };
          return CW.choiceStepOptions(step, createDraft.value,
            { classes: coreRules.CLASSES, backgrounds: coreRules.BACKGROUNDS, races: dataState.races || [], skills: coreRules.SKILLS },
            { classChoices: createClassChoicesData(), classKey: createChoicePlan.value ? createChoicePlan.value.classKey : '' });
        }
        function createChoiceLabel(step, name) {
          const o = createChoiceOptions(step);
          return CW ? CW.choiceOptionLabel({ options: o.options }, name) : name;
        }
        function createChoicePicked(stepKey) {
          const d = createDraft.value;
          return ((d.classChoices || {})[stepKey] || []).slice();
        }
        function createChoiceCount(step) {
          return Number(step && step.count) || 0;
        }
        function createChoiceToggle(step, name, checked) {
          const d = createDraft.value;
          const key = step && step.key;
          if (!key || !CW) return;
          const cur = createChoicePicked(key);
          const low = String(name || '').toLowerCase();
          const i = cur.findIndex(x => String(x).toLowerCase() === low);
          if (checked === undefined) checked = i === -1;
          if (checked) { if (i === -1) { if (cur.length >= createChoiceCount(step)) return; cur.push(name); } }
          else if (i !== -1) cur.splice(i, 1);
          d.classChoices = Object.assign({}, d.classChoices, { [key]: cur });
          /* 專精（expertise）同步到 draft.expertise：技能取消熟練／換背景時要一併清掉，buildCharacter 亦讀此欄 */
          if (key === 'expertise') d.expertise = cur.slice();
          createSaveDraft();
        }
        /* 自由文字型（宿敵／自然探索者等無詞彙表）：整值取代，不逐字 push */
        function createChoiceFreeText(step, value) {
          const d = createDraft.value;
          const key = step && step.key;
          if (!key) return;
          const v = String(value == null ? '' : value).trim();
          const cur = createChoicePicked(key).slice();
          cur.length = 0;
          if (v) cur.push(v);
          d.classChoices = Object.assign({}, d.classChoices, { [key]: cur });
          createSaveDraft();
        }
        function createChoiceCountLabel(step) {
          const n = createChoicePicked(step.key).length;
          return '已選 ' + n + ' / ' + createChoiceCount(step);
        }
        function createChoiceErrorFor(step) {
          const d = createDraft.value;
          if (!step || !d.choicesAttempted) return '';
          const n = createChoicePicked(step.key).length;
          const need = createChoiceCount(step);
          if (n < need) return '還需選 ' + (need - n) + ' 項「' + (step.label_zh || step.key) + '」。';
          if (n > need) return '「' + (step.label_zh || step.key) + '」已超過應選數量。';
          return '';
        }
        function createChoiceValid() {
          const d = createDraft.value;
          if (!CW) return false;
          const bg = createBgSkillKeys();
          const skills = (d.classSkills || []).map(s => CW.skillKey(s));
          if (skills.length !== createSkillCount.value) return false;
          if (skills.some(s => bg.indexOf(s) !== -1)) return false;
          if (new Set(skills).size !== skills.length) return false;
          const plan = createChoicePlan.value;
          if (!plan || !plan.ok) return false;
          if (plan.needsSubclass && !d.subclass) return false;
          const steps = createChoiceSteps.value;
          for (const st of steps) {
            const got = createChoicePicked(st.key);
            if (got.length !== (Number(st.count) || 0)) return false;
          }
          /* 法術不在創角精靈選（玩家在「法術」頁設定）：不因法術個數阻擋。 */
          /* 自選語言：raceLanguages 數不足 → 未完成 */
          if (createRaceLangSelfPick.value > (d.raceLanguages || []).length) return false;
          return true;
        }
        function createChoicesValid() { return createChoiceValid(); }
        /* 子職業選擇（1 級就得選子職業的職業：牧師／術士／契術師——由 planLevelUp 的 steps 判斷，不寫死） */
        function createChooseSubclass(nameEn) {
          const d = createDraft.value;
          d.subclass = nameEn || '';
          /* 換子職業：依 new subclass 的子職業選項 key 清掉不相符的（例如知識領域的 knowledge_skills） */
          const keep = {};
          const plan = createChoicePlan.value;
          if (plan && plan.ok) {
            const valid = new Set((plan.steps || []).filter(s => s.type === 'choice').map(s => s.key));
            Object.keys(d.classChoices || {}).forEach(k => { if (valid.has(k)) keep[k] = d.classChoices[k]; });
            d.classChoices = keep;
          }
          d.choiceNotes = '已選子職業：' + (nameEn || '（未選）');
          createSaveDraft();
        }
        /* 法術步驟（planLevelUp 的 spells step；戲法／已知／準備／法術書數量） */
        const createSpellStep = computed(() => {
          const plan = createChoicePlan.value;
          if (!plan || !plan.ok) return null;
          const sp = (plan.steps || []).find(s => s.type === 'spells');
          if (!sp) return null;
          const counts = { cantrips: Number(sp.cantrips) || 0, known: Number(sp.known) || 0, prepared: Number(sp.prepared) || 0, spellbook: Number(sp.spellbook) || 0 };
          if (!counts.cantrips && !counts.known && !counts.prepared && !counts.spellbook) return null;
          return { counts, className: plan.className || '', classNameZh: plan.classNameZh || '' };
        });
        /* 可用法術清單：重用 level-rules.spellsAvailableFor（該職業、等級上限＝1 環），顯示中文名 */
        const createSpellPool = computed(() => {
          const d = createDraft.value;
          const plan = createChoicePlan.value;
          if (!plan || !plan.ok || typeof window === 'undefined' || !window.DND5E_LEVEL_RULES) return [];
          const L = window.DND5E_LEVEL_RULES;
          const cc = createClassChoicesData();
          try {
            const probe = { classes: [{ name_en: plan.className, level: 1, subclass: d.subclass || null }], abilities: d.abilities, abilityBonus: {} };
            const avail = L.spellsAvailableFor(probe, availableSpells.value || [], cc) || [];
            return avail.map(x => ({ name_en: x.name_en, name_zh: (x.spell && x.spell.name_zh) || x.name_en, level: Number(x.level) || 0 }));
          } catch (e) { return []; }
        });
        const createCantripPool = computed(() => createSpellPool.value.filter(s => s.level === 0));
        const createLevel1SpellPool = computed(() => createSpellPool.value.filter(s => s.level === 1));
        const createSpellGroupName = { cantrips: '戲法', known: '已知法術', prepared: '準備法術', spellbook: '法術書' };
        function createSpellCount(group) {
          const sp = createSpellStep.value;
          return sp ? (sp.counts[group] || 0) : 0;
        }
        function createSpellPicked(group) {
          return ((createDraft.value.spells || {})[group] || []).slice();
        }
        function createSpellToggle(group, nameEn, checked) {
          const d = createDraft.value;
          if (!d.spells) d.spells = { cantrips: [], known: [], prepared: [], spellbook: [] };
          const cur = (d.spells[group] || []).slice();
          const low = String(nameEn || '').toLowerCase();
          const i = cur.findIndex(x => String(x).toLowerCase() === low);
          if (checked === undefined) checked = i === -1;
          if (checked) {
            if (i === -1) {
              if (cur.length >= createSpellCount(group)) return;
              cur.push(nameEn);
            }
          } else if (i !== -1) cur.splice(i, 1);
          d.spells = Object.assign({}, d.spells, { [group]: cur });
          createSaveDraft();
        }
        function createSpellError(group) {
          const d = createDraft.value;
          if (!d.choicesAttempted) return '';
          const need = createSpellCount(group);
          if (!need) return '';
          const got = createSpellPicked(group).length;
          /* 準備法術／法術書：不強迫選，只在上限被超時提示（上限並由 toggle 限制） */
          if (group === 'prepared' || group === 'spellbook') return '';
          if (got < need) return '還需選 ' + (need - got) + ' 個' + (createSpellGroupName[group] || group) + '（應選 ' + need + '）。';
          if (got > need) return (createSpellGroupName[group] || group) + '已超過應選數量。';
          return '';
        }
        /* 子職業 1 級授予的法術（subclass_spell_grants；例：生命領域 1 級 always-prepared 祝福術、治療傷勢） */
        const createSubclassGrantSpells = computed(() => {
          const d = createDraft.value;
          const plan = createChoicePlan.value;
          if (!plan || !plan.ok || !d.subclass) return [];
          const cc = createClassChoicesData();
          const grants = ((cc && cc.subclass_spell_grants) || {})[plan.classKey] || {};
          let g = null;
          Object.keys(grants).forEach(k => { if (String(k).toLowerCase() === String(d.subclass).toLowerCase()) g = grants[k]; });
          if (!g) return [];
          const out = [];
          ['known', 'prepared', 'list'].forEach(group => {
            const byLv = g[group];
            if (!byLv || typeof byLv !== 'object') return;
            Object.keys(byLv).forEach(lvKey => {
              const lvNum = /^s(\d+)$/i.test(lvKey) ? Number(String(lvKey).slice(1)) : Number(lvKey);
              if (!(lvNum <= 1)) return;
              (byLv[lvKey] || []).forEach(n => { if (n && out.indexOf(n) === -1) out.push(n); });
            });
          });
          return out;
        });
        /* 自選語言（races.json 語言敘述說「一種你所選擇的語言」等時） */
        const createRaceLangInfo = computed(() => {
          if (!CW) return { fixed: [], selfPick: 0 };
          const subObj = createSelectedSubraceObj.value;
          return CW.raceLanguages(createSelectedRaceObj.value, subObj,
            { classes: coreRules.CLASSES, backgrounds: coreRules.BACKGROUNDS, races: dataState.races || [], skills: coreRules.SKILLS });
        });
        const createRaceLangFixed = computed(() => createRaceLangInfo.value.fixed || []);
        const createRaceLangSelfPick = computed(() => Number(createRaceLangInfo.value.selfPick) || 0);
        const createLangOptions = computed(() => {
          const base = (coreRules.COMMON_LANGUAGES || []).map(l => String(l));
          /* 已由種族固定給的語言不再列為自選 */
          const fixed = new Set(createRaceLangFixed.value.map(l => String(l)));
          return Array.from(new Set(base)).filter(l => !fixed.has(l));
        });
        function createLangToggle(name, checked) {
          const d = createDraft.value;
          const cur = (d.raceLanguages || []).slice();
          const i = cur.indexOf(name);
          if (checked === undefined) checked = i === -1;
          if (checked) { if (i === -1) { if (cur.length >= createRaceLangSelfPick.value) return; cur.push(name); } }
          else if (i !== -1) cur.splice(i, 1);
          d.raceLanguages = cur;
          createSaveDraft();
        }
        function createLangError() {
          const d = createDraft.value;
          if (!d.choicesAttempted) return '';
          const need = createRaceLangSelfPick.value;
          if (need > (d.raceLanguages || []).length) return '還需選 ' + (need - (d.raceLanguages || []).length) + ' 種自選語言。';
          return '';
        }
        /* 專業熟練預覽（總覽用；buildCharacter 也寫入相同資料） */
        const createProficiencyPreview = computed(() => {
          const def = createClassDef(createDraft.value.classKey);
          if (!CW || !def) return { armor: [], weapons: [], tools: [] };
          return CW.classProficiencies(def);
        });
        /* 法術／選項中文名顯示 */
        function createSpellNameZh(nameEn) {
          const hit = (createSpellPool.value || []).find(s => String(s.name_en).toLowerCase() === String(nameEn).toLowerCase());
          return hit ? (hit.name_zh || hit.name_en) : nameEn;
        }
        /* 草稿保存：把 classChoices 這層純物件送进去 */
        function createSaveChoices() { createSaveDraft(); }

        /* 關聯失效提示：改職業或背景時清掉與新選擇不相符的項目，並以文字說明不清儲存 */
        function createInvalidateChoices(reason) {
          const d = createDraft.value;
          const notes = [];
          if ((d.classSkills || []).length) { d.classSkills = []; notes.push('已選的職業技能'); }
          if ((d.expertise || []).length || ((d.classChoices || {}).expertise || []).length) { d.expertise = []; notes.push('已選的專精'); }
          if (Object.keys(d.classChoices || {}).length) { d.classChoices = {}; notes.push('已選的職業選項'); }
          if (d.subclass) { d.subclass = ''; notes.push('已選的子職業'); }
          const sp = d.spells || {};
          if (['cantrips', 'known', 'prepared', 'spellbook'].some(g => (sp[g] || []).length)) {
            d.spells = { cantrips: [], known: [], prepared: [], spellbook: [] };
            notes.push('已選的法術');
          }
          d.choicesErrors = {};
          d.choicesAttempted = false;
          d.choiceNotes = notes.length ? (reason + '：因職業改變，' + notes.join('、') + '已清空，請在「職業選擇」重新選擇。') : '';
        }
        /* 背景改變：背景技能變了，職業技能中與新背景重複的項目清掉（專精須具備之熟練也可能失效） */
        function createReconcileAfterBackground() {
          const d = createDraft.value;
          const bg = createBgSkillKeys();
          const notes = [];
          const before = (d.classSkills || []).slice();
          const kept = before.filter(s => bg.indexOf(CW ? CW.skillKey(s) : s) === -1);
          if (kept.length !== before.length) {
            notes.push('「' + before.filter(s => bg.indexOf(CW.skillKey(s)) !== -1).join('、') + '」現在已由背景提供，已從職業技能清空');
            d.classSkills = kept;
          }
          // 專精需以熟練技能為前提：若清掉後不再熟練 → 清專精
          const sheet = CW ? CW.skillsSheet({ background: d.background, customBackground: d.customBackground, backgroundSkillPicks: d.backgroundSkillPicks, classSkills: d.classSkills }, { classes: coreRules.CLASSES, backgrounds: coreRules.BACKGROUNDS, races: dataState.races || [], skills: coreRules.SKILLS }) : {};
          const exp = (((d.classChoices || {}).expertise || d.expertise || [])).slice();
          const expKept = exp.filter(n => n === '盜賊工具' || (sheet[CW.skillKey(n)] && sheet[CW.skillKey(n)].proficient));
          if (expKept.length !== exp.length) {
            notes.push('「' + exp.filter(n => expKept.indexOf(n) === -1).join('、') + '」不再熟練，已從專精清空');
            d.expertise = expKept.slice();
            d.classChoices = Object.assign({}, d.classChoices, { expertise: expKept.slice() });
          }
          // 選項中的技能類（knowledge_skills 等）若與新背景重複，也只清背景重複項目
          Object.keys(d.classChoices || {}).forEach(ck => {
            const vals = (d.classChoices[ck] || []).slice();
            const nv = vals.filter(n => bg.indexOf(CW ? CW.skillKey(n) : n) === -1);
            if (nv.length !== vals.length) { d.classChoices = Object.assign({}, d.classChoices, { [ck]: nv }); notes.push('「' + vals.filter(n => nv.indexOf(n) === -1).join('、') + '」已由新背景提供，已從選項清空'); }
          });
          d.choiceNotes = notes.length ? ('背景已改變：' + notes.join('；') + '。') : '';
        }

        /* 步驟 3：種族／子種族 */
        function createChooseRace(name) {
          const d = createDraft.value;
          d.race = name || '';
          if (d.subrace) {
            const menu = buildSubraceMenu(d.race);
            const keep = menu.some(o => sameSubraceOption(o.name, o.source, d.subrace) || o.name === d.subrace);
            if (!keep) d.subrace = '';
          }
          createSaveDraft();
        }
        function createChooseSubrace(idOrName) {
          const d = createDraft.value;
          const menu = buildSubraceMenu(d.race);
          if (!idOrName) { d.subrace = ''; createSaveDraft(); return; }
          const opt = menu.find(o => o.id && o.id === idOrName) || menu.find(o => o.name === idOrName) || menu.find(o => o.label === idOrName);
          if (!opt) return;
          // 沿用 subraceStoreLabel 的現有字串規則：同名有歧義才寫「名（來源）」
          const sameName = menu.filter(o => o.name === opt.name);
          d.subrace = sameName.length <= 1 ? opt.name : (opt.name + '（' + (opt.source || '—') + '）');
          createSaveDraft();
        }

        /* 步驟 4：能力值 */
        function createSetAbilityMode(mode) {
          const d = createDraft.value;
          const prev = d.abilityMode;
          d.abilityMode = mode;
          d.abilityErrors = {};
          if (mode === 'pointbuy') {
            const cur = d.abilities || {};
            const vals = Object.values(cur).map(Number);
            const valid = vals.length === 6 && vals.every(v => CW && CW.pointBuyCost(v) !== null);
            if (!valid) { d.abilities = { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }; }
          } else if (mode === 'array') {
            if (!Array.isArray(d.arrayPool) || d.arrayPool.length !== 6) d.arrayPool = [15, 14, 13, 12, 10, 8];
            if (CW && CW.validateAssignment(d.arrayPool, d.arrayAssign).ok) {
              d.abilities = Object.assign({}, d.arrayAssign);
            } else {
              d.arrayAssign = { str: '', dex: '', con: '', int: '', wis: '', cha: '' };
            }
          }
          createSaveDraft();
        }
        function createSetAbility(key, val) {
          const d = createDraft.value;
          if (!CW || CW.ABILITY_KEYS.indexOf(key) === -1) return;
          const n = val === '' || val === null ? '' : Number(val);
          d.abilities[key] = n;
          if (d.abilityMode !== 'manual') d.abilityMode = 'manual';
          if (d.abilityErrors && d.abilityErrors[key]) {
            const errs = CW.validateScores(d.abilities);
            const next = Object.assign({}, d.abilityErrors);
            if (errs[key]) next[key] = errs[key]; else delete next[key];
            d.abilityErrors = next;
          }
          createSaveDraft();
        }
        function createBlurAbility(key) {
          const d = createDraft.value;
          if (!CW) return;
          const errs = CW.validateScores(d.abilities);
          const next = Object.assign({}, d.abilityErrors);
          if (errs[key]) next[key] = errs[key]; else delete next[key];
          d.abilityErrors = next;
          createSaveDraft();
        }
        function createAbilityError(key) {
          const e = createDraft.value.abilityErrors || {};
          return e[key] || '';
        }
        function createValidateAllAbilities() {
          const d = createDraft.value;
          if (!CW) return false;
          if (d.abilityMode === 'manual') {
            const errs = CW.validateScores(d.abilities);
            d.abilityErrors = errs;
            return Object.keys(errs).length === 0;
          }
          d.abilityErrors = {};
          return createAbilityValid();
        }

        /* 27 點購點加減 */
        function createPointBuyStep(key, delta) {
          const d = createDraft.value;
          if (!CW || d.abilityMode !== 'pointbuy') return;
          if (!CW.canPointBuyStep(d.abilities, key, delta)) return;
          d.abilities[key] = Number(d.abilities[key]) + (delta > 0 ? 1 : -1);
          createSaveDraft();
        }
        function createPointBuyDisabled(key, delta) {
          const d = createDraft.value;
          if (!CW) return true;
          return !CW.canPointBuyStep(d.abilities, key, delta);
        }

        /* 標準陣列／擲骰：分配 */
        function createAssignPool(key, val) {
          const d = createDraft.value;
          if (!CW || CW.ABILITY_KEYS.indexOf(key) === -1) return;
          const v = val === '' || val === null ? '' : Number(val);
          if (d.abilityMode === 'array') {
            d.arrayAssign[key] = v;
            if (CW.validateAssignment(d.arrayPool, d.arrayAssign).ok) {
              d.abilities = { str: Number(d.arrayAssign.str), dex: Number(d.arrayAssign.dex), con: Number(d.arrayAssign.con), int: Number(d.arrayAssign.int), wis: Number(d.arrayAssign.wis), cha: Number(d.arrayAssign.cha) };
            }
          } else if (d.abilityMode === 'roll') {
            d.rollAssign[key] = v;
            if (CW.validateAssignment(d.rollPool, d.rollAssign).ok) {
              d.abilities = { str: Number(d.rollAssign.str), dex: Number(d.rollAssign.dex), con: Number(d.rollAssign.con), int: Number(d.rollAssign.int), wis: Number(d.rollAssign.wis), cha: Number(d.rollAssign.cha) };
            }
          }
          createSaveDraft();
        }
        function createPoolOptionLabel(p) {
          const v = (p && typeof p === 'object') ? p.total : p;
          return String(v);
        }
        function createPoolValue(p) {
          return (p && typeof p === 'object') ? p.total : p;
        }
        function createAssignModel() {
          const d = createDraft.value;
          return d.abilityMode === 'roll' ? d.rollAssign : (d.abilityMode === 'array' ? d.arrayAssign : {});
        }
        // 已分配數值用過的次數（用於停用選項表示「每個數只用一次」）
        function createPoolRemainingCount(val) {
          const d = createDraft.value;
          const pool = d.abilityMode === 'roll' ? d.rollPool : d.arrayPool;
          const assign = d.abilityMode === 'roll' ? d.rollAssign : d.arrayAssign;
          if (!Array.isArray(pool)) return 0;
          const total = pool.filter(p => Number(createPoolValue(p)) === Number(val)).length;
          const used = Object.keys(assign || {}).filter(k => assign[k] !== '' && assign[k] !== null && Number(assign[k]) === Number(val)).length;
          return total - used;
        }

        /* 隨機擲骰 */
        function createRollAbilities() {
          const d = createDraft.value;
          if (!CW) return;
          d.rollPool = CW.rollAbilitySet(Math.random).map(r => r.total);
          d.rollAssign = { str: '', dex: '', con: '', int: '', wis: '', cha: '' };
          createSaveDraft();
        }
        function createRerollAbilities() {
          const ok = typeof confirm === 'function' ? confirm('重擲會清空已分配的六項能力值，確定要重擲嗎？') : true;
          if (!ok) return;
          createRollAbilities();
        }

        /* 步驟 5：名稱與陣營 */
        function createSetName(v) { createDraft.value.name = v || ''; createSaveDraft(); }
        function createSetAlignment(v) { createDraft.value.alignment = v || ''; createSaveDraft(); }
        const createCanSubmit = computed(() => {
          const d = createDraft.value;
          return !!(d && String(d.name || '').trim() && createStepComplete(1) && createStepComplete(2) && createStepComplete(3) && createStepComplete(4) && createStepComplete(5));
        });

        /* buildCharacter 需要的選項物件（與 createSubmit / 預覽共用） */
        function createBuildOptions() {
          const d = createDraft.value;
          const spellIdx = {};
          (availableSpells.value || []).forEach(s => { const n = s && s.name_en; if (n) spellIdx[n] = s; });
          const cls = pickClassData(d.classKey);
          return {
            name: d.name, classKey: d.classKey, background: d.background, customBackground: d.customBackground, backgroundSkillPicks: (d.backgroundSkillPicks || []).slice(),
            race: d.race, subrace: d.subrace, abilities: d.abilities, alignment: d.alignment, abilityMode: d.abilityMode,
            classSkills: (d.classSkills || []).slice(), expertise: (d.expertise && d.expertise.length ? d.expertise.concat((d.classChoices || {}).expertise || []) : ((d.classChoices || {}).expertise || [])).slice(),
            classChoices: d.classChoices || {}, subclass: d.subclass || '',
            spells: d.spells || { cantrips: [], known: [], prepared: [], spellbook: [] },
            subclassGrantSpells: createSubclassGrantSpells.value,
            raceLanguages: d.raceLanguages || [], classChoicesData: createClassChoicesData(), _spellIndex: spellIdx
          };
        }
        function pickClassData(key) {
          return (coreRules.CLASSES || []).find(c => String(c.name_en || '').toLowerCase() === String(key || '').toLowerCase()) || null;
        }

        /* 建立角色：沿用 createNewChar 的存檔路徑（chars.push → selectedCharId → switchView('characters')） */
        function createSubmit() {
          if (!CW || !createCanSubmit.value) return false;
          const res = CW.buildCharacter(createBuildOptions(),
            { classes: coreRules.CLASSES, backgrounds: coreRules.BACKGROUNDS, races: dataState.races || [], skills: coreRules.SKILLS });
          if (!res || !res.ok) { return false; }
          const newChar = res.character;
          chars.value.push(newChar);
          selectedCharId.value = newChar.id;
          createClearDraftStorage();
          createDraft.value = createBlankDraft();
          switchView('characters');
          return true;
        }

        /* 總覽：HP 預覽值 */
        const createHpPreview = computed(() => {
          const d = createDraft.value;
          const def = createClassDef(d.classKey);
          if (!def || !CW) return 0;
          const hd = CW.hitDieMax(def);
          const conTotal = (Number(d.abilities && d.abilities.con) || 10) + (createRaceBonus().con || 0);
          return Math.max(1, hd + CW.abilityMod(conTotal));
        });
        function createPreviewChar() {
          const d = createDraft.value;
          if (!CW) return null;
          const res = CW.buildCharacter(Object.assign(createBuildOptions(), { name: d.name || '預覽' }),
            { classes: coreRules.CLASSES, backgrounds: coreRules.BACKGROUNDS, races: dataState.races || [], skills: coreRules.SKILLS });
          return res && res.ok ? res.character : null;
        }

        /* 精靈模板用的顯示小幫手 */
        const ABILITY_ZH_CREATE = { str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '感知', cha: '魅力' };
        function createAbilityModText(key) {
          const m = (CW ? CW.abilityMod(createAbilityTotal(key)) : 0);
          return (m >= 0 ? '+' : '') + m;
        }
        function createAbilityBase(key) {
          const v = Number(createDraft.value.abilities && createDraft.value.abilities[key]);
          return isFinite(v) ? v : 0;
        }
        const createRaceBonusText = computed(() => {
          const b = createRaceBonus();
          const parts = Object.keys(b).filter(k => b[k]).map(k => (ABILITY_ZH_CREATE[k] || k) + ' ' + (b[k] > 0 ? '+' : '') + b[k]);
          return parts.length ? parts.join('、') : '無固定加值';
        });

        const tablePlay = computed(() => {
          const ch = selectedChar.value;
          if (!ch) return { attacks: [], extras: [], features: [] };
          const items = dataState.items || [];
          const norm = (v) => String(v || '').trim().toLowerCase();
          const attacks = [];
          (ch.inventory || []).filter(i => i && i.equipped).forEach(inv => {
            const lib = items.find(it => it && (norm(it.name_zh) === norm(inv.name) || norm(it.name_en) === norm(inv.name) || norm(it.name_zh) === norm(inv.name_zh))) || inv;
            const dmg = (lib.damage && lib.damage[0]) || null;
            const cat = String(lib.category || inv.category || '');
            const props = [].concat(lib.properties || []);
            const isWeapon = String(lib.type || inv.type || '') === 'weapon' || /\u6b66\u5668/.test(cat) || !!dmg;
            if (!isWeapon || !dmg || !dmg.dice) return;
            const finesse = props.some(p => /\u9748\u5de7|finesse/i.test(String(p)));
            const ranged = /\u9060\u7a0b/.test(cat) || props.some(p => /\u5f48\u85e5|ammunition/i.test(String(p)));
            const strM = abilityMod(abilityTotal('str'));
            const dexM = abilityMod(abilityTotal('dex'));
            let ability = '\u529b\u91cf';
            let ab = strM;
            if (ranged && !finesse) { ability = '\u654f\u6377'; ab = dexM; }
            else if (finesse && dexM >= strM) { ability = '\u654f\u6377'; ab = dexM; }
            attacks.push({
              name: inv.name || lib.name_zh || lib.name_en,
              hit: fmtMod(ab + profBonus.value),
              damage: dmg.dice + (ab ? fmtMod(ab) : ''),
              note: ability + ' ' + fmtMod(ab) + ' + \u719f\u7df4 ' + fmtMod(profBonus.value)
            });
          });
          const extras = [];
          let rogueLv = 0;
          (ch.classes || []).forEach(c => {
            const blob = [c && c.name_en, c && c.name, c && c.name_zh].join(' ').toLowerCase();
            if (blob.includes('rogue') || blob.includes('\u76dc\u8cca')) rogueLv += Number(c.level || 0);
          });
          if (rogueLv > 0) extras.push({ name: '\u5077\u8972', dice: Math.ceil(rogueLv / 2) + 'd6', note: '\u76dc\u8cca ' + rogueLv + ' \u7d1a\uff1b\u547d\u4e2d\u4e14\u7b26\u5408\u5077\u8972\u6642\u52a0\u5728\u50b7\u5bb3\u4e0a' });
          const features = [];
          const tl = levelTimeline.value;
          ((tl && tl.classes) || []).forEach(c => {
            (c.rows || []).forEach(r => {
              (r.features || []).forEach(f => {
                if (f && f.name) features.push({ name: f.name, desc: f.desc || '', cls: c.labelZh, level: r.level });
              });
            });
          });
          return { attacks, extras, features };
        });

        return {
          /* B 期升級精靈 */
          levelupData, levelupOpen, levelupStep, levelupError, levelupResult,
          levelupBtnEnabled, levelupCanCommit, levelupSummary, levelupSelCharId,
          levelupAsiA, levelupAsiB, levelupAsiMode, levelupAsiFeat, levelupPartial, levelupHasPick, levelupToggleChoice, levelupToggleSpell, levelupSpellFull, levelupSpellBlocked, levelupSpellOff, levelupSchoolZh, levelupOffPicked, levelupRetryLoad,
          openLevelupWizard, cancelLevelup, levelupChooseClass, levelupChooseSubclass,
          levelupApplyAsi, levelupNext, levelupPrev, commitLevelup,
          levelupClassName, levelupClassLevel, levelupOptionLabel, levelupAsiText,
          levelupHpInput, levelupHpGain, levelupHpSet, levelupHpAverage, levelupHpHint,
          levelupNextLevel, levelupPageStartLabel, levelupPageShow, levelupIsDmWorld, levelupPageEnabled, levelupGoToPage,
          levelupAbilityDefs, levelupFeatOptions, levelupClasses, levelupSpellGroups,
          /* C 期等級紀錄 */
          levelHistory, levelHistoryOpen: _levelHistoryToggle, levelHistoryReadOnly, levelHistoryClasses, levelHistoryActive,
          levelHistoryTab, levelHistoryEditLevel, levelHistoryCancelEdit, levelHistoryResetEdit, levelHistoryClearChoice, levelHistorySave, levelHistoryConfirmAffected,
          levelHistoryToggleChoice, levelHistoryHasChoice, levelHistoryToggleSpell, levelHistoryAbilityText,
          levelHistoryOptionLabel, levelHistoryErrorText, levelHistoryEditInfo, levelHistorySubclassHelp, levelHistoryFeatHelp,
          levelTimelineRows: levelTimelineRows, levelTimelineData: levelTimeline, levelTimelineClasses: levelTimeline,
          levelHistoryEntryChoices, levelHistoryChoiceLabel,
          /* PR-Local-2/3 新增暴露 */
          connectedWorldId,
          diceState,
          rollExpr,
          rollQuick,
          rollCustom,
          setDiceMode,
          canApplyHp,
          applyHp,
          applyHpFromDice,
          applyHpManual,
          /* ⚡ 職業資源與技能整合 */
          syncClassResources,
          preparedSpellNote,
          nudgeResource,
          rollResourceDice,
          restResetResources,
          isAddingResource,
          customResourceForm,
          addCustomResource,
          removeResource,
          getResourceBadge,
          getResetLabel,
          familiarImportCtx,
          familiarPresetGroups,
          familiarImport,
          openFamiliarPresetPicker,
          closeFamiliarPresetPicker,
          askImportFamiliarPreset,
          confirmImportFamiliarPreset,
          room,
          authState,
          signInGoogleUI,
          signOutUI,
          cloudState,
          backupToCloudUI,
          restoreFromCloudUI,
          conflictDiff,
          addRequestForm,
          submitAddRequest,
          joinRoom,
          leaveRoom,
resolveConflict,
sendRoomRequest,
          sortedMessages: Vue.computed(() => room.messages.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0))),
          deleteCharacter,
          removeCurrentWorldRecord,
          isDmWorldObj,
          isMenuOpen,
          isGlobalSwitcherOpen,
          switcherStep,
          switcherTempCharId,
          switcherTempChar,
          openGlobalSwitcher,
          selectSwitcherChar,
          confirmSwitcherWorld,
          createNewWorld,
          createNewChar: () => {
            console.log("createNewChar clicked");
            const newChar = {
              id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2,7),
              name: '新冒險者',
              race: '',
              alignment: '',
              classes: [],
              abilities: { str:10, dex:10, con:10, int:10, wis:10, cha:10 },
              abilityBonus: { str:0, dex:0, con:0, int:0, wis:0, cha:0 },
              hp: { current:10, max:10, temp:0 },
              ac: 10,
              initiative: 0,
              inventory: [],
              spellbook: [],
              spellSlots: Array.from({length:9}, (_,i)=>({ level:i+1, max:0, used:0 })),
              familiars: [],
              skills: {},
              profSaves: {},
              worldProgress: {}
            };
            chars.value.push(newChar);
            selectedCharId.value = newChar.id;
            switchView('characters');
          },
          currentView,
          viewTitle,
          switchView,
          openSessionSection,

          /* U3 建角精靈 */
          CREATE_STEPS, createDraft, createStepEl, createClassDef, createClassSavesText, createClassPrimaryText,
          createSelectedRaceObj, createSubraceMenu, createSelectedSubraceObj, createRaceBonus, createRaceHasChoose,
          createAbilityTotal, createStepComplete, createStepLabel, createAbilityValid, createAbilityRemaining, createCanNext,
          createSelectedBg, createBgSkills, createCanSubmit, createHpPreview,
          openCreateWizard, createResumeDraft, createDiscardDraft, createGoStep, createNext, createPrev,
          createChooseClass, createChooseBackground, createSetCustomBackground, createToggleBgPick, createBgPickOptions, createChooseRace, createChooseSubrace,
          createSetAbilityMode, createSetAbility, createBlurAbility, createAbilityError, createValidateAllAbilities,
          createPointBuyStep, createPointBuyDisabled, createAssignPool, createAssignModel, createPoolOptionLabel, createPoolValue, createPoolRemainingCount,
          createRollAbilities, createRerollAbilities, createSetName, createSetAlignment, createSubmit, createPreviewChar,
          ABILITY_ZH: ABILITY_ZH_CREATE, createAbilityModText, createAbilityBase, createRaceBonusText,
          /* U3.1 第 6 步：職業選擇 */
          createSkillPool, createSkillCount, createSkillRemaining, createSkillError, createSkillToggle, createSkillChecked, createSkillDisabled,
          createChoicePlan, createChoiceSteps, createNeedsSubclass, createSubclassList, createSubclassChosenLabel,
          createChoiceOptions, createChoiceLabel, createChoicePicked, createChoiceCount, createChoiceToggle, createChoiceFreeText, createChoiceCountLabel,
          createChoiceErrorFor, createChoiceErrorId, createChoicesValid, createChooseSubclass,
          createSpellStep, createSpellPool, createCantripPool, createLevel1SpellPool, createSpellCount, createSpellPicked,
          createSpellToggle, createSpellError, createSpellErrorId, createSpellNameZh, createSpellGroupName, createSubclassGrantSpells,
          createRaceLangInfo, createRaceLangFixed, createRaceLangSelfPick, createLangOptions, createLangToggle, createLangError,
          createProficiencyPreview, createInvalidateChoices, createReconcileAfterBackground, createSaveChoices,
          createBgSkillKeys,

          worlds,
          selectedWorldObj,
          activeRuleVersion,
          ruleVersionLabel,
          RULE_VERSIONS,
          LOCAL_WORLD_ID: DEFAULT_WORLD_ID,
          sessionMode,
          sessionModeBadge,
          chars,
          stats,
          selectedCharId,
          selectedChar,
          activeWorldProgress,
          selectedWorldKey,
          CLASSES: Vue.computed(() => coreRules.CLASSES),
          SKILLS: Vue.computed(() => coreRules.SKILLS),
          CONDITIONS: Vue.computed(() => coreRules.CONDITIONS),
          COMMON_LANGUAGES: Vue.computed(() => coreRules.COMMON_LANGUAGES),
          ARMOR_OPTIONS: Vue.computed(() => coreRules.ARMOR_OPTIONS),
          WEAPON_OPTIONS: Vue.computed(() => coreRules.WEAPON_OPTIONS),
          TOOL_OPTIONS: Vue.computed(() => coreRules.TOOL_OPTIONS),
          RACES: Vue.computed(() => coreRules.RACES),
          ALIGNMENTS: Vue.computed(() => coreRules.ALIGNMENTS),
          BACKGROUNDS: Vue.computed(() => coreRules.BACKGROUNDS),
          activeModule,
          onAvatarPick,
          isEditMode, isWorldEditMode, worldEditTemp, activeRecordTab, newRecordText, recordTabs, startWorldEdit, saveWorldEdit, addWorldRecord, removeWorldRecord, availableSpells,
          newSpellQuery,
          spellFilterLevel,
          spellFilterClass,
          spellClassFilterLabel,
          filteredAvailableSpells,
          sortedSpellbook,
          isSpellInBook,
          customSpell,
          availableItems,
          itemSearch,
          filteredAvailableItems,
          customItem,
          // ===== 內容來源設定（設定頁） =====
          settings,
          sourceGroups,
          enabledCount,
          totalSourceCount,
          sourceCountsText,
          sourceLabelOf,
          isSourceEnabled, raceOptions,
          exportData,
          importData,
          toggleSource,
          selectAllSources,
          groupAllEnabled,
          toggleGroup,
          addItem: (it) => {
            if(!selectedChar.value.inventory) selectedChar.value.inventory = [];
            
            // Fix: Find existing item and increment qty to prevent "missing/reduced quantities" feeling
            let existingItem = selectedChar.value.inventory.find(x => x.name === (it?.name_zh || it?.name_en || it?.name));
            if (existingItem) {
              existingItem.qty = (existingItem.qty || 1) + 1;
              return;
            }

            // Fix: Extract description properly from entries_zh array
            let itemDesc = '';
            if (Array.isArray(it.entries_zh)) itemDesc = it.entries_zh.join('\n');
            else if (Array.isArray(it.entries)) itemDesc = it.entries.join('\n');
            else itemDesc = it.desc || '';

            selectedChar.value.inventory.push({ 
              name: it?.name_zh || it?.name_en || it?.name, 
              qty: 1, 
              desc: itemDesc,
              category: it?.type || it?.category || '',
              equipped: false,
              id: Date.now() + Math.random()
            });
          },
          addCustomItem: () => {
            if(!selectedChar.value.inventory) selectedChar.value.inventory = [];
            if(customItem.value.name) {
              selectedChar.value.inventory.push({ 
                name: customItem.value.name, 
                qty: customItem.value.qty || 1, 
                desc: customItem.value.desc || '',
                equipped: false,
                id: Date.now() + Math.random()
              });
              customItem.value.name = '';
              customItem.value.qty = 1;
              customItem.value.desc = '';
            }
          },
          equippedItems: Vue.computed(() => (selectedChar.value?.inventory || []).filter(i => i.equipped)),
          backpackItems: Vue.computed(() => (selectedChar.value?.inventory || []).filter(i => !i.equipped)),
          clickSpellSlot: (slot, i) => {
            if (slot.used === i) slot.used = i - 1;
            else slot.used = i;
          },
          toggleEquip: (item) => {
            if (item) item.equipped = !item.equipped;
            
            // 清理上一版殘留的髒數據 (防呆還原)
            const char = selectedChar.value;
            if (item._appliedStats && char && char.abilityBonus) {
              for (let k in item._appliedStats) { char.abilityBonus[k] -= item._appliedStats[k]; }
              delete item._appliedStats;
            }

            let text = String(item?.name || '') + ' ' + String(item?.desc || '');
            let acMatch = text.match(/AC\s*\+(\d+)/i) || text.match(/防禦等級.*?\+(\d+)/);
            let saveMatch = text.match(/豁免.*?\+(\d+)/);

            if (acMatch || saveMatch) {
              alert(`【裝備狀態切換】\n\n您${item?.equipped ? '裝備' : '卸下'}了「${item?.name}」\n` + 
                    (acMatch ? `\n• 防禦等級 (AC) ${item?.equipped ? '+' : '-'}${acMatch[1]}` : '') +
                    (saveMatch ? `\n• 豁免檢定 ${item?.equipped ? '+' : '-'}${saveMatch[1]}` : '') +
                    `\n\n(註：能力值已由系統【即時動態運算】，但 AC 與豁免目前請於戰鬥時自行加減！)`);
            }
          },
          removeItem: (idx) => { selectedChar.value.inventory.splice(idx, 1); },
          addSpell: (sp) => { if(!selectedChar.value.spellbook) selectedChar.value.spellbook = []; selectedChar.value.spellbook.push({ id: sp.id || Date.now(), name: sp?.name_zh || sp?.name_en || sp?.name, level: sp?.level, desc: (
  [
    sp.school ? `學派: ${sp.school}` : null,
    sp.time && sp.time.length ? `施法時間: ${sp.time.map(t => t.number + ' ' + t.unit).join(', ')}` : null,
    sp.range && sp.range.distance ? `射程: ${sp.range.distance.amount || ''} ${sp.range.distance.type || ''}` : null,
    sp.components ? `成分: ${Object.keys(sp.components).filter(k=>sp.components[k]).join(', ').toUpperCase()}` : null,
    sp.duration && sp.duration.length ? `持續: ${sp.duration.map(d => d.type === 'instant' ? '瞬間' : (d.duration ? d.duration.amount + ' ' + d.duration.type : d.type)).join(', ')}` : null,
    sp.ritual ? '【儀式】' : null
  ].filter(Boolean).join(' | ') + 
  '\n\n' +
  (Array.isArray(sp.entries_zh) ? sp.entries_zh.join('\n') : (Array.isArray(sp.entries) ? sp.entries.join('\n') : (sp.desc_zh || sp.desc_en || sp.desc || '')))
).trim(), custom: false }); },
          addCustomSpell: () => { if(!selectedChar.value.spellbook) selectedChar.value.spellbook = []; if(customSpell.value.name) { selectedChar.value.spellbook.push({ id: Date.now(), name: customSpell.value.name, level: customSpell.value.level, desc: customSpell.value.desc || '', custom: true }); customSpell.value.name = ''; customSpell.value.desc = ''; } },
          removeSpell: (idx) => { selectedChar.value.spellbook.splice(idx, 1); },
          computedAC,
          acFormula,
          abilityTotal,
          abilityMod,
          fmtMod,
          abilityDefs,
          profBonus,
          skillValue,
          /* 出團作戰台 */
          charTotalLevel,
          charClassSummary,
          charInitiative,
          charPassivePerception,
          charHpPct,
          activeConditionsList,
          sessionContext,
          nudgeHp,
          toggleInspiration,
          toggleConcentration,
          cycleExhaustion,
          isConditionOn,
          toggleCondition,
          skillAttr,
          skillAttrZh,
          skillDesc, spellSummary, spellEffect, tablePlay,
          SAVE_LIST,
          saveValue,
          rogueLevel,
          hasRogueToolProfFromClass,
          rogueEffectiveTools,
          rogueExpertisePicks,
          isRogueToolName,
          buildSubraceMenu,
          sameSubraceOption,
          subraceStoreLabel,
          selectedSubraceOption,
          currentSubraceEntry,
          raceDisplay,
          setRace,
          pickSubrace,
          pickSubraceOption,
          clearSubrace,
          subraceSourceZh,
          isDMWorld,
          requestDMApproval,
          subclassDef: (cl) => {
            const cat = subclassCatalog(cl);
            if (!cat.list.length) return null;
            return { label: cat.label, level: cat.level, list: cat.list };
          },
          classSubclassEn,
          setClassSubclass,
          selectedSubclassDesc: (cl) => {
            const name = classSubclassEn(cl);
            if (!name) return "";
            const sc = subclassCatalog(cl).list.find(x => x?.name_en === name);
            return sc ? ((sc.name_zh || sc.name_en) + (sc.desc_zh ? "：" + sc.desc_zh : "")) : "";
          },
          getClassName: (cl) => {
            const def = (coreRules.CLASSES || []).find(k => k.name_en === (cl?.name_en || cl?.name));
            return def ? def?.name_zh : (cl?.name_en || cl?.name);
          },
          getSubclassName: (cl) => {
            const name = classSubclassEn(cl);
            if (!name) return "";
            const sc = subclassCatalog(cl).list.find(x => x?.name_en === name);
            return sc ? (sc.name_zh || sc.name_en) : name;
          },
          featOpen,
          toggleFeat: (idx) => { featOpen.value[idx] = !featOpen.value[idx]; },
          /* 專長 / 強化（feat & ASI）*/
          availableFeats,
          featSearch,
          featAsi,
          customFeat,
          charFeats,
          asiEarned,
          featsRemaining,
          filteredAvailableFeats,
          isFeatOwned,
          abilityZh,
          addFeat,
          addCustomFeat,
          applyASI,
          removeFeatEntry,
          descOpen,
          toggleDesc,
          needsExpand,
          hasStatEffect,
          classFeaturesFor: (cl) => {
            const def = coreRules.CLASSES.find(k => k.name_en === (cl?.name_en || cl?.name));
            const lv = Number(cl.level) || 0;
            if(!def || !def.features) return [];
            return def.features.filter(f => !f.level || f.level <= lv);
          },
          subclassFeaturesFor: (cl) => {
            const lv = Number(cl.level) || 0;
            const name = classSubclassEn(cl);
            if (!name) return [];
            const sc = subclassCatalog(cl).list.find(x => x?.name_en === name);
            if(!sc || !sc.features) return [];
            return sc.features.filter(f => !f.level || f.level <= lv);
          }
        };
      }
    });

    
    app.config.errorHandler = (err, vm, info) => {
      console.error('VUE GLOBAL ERROR:', err, info);
      document.body.innerHTML = '<div style="color:red;font-size:20px;padding:20px;"><h1>VUE ERROR</h1><pre>' + err.stack + '</pre><p>Info: ' + info + '</p></div>';
    };

    if (window.PlushUI) window.PlushUI.install(app);
    const __vmInstance = app.mount('#app');
    // 暴露根實例供測試（jsdom）與 debug 使用；不影響正式行為。
    if (typeof window !== 'undefined') { try { window.__vm = __vmInstance; } catch (e) {} }

    /* ===== 挂載完成：淡出開場 Loading Screen ===== */
    (function () {
      const boot = document.getElementById('app-boot');
      if (!boot) return;
      const hide = () => {
        boot.classList.add('boot-hide');
        setTimeout(() => { boot.remove(); }, 400);
      };
      // 至少顯示一瞬間，避免閃一下就消失
      setTimeout(hide, 300);
    })();

    /* ===== PWA：註册 Service Worker ===== */
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js").catch(() => {});
      });
    }
