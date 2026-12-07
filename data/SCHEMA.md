# DnD 5E PWA — 離線資料 Schema 說明

本目錄存放角色卡 PWA 的繁體中文離線結構化資料（`data/*.json`）。
後續 `spells.json` / `items.json` 等請對齊此處的通用約定。

## 通用約定（所有資料檔共用）

- 編碼：UTF-8，無 BOM。
- 頂層為物件：`{ "_meta": {...}, "<集合名>": [...] }`。
- `_meta` 欄位：
  - `schema`：資料類型識別字串（如 `dnd5e-pwa/races`）。
  - `version`：整數，schema 版本。
  - `generated`：產生日期 `YYYY-MM-DD`。
  - `source_url`：實際資料來源 URL。
  - `note`：來源/用途備註。
  - `counts`：各集合筆數統計。
- `id`：每筆唯一字串 slug（小寫、英文名+來源書代碼，衝突時加 `-2`、`-3`）。同檔內全域唯一（種族與副種族共用同一命名空間）。
- 屬性代碼一律使用：`str`/`dex`/`con`/`int`/`wis`/`cha`。
- 來源書代碼沿用 5etools 縮寫（PHB、VGM、MTF、DMG、EEPC、GGR、TTP、OGA、UA*、PS* 等）。
- 文字欄位中的 5etools 標記（`{@spell ...}`、`{@item 名稱|phb}`、`{@skill ...}` 等）已清除，只保留可讀文字。

## races.json

來源：`https://5etools.wayneh.tw/data/races.json`（5etools 繁中鏡像）。

頂層：`{ "_meta": {...}, "races": [ Race, ... ] }`

### Race 物件

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | string | 唯一 slug，例：`tabaxi-vgm` |
| `name_zh` | string | 中文名，例：`斑貓人` |
| `name_en` | string | 英文名，例：`Tabaxi`（資料源未翻譯者，與 `name_zh` 相同） |
| `source` | string\|null | 來源書代碼，例：`VGM` |
| `page` | number\|null | 頁碼 |
| `size` | string\|null | 體型代碼：`T`小/`S`小型/`M`中型/`L`大型/`H`巨型（5e 慣例 `M`=Medium、`S`=Small） |
| `speed` | number \| object \| string \| null | 速度。可能為數字（呎）、物件 `{walk,fly,swim,climb}`、或字串 `"Varies"` |
| `abilityBonus` | object | 固定屬性加值，僅含有值的鍵，例：`{"dex":2,"cha":1}`。無加值為 `{}` |
| `abilityChoose` | array | (選用) 玩家可選的屬性加值，格式 `[{from:[...], count:N, amount?:N}]` |
| `darkvision` | number | (選用) 黑暗視覺呎數 |
| `traits_zh` | array | 特性摘要，`[{name_zh, desc_zh}]` |
| `subraces` | array | (選用) 副種族陣列，見下 |

### Subrace 物件（`subraces[]`）

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | string | 唯一 slug，例：`drow-phb` |
| `name_zh` | string\|null | 中文名，例：`卓爾` |
| `name_en` | string\|null | 英文名，例：`Drow` |
| `source` | string\|null | 來源書（缺省時繼承母種族） |
| `abilityBonus` | object | 副種族額外屬性加值（與母種族疊加） |
| `abilityChoose` | array | (選用) 同上 |
| `darkvision` | number | (選用) |
| `speed` | number\|object\|string | (選用) 覆寫/補充速度 |
| `traits_zh` | array | `[{name_zh, desc_zh}]` |

### 使用注意

- 角色實際屬性加值 = 母種族 `abilityBonus` + 所選 `subrace.abilityBonus`（再加上 `abilityChoose` 玩家選擇）。
- 同名種族可能跨多本書出現（如 Aarakocra 同時在 EEPC 與 DMG），以 `id`（含來源）區分。
- `traits_zh[].name_zh` 含「年齡/陣營/體型/語言」等敘述性條目；UI 若只想顯示機制特性，可自行過濾這些通用條目。

## spells.json

來源：`https://5etools.wayneh.tw/data/spells/index.json`（5etools 繁中鏡像）所指向之分冊 JSON 彙整。

實際使用的端點：

