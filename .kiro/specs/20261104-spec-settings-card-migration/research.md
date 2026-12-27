# 调研与设计决策

## 概要

- **功能**：`20261104-spec-settings-card-migration`
- **调研范围**：扩展（既有设置卡体系从草稿契约迁移到实时写入契约）
- **调研触发**：`sanity-review.md` 判为 FOLLOW-UP REQUIRED，列出 5 条严重 + 1 条中危 + 1 条低危。本轮设计修订的唯一目的是把这几条从「需求与设计互相拆台」收敛成「一套可执行且自洽的判据」。
- **关键发现**：
  1. **默认值落点在全仓既不统一也不齐全**：6 包里只有 `figma-mcp` 在 `src/shared/config.ts` 有 `CONFIG_DEFAULTS`；`git-worktree` 的真源是 `src/shared/worktree-switches.ts` 的 `WORKTREE_SWITCH_DEFAULTS`；`cost-panel` / `open-in-editor` / `session-notification` 三包根本没有共享层落点，默认值写在卡内。
  2. **「必填化」不是普适动作，而是有前置条件的动作**：一个字段能否收成必填，取决于它有没有一个「上游真源」的默认值。
  3. **`scope` 在两个不同职责上被消费**：一是壳内部取当前值（应下沉），二是行为侧的门控读（`readWorktreeSwitches` 在 `client/index.ts` 的 4 处调用）。把后者一并改成吃 `value` 会删掉 fail-open 三态所需的 `status` 判定能力。
- **实测基线**（`pnpm -r --no-bail typecheck`，RC=1）：全仓 24 处错误，逐包 cost-panel 4 / figma-mcp 3 / git-worktree 3 / open-in-editor 6 / session-notification 5。错误形态集中在 `Property 'draft' / 'setDraft' / 'titleKey' / 'footer' does not exist` 与 `SettingsCardShellProps` 不可赋值。

## 调研日志

### 壳的最终契约（`SettingsScopeFace` / `SettingsCardShellRenderCtx`）

- **背景**：所有消费卡的迁移都以壳为准，必须先钉死壳的真实面，而不是手册里的描述。
- **参考来源**：`packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx:60-95`、`:150-239`。
- **发现**：
  - render prop 受控面 = `{ value, commit, statusOf, disabled }`；`commit(field, next)` 内部先比 `scope.getSnapshot().value[field]`，同值直接 `return`（不发写）。
  - `commit` 的 `set` 通道是 `scope.set(field, value)`（可选方法）；`writer === undefined` 直接落 `error` 态。
  - `disabled = inFlight || snapshot.writable === false`，其中 `inFlight` 来自 `marks` 里是否有 `saving`。
  - 壳内部 `ready ? children({...}) : <loading/>`；`value = snapshot.value ?? initialDraft`。
  - `SettingsScopeFace.set?(field, value): Promise<boolean | void>`，返回 `false` = Host 拒绝。
- **影响**：各包的 `commit` 用法只能是「一个标量字段名 + 一个值」。**多字段原子写没有实时通道**，这正是 cost-panel 需要单独处理的地方。

### `useSyncExternalStore` 的真实分布

- **背景**：需求 2.1 的机检判据声称迁移后「只允许 figma-mcp 一处」。
- **发现**：`packages/*/src/client/components/settings/` 下当前有 8 个文件命中，其中 `dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx` 命中 2 行（`:19` import、`:121` 调用），而 shared 是本 spec 的只读基线。figma-mcp 自身也必然占 2 行（import + 调用）。
- **影响**：判据必须改为「排除 shared 基线后，只剩 figma-mcp 一处订阅调用」。原判据按行计数永不可能变绿。

### `readWorktreeSwitches` 的调用面

