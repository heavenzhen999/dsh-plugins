# 不符实现表述的零残留检索证据（任务 4.3）

> 特性：20261231-config-shared-shell-fixes ／ 检索时间：2026-12-31 21:07–21:09 +08:00
> 检索时 HEAD：`0b850be2051d8b5981434f4e145809196694ab33`（分支 `worktree/auto-84ccc78b`）
> 工具：`rg`（ripgrep 16.0.0），工作目录为仓根；路径一律相对仓根。
> 原始输出：`task-back/impl-4.3.log`（本文件只留读数与命令原文，逐行输出见该文件）。

## 1 结论

| 组 | 检索词 | 声明根 | 原始读数 | 应用排除清单 + 豁免后 | 判据（需求 3.4） |
| --- | --- | --- | --- | --- | --- |
| 1 | `五种可编辑形态` | `packages/` | **0** | **0** | 零残留 ✓ |
| 1 | `五种可编辑形态` | `docs/` | 2（两份豁免档各 1 行） | **0** | 零残留（豁免按「不得新增」另判）✓ |
| 2 | `兼容既有调用方` | `packages/` | **0** | **0** | 零残留 ✓ |
| 2 | `兼容既有调用方` | `docs/` | **0** | **0** | 零残留 ✓ |

`rg` 无命中时退出码为 1，故上表两个 0 对应的 `RC=1`；有命中为 `RC=0`。基线对照见 §4，检索词边界见 §5，非空转证明见 §6。

## 2 检索命令原文

```bash
# 第一组：五种可编辑形态（同时覆盖 spec 所指 :64「只有五种可编辑形态」与 :250「五种可编辑形态一致」）
rg -n --glob '!packages/*/lib/**' '五种可编辑形态' packages docs

# 第二组：兼容既有调用方
rg -n --glob '!packages/*/lib/**' '兼容既有调用方' packages docs
```

```bash
# 排除清单生效性核对（构建产物）
rg -n '五种可编辑形态' packages/*/lib

# 应用豁免后的读数（剔除两份引用型登记档）
rg -n '五种可编辑形态' docs | rg -v 'docs/todo/20261231-todo项状态汇总.md|docs/todo/20261216-配置页表单修订SC-3上传中态差异.md'

# 豁免档基线对照（共同基线取 71f18c7：不晚于两档各自最近一次改动提交，且早于本 spec 全部提交）
git show 71f18c7:'docs/todo/20261231-todo项状态汇总.md' | rg -c '五种可编辑形态'
git show HEAD:'docs/todo/20261231-todo项状态汇总.md' | rg -c '五种可编辑形态'
git diff 71f18c7 HEAD -- 'docs/todo/20261231-todo项状态汇总.md' | wc -c
git show 71f18c7:'docs/todo/20261216-配置页表单修订SC-3上传中态差异.md' | rg -c '五种可编辑形态'
git show HEAD:'docs/todo/20261216-配置页表单修订SC-3上传中态差异.md' | rg -c '五种可编辑形态'
git diff 71f18c7 HEAD -- 'docs/todo/20261216-配置页表单修订SC-3上传中态差异.md' | wc -c
```

## 3 声明根与排除清单

| 项 | 取值 | 理由 |
| --- | --- | --- |
| 根 | `packages/`、`docs/` | design.md「表述检索的形态固定」段声明的两个根；仓库其余面（`.kiro/`、`scripts/` 等）不在判据内 |
| 排除 | `--glob '!packages/*/lib/**'` | `packages/*/lib/**` 是构建产物（含 sourcemap），不是可维护面；陈旧串出现在产物里不代表源码有残留 |
| 排除实测 | `packages/*/lib` 下 `五种可编辑形态` 读数 **0**（`RC=1`） | 排除为防御性动作，当前与不排除的读数一致，不影响结论 |

