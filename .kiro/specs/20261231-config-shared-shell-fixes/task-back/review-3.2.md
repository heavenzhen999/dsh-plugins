---
VERDICT: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.md
---

## 审查发现

### 机械检查

- Tests：`pnpm -C packages/dsh-plugin-shared test` RC=0（22 files / 329 tests）；`pnpm -C packages/dsh-session-notification test` RC=0（24 files / 457 tests）。
- 占位标记（`TBD` / `TODO` / `FIXME` / `HACK` / `XXX`）：两份改动文件 0 命中；`.skip` / `.only` 0 命中。
- 密钥模式：0 命中。
- 静态面：diff 不含新增 import、新增依赖或运行时敏感构造；改动仅为一个 it 标题改写、三处断言改写、四份覆盖规格常量与两个新 describe。两个 spec 均由 vitest 真跑通过（模块加载与渲染路径已实际执行）。
- 边界：WITHIN。`git status --porcelain` 只有两个测试文件 + 未跟踪 `task-back/impl-3.2.md`；`git diff -- packages/*/src` 为空，CSS / docs / tasks.md 零改动。
- 边界审计：CLEAN。未改生产源码、未新建 spy、未把行为推给上游或宿主面；`借不到宿主类 → 包内兜底` 的 describe 在 diff 中只有上下文行，结构断言保持原样。
- RED 证据：VERIFIED（独立变异复核，见下）。

### 正向断言是否真会失败（逐条核对）

1. `settings-field-row.spec.tsx:494`「键在字典里查不到」：`expect(...).toBeNull()` + 标签为空 + 不含键名，三处并列；节点被重建即红。
2. `:938`「无提示文案不建节点」（describe 起于 `:925`）：`querySelector(...)` 为 null，且钉住 `[data-settings-field-shell]` 4 个、标签 4 个、布尔壳 children=1 / 其余壳 children=2——节点数与结构同时钉死，不靠空集合。
3. `:957`「有提示文案仍渲染」：先 `toHaveLength(4)` 钉节点数，再逐节点断言文案、`zzz_hint`、`data-invalid=false`，末行钉布尔形态 `title` 与提示位同源。
4. `:976`「非法态必带文案」：先断言 `LABELS.invalid` 非空（防判据吞原因），再钉 4 个节点、`zzz_invalid`、`data-invalid=true`。
5. `:1008` A-09 三形态：改用 `*_HINT_SPEC` 并把提示位节点数钉到 3，原「遍历提示位断言类」不再落进空集合。
6. `:1037` 滑块：改用 `SLIDER_HINT_SPEC` 后 `mustQuery('[data-settings-field-hint]')` 才有节点可断（旧的 `SLIDER_SPEC` 在此已无节点，断言会因 mustQuery 抛错而失败）。
7. `:1049` 开关：正向 `toBe(css.switchEnd)`、负向不含 `zzz_input`，外加字段壳仍为 `zzz_field`。
8. `settings.spec.tsx:401` / `:532` 两处循环改写：均为 `querySelectorAll(...).toHaveLength(0)`；前者顶层执行，后者在事件行循环内、每轮各断一次。

### 变异复核（独立复跑，未入库）

备份源码到 `/tmp` 后，把 `hintNode` 判据临时改回「恒建节点」并删掉 `Switch` 的 `className`，重跑两包：shared RC=1（5 例红，含本任务新增的「缺键」「无文案不建节点」「开关类归属」三条），notify RC=1（2 例红，正是两处被改写的循环）。随即 `cp` 还原，`git diff -- packages/*/src` 为空、工作区只剩既有两个测试文件。结论：新增/改写的断言在实现回退时确实红，不存在空转。

### 非阻塞意见

- Suggestion：开关用例的 `not.toContain('zzz_input')` 被上一行 `toBe(css.switchEnd)` 严格包含，属冗余负向断言；且既有布尔行用例（`:1188`）已断过同一正向类，新用例的正向部分重复、净增价值主要在「壳仍是宿主字段类」这条并列证据。
- FYI：其它包（`dsh-ui-plus`、`dsh-prompt-hub`、`dsh-figma-mcp`、`dsh-open-in-editor`、`dsh-open-design-mcp`、`boolean-only-settings-card`）对 `[data-settings-field-hint]` 的断言都落在有文案的行上（直接取值或 throw），不因 3.1 判据变成空转；本任务边界只列两包，未扩改，判断成立。
- FYI：不可用态的原因文案由既有滑块用例（`:658`，断言 `阈值由宿主管理`）承载，本任务未重复新增，符合 tasks 3.2 只点名 1.1 / 1.2 / 1.3 的范围划分。

**结论**：改动守在任务边界内，六种情形各有可定位的正向断言，无处因空集合恒真，两包全绿——接受本任务。
