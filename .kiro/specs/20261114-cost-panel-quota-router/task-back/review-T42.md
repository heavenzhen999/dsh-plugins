---
VERDICT: APPROVED
TASK: T42（4.2 界面与判定边界回补）
RC: 0
EVIDENCE: task-back/review-T42.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.2（T42）
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test` → RC=0，70 文件 / 1767 例；日志 `/tmp/t42-test.log`）
  - Typecheck: PASS（`pnpm -C packages/dsh-cost-panel typecheck` → RC=0；日志 `/tmp/t42-tc.log`）
  - TBD/TODO grep: CLEAN（两个改动文件 0 命中）
  - Secrets grep: CLEAN（0 命中）
  - Static checks: PASS（tsc --noEmit 无输出；新代码对 `RouteSkipReason` 只作 type import 使用，无 type-only-as-value）
  - Boundary: WITHIN（`git diff --name-only HEAD` 仅 `src/client/components/settings/route-panel.tsx` 与其 spec；`i18n/index.ts`、`routes/`、`tools/` 零改动）
  - Boundary audit: CLEAN（无跨边界协作、无新共享所有权；新增标记沿用组件既有 `data-route-*` 约定）
  - RED phase: VERIFIED（`impl-T42.log:10`：`Tests 4 failed | 10 passed (14)`，四条新用例全红，失败点均为缺失标记）
- FINDINGS:
  1. [FYI] 六类展示态在组件层各有独立可断言标记：判定位 `data-route-reason`（六值之一）、行根 `data-route-recommended` / `data-route-broken`、实例名 `data-route-name-muted`；文案全部经 `SKIP_KEYS` → `KEY.routeSkip*`，与 `src/client/i18n/index.ts:278-283` 的 zh 逐字一致（达到阈值 / 额度不可用 / 额度状态缺失 / 不在适用时段 / 实例已损坏 / 可用但优先级低），未新增 i18n 键、无自编文案。
  2. [FYI] 损坏实例独立性真成立：`shownReason = broken ? 'instance-broken' : quotaReason`（`route-panel.tsx:381`），展示原因只读实例投影的 `broken`、不读判定 `skipReason`；判定给的额度原因原样留在 `data-route-quota-reason`，两槽不互相改写；R8b 断言同源时判定位恰一句 `textContent`，不叠两句。弱化样式落在既有 `.nameMuted`（`route-panel.module.css:103`，`color: var(--dcp-muted)`）。
  3. [FYI] R9 由受控 props 驱动、无定时器：组件 effect 仅依赖 `client`（`route-panel.tsx:177-193`），`rerender` 换 `route` 替身触发第二次读取；全段无 `vi.useFakeTimers` / `sleep` / 真实延时；行身份用 `expect(rowOf('a')).toBe(rowA)`（DOM 节点对象同一性，非文本相等），且 `toBe` 断言先于旧引用文本断言执行，顺序正确。
  4. [CONCERNS] M4（`key=index`）经独立复核确为不可观测（RC=0，14 例全绿），判断合理：R9 覆盖的是「顺序不变 + 键值唯一」场景，纯受控展示行在 index key 下渲染等价；R9 的「整表重建」判别力由「判定按数组下标贴」类变异坐实（本次 V1 亦令 R7/R9 转红）。不构成缺陷，不阻塞本票。
  5. [CONCERNS] 损坏原因由实例投影派生、与判定表（`design.md:489` broken → `instance-broken`）双源并存。两源来自同一次 `GET /cost-panel/route` 响应，且需求 8.1 要求与设置卡同口径，故不构成隐藏耦合；仅记 FYI 级风险：若宿主判定将来改变 broken 映射，界面派生会覆盖判定结论。
- REMEDIATION: N/A（APPROVED）
- SUMMARY: 三条边界均有判别力经独立变异复核的组件级断言，文案逐字取字典、损坏原因与额度原因互不覆盖，边界内零越界，门禁全绿。

## 证据明细

### ① 独立变异复核（本次自做，改坏 → 跑定向 → 确认 → `cp` 还原，`git diff --stat` 已复原）

| 变异 | 我的改动 | 实测 |
| ---- | -------- | ---- |
| V1 原因键错位 | `SKIP_KEYS['threshold-reached']` → `KEY.routeSkipUnavailable` | RC=1，4 failed（R1 / R2 / R7 / R9）——文案与标记断言有判别力 |
| V2 损坏被额度原因覆盖 | `shownReason = quotaReason ?? (broken ? 'instance-broken' : undefined)` | RC=1，1 failed（R8）——损坏独立性断言精确守护 |
| V3 `key=index` | `key={entry.id}` → `key={index}` | RC=0，14 passed——不可观测，与实现者 M4 声明一致 |

与实现者声明对照：M1（只读判定）/ M2（quota-reason 串味）/ M3（按下标贴）/ M5（去弱化挂点）三个红向未逐一重放，但 V1/V2 分别覆盖同族判别力；M4 独立复现一致。

### ② 门禁落盘

- `pnpm -C packages/dsh-cost-panel typecheck > /tmp/t42-tc.log 2>&1` → RC=0。
- `pnpm -C packages/dsh-cost-panel test > /tmp/t42-test.log 2>&1` → RC=0，`Test Files 70 passed (70)` / `Tests 1767 passed (1767)`；本票新增 4 例（R7 / R8 / R8b / R9），未新增 i18n 键，`locales.spec.ts` 参数化计数未变。

### ③ requirements / design 落点核对

- 5.1（每行显示可用性）→ R7：推荐行 `data-route-recommended`、跳过行 `data-route-reason`，两态可断言。
- 5.2（跳过原因可区分）→ R7：六值逐一断言标记与字典文案，并断言六句互不相同（合并 / 缩写 / 自编均转红）。
- 5.4（状态变化只更该行不重排）→ R9：`orderOf()` 前后不变、三行节点 `toBe` 同一节点、仅 b 行文案与原因更新、两个读面各 `getRoute` 恰 1 次。
- 8.4（损坏实例判跳过 + 与额度无关的独立原因）→ R8 / R8b：原因出「实例已损坏」，`data-route-quota-reason` 保留判定原文，同源时不重复输出。
- 4.4（空态）由既有用例 `route-panel.spec.tsx:304` 承载，本票未触碰空态路径，无回归。

### ④ 与 design 的一致性

- `design.md:523`「损坏实例的名字转 muted，原因出「实例已损坏」」——已落地（`.nameMuted` + `KEY.routeSkipBroken`）。
- `design.md:522`「六值直出文案、不合并、不缩写」——`SKIP_KEYS` 六键一对一，无合并分支。
- `design.md:444`「状态更新按 entryId 定位」——`judgmentsOf` 以 `entry.id` 为键建表，行渲染 `key={entry.id}`。
