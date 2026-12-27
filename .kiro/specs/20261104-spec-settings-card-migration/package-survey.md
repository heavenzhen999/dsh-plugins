# 设置卡「草稿 → 实时写入」迁移 · 6 包改造面勘察

勘察范围：`release-20261030` worktree，只读，未改任何代码。样板卡 = `packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx`（122 行，已迁移）。
壳真源 = `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx`（239 行）。

## 0. 壳的硬约束（决定后面全部结论）

| 事实 | 位置 |
|---|---|
| `commit` **只走** `scope.set(field, next)`，单段字段名，**不碰** `mutate` | shell L164-199（`const writer = scope.set` L182；注释 L187-188） |
| 同值判据是 `section[field] === next`（引用/严格相等），对象与数组**必不相等** → 每次 commit 都发写 | shell L166-168 |
| `mutate?` 仍在 `SettingsScopeFace` 上，但新壳不使用 | shell L51 |
| `disabled` = 任一写 inflight 或 `writable === false` → 全卡控件同时禁用（非按字段） | shell L204-205 |
| `statusOf(field)` 以字段名为键维护 marks | shell L201 |
| chrome 文案全部来自共享 `SHELL_TEXT`/`SHELL_KEY`，消费包字典不再需要 chrome 键 | shell L21、L101-105 |
| shell 自述「各包现存配置键全是标量，故不再承担深路径降级」 | shell L46-47 —— **本文件 §1/§5 证明这句不成立** |

## 1. 总览

| 包 | 卡文件 | 行数 | render prop 解构行 | 取值行（getSnapshot） | 兜底常量 | `CONFIG_DEFAULTS` | 可写字段 | 主缺陷 |
|---|---|---|---|---|---|---|---|---|
| dsh-cost-panel | `client/settings/cost-panel-settings-card.tsx` | 253 | L248 | L212（+ `toShellScope` L454） | 无（`?? {}` L213 + `initialDraft` L224） | **无** | 19（含 3×6 深路径） | 4 |
| dsh-figma-mcp | `figma-mcp-settings-card.tsx` | 282 | L277 | L259 | `UNAVAILABLE_SNAPSHOT` L76、`INITIAL_DRAFT` L73 | 有（`config.ts:47`） | 1 | 1 |
| dsh-git-worktree | `worktree-settings-card.tsx` | 162 | L127 | L106（无 uSES） | `makeFallbackScope` L73 | **无** | 4 | 3 |
| dsh-open-in-editor | `open-in-editor-settings-card.tsx` | 632 | L461 | L406 / L419 / L478 | `DEFAULTS` L70、`EMPTY_*` L73/L75 | **无** | 4（其中 2 个数组） | 3 |
| dsh-session-notification | `notifications-section.tsx` | 409 | L291 | L159-160 | `DEFAULT_DRAFT` L106 | **无** | 9（1 + 4×2） | 2 |

主缺陷合计 **15** 条。条形统一口径：阻断「删掉 `buildOps`/`draft` 后直接 `checked={value.x}`」的设计问题。

---

## dsh-cost-panel

**① 卡文件**：`packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx`，253 行。
render prop 解构 **L248**：`{({ draft, setDraft, disabled }) => (`；主组件 L210 `{ scope, api, t }`；壳调用 L237-251（`titleKey` L240、`descriptionKey` L241、`buildOps` L246）。
旧面存活点：`buildOps` 导入 L44/L63、`buildOps(current, draft)` L233、`titleKey/descriptionKey` L240-241 —— 全部要删。

**② 当前值来源**

| 行 | 形态 | 用途 |
|---|---|---|
| L211 | `useCallback((l) => scope.subscribe(l), [scope])` | 订阅 |
| L212 | `useSyncExternalStore(subscribe, () => scope.getSnapshot())` | 取 **value**（裸箭头，未把 `getSnapshot` 提出，每次新闭包） |
| L213 | `snapshot.value ?? {}`（`useMemo`） | diff 基线 `current` |
| `settings-model.ts` L454 | `getSnapshot: () => scope.getSnapshot()` | `toShellScope` 转发给壳（壳自己再读一次） |
| `settings-model.ts` L456-463 | `mutate` 分支 | 壳改用 `set` 后**不可达** |

