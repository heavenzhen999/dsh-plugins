---
STATUS: READY_FOR_REVIEW
TASK: 3.4
RC: typecheck 2（10 处红点，全部在边界外）/ test 1（10 条旧断言红，5.3 承接）/ oxlint 0 / oxfmt 0
EVIDENCE: task-back/logs/typecheck-wt-34.log, task-back/logs/test-wt-34.log, task-back/logs/verify-wt-34-card.log, task-back/logs/lint-wt-34.log, task-back/logs/fmt-wt-34.log
---

## 变更摘要

- `packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` 整体改写为宿主按包槽的草稿面卡：
  - **props 换共享卡面**：单一签名 `export function WorktreeSettingsCard(props: ConfigCardProps): JSX.Element`，
    即 `{ state, actions, t }`（与 design.md「包内配置卡」逐字一致）。卡内不再 import / 调用
    `SettingsCardShell`、`SettingRow`、`Switch`、`pluginDisplayName`、`PLUGIN_VERSION`、`switchesOf`，
    也不出现 settings scope、`scope.set` / `scope.mutate`、折叠态与行内写入反馈（`FieldStatus`）。
    **无第二注入面、无旧签名重载、无早退分支**（评审 REJECTED 的过渡签名已删除）。
  - **四行字段**：`WORKTREE_FIELDS`（2.3 已提交）按声明序映射成共享字段行 `SettingsFieldRow`（布尔形态）。
    字段表类型是 `readonly ConfigFieldSpec[]`（`field` 可选），卡内用本地类型谓词
    `spec is ConfigFieldSpec & { field: string }` 收窄后渲染，不使用断言、不重排、不新增第二份键序常量；
    渲染序因此逐位等于 `WORKTREE_SWITCH_KEYS` → `WORKTREE_FIELDS` 的既有键序。
  - **草稿面**：每行传 `spec` / `value={state.value[field]}` / `text={state.field(field).text}` /
    `invalid={state.field(field).invalid}` / `disabled={!state.writable || state.saving}` / `labels` / `t`；
    `onEdit` 把控件交回的 `'true' | 'false'` 还原成布尔再交 `actions.edit`，`onReset` 只交 `actions.reset`
    ——两条路径都不调 `actions.save`、不写盘。
  - **文案**：`labels.reset` 取 `KEY.settingsResetDefault`（「恢复默认」，2.3 已入 zh/en），
    `labels.invalid` 取 `KEY.settingsInvalidValue`；凭据三态的四个文案位（`secretConfigured` /
    `secretUnconfigured` / `secretShow` / `secretHide`）在本卡不可达（四字段全是布尔，字段行不进遮蔽分支），
    留空串而不造字典外可见文案（需求 11.1）。本票不改 i18n（不在边界内，且无需新键）。
  - **不渲染**：无卡头 / 版本行 / 保存行 / 覆盖徽章 / 空徽章容器——覆盖态只由共享字段行恒关的
    `overridden` 分支与复位按钮启用态表达；卡里不出现「已覆盖」「已更新」节点。
  - 根节点为 `<div data-worktree-settings-card="">`（无自绘卡头、无样式类，字段几何全由共享字段行与宿主组件承载）。

## 可观察完成核验

用一次性临时 spec（`tests/client/components/settings/zz-tmp-t34-verify.spec.tsx`，跑完即删、未入库）渲染新卡，
4/4 通过，日志 `task-back/logs/verify-wt-34-card.log`：

1. `[data-settings-field-label]` 数 = 4、`[data-settings-reset]` 数 = 4；标签文本序列逐位等于
   `WORKTREE_FIELDS.map(spec => t(spec.labelKey))`（= `showSessionBadge → showForkEntries → showArmingPanel →
   showWorkspaceMenuRow`）。
2. 默认态四个复位按钮全带 `disabled`；把 `showArmingPanel` 草稿改成 `'false'` 后仅第 3 行复位可点。
3. 点第 1 个 `role="switch"` → `actions.edit('showSessionBadge', false)`（布尔，非字符串）；
   `actions.save` 0 次；点第 2 行复位 → `actions.reset('showForkEntries')`，`actions.save` 仍 0 次。
4. 无 `li`、无 `[aria-expanded]`、文本不含「已覆盖」「已更新」「保存」与版本串 `v0.`。

## 证据明细

- `pnpm -C packages/dsh-git-worktree typecheck` → **RC=2**，`error TS` 共 **10 处**，全部落在本票边界之外：
  - 注册点 1 处：`src/client/components/settings/register-settings-card.ts:85`（TS2769，`CardSeat` 仍按 `{ t, scope }` 调卡）
    → 承接票 **4.3**（`register-settings-card.ts` / `index.ts`）。
  - 旧卡测试 9 处：`tests/client/components/settings/settings-register.spec.tsx:253 / 274 / 284 / 293 / 301 / 317 / 329 / 340 / 348`
    （TS2322 / TS2739，JSX 传入旧注入面）→ 承接票 **5.3**（`tests/**`）。
  - 这是 spec 明示允许的中间态（单签名、不加兼容层）；日志 `typecheck-wt-34.log`。