- `spells/index.json`（分冊索引）
- `spells/spells-phb.json`、`spells-xge.json`、`spells-scag.json`、`spells-ggr.json`、`spells-llk.json`、`spells-stream.json`、`spells-ua-ar.json`、`spells-ua-mm.json`、`spells-ua-ss.json`、`spells-ua-tobm.json`

頂層：`{ "_meta": {...}, "spells": [ Spell, ... ] }`

`_meta` 除通用欄位外另含：

| 欄位 | 說明 |
|------|------|
| `source_files` | 實際彙整的分冊檔名清單 |
| `source_book_counts` | 各來源書法術筆數 |
| `untranslated_estimate` | 估計未提供繁中譯名的筆數（多為 UA/Stream 試行內容） |

法術依 `level` 升冪、再依 `name_en` 排序。

### Spell 物件

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | string | 唯一 slug，英文名+來源書，例：`fireball-phb` |
| `name_zh` | string | 中文名，例：`火球術`（資料源未翻譯者與 `name_en` 相同） |
| `name_en` | string | 英文名，例：`Fireball` |
| `source` | string\|null | 來源書代碼，例：`PHB`、`XGE`、`SCAG`、`GGR`、`LLK`、`Stream`、`UA*` |
| `page` | number\|null | 頁碼 |
| `level` | number | 法術環級，`0` 表戲法（cantrip） |
| `school` | string | 學派代碼：`A`塑能/`C`咒法/`D`預言/`E`惑控/`I`幻術/`N`死靈/`T`變化/`V`防護/`P`（少見） |
| `ritual` | boolean | 是否可作為儀式施放（來自原始 `meta.ritual`） |
| `time` | array | 施法時間，`[{number, unit}]`；`unit`：`action`/`bonus`/`reaction`/`minute`/`hour`。reaction 條目可能含 `condition`（觸發條件，已轉純文字） |
| `range` | object\|null | 射程。`{type, distance?:{type, amount}}`；`type`：`point`/`self`/`touch`/`radius`/`sphere`/`cone`/`line`/`cube`/`hemisphere`/`special`；`distance.type`：`feet`/`miles`/`self`/`touch`/`sight`/`unlimited` 等 |
| `components` | object | 法術成分，僅含有值的鍵：`v`(true)、`s`(true)、`m`(string 材料描述 或 true)、`r`(true，少見) |
| `duration` | array | 持續時間，`[{type, ...}]`；`type`：`instant`/`timed`/`permanent`/`special`。`timed` 含 `duration:{type,amount}` 與可能的 `concentration:true` |
| `classes` | array | 可學此法術的職業英文名（取自 `classes.fromClassList`，去重），例：`["Sorcerer","Wizard"]` |
| `entries_zh` | array<string> | 法術描述純文字段落。清單以 `• ` 前綴；表格以 `【標題】`+ `\| ` 分隔列呈現 |
| `entries_higher_level_zh` | array<string> | (選用) 升環效果描述純文字 |
| `damage_types` | array<string> | (選用) 造成的傷害類型（英文，如 `fire`、`acid`），供篩選 |
| `saving_throw` | array<string> | (選用) 對應豁免屬性（英文，如 `dexterity`） |
| `conditions` | array<string> | (選用) 施加的狀態（英文，如 `prone`、`frightened`） |
| `spell_attack` | array<string> | (選用) 法術攻擊類型（`M` 近戰 / `R` 遠程） |

### 使用注意

- 5etools 標記（`@damage 8d6`、`@dice 1d20`、`@condition`、`@spell`、`@creature` 等）皆已轉為可讀純文字；`@chance N` 轉為 `N%`，參照類標記取其顯示名稱。
- 共 505 筆法術。其中約 40 筆（UA / Stream 試行內容）資料源未提供繁中譯名，`name_zh` 沿用英文，且部分描述亦為英文——屬灰色／試行資料，UI 可考慮以 `source` 過濾。
- 部分非核心分冊（GGR/LLK/SCAG/Stream/UA*）僅收錄少量法術，屬該書新增法術；核心戲法與法術主要來自 PHB（361）與 XGE（95）。

## items.json

來源：5etools 繁中鏡像 `https://5etools.wayneh.tw/data/` 之三個端點彙整：