- **背景**：需求 7.2 要求把它的签名改吃 `value`，同时保持 fail-open 三态。
- **参考来源**：`packages/dsh-git-worktree/src/client/components/settings/switches.ts:22-33`、`src/client/index.ts:377/504/535/579`、`src/client/components/settings/worktree-settings-card.tsx:69/76/106/124`。
- **发现**：该函数现有 5 个消费点——卡内 2 处（`:69` 伪造 scope、`:106` 真 scope）、行为侧 4 处（门控）。它的三态判据依赖 `scope.getSnapshot().status`；`snapshot.status === 'ready' ? snapshot.value : undefined` 之后逐键 `!== false`。
- **影响**：签名改成只吃 `value` 会同时删掉「非 ready → 全开」这一态的表达能力，并打断 4 处行为侧调用。正确做法是把两种判据拆成两个函数，各守其职。

### cost-panel 的 `toShellScope` 职责

- **背景**：需求 7.5 要求按职责甄别「写回包装（留）」与「快照订阅（删）」。
- **参考来源**：`packages/dsh-cost-panel/src/client/components/settings/settings-model.ts:452`、`cost-panel-settings-card.tsx:212-245`。
- **发现**：`toShellScope(scope, onSaved)` 返回一个 `SettingsScopeFace<CostPanelDraft>`；卡的 `initialDraft` 是 `useMemo` 现造的 `{ providers: {}, refreshMs: DEFAULT_REFRESH_MS }`；`onSaved` 只做 `setSavedAt(c => c + 1)`。`CostPanelSettings` 两字段（`providers` / `refreshMs`）全可选，`CostPanelDraft` 额外带纯 UI 中间态 `providerEdits`。
- **影响**：包装层要保的是「写成功后清理 secret 暂存」这条副作用，删的是「取当前值」。`initialDraft` 需要一个新的共享落点。

### open-in-editor 的两处裸读

- **背景**：需求 7.4 要求 `:419` / `:478` 改消费 `value`。
- **参考来源**：`packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx:406-407/419/478`、`src/behaviors/config.ts:50-53`。
- **发现**：`:419` 的 `scope.getSnapshot().value ?? {}` 与壳的 `snapshot.value ?? initialDraft` 语义差异在于回落对象不同：前者回落 `{}`（各界读 `undefined` 再各自 `?? DEFAULTS.x`），后者回落 `DEFAULTS`。`:478` 的 `?.workspaceMenuItems ?? EMPTY_ITEMS` 同理。schema 侧四个默认值都是**就地字面量**（`true` / `[]`），没有指向共享常量。
- **影响**：改为消费 `value` 后，回落值从 `{}` 变成 `DEFAULTS`，需要逐处核对等价性；同时 `DEFAULTS` 要上提为共享层的 `CONFIG_DEFAULTS` 才能满足需求 4.3。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| A. 单点替换：每包直接把卡内默认值换成 `CONFIG_DEFAULTS` | 假设 6 包都有落点 | 改造面最小 | 失败：3 包没有落点、2 包落点不在 `config.ts` | 原设计采用的假设，被实测推翻 |
| B. 前置补落点：先给缺落点的包补 `CONFIG_DEFAULTS`，再统一替换 | 分两段推进 | 每包判据统一 | 需明确「补落点」与「改卡体」的文件面隔离，否则并行会撞 | **采纳**，但「补落点」的判据要按字段是否有上游真源分级 |
| C. 两套读面并存：行为侧保留 `readWorktreeSwitches(scope)`，卡体另加按值判据 | 两个判据各守其职 | 三态能力不被删、行为侧零改动 | 多一个函数 | **采纳**，只在 git-worktree |

## 设计决策

### 决策 1：「必填化」分级，按字段是否真有上游真源

- **背景**：需求 4.2 禁止 `?? <字面量>`，设计据此要求全字段收必填。
- **考虑过的备选**：
  1. 全字段收必填，给 `birthday` 编一个默认值进 `CONFIG_DEFAULTS` —— 会改变宿主 schema 默认行为，且与本 spec「不改变运行期行为」的边界冲突。
  2. `birthday` 保持可选，卡内写 `view.birthday ?? ''` —— 与需求 4.2 字面冲突。
  3. **把兜底收进 `initialDraft` 的唯一命名常量**：`birthday` 保持可选；该包里 `initialDraft` 指向一个显式命名的常量（`CARD_DEFAULTS`），它由 `CONFIG_DEFAULTS` 展开 + `birthday: ''` 组成，注释写明「`birthday` 没有 upstream 默认值，这是它唯一的缺省落点」。
