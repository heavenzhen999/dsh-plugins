# 需求文档

## 项目描述（输入）

给 `dsh-plugin-shared` 的 `SettingsCardShell` 补一条**路径写入通路**，使设置卡能够写回非单段标量字段。

**背景**：设置卡已改为实时写入形态（`commit(field, value)` 立刻发写、无保存按钮）。壳当前的 `commit` 只调用 `scope.set(field, next)`，而宿主 `ConfigForm.set` 的 `field` 契约是「命名空间段内的**标量字段**」（`config-form-types.ts:66-68`），只接受单段路径。壳据此自述「各包现存配置键全是标量，故本文件不再承担深路径降级」（`settings-card-shell.tsx:46-47`）。

**这句自述不成立**。实测 8 个消费包中有 5 个存在非标量字段，实时写入下无法表达：

| 包 | 承载不了的字段 | 原因 |
| --- | --- | --- |
| `dsh-cost-panel` | `providers.<id>.{warnThreshold, lowThresholdPercent, progress.dimension, quota.*}` | 3 段深路径 |
| `dsh-session-notification` | `<kind>.{enabled, sound}`（`completed` / `failed` / `question` / `approval`） | 叶路径；该包 `notifications-section.tsx:131-146` 自证整行对象写会被 Host 拒 |
| `dsh-open-in-editor` | `workspaceMenuItems`、`customCommands` | 数组字段，需整体替换语义而非合并 |

**已有基础**（本 spec 不重新发明）：

- `SettingsPathOp` 已由壳导出（`settings-card-shell.tsx:25-29`）：`{ op: 'set' | 'unset', path: readonly string[], value?: unknown }`。
- `SettingsScopeFace.mutate?(ops, expectedRevision)` 已声明（同文件 `:51`），宿主 `ConfigForm.mutate` 已实现并返回 `Promise<boolean>`（`config-form.ts:134`），语义与 `set` 一致：`false` = Host 拒绝，reject = transport 故障。
- 壳的写入状态机（按字段 `pending` 计数 + `marks` 表 + `SAVED_HOLD_MS`）已成型，本 spec 只扩展它的**发写入口**，不改状态机语义。

**本 spec 的目标**：让设置卡能对任意深度的配置路径发实时写，且行内写入反馈（`已更新` / `更新失败`）的语义、同值不写、连点串行等既有判据在路径写入下同样成立。

**与相邻 spec 的关系**：`20261104-spec-settings-card-migration`（下称「迁移 spec」）负责把 8 张消费卡迁到实时写入契约，其 5 个包依赖本 spec 的产物。本 spec 完成后，迁移 spec 的边界才自洽。本 spec **不改任何消费卡**。

## 引言

本规格给 `dsh-plugin-shared` 的 `SettingsCardShell` 补一条路径写入通路，使设置卡能在实时写入形态下写回非单段标量字段。壳当前的写入入口 `commit(field, value)` 只调用 `scope.set(field, next)`（`settings-card-shell.tsx:164-199`，`const writer = scope.set` 在 `:182`），而宿主 `ConfigForm.set` 的 `field` 契约只接受单段标量字段名（`config-form-types.ts:63-68`），因此 `dsh-cost-panel`、`dsh-session-notification`、`dsh-open-in-editor` 四个包的非标量字段在实时写入下无法表达。

本规格只生产「壳能表达任意深度路径与 `set` / `unset` 两种操作」这一能力及其可观察语义；具体 API 形态、内部记账结构与降级实现归 design 阶段。5 个包的迁移由迁移 spec 负责，本规格只证明它们所需的字段形态可被表达。

## 边界上下文

- **范围内**：
  - `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx` 的发写入口与 render prop 受控面（`SettingsCardShellRenderCtx`，`:60-72`），以及同文件导出的类型面（`SettingsPathOp` `:25-29`、`SettingsScopeFace` `:48-54`）。
  - `packages/dsh-plugin-shared/src/client/index.ts:16-19` 对上述类型的再导出面：既有导出名与字段语义不变，允许新增，不得删改既有。
  - 壳自有用例 `packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell.spec.tsx` 中针对路径写的新增覆盖。
