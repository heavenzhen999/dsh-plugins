---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: .kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.3.log
---

> 网页端方向读取与建档入参泛化任务，不引入额外 Feature Flag；按 TDD 先写测试并留下 RED 输出；未改 `tasks.md`；未创建提交；`impl-2.3.log` 不提交。

## 变更摘要

- `packages/dsh-prompt-hub/src/client/components/panels/clip-action.ts`：
  - 新增导出 `ClipTextSelection { text: string; role: ClipSourceRole }`；`ClipSelectionState` 扩展它并保留 `rect`。
  - `ClipActionShares` 新增可选 `getDirection?: () => ClipAnchorDirection`；`createClipAction` 的 `render` 每次按 `shares.getDirection?.() ?? CONFIG_DEFAULTS.clipAnchorDirection` 读取方向并传入 `positionOf`，缺省仍为 `down`。
  - 既有选区判根/排除、文本 trim、角色判定、浮标挂载与 `registerClipAction` 导出/签名均保持不变。
- `packages/dsh-prompt-hub/src/client/components/panels/clip-action-capture.ts`：
  - `ClipCapture.save`、`buildClipCapture` 与内部 `run` 的入参收窄为 `ClipTextSelection`，并再导出该类型供公开消费；`ClipSelectionState`（含矩形）因结构兼容仍可直接传入。
  - `ClipActionMountShares` 新增可选 `getDirection`，`mountClipAction` 透传给 `createClipAction`，网页挂载可携带方向读取。
  - 8000 码点截断、标题规则、来源角色/采集时间、成功/失败提示、清选区、关浮标与 `onSaved` 刷新语义未改；`registerClipAction` 生命周期包装继续保留供 2.5 接管。
- 测试：
  - `tests/client/components/panels/clip-action.spec.ts`：新增 4 例，覆盖 `getDirection` 缺省默认 down、`up`/`right` 渲染定位、方向切换后 `recompute` 重排已显示浮标。
  - `tests/client/components/panels/clip-action.spec.tsx`：新增 4 例，覆盖 `buildClipCapture` 仅文本+角色入参、`createClipCapture.save` 仅文本+角色入参的建档/提示/清选区/关浮标/刷新、网页挂载缺省方向与 `getDirection` 贯穿及切换重排；既有选区排除、手势、截断、成功/失败提示与保存刷新用例保持通过。

## 需求与设计核对

- Requirements：4.1（网页选中文本浮标与点击建档回归）；4.4（方向切换后按新方向定位，`getDirection` 每次 render 读取 + `recompute`）；4.7（既有选区判根与 composer/portal 排除回归）；6.2（8000 字符截断、来源角色/采集时间、提示与刷新不回归）。
- Design：Boundary Commitments（只触碰 `WebClipEntry`、`ClipCapture` 对应文件与测试）；`WebClipEntry 与 ClipPosition` 的 `ClipActionShares.getDirection` 契约、每次 render 读取方向；`ClipCapture` 的 `ClipTextSelection` 收窄、`ClipSelectionState` 扩展、既有网页调用兼容；Testing Strategy 的方向读取默认/切换与既有回归要求。
- Implementation Notes：未改 `client/index.ts`、`switches.ts`、设置卡、桌面模块、`tasks.md`；保留 `registerClipAction`；未创建提交。

## 证据明细

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| RED typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=2`；`clip-action.spec.ts` 三处新用例报 `getDirection` 不在 `ClipActionShares` |
| RED | `pnpm -C packages/dsh-prompt-hub exec vitest run tests/client/components/panels/clip-action.spec.ts tests/client/components/panels/clip-action.spec.tsx --maxWorkers=1` | `RC=1`；`Test Files 2 failed (2)`、`Tests 4 failed \| 49 passed (53)`；失败项为 up/right 渲染定位、方向切换重算、网页挂载 `getDirection` 贯穿 |
| GREEN typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=0`（无报错） |
| GREEN 定向测试 | 同 RED 的定向 vitest 命令 | `RC=0`；`Test Files 2 passed (2)`、`Tests 53 passed (53)` |
| FINAL test | `pnpm -C packages/dsh-prompt-hub test --maxWorkers=1` | `RC=0`；`Test Files 31 passed (31)`、`Tests 732 passed (732)`（基线 724 + 新增 8） |
| 原始输出 | `.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.3.log` | 含 RED/GREEN/FINAL 全文与各自退出码 |

## 备注

- 全包测试附加 `--maxWorkers=1` 以限制并发为单 CPU；等价于 `pnpm -C packages/dsh-prompt-hub test`。
- `impl-2.3.log` 不提交；`tasks.md` 未改；未创建提交。