**③ 兜底常量**：无 `UNAVAILABLE_SNAPSHOT`、无 `makeFallbackScope`。缺省用 `snapshot.value ?? {}`（L213，每次新建对象；因只喂 `useMemo` 不直接喂 uSES，暂未炸）+ `initialDraft` `useMemo` **L224-230**：`{ providers: {}, refreshMs: DEFAULT_REFRESH_MS }`，`DEFAULT_REFRESH_MS` ← `shared/types.ts:246`（`300_000`，与 `MIN/MAX_REFRESH_MS` L249/L252 同处）。

**④ 默认值真源：没有 `CONFIG_DEFAULTS`**，且**三处并存**：

- `src/shared/config.ts`：`DEFAULT_WARN_THRESHOLD` L48、`DEFAULT_LOW_THRESHOLD_PERCENT` L53、`DEFAULT_PROGRESS` L56、`DEFAULT_QUOTA_CONFIG` L66；
- `src/client/components/settings/settings-model.ts`：`DEFAULT_WARN_THRESHOLD` L30、`DEFAULT_LOW_THRESHOLD_PERCENT` L33、`DEFAULT_PROGRESS` L36、`DEFAULT_QUOTA_CONFIG` L48 —— **与 shared 逐键重复的第二套**；
- `src/behaviors/config.ts` 的 `.default(...)`：L84-86、L105-108 引用常量 ✅，但 **L127 `refreshMs … .default(300_000)` 是字面量**（与 `DEFAULT_REFRESH_MS` 重复）、**L72 `.default('rolling')` 是字面量**（与 `DEFAULT_PROGRESS.dimension` 重复）。

**⑤ 类型可选性**（`settings-model.ts`）

| 类型 | 字段 | 可选性 |
|---|---|---|
| `CostPanelSettings` L116-119 | `providers` | 可选 `Partial<Record<PanelProviderId, ProviderRowValue>>` |
| | `refreshMs` | 可选 `number` |
| `ProviderRowValue` L91-107 | `apiKey` / `baseUrl` / `warnThreshold` / `lowThresholdPercent` / `progress` / `quota` | **全部可选** |
| `CostPanelDraft` L139-141 | 继承上述 + `providerEdits?` | 全可选 |
| `ProviderEditState` L122-131 | 5 个 `*Text?: string` | 全可选（纯 UI 中间态） |

→ `checked={value.x}` 不适用（无开关）；但 `value.providers?.deepseek?.warnThreshold ?? DIFF` 的 `??` 不可省。

**⑥ 文案层**：`src/client/i18n/index.ts` 193 行，形态 = **`zh` 字面量对象 L19 + `export type CostPanelKey = keyof typeof zh` L106 + `en: Record<CostPanelKey, string>` L109**（非 `KEYS` 数组、非 `KEY` 常量对象）。
当前持有 **8 个壳 chrome 键**：`settings.loading` / `settings.save` / `settings.discard` / `settings.unsaved` / `settings.saveSucceeded` / `settings.saveFailed` / `settings.saveRejected` / `settings.saveFailedMark`。
注册点：`src/client/index.ts:97` `ctx.effect(() => ctx.locale.register(NS, { zh, en }), …)`。

**⑦ 字段清单（19 个可写标量）**

| 组 | 字段 | 控件 |
|---|---|---|
| 卡级 | `refreshMs` | `Select`（`REFRESH_MS_OPTIONS` L153-159） |
| ×3 provider（deepseek / opencode-go / openrouter） | `providers.<id>.warnThreshold` | `<input type="number">`（provider-panel L83） |
| | `providers.<id>.lowThresholdPercent` | `<input type="number">`（L203，仅 opencode-go 显示） |
| | `providers.<id>.progress.dimension` | 单选 Pill（`PROGRESS_DIMENSIONS.map` L240/255，仅 opencode-go） |
| ×1 provider（opencode-go） | `providers.<id>.quota.{rolling,weekly,monthly}MinAvailablePercent` | 3 × `<input type="number">`（L223 区） |

**⑧ 多字段写回边界（关键争议）**

`providers` 是 **对象**（`Partial<Record<PanelProviderId, ProviderRowValue>>`），其下 6 个字段是 **3 段深路径** `['providers', id, field]`（`settings-model.ts` buildOps 内逐条 push，L380-396 区）。