- **范围外**：
  - **不改任何消费卡**：6 个包的迁移属 `20261104-spec-settings-card-migration`，本规格不得编辑 `packages/dsh-{cost-panel,session-notification,open-in-editor,figma-mcp,git-worktree}/src/**`，也不得改动它们的用例。
  - **不改壳的 CSS 类名集与 `classes.ts` 的导出面**：`src/client/components/settings/settings-card-shell.module.css` 的顶层类名与 `src/client/components/base/classes.ts:38-60` 导出的 `shell` / `shellOpen` / `header` / `headerText` / `headerTitle` / `headerMeta` / `headerVersion` / `headerDesc` / `chevron` / `chevronOpen` / `body` / `loading` 等名一律保持；双向一致校验由 `tests/client/shell-css-consistency.spec.ts:107`（键集双向一致）与 `:129`（导出名与 module 键逐字同名）钉住。
  - **不改壳已有 17 条用例的断言意图**：`tests/client/components/settings/settings-card-shell.spec.tsx:162`、`:170`、`:176`、`:182`、`:189`、`:207`、`:217`、`:226`、`:236`、`:252`、`:261`、`:277`、`:286`、`:301`、`:313`、`:325`、`:356`。
  - 不改宿主侧 `ui-settings` 的任何代码，不改平台包版本。
- **相邻期望**：
  - 本规格依赖宿主 `ConfigForm.mutate` 的既有契约（`config-form-types.ts:48-58`：返回 `Promise<boolean>`，`false` = Host 拒绝、reject = transport 故障）与 `set` / `unset` 两种 op 形态；宿主契约若变化，本规格的判据随之失效，需另行评估。
  - 迁移 spec 依赖本规格暴露「任意深度路径 + `set` / `unset`」这一能力；本规格不承担任何消费卡的接线、默认值归并与文案收缩，也不保证 5 个包的迁移完成。

## 需求

### 需求 1：路径写入的契约面

**目标：** 作为设置卡作者，我希望壳的写入入口能接受任意深度的配置路径与 `set` / `unset` 两种操作，以便非标量字段能在实时写入下写回。

#### 验收标准

1. 当消费卡传入一条长度为 N（N ≥ 1）的路径时，壳应当把该路径按原顺序原样交给宿主的路径写通路，不截断、不重排、不拼接、不降级为单段字段名。**承载点**：`settings-card-shell.tsx:60-72`（`SettingsCardShellRenderCtx` 的写入面）与 `:48-54`（`SettingsScopeFace.mutate?`）。
2. 当消费卡请求写入值时，壳应当能以 `set` 语义发出写并携带任意 JSON 形态的值（标量 / 对象 / 数组均不收窄、不校验、不展开）；当消费卡请求清除时，壳应当能以 `unset` 语义发出写且不携带值。**承载点**：`settings-card-shell.tsx:25-29`（`SettingsPathOp` 的 `op` 与 `value?`）。
3. 在路径长度为 1 的情况下，壳应当保持与现有 `commit(field, value)` 逐字等价的调用形态与语义，使既有用例 `commit('a', value.a + 1)`（`settings-card-shell.spec.tsx:207`）与 `commit('a', value.a)`（同文件 `:217`）无需改写即可继续表述单段写。**承载点**：`settings-card-shell.spec.tsx:206-224`。
4. 壳应当保持 `commit` 既有的「立即发写、不等任何用户确认」时序：调用即发写，不存在等待按钮或确认步骤的中间态。**承载点**：`settings-card-shell.spec.tsx:207`（用例「commit 立即调用 scope.set(field, value)，不等任何按钮」）、`settings-card-shell.tsx:189-196`。

### 需求 2：路径写与既有 `commit` 语义的对齐

**目标：** 作为设置卡作者，我希望路径写继承既有 `commit` 的同值判据、连点计数、全卡禁用与行内两态，以便迁移时不必为路径写重写交互语义。

#### 验收标准

1. 当路径写请求的值与宿主快照中该路径的当前叶子值严格相等时，壳应当不发写，也不改变该路径的行内状态。**承载点**：`settings-card-shell.tsx:166-168`（`section[field] === next` 判据）。
2. 当该路径的叶子值是对象或数组时，壳应当按引用相等判据恒发写（与现状一致），「有无实际变更」由消费卡在调用前自行判断。**承载点**：`settings-card-shell.tsx:168`。
3. 当同一条路径连续被写入时，壳应当按该路径累计在飞的写次数，在计数归零前保持 `saving`；中途某次的失败不得盖住随后成功的最终态，只有最后一次结算决定显示结果。**承载点**：`settings-card-shell.tsx:170-180`（`pendingRef` 计数与 `settle`）。
4. 当一次写被接受时，壳应当把该路径标记为 `saved`（「已更新」）并在 `SAVED_HOLD_MS`（`:108`，2000 毫秒）后自动回 `idle`；当一次写失败时，壳应当把该路径标记为 `error`（「更新失败」）并保留到该路径的下一次写。**承载点**：`settings-card-shell.tsx:146-161`（`mark` 与定时器）、`:173-180`。
5. 在任一写处于在飞状态期间，壳应当保持 `disabled = true`，使卡体控件被整体挡住，不叠加第二次写。**承载点**：`settings-card-shell.tsx:203-205`（`inFlight` 与 `disabled`）、`settings-card-shell.spec.tsx:325`。
6. 当宿主快照的 `writable` 为 `false` 时，壳应当保持 `disabled = true`，使全部写控件不可用。**承载点**：`settings-card-shell.tsx:205`。

