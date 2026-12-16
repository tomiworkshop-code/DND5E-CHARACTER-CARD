# 冒險者之書 UI/UX 整理藍圖（v0.2，2026-12-08）

> 來源：Tommy 2026-12-08 指示及 02:42 UTC 補充。此文件包含設計方向；舊記錄與舊入口優先保留。
> 基線：main `7aa92e0`（v2 SW `dnd-v2-v29`）。

## 1. 定案原則（Tommy）

1. 主要功能仍分三塊：**角色**、**世界**、**出團（線上／線下）**。
2. 角色建立與修改參考 D&D Beyond 的步驟式流程；**選職業**與**職業每級展示**要清楚。
   - 只參考流程與資訊層次；畫面、文字、美術自行設計，不抄介面或規則原文。
3. 角色 × 世界資料結構沿用現有設計（見 §3），不另起爐灶。
4. 每次改動或設計都要核對：分類、標題、連結、入口有沒有漏改（見 §6 清單）。
5. **視覺優先**：現有排版太死板；全站要更多圖片和豐富的層次，不以「首頁先載入甚麼資料」作設計主題。建角先選職業。
6. 儘可能保留現有角色／世界／出團記錄和舊入口；不因換畫面而刪資料。U0–U5 的分期方向已獲同意，視覺工作需要提前。

## 2. 資訊架構（目標）

| 層級 | 角色 | 世界 | 出團 |
|---|---|---|---|
| 用途 | 管理「這個人是誰、會甚麼」 | 管理「在哪個世界、進度如何」 | 開團時用的作戰台 |
| 主要畫面 | 角色列表 → 角色總覽 → 各分頁 | 世界列表 → 世界總覽 | 線下（本地）／線上（DM 房間） |
| 建立 | 建角精靈（步驟式） | 新增世界 | 選角色＋世界後進入 |
| 修改 | 升級精靈、等級紀錄、各分頁編輯 | 世界設定、規則版本 | 只改即時狀態（HP、資源、狀態） |

- 首頁（儀表板）與設定是輔助入口；**首頁載入哪筆玩家資料並非本輪設計重點**，先把整站視覺語言與導航做好。
- 右上角「角色／世界切換器」保留為唯一的當前選擇來源，三塊共用。

## 3. 角色 × 世界資料結構（沿用，不改）

來源：`shared/store.js`（`pickIdentityFields`／`pickMechanicalFields`／`pickInstanceNarrative`）。

| 層 | 存放 | 欄位 | 權威 |
|---|---|---|---|
| 角色身份 identity（跨世界共用） | `dnd_identities_v2` | 名稱、種族／亞種、陣營、背景、基礎能力值、故事、頭像 | 玩家（`version_n`） |
| 世界實例 instance（每個世界一份） | `dnd_instances_v2`，鍵 `角色ID@世界ID` | 職業與等級（含 `levelLog`）、HP、AC、技能、熟練、法術、物品、金幣、專長、資源、狀態、經驗 | DM 世界由 DM（`version_m`）；本地世界由玩家 |
| 實例敘事 | instance.narrative | 筆記、魔寵敘事 | 玩家 |
| 世界進度 | instance.worldProgress | 地點、時間、任務、紀錄 | 同 instance |
| 離線異動 | instance.offlineLog | 本地改動紀錄，供日後提案給 DM | 玩家提案、DM 採納 |

設計含意：
- **建角精靈要分兩段寫入**：種族、背景、基礎能力值、故事寫入 identity；職業、HP、熟練、法術、裝備寫入「選定世界」的 instance。
- 同一角色在另一個世界開始時，只複製 identity，機制從該世界的規則與等級重新建立（或由 DM 給定）；**原世界 instance 與等級紀錄不能因此刪掉或覆蓋**。
- DM 託管世界只能預覽／提案，不能直接寫入機制欄位（現有規則）。
- 畫面上要清楚標示每個欄位屬於「全域」還是「此世界」（現有 🌐／📍 徽章保留並統一）。

## 4. 視覺系統（先定方向，與功能改造同步）

- **少一點表單後台，多一點奇幻冒險書**：以專案既有 `assets/ui/parchment-bg.jpg` 的柔和紙張、銅／木色層次為參考；這是設計方向，不把現有概念圖（它是手機 UI 截圖）當真實背景或人物圖。
- 三大入口用各自可辨識的插畫或圖像：角色（人物）、世界（地圖／場景）、出團（牌桌／骰子）。角色卡優先顯示玩家已上傳的頭像，無頭像時用原創預設插畫；職業可用原創圖標／肖像和逐級時間軸。文字與操作不得壓在雜亂圖片上。
- 頁面不應只是等寬白卡堆疊：使用有主次的視覺敘事區、橫向功能卡、大小卡混排；手機先設計並在窄螢幕維持閱讀／點按可用。
- 圖片需確認使用權，勿直接使用 D&D Beyond 圖像或 WotC 美術；大圖優化格式與尺寸，非首屏圖延遲載入，重要內容有文字替代，純裝飾圖使用空 alt；離線使用所需檔案加入 SW 快取。
- `concepts/adventurer-ui-concept-1.jpg` 只是既有美術概念（紙張、封蠟、角色肖像等可借鑑），不是要照抄其畫面。視覺稿先與 Tommy 核對感覺，再批量替換全站樣式。

## 5. 現有元素盤點 → 目標歸屬

（`v2/index.html`／`v2/app.js`；行號以 `6baf5a3` 為準）