- `basicitems.json` → `basicitem`（81 筆基礎武器/護甲/彈藥/法器/部分工具）＋ `itemProperty`/`itemType` 參照表（用於翻譯屬性/類型代碼，未直接輸出）。
- `items.json` → `item`（1034 筆魔法物品、冒險裝備、工具、坐騎、載具、財寶等）＋ `itemGroup`（26 筆物品集合）。
- `magicvariants.json` → `variant`（80 筆魔法變體模板，如「精金武器」「+1 護甲」類）。

頂層：`{ "_meta": {...}, "items": [ Item, ... ] }`，共 1221 筆。依 `type`（粗分類）再依 `name_en` 排序。

`_meta` 除通用欄位外另含：

| 欄位 | 說明 |
|------|------|
| `source_files` | 實際彙整的端點檔名清單 |
| `counts_by_type` | 各 `type` 粗分類筆數 |
| `counts_by_source` | 各來源書筆數 |
| `magic_item_estimate` | 具稀有度（非 None）之魔法物品估計筆數（約 732） |
| `untranslated_estimate` | `name_zh` 仍為英文（資料源未譯）之估計筆數（約 303） |

### Item 物件

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | string | 唯一 slug，英文名+來源書，例：`longsword-phb` |
| `name_zh` | string | 中文名（資料源未譯者與 `name_en` 相同） |
| `name_en` | string | 英文名 |
| `source` | string\|null | 來源書代碼（PHB、DMG、XGE、GGR、PSX…） |
| `page` | number\|null | 頁碼 |
| `type` | string | 粗分類：`weapon`/`ammunition`/`armor`/`shield`/`potion`/`scroll`/`ring`/`rod`/`wand`/`focus`/`tool`/`mount`/`vehicle`/`tack`/`treasure`/`wondrous`/`gear`/`explosive`/`eldritch-machine`/`group`/`variant`/`other` |
| `category` | string\|null | 較細的中文類別，例：`軍用近戰武器`、`重型護甲`、`魔法變體模板` |
| `rarity` | string\|null | 稀有度（英文正規化）：`common`/`uncommon`/`rare`/`very rare`/`legendary`/`artifact`/`unknown`；非魔法物品為 `null` |
| `requires_attunement` | boolean | 是否需同調 |
| `attune_note_zh` | string | (選用) 同調條件描述（如「由法師」），純文字 |
| `value_cp` | number\|null | 價值，統一換算為銅幣（cp）。1gp=100cp、1sp=10cp、1ep=50cp、1pp=1000cp |
| `weight` | number\|null | 重量（磅） |
| `ac` | number\|null | 護甲/盾牌的基礎 AC（盾牌為加值，如 2） |
| `damage` | array\|null | 武器傷害，`[{dice, type}]`；`type` 為英文（slashing/piercing/bludgeoning/fire…）。多用途武器的雙手傷害另一筆帶 `versatile:true` |
| `properties` | array\|null | 武器屬性中文，例：`["可雙手"]`、`["靈巧","輕型"]` |
| `entries_zh` | array<string> | 描述純文字段落（清單前綴 `• `，表格以 `【標題】`+`\| ` 分隔，子標題以 `【…】`） |
| `raw_tags` | array<string> | 原始標記輔助篩選：`base-item`/`magic-variant`/`weapon`/`armor`/`wondrous`/原始 type 代碼/`martial`/`simple` 等 |
| `range` | string | (選用) 遠程武器射程，例：`80/320` |
| `bonus` | string | (選用) 武器/物品命中或加值修正（如 `+1`） |
| `bonus_ac` / `bonus_spell_attack` | string | (選用) AC 或法術攻擊加值 |
| `armor_str_req` | number | (選用) 護甲力量需求 |
| `stealth_disadvantage` | boolean | (選用) 穿戴時隱匿檢定劣勢 |
| `charges` | number | (選用) 充能數 |
| `tier` | string | (選用) `minor`/`major` |
| `group_members` | array | (選用，`type=group`) 集合包含的子物品名稱清單 |
| `is_variant` | boolean | (選用，`type=variant`) 標示為魔法變體模板 |
| `name_pattern_zh` / `name_pattern_en` | string | (選用，variant) 套用後品名格式，如 `精金〔基礎物品〕` |
| `applies_to` | string | (選用，variant) 此變體可套用的基礎物品條件摘要 |

