---
STATUS: DONE
TASK: 3
RC: 0
EVIDENCE: task-back/negative-checks.md
---

## 变更摘要

- 重放两次负例并撤销：ENABLE-GATES（共享保存边界强制 `enabled` 写常量 `true`）注入后 `RC=1`、唯一失败为既有保存用例；SECTION-ORDER（open-design 卡追加第三段 `status`）注入后 `RC=1`、首条失败为条款级段清单断言。
- 最终保留改动只有 `register.spec.tsx` 两处可读失败消息（给既有 `expect` 加消息参数，断言语义与通过态不变），注入代码零残留。
- 撤销后回归 `RC=0`、`24 files / 303 tests`，与注入前基线完全一致；定点格式、静态检查与类型检查均 `RC=0`。
- 保存边界适配理由与两条记录全文见 `task-back/negative-checks.md`；本次未运行 `pnpm check:all`（按设计留给收尾），未提交 git。

## 证据明细

### 基线与注入结果

| 阶段 | 命令 | RC | 计数 | 日志 |
| --- | --- | --- | --- | --- |
| 注入前基线（HEAD `4a6ae03`） | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | 24 files / 303 tests | `/tmp/task-3-od-baseline.log` |
| ENABLE-GATES 注入 | 同上 | 1 | 1 failed \| 23 passed（files）；1 failed \| 302 passed（tests） | `/tmp/task-3-od-enable-injected.log` |
| SECTION-ORDER 注入 | 同上 | 1 | 2 failed \| 22 passed（files）；5 failed \| 298 passed（tests） | `/tmp/task-3-od-section-injected.log` |
| 撤销后回归 | 同上 | 0 | 24 files / 303 tests | `/tmp/task-3-od-final.log` |

### 两次注入的定位信息

- ENABLE-GATES：注入 `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx` 的 `FormConfigPage.onSave`（`actions.save()` 前加 `actions.edit('enabled', 'true')`，净 +1 行；`/tmp/task-3-inject-enable.diff`）。失败行为 `register.spec.tsx > 3.4 · 保存前读取… > 保存前重读最新配置…`，消息含 `R-CONFIG-ENABLE-GATES`、`enabled`、草稿 `false`、实际常量 `true`，diff 期望 `"value": false` / 实际 `"value": true`。
- SECTION-ORDER：注入 `packages/dsh-open-design-mcp/src/client/components/settings/settings-card.tsx` 卡根末尾追加 `<section ... data-config-section="status" />`（净 +2 行；`/tmp/task-3-inject-section.diff`）。首条失败为 `register.spec.tsx > 2.5 / 2.6 … > 整页只渲染启用字段与连接测试行…`，消息含 `R-CONFIG-SECTION-ORDER`，实测 `['parameters','verify','status']` 对期望 `['parameters','verify']`；其余 4 条同源连带失败（`register.spec.tsx`「无状态段」1 条 + `settings-card.spec.tsx` 结构 3 条）。
- 只注入 open-design，figma 未注入且未改动，因此未重跑 figma 包测试；figma 侧同口径段清单断言已存在（`settings-card.spec.tsx` 第 265、269 行）。

### 最终保留的测试改动

`packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`（唯一改动文件，`git diff --name-only` 已确认）：

1. 段清单断言 → `expect(parts.map(...), 'R-CONFIG-SECTION-ORDER：…两段且顺序固定…').toEqual(['parameters','verify'])`。
2. 保存入参断言 → `expect(ops[0], 'R-CONFIG-ENABLE-GATES：保存入参的 enabled 必须随草稿…不得写成…常量 true').toEqual(expect.arrayContaining([...]))`。

两处只增加失败消息，未新增/删除断言、未放宽判据；定点门禁 `/tmp/task-3-gate.log`：`oxfmt --check` RC=0、`oxlint --deny-warnings` RC=0（0/0）、`tsc --noEmit` RC=0。

### 注入残留检查（`/tmp/task-3-residual.log`）

- `git status --porcelain` → 仅 `M packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`。
- `git diff --stat -- packages/dsh-plugin-shared packages/dsh-open-design-mcp/src packages/dsh-figma-mcp` → 空（共享保存边界恢复原样、卡内无临时段、figma 未动）。
- 检索注入特征 → `actions.edit('enabled', 'true')`、`SECTION_ATTR]: 'status'`、注入注释标记均 0 命中。
- 未使用 `git checkout .` / `git reset --hard` / `git stash`，全部以精确编辑撤销；未提交 git。

### 边界与未覆盖项

- 未运行 `pnpm check:all`（全 feature 只在收尾跑一次），本任务只跑包测试与定点门禁。
- 未改规则文档、`tasks.md`、共享包最终代码与实现代码；`R-CONFIG-ENABLE-GATES` / `R-CONFIG-SECTION-ORDER` 的条款回填由后续任务承接，本文件只提供其可直接引用的负例读数。
- 「去掉消息后原断言是否仍失败」为静态判定（`arrayContaining` 不含 `value: false` 元素），未单独重跑该版本，已在 `negative-checks.md` 中标注口径。