| 現有元素 | 位置 | 目標歸屬 | 備註 |
|---|---|---|---|
| 儀表板：摘要、最近角色、快速行動 | `dashboard` | 首頁 | 快速行動要有「角色／世界／出團」三個捷徑；目前出團捷徑只有線上房號 |
| 角色切換器（兩步：角色→世界） | 頂部 | 全域 | 保留為唯一當前選擇來源 |
| 新增角色（直接建空白卡） | 首頁、角色頁 | 角色 → 建角精靈 | 現況建「新冒險者」空白卡，要改走精靈 |
| 角色頁頂部：基本資訊、升級、等級紀錄、刪除 | `characters` | 角色總覽 | 升級／等級紀錄移入「職業」分頁更直觀 |
| 故事背景（🌐 全域） | 角色模塊 | 角色 → 身份 | identity 欄位 |
| 職業與等級、能力值、技能、專長、法術、物品、魔寵、職業資源（📍 此世界） | 角色模塊 | 角色 → 各分頁 | 職業分頁改為 D&D Beyond 式逐級展示（§7） |
| 升級精靈 | 對話框 | 角色 → 職業分頁 | 與建角精靈共用步驟元件 |
| 等級紀錄＋逐級修改 | 角色頁面板＋對話框 | 角色 → 職業分頁的每級列 | 現在是獨立面板，要併入逐級展示 |
| 世界概況：規則版本、位置、時間、任務 | `worlds` | 世界 → 世界總覽 | 目前只顯示當前世界，沒有世界列表 |
| 新增世界 | 切換器第二步 | 世界列表 | 世界頁本身沒有入口 |
| 出團作戰台：狀態、HP、數值、狀態異常、資源 | `session` | 出團（線上／線下共用） | 正確位置 |
| 本地擲骰器＋一鍵套用 HP | `session` | 出團 → 線下 | |
| 輕量世界紀錄板 | `session` | 世界總覽（主）＋出團可快速記錄 | 現在只在出團，世界頁看不到 |
| 加入房間、名單、衝突對照、向 DM 提問、訊息 | `session` | 出團 → 線上 | |
| 內容來源、登入、備份還原、雲備份、關於 | `settings` | 設定 | 不動 |
| 根目錄入口卡片（玩家版 v2、DM 世界建構 v2） | `/index.html` | 保留 | DM 工具不屬本整理範圍，但連結文字要同步 |
| 舊版 `adventurer/`（v1 轉址頁，4.3 MB 舊檔）、`worldbuilder/`（v1） | repo | 保留兼容 | 未確認既有連結與紀錄轉移前，不移動或刪除 |

## 6. 分類／連結核對清單（每次改版必跑）

### 6.1 已發現未對齊的地方（2026-12-08 盤點）

| # | 問題 | 位置 | 處理 |
|---|---|---|---|
| L1 | 頁面標題沒有「出團」：`viewTitle` 漏了 `session` | `v2/app.js` `viewTitle` | U0 v30 已補「出團」 |
| L2 | 側欄仍標「V2 架構預覽版」 | `v2/index.html` 側欄 | U0 v30 改為「角色 · 世界 · 出團」 |
| L3 | 「關於」頭像引用舊版 `../adventurer/tomi-avatar.jpg` | `v2/index.html` 關於 | U0 v30 指向 repo 根的 `tomi-avatar.jpg`；舊檔保留 |
| L4 | 舊 DM 端 `worldbuilder/` 產生的房間連結仍指向 `adventurer/`（v1 轉址頁） | `worldbuilder/index.html` | 封存前確認無人使用，或改指 `v2/` |
| L5 | `worldbuilder-v2` 頁面文字仍說「舊版 DM 端仍在服役」 | `worldbuilder-v2/index.html` | 與 Tommy 確認現況後更新 |
| L6 | 職業資源 UI 有兩份標記（角色分頁、出團作戰台），改一邊易漏另一邊 | `v2/index.html` | 抽成共用元件 |
| L7 | 改職業有三個入口：職業分頁編輯、升級精靈、等級紀錄 | 角色 | §7 合併為職業分頁的逐級展示 |
| L8 | 世界頁沒有世界列表與「新增世界」；新增世界只在切換器 | `worlds` | U1 v31 世界頁補列表＋「加入 DM 世界」；`createNewWorld` 仍是舊佔位（新增本地世界涉資料層，另案） |
| L9 | 世界紀錄板只在出團頁 | `session` | U1 v31 世界頁有四類摘要＋「開啟紀錄板」深連結（完整板仍在出團） |
| L10 | 首頁「立刻出團」只有線上房號，沒有線下入口 | `dashboard` | U0 v30 分為線下擲骰／線上加入房間；僅導航，不切換或清除世界資料 |

### 6.2 改版時逐項核對

- [ ] 三大分類名稱一致：側欄、首頁捷徑、頁面標題（`viewTitle`）、`switchView` 值、文件。
- [ ] 每個模塊的 🌐 全域／📍 此世界 徽章與實際存放層（§3）一致。
- [ ] 搬動區塊後，原位置不留死按鈕；`activeModule`／`currentView` 值有對應畫面。
- [ ] 所有 `href`、`../` 相對路徑、圖片、`manifest.json`、Service Worker `ASSETS` 清單同步（缺檔會令 SW 安裝失敗）。
- [ ] SW 快取版號遞增。
- [ ] DM 託管世界的唯讀限制在新畫面仍生效。
- [ ] 線上房間（DM 同步）與線下（本地落帳、offlineLog）兩條路徑都測過。
- [ ] 舊存檔（無 `levelLog`、舊欄位）能正常顯示。
- [ ] jsdom UI 測試與規則測試全綠後才 commit＋push。

## 7. 角色建立／修改（參考 D&D Beyond 流程）

### 7.1 建角精靈步驟
頂部步驟列可跳回任何一步；未完成的步驟顯示提示數字。草稿存本地，關閉後可繼續。

1. **職業**（先選職業，因為它決定最多後續選擇）
2. **背景**
3. **種族**（亞種）
4. **能力值**：Tommy 2026-12-08 03:01 UTC 決定**四種都支援**：標準陣列（15、14、13、12、10、8 自由分配）、27 點購點、擲骰產生、手動輸入。擲骰細節與手動輸入範圍於 U3 依 2014 規則定稿。
5. **裝備**：起始裝備組合或起始金幣
6. **身份與故事**：名稱、陣營、外觀、故事、頭像
7. **總覽確認**：顯示會寫入 identity 和哪個世界 instance（§3）