- `commit(field, value)` → `scope.set(field, …)` **只接受单段标量字段名**（shell L187-188 注释、L52 签名）→ **深路径无法承载**。
- 唯一能塞进 `commit` 的是 `commit('providers', 整表)`：语义上等于整节点替换，而 `CostPanelSettings.providers` 是 partial，整表替换会**静默丢掉未列出的 provider 行**；且 `section['providers'] === next` 恒 false（L168）→ 每次交互必发写。
- 结论：**cost-panel 无法用现壳的 `commit` 完成写回**，必须给壳补 `mutate(ops)` 通路（或 `commitPath(path[], value)`）。`toShellScope` 的 `mutate` 分支已写好在 `settings-model.ts:456-463`，只差壳肯用。

**⑨ 卡体 props 形状**：`SettingsCardBodyProps` **L106-115**（`api`、`t`、`draft` L109、`setDraft` L110、`disabled`、`savedAt` L113），函数 `SettingsCardBody(props)` **L117**，解构 **L118**。
迁移中去留：`draft`/`setDraft`/`savedAt` 删；`api`（`ApiClient`，与写入无关，保留）；`t` 保留；需新增 `commit`/`statusOf`。

**主缺陷 4 条**：① 深路径 `providers.*` 无法用单段 `commit`；② `toShellScope`+`onSaved`+`savedAt`+`clearTransientDrafts` 链在实时写入下失效（`savedAt` 无「保存」事件可挂）；③ 默认值三处并存（shared / settings-model / behaviors 字面量）；④ `providerEdits` 文本中间态在「无草稿」世界里无处存（空串=缺省语义靠它）。

---

## dsh-figma-mcp

**① 卡文件**：`packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`，282 行。
render prop 解构 **L277**：`{({ draft, setDraft, disabled }) => (`；主组件 L249 `{ t, scope }`；壳 L267-280（`titleKey={TITLE_KEY}` L269、`descriptionKey` L270、`buildOps` L275）。
旧面存活点：`buildOps` L96-101、`current` L262、`buildOpsForDraft` L263。

**② 当前值来源**

| 行 | 形态 | 用途 |
|---|---|---|
| L255-258 | `subscribe`（scope 缺席 → 空函数） | 订阅 |
| **L259** | `getSnapshot = scope === undefined ? UNAVAILABLE_SNAPSHOT : scope.getSnapshot()` | 取 value |
| L260 | `useSyncExternalStore(subscribe, getSnapshot)` | — |
| L262 | `snapshot.value ?? INITIAL_DRAFT` | diff 基线 |

status / revision 卡内均**未读**（壳内部自读）。

**③ 兜底常量**：`INITIAL_DRAFT` **L73** = `{ ...CONFIG_DEFAULTS }`；`UNAVAILABLE_SNAPSHOT` **L76-79** = `{ status: 'unavailable', revision: undefined }`（常量，稳定引用）。

**④ 默认值真源**：**有 `CONFIG_DEFAULTS`**，`src/shared/config.ts:47-49`（`Required<ConfigValues>`，`{ enabled: false }`），注释 L46 明确「schema 默认值 / patch `insert.config` / 卡 `initialDraft` 三处必须一致」。`src/behaviors/config.ts:37` `.default(CONFIG_DEFAULTS.enabled)` —— **用常量，无字面量** ✅。

**⑤ 类型可选性**：`ConfigValues` `config.ts:42-44` 仅 `enabled?: boolean` —— **可选**。→ `checked={value.enabled}` 需 `?? CONFIG_DEFAULTS.enabled`（卡内现有 L196 即此写法）。

**⑥ 文案层**：`src/client/i18n/index.ts` 106 行，形态 = **`zh` 字面量 L26 + `FigmaMcpKey = keyof typeof zh` L58 + `en: Record<…>` L61**；`NS = ENTRY_ID` L24。
持有 **8 个 chrome 键**（同 cost-panel 那 8 个）。注册点：`src/client/index.ts:61`。

**⑦ 字段清单（1 个）**：`enabled` —— `Switch`（L195-199）。卡体另有只读运维面：桥状态探测 `fetch(FIGMA_MCP_ROUTES.status)` L149-163、测试按钮 `runTest` L165-187 —— 与本迁移无关，保留。