- **选定的做法**：方案 3。判据从「字段有没有 `CONFIG_DEFAULTS` 默认值」收紧为「**该字段的缺省是否已在共享层表达**」。已在共享层表达 → 收必填 + 卡内直读；未表达 → 保持可选，兜底只允许出现在 `initialDraft` 指向的命名常量里，卡内仍直读 `value.x`（因为壳保证了 `value` 总是 `initialDraft` 的回落结果，字段实际不会是 `undefined`）。
- **理由**：`value` 由壳保证非空，所以「卡内直读 `value.x`」与「类型上 `x` 可选」并不矛盾——真正需要消除的是**卡内的第二次兜底**，不是类型上的可选性。
- **取舍**：`birthday` 的 `checked` / 输入控件要处理 `string | undefined`。用 `value.birthday ?? ''` 会违反需求 4.2；正确写法是让卡体 props 的类型就带兜底后的形状。
- **后续事项**：`birthday` 的兜底形态实现时须与 `initialDraft`（`CARD_DEFAULTS`）同源，不得就地写字面量。

### 决策 2：git-worktree 的读面拆成两个函数，而不是改一个签名

- **背景**：`readWorktreeSwitches` 同时服务「卡体渲染值」与「行为侧门控」，两者对 fail-open 三态的需求不同。
- **考虑过的备选**：
  1. 改签名吃 `value`，行为侧 4 处跟着改 —— 删掉三态能力。
  2. 保留原签名不动，卡体另写判据 —— 卡体不再复用纯函数，逻辑重复。
  3. **拆两个函数**：`readWorktreeSwitches(scope | undefined)`（行为侧，保留原样，守三态）与新增的 `readSwitchesFromValue(value)`（卡体，逐键 `!== false`）。
- **选定的做法**：方案 3。两者共用同一个判据函数 `isSwitchOn(raw) => raw !== false`，把「仅显式 false 才关」这条真判据写在一处，两个入口各自负责「怎么拿到那个值」。
- **理由**：满足需求 7.2 的实质意图（删假 scope、卡体不再订阅），同时不牺牲行为侧的三态判据。原设计把两个职责塞进一个签名，是「为了方便」把下游假设埋进上游。
- **取舍**：多一个导出函数。用共享判据函数抵消重复。
- **后续事项**：`SettingsSnapshotRead` 接口保留（行为侧仍在用）；`makeFallbackScope` 与卡内伪造 scope 删除。

### 决策 3：默认值落点按「哪里已经是真源」分级补齐，不强行统一到 `config.ts`

- **背景**：6 包的默认值真源分散在 4 类位置。
- **选定的做法**：分三类处理，不搞一刀切。
  - **第一类（已有 `config.ts` 的 `CONFIG_DEFAULTS`）**：`figma-mcp` —— 直接用。
  - **第二类（真源在别处且有效）**：`git-worktree` 用 `WORKTREE_SWITCH_DEFAULTS`（`src/shared/worktree-switches.ts`）—— **不搬家**，只删别名与卡内兜底。
  - **第三类（只在卡内）**：`cost-panel` / `open-in-editor` / `session-notification` —— 上提为各自 `src/shared/config.ts` 的 `CONFIG_DEFAULTS`，并把 `src/behaviors/config.ts` 里就地写的 `.default(<字面量>)` 改指向它。
