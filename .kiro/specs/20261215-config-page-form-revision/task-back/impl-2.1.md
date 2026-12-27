---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- `ActionRowProps` 改为 `inline` / `split` 判别联合；缺省 `variant` 仍走 `inline`，旧 props 与渲染顺序不变（兼容旧 `title` 字段不渲染）。
- 新增 `variant: 'split'`：同一操作行根内左列为标题行与带状态点的描述行，右列为唯一动作按钮；按钮文案、禁用位、标题、描述与档位全由调用方给出，组件不写盘、不内建文案。
- `action-row.module.css` 保留全部旧规则，新增 `.split` / `.text` / `.title` / `.splitDescription` 布局类。
- 测试保留旧 `inline` 断言，新增 split 结构、四档状态点映射、按钮禁用位与不内建文案、布局类断言。

## 证据明细

- 失败先写测试：`impl-2.1-red.log`，`pnpm -C packages/dsh-plugin-shared test` 输出 4 failed / 306 passed（RC=1：split 渲染缺标题节点、缺 `.split` 等规则）。
- 最终验证（完整输出见 `task-back/impl-2.1.log`）：
  - `pnpm -C packages/dsh-plugin-shared typecheck` RC=0
  - `pnpm -C packages/dsh-plugin-shared test` RC=0（23 files / 310 tests passed）
  - `pnpm -C packages/dsh-cost-panel test` RC=0（83 files / 1865 tests passed）
- 改动文件：
  - `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx`
  - `packages/dsh-plugin-shared/src/client/components/settings/action-row.module.css`
  - `packages/dsh-plugin-shared/tests/client/components/settings/action-row.spec.tsx`
- 未触碰共享包 barrel 与其它组件文件，未创建提交。