**⑧ 多字段写回边界**：单标量，`commit('enabled', next)` 直接可用（本包是 6 包里最干净的一个）。

**⑨ 卡体 props 形状**：`FigmaMcpSettingsBody(props: { t: Translate; draft: FigmaMcpSettings; setDraft: (next) => void; disabled: boolean })` **L133-138**，解构 L139。调用点 L278。删 `draft`/`setDraft`，加 `value`/`commit`。

**主缺陷 1 条**：`scope` 在 props 上**可选**（L55-58），卡在 L265/L218 处 `return null` 早退；新壳 `scope` 必填 —— 直接迁移会丢掉 fail-open 分支（须决定：注册点保证非空，还是壳侧保留可选）。

---

## dsh-git-worktree

**① 卡文件**：`packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx`，162 行。
render prop 解构 **L127**：`{({ draft, setDraft, disabled }): ReactNode => {`；主组件 L94 `{ t, scope }`；壳 L116-160（L124 `initialDraft`、L125 `buildOps`）。
**无独立卡体组件**：四行 `SettingRow`+`Switch` 内联在 L135-156。

**② 当前值来源：本包不用 `useSyncExternalStore`**

| 行 | 形态 | 用途 |
|---|---|---|
| L68-70 | `readDraft(draft)` = `readWorktreeSwitches({ getSnapshot: () => ({ status:'ready', value: draft }) })` | 把草稿折回快照形态再归一（fail-open 三态） |
| **L106** | `readWorktreeSwitches(cardScope)`（在 `buildOps` 内） | 取 current 做 diff 基线 |
| L128 | `readDraft(draft)`（render prop 内） | 卡体读值 |
| `switches.ts:24` | `scope.getSnapshot()` | 归一读面 |

卡内**没有** uSES、没有 subscribe 订阅 —— 重渲染完全交给壳。

**③ 兜底常量**：**`makeFallbackScope()` L73-86**：`status:'ready'` + `value:{ ...WORKTREE_SWITCH_DEFAULTS }` + `writable:false` + `set: undefined` + `mutate: undefined`，整体 `as unknown as SettingsScopeFace<WorktreeSwitches>`。宿主裁剪 ui-settings 时启用（L99-100）。**这套兜底与新壳冲突**：壳 L183-185 在 `scope.set === undefined` 时直接把字段标 `error`，「不可保存」会被渲染成「更新失败」。

**④ 默认值真源**：**无 `CONFIG_DEFAULTS`**。`src/shared/config.ts`（36 行）只有 `DEFAULT_DIR_NAME = '.dsh'` **L19** 与 `Config` 接口（`dirName` L35）。四开关默认值在 **`src/shared/worktree-switches.ts:31-36` `WORKTREE_SWITCH_DEFAULTS`**（4 键全 `true`）。`src/behaviors/config.ts`：L49-52 `.default(WORKTREE_SWITCH_DEFAULTS.x)` 用常量 ✅，L53 `.default(DEFAULT_DIR_NAME)` 用常量 ✅ —— **本包 schema 无字面量默认值**。

**⑤ 类型可选性**：`WorktreeSwitches` `shared/worktree-switches.ts:23-27` —— `showSessionBadge` / `showForkEntries` / `showArmingPanel` / `showWorkspaceMenuRow` **四字段全部必填 `boolean`**。→ 类型上 `checked={value.showSessionBadge}` 合法；**但端口（snapshot.value）是 `unknown`，运行时可能缺键**（`readWorktreeSwitches` 正是为此存在）。
卡侧 props 面 `SwitchesScope` **L44-47**：`getSnapshot()` 必填、`subscribe?`/`set?` 可选。

**⑥ 文案层**：`src/client/i18n/index.ts` **481 行**，形态 = **`WORKTREE_KEYS = [...] as const` 数组 L19-178（key 集真源，`WorktreeKey = (typeof WORKTREE_KEYS)[number]` L179）+ `zh` L184（以数组键计算属性）+ `en` L334** —— 6 包里唯一数组驱动的包。
持有 **8 个 chrome 键**。注册点：`src/client/index.ts:195`（注意：在该文件 384/415 还有两处 `ctx.slots.register`，勿混）。