### 7.2 選職業畫面（重點）
- **職業卡列表**：名稱、一句定位、生命骰、主要屬性、豁免熟練、施法類型；可依「近戰／遠程／施法／支援」篩選。
- **職業詳情（選定前預覽）**：1–20 級時間軸，每級列出取得的特性；有選擇的級數標記「需選擇」。
- **加入職業後**：
  - 等級下拉選單（1–20），改等級即時增減下面的級數列。
  - **逐級展示**：每級一張可折疊卡片，列特性名稱、短說明；需要選擇的特性（子職業、戰鬥風格、技能、專精、戰技、祈喚、屬性提升／專長、戲法／法術）直接在卡片內選，選項只顯示該級可選（沿用 `editChoices`）。
  - 未完成的選擇以「!」標記，並在頂部統計「尚有 N 項未選」。
  - 子職業選定後，之後各級自動帶出子職業特性。
  - HP：每級可選固定值或擲骰，記錄在該級。
  - 兼職：「新增職業」，先檢查兼職屬性門檻。
- 這個逐級畫面同時取代現在的「職業分頁編輯＋升級精靈＋等級紀錄」三個入口（L7）：升級＝把等級加 1 後完成新一級的卡片；修改舊級＝展開該級卡片。

### 7.3 其他角色分頁
能力值、技能、法術、物品、專長、魔寵、資源維持分頁，但頂部統一顯示：🌐／📍 歸屬、所在世界、DM 唯讀狀態。

## 8. 資料保留與相容性（硬邊界）

- UI 改造不得重建／清空 `dnd_identities_v2`、`dnd_instances_v2`、`worldProgress`、`offlineLog`、等級紀錄或備份。原先無 `levelLog` 的角色要能顯示及編輯；未知舊欄位要保留，而非轉換時消失。
- 改存放形狀前先做版本化遷移、可回退備份及測試夾具：舊資料載入 → 新 UI 顯示 → 儲存 → 重啟 → 核對記錄數量與欄位內容。此期 U0 只改畫面與跳轉，不碰資料層。
- 舊版頁、已分享連結與 DM 端入口先保留；有遷移證據與舊使用路徑盤點後才另議封存，不因改版自動刪除。

## 9. 分期（每期完成自檢即 commit＋push 供 Tommy 試）

