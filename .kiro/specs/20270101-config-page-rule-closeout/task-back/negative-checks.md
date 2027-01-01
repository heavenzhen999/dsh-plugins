# 负例复核记录：R-CONFIG-ENABLE-GATES / R-CONFIG-SECTION-ORDER

- 复核日期：2027-01-01
- 被测工作区：worktree `auto-a86dc23c`，起始 HEAD `4a6ae03`，起始 `git status --porcelain` 为空
- 性质：两次负例均为**临时注入**，记录后已精确撤销；最终树只保留 `register.spec.tsx` 的两处可读失败消息，不含任何注入代码
- 原始输出：全部命令落 `/tmp/task-3-*.log`，本文件只给退出码、计数与关键行

## 保存边界适配理由

旧条款 `R-CONFIG-ENABLE-GATES` 的负例示例写的是「卡内保存位置」，该位置在当前实现中已不存在：启用字段的保存由宿主 `SettingsForm` 与共享 `PluginConfigPage` 的 `onSave` 承载，卡组件自身只产出草稿动作（`ConfigCardActions.edit/save`），不直接写配置。

因此注入点改用现行共享保存边界 `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx` 中 `FormConfigPage` 的 `onSave`（第 254–275 行）：在 `prepareSave` 的 `edits` 落地之后、`actions.save()` 之前，强制把启用字段写成常量 `'true'`，即「保存时把启用字段写成与草稿无关的固定常量」。判据仍取卡实际提交的保存入参（`register.spec.tsx` 里 `ops[0]` 的写操作数组），与旧条款示例等价；后来者不应再按失效的卡内位置重做。

## 负例一：ENABLE-GATES（保存时启用字段写成常量 true）

| 字段 | 内容 |
| --- | --- |
| 日期 | 2027-01-01 |
| 被测命令 | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` |
| 注入前基线 | `Test Files 24 passed (24)`、`Tests 303 passed (303)`、`RC=0`（日志 `/tmp/task-3-od-baseline.log`） |
| 注入位置 | 共享保存边界 `plugin-config-page.tsx` 的 `FormConfigPage.onSave`，`actions.save()` 前新增一行 `actions.edit('enabled', 'true')`；净 `+1` 行（diff 摘要 `/tmp/task-3-inject-enable.diff`） |
| 配套断言（保留） | `register.spec.tsx`「保存前重读最新配置：detect 一次、宿主写入一次，rawConfig 写入最新配置格式化体」用例，给 `ops[0]` 的 `toEqual(arrayContaining(...))` 补失败消息，不改断言语义 |
| 实际失败 | `RC=1`；`Test Files 1 failed \| 23 passed (24)`、`Tests 1 failed \| 302 passed (303)`；日志 `/tmp/task-3-od-enable-injected.log` |
| 失败摘要 | `FAIL tests/client/components/settings/register.spec.tsx > 3.4 · 保存前读取… > 保存前重读最新配置…`；`AssertionError: R-CONFIG-ENABLE-GATES：保存入参的 enabled 必须随草稿（此处草稿已切为 false），不得写成与草稿无关的常量 true`。diff 显示同一条写操作 `"path": ["enabled"]` 期望 `"value": false`、实际 `"value": true`，即草稿 `false` 被常量 `true` 覆盖 |
| 撤销方式 | 精确删除插入的那一行，使 `onSave` 恢复原文；未使用 `git checkout` / `git reset` / `git stash` |
| 撤销后回归 | 见「撤销后回归」节 |
| 残留检查 | 见「残留检查」节 |

补充说明（2.2 的判定口径）：本用例原有断言即 `ops[0]` 必须 `arrayContaining` 含 `{ path: ['enabled'], value: false }`，注入后的实际入参不含该元素，因此该断言本身即对注入敏感；本次按设计补的是**可读失败消息**，使输出同时出现条款号、字段名与草稿/实际取值，便于不读 diff 也能定位。此条为对既有断言的静态判定，未单独重跑「去掉消息后」的版本。

## 负例二：SECTION-ORDER（追加第三个 status 段）

| 字段 | 内容 |
| --- | --- |
| 日期 | 2027-01-01 |
| 被测命令 | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` |
| 注入前基线 | 同负例一：`24 passed` / `303 passed`、`RC=0` |
| 注入位置 | `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx` 的卡根容器末尾，追加 `<section className={styles.section} {...{ [SECTION_ATTR]: 'status' }} />`，使段清单变为三段；选「追加第三段」而非「调换段序」，因为该包既有的段清单断言逐字比对两段顺序，追加第三段能同时暴露段数与段序（diff 摘要 `/tmp/task-3-inject-section.diff`） |
| 配套断言（保留） | `register.spec.tsx`「整页只渲染启用字段与连接测试行…」用例，给 `[data-config-section]` 段清单的 `toEqual(['parameters','verify'])` 补失败消息 |
| 实际失败 | `RC=1`；`Test Files 2 failed \| 22 passed (24)`、`Tests 5 failed \| 298 passed (303)`；日志 `/tmp/task-3-od-section-injected.log` |
| 失败摘要 | 首条即条款级定位：`FAIL tests/client/components/settings/register.spec.tsx > 2.5 / 2.6 · registerSettingsCard · 宿主按包配置槽 > 整页只渲染启用字段与连接测试行…`；`AssertionError: R-CONFIG-SECTION-ORDER：MCP 类配置页只应有 parameters、verify 两段且顺序固定，段数或段序不符即违规: expected [ 'parameters', 'verify', 'status' ] to deeply equal [ 'parameters', 'verify' ]`。其余 4 条为同源连带失败（`register.spec.tsx` 的「无状态段」用例、`settings-card.spec.tsx` 的段数/分隔线/段边界三条结构用例），共同指向多出的第三段 |
| 撤销方式 | 精确删除追加的两行（空行 + 该 `<section>`），使卡恢复两段；未使用破坏性回滚 |
| 撤销后回归 | 见「撤销后回归」节 |
| 残留检查 | 见「残留检查」节 |