**⑦ 字段清单（4 个，全 Switch）**：`showSessionBadge`（徽标）、`showForkEntries`（fork 条目）、`showArmingPanel`（装载面板）、`showWorkspaceMenuRow`（工作区菜单行）。驱动源 `WORKTREE_SWITCH_KEYS`（`shared/worktree-switches.ts:13-19`）。注意 `dirName`（`shared/config.ts:35`）**不在卡面**。

**⑧ 多字段写回边界**：4 个独立布尔标量 → `commit(key, next)` 天然可承载；但 `checked` 右值必须走 `readWorktreeSwitches` 的 fail-open 归一（`!== false`），不能写 `value[key]`（否则「未写入」被显示成关闭，这是本包 L61-63 已记录的坑）。

**⑨ 卡体 props 形状**：无卡体组件；render prop 内部闭包用 `{ draft, setDraft, disabled }`（L127-132）。删 `draft`/`setDraft`，改用 `value` + `commit` + 保留 `disabled`。

**额外必查 —— `readWorktreeSwitches` 调用点（生产 6 处 + 测试 3 处）**

| 位置 | 传的实参 |
|---|---|
| `src/client/index.ts:377` | `scope`（`enabled = … .showSessionBadge`） |
| `src/client/index.ts:504` | `scope`（`.showWorkspaceMenuRow` 门控） |
| `src/client/index.ts:535` | `scope`（`.showForkEntries` 门控） |
| `src/client/index.ts:579` | `scope`（`.showArmingPanel` 门控） |
| `worktree-settings-card.tsx:69` | 合成读面 `{ getSnapshot: () => ({ status:'ready', value: draft }) }` |
| `worktree-settings-card.tsx:106` | `cardScope`（真实 scope 或 fallback） |
| `tests/client/components/settings/switches.spec.ts:14/18/23` | `undefined` / `{status:'loading'}` / 显式 false 的 scope |

**主缺陷 3 条**：① `WorktreeSwitches` 必填 vs 快照可能缺键 → `checked` 必须经 fail-open 归一，不能直取 `value.x`；② `makeFallbackScope` 的「不可保存」在实时写入下退化为「更新失败」红标，需壳补只读态；③ 卡不用 uSES、全靠壳重渲染，删除 `readDraft(draft)`（L68-70）后 `write()` 归一逻辑要重写。

---

## dsh-open-in-editor

**① 卡文件**：`packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx`，**632 行（6 包里最大）**。
render prop 解构 **L461**：`{({ draft, setDraft, disabled }): ReactNode => {`；主组件 **L372-375** `{ openInEditorSettings: scope, t }`（注意 scope 的 prop 名是 `openInEditorSettings`）；壳 L451-460（`initialDraft={DEFAULTS}` L458、`buildOps={buildOps}` L459）。
旧面存活点：`buildOps` **L418-448**（44 行，含集合差逻辑）、`titleKey="settings.title"` L453、`descriptionKey` L454、`setDraft` L482/L513/L527/L623。

**② `scope.getSnapshot()` 每一处**

| 行 | 用途 |
|---|---|
| **L406** | `readScopeSnapshot = useCallback(() => scope.getSnapshot(), [scope])` → L407 uSES（**第三参也用** `readScopeSnapshot` 作 server snapshot）→ L408 派生 `commandNames` |
| **L419** | `buildOps` 内 `scope.getSnapshot().value ?? {}` → diff 基线 |
| **L478** | render prop 内 `scope.getSnapshot().value?.workspaceMenuItems ?? EMPTY_ITEMS` → **渲染期懒读**「已配置项」（不经 uSES，直接读） |

L400-404 有历史注释：必须箭头包装，否则裸传 class 实例方法丢 `this`（生产崩过）。

**③ 兜底常量**：`DEFAULTS` **L70** = `{ showMenuItems: true, showWorkspaceMenu: true } as const satisfies OpenInEditorSettingsView`（**只含两个开关，不含数组**）；`EMPTY_COMMANDS` **L73**；`EMPTY_ITEMS` **L75**（`readonly string[]`，注释 L72/L74：不得写 `?? []`，否则 `sameItems` 永远为假 → 恒脏）。**无 `UNAVAILABLE_SNAPSHOT`**。

