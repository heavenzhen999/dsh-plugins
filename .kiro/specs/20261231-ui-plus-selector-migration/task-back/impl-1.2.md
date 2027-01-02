---
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 0
EVIDENCE: task-back/verify-b14-slot-occupants.md
---

## 变更摘要

- 只做取证与落盘，未改任何源码、测试、配置或文档，未改 `tasks.md`，未提交。
- 两条取证来源并用：宿主打包产物（本机桌面端安装包内的 `app.asar`，`0.4.0-rc.2`）的槽渲染事实，以及本仓 `packages/**`／`docs/**` 全量「谁向该槽注册」扫描。
- 结论按现有证据记为「未证实」：只可证实「宿主只往槽里放一个 `button.newSession`」与「本仓无包注册该槽包裹层」，不可证实用户 profile 中第三方包裹层是否注入控件。
- 据此写明需求 2.2 触发条件不成立、本次走保留支（S2 不动），该项在 C3／C4 标注「未迁移」。
- 新增文件：`task-back/verify-b14-slot-occupants.md`（验证记录，四段齐备，已证实／未证实分列）、`task-back/impl-1.2.md`（本回执）。

## 证据明细

| 项 | 值 |
| --- | --- |
| 槽登记事实 | `"sidebar.session.action":{kind:`hoc`,scope:`root`}`（产物内 1 条） |
| 槽出口计数 | `renderSlot(`sidebar.session.action`)` = 1 处 |
| 宿主默认 children | `Tooltip` 内 1 个 `button.newSession`（`span.newSessionLabelMask > span.newSessionContent > 图标 + 展开态 span.newSessionLabel`，展开态另可带 `span.newSessionShortcut`） |
| 锚点／包裹层样式 | `ANCHOR_STYLE = { display: 'contents' }`；HOC 层为 `div[data-plugin][data-slot-children]`、同样 `display:contents` |
| 本仓注册面 | `sidebar.session.action`：`packages/**` = 0，`docs/**` = 1（盘点文档，非注册方）；共享槽名登记面无该常量；无 `kind:'hoc'` 注册；代码级动态拼接零命中 |
| 对照读数 | `sidebar.footer.action`：`packages/**` = 12，`docs/**` = 12（证明有注册的槽一定留痕，空结果非方法失效） |
| 宿主版本 | `0.4.0-rc.2`（`dsh-client-ui-layout@0.4.0-rc.2`，产物时间 2026-12-29） |
| 大输出日志 | `/tmp/b14-session-slot.txt`（26 行／4801 字节）、`/tmp/b14-sessionrow.txt`（17 行／4173 字节）、`/tmp/b14-hoc-children.txt`（35 行／7561 字节）；均在系统临时目录、不入仓 |
| 未实测项原因 | 本地 GUI 未登录读不到侧边栏 DOM；上游 TSX 不在本仓；用户 profile 注册面不在本仓可控范围 |

## 边界与偏差

- 未改动自身以外的任何文件；未触碰宿主、安装包、profile 与依赖（只读 `rg -a` 检索）。
- 文档中宿主路径一律以「本机桌面端安装包内的 `app.asar`」指代，未写入本机绝对路径。
- 与 `research.md` 的一处口径收紧：该处写「槽内先经过若干插件 HOC 包裹层才到达按钮」，实际实现是「无 HOC 层时按钮即锚点直接子元素；≥1 层时直接子元素变为该层渲染根」，记录按实现写入并据此加强保留支的论据，不改裁决。
- 本任务无代码改动，未跑测试与类型检查（无可测行为变更，属取证型任务），不触发 TDD 红绿循环。