### 需求 3：行内写入状态的键归属

**目标：** 作为设置卡作者，我希望同一根字段下的不同子路径各自显示行内状态，以便 3 段深路径上的多个字段互不覆盖。

#### 验收标准

1. 当同一根字段下的两条不同路径先后被写入时，壳应当让这两条路径的行内状态互不影响，各自独立显示 `saving` / `saved` / `error` / `idle`。**承载点**：`settings-card-shell.tsx:201`（`statusOf` 以键取 `marks`）、`:130`（`marks` 表）、`:146-161`（`mark`）。
2. 当读取状态时，单段字段名与等价的单元素路径应当返回同一状态（`statusOf('completed')` 与 `statusOf(['completed'])` 等价），使既有「按字段隔离」用例的写法继续成立。**承载点**：`settings-card-shell.spec.tsx:301`、`settings-card-shell.tsx:201`。
3. 在一次写请求同时携带多条 op 的情况下，壳应当让每条 op 的目标路径各自独立记账与显示状态，不合并为一条，也不让其中一条的状态覆盖另一条。**承载点**：`settings-card-shell.tsx:170-180`、`:201`。
4. 当组件卸载时，壳应当清掉该卡已排定的全部状态定时器，且不再对已卸载组件发布状态。**承载点**：`settings-card-shell.tsx:136-143`、`:146-152`。

### 需求 4：写入通路的降级与失败姿态

**目标：** 作为设置卡作者，我希望路径写在宿主能力不全时以明确的失败态收场，以便用户看到「更新失败」而不是静默丢失。

#### 验收标准

1. 如果宿主 scope 没有路径写成员（该成员为 `undefined`），那么壳应当把该路径写落为 `error`（「更新失败」），不静默吞掉、不假装成功。**承载点**：`settings-card-shell.tsx:182-186`（`writer === undefined` → `settle(false)` 的既有姿态）。
2. 如果路径写通路返回 `false`，那么壳应当把该路径落为 `error`；`false` 是 Host 拒绝的**正常返回**而非异常，壳不得把它当作成功或忽略。**承载点**：`settings-card-shell.tsx:190-192`、`config-form-types.ts:48-58`。
3. 如果路径写通路 reject（transport 故障），那么壳应当把该路径落为 `error`，且不把异常抛给消费卡。**承载点**：`settings-card-shell.tsx:193-195`、`settings-card-shell.spec.tsx:261`。
4. 在路径写成员缺失、但 `set` 成员存在的旧线上，壳应当让单段 `commit(field, value)` 继续经既有 `set` 通路发写并正常结算，不因路径通路缺失而使单段写失败。**承载点**：`settings-card-shell.tsx:182-196`、`settings-card-shell.spec.tsx:207`。
5. 当 `set` 成员也缺失时，壳应当对单段写落 `error`，使既有「旧线无 `set()`：直接落 error，不静默吞掉」用例不回归。**承载点**：`settings-card-shell.spec.tsx:277`、`settings-card-shell.tsx:183-186`。
6. 当写被 Host 拒绝后宿主重读镜像纠正该字段时，壳应当只按行内状态呈现这次拒绝，显示的纠正值由快照驱动，不由壳自行改值。**承载点**：`settings-card-shell.tsx:11-12`（模块头对 `false` 语义的说明）、`:189-192`。
7. 如果写入通路的结算值是 `undefined` 或 `void`（既非 `true` 也非 `false`），那么壳应当把该路径落为 `error`，不得按成功结算。**承载点**：`dsh-client-ui-settings@0.1.1-rc.2/lib/client.js:1045-1051`（`catch` 与 `!response.result.ok` 两处均为 `recover(); return`，resolve `undefined`）、`settings-card-shell.tsx:190-192`（现判据 `accepted !== false` 会把 `undefined` 读成成功）。
8. 壳应当以 `accepted === true` 作为唯一成功判据，使「无成功信号」与「显式接受」两种情形在用户可见层面可区分。**承载点**：`settings-card-shell.tsx:189-196`。