### 使用注意

- **變體未展開**：`magicvariants.json` 的 80 筆變體模板（如 +1/+2/+3 武器與護甲、精金、銀製等）以 `type=variant` 保留，附 `name_pattern_*`、`applies_to` 與規則摘要，**未**暴力展開為數千筆具體 +N 物品；UI 若需具體品名請在前端依基礎物品套模板生成。
- **物品集合**：`type=group`（26 筆，如「奧術法器」「工匠工具」）為 5etools 的分組條目，含 `group_members`；非單一可裝備物品。
- **價值單位**：統一為 cp 數字；前端可自行除以 100 顯示 gp。少數無標價物品為 `null`。
- 約 303 筆 `name_zh` 仍為英文（資料源未提供繁中譯名），集中於設定/冒險分冊（PSX/Eberron、UAWGE、GGR、WDH、WDMM、ToA、CoS、SKT、TftYP 等）與英文命名之財寶（寶石/藝品）；核心 PHB/DMG 幾乎全譯（DMG 僅 8 筆未譯）。可用 `_meta.untranslated_estimate` 或 `name_zh`/`name_en` 比對過濾。
- 5etools 標記（`{@item}`、`{@dice}`、`{@damage}`、`{@condition}`、`{@spell}`、`{@chance N}`→`N%`、`{=baseName}` 模板token 等）皆已清除/轉純文字；殘留 `{@…}`/`{=…}` 數為 0。
- 基礎武器/護甲含 DMG 之科技/槍械物品（如反物質步槍），`raw_tags` 含原始 type 代碼可供過濾。

## class-choices.json

每級可選項事實資料（「冒險者之書」A 期）。只記名稱（中英）、等級、歸屬、數量、先決與來源書代碼；**不含規則原文或翻譯**，故非 `_meta` 字串不得超過 40 字。規則水位＝2014（PHB／XGE／TCE），不收 UA／Stream。頂層為物件：

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `_meta` | object | `schema`＝`dnd5e-pwa/class-choices`、`version`、`generated`、`note`、`counts.{classes,subclasses}`、`uncertain[]`（未定譯名等待辦） |
| `rules_note` | string | 資料血統備註 |
| `sources` | string[] | 來源書代碼清單（目前 `PHB`／`XGE`／`TCE`） |
| `classes` | object | 職業代碼（`barbarian`…`artificer`）→ 職業事實 |
| `subclasses` | object | 職業代碼 → `{ level, list[] }`；13 職業合計 101 個 |
| `choices` | object | 職業代碼 → 各類可選項定義（見下） |
| `spell_index` | object | 職業代碼 → `{ include:{cantrips[],spells:{環級:[名]}}, exclude:[名] }` |
| `subclass_spell_grants` | object | 職業代碼 → 子職業英文名 → 擴充法術表／`_options` |

### classes[<class>]

`{ name_en, name_zh, hit_die, asi_levels[] }`。**子職業不放這裡**，一律在頂層 `subclasses[<class>]`（`classes[i].subclasses` 不存在）。
`asi_levels` 由資料提供（戰士 `4,6,8,12,14,16,19`；盜賊 `4,8,10,12,16,19`；其餘 `4,8,12,16,19`）。

### subclasses[<class>]

`{ level: number, list: [ { name_en, name_zh, source } ] }`。`level` 為該職取得子職業的等級（牧師／術士／邪術師 1、德魯伊／法師 2、其餘 3）。英文名須與 `dm-zi-v4/mcp/data/class_options.json` 的 `subclasses[<class>].names[].name` 一一對應。

### choices[<class>][<key>]：每級選項存法

每個可選項以一個物件存，**累計數量用 `advancement` 表示**（鍵＝等級字串，值＝該級新增數；引擎以「等級 ≤ 目前等級」加總）：