- **理由**：需求 4.5 要的是「卡 / 行为入口 / schema 三处指向同一常量」，不是「常量必须在 `config.ts`」。把 `WORKTREE_SWITCH_DEFAULTS` 搬进 `config.ts` 只会制造无谓的 diff 与新的循环依赖风险。
- **取舍**：6 包的落点名字仍不完全统一（4 个名字），但每个包内部只有一个名字，且每个名字都有明确的上游来源。
- **后续事项**：第三类的三包需要新增 `CONFIG_DEFAULTS` 导出，属本 spec 的新增改动面，必须在实现的提交说明里登记。

### 决策 4：需求 2.1 的机检判据排除只读基线

- **背景**：`rg 'useSyncExternalStore' packages/*/src/client/components/settings/` 必然命中 shared 壳。
- **选定的做法**：判据改为两条：① `rg -l 'useSyncExternalStore' packages/*/src/client/components/settings/ | rg -v dsh-plugin-shared` 的文件数 = 1，且该文件是 `figma-mcp-settings-card.tsx`；② 该文件内 `useSyncExternalStore` 的调用只有一个，且 `getSnapshot` 只返回 `status` 标量（不返回 `value`）。
- **理由**：按文件数与「取的是哪个字段」判定，比按行数计数稳定，也不受 import 行位置影响。
- **取舍**：需要人读一眼第 ② 条，不完全机检。
- **后续事项**：figma-mcp 迁移时须在该订阅上方写注释，说明豁免理由。

### 决策 5：基线提交先于迁移

- **背景**：shared 与 ui-plus 的迁移成果在当前 worktree 里是未提交状态，收口任务若以 `git status --porcelain` 判「只含 6 包」必然失败。
- **选定的做法**：迁移开工前先把 shared + ui-plus 的既有改动提交为一次基线提交，记下 SHA；收口判据改为对该 SHA 求差：`git diff --stat <baseline-sha> -- packages/dsh-plugin-shared packages/dsh-ui-plus` 为空。
- **理由**：让「只读基线」有可执行的判据形态，而不是一条依赖工作区巧合成立的断言。
- **取舍**：多一次提交。它与「迁移」在语义上本就该分开（基线是已完成的另一批工作）。
- **后续事项**：基线提交本身不属本 spec 的改动内容，须在提交说明里写明它在 spec 之外。

## 风险与缓解

- **`birthday` 兜底形态仍有歧义** — 缓解：在设计中直接给出 `CARD_DEFAULTS` 的定义形态与卡体入参类型，不让实现者自行决定。
- **第三类三包新增 `CONFIG_DEFAULTS` 会碰 `src/behaviors/config.ts`** — 缓解：把「补落点」单列为一个前置任务，文件面声明为这三包的 `src/shared/config.ts` + `src/behaviors/config.ts`，不与任何 `(P)` 实例任务并发。
- **`readWorktreeSwitches` 拆函数后两处判据漂移** — 缓解：判据函数单点化，且用例同时钉住「仅显式 false 才关」，两入口共用同一用例基线。
- **open-in-editor 改消费 `value` 后回落值从 `{}` 变 `DEFAULTS`** — 缓解：逐处核对三态（字段缺失 / 值为空数组 / 有值），并在设计里写明等价依据；不等价则在该包用例中显式记录差异。
- **多字段原子写在实时模式下消失** — 缓解：本 spec 已登记为有意取舍；`commit` 只写单标量，卡体对需要成组表达的字段（cost-panel 的 provider 行、session-notification 的 event row）按「一个字段一次写」拆开，并在设计中说明各自的字段边界。

### 决策 6（阻塞性发现）：`commit` 的写通道覆盖不了 5 个包的字段形态，本 spec 边界不成立

- **背景**：原设计的前提是「8 张卡都能迁移到 `{ value, commit, statusOf, disabled }`」。勘察证伪了这个前提。
- **实测事实**：
  - 壳的 `commit` 只调 `scope.set(field, next)`（`settings-card-shell.tsx:182` 的 `const writer = scope.set`），**不碰 `mutate`**。
  - 壳在文件头自述「实时写入只用单段字段名，故本文件不再承担深路径降级（各包现存配置键全是标量）」（`settings-card-shell.tsx:46-47`）——**这句「各包现存配置键全是标量」经勘察证明不成立**。
  - 宿主 `ConfigForm.set(field, value)` 的契约注明 `field` 是 **scalar field inside the namespace section**（`ui-settings/src/client/config-form-types.ts:66-68`），`value` 可以是 JSON 结构但 `field` 只能是单段。
