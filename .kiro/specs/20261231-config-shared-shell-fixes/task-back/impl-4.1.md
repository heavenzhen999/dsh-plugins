STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log

## 变更摘要

- `packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts:64`：标题「八形态可构造：只有五种可编辑形态进宿主转换表…」改为「…只有六种（含滑块）可编辑形态进宿主转换表…」。
- 同文件 `:250`：标题「空草稿按清除记（五种可编辑形态一致）」改为「空草稿按清除记：六种（含滑块）可编辑形态一致」；外层括号改冒号，避免与「（含滑块）」形成嵌套括号。
- 只动这两处标题文本：断言、规格对象（`SPECS` / `EDITABLE_FIELDS` / `SLIDER`）、生产代码、文档与 `tasks.md` 均未触碰。
- 未新增「五种可编辑形态」「兼容既有调用方」字样。

## 证据明细

- 定位（改前）：`grep -n '五种可编辑形态'` 命中 `:64`、`:250` 两处，读数 2。
- 零残留（改后）：`grep -c '五种可编辑形态' packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts` → `0`。
- 数量与实现一致：`:42` 的 `EDITABLE_FIELDS` 为六项（`enabled`/`mode`/`name`/`interval`/`rawConfig`/`threshold`），`:66` 断言 `hostSpecs.map(field)` 与该六项全等；滑块形态由 `:146` 的 `SLIDER` 用例承载，`:186` 已断言其空草稿按清除记。
- 全包测试：`pnpm -C packages/dsh-plugin-shared test` → RC=0，`Test Files 22 passed (22)`、`Tests 329 passed (329)`，完整输出见 `task-back/impl-4.1.log`。
- 改动面：`git status --porcelain` 仅 1 个文件；`git diff --stat` 为 2 insertions / 2 deletions，行号仍为 `:64`、`:250`（无漂移）。
- RED 阶段说明：本任务只改用例标题字面量，仓内没有断言该标题文本的用例，因此不存在「先写测试令其失败」的可观察路径；等价的前后判据为上一条 grep 读数 2 → 0，且全包用例在改动前后均不含依赖标题文本的断言。
- 复核提示：`:250` 的循环体只遍历五个 fixture（`BOOLEAN`/`SELECT`/`TEXT`/`INTERVAL`/`MULTILINE`），滑块与数字字段的空草稿判据分别在相邻 describe 覆盖；标题按需求 3.1 统一口径写「六种（含滑块）」，按边界未向循环体补 fixture。