```json
"eldritch_invocations": {
  "kind": "eldritch_invocation", "label_zh": "魔能祈喚",
  "advancement": { "2": 2, "5": 1, "7": 1, "9": 1, "12": 1, "15": 1, "18": 1 },
  "options": [ { "name_en": "Agonizing Blast", "name_zh": "痛苦衝擊", "source": "PHB",
                 "prereq": { "cantrip": "Eldritch Blast" } } ]
}
```

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `kind` | string | 選項類別（`fighting_style`／`eldritch_invocation`／`pact_boon`／`metamagic`／`maneuvers`／`expertise`／`infusion`／`magical_secrets`／`spellbook_extra` 等） |
| `label_zh` | string | 顯示名 |
| `advancement` | object | `{ 等級: 新增數 }`；缺省代表固定清單或另設 |
| `subclass` | string | (選用) 僅該子職業取得時填英文子職名 |
| `subclass_champion` | object | (選用) 例如戰士 `fighting_style` 於勇士 L10 再 +1 |
| `lore_advancement` | object | (選用) `magical_secrets` 的知識學院 L6 額外欄 |
| `count_mode` | string | (選用) `total`（預設）或 `per_level`（如法術書每次 +2、子職業學派選擇） |
| `mode` | string | (選用) `tce` 表示替代舊版（如遊俠 TCE 選項），引擎略過輸出 |
| `pool` | string | (選用) 自選池（如 `any_skills`） |
| `options` | array | (選用) `{ name_en, name_zh, source, prereq? }`；`prereq` 可含 `level`／`pact_boon`／`cantrip`／`class_level` |
| `src` | string | (選用) 預設 `PHB` |

引擎介面以 `shared/level-rules.js` 為準（純函數、資料全由參數傳入）。測試：`node archive/dev-scratch/test_level_rules.js`（全過印 `ALL PASS`）。

### level-rules.js 介面補充（A 期修正）

- `planLevelUp(character, classNameEn, data)`：`data` 可為整份 `class-choices.json`，或 `{ classChoices: <檔>, options: { pendingSubclass, abilityMods, conMod } }`。整份檔與包裝式兩種寫法皆支援。
- 新職業（角色未持有該職業，或該職業等級 0）：回傳 `newLevel: 1` 步驟（子職業 L1、戰鬥風格、專精、宿敵／自然探索者、戲法法術、法師法術書 6、HP；首級取滿骰＋體質，兼職第 1 級取平均），並帶 `isNewClass: true`。
- 同一次升級才進入子職業等級：回傳 `type: 'subclass'` 步驟且 `needsReplanAfterSubclass: true`；以 `options.pendingSubclass`（子職業英文名）重算後才會帶出子職業專屬選項（職業本身選項與法術步驟同次已回傳）。
- 子職業等級（2014）：牧師／術士／邪術師 1；德魯伊／法師 2；其餘職業 3。未到子職等級（如戰士／聖騎士／遊俠／奇械師 1→2）不得要求選子職。
- 已達（或在升級前的等級已越過）子職等級但角色尚未有子職業：一律回要求選子職；子職業名稱不合法回 `error: 'SUBCLASS_NOT_FOUND'`。
- 同次升級才選子職時，只略過**依賴子職業**的選項（資料中帶 `subclass` 者，如戰技、圖騰、狩獵者、四象、奧祕箭、大地地形、龍族祖先、知識領域額外技能、劍舞戰鬥風格、勇士第二戰鬥風格）；職業本身選項、法術數、ASI、HP 照常出。
- 新角色／新兼職 1 級須含法術步驟（戲法、準備／已知數），法師另有法術書 6。
- 法術數量：`prepared` 只計準備型職業（牧師／德魯伊／法師／聖騎士／奇械師）；吟遊詩人／術士／邪術師／遊俠及三分之一施法者為已知型，`prepared` 恆為 0。聖騎士 L1 未施法（`prepared` 0），L2 起為 `floor(等級/2)`＋魅力調整值。
- 法師法術書數量只出現在 `spells` 步驟的 `spellbook` 欄位（1 級 6、之後每級 +2）；`class-choices.json` 的 `spellbook_extra` 定義不由 `planLevelUp` 另出 `choice` 步驟。
- 20 級再升級回 `error: 'LEVEL_MAX'`；未持有且非合法職業名回 `error: 'CLASS_NOT_FOUND'`。
- `fighting_style` 依職業不同：戰士 11（PHB 6＋TCE 5）、聖騎士 7、遊俠 7、劍舞學院詩人 2（`subclass: 'College of Swords'`，L3）。
- 奇械師灌注本體 16 項（TCE），`Replicate Magic Item` 的可複製物品放在其 `sublist.levels`（2/6/10/14）子清單，不與本體並列；完整物品清單待核，記於 `_meta.uncertain`。
- 法術位：單職奇械師 `spellSlotsFor().byClass` 必等於 `slots` 與官方表（L1–2 `{1:2}`、L3–4 `{1:3}`、L5–6 `{1:4,2:2}`、L9 `{1:4,2:3,3:2}`）。