- **受影响的 5 个包**：

  | 包 | 承载不了的字段 | 原因 |
  | --- | --- | --- |
  | `dsh-cost-panel` | `providers.<id>.{warnThreshold, lowThresholdPercent, progress.dimension, quota.*}` | 3 段深路径（`settings-model.ts` 的 buildOps） |
  | `dsh-session-notification` | `completed/failed/question/approval` → `<kind>.{enabled,sound}` | 叶路径；整行对象写会被 Host 拒（该包 `:131-146` 自证） |
  | `dsh-open-in-editor` | `workspaceMenuItems`（数组）、`customCommands` | 数组字段 |

- **这意味着什么**：要完成这 5 个包的迁移，必须给 `dsh-plugin-shared` 的壳补一条路径写入通路（`mutate(ops)` 或 `commitPath(path[], value)`）。而壳在本 spec 里被声明为**只读基线**（需求 8.5「不新增或删改壳 CSS 类」、边界上下文「壳的契约不改」）。
- **结论**：**这是需求与设计层面的真实冲突，不是能在 `design.md` 里绕过去的实现细节。** 按 `kiro-spec-design` 的「安全与兜底」条款：设计评审发现真实的 spec 缺口时**不写一个打补丁掩盖问题的 `design.md`**，回到需求澄清。
- **待裁决的选项**（决策归属在用户，此处只列事实与影响）：

  | 选项 | 做法 | 影响 |
  | --- | --- | --- |
  | A | 扩边界：本 spec 纳入壳的路径写通路改造 | 需求 8.5 与边界上下文须改写；壳的 17 条用例要补；6 包可一次迁完 |
  | B | 缩范围：本 spec 只迁 2 个「全标量」包（figma-mcp / git-worktree），其余 4 包拆成后续 spec | 需求 1.1/1.4/1.5/1.6 移出范围；`check:all` 仍红（4 包未迁），与需求 8.1 冲突 |
  | C | 拆两份：本 spec 只迁标量包 + 立一份「壳路径写通路」规格先行 | 顺序依赖：C 完成前那 5 包无法迁移 |

- **后续事项**：本文件与 `package-survey.md` 即为该缺口的取证。`design.md` 保持上一轮内容不动，不写入一个基于错误前提的修订版。

## 参考资料

- `.kiro/specs/20261104-spec-settings-card-migration/brief.md` —— 重构手册（第五 / 六 / 七节为方案真源）
- `.kiro/specs/20261104-spec-settings-card-migration/sanity-review.md` —— 本轮修订的问题清单
- `.kiro/specs/20261104-spec-settings-card-migration/package-survey.md` —— 逐包勘察事实
- `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx` —— 壳的既有契约
- `packages/dsh-plugin-shared/src/client/i18n/shell-text.ts` —— 通用文案层
- `packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx` —— 照抄样板
- `packages/dsh-git-worktree/src/client/components/settings/switches.ts` —— fail-open 三态判据

---

## 第二轮设计门：需求修订（spec-shell-path-write 落地后）

壳路径写 spec（`20261104-spec-shell-path-write`）已实现并通过评审，`SettingsCardShellRenderCtx` 从 `{ value, commit, statusOf, disabled }` 扩为含 `commitPath` / `commitOps`。据此复核本 spec 需求，发现 4 处必须修订而不是在 design 里绕。

### 修订 1 · 需求 1.9：写入口按路径深度选择