**④ 默认值真源**：**无 `CONFIG_DEFAULTS`**。`src/shared/config.ts` 32 行（未见 `CONFIG_DEFAULTS` —— 逐行未核对，**未确认**其是否另有常量）。`src/behaviors/config.ts` 的 `.default(...)` **全是字面量**：L40-42（customCommand 三字段 `''`/`''`/`[]`）、**L50 `showMenuItems: z.boolean().default(true)`**、**L51 `customCommands … .default([])`**、**L52 `showWorkspaceMenu … .default(true)`**、**L53 `workspaceMenuItems … .default([])`**。→ 卡内 `DEFAULTS` 与 schema 默认值**双写且无交叉引用**。

**⑤ 类型可选性**：`OpenInEditorSettingsView`（**定义在卡文件内**，L62-67，不在 shared/config.ts）：

| 字段 | 可选性 | 值类型 |
|---|---|---|
| `showMenuItems` | **可选** | `boolean` |
| `customCommands` | **可选** | `CustomCommandEntry[]` |
| `showWorkspaceMenu` | **可选** | `boolean` |
| `workspaceMenuItems` | **可选** | `string[]` |

→ `checked={value.showMenuItems}` 不合法，须 `?? DEFAULTS.showMenuItems`（现写法 L462-463 即此）。

**⑥ 文案层**：`src/client/i18n/index.ts` 206 行，形态 = **`zh` 字面量 L55 + `OpenInEditorKey = keyof typeof zh` L128 + `en` L131**；`NS` L203。
持有 **9 个 chrome 键**（8 个通用 + **`settings.saved`**）。注册点：`src/client/index.ts:161`。

**⑦ 字段清单（4 个）**

| 字段 | 控件 | 值类型 |
|---|---|---|
| `showMenuItems` | `Switch`（L328 区） | 标量 boolean |
| `showWorkspaceMenu` | `Switch`（L328 区） | 标量 boolean |
| `customCommands` | 表格：`name`/`command`/`args` 三个 `type="text"`（L240）+ 上移/下移/删除按钮 | **数组对象** `CustomCommandEntry[]` |
| `workspaceMenuItems` | 复选框列表（`CheckItem` L338） | **字符串数组** `string[]` |

**⑧ 多字段写回边界（关键争议）**

- 两个开关：`commit('showMenuItems', next)` 可用 ✅。
- `customCommands`：值类型 **`CustomCommandEntry[]`**（对象数组）。`commit('customCommands', 整数组)` 语法上可行（`set` 接受任意 value），但 ① 每次按键都发一整表写；② 与 `sameCommands`（逐行等价）保护的「无变更不发写」语义冲突；③ 卡内 `CommandDraft`（L84-91，`args` 以空白分隔的单串、`uid` 只作键）是**纯前端中间态**，实时写入下「正在输入的半行」（`isCompleteDraft` L100 拒绝空 name/command）无处暂存。
- `workspaceMenuItems`：值类型 **`string[]`**，且写回值是**集合差**算出来的（`(配置 − removed) ∪ added`，L442-445）。`commit('workspaceMenuItems', items)` 会把「已配置但不在候选集里的 id 保留」这条双道防线丢掉；且 `removedByUser`（L382，卡内 `useState<ReadonlySet<string>>`）在无草稿世界里没有归属。

**⑨ 卡体 props 形状**：无独立卡体组件，render prop 内联 L461-630。子组件三处：`CustomCommandsTable({ entries, t, disabled })` **L140-148**、`ToggleRow(...)` **L299**、`CheckItem({ id, … })` **L338-346**。卡 props 接口 `OpenInEditorSettingsCardProps` **L78-81**（只有 `openInEditorSettings`）。

**主缺陷 3 条**：① 两个数组字段 + 集合差语义无法用单段标量 `commit` 直译；② `removedByUser` 与 `CommandDraft` 两个卡内中间态在实时写入下失去容器；③ L478 渲染期直接 `scope.getSnapshot()` 与受控面 `value` 形成双源（迁移后应统一读 `value`）。

---

## dsh-session-notification

