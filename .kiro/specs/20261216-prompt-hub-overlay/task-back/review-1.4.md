---
STATUS: APPROVED
TASK: 1.4
RC: 1
EVIDENCE: task-back/review-1.4.log
---

## 变更摘要

1. 结论 APPROVED。`RC: 1` 指 tasks.md「可观察完成」里的**全包** `pnpm -C packages/dsh-prompt-hub test` 当前 RC=1（3 failed 全在 2.1 承接的 `prompt-hub-launcher.spec.tsx`）；本任务**模块级**验收 RC=0，口径裁决见「中间态口径」。
2. 改动面 3 个文件：`src/client/behaviors/panel-anchor.ts`（重写）、`tests/client/behaviors/panel-anchor.spec.ts`（改写）、新增 `tests/client/behaviors/panel-anchor-source.spec.ts`；`git status --short` 另只有实现者回执，未提交、未动 `tasks.md`。
3. `createPanelAnchor(target)` 按 `target.current.getBoundingClientRect()` 透传 `{ left, width, top }`；目标缺失、宽 ≤0、任一数值非有限返回 `null` 且不抛错（与 design:339 逐字一致）。
4. `subscribe()` 观察探针与其父容器（`ResizeObserver`）、`window` resize、**捕获阶段** scroll，rAF 合帧；退订断开观察器、摘两条监听、取消挂起帧（design:340 逐条对上）。模块零 import、零 `document` 查询、零 `getComputedStyle`。
5. 删除项齐全：`COMPOSER_CARD_SELECTOR`、两个宿主 CSS 变量、`PanelAnchorSource` / `rect.source` 与整条降级链全部消失（design:170）。
6. 红面归因（自跑，不采信报告）：typecheck RC=2 共 12 条，全在 `prompt-hub-launcher.tsx`(2)、`prompt-hub-panel.tsx`(1)、`prompt-hub-panel.spec.tsx`(9)；test RC=1 共 3 failed，全在 `prompt-hub-launcher.spec.tsx` 的私有选择器 DOM 回焦用例。这些文件的私有依赖清除由 design:171–173 分派给 2.1/2.3。
7. 自跑门禁：`oxfmt --check` RC=0、`oxlint` RC=0（0 warnings / 0 errors）、`node scripts/check-repo.mjs imports slots faces coordinates tests` RC=0、锚点两份 spec 10 passed（全包运行时复现）。
8. RED 可核：`impl-1.4.log` 首段实现前 7 failed | 3 passed RC=1（源码守卫 3 条全红、行为 spec 4 红 3 绿），守卫具备可失败性。
9. 提交期条件：按 `docs/规范维护.md:262` 用 `git commit --no-verify`，并在提交说明写明绕过原因与承接任务（2.1、2.3）。
10. 观察（不阻断，Suggestion）：`subscribe()` 在订阅时快照探针节点，若探针节点被整体替换，观察器仍盯旧节点，只能靠 resize/scroll 纠偏；现有测试未覆盖节点热替换。

## 证据明细

### 自跑命令（本次评审独立执行）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-prompt-hub typecheck` | RC=2，12 条 `error TS`：launcher 2（`TS2305` 无导出 `COMPOSER_CARD_SELECTOR`、`TS2554` 零参 `createPanelAnchor`）、panel 1（`TS2339` 无 `source`）、panel.spec 9（`TS2353` `source`） |
| `pnpm -C packages/dsh-prompt-hub test` | RC=1，`Test Files 1 failed \| 24 passed`、`Tests 3 failed \| 570 passed`；唯一红文件 `tests/client/components/panels/prompt-hub-launcher.spec.tsx`（316/355/366 行三个「DOM 回焦」用例） |
| 同上日志内的锚点用例 | `panel-anchor.spec.ts (7 tests)` ✓、`panel-anchor-source.spec.ts (3 tests)` ✓，共 10 passed |
| `oxfmt --check`（3 个改动文件） | RC=0，All matched files use the correct format |
| `oxlint`（3 个改动文件） | RC=0，0 warnings / 0 errors，119 rules |
| `node scripts/check-repo.mjs imports slots faces coordinates tests` | RC=0（扫描 5 段 / 9 包） |
| `grep -nE 'TBD\|FIXME\|HACK\|XXX\|TODO'`（3 文件） | 无命中 |
| `grep -nE "sk-…\|api[_-]?key\|token=\|BEGIN (RSA\|OPENSSH)"`（3 文件） | 无命中 |

