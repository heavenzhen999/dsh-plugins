---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: .kiro/specs/20261229-prompt-hub-clip-entry/task-back/host-verification-result.md
---

> 真实验证任务：未修改任何源码、测试、文档、spec 元数据或 `tasks.md`；未创建提交。真实宿主不可运行，清单与结果已落盘并逐项标记；`impl-3.1.log` 不提交。

## 变更摘要

- 新增 `.kiro/specs/20261229-prompt-hub-clip-entry/task-back/host-verification-result.md`：
  - 整理可执行验证清单，覆盖两端设置卡三项可见/可编辑/可保存/可复位（S1–S5）、桌面右键入口/无浮标/无选区与跨来源与输入区不出现/点击建档与成功清理/失败可重试/Esc 与外部关闭/缺服务 fail-open（D1–D8）、网页浮标四向与回退/方向保存后生效/网页右键无入口/输入区排除/失败保留（W1–W7）、剪藏开关实时摘挂与提示词按钮/浮层/剪藏回归（G1–G3），并单列键盘焦点与 Shift+F10 可达性（K1）、原生右键菜单保留/替换（K2）两项待确认项。
  - 每项含 ID（需求）、操作、预期、当前结论、静态/测试证据、证据位置、备注；因本 worktree 构建无法载入运行中宿主，所有真实宿主结论为 `MANUAL_VERIFY_PENDING`，jsdom/单测/静态契约证据另列 `PASS`，不冒充真实宿主通过。
  - 记录环境限制：本机宿主 0.2.2-rc.5；desktop profile 为 prompt-hub 0.1.2，web profile 链接主工作区（`c5346f3`），均未加载本 worktree（`2e3652e`）构建；按边界不得改 profile/`~/.dsh`/宿主机或安装到用户 profile，故真实宿主验证未执行。
  - 附宿主 0.2.2-rc.5 `app.asar` 公开契约只读静态核对（`uiConversation.interactions`、`conversation.chat.text-interaction` keyed 槽、contextmenu 选区守卫与关闭语义、`dshDesktop` 预加载注入）及证据索引 E1–E14。
- 新增 `.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-3.1.log`（忽略文件，记录 build/typecheck/test 全文；build RC=0、typecheck RC=0、test 33 文件/759 用例通过）。

## 需求与设计核对

- Requirements：3.1、3.6、4.2、4.3、4.6、5.1、5.2、5.3、6.1 均映射到清单条目与证据位；另以 D1–D8/W1–W7/G1–G3 覆盖任务原文及相邻验收项（2.2–2.5、3.2–3.5、3.7–3.8、4.1/4.4/4.5/4.7、6.1/6.2）。
- Design：Testing Strategy「Real Host Validation」全部要点与 System Flows/Esc 外部关闭/保存失败重试语义纳入清单；组件与契约落点以源码行号静态核对，并附 0.2.2-rc.5 宿主契约只读核对。
- 边界：仅新增 `task-back/` 下证据/回执文件；未改 `tasks.md`；未创建提交；未安装到用户 profile 或修改宿主/profile；`host-verification-result.md` 与回执使用仓内相对路径，未写本机绝对路径。

## 证据明细

- 构建与静态/测试：`task-back/impl-3.1.log`（`TYPECHECK_RC=0`；`TEST_RC=0`；`Test Files 33 passed (33)`、`Tests 759 passed (759)`；`pnpm -C packages/dsh-prompt-hub build` 退出码 0）。
- 宿主契约静态核对：`task-back/host-verification-result.md` §4 E13（DeepSeek Harness 0.2.2-rc.5 `app.asar` 内源文件）。
- 清单与结果：`task-back/host-verification-result.md`（真实宿主结论全部 `MANUAL_VERIFY_PENDING`，K1/K2 单列待确认）。
