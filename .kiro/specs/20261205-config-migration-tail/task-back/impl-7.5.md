---
STATUS: DONE
TASK: 7.5
RC: 0
EVIDENCE: task-back/logs/impl-7.5-acceptance.log
---

# 回执：7.5 布尔单行卡收敛到共享包

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-plugin-shared/src/client/components/settings/boolean-only-settings-card.ts` | 新增：`createBooleanOnlySettingsCard` 工厂（字段表 → 布尔字段行：逐行渲染、草稿编辑、复位、禁用态、文案集派生） |
| `packages/dsh-plugin-shared/src/client/index.ts` | 桶转出 `createBooleanOnlySettingsCard` 与 `BooleanOnlySettingsCardOptions`（type） |
| `packages/dsh-plugin-shared/tests/client/components/settings/boolean-only-settings-card.spec.tsx` | 新增 7 条行为 spec（行集/行序、根 `data-*`、两枚文案键、布尔草稿、复位启用态、两种禁用态） |
| `packages/dsh-plugin-shared/README.md` | 「导出 → 使用方」清单登记新导出；并同步本票改变了实际导入集的两行（见「边界与疑点」3） |
| `packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` | 卡体改工厂调用 + 包内导出包装组件；JSDoc 就地改写 |
| `packages/dsh-prompt-hub/src/client/components/settings/prompt-hub-settings-card.tsx` | 同上 |

未改 `tasks.md`，未改任何测试断言（两包既有卡面/注册用例原样通过），未 `git add` / `git commit`，未碰注册点与其它消费方。

## 抽取形态与理由

`createBooleanOnlySettingsCard(options): ComponentType<ConfigCardProps>`（小驼峰工厂，与 `booleanOnlyFieldRowLabels` 的命名风格一致），入参：

- `fields: readonly ConfigFieldSpec[]`——工厂内按 `kind === 'boolean' && field !== undefined` 过滤，行序 = 声明序；消费包因此连 `ROWS` 类型谓词常量也不必各留一份（两包原来各有一条 17 行同形 `ROWS` 过滤，也在本票一并消掉）。
- `rootAttribute: string`——根元素 `data-*` 名（`data-worktree-settings-card` / `data-prompt-hub-settings-card`），值恒空串。
- `resetLabelKey` / `invalidLabelKey`——本包字典里的两枚文案键；渲染期在工厂内 `t(key)` 解析，`booleanOnlyFieldRowLabels(...)` 的调用点从各包收成工厂内一处（消费包不再自己算 labels）。

选工厂而非「大驼峰组件吃字段行 + 根属性」，理由：包内导出名（`WorktreeSettingsCard` / `PromptHubSettingsCard`）与注册点契约必须原样保留；工厂在消费包模块级调用一次即得稳定组件身份，消费包只剩「字段表 + 根标记 + 两枚键 + 一行包装」，没有 props 中转层。工厂返回的组件仍是 `ComponentType<ConfigCardProps>`，注册点与测试的 `<WorktreeSettingsCard state=… actions=… t=… />` 调用形态不变。

**关键落点：VIEW-4 要求组件文件恰导出一个对外组件**。工厂返回值直接 `export const` 会让卡文件「对外组件数为 0」；工厂本身放在 `.tsx` 也会被同一判据报 0（返回值标注是函数类型，不算组件）。因此：
1. 工厂模块用 `.ts`（`R-1-CL-VIEW-4` 判定面是 `src/client/**` 的 `.tsx`），组件用 `createElement`/`ReactElement`，不写 JSX；
2. 两包卡文件保留 `export function XxxSettingsCard(props: ConfigCardProps): JSX.Element`，体内只有一行 `return <XxxCard {...props} />`（1 条语句，低于 `R-2-CM-SHARE-1` 的 ≥3 条函数体阈值，不再构成跨包重复）。

## 两文件 diff 摘要

`git diff --stat`：`worktree-settings-card.tsx` 63 行改动（+16/−47）；`prompt-hub-settings-card.tsx` 128 行改动（含 3.2 既有未提交改动，本票部分为 −100 行左右的卡体删除）。

本票实际改动：

- 删除：`SettingsFieldRow` / `booleanOnlyFieldRowLabels` / `ConfigFieldSpec` 导入、`FieldRowSpec` 类型、`ROWS` 过滤常量、整个卡体（labels、`disabled`、`state.field` 逐行渲染、`actions.edit(field, next === 'true')`、`actions.reset`）。
- 新增：`createBooleanOnlySettingsCard({ fields, rootAttribute, resetLabelKey, invalidLabelKey })` → 内部 `const XxxCard`；`export function XxxSettingsCard(props)` 一行转发。
- 保留：包内导出名、根 `data-*` 属性、字段表来源、渲染结构（行数/行序/禁用态/复位按钮/文案键）全部不变。
- JSDoc 头注释就地改写：「四行字段逐位映射成共享字段行」等描述已改为「卡体在共享包，本文件只声明字段表 + 根标记 + 两枚键」。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-plugin-shared typecheck` | **RC=0** | `task-back/logs/impl-7.5-acceptance.log` |
| `pnpm -C packages/dsh-plugin-shared test` | **RC=0**，`Test Files 20 passed (20)`、`Tests 249 passed (249)`（含新增 spec 7 条） | 同上 |
| `pnpm -C packages/dsh-git-worktree typecheck` | **RC=0** | 同上 |
| `pnpm -C packages/dsh-git-worktree test` | **RC=0**，`Test Files 40 passed (40)`、`Tests 913 passed (913)`（基线一致） | 同上 |
| `pnpm -C packages/dsh-prompt-hub typecheck` | **RC=0** | 同上 |
| `pnpm -C packages/dsh-prompt-hub test` | **RC=0**，`Test Files 21 passed (21)`、`Tests 553 passed (553)`（基线一致） | 同上 |
| `pnpm check:repo` | **RC=1**（19 处，全部为既有/并行会话面）；`R-2-CM-SHARE-1` **0 命中**，两卡文件零条目 | 同上 |
| `oxfmt --check`（6 个改动文件） | **RC=0** | 同上 |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings`（5 个代码文件） | **RC=0**，0 warning / 0 error | 同上 |

check:repo 读数变化：基线 22 处（2 处 `SHARE-1` + 20 处 `SHARE-4`）→ 现在 19 处（0 处 `SHARE-1` + 18 处 `SHARE-4` + 1 处 `R-1-CM-RT-11`）。两处 `SHARE-1` 已归零；`SHARE-4` 减少 2 处见下。

## 边界与疑点

1. **边界**：只动 `packages/dsh-plugin-shared/{src,README.md}`、两包那两张卡文件、`task-back/**`；新增的 shared spec 只为新导出（`R-2-CM-SHARE-4` 的 spec 面要求）；未改两包 tests、未改注册点、未改 `tasks.md`、未 `git add` / `git commit`。
2. **文案键的解析位置（需评审确认的口径）**：两包的键值实际不同（`dsh-git-worktree` 为 `settingsResetDefault` / `settingsInvalidValue`，`dsh-prompt-hub` 为 `settings.resetDefault` / `settings.invalidValue`），共享包不能硬编码任一包的键名。实现取「消费包只交两枚**键名**、`t(key)` 与 `booleanOnlyFieldRowLabels` 的派生全在工厂内」：消费包不再自己算 labels，分叉点（`booleanOnlyFieldRowLabels` 调用）只剩共享包一处。若评审要求键名也必须由共享包硬编码，需同批统一两包 `KEY` 值（会越出本票 boundary）。
3. **README 两行同步（本票直接造成）**：卡文件不再导入 `booleanOnlyFieldRowLabels` / `SettingsFieldRow`，两行的「实际导入」集合被本票改变，故就地改为改后实况：`booleanOnlyFieldRowLabels` = `dsh-figma-mcp、dsh-open-in-editor、dsh-ui-plus`；`SettingsFieldRow` = 去掉 `dsh-git-worktree`、补 `dsh-ui-plus`。新导出行登记消费包 `dsh-git-worktree、dsh-prompt-hub`（与实导入一致，`check:repo` 未报该行）。其余 18 条 `SHARE-4`（已删导出仍登记、别的清单行缺新包等）属 10.x/11.2 面，未动。
4. **check:repo 的 `R-1-CM-RT-11`（第 19 处）不是本票产物**：仓库根出现 `task-back/`，内含并行 7.6 会话的 `impl-7.6.md` 与 `logs/impl-7.6-*.log`；本票日志写在 spec 目录内的 `task-back/logs/`。未删除该目录，避免破坏并行会话的进行中产物；收口时需由 7.6 会话或集成方清理。
5. **格式化 diff 偏大**：`README.md` 新增导出行的「消费文件」列较宽，跑 `oxfmt` 后整张清单表按新列宽重新对齐（139 行机械重排，内容仅为 3 行登记变更）；HEAD 版 README 本身是 `oxfmt --check` 干净的，故这是表格格式化的正常结果。
6. **既有未提交改动**：worktree 的 `tests/client/**`、prompt-hub 的 `src/client/i18n/index.ts` 与 `tests/**` 等是 3.x/5.x/6.x 任务的既有改动，`git status` 可见但非本票所改。