### 需求 5：既有判据不回退

**目标：** 作为仓库维护者，我希望本规格落地后壳的既有行为、视觉面与类型面一处都不倒退，以便相邻 spec 能在稳定基线上推进。

#### 验收标准

1. 壳已有 17 条用例应当全部继续通过，且断言意图不变：卡头 5 条（`settings-card-shell.spec.tsx:162`、`:170`、`:176`、`:182`、`:189`）、实时写入 3 条（`:207`、`:217`、`:226`）、行内反馈 6 条（`:236`、`:252`、`:261`、`:277`、`:286`、`:301`）、连点 2 条（`:313`、`:325`）、样式类 1 条（`:356`）。**承载点**：`packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell.spec.tsx` 的上述 17 行。
2. 在需求 4.7 / 4.8 收紧结算判据的情况下，壳应当允许为 `:236`、`:301` 两条用例的 `makeScope` 补 `onSet: async () => true`（这两条依赖默认 mock 的 `undefined` 结算，判据收紧后必须显式给出成功信号）；补 mock 不得改变这两条用例的断言对象与期望值。**承载点**：`settings-card-shell.spec.tsx:53-58`（默认 `onSet` 返回 `undefined`）、`:238`、`:301`。
3. 壳的 CSS 类名集与 `src/client/components/base/classes.ts` 的导出面应当保持不变，使 `tests/client/shell-css-consistency.spec.ts:107`（`classes.ts` 导出键集与 module 键集双向一致）与 `:129`（导出名与所取 module 键逐字同名）继续通过。**承载点**：`packages/dsh-plugin-shared/tests/client/shell-css-consistency.spec.ts:107`、`:129`、`packages/dsh-plugin-shared/src/client/components/base/classes.ts:38-60`。
4. 壳的 5 个消费包在当前**未迁移**状态下的类型检查应当不因本规格变差：`pnpm -r --no-bail typecheck` 的报错条数不高于本规格落地前的基线读数。**承载点**：`settings-card-shell.tsx:48-54`（`SettingsScopeFace` 的成员可选性与参数形态）。
5. 壳应当保持 `SettingsPathOp` 的既有导出名与字段语义（`op` / `path` / `value?`），使 `src/client/index.ts:16-19` 的再导出不产生破坏性变更。**承载点**：`settings-card-shell.tsx:25-29`。
6. 壳应当保持 `SettingsScopeFace` 既有成员的必选 / 可选性不变（`getSnapshot` / `subscribe` 必选，`mutate?` / `set?` / `unset?` 可选），使未迁移的包把宿主 `ConfigForm` 直接透传时仍通过类型检查。**承载点**：`settings-card-shell.tsx:48-54`。
7. 壳应当在改动后仍只由 `packages/dsh-plugin-shared` 自身承担变更，`git diff --name-only` 的文件面不得出现任何 `packages/dsh-*` 消费包路径。**承载点**：边界上下文「范围外」两条；`packages/dsh-plugin-shared/src/client/index.ts:16-19` 为允许触碰的导出面。

### 需求 6：五种非标量字段形态的可承载性

**目标：** 作为迁移 spec 的执行者，我希望这五种字段形态都能用本规格的能力表达，以便这 5 个包的迁移不再被写通道阻断。

#### 验收标准

1. 当 `dsh-cost-panel` 需要写 `providers.<id>.<field>` 时，壳应当能用 3 段路径表达该写；且写入后，同一 `providers` 下未列出的 provider 行、以及同一 provider 的其它字段，都应当保持原值不变。**承载点**：`packages/dsh-cost-panel/src/client/components/settings/settings-model.ts:380-396`（`buildOps` 逐条 push 3 段路径）。
2. 当 `dsh-session-notification` 需要写 `<kind>.{enabled, sound}` 时，壳应当能用 2 段叶路径表达该写；且写完 `enabled` 后同一行的 `sound` 应当保持原值——不得退化为整行对象写（整行写会被 Host 拒绝）。**承载点**：`packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx:131-146`（`diffOps` 逐叶产出 op）。
4. 当 `dsh-open-in-editor` 需要写 `workspaceMenuItems`（`string[]`）或 `customCommands`（`CustomCommandEntry[]`）时，壳应当能用单段路径加整个数组值表达整体替换，且不对数组做合并、逐元素展开或元素级 op 拆分。**承载点**：`packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx:418-448`（`buildOps`，集合差在 `:442-445`）、`:84-91`（`CommandDraft` 纯前端中间态）。