## B 期：升級精靈（升級草稿與提交）

- 位置：`shared/levelup-wizard.js`（UMD；Node `require`、瀏覽器 `window.DND5E_LEVELUP_WIZARD`）。純邏輯、不碰 DOM／Vue，不改傳入角色物件；提交回傳新角色與 `updateMap`，由 `v2/app.js` 走既有 `chars` 深層 watch → `shared/store.js` 存檔（`dnd_identities_v2`／`dnd_instances_v2`），不建平行存檔。
- 建構：`createWizardState({ characters, worlds, localWorldId, classChoices, spells, feats, abilityDefs })`；`open(state,{characterId,worldId})`、`cancel`／`dispose`、`currentStep(state)`。
- 流程：`chooseClass` → `chooseSubclass`（選後以 `pendingSubclass` 重算同級選項）→ `setAsi`／`setChoices`／`setSpells`（`fillSpellsAuto` 為輔助）→ `next`／`prev` → `canCommit` → `commit`／`commitResult`。UI 可暫存尚未選滿的複選／法術，選滿後才送入精靈驗證；取消已選選項會用 `clearCurrentStep` 清除該步已驗證值。所有必填項已齊（`allStepsComplete`）時會直接跳到最後一頁 `type:'preview'`（確認頁）；HP 為固定平均，只列在摘要，不是獨立步驟。
- 邊界：只有本地單人世界（`localWorldId` 或世界 `type` 為 `local`／`solo`）可 `commit`；DM 世界（在線或離線）只可預覽，`canCommit` 為 false、`commit` 回 `error: 'LOCAL_ONLY'`，不寫 mechanical、不產生離線待同步紀錄。
- 提交前會再核對：角色 ID、世界 ID、該職業在角色上的實際等級與子職業（不符回 `MISMATCH`／`STALE`）、以凍結的升級前職業重新 `planLevelUp`（不符回 `PLAN_CHANGED`）、所有步驟已填（`STEP_INCOMPLETE`）。狀態已提交後再 `commit` 回 `ALREADY_COMMITTED`（連按只升一級）。
- 寫入欄位（只改該角色該世界，並寫入 `classes[i].levelLog[新等級]`，見 C 期）：目標職業 `level +1`；子職業 `subclass_en`；選項寫入 `classes[i].choices[key]`（附加，不覆寫原有）；見下方 ASI／專長寫入規則；專長加入 `feats`；戲法記於 `classes[i].cantrips` 與 `cantrips`，已知／準備／法術書進 `spellbook`（去重、含 `spellsText` 區塊）；`hp.max` 加固定增量（`hp.current` 不動）；法術位上限依新等級放寬（`used` 保留，不重置）；`resources` 原樣保留。
- **HP 體質加值**：體質調整值以「有效屬性」計算＝`abilities.con`（預設 10）+ `abilityBonus.con`，與 v2 顯示屬性一致（例：con 14、abilityBonus.con 2 → +3）。
  若本次升級的 ASI 提高體質，**本級 HP 仍用升級前的有效體質**（5e 不追溯），新值從下一級起生效；`planLevelUp` 的 `conMod`／`abilityMods` 由精靈以升級前角色傳入。
