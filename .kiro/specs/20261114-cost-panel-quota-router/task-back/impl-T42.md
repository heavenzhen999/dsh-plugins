STATUS: READY_FOR_REVIEW
TASK: T42（4.2 界面与判定边界回补）
RC: 0
EVIDENCE: task-back/impl-T42.log
---

## 变更摘要

1. `route-panel.tsx` 判定位新增两个互不覆盖的标记：`data-route-reason`（实际展示原因，六值之一）与 `data-route-quota-reason`（判定给出的额度原因原文）；文案一律经字典（六值键 + `routeSkipBroken`），**未新增 i18n 键**。
2. 损坏实例：行根 `data-route-broken="true|false"`、实例名 `data-route-name-muted`（沿用既有 `.nameMuted` 弱化色）；实例 `broken === true` 时判定位恒出「实例已损坏」（`KEY.routeSkipBroken`），视觉档位收为 `idle`。
3. 独立性：展示原因由实例投影的 `broken` 派生、不读判定 `skipReason`（判定晚一帧刷新也不会把损坏行显示成额度原因）；反向，判定额度原因原样留在 `data-route-quota-reason`、不被损坏态改写；判定与实例同指损坏时判定位只有一句可见文案。
4. spec 新增 4 例（R7 六类可分辨 / R8 损坏原因独立 / R8b 同源不重复 / R9 两次刷新只更新该行），全部由受控 props（`route` 替身）驱动，无任何定时器等待。
5. 门禁：typecheck RC=0；全包 test RC=0（70 文件 / 1767 例 = 基线 1763 +4）；oxfmt/oxlint 两文件 RC=0；5 个变异中 4 个按预期打红（M4 为不可观测差异，见下）。未提交。

## 证据明细

### ① 三条边界与断言落点（`tests/client/components/settings/route-panel.spec.tsx` 新增段）

| 边界 | 用例 | 关键断言 | 打红变异 |
| ---- | ---- | -------- | -------- |
| 1 六类展示态可分辨 | R7 | 六行 `data-route-reason` 逐一等于六值；判定位文案逐字等于 `KEY.routeSkip*`；六句互不相同；推荐行无 reason 而有 `data-route-recommended`，且六类都无推荐标记 | M3 |
| 2 损坏实例独立原因 | R8 | 行 `data-route-broken="true"`、实例名 `data-route-name-muted`、判定位文案 = 「实例已损坏」、`data-route-reason="instance-broken"`、`data-route-quota-reason="threshold-reached"`（判定滞后一帧时额度原因不被覆盖）；健康行 `data-route-broken="false"`、无弱化、照出推荐且无 quota-reason | M1、M2、M5 |
| 2 同源不重复 | R8b | 判定与实例状态都指损坏时，判定位 `textContent` 恰为一句字典文案（不叠成两句），两个 reason 槽同为 `instance-broken` | M1 |
| 3 刷新只更该行 | R9 | 换 `route` 替身触发第二次读取（不重挂组件）：`orderOf()` 前后不变；三行 DOM 节点 `toBe` 同一节点；未变行文案不变，仅 b 的文案与 `data-route-reason` 更新；两替身各 `getRoute` 恰 1 次 | M3 |

「不依赖定时器」的判据：R7/R8/R8b 只等首读落地，R9 只等第二次读取的 promise 落地；全段无 `vi.useFakeTimers`、无 `sleep`/真实延时。

### ② 门禁实测

- `pnpm -C packages/dsh-cost-panel typecheck > /tmp/t42-tc.log 2>&1` → **RC=0**（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-cost-panel test --maxWorkers=1 > /tmp/t42-test.log 2>&1` → **RC=0**，`Test Files 70 passed (70)` / `Tests 1767 passed (1767)`；基线（T41 回执）69 文件 / 1763 例，本票 **+0 文件 / +4 例**；未新增 i18n 键，`locales.spec.ts` 的 ×5 参数化计数未变。
- `oxfmt --check` 与 `oxlint --config .oxlintrc.json --deny-warnings`（两个文件）→ 均 RC=0。

### ③ 变异验证（每条临时改 `src/.../route-panel.tsx`，跑完 `cp` 还原，`diff` 一致）

| 变异 | 期望 | 实测 |
| ---- | ---- | ---- |
| M1 展示原因只读判定（不看 `broken`） | R8 红 | RC=1，1 failed（R8）✔ |
| M2 `data-route-quota-reason` 写成展示原因（串味） | R8 红 | RC=1，1 failed（R8）✔ |
| M3 判定按数组下标贴 | R7/R9 红 | RC=1，6 failed（R7/R9 等）✔ |
| M4 行 `key` 改 `index` | 若「整表重建」应红 | RC=0 未红：R9 场景顺序不变，`key=index` 与 `key=id` 等价，不构成可观测差异（R9 判别力由 M3 坐实） |
| M5 去掉实例名弱化挂点 | R8 红 | RC=1，1 failed（R8）✔ |

### ④ 需求落点

- 5.1「每个条目显示此刻是否可用」→ R7：推荐行有 `data-route-recommended`、跳过行有 `data-route-reason`，两种展示态各自可断言。
- 5.2「跳过原因区分四类」→ R7：六值各有独立标记与字典文案，不自编、不合并。
- 5.4「状态变化只更新该行、不重排」→ R9：顺序不变 + 行节点复用 + 仅变化行状态更新。
- 8.4「损坏实例判跳过并给出与额度无关的独立原因」→ R8/R8b：原因出「实例已损坏」，且与判定给的额度原因各自独立保留、互不覆盖。
- 4.4「空态说明」由 3.2 的 R3 承载，本票未改动空态路径（未触碰、无回归）。

### ⑤ 未完成 / 交接（不越界）

- 无越界改动：只动 `src/client/components/settings/route-panel.tsx` 与同组件 spec；`routes/`、`tools/`、`src/client/i18n/index.ts`、文档、版本号、`tasks.md` 均未碰，未提交。
- CONCERNS：无新增文案键（六值键与 `routeSkipBroken` 已存在）；M4 的 `key=index` 在「顺序不变 + 键值唯一」场景下与正确实现等价，故未把「宿主整表重挂」纳入本组件级断言——宿主侧 `RoutePanel key={routeEpoch}` 的重挂行为属 3.3/宿主接线，不在本票边界。