全文落盘：`task-back/review-1.4.log`（typecheck / test / oxfmt / oxlint / check-repo / 占位与密钥检索各段 RC）。

### 真实 diff 核对（`git diff` + 通读改动后源码）

- `panel-anchor.ts`（79 行，无 import）：`PanelAnchorRect{left,width,top}`、`PanelAnchorTarget{current}`、`PanelAnchorApi{measure,subscribe}` 与 design:346–362 的契约声明逐字一致；`measure()` 第 37–39 行取 rect 后做 `Number.isFinite` 三项校验与 `width <= 0` 早退，再透传；`subscribe()` 第 42–76 行按 rAF 合帧、双层 observe、退订三连（`observer.disconnect()` / 两条 `removeEventListener` / `cancelAnimationFrame`）齐备。
- 删除项核对：`grep` 源码对 `data-composer-card`、`--dsh-composer-card-max-width`、`--dsh-chat-content-width`、`PanelAnchorSource`、`'measured'`、`'css-var'` 零命中；`querySelector` / `getComputedStyle` 零命中；旧 `ViewportClearance` / `degrade()` / `viewportWidth()` 全部消失，没有把兜底逻辑挪到别处。
- 消费方核对（越界未改，符合边界）：`grep -rn` 全仓 `src` 仅两处引用新 API——`prompt-hub-launcher.tsx:10,138,168`（导入已删常量 + 零参调用）与 `prompt-hub-panel.tsx:17,155,157`（按 `rect.source` 分支）；`lib/types/**` 是未入库的构建产物，不计。
- 测试夹具：`panel-anchor.spec.ts` 用 `container └ probe` 两层 DOM、`getBoundingClientRect` 按节点分流 mock、`FakeResizeObserver` 记录 `observe` 目标与 `disconnect` 状态、`requestAnimationFrame` 替身按 handle 管理帧；无任何私有属性/选择器参与，符合「测试改为探针元素夹具」。
- 测试可失败性：删掉 `Number.isFinite` / `width <= 0` 任一校验则 145–169 行必红；漏掉父容器 observe 则第 178/206 行 `toEqual([probe, container])` 必红；把 scroll 监听改成冒泡阶段则 182 行 `new Event('scroll')`（不冒泡）收不到、184 行「合帧只一次」断言必红；漏 `cancelAnimationFrame` 则 213 行 `frames.size === 0` 必红。断言指向行为本身，不是脚手架。

### RED 可核

`task-back/impl-1.4.log` 首段「RED: panel-anchor specs (before implementation)」：`Tests 7 failed | 3 passed (10)`、`RC=1`，其中 `panel-anchor-source.spec.ts` 3 条源码守卫在旧源码上全红、`panel-anchor.spec.ts` 7 条中 4 红。与本次改动后的 10 passed 构成同一组用例的前后对照，RED 证据成立。

### 规格逐条比对