- **專精 expertise**：資料未提供 `options` 時，候選＝角色已熟練且尚未專精的技能（18 項技能中文名）；角色無技能資料時以 18 項技能為候選。存於 `classes[i].choices.expertise`（中文技能名陣列）。
- ASI 寫入（與 v2 `applyASI()` 完全一致）：**只改 `abilityBonus`，絕不改 `abilities`**。單項 = +2；兩項不同屬性 = 各 +1。上限檢查以有效屬性 `abilities[k]`（預設 10）+ `abilityBonus[k]` + 本次提升 ≤ 20，`setAsi` 與 `commit` 兩處都檢查，超上限回 `ABILITY_CAPPED` 且不寫入。每次升級只套用一次增量（合併區段不重算、不累加）。`feats` 追加一筆 `{ id, type:'asi', name:'屬性值提升', detail, applied }`（`applied` 例 `{con:2}` 或 `{con:1,dex:1}`），供 `featsRemaining` 計數與 `removeFeatEntry` 還原。
- 專長寫入：`feats` 追加一筆 `{ id, type:'feat', name, name_en, source, prereq, half, desc }`（同 v2 `addFeat()` 形狀；`desc` 留空，不放原文）。
- `feats` 合併：只保留原本（凍結基準）已有的條目，再加上本次升級新增的條目，不重複疊加。
- 無法安全映射的選項：整次提交以 `UNMAPPED_CHOICE` 拒絕、角色完全不變。現況只剩本身沒有選項詞表的種類（例如奇械師灌注 `infusions`、圖騰、大地地形、龍族祖先、劍聖武器、知識領域額外技能）；有詞表或無詞表的純名稱清單（戰鬥風格、戰技、專精、宿敵、自然探索者、魔法奧秘、契術師恩賜、元素戒律）皆可存入 `classes[i].choices[key]`。
- 測試：`node archive/dev-scratch/test_levelup_wizard.js`（純邏輯）、`node archive/dev-scratch/test_levelup_ui_jsdom.js`（需 `/tmp/vue.global.prod.js`）、`node archive/dev-scratch/test_levelup_all_classes.js`（13 職業 L1→20＋兼職；奇械師灌注無安全欄位，斷言整次拒絕 `UNMAPPED_CHOICE` 且角色不變）。

## C 期：等級紀錄與逐級修改（`classes[i].levelLog`）

- 位置：`shared/level-history.js`（UMD；Node `require`、瀏覽器 `window.DND5E_LEVEL_HISTORY`）；另有 `LevelHistory` 全域別名。純邏輯、不碰 DOM／Vue；**不改傳入角色**，一律回傳新角色物件。規則表不重複：直接使用 `shared/level-rules.js`（`planLevelUp`／`spellsAvailableFor`／`spellSlotsFor` 等）與 `shared/levelup-wizard.js` 的選項詞表。
- 資料位置：`classes[i].levelLog`（物件，鍵＝職業等級字串 `"1"`…`"20"`），屬既有 mechanical 區，沿用既有存檔／同步，不改 `shared/store.js`。
- 每筆形狀：`{ level, hpGain, subclass?, asi?, choices?, spells?, source:'wizard'|'edit'|'manual'|'inferred', manual?, needsReview?, needsReviewReason?, plan?, at }`
  - `asi`：`{type:'score', a, b?}`（b 省略＝該屬性 +2）或 `{type:'feat', feat}`。
  - `choices`：`{ [選項鍵]: [名稱…] }`（只收實際選了的項目）。
  - `spells`：`{ cantrips:[], known:[], prepared:[], spellbook:[] }`（只收該級新增／換入者）。
  - 升級精靈提交時寫入新等級那一筆：`source:'wizard'`、`at`（ISO 字串）、`hpGain`，並附 `plan:{steps:[…]}`（該級計畫步驟快照，供之後逐級修改時保留選項步驟）。
- **舊角色（無 `levelLog`）**：查看時即時推算，**不自動寫檔**。依 `planLevelUp` 逐級列出應有步驟；現有 `classes[i].choices` 依各級新增數量次序分配、`feats` 中 asi／feat 先後對應 ASI 等級，法術無法定位則顯示「未記錄」。推算項標 `inferred:true`、`source:'inferred'`，UI 顯示「推定」；不明欄位顯示「未記錄」。第一次儲存修改時，才把該職業推算結果與修改一起寫回 `levelLog`。
- **查看 API**
  - `buildHistory(ctx, char)` → `{ classes:[{ classKey, classNameZh, level, subclass, logged, rows:[{level, badges, summary, hpGain, entry}] }] }`；`badges` 含 `推定`／`待補`／`已手動修改`。
  - `entries(ctx, char, classKey)` → 單一職業逐級 entries（有 `levelLog` 時以紀錄為準，缺欄位補自推定）。
  - `summarize(ctx, char, classKey)`、`requirements(ctx, classKey, level, subclass?)`。