现存 `lib/` 目录 8 个：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`（均无命中）。

## 4 豁免档：「不得新增」基线对照

两份登记档把该句作为**旧口径证据引用**，按任务规定不判「零命中」，改判「不得新增」——本 spec 不修订其原句，改后命中行数与行内容须与基线相同。

| 文件 | 基线来源 | 基线命中 | 当前命中 | 基线→当前 `git diff` |
| --- | --- | --- | --- | --- |
| `docs/todo/20261231-todo项状态汇总.md` | `71f18c7` | 1 行（L46） | 1 行（L46） | 0 字节（未变） |
| `docs/todo/20261216-配置页表单修订SC-3上传中态差异.md` | `71f18c7` | 1 行（L45） | 1 行（L45） | 0 字节（未变） |

命中行内容（逐字，基线 = 当前，行号一致）：

```text
docs/todo/20261216-配置页表单修订SC-3上传中态差异.md:45
- `packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts:64-66` 的用例标题仍写「只有五种可编辑形态」，而实现

docs/todo/20261231-todo项状态汇总.md:46
| N-14 | 低优先的契约、测试标题与局部核对残留 | `20261203-配置页迁移差异.md` D-05；`20261216-配置页表单修订SC-3上传中态差异.md` §2.2 | `config-field-specs.spec.ts:64` 仍写“只有五种可编辑形态”，实现已是六种（含 slider）；`ActionRowProps` 仍保留旧的可选 `title` 说明；D-05 的 switch/select/textarea 宿主字段类对齐仍只有间接证据；是否仍需按 2026-12-16 的旧口径保留待复核 | 归并一张低优先清理票：先确认旧口径是否仍有效，再同步测试标题/类型注释/文档，不为已废形态补实现 |
```

第二组检索词 `兼容既有调用方` 在这两份豁免档内基线读数即为 **0**（`git show 71f18c7:<path> | rg -c` 无输出，即 0 行），当前仍为 0，无需豁免。

## 5 检索词上界：为何停在「五种可编辑形态」

放宽到 `五种` 会引入无关命中，实测（同根、同排除）：

| 检索词 | 命中文件 |
| --- | --- |
| `五种可编辑形态` | 仅上述两份豁免档（各 1 行） |
| `五种` | 追加 1 处无关用例：`packages/dsh-git-worktree/tests/client/components/panels/manager-modal.spec.tsx:977`「五种删除类动作均无可访问文本子节点……」 |

该用例的「五种」说的是删除类动作数量，与配置字段的可编辑形态无关；故检索词停在「五种可编辑形态」，该用例自然不命中，不另设豁免。

## 6 非空转证明：检索词确实指向原表述

两组检索在现 HEAD 下读数为 0，需排除「检索词写错导致永远为 0」的可能。以本 spec 首个实现提交之前的 `6df4c53` 复核：

| 检索词 | `6df4c53` 命中 | 现 HEAD |
| --- | --- | --- |
| `五种可编辑形态` | `packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts:64`「八形态可构造：只有五种可编辑形态进宿主转换表……」、同文件 `:250`「空草稿按清除记（五种可编辑形态一致）」，另加两份豁免档各 1 行 | 0（源码面） |
| `兼容既有调用方` | `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx:25`「兼容既有调用方的旧字段，不进入渲染树。」 | 0 |

`git log -S'兼容既有调用方' -- packages` 只有两条：`04444c3`（引入）与 `0b850be`（任务 4.2 移除），与读数一致。

## 7 边界与未做项

- 本任务无代码改动，属检索核对类，**无 TDD 红阶段**（无测试先红后绿的环节），如实说明。
- 未修改 `docs/todo/20261231-todo项状态汇总.md`、`docs/todo/20261216-配置页表单修订SC-3上传中态差异.md` 及任何源码 / 文档（`git status --porcelain` 在写入本证据文件前为空）。
- 未新增门禁判据（规则面不在本 spec 边界内），未改 `tasks.md`，未创建提交。
