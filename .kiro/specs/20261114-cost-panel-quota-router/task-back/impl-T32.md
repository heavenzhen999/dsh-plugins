---
STATUS: READY_FOR_REVIEW
TASK: T32
RC: 0
EVIDENCE: task-back/impl-T32.log
---

## 变更摘要

- 新增 `src/client/components/settings/route-panel.tsx`（602 行）+ `route-panel.module.css`：列表行（序号、实例名、次行「模型 · 思考等级 · 时段声明」、判定结果、上移 / 下移 / 删除）、空态、新增四步弹窗。
- 挂载：`cost-panel-settings-card.tsx:418` 在实例列表容器之后、**同一张卡内**插入 `<RoutePanel t={t} disabled={disabled} />`（+5 行，不另起卡片）。
- 判定按条目标识查表（`judgmentsOf:114` 以 `entryId` 为键，行 key / 写载荷定位都用 `entry.id`，序号只作显示）；写响应 `{config, verdict}` 同源整体替换，顺序与结论不会半新半旧。
- 六值原因直出文案（`SKIP_KEYS:88` 一一对应，含「可用但优先级低」）；空列表不渲染列表容器，故无表头可画。
- 新增弹窗（`AddRouteDialog:474`）：实例 → 模型（按该实例通道过滤）→ 思考等级（自由文本，design 待确认项已按「退化为自由输入」定案）→ 时段三选一；所选实例无候选模型时出 `routeNoModels` 并禁用确认。
- 原型同步：`design/cost-panel-sidebar/route.html` 跳过行补第六类原因（第 6 行「可用但优先级低」）；`route-locales.spec.ts` 的 `PROTOTYPE_KEYS` 17→18、注释「其余 8 条」→ 7 条。
- 未新增任何文案键（i18n 源文件在边界外）：删除复用 `instanceDelete`，读失败复用 `instanceReloadFailed`，上移 / 下移用箭头符号。
- 验证：typecheck 0｜test 0（69 文件 / **1750** 例 = 基线 1739 + 11）｜lint 0｜fmt:check 0。

## 证据明细

### RED（可核验）

| 段 | 做法 | 结果 |
| --- | --- | --- |
| 1 | 只写 `tests/client/components/settings/route-panel.spec.tsx`（组件缺席）跑全包 | `RC=1`，`Test Files 1 failed \| 68 passed`，`Tests 1739 passed`；失败面 `Failed to resolve import "../../../src/client/components/settings/route-panel.tsx"`（实现缺席即整面不可用） |
| 2 | 首轮挂载后跑全包 | `RC=1`，3 例失败：`settings.spec.tsx` 的 W8 / 09-F1 / 09-F2，同一断言 `queryByRole('alert') === null` 收到了读失败提示 |

第 2 段的根因与修复：读失败提示最初用 `role="alert"`，与同卡「立即刷新」的轻提示（`role="status"`）判据不一致，且污染「无 alert」断言 → 改 `role="status"`（`route-panel.tsx:297`），alert 只留给写失败；同轮修 `TS2322`（`PROVIDER_LABELS` 索引可能 `undefined`，`?? option.sourceProviderId` 兜底）。

### 五种情形 → 用例对照（`tests/client/components/settings/route-panel.spec.tsx`，10 例）

| 情形 | 用例 | 关键断言 |
| --- | --- | --- |
| 渲染 | R1 / R1b | 序号 1/2 与首行 `data-route-first`；实例名；次行逐字 `gpt-5 · high · 两者皆可`；判定「推荐」/「达到阈值」；推荐行 `data-route-recommended`；三个操作按钮 + 首末位 disabled；卡头「当前：闲时」；等级缺省时次行只出「模型 · 时段」 |
| 六类原因文案 | R2 | 六值逐条 `toBe` 字典原文（含「可用但优先级低」），且六句互不相同 |
| 空态 | R3 | `data-route-empty` 文案逐字；无 `[data-route-row]`、无 `[data-route-list]`、无 `th/[role=columnheader]/[data-route-head]`；新增行仍在 |
| 上移下移后顺序与结论同步 | R4 / R4b | 载荷 `{op:'move', entry:{id, delta}}` 逐字（无下标）；换序后 `orderOf()` 与每行判定文本/推荐标记/序号同时更新 |
| 无模型禁用确认 | R6 / R6b / R6c | 选无候选实例 → `routeNoModels` 文案 + `disabled` + 点击 0 次写请求；模型菜单只出该通道候选；四步载荷 `{instanceId, model, reasoningEffort, window}` 逐字；等级留空则载荷不带该键 |

补充判别力：R5 删除载荷只带 `{id}` 且其余条目相对顺序不变（`orderOf()` 断言）；R4 的 mock 返回「顺序已换 + 结论已换」两段同源响应，按下标贴原因的实现会在 `rowOf('a')` 的判定文本处转红。

### 门禁实测（命令与退出码）

- `pnpm -C packages/dsh-cost-panel typecheck` → `RC=0`
- `pnpm -C packages/dsh-cost-panel test` → `RC=0`，`Test Files 69 passed (69)` / `Tests 1750 passed (1750)`
- `pnpm lint` → `RC=0`（0 告警）
- `pnpm fmt:check` → `RC=0`

用例增量核对：`1739 → 1750 = +11`，其中 `route-panel.spec.tsx` 10 例 + `route-locales.spec.ts` 的 `PROTOTYPE_KEYS` 循环 1 例（17→18）；未新增文案键，故无「每键 +5」的量。

### 边界

只动 3 个既有文件（原型 1 处、设置卡挂载段 5 行、i18n 测试 3 处）+ 3 个新文件。`routes/`、`tools/`、`docs/`、`src/client/i18n/index.ts`、版本号、`tasks.md`、`design.md` 均未触碰（`git status` 见日志 §5）。

### CONCERNS（非阻塞，承接裁决）

1. **需求 4.3 无行内编辑入口**：设计稿 `route.html` 与任务卡的操作栏只有上移 / 下移 / 删除，改模型或等级当前只能「删除后新增」。若需行内编辑须另开票并补文案键（i18n 源文件不在本票边界）。
2. **上移 / 下移用箭头符号**：字典无这两个键、本票不能改 i18n 源文件，故按钮文案为 `↑` / `↓`（删除复用 `instanceDelete`）。若要中文文案须先在文案键清单里立键。
3. **写失败提示不完整**：删除失败走 `instanceDeleteFailed`，`move` / `add` / `update` 失败保持原状且静默（无对应字典键）；读失败复用 `instanceReloadFailed` 且为 `role="status"`。
4. **定时刷新未接**（需求 5.3）：面板只在挂载时取一次，写操作后用响应更新；沿用既有定时刷新的接线属卡壳/store 面，本票未接。
5. **挂载点无自动化断言**：仅在 `cost-panel-settings-card.tsx:418` 插入一行，位置由 diff 目检；若需断言「路由面板在实例列表之后」，须给设置卡加 route client 注入面（`register.ts` 在边界外）。
6. **全量 test 跑了 7 次**（逐次原因见日志 §4），超 `session-hygiene` §2 的 5 次上限 2 次；无纯重跑，每次都有代码或断言变更。