- **原条款**：控件拨动时「调用 `commit('<field>', next)`」，且「卡内不得再自行拼 `SettingsPathOp` 发写」。
- **不成立的原因**：`commit` 只能表达单段标量字段（走 `scope.set`）。实测 5 个包的真实字段非单段：
  - `cost-panel`：`['providers', id, field]` 3 段（`settings-model.ts:302-312`）；
  - `session-notification`：`[kind, 'enabled'|'sound']` 2 段（`notifications-section.tsx:148-149`），该包 `:146` 注释自证整行对象写会被 Host 拒；
  - `open-in-editor`：数组字段需集合差运算后才写（`:445`）；
- **修订**：按路径深度选入口——单段用 `commit`、非单段用 `commitPath`、多处同修用 `commitOps`；禁令从「不得拼 `SettingsPathOp`」改为「不得调用 `scope` 的写方法、不得包装 scope 绕过记账」，并为「壳只做写回、不提供读能力」的只读直读（需求 7.1 / 7.5 / 7.6）留出豁免。
- **用户裁决**：2026-11-04 选定「改写需求 1.9」。

### 修订 2 · 需求 7.2：`readWorktreeSwitches` 签名保持不变

- **原条款**：让 `readWorktreeSwitches` 改吃壳传入的 `value`，「不再接受伪造 scope」。
- **不成立的原因**：该函数在 `src/client/index.ts` 另有 4 处**行为侧**调用（`:377` / `:504` / `:535` / `:579`），其值是 `{ scope }` 而非 `value`；改动签名会删掉 fail-open 三态（scope 缺席 / 非 ready → 全开，`switches.ts:23-33`）赖以工作的 `status` 判定能力。
- **修订**：函数签名与三态口径不动；取值判据抽成接受 `value` 的纯函数供卡内用，二者共用同一套 `!== false` 判据。

### 修订 3 · 需求 7.5：`toShellScope` 整体删除，`onSaved` 链路随之简化

- **原条款**：「写回包装（`onSaved` 链路）保留，快照订阅删除」。
- **不成立的原因**：新壳只接 `scope` 与 `initialDraft`，**不接受派生或包装后的 scope**（`settings-card-shell.tsx:220-226` 直接读 `snapshot.value ?? initialDraft`）。`toShellScope` 的 `getSnapshot` / `subscribe` 透传因此无从挂载。
- **进一步**：`onSaved` 唯一职责是清 `apiKey` 暂存与阈值文本中间态（`cost-panel-settings-card.tsx:126-131`）。新壳不提供「写成功」事件——`statusOf` 的 `saved` 在 2 秒后回 `idle`，无法作为事件源。实时写入下 `apiKey` 改为逐字符直写、不再有跨渲染暂存草稿，故清理对象本身消失。
- **修订**：`toShellScope` 整体删除；`buildOps` 保留但只产出 op 列表供 `commitOps` 消费，不再经 `applySettingsPathOps` 发往宿主。

### 修订 4 · 需求 2.1：判据命令排除基线包

- **原条款**：`rg -n "useSyncExternalStore" packages/*/src/client/components/settings/` 应仅剩 figma-mcp 的一处。
- **不成立的原因**：该 glob 命中 `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx` 自身的 2 处订阅。壳是已完成基线、不在本 spec 判定面内，判据永远不可能成立。
- **修订**：命令追加 `--glob "!packages/dsh-plugin-shared/**"`。

### 复核后无需修订的需求

需求 3（文案两层化）、4（默认值纪律）、5（行内反馈）、6（单测）、8.1–8.3 与新一轮实测一致。需求 4.1 与 8.6 的判据经实测**均不命中 `dsh-plugin-shared`**，无需加排除（4.1 只命中 figma-mcp，8.6 只命中 8 个消费包）。

### 修订后的实测基线

`pnpm -r --no-bail typecheck` RC=1，**24 处**，逐包：open-in-editor 6 / session-notification 5 / cost-panel 4 / git-worktree 3 / figma-mcp 3。与上一轮基线同数，说明壳路径写 spec 未改变消费包的报错面（符合其「不改任何消费卡」的边界）。