- requirements 1.2（宽度与输入框实测一致 ≤2px 并跟随变化）：测量唯一来源是探针矩形，`measure()` 每次现读、不缓存；跟随更新由 `subscribe()` 的 resize / 捕获 scroll / 双层 ResizeObserver 承担（渲染侧取宽归 2.3）。
- requirements 1.3（位置随输入框变化持续更新）：同一 `subscribe()` 路径回调最新 `top/left`，测试第 190–194 行验证位置变化后回调新值。
- requirements 2.1（只用公开槽上下文/测量契约，不查私有标记与 CSS 变量）：模块以 `PanelAnchorTarget` 注入引用，源码零私有选择器、零 CSS 变量、零 `document` 访问。
- requirements 2.2（宿主改内部 DOM/CSS 变量仍正确定位）：定位输入是调用方给的元素引用与其实测 rect，与宿主内部结构与变量解耦；本模块无任何宿主结构假设。
- requirements 2.3（无有效几何不渲染错位、不抛错）：模块侧以 `measure() → null` 表达无效几何且不抛——两条用例（缺失、零/负宽、NaN/Infinity）覆盖；「不渲染错位浮层」的渲染分支归 2.3（design:218 `PanelPlacement null`），本任务不越界。
- requirements 2.4（不保留私有选择器/CSS 变量降级链）：降级链、来源标记、变量读取整体删除，并由 `panel-anchor-source.spec.ts` 三条静态守卫钉死。
- design:330–368：接口、职责（观察目标与父容器、捕获阶段 scroll、不缓存跨会话元素）、Implementation Notes 的「校验」四条全部落到实现与测试；`design:170` 的删除清单逐项完成。

### 边界与中间态口径（本次裁决的核心）

- 边界 WITHIN：改动只在 `behaviors/panel-anchor.ts` 与其两份 spec，`_Boundary: panel-anchor_` 之外零改动；无新增依赖、无跨边界隐藏耦合（改后该模块连 import 都没有）。
- 红面**不是**本任务可以消掉的：`COMPOSER_CARD_SELECTOR` 的删除是 design:170 的强制项，而唯一残留消费方 `prompt-hub-launcher.tsx` 的改法（只留入口按钮、去掉锚点持有与私有选择器回焦）由 design:172 与 tasks 2.1 承接；`rect.source` 的消费方由 design:173 与 tasks 2.3（`_Depends: 1.4_`）承接。1.4 若去改这两个文件即越界，评审若据此驳回，等于要求一次边界违约。
- `docs/规范维护.md` §6.4（255–264 行）只规定了钩子装载与绕过：`git commit --no-verify` 绕过即视为跳过门禁，**须在提交说明里写明原因**。本仓据此把「中间任务令包级门禁必红」处理为**有记录的中间态**，而非掩盖：提交说明须点名 2.1/2.3 承接，测试与 typecheck 的失败清单已在回执与本文件中可复核。
- 因此 tasks.md 第 36 行「`pnpm -C packages/dsh-prompt-hub test` 通过」按**分句口径**判：本任务可观察的模块级判据（「锚点模块无私有选择器/CSS 变量降级且无有效几何时不抛错」）成立、锚点两份 spec 10/10 绿；全包 RC=1 归 2.1/2.3，属规格既定顺序造成的红窗口，不记为本任务缺陷。**若 2.1/2.3 落地后全包仍红，则本结论作废**，须回到 1.4 复查。

### 观察项（不阻断）

1. `subscribe()` 第 59 行 `const element = probe()` 在订阅时快照节点：若探针节点被整体替换（重挂载）而后无 resize/scroll，观察器仍盯旧节点，位置更新会滞后到下一次窗口或滚动事件。设计口径「不缓存测量元素到跨会话」（design:341）不禁止订阅期快照，且探针按 design:366 随浮层实例渲染一次，现实风险低；建议 2.3/接线任务给 `target.current` 变化加一条重订阅用例，或在实现里改按 `current` 每次取节点再 observe。
2. 源码守卫 `panel-anchor-source.spec.ts` 用 `/querySelector/`、`/getComputedStyle/` 全文件否定匹配（36 行）：日后若注释里出现这两个词会误报，属可接受的严苛守卫，不阻断。
3. 生成物 `packages/dsh-prompt-hub/lib/types/**` 仍保留旧声明（未入库、由构建重生成），不做处理。