**① 卡文件**：`packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx`，409 行。
render prop 解构 **L291**：`{({ draft, setDraft, disabled }) => {`；主组件（`NotificationsSection`）接收 `{ notificationsSettings, t }`；壳 L279-290（`t` 夹层 L282、`initialDraft={DEFAULT_DRAFT}` L288、`buildOps={(draft) => diffOps(snapshotValue, draft)}` L289）。
旧面存活点：`diffOps` L136-…（逐叶 op）、`resolve()` L115-129、`snapshotValue` L175。

**② 当前值来源**

| 行 | 形态 | 用途 |
|---|---|---|
| L159 | `getSnapshot = useCallback(() => scope.getSnapshot(), [scope])` | 取 value（+ 壳内部自读 status） |
| L160 | `return useSyncExternalStore(subscribe, getSnapshot)` | 在自定义 hook 内 |
| **L175** | `const snapshotValue = snapshot.status === 'ready' ? snapshot.value : undefined` | diff 基线 |

**③ 兜底常量**：**`DEFAULT_DRAFT` L106-112**（`volume: DEFAULT_VOLUME` + 四行 `{ enabled: true, sound: 'default' }`）。`DEFAULT_VOLUME = 80` 定义在 **`src/client/index.ts:115`**，且在 **`src/client/behaviors/engine.ts:47`** 另有一份 `80`（两处重复）。归一函数 `resolve()` L115-129（缺字段逐类回落、volume 越界回落）。**无 `UNAVAILABLE_SNAPSHOT`**。

**④ 默认值真源**：**无 `CONFIG_DEFAULTS`**。`src/shared/config.ts` 只有类型（`Config` L46-52、`StoredEventRow` L55-58、`StoredConfig` L61-67、`HostEventRowConfig` L70+）。`src/behaviors/config.ts` 的 `.default(...)` **全是字面量**：L49 `enabled: z.boolean().default(true)`、L52 `.default('default')`、**L65 `volume … .default(80)`**、L66-69 四行 `.default({ enabled: true, sound: 'default' })`。→ 卡内 `DEFAULT_DRAFT` 与 schema 默认值双写，且 volume 的 `80` 在**三处**（schema L65、client/index.ts:115、engine.ts:47）。

**⑤ 类型可选性（两套）**

| 类型 | 位置 | 字段可选性 |
|---|---|---|
| `NotificationsSettings`（卡面值面） | 卡文件 **L73-79** | `volume?` / `completed?` / `failed?` / `question?` / `approval?` —— **全可选** |
| `EventRowValue`（卡面行） | 卡文件 **L82-85** | `enabled?` / `sound?` —— **全可选** |
| `Config`（shared 窄型） | `shared/config.ts:46-52` | 5 字段**全可选** |
| `StoredConfig`（schema 宽型，sound 含遗留 `'custom'`） | `shared/config.ts:61-67` | 5 字段**全可选** |
| `StoredEventRow` | `shared/config.ts:55-58` | `enabled?` / `sound?: StoredSoundChoice` —— **全可选** |

→ 不能直接 `checked={value.completed.enabled}`（两跳都可能 undefined），必须保持 `resolve()` 归一。

**⑥ 文案层**：`src/client/i18n/index.ts` 106 行，形态 = **`zh` 字面量 L15 + `NotificationsKey = keyof typeof zh` L60 + `en: Record<…>` L63**；`NS` L100。
持有 **8 个 chrome 键**。注册点：`src/client/index.ts:244`。

**⑦ 字段清单（9 个 = 1 + 4×2）**

| 字段 | 控件 |
|---|---|
| `volume`（0–100） | `<input type="range">` L302-315（滑块，`onChange` 每格触发） |
| `completed` / `failed` / `question` / `approval` 各 `enabled` | `Switch` L335 |
| 同上各 `sound` | `Select` L341（`SOUND_CHOICES`） |
| （非设置字段）自定义音效上传 | `<input type="file">` L392 + `uploadedNames`/`feedback` 本地态 |

**⑧ 多字段写回边界（关键争议）**

