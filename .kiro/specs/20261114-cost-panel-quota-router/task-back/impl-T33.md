STATUS: READY_FOR_REVIEW
TASK: T33
RC: 0
EVIDENCE: task-back/impl-T33.log
---

## 变更摘要

- 实例卡（`config-provider-card.tsx`，纯 props）：首行额度类型之后加限制模式两档段控件；新增 props `limitMode?: LimitMode`（缺席 = 路由配置映射里无该实例键 = 阈值档，唯一兜底 `DEFAULT_LIMIT_MODE`）与 `onLimitMode(id, mode)`；受控（不本地翻转）、同档点击零回调、损坏卡整块不出、`disabled` 透传。
- 卡壳（`cost-panel-settings-card.tsx` 接线段）：新增可选 `route?: RouteApiClient` 注入点（同一份也下发 RoutePanel）；挂载 `GET /route` 取 `limitModeByInstance`，切换 `POST /route/limit-mode` → 响应 `config` 落映射 → `routeEpoch+1` 让路由列表重读（取新结论）；写失败不翻档、不重读。
- 阈值区零改动（`THRESHOLD_COLUMNS` + `PROVIDER_WINDOWS` 过滤原样），无 `provider === 'opencode-go'` 分支（7.2/7.3）。
- 段控件 4 条 CSS 规则落在卡片自己 import 的 `cost-panel-settings-card.module.css`（全走 `--dcp-*` token，零字面量色值）。
- 用例：卡 +6（L1 未设置按阈值档 / L2 映射取值 / L3 受控与幂等 / L3b 回写后重渲染 / L4 损坏与禁用 / L5 余额类 + 阈值区不变）；卡壳 +2（F1 一次切换的 `postLimitMode → getRoute` 顺序与列表新结论、F2 写失败零重读）。既有 6 处首行序列/按钮闭集断言按新落点就地更新。
- 门禁：typecheck RC=0｜test RC=0（69 文件 / **1758** 例 = 基线 1750 + 8）｜oxlint RC=0｜oxfmt --check RC=0（首次两文件格式不合已就地格式化并重跑两项门禁）。
- 未新增文案键（i18n 源文件在边界外）；未提交、未改 tasks.md。

## 证据明细

见 `task-back/impl-T33.log`（RED → GREEN 计数、门禁四命令与 RC、逐文件落点行号、自审逐条、用例清单）。

CONCERNS（非阻塞，均需边界外文件）：C1 原型 `design/cost-panel-sidebar/settings.html` 未加段控件（design.md:503/511 记为「实现时加入」），同步时须与 `route-locales.spec.ts` 的 PROTOTYPE_KEYS 迁移同票；C2 挂载期两次 `GET /route`（路由快照归 route-panel 自持，本票边界不含它）；C3 限制模式写失败无提示面（字典无键）；C4 段控件样式落在共享样式表。