| 期 | 內容 | 依賴 |
|---|---|---|
| U0 | 修分類／標題／連結漏項（L1、L2、L3、L10），保留資料；開始視覺方向稿 | 無 |
| U1 | **視覺優先**：三大入口的原創配圖與版型；同時補世界列表、世界紀錄入口（L8、L9）。**v31 完成第一輪**：布偶主題（`v2/plush-theme.css`、`v2/plush-tw.js` 色票）、`shared/plush/` 紙娃娃與 55 個布偶圖示，全站 emoji／線條 icon 改為布偶圖示；首頁主視覺、角色布偶頭像、世界列表與世界紀錄摘要 | U0／視覺方向確認 |
| U2 | 視覺一致的職業逐級頁，合併升級與等級紀錄（§7.2） | 現有 level-rules／level-history |
| U2 進度（2026-12-08，SW v32）：**職業與等級逐級展示**——「等級紀錄」面板改為由低至高 `<ol>`：每級只列該級取得的職業/子職特性（不再累積重印）與當級記錄（子職業、ASI／專長、職業選項、已記錄法術）；必選未填的該級加上文字說明並以虛線/missing 標示（不只顏色）；兼職角色以分頁標明所屬職業，每級編輯鍵具職業＋級別 accessible name，DM 世界仍唯讀、不可開啟修改；舊角色無 levelLog 時用 `shared/level-history.js` 的 entries/requirements 推定並明示「推定／未定位」，不改寫資料。顯示與導覽限定，未動核心引擎／資料模型／存檔。回歸：`archive/dev-scratch/test_level_timeline.js`。**未完成**：合併升級精靈與等級紀錄為單一頁（§7.2 全程），編輯對話框仍為現有樣式 | 現有 level-rules／level-history |
| U2 進度（2026-12-08，SW v33）：**角色頁「職業與等級」模塊改逐級展示**——每個職業保留職業名／子職／Lv 標題，其下以 `<ol>` 由 1 級升序列出該級特性名稱（原生 `details/summary` 按需展開說明）與當級已選設定；缺漏級以文字標示並提供「編輯第 N 級」（DM 唯讀停用），編輯模式原表單不變。共用同一 `levelTimeline` 資料；推定列仍檢查缺子職／ASI／選項數量（法術只查已記錄列），未定位選項只作提示；子職只在取得級或自身記錄級顯示一次；只有非主職標「兼職」。SW 同步 v33、版本 v2.9.2 · Build 1208.3。回歸：`archive/dev-scratch/test_level_timeline.js` |
| U2 進度（2026-12-15，SW v37）：**升級精靈併入角色頁「職業與等級」逐級頁；HP 改由玩家輸入本級增加值**——角色頁「職業與等級」每個職業逐級 `<ol>` 底部（未滿 20 級時）新增「升一級」按鈕（accessible name 含角色名＋「升至第 N 級」），按下後在同一頁展開「第 N 級升級」卡片（`[data-levelup-page]`，非獨立 modal；原 `v-if="levelupOpen"` 獨立升級精靈 modal 已移除），依序顯示既有精靈步驟：選職業（含新兼職）、子職業、ASI／專長、職業選項、法術、HP 輸入、預覽確認，可取消；規則邏輯全部呼叫 `shared/levelup-wizard.js` 既有 API（新增 `setHp(state, value)` 驗證整數 ≥ 1；`isStepComplete` 的 preview 步驟要求已輸入 HP 才可提交；`commit` 以玩家輸入值寫入 `hp.max` 與 `levelLog[新等級].hpGain`，不新增資料欄位／不改存放形狀），不改規則、不複製邏輯。HP 步驟：`<label for="lu-hp-gain">`、輸入框不自動代填不代擲骰、最少 1；旁附說明「平均值＝生命骰平均（d10 → 6）＋體質調整值」「隨機＝擲 1 粒生命骰＋體質調整值」，並顯示該角色本級實際平均值數字（例：d10 → 6，體質 +2，本角色本級＝8）；未填時確認鍵停用並有文字提示（不只顏色）。頂部舊「升級」按鈕改為導向「職業與等級」頁並展開升級區（`levelupGoToPage`）；「等級紀錄」入口保留；舊職業分頁編輯表單保留並標示「進階編輯」。DM 世界唯讀：「升一級」停用並以文字說明；規則資料未載入時按鈕停用並提供「重試載入」（沿用 `levelupBtnEnabled`／`levelupRetryLoad`）；20 級滿級不顯示「升一級」。無 emoji／線條 icon，沿用布偶圖示與既有樣式。版本：SW `dnd-v2-v37`、`v2.9.6 · Build 1215.1`。回歸：`archive/dev-scratch/test_u2_level_page.js`（新增，57 項）、`test_levelup_ui_jsdom.js`（94）、`test_level_timeline.js`（66）、`test_levelup_wizard.js`（219）、`test_levelup_all_classes.js`（2875）、`test_level_history.js`（211）、`test_level_rules.js`（1444 assertions）、`test_plush_classes.js`（118）、`test_plush_races.js`（303）、`test_plush_adapter.js`（924 dolls）、`test_race_subrace_rogue_tools.js`（53）全綠 | 現有 level-rules／level-history |
| U3 進度（2026-12-15，SW v38）：**建角精靈上線**——首頁「創建新角色」改開同 app 內的 `create` 頁（非全螢幕 modal；五步：職業→背景→種族與子種族→能力值→總覽）；首頁另留「空白角色」直接呼叫原 `createNewChar`。頂部 `<nav aria-label="建角步驟"><ol>` 標 `aria-current="step"`、未完成步驟以文字標示（不只顏色）、非現行步驟 `v-if` 不留在 Tab 順序、切步後焦點移到該步標題（tabindex=-1）。職業卡顯示名稱、生命骰、豁免熟練（`CLASS_SAVES` 查表），新角色一律 1 級；背景沿用 `coreRules.BACKGROUNDS` 13 個＋自訂背景；種族／子種族沿用既有 `buildSubraceMenu`／`subraceStoreLabel` 規則（子種族合併、同名來源區分、儲存字串），顯示 `abilityBonus` 固定加值，需自選加值種族提示「此種族的自選加值請建立後到能力值頁調整」；能力值四種方式（自行輸入 3–20、隨機擲骰 4d6 去最低 6 組、標準陣列 15/14/13/12/10/8、27 點購點 8–15 花費表 8=0…15=9，顯示剩餘點數、超支不可前進），驗證只在 blur／下一步顯示（錯誤文字＋aria-invalid＋aria-describedby），每項顯示種族加值、總值、調整值；總覽名稱必填（空白停用建立鍵＋文字提示）、選陣營、顯示 1 級 HP。按「建立角色」沿用 `createNewChar` 形狀與存檔路徑（`chars.push → selectedCharId → switchView('characters')`）：1 級職業項、HP＝生命骰最大＋體質調整、`profSaves` 兩項、背景 `grantedSkills` 熟練、種族固定加值進 `abilityBonus`；未改規則引擎／存檔格式。每次改動自動存 `localStorage` 新 key `dnd_creation_draft_v1`（只精靈草稿），再開有草稿問「繼續上次」或「重新開始」，建立成功／「放棄草稿」才清除。版本：SW `dnd-v2-v38`、`v2.9.7 · Build 1215.2`。回歸：`archive/dev-scratch/test_u3_creation_wizard.js`（126 項）、`test_u2_level_page`、`test_plush_races`（303）、`test_plush_adapter`（924）、`test_plush_classes`（118）、`test_level_timeline`（66）、`test_race_subrace_rogue_tools`（53）、`test_levelup_ui_jsdom`（94）、`test_levelup_wizard`（219）、`test_level_history`（211）、`test_level_rules`（1444 assertions）、`test_levelup_all_classes`（2875）全綠 | 現有 level-rules／level-history |
| U3.1 進度（2026-12-16，SW v39）：**建角精靈第 6 步「職業選擇」**（插在能力值與總覽之間，步驟列改 6 步）——職業技能（吟遊詩人 3、遊俠 3、盜賊 4、其餘 2；`skills_choices` 的「任何技能」展開 18 項技能；背景已具備的技能停用並標「背景已具備」、不可重選；達上限後其餘停用；取消技能專業連動清專精）；1 級職業選項取 `data/class-choices.json` advancement 含 1 的項目（戰士／聖武士…戰鬥風格、盜賊 1 級專精 2 項、遊俠宿敵／自然探索者、術士龍族先祖、知識領域額外技能等；詞彙表型 checkbox，宿敵等無詞彙表自由文字）；1 級子職業（牧師／術士／契術師，依 `classes.json`／`class-choices.json` 的 subclass_level，1 級必選，單選 radio，並帶入 `subclass_spell_grants` 的子職業法術；換子職業清掉不相符選項）；戲法與 1 級法術（戲法、已知型像吟遊／術士／契術師要選足；準備型牧師／德魯伊／法師只顯示可準備／法術書數量與說明，不逐個選；聖騎士／遊俠 1 級無法術區）；職業熟練（護甲／武器／工具，`CLASS_PROFICIENCIES` 查表，資料檔有 armor_zh／weapons_zh／tools_zh 優先）與種族語言（由 `races.json` traits「語言」解析，自選語言另列自選）自動帶入；總覽列出技能、專精、職業選項、子職業、法術（含子職業授予）、熟練、語言全部；草稿自動存 `dnd_creation_draft_v1`；改職業清掉技能／專精／職業選項／子職業／法術並以文字提示，改背景清掉重複技能並提示；寫入角色形狀同升級精靈（`classes[].choices`、`classes[].subclass`、`classes[].cantrips`＋`char.cantrips`、`spellbook` `{id,name,level}`＋`spellSlots`）；`createCanNext` 改用 1 基步驟完成度（修好原來的 off-by-one）。無 emoji／線條 icon；`fieldset/legend`、`label for`、錯誤 `aria-invalid`＋`aria-describedby`／`role=alert`；summary 內不放標題標籤。版本：SW `dnd-v2-v39`、`v2.9.8 · Build 1216.1`。回歸：`archive/dev-scratch/test_u31_creation_choices.js`（新增，172 項）、`test_u3_creation_wizard`（126）、`test_u2_level_page`（58）、`test_plush_races`（303）、`test_plush_adapter`（924）、`test_plush_classes`（118）、`test_level_timeline`（66）、`test_race_subrace_rogue_tools`（53）、`test_levelup_ui_jsdom`（94）、`test_levelup_wizard`（219）、`test_level_history`（211）、`test_level_rules`（1444 assertions）、`test_levelup_all_classes`（2875）全綠 | 現有 level-rules／level-history |
| U3 | 建角精靈，**第一步先職業**；能力值四種方式都支援 | U2 的逐級元件 |
| U2 進度（2026-12-10，SW v34）：**故事背景加入子種族選單；盜賊工具熟練清晰化**——主種族選單不變，選定後依 `races.json`（含同名多父如精靈 PHB／贊迪卡／卡拉德許的子種族合併）列出子種族，逐項以自身來源過濾；同名不同來源（例：海精靈 MTF／UA）以「海（Sea｜魔鄧肯）／海（Sea｜UA 精靈）」區分，儲存字串只在同名有歧義時寫成「名（來源代碼）」，例如「海（MTF）」，以免 legacy「木精靈」被誤解；切換主種族清掉不相符子種族、相容或 legacy 字串原樣保留，空白佔位子種族不列（不會空選單）。檢視狀態顯示「父種族·子種族」。技能頁新增「工具熟練與專精」呈現：盜賊（含兼職）Lv1 起把盜賊工具列為「職業自帶，不是背包裝備」，只讀 `profTool`／不寫背包、不新增平行欄位；盜賊專精（任一級 `choices.expertise` 或 levelLog）另行標示「熟練加倍」，並註明不是首次取得熟練。`class-choices.json` 盜賊／吟遊詩人專精 `label_zh` 改為「專精（熟練加倍）」、`help_zh` 明示加倍語意（≤40 字，符法務測試）；升級精靈專精步驟加註說明。回歸：`archive/dev-scratch/test_race_subrace_rogue_tools.js` | 無（顯示／文案，未動引擎） |
| U1 進度（2026-12-10，SW v35）：**布偶頭像補齊所有種族與子種族**——新增可組合部件庫 `shared/plush/parts-race-extras.js`（布料、耳型、角、尾、翅羽、吻部／獠牙、鱗片斑紋、鰭、美人魚尾／馬身／蛇身、光環、元素髮、鉚釘、骷髏／縫合、吻喙等）與資料表 `shared/plush/parts-race-dataset.js`：`races.json` 全部 73 個種族名（含人類式）明列對應造型、106 筆有名子種族全部明列變體；世界觀版本（精靈贊迪卡／卡拉德許、Merfolk／Goblin／Vampire／Human 各世界）各自有對應；子種族以父種族為基礎只改布料／髮色／耳型／小細節（海精靈鰭耳加水色、卓爾深膚、木精靈葉髮、各元素裔、矮人／半身人／地侏子種、提夫林各領主、龍裔十色等）。`renderDoll(raceId, build, variant?)` 保持向後相容；`adapter.js` 解析 `ch.race`（中／英／未翻譯英文／世界觀括號）與 `ch.subrace`（海／海（MTF）／海（海｜MTF）／legacy 木精靈／英文），cache key 含變體；有上傳 avatar 仍優先。只用可組合向量部件，無 emoji／文字 glyph。預覽：`concepts/plush-races-preview.html`。回歸：`archive/dev-scratch/test_plush_races.js` | 無（顯示層，未動引擎／資料／存檔） |

