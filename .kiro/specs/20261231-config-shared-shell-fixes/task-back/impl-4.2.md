---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

只改两处（`packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx`、`packages/dsh-plugin-shared/tests/client/components/settings/action-row.spec.tsx`）；`tasks.md`、其它源码与 `docs/` 零改动，未创建提交。

1. **契约面收窄**：`ActionRowProps` 的行内分支（`variant?: 'inline'`）删除 `title?: string` 及其上方「兼容既有调用方的旧字段，不进入渲染树」一句注释；分栏分支（`variant: 'split'`）的必填 `title: string` 与 `splitRow` 里的 `[data-action-row-title]` 渲染一字未动（需求 3.2）。
2. **删除前提已核（无真实调用方）**：全仓 `ActionRow` 调用点 3 处——`dsh-cost-panel` 行内形态只传 `result` / `statusTier` / `action`，无 `title`；`dsh-figma-mcp` 与 `dsh-open-design-mcp` 两处均为 `variant="split"`，`title` 走字典取词。故按任务删字段，不触发 BLOCKED 分支。
3. **用例面同步**：删除只为自证「该字段不渲染」而存在的 `describe('ActionRow 无标题节点')`；`PROPS` 里的 `title: '连接测试'` 与「按钮文案不含标题文字」这条在字段退场后已无主体的断言一并撤掉；补一条类型负例 `describe('ActionRow 行内形态的 props 面')`，用 `@ts-expect-error` 钉住「行内形态不接受 `title`」（仓内既有同形用法见 `packages/dsh-figma-mcp/tests/shared/protocol.spec.ts` 的「多余键必须编译失败」）。
4. **RED → GREEN 顺序**：先改写用例、源码不动跑 `typecheck`，在第 78 行得到 `error TS2578: Unused '@ts-expect-error' directive`（字段仍在声明，负例无处可中），作为旧行为的类型面证据；再删字段，`typecheck` 与全包用例转绿。

## 证据明细

- 完整输出：`task-back/impl-4.2.log`（4 段：RED typecheck、GREEN typecheck、GREEN 全包 test、结论；45 行，无本机绝对路径）。
- RED（源码未改、用例已改写）：`pnpm -C packages/dsh-plugin-shared typecheck` 退出码 **2**，`tests/client/components/settings/action-row.spec.tsx(78,7): error TS2578: Unused '@ts-expect-error' directive.`——即行内分支当时仍声明 `title`。
- GREEN typecheck：`pnpm -C packages/dsh-plugin-shared typecheck` 退出码 **0**（同一文件、无其它报错）。
- GREEN 全包用例：`pnpm -C packages/dsh-plugin-shared test` 退出码 **0**，`Test Files 22 passed (22)` / `Tests 329 passed (329)`（`-- <name>` 过滤在本仓不生效，实际为全包）。
- 类型面读数（改后）：`action-row.tsx:22-42` 判别联合中行内支只剩 `description?` / `result?` / `statusTier?` / `action`；`title` 在源码里只出现在分栏支声明（`:36`）、`splitRow` 解构（`:91`）与 `[data-action-row-title]` 渲染（`:102`）。
- 分栏分支标题仍在渲染：`ActionRow split 形态` 用例中 `expect(title!.textContent).toBe('连接测试')` 与「标题行不在描述行上方」「标题与描述不在同一左列容器」等断言原样保留，随 329 条全绿通过。
- 调用方核对命令：`grep -rn -B1 -A8 "<ActionRow" --include=*.tsx packages/*/src` 命中 3 处，仅 figma-mcp / open-design-mcp 两处带 `title=` 且同处为 `variant="split"`。
- 顺带读数（供 4.3 复核）：`grep -rn "兼容既有调用方" packages/ docs/ --exclude-dir=lib` 命中 **0 行**，本任务删注释后该表述在 4.3 的声明根内已清零。
- 改动面：`git status --porcelain` 仅两条 ` M`（`action-row.tsx`、`action-row.spec.tsx`）；两文件内 `TODO` / `FIXME` / `TBD` 命中 0。
- 已知范围外残留（不在本任务边界，供裁决）：`.kiro/specs/20261214-config-page-design-alignment/task-back/impl-2.3.md:12` 仍写「`title` 保留为可选 prop 以兼容既有调用方」，属历史回执，未改。