- `ctx`＝`{ classChoices, spells, feats, abilityDefs, worlds, localWorldId }`（與升級精靈相同的資料）。
- **逐級修改 API**
  - `validateEdit(ctx, char, classKey, level, edit, {free})` → `{ok:true}` 或 `{ok:false,error}`。只改單一職業單一等級。
  - `previewEdit(ctx, char, classKey, level, edit, {free, worldId})` → `{ok:true, affected:[…], character}` 或錯誤（不落地）。
  - `applyEdit(ctx, char, classKey, level, edit, {free, confirmAffected, worldId})` → `{ok:true, character, affected}` 或 `{ok:false,error}`。`error:'AFFECTED'` 時另附 `affected` 並需 `confirmAffected:true` 重送。
  - `edit` 可含 `subclass`、`asi`、`choices`、`spells`；未提供的欄位沿用該級現有紀錄。
- **嚴格模式（預設）**：數量、重複、先決條件、屬性上限 20、專長不可重複等，與升級精靈同一套；子職業只可在子職業等級設定；ASI／專長只可在 ASI 等級新增。錯誤碼：`LEVEL_OVER_MAX`、`ABOVE_CURRENT_LEVEL`、`NOT_ASI_LEVEL`、`ABILITY_CAPPED`、`ASI_SAME_ABILITY`、`FEAT_INVALID`／`FEAT_DUPLICATE`／`FEAT_NOT_FOUND`、`SUBCLASS_INVALID`／`SUBCLASS_WRONG_LEVEL`、`CHOICE_UNDER`／`CHOICE_OVER`／`CHOICE_DUPLICATE`／`CHOICE_NOT_AVAILABLE`、`SPELL_UNDER`／`SPELL_OVER`／`SPELL_DUPLICATE`／`SPELL_NOT_AVAILABLE`／`SPELL_ALREADY_KNOWN`。舊角色目前等級的法術欄位只檢查呼叫者有提交的組別（歷史位置不明）。
- **自由修改（`free:true`，UI 需明確開啟）**：放寬數量／先決／等級位置檢查，條目標 `manual:true`、`source:'manual'`；UI 顯示「已手動修改」。仍驗證子職業名稱、數值型別，並設硬上限（屬性總值 30）。
- **affected 與 needsReview**：改寫已建立的子職業、專長或（無舊紀錄時的）ASI 時，回傳 `affected`；使用者確認後，依賴該值的後續等級條目標 `needsReview:true`，並移除在新子職業下不適用的子職業選項。未確認時角色完全不變。
- **衍生欄位重建**：`abilityBonus` 為各級 ASI 增量總和（只改加值，**不改 `abilities`**）；`feats` 的 asi／feat 條目由紀錄重建（保留未被覆寫的舊條目）；`classes[i].choices` 由各級紀錄合併；`subclass_en`／`subclass_zh` 取紀錄（子職業等級的紀錄優先於舊的平面欄位）；法術書／戲法重建（被換走且無其他等級引用者移除）。HP 上限不重算（保留現行 `hp.max`）。
- **DM 託管世界**：唯讀。UI（`levelHistoryReadOnly`、按鈕 disabled）與邏輯（`applyEdit` 回 `DM_WORLD_READONLY`）都拒絕；不寫 mechanical、不產生待同步紀錄。`isLocalWorld`／`isDmWorld` 與升級精靈同一判斷。
- UI：角色頁「📜 等級紀錄」按鈕 → 面板（職業分頁、1–目前等級列、徽章）→ 單級「編輯」對話框（子職業、ASI／專長、職業選項、法術；「自由修改」開關；影響警告＋確認）。
- 測試：`node archive/dev-scratch/test_level_history.js`（純邏輯，13 職業推定、精靈寫紀錄、嚴格／自由修改、拒絕、DM 唯讀、衍生重建、改後再升級、輸入不變）；`node archive/dev-scratch/test_levelup_ui_jsdom.js`（含查看、一次嚴格修改與 DM 唯讀）。