| 2026-12-10 種族外觀修正 A（身形與特徵）：新增 `shared/plush/parts-race-forms.js`（預設腿、蹼腳、魚尾、四腳馬身、蛇尾、臉頰鱗片、帽角鉚孔）與 `shared/plush/parts-race-feats.js`（小牛吻部＋鼻環、短彎象鼻、小龍吻部與尾、蓬毛大耳與上翹獠牙、羽翼與羽毛質感、乾淨骷髏）。`doll.js` 的軀幹改為 `legs`→`lower`→預設腿三選一，特身形不再疊加人腿與鞋；魚尾／馬身保留原繪製錨點供舊測試相容。人魚（含贊迪卡、伊夏蘭）、賽壬改魚尾；半人馬四腳馬身；梭螺魚人保留人腿改蹼腳＋側鰭；狗頭人牛角改為穿帽可見並補尾／龍吻／鱗片；米諾陶小牛鼻片＋鼻環；洛卡桑象鼻改短彎置於嘴側；熊地精大毛耳＋獠牙＋亂毛；艾文／阿蘭寇拉／天狗加背後翅膀、羽毛質感；骷髏改乾淨縫線、無飄離骨片。`renderDoll`／`PlushDoll` API、兼職主造型＋最多 2 配飾、avatar 優先不變；子種族區分由另一任務處理。測試新增 7b–7f（172 項全綠）。 | 無（顯示層，未動引擎／資料／存檔） |
| 2026-12-10 種族外觀修正 A2（視覺缺陷複修，headless Chromium 實渲染驗證）：魚尾改為單一連續布尾＋收束分叉尾鰭，最底 y252（viewBox 下緣 256）不再被剪裁，取消兩片側鰭與舊尾鰭疊層；人魚、賽壬、贊迪卡／伊夏蘭變體改用 `fishTail(...)` 帶各自布料色（以前變體只改 fabric、魚尾仍用基礎色）。半人馬馬身胸線升至 y176 與人身自然相接，四腳止於 y238、深色蹄至 y246，加地面陰影，尾巴改細線不與腿重疊。刪除 `minotaur-amonkhet` 繼承自 `minotaur` 的多餘 `detail: P.furRuff`（會疊粉棕片擋嘴）。洛卡桑象鼻改從 y125 起、在嘴右側收彎，不再遮眼／嘴；艾文／阿蘭寇拉／天狗加 `plainHead`（不畫頭頂斜置補綻圓片）並補 `crownFeathers` 三片冠羽；`featherWings` 內緣改 x68／x132，肩膀交接乾淨。梭螺魚人蹼腳改扇形三蹼＋筆直小腿，腳尖止於 y252 不再與衣擺／披風底座重疊；側鰭移回 back 層。修回 `doll.js` 布偶頭 path 被誤寫成 `d="M${HEAD}"`（產生 `MM…` 無效路徑、整個頭與眼消失）的錯誤。測試新增 7g（12 個下身形 y<=253 不剪裁、無重複尾／臉片、鳥冠無重複圓片、蹼腳不越界），並以舊檔作負對照確認會報 y=276／258 失敗；`test_plush_races.js` 190 項全綠，另 4 套件回歸全過（adapter 924 dolls、level_timeline 66、race_subrace_rogue_tools、levelup_ui_jsdom）。`parts-race-forms.js` 另補 `P.mermaidTail = P.fishTail` 向後相容別名。 | 無（顯示層，未動引擎／資料／存檔；未改版本號 v35／v2.9.4 · Build 1210.2） |
| 2026-12-10 種族外觀修正 B（子種族外觀差異化，headless Chromium 實渲染驗證）：新增子種族部件庫 `shared/plush/parts-race-subs.js`（角形 18 種：龍裔直角／彎角／分叉／後掠／短角／里拉／鉤角／鹿角／分叉鹿角／新月，提夫林小角／王冠刺／冰晶／火焰／晶石／光環／環紋／蝠耳）與 `parts-race-subs-3…10.js`（龍裔頭冠鰭、臉頰鰭／觸鬚、鼻角、金屬光澤貼片；精靈月形額飾／葉冠／卓爾白長髮／水精靈貝殼額環（鰭耳）／雅靈四季花冠／影靈珠網／艾瑞尼骨簪／維歐諾爾戰帶／玖瑞加珠纏帶／慕達雅木環／特裘如葉脈頭巾／畢莎塔爾鳥羽／法達拉爾耳釘／翼精靈翅簇；矮人麻花鬍／長雙辮／灰光頭；半身人短髮帽／紅扁帽／羽毛髮飾＋赤腳／大毛腳；地侏蘑菇帽／工匠護目鏡／光頭；Shifter 爪痕／上翹獠牙／肩甲片／山羊角／強壯條紋腿／耳尖簇毛／豹斑；龍紋貼布 12 種幾何圖形放外臉頰；人類側髮、凱爾頓角戰帶、依尼翠布帶；元素裔四種不同元素髮形），由 `parts-race-subs-2.js` 以 `Object.assign` 疊上既有 `RACES.<race>.variants.<id>`。`doll.js` 新增圖層：尾（back 前）、`feet`（腿後）、`own`（軀幹上）、`orn`（鬍後、帽／角前）、`mark`（最後），並讓部件在 render 時讀取最終 look（自有角與布料色）；帽子仍以角洞讓角穿出。`renderDoll`／`PlushDoll` API 與子種族字串解析不變。測試新增 11–15（去顏色後同族子種兩兩不同、12 龍紋圖形互異、角類戴戰士／法師帽仍有角、201 組子種×職業合法且座標在 viewBox 內、眼／嘴不被蓋、載入順序）；`test_plush_races.js` 254 項全綠，另 4 套件回歸全過。 | 無（顯示層，未動引擎／資料／存檔；版本維持 v35／v2.9.4 · Build 1210.2） |
| U1 進度（2026-12-10，SW v36）：**布偶頭像 13 職業專屬服裝（第二階段 A）**——新增 `shared/plush/class-barbarian／bard／cleric／druid／monk／paladin／ranger／sorcerer／warlock.js`（載入於 `class-generic.js` 之前，`class-generic.js` 只作未被覆蓋職業的單色布衣後備）：野蠻人＝皮草披肩＋交叉皮帶＋雙刃大斧、吟遊詩人＝褶邊雙排扣＋羽毛軟帽＋魯特琴、牧師＝白法衣藍聖帶＋太陽徽＋戰錘、德魯伊＝短葉纖束腰衣＋葉冠＋活木杖（短身保持魚尾／馬身可見）、武僧＝開襟束腰衣＋紅腰帶＋紅頭帶＋布綁拳／長棍、聖武士＝鋼胸甲藍罩袍＋冠盔＋長劍鳶盾、遊俠＝層疊皮甲＋兜帽＋箭筒／長弓、術士＝火焰紋長袍＋肩冑＋浮空魔力球、邪術師＝破邊長外袍＋尖角兜帽＋契約書與燭。各職業保留 `subs:{}` 供 B 部分子職業；腰間配飾約 40x40 以 0,0 為中心，兼職主造型（最高級、同級先列）＋最多 2 配飾與上傳 avatar 優先不變。版本升為 SW `dnd-v2-v36`、`v2.9.5 · Build 1210.3`。預覽：`concepts/plush-classes-preview.html`（13 職業×人類／精靈／矮人／提夫林／人魚／半人馬＋兼職例＋放大對照）。回歸：`archive/dev-scratch/test_plush_classes.js`（A 時 58 項、B1 後 92 項）及既有 5 套件全綠 | 無（顯示層，未動引擎／資料／存檔） |
| 2026-12-10 職業服裝 B1（子職業細節第一批）：新增 `shared/plush/subclass-alias.js`（靜態對照表，不 fetch json）：13 職業 101 個子職業（`data/classes.json` 44 個＋`data/class-choices.json` 全表）→ 100 個 kebab 短 id（`barbarian` Path of Wild Magic 與 `sorcerer` Wild Magic 共用 `wild-magic`），可接受英文全名（大小寫不分）、去前綴短名（Berserker／Lore／Knowledge…）、中文名及來源標註（（PHB）／(TCE)／【XGE】全半形）；子職業屬他職業或未知回 null。`adapter.js` 的 `SUB_ALIAS` 改為查表且以主職業驗證（兼職配飾職業不帶子職業），`arcane-trickster` 保留。新增 7 個細節檔 `subs-artificer／barbarian／bard／cleric／druid／fighter／monk.js`（各自緊接 class 檔載入、`Object.assign` 到 `CLASSES.x.subs`），共 23 個子職業：奇械師＝藥水瓶／小炮台／鐵犬夥伴／加大肩甲＋護手章；野蠻人＝紅色怒氣弧＋牙飾／熊耳兜帽＋爪印徽；吟遊詩人＝卷軸／小盾＋三角旗；牧師＝書、葉心、太陽、三葉、雲＋閃電、面具、劍環七種不同聖徽（掛繩浮於肩側）；德魯伊＝小花盆／新月吊飾＋月牙布徽；戰士＝獎杯綢帶＋月桂／戰術骰／符文光圈；武僧＝掌印貼片／暗影面罩＋煙痕／四元素小球。`doll.js` 子職業圖層（最上層）沿用不變；新測試 10–14（對照表、build 解析、23 個 detail 合法性、viewBox 內、去色兩兩不同、負對照），`test_plush_classes.js` 92 項全綠；負對照（舊 adapter／缺 subs 檔）會失敗。預覽 `concepts/plush-classes-preview.html` 加子職業區。 | 無（顯示層，未動引擎／資料／存檔；版本維持 SW v36／v2.9.5 · Build 1210.3） |
| 2026-12-10 職業服裝 B2（子職業細節第二批）：新增 7 個細節檔 `subs-paladin／ranger／rogue／sorcerer／warlock／wizard／wizard-transform.js`（法師拆兩檔，均緊接 class 檔載入、`Object.assign` 到 `CLASSES.x.subs`），共 20 個子職業：聖武士＝白金光環＋百合聖徽／桂冠（頭頂）＋雙肩常春藤／黑紅三角旗＋歪斜頭盔紅光；遊俠＝胸前獸牙爪項鍊／左鷹右狼小夥伴；盜賊＝金幣袋（神偷）／兜帽紅巾＋腰側毒瓶（刺客，詭術師保留不動）；術士＝臉頰外側龍鱗＋小龍翼／彩虹螺旋火花；邪術師＝水晶翅＋五瓣花／硫磺紋＋火焰尾／觸手小章魚；法師 8 學派＝防護圓罩、咒法傳送門、水晶球、愛心螺旋、火球、面具＋鏡光、小骷髏、賢者之石；各放臉旁 x6–58／x150–202 的留白帶外或頭頂 y88 以上。同時修 B1：牧師生命領域由綠葉心改為粉紅毛氈愛心聖徽（虛線縫線，與知識／光明同在左側 x<60，自然仍右側葉片）；狂戰士腰間雙牙放大 1.5 倍。新測試 15–19（本批 20 個 detail 合法／viewBox 內／不覆眼嘴（含貼臉 margin 例外）、`classes.json` 44 個全有 detail、build 中英解析、去色兩兩不同、載入順序、版本字串），`test_plush_classes.js` 118 項全綠；另 5 套件全過。預覽 `concepts/plush-classes-preview.html` 加 B2 六列。 | 無（顯示層，未動引擎／資料／存檔；版本維持 SW v36／v2.9.5 · Build 1210.3） |

