---
STATUS: READY_FOR_REVIEW
TASK: 6.2
RC: 0
EVIDENCE: task-back/host-verification-result.md
---

## 变更摘要

在隔离的真实 DSH 0.4.0-rc.2 网页实例（最终构建 `bd5a358`，`message-quotes` 启用）完成网页端单节点、跨节点、代码块、表格、跨来源、引用胶囊位置与顺序、成功/失败保存、开关实时挂摘、`message-quotes` 禁用静默缺席、无自绘浮标/右键入口等验证；另以 `window.dshDesktop` 标记做桌面分支辅助模拟。逐项结果与限制写入 `task-back/host-verification-result.md` 的 6.2 节。

## 未验证与限制（如实登记）

- 原生桌面 Electron 窗口因 `sessionLocked=true` 未操作，真实桌面右键回归标为「未验证」；桌面分支模拟不等同于真实桌面。
- 隔离 profile 无第三个 `conversation.chat.selection-actions` 提供者，「与其它次级动作并存」未验证；已确认与宿主引用动作并列且两者可点。
- 8100 码点长选区真实手势未验证：宿主在选区端点离屏时隐藏胶囊，程序化点击隐藏按钮的记录不计为真实验证；截断逻辑由单测覆盖。
- 滚动时宿主以 `visibility:hidden` 隐藏胶囊及其内动作，DOM 由宿主保留挂载；清空选区、Esc、外点后 bar 与动作均从 DOM 移除。