- `pnpm -C packages/dsh-git-worktree test` → **RC=1**，`Test Files 1 failed | 39 passed (40)` /
  `Tests 10 failed | 911 passed (921)`；10 条失败全在 `tests/client/components/settings/settings-register.spec.tsx`，
  均为旧卡壳 / 实时写入 / 旧注入面断言，全部由 **5.3** 改写：
  1. `registerSettingsCard … › 卡组件经 Seat 渲染为 WorktreeSettingsCard（scope 从 inject 透传）` —— Seat 传 `{t, scope}`，卡按新卡面读 `state` 抛错。
  2. `WorktreeSettingsCard（M1 四开关卡 · 实时写入）› 默认折叠 + 卡头文案；展开后出现 4 个 role="switch" 且默认全开` —— 无卡头/折叠 chrome。
  3. `… › 四开关按 WORKTREE_SWITCH_KEYS 顺序渲染，label 文案来自 locale` —— 找不到「工作树」折叠按钮。
  4. `… › 快照显式 false → 对应 switch aria-checked=false，其余开` —— 同上。
  5. `… › 零交互零写入：渲染 + 展开后不产生任何 set（同值判据由壳持有）` —— 同上。
  6. `… › 拨动 showSessionBadge → 立即发一条 set，其余键零写入（无 Save / 未保存）` —— 同上。
  7. `… › 行内 saved：写入被接受 → 该行 role="status" 显示通用层「已更新」` —— 同上。
  8. `… › 行内 error：写入被拒绝（false）→ 该行 role="alert" 显示通用层「更新失败」` —— 同上。
  9. `… › scope 缺席 → 返回 null（兜底交壳的 value ?? initialDraft，卡内不再自造 fallback scope）` —— 该用例只传 `t`、不传 `state`/`actions`，新卡面下无合法状态可渲染（同属旧卡面用例）。
  10. `… › t 缺失时按恒等回退（标题与 label 用 key 原文，不抛）` —— 同上。
  失败原因行取自 `test-wt-34.log`（`TypeError: Cannot read properties of undefined (reading 'value')`、
  `Unable to find … /button|listitem/`、`expected '' to contain '工作树（GitWorktree）'` 等）；本票未触碰 `tests/**`。
- 临时核验：`cd packages/dsh-git-worktree && npx vitest run tests/client/components/settings/zz-tmp-t34-verify.spec.tsx` → **RC=0**，
  `Test Files 1 passed (1)` / `Tests 5 passed (5)`；跑完已 `rm` 该文件，`git status` 里本包只剩卡文件一处改动。
- `npx oxlint --deny-warnings packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` → **RC=0**，
  `Found 0 warnings and 0 errors`。日志 `lint-wt-34.log`。
- `npx oxfmt --check packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` → **RC=0**，
  `All matched files use the correct format.`。日志 `fmt-wt-34.log`。
- 边界核对：`git status --short packages/dsh-git-worktree/` 仅 `M src/client/components/settings/worktree-settings-card.tsx`；
  未改 `tests/**`、注册点、`src/client/components/settings/switches.ts`、`worktree-fields.ts`、shared、另两包与 `tasks.md`；
  未创建提交；改动文件内无 `TODO` / `TBD` / `FIXME`、无旧签名 / `LegacySeatProps` 残留。
  基线 typecheck 日志 `typecheck-wt-34-baseline.log`（改前 RC=0）。

## CONCERNS

- **无兼容层**：卡文件只留 design.md 明写的单一签名 `(props: ConfigCardProps): JSX.Element`，不保留第二注入面，
  也不为 `state` 缺席写兜底。实况是：当前注册点仍传 `{ t, scope }`，该卡按新卡面读 `state` 时抛
  `TypeError: Cannot read properties of undefined (reading 'value')`（`test-wt-34.log` 第 1 条与第 9 条的实况）；
  4.3 把注册点改为传共享卡面后，该现象即消失。
- **typecheck 红点承接**（spec 允许的中间态，逐条点名）：
  - 注册点 1 处：`register-settings-card.ts:85` → **4.3**；
  - 旧卡测试 9 处：`settings-register.spec.tsx:253/274/284/293/301/317/329/340/348` → **5.3**。
- **test 红点承接**：10 条失败全部是旧卡壳 / 实时写入 / 旧注入面断言，统一由 **5.3** 改写成
  「传 `state` / `actions` 桩 + 标签数 = 复位数 = 4 + 无覆盖徽章」口径；本票只交付卡面，不代写测试。
- **凭据四文案位留空**：本卡四个字段全是布尔，这四个位不可达；本票边界不含 i18n，故未新增四键。
  若后续 5.x/收尾要求字段行 `labels` 全部来自字典，可在本包字典补四键后由卡传入（不改共享组件）。
- **未跑 `pnpm check:repo` / `pnpm check:all`**：注册点仍留旧聚合子槽（4.3 承接），此刻全量门禁必红，
  属 spec 明示的中间态；本票只按任务验证清单跑包级 typecheck / test 与改动文件的 lint / fmt。
