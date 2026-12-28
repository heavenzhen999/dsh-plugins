---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.md
---

# 任务 4.2 回执：文档与规格静态一致性检查

## 结论

需求↔设计↔任务↔实现↔文档的会话菜单双目标/同 id/order 500、开关显示名与双开关独立、官方共存与手动停用及历史 profile 停用行、会话 cwd 来源与观察源、失败反馈、注销/中止语义、旧槽位与旧 Seat 退役、能力登记行号、共享使用方清单均已逐项核对一致；9 项静态门禁与 `oxfmt --check` 全部 RC=0，无失败清单。

## 本次修正（仅 DocsSet 文档）

`docs/projects/internal-contracts/open-in-editor.md`：

- §6/§7 将不存在的 `open-in-editor-fields.ts` / `OPEN_IN_EDITOR_FIELDS` 改为实际 `fields.ts` / `FIELDS`；补齐 `showMenuItems` 英文显示名与说明口径。
- §5 补充「与官方 `open-in-app` 共存」条目：不读写官方启用状态、共存表现、用户手动停用方法、历史 profile 已物化停用行的人工处理（需求 5.3）。
- §7 将 `tests/client-index.spec.ts` 从 `tests/client/` 移回 `tests/` 根列表。
- 评审整改：§7 测试目录将 `menu/`、`settings/` 改为实际路径 `components/menu/`、`components/settings/`；`task-back/verify-static.md` 校正失败反馈、注销/中止与测试布局等行号引用（打开失败 `notify` 指向 `workspace-menu-contribution.ts:72`，注销/中止补测试 `session-menu-contribution.spec.ts:627-668,684-709` 并移除不支持的 limits 引用）。

## 执行与证据

- 一致性核对结论（逐项口径、事实来源行号、结论）：`task-back/verify-static.md`
- 完整命令输出（首轮 9 项静态门禁 + oxfmt；修正后 r-docs/r-repo/oxfmt 复查）：`task-back/impl-4.2.log`
- 未修改生产源码、测试、配置、版本号、`tasks.md`、需求/设计正文与旧 spec 产物；未创建提交；未运行全量测试套件（按任务边界留给 5.1）。
