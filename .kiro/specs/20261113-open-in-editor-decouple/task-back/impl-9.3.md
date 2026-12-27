---
STATUS: DONE
TASK: 9.3
RC: 0
EVIDENCE: task-back/impl-9.3.md
---

## 变更摘要

- 删除 `packages/dsh-git-worktree/src/client/components/menu/open-in-editor-entries.ts`（154 行）：命名空间镜像 `OPEN_IN_EDITOR_NS`、run 路由常量 `OPEN_IN_EDITOR_RUN_ROUTE`、条目归一 `normalizeEntryNames` / `EMPTY_ENTRY_NAMES` / `bindOpenInEditorEntryNames`、run 调用 `runOpenInEditorEntry` 与错误提取 `OpenInEditorRunError` 整体移除。
- 删除 `packages/dsh-git-worktree/tests/client/components/menu/open-in-editor-entries.spec.ts`（402 行）：其钉值断言（含 `/api/dsh-open-in-editor/run` 常量与 URL pathname）随源码一并移除。
- 删除前实测：两文件均无生产 import（`grep -rn "from '.*open-in-editor-entries"` 在 `packages/*/src` 零命中），无生产消费点，故非 BLOCKED。
- 未新增任何引用修补：模块为自包含叶子，删除后无悬空 import，`git status --porcelain` 仅两条 `D` 记录。
- 该包其余源码、文档与测试零改动（README / `worktree-manager-modal.tsx` 注记均未触碰）。
- 门禁全绿：包测试 39 文件 / 901 用例通过，typecheck 0 error，lint / fmt / check:repo 均 RC=0。

## 证据明细

验证命令均重定向落盘，仅回退出码与尾部。

| 检查 | 命令 | RC | 结果 |
| --- | --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-git-worktree test > /tmp/t93-test.log` | 0 | `Test Files 39 passed (39)` / `Tests 901 passed (901)`，Duration 31.14s |
| 类型检查 | `pnpm -C packages/dsh-git-worktree typecheck > /tmp/t93-tc.log` | 0 | `grep -c 'error TS'` = 0 |
| 残留检索 | `grep -rn 'dsh-open-in-editor/run\|OPEN_IN_EDITOR_API.run' packages/ --include=*.ts --include=*.tsx` | 0 | 仅 3 行命中，全在 `packages/dsh-open-in-editor/lib/types/**`（构建产物，见遗留 3）；源码面零命中 |
| 模块引用检索 | `grep -rln 'open-in-editor-entries' packages/` | — | 删前 5 处：目标 2 文件 + `lib/types/**` 产物 + `README.md:51`；`src/` 内 import 零命中 |
| lint | `pnpm lint > /tmp/t93-lint.log` | 0 | 无输出（oxlint 零告警） |
| fmt | `pnpm fmt:check > /tmp/t93-fmt.log` | 0 | `All matched files use the correct format.`（559 文件） |
| 仓库一致性 | `pnpm check:repo > /tmp/t93-repo.log` | 0 | `check:repo通过（扫描 18 段 / 9 包）` |

删除前的消费点核实（判据依据，取自 `git ls-files` 与 import 检索）：

- `packages/dsh-git-worktree/tests/client/components/menu/open-in-editor-entries.spec.ts:21` 为该模块的唯一 import，属被一并删除的钉值测试本身。
- `packages/dsh-git-worktree/src/**` 与 `packages/dsh-open-in-editor/src/**` 对该路径的 import 命中数为 0，故 `src/client/index.ts`、`worktree-manager-modal.tsx` 等无需同步修补。
- `packages/dsh-git-worktree/lib/types/client/menu/open-in-editor-entries.d.ts` 未被 git 跟踪（`.gitignore:2 lib/`），属旧构建产物，不构成源码引用。

工作区变更面（`git status --porcelain -uall`）：

```
 D packages/dsh-git-worktree/src/client/components/menu/open-in-editor-entries.ts
 D packages/dsh-git-worktree/tests/client/components/menu/open-in-editor-entries.spec.ts
```

## 遗留与承接

1. **`packages/dsh-git-worktree/README.md:51`** — 测试矩阵行仍列举 `open-in-editor-entries` 作为 client 测试示例。属文档提及、非消费点，不阻断本票；按本票边界「该包文档不动」未改，留待 git-worktree 侧文档清理。
2. **`packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx:56`** — 注释中 `customCommandNames` 的坐席注入面注记，design.md 已登记为悬空描述（归 git-worktree 侧后续清理，**本票不碰**），本次未改。
3. **`packages/dsh-open-in-editor/lib/types/shared/protocol.d.ts` / `lib/types/index.d.ts`** — 旧构建产物中仍存 `'/api/dsh-open-in-editor/run'` 字面量；`lib/` 被 `.gitignore` 忽略、不进版本库，下次 `pnpm build` 自然消失，无需手工处理。任务 3 已删除源码侧 `OPEN_IN_EDITOR_API.run`（本票 `Depends: 3`），故源码面无残留。
4. **`历史计划归档`** — 历史计划文档（`open-in-editor-v0.6.0`、`git-worktree-v0.9.0`）保留 run 路由原文，属沿革记录、不参与判定，按仓规不改。
5. **提交承接** — 本票改动按要求与任务 3 的 run 路由删除**同批提交**（用户指令禁止本次 commit），当前改动保留在工作区未暂存状态，由控制器在 9.2/收口时按实际 `git status --porcelain -uall` 清单选择性暂存。