- `volume` 是标量 `number` → `commit('volume', n)` 可用形式，但滑块是**连续拖动**，每格一次写（壳已串行排队 L65 注释、且 `disabled` 会在 inflight 时整体锁死 → 拖到一半控件被禁用，交互会卡顿）。
- 四行事件的值是 **对象** `EventRowValue`。本包自己在 L131-135、L144-146 写明：**「dsh 的设置表单只接受 volatile 路径（`isVolatilePath`），volatile 标在 `enabled`/`sound` 两个叶子上；整行对象写会被 Host 拒绝」**，所以 `diffOps` 逐叶产出 `['completed','enabled']` / `['completed','sound']`。
- → **`commit('completed', {…})` 会被 Host 拒**；`commit` 的单段字段名也不够用。本包的 8 个事件字段全部需要**叶路径**写（`['<kind>','enabled']`），即壳必须支持路径 op。这是 6 包里第二个硬阻断点（与 cost-panel 同级）。

**⑨ 卡体 props 形状**：无独立卡体组件（render prop 内联 L291-…）。`NotificationsSectionProps` **L91-94**：`notificationsSettings: SettingsScopeFace<NotificationsSettings>`、`t: (key: NotificationsKey) => string`。卡内另有 `savedVolume` L180（「已保存值」驱动运行音量）——实时写入后此派生直接来自 `value.volume`。

**主缺陷 2 条**：① 事件行必须**叶路径**写，现壳 `commit` 只发单段 → 会被 Host 拒；② `volume` 滑块连续写 + 壳「inflight 即全卡 disabled」（shell L204-205）会自锁。

---

## 结论：两条待裁决的接线口径

### A. `commit(field, value)` 的承载面（6 包合计）

| 包 | 纯标量可直译 | 需要路径/对象写 | 具体不可承载字段 |
|---|---|---|---|
| dsh-cost-panel | `refreshMs` | **3 段深路径** | `providers.<id>.{warnThreshold, lowThresholdPercent, progress.dimension, quota.*}` |
| dsh-figma-mcp | `enabled` | 无 | — |
| dsh-git-worktree | 4 开关全可 | 无 | — |
| dsh-open-in-editor | `showMenuItems`、`showWorkspaceMenu` | **数组 + 集合差** | `customCommands: CustomCommandEntry[]`、`workspaceMenuItems: string[]` |
| dsh-session-notification | `volume` | **对象内叶路径（Host 强制）** | `completed/failed/question/approval` → `['<kind>','enabled'|'sound']` |

→ 6 包里 **4 个**（cost-panel / open-in-editor / session-notification）无法只靠 `commit` 迁完；壳需要补 `mutate(ops)` 或 `commitPath(path[], value)` 通路（`SettingsScopeFace.mutate` 已存在，shell L51 声明但 L164-199 未使用）。
另：`scope.set` 回 `Promise<boolean>`，`false` = **Host 拒绝**（非 volatile / schema 拒 / 围栏被顶），壳已正确判定（shell L42-44、L189-196）—— 叶路径写如果被降级成整行写，会被判 `false` 并显示「更新失败」，**静默失败**风险高。

### B. 卡体 props 收敛表

| 包 | 卡体形态 | 位置 | 需删 | 保留 | 需新增 |
|---|---|---|---|---|---|
| cost-panel | `SettingsCardBody` 组件 | 接口 L106-115 / 函数 L117 | `draft`(L109) `setDraft`(L110) `savedAt`(L113) | `api`(L84 起 props 面)、`t` | `value` `commit` `statusOf` |
| figma-mcp | `FigmaMcpSettingsBody` | L133-138 / L139 | `draft` `setDraft` | 自身局部状态（探测/测试） | `value` `commit` |
| git-worktree | 内联 render prop | L127 | `draft` `setDraft` | `disabled` | `value` `commit` |
| open-in-editor | 内联 render prop + 3 子组件 | L461；子组件 L140/L299/L338 | `draft` `setDraft` | 子组件自持 props | `value` `commit` |
| session-notification | 内联 render prop | L291 | `draft` `setDraft` | `savedVolume` 派生改读 `value.volume` | `value` `commit` |

chrome 键：6 包**当前各持有 8-9 个**（oie 多一个 `settings.saved`），迁移后应全部删除（壳用 `SHELL_TEXT`，见 shell L101-105 与样板 `ui-plus/i18n/index.ts:5`）。样板卡 i18n 已改 `KEY` 常量对象形态（`ui-plus/src/client/i18n/index.ts:32` `export const KEY = {…}` + L42 `UiPlusKey = (typeof KEY)[keyof typeof KEY]`）。
