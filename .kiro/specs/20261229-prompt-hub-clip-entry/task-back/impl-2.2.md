---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: .kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.2.log
---

> 定位/渲染辅助任务，不引入 Feature Flag；按 TDD 先写测试并留下 RED 输出；未改 `tasks.md`；未创建提交；`impl-2.2.log` 不提交。

## 变更摘要

- `packages/dsh-prompt-hub/src/client/components/panels/clip-action.ts`：
  - 新增 `ClipViewportSize` / `ClipBadgeSize` 导出接口与宽度回退常量 `BADGE_WIDTH = 96`（高度沿用 `BADGE_HEIGHT = 28`）。
  - `positionOf(rect, direction = CONFIG_DEFAULTS.clipAnchorDirection, viewport?, badge?)` 扩展四向：`down`/`up` 水平左缘对齐选区，`left`/`right` 与选区上缘对齐；`GAP`/`EDGE` 沿用既有取值。首选方向完整矩形放不下时先试对侧（`down↔up`、`left↔right`）；仍放不下则把首选落点夹回视口可容纳范围；返回整数像素。未传方向等价默认 `down`；尺寸为 0/非有限值时逐轴回落本地常量。
  - `createClipAction` 的 `render` 在写入文案后读取浮标元素 `getBoundingClientRect()` 的实测宽高并传入 `positionOf`；测量抛错时按 0 处理走回退常量。方向暂按 `CONFIG_DEFAULTS.clipAnchorDirection` 调用（2.3 接入 `getDirection`）。保留既有选区排除、浮标挂载/回收与 `registerClipAction` 生命周期包装及签名。
- `packages/dsh-prompt-hub/tests/client/components/panels/clip-action.spec.ts`：新增 10 例：
  - 四向落点（注入视口与浮标尺寸）、默认方向向下、四种对侧回退、对侧仍放不下时视口夹取与完整可见、未注入视口/浮标尺寸走 `window` 与回退常量、整数像素输出。
  - 渲染时实测宽度参与右缘夹取、实测高度参与垂直回退、实测为 0 回落回退宽高、测量抛错时不阻断渲染并回落常量。
  - 既有选区排除、滚动重算、手势、建档、挂载回收与旧定位回归用例保持通过。

## 需求与设计核对

- Requirements：4.2（四向落点与对齐）；4.3（首选放不下先试对侧，仍放不下夹回视口并保持完整可见）。
- Design：Boundary Commitments（定位只在 `clip-action.ts` 内，不触碰共享包、宿主与其它任务文件）；`WebClipEntry 与 ClipPosition` 契约签名 `positionOf(rect, direction?, viewport?, badge?)`、四向对齐规则、对侧回退与夹取、渲染实测尺寸与 0/不可用回落常量；File Structure Plan（仅改 `clip-action.ts` 与其测试）；Testing Strategy（四向落点、对侧回退、视口夹取、渲染测量与既有回归）。
- Implementation Notes：未添加 `getDirection`（2.3 接入）；保留 `registerClipAction`（2.5 接管）；未改 `clip-action-capture.ts`、设置卡、组合根与 `tasks.md`。

## 证据明细

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| RED | `pnpm -C packages/dsh-prompt-hub exec vitest run tests/client/components/panels/clip-action.spec.ts --maxWorkers=1` | `RC=1`，`Test Files 1 failed \| 1 passed (2)`、`Tests 10 failed \| 35 passed (45)`；新增用例失败：整数像素（expected 10.4 to be 10）、实测宽度夹取（expected '964px' to be '816px'）、实测高度回退（expected '728px' to be '632px'）、0 回落常量与测量抛错回落（expected '1004px' to be '920px'）；另 5 条纯定位用例因测试内辅助函数 `rectOf` 作用域错误先报 `ReferenceError`，已在 GREEN 前移至顶层并在 GREEN 中通过 |
| GREEN（单文件） | 同上 | `RC=0`，`Test Files 2 passed (2)`、`Tests 45 passed (45)` |
| FINAL typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=0`（无报错） |
| FINAL test | `pnpm -C packages/dsh-prompt-hub test --maxWorkers=1` | `RC=0`，`Test Files 31 passed (31)`、`Tests 724 passed (724)`（基线 714 + 新增 10） |
| 原始输出 | `.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.2.log` | 含 RED、GREEN 单文件、FINAL typecheck 与 FINAL test 全文及各自退出码 |

## 备注

- `impl-2.2.log` 不提交；`tasks.md` 未改；未创建提交；仅改动上述 `clip-action.ts` 与其 `.spec.ts`。
- 全包测试附加 `--maxWorkers=1` 以限制并发为单 CPU；等价于 `pnpm -C packages/dsh-prompt-hub test`。
