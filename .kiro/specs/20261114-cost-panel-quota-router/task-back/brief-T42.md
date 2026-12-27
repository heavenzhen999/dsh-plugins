# Task Brief · T42（4.2 界面与判定边界回补）

## 范围

只动 `packages/dsh-cost-panel/src/client/components/settings/route-panel.tsx`（必要时 `route-panel.module.css`）与其 spec `packages/dsh-cost-panel/tests/client/components/settings/route-panel.spec.tsx`。不碰 `routes/`、`tools/`、`i18n` 源文件、文档、版本号；不提交。

## 三条边界与断言落点（全部组件级，不依赖定时器真实等待）

| # | 边界 | 组件级断言 | 反作弊形态 |
| - | ---- | ---------- | ---------- |
| 1 | 五类跳过原因（阈值 / 不可用 / 状态缺失 / 不在时段 / 实例已损坏）与「可用但优先级低」可分辨，文案取自字典 | 六行各带 `data-route-reason`（六值逐一）；判定位文案逐字等于 `KEY.routeSkip*`；六句互不相同；推荐行无 `data-route-reason` 而有 `data-route-recommended` | 只断文案会放过「六值共用同一标记」的实现；只断标记会放过自编文案 |
| 2 | 损坏实例：实例名弱化 + 原因出「实例已损坏」，且与该实例额度原因相互独立 | 行 `data-route-broken="true"`、实例名 `data-route-name-muted`、判定位文案 = `routeSkipBroken`；`data-route-reason="instance-broken"`（展示原因）与 `data-route-quota-reason`（判定给的额度原因原文）**并存**；非损坏行同名原因照旧出额度文案 | 造「实例 `broken:true` 而 verdict 仍给 `threshold-reached`」（判定滞后一帧）：只读 verdict 的实现会转红；反向造「非损坏 + `threshold-reached`」：损坏标记串到别行会转红；再断「verdict 与实例都指损坏」时只有一句可见原因（不重复） |
| 3 | 某条目状态在两次刷新间变化：列表顺序不变，只有该行状态更新 | 换 `route` 替身触发第二次读取（受控 props 变化，非定时器），断言 `orderOf()` 前后相同、未变行与变化行的 DOM 节点引用 `toBe` 同一节点、未变行文案不变、变化行 `data-route-reason` 与文案更新 | 「整表重建」会因节点引用变化转红；「按下标贴原因」会因顺序/文案错位转红；`getRoute` 每替身恰一次，排除多读 |

## 复用与不新增键

- 复用 3.2 的 harness（`FakeRoute` / `readOf` / `rows` / `verdictTextOf` / `orderOf`）与 `KEY` 字典；六值文案键与 `routeSkipBroken` 均已存在，**不新增 i18n 键**（避免 `locales.spec.ts` 全量 +5）。
- 损坏态口径与设置卡一致（`instance.broken === true` 才判损坏，缺席 = 不知道），但展示层由本组件独立派生，不依赖 verdict 是否已刷新。

## 红线

- 不越界改 i18n 源文件；确需新键则记 CONCERNS 并在回执写明，不擅自改。
- 不提交、不改 `tasks.md`。
