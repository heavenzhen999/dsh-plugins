---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/verify-text.md
---

## 变更摘要

只新增两份证据文件（`task-back/verify-text.md`、`task-back/impl-4.3.log`），源码 / 文档 / 两份登记档零改动，未改 `tasks.md`，未创建提交；本任务为检索核对类，无代码改动，故无 TDD 红阶段（如实说明）。

1. **两组检索零残留**：`五种可编辑形态`、`兼容既有调用方` 在 `packages/`（排除 `packages/*/lib/**`）与 `docs/` 下读数均为 **0**——`docs/` 原始 2 行全部来自两份豁免登记档，剔除后为 0；`packages/*/lib` 下本就 0 命中，排除为防御性动作。
2. **豁免档按「不得新增」通过**：共同基线取 `71f18c7`（不晚于两档各自最近一次改动提交——汇总档 `71f18c7`、SC-3 档 `04444c3`，且早于本 spec 全部提交），基线各 1 行、现 HEAD 各 1 行，行号（`20261231-todo项状态汇总.md` L46、`20261216-…SC-3上传中态差异.md` L45）与行内容逐字一致，`git diff 71f18c7 HEAD` 均为 **0 字节**。
3. **检索词无空转**：`6df4c53` 下命中 spec 所指 `config-field-specs.spec.ts:64`、`:250` 两处及 `action-row.tsx:25`「兼容既有调用方的旧字段」，现 HEAD 全清零；放宽到 `五种` 只多命中 `dsh-git-worktree` 一处无关用例（`manager-modal.spec.tsx:977`「五种删除类动作」），故检索词停在「五种可编辑形态」、不另设豁免。
4. 检索时 HEAD = `0b850be2051d8b5981434f4e145809196694ab33`（分支 `worktree/auto-84ccc78b`），`rg` 16.0.0。

## 证据明细

- 检索命令原文、排除清单与理由、豁免理由、前后读数、基线对照行内容：`task-back/verify-text.md`（§1 结论、§2 命令原文、§3 声明根与排除、§4 豁免基线、§5 检索词上界、§6 非空转证明、§7 边界）。
- 逐条命令的原始输出（含 `RC` 与命中行全文）：`task-back/impl-4.3.log`，共 63 行，含 HEAD / 时间 / 工具版本抬头；该文件落 `*.log` 忽略规则，不入库。
- 关键读数（可直接复算）：

  | 命令 | 读数 / RC |
  | --- | --- |
  | `rg -n --glob '!packages/*/lib/**' '五种可编辑形态' packages docs` | 2 行（均豁免档），RC=0 |
  | 同上，`docs` 剔除两份豁免档后 | 0 行，RC=1 |
  | `rg -n --glob '!packages/*/lib/**' '兼容既有调用方' packages docs` | 0 行，RC=1 |
  | `rg -n '五种可编辑形态' packages/*/lib` | 0 行，RC=1（排除清单生效性核对） |
  | 两档 `git show 71f18c7:<path> \| rg -c` / `git show HEAD:<path> \| rg -c` | 1 / 1（两档各） |
  | 两档 `git diff 71f18c7 HEAD -- <path> \| wc -c` | 0 / 0 字节 |

- 边界自查：`git status --porcelain` 在写入证据文件前为空；未新增门禁判据（规则面不在本 spec 边界内）；未修改 `docs/todo/20261231-todo项状态汇总.md`、`docs/todo/20261216-配置页表单修订SC-3上传中态差异.md` 原句，属任务明文要求（本 spec 不修登记档）。
- 已知遗留（非本任务、非阻断）：两份登记档原句仍含「只有五种可编辑形态」这一旧口径引用，按任务不修；其收口由登记档自身「归并一张低优先清理票」一行承接。