| U4 | 建角精靈裝備、身份步驟；資源 UI 共用元件（L6） | U3 |
| U5 | 舊版路徑保留／兼容核對（L4、L5）；是否封存另行確認 | 新舊資料及連結審核 |

## 10. 待 Tommy 確認

- ~~能力值方法~~：已決定四種都支援（2026-12-08 03:01 UTC）。
- 全站畫風是否走目前概念圖的羊皮紙／木框／封蠟、角色插畫方向？若希望偏其他美術風格，請提供參考圖。
- 首頁預設載入何種資料**非目前決策事項**；先改善整體視覺。
| 升級法術清單修正（2026-12-16，SW v40）：奧法詭術師／奧法騎士的 `expanded_class_list: wizard` 舊版被當成「全職業開放」，升級時戲法／法術混入 Psion、UA、牧師、德魯伊等全部 54 戲法／87 個 1 環；`level-rules.spellsAvailableFor` 改為改用該職業（wizard）的 `spell_index` 包含／排除名單（25 戲法／36 個 1 環），魔法奧秘仍全職業。升級精靈法術勾選：選滿後其餘勾選框停用並顯示「已選滿」，超額 change 事件會把原生勾選還原（舊版 Vue 狀態不變不重繪，畫面留勾像沒上限）；長法術名改換行不截斷。版本：SW `dnd-v2-v40`、`v2.9.9 · Build 1216.2`。回歸：`archive/dev-scratch/test_levelup_spell_pool.js`（新增，38 項）＋原 13 套全綠。未做：奧法騎士／詭術師的學派限制（防護／塑能、惑控／幻術）與詭術師必帶法師之手仍未強制 | level-rules |
| 職業與等級排版修正（2026-12-16，SW v41）：① 特性 `summary` 原生三角形用 `list-style-position: outside` 會懸到左側蓋住「N 級」徽章 → 改 `list-style:none`＋自繪 `::before` mask 箭頭（緊貼文字、展開轉向、reduced-motion 才動畫）；② 頂部「升級」與頁內「升一級」重複 → 在職業與等級檢視頁隱藏頂部捷徑（`data-levelup-top`），其他分頁照常保留。版本：SW `dnd-v2-v41`、`v2.9.10 · Build 1216.3`。回歸：`archive/dev-scratch/test_layout_levels.js`（新增）＋`test_u2_level_page` 更新 | index.html / plush-theme.css |
| 三分之一施法者學派限制（2026-12-16，SW v42）：`level-rules.schoolRuleFor／checkSchoolPicks／isOffSchool`——魔能騎士已知法術限防護／塑能、詭術師限惑控／幻術；3、8、14、20 級各 1 個不限學派名額（累計計算，已知法術單職業取 spellbook、兼職取該職業 levelLog）；戲法不限學派；詭術師未會法師之手時戲法必含法師之手。升級精靈 `setSpells` 回 `SPELL_SCHOOL_LIMIT`／`SPELL_REQUIRED_CANTRIP`；步驟帶 `schoolRule`，UI 顯示規則說明、剩餘名額、每個法術學派標籤、法師之手「必選」並置頂，越界法術在名額用完時停用。等級紀錄編輯也接同一檢查（但該處目前不會為三分之一施法者要求法術數，屬既有限制）。未做：升級時換掉 1 個已知法術。回歸：`archive/dev-scratch/test_school_limit.js`（32 項） | level-rules / levelup-wizard |
| 技能簡短說明（2026-12-16，SW v43）：技能選項旁加一句原創簡述（非規則原文），涵蓋三處：① 技能分頁檢視模式每張卡上層維持星號／名稱／屬性＋專精／覆寫／數值，下層加說明（`data-skill-desc`、`skill-desc-view-<技能>`，名稱仍 `truncate`，說明完整換行不截斷）；② 技能分頁編輯模式同樣上下兩層（`skill-desc-edit-<技能>`），熟練 checkbox 加 `id='skill-prof-<技能>'`、名稱改 `label[for]` 連動、`aria-describedby` 指向說明；③ 建角精靈「職業技能」勾選清單（`createSkillPool`）每項名稱下方加說明（`create-skill-desc-<技能>`、`data-create-skill-desc`），checkbox 的 `aria-describedby` 同時指向說明 id 與（錯誤時）`create-skill-err`，label 改 `items-start` 對齊第一行，維持兩欄。資料放 `data/option-summaries.json` 頂層 `skills`（18 項，鍵與 `core-rules.json` 的 `SKILLS.zh` 一致），`v2/app.js` 讀入 `optionSummaries.skills` 並匯出 `skillDesc(zh)`（`skillAttrZh` 旁）。無 emoji／文字符號圖示／線條 icon。版本：SW `dnd-v2-v43`、`v2.9.12 · Build 1216.5`。回歸：`archive/dev-scratch/test_skill_desc.js`（新增，34 項）＋既有 16 套件全綠 | option-summaries.json / index.html / app.js |
| 法術簡短說明（2026-12-16，SW v43 不變）：法術與戲法選項旁加一句原創簡述（非規則原文），資料放 `data/spell-summaries.json` 頂層 `spells`（505 項，鍵為 `spells.json` 的 `name_en`；不分版本，`v2/app.js` 以 `loadRuleJson(...,'spell-summaries.json')` 讀入 `spellSummaries` 並匯出 `spellSummary(x)`，接受字串或法術物件，物件無 `name_en` 時以 `id`／`name`／`name_zh` 對回已載入法術清單）。四處位置：① 建角精靈法術 fieldset（`createCantripPool`／`createLevel1SpellPool`）每個選項名稱下加 `[data-create-spell-desc]`（`create-cantrip-desc-*`／`create-spell-desc-<組>-*`），label 改 `items-start`，checkbox `aria-describedby` 同時含簡述 id 與錯誤 id（`createSpellErrorId(g)`，空白分隔）；② 升級精靈法術步驟 `#lu-spell-options` 名稱與「必選」「學派」標籤後、同一 `min-w-0` span 內加 `[data-lu-spell-desc]`（`lu-spell-desc-<組>-<name_en>`），checkbox `aria-describedby` 指向它，原有 `data-lu-spell`／`data-lu-required`／`data-lu-school`／停用邏輯不變；③ 法術分頁檢視模式每張「已準備／習得法術」卡名稱列下、`spell.desc` 前加 `p[data-spell-summary]`（`text-[11px] leading-snug text-gray-600`），原完整說明與展開按鈕保留；④ 法術分頁編輯模式「法術書 (目前習得)」每列與「新增法術」搜尋清單每項名稱下加同樣 `p[data-spell-summary]`，原 `entries_zh[0]` 的 `line-clamp-2` 預覽保留在其後。簡述樣式四處皆完整換行不截斷（`block text-[11px] leading-snug text-gray-500`／`text-gray-600`），載入失敗靜默留空。SW `ASSETS` 加 `'../data/spell-summaries.json'`（`dnd-v2-v43` 不變、版本號未改）。回歸：`archive/dev-scratch/test_spell_desc.js`（新增，48 項） | spell-summaries.json / index.html / app.js / service-worker.js |