按设计「figma 或两个 MCP 包任选其一」的口径，本次只注入 open-design 的卡；figma 未注入，因此不重跑 figma 包测试。figma 侧同口径断言已存在（`packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx` 第 350–354 行的 `[data-config-section]` 段清单、无 `status` 段与单段唯一性断言），可捕获同类违规，无需在本 spec 追加断言。

## 撤销后回归

命令：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`，`RC=0`；`Test Files 24 passed (24)`、`Tests 303 passed (303)`；日志 `/tmp/task-3-od-final.log`。回归读数与注入前基线一致（同为 24 文件 / 303 用例），说明两次注入均已被完全撤销，且保留的两处失败消息不改变通过态。

另对保留改动做定点门禁（日志 `/tmp/task-3-gate.log`）：`oxfmt --check` 该测试文件 `RC=0`；`oxlint --config .oxlintrc.json --deny-warnings` 该文件 `RC=0`（0 warning / 0 error）；`pnpm -C packages/dsh-open-design-mcp typecheck`（`tsc --noEmit`）`RC=0`。全量 `pnpm check:all` 不在本任务内运行，按设计留给收尾。

## 残留检查

日志 `/tmp/task-3-residual.log`：

- `git status --porcelain` 只有一行 `M packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`，即最终改动仅限保留的测试断言消息。
- `git diff --stat -- packages/dsh-plugin-shared packages/dsh-open-design-mcp/src packages/dsh-figma-mcp` 为空：共享保存边界恢复原样，open-design 卡内无临时段，figma 完全未动。
- 检索注入特征全部为 0 命中：`actions.edit('enabled', 'true')`、`SECTION_ATTR]: 'status'`、以及注入注释标记，均 `none`。

## 需求对照

- 2.1：注入「保存时启用写成固定常量」后，`register.spec.tsx` 的保存用例真实失败并指出保存入参 `enabled` 与草稿不一致（期望 `false`、实际 `true`），见负例一。
- 2.2：现有断言对该注入本已敏感；本 spec 补的是可读失败消息（含条款号与期望/实际），使失败输出自解释。判定口径已在负例一的补充说明中写明。
- 2.3：两次注入撤销后包测试恢复全绿（`RC=0`、303 = 303），定点格式/静态检查同绿，见「撤销后回归」。
- 4.4：段序负例的失败信息直接给出 `R-CONFIG-SECTION-ORDER` 与实测三段清单，可作为该条款判定方式的可执行实例。
