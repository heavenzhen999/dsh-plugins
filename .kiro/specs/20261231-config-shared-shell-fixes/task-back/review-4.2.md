---
VERDICT: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: task-back/review-4.2.md
---

## 审查发现

### 机械检查

| 检查 | 证据 | 结果 |
| --- | --- | --- |
| 真实改动 | `git diff HEAD --stat` → `action-row.tsx` 2 行删除（`:25` 的 `title?: string` 与 `:24` 的「兼容既有调用方的旧字段，不进入渲染树」注释）、`action-row.spec.tsx` 9 增 10 删；`git status --porcelain` 仅这两条 ` M` 加未跟踪的 `task-back/impl-4.2.md` | WITHIN |
| 测试（独立复跑） | `pnpm -C packages/dsh-plugin-shared test` → `RC=0`、`Test Files 22 passed (22)`、`Tests 329 passed (329)` | PASS |
| 静态检查（独立复跑） | `pnpm -C packages/dsh-plugin-shared typecheck` → `RC=0`（`tsc --noEmit`）；另跑三个消费包 `dsh-figma-mcp` / `dsh-cost-panel` / `dsh-open-design-mcp` 的 `typecheck` → 三者均 `RC=0` | PASS |
| 仓内门禁自查 | `node scripts/check/r-repo/index.mjs` → `RC=0`、`check:repo通过（扫描 6 项）`（全量 `check:all` 归 7.1，本任务不跑） | PASS |
| 占位标记 | 改动两文件 `TBD\|TODO\|FIXME\|HACK\|XXX` → 命中 0 行 | CLEAN |
| 密钥 | 差异仅类型字段、注释与用例，无凭据面 | CLEAN |
| 边界 | 改动面 = `ActionRow` 组件与其用例，与 `_Boundary: ActionRow_` 一致；`packages/**/src/**` 其它文件、`docs/**`、`.kiro/specs/**`（除本回执）零改动 | WITHIN |
| 边界审计 | 未把 4.3 的零残留核对或 5 的用例断言提前夹带；未新增导出、未改渲染路径、未引入新依赖；契约收窄与 design `Risks:286` 的预判同向 | CLEAN |
| RED 阶段 | `task-back/impl-4.2.log:3` `action-row.spec.tsx(78,7): error TS2578: Unused '@ts-expect-error' directive.`、`:5` `RC=2`，随后 `:9` `TYPECHECK_RC=0`、`:45` `TEST_RC=0`；机制自洽——字段仍在声明时该负例无处可中，正是 TS2578 | VERIFIED |

### 与 spec 的一致性

- 需求 3.2（`requirements.md:46`）：行内形态不再保留该兼容字段，故走删除分支，而非「确需保留时写明理由与唯一调用方」。实现侧读数为 `action-row.tsx` 内 `title` 只剩三处：`:36` 分栏支声明、`:91` `splitRow` 解构、`:102` `[data-action-row-title]` 渲染；行内支 `:23-32` 只剩 `description?` / `result?` / `statusTier?` / `action`。不实注释同步消失。
- 需求 3.4（`requirements.md:48`）的输入侧：`grep -rn "兼容既有调用方" packages/ docs/`（排除 `lib`）自查命中 0 行；全仓零命中的正式核对由 4.3（`tasks.md:55-62`）承接，本任务只认「本处该表述已清零」，成立。
- 「无调用方」独立核实：全仓 `<ActionRow` 调用点 3 处——`dsh-cost-panel/src/.../settings-card.tsx:633` 行内形态只传 `result` / `statusTier` / `action`；`dsh-figma-mcp:97-99` 与 `dsh-open-design-mcp:126-128` 均为 `variant="split"` 且 `title` 走字典取词。回执所称「无 inline 调用方」属实。
- design「动作行（`action-row.tsx`）」（`design.md:214-225`）：契约变化、依据、未采纳备选三项与实际改动逐条对上；`design.md:258` 的「inline 分支不再声明 `title`，行内无标题节点」两半都由类型面成立（行内支已不可传 `title`，`inlineRow:80-88` 也不解构该键）。
- 用例面：`describe('ActionRow 无标题节点')` 已整段删除（原 `:74-80`），`PROPS` 的 `title: '连接测试'` 与按钮文案「不含标题文字」一条在字段退场后失去主体，随同一处删除；分栏分支的必填 `title`、`[data-action-row-title]` 渲染与 `expect(title!.textContent).toBe('连接测试')`（`:219`）、`:272` 一字未动，随 329 条全绿通过。

### 发现

1. `Suggestion`（不改判 VERDICT）— `action-row.spec.tsx:81` 的 `expect(Object.keys(props)).toHaveLength(3)` 计数为 3 恰恰因为运行时对象里仍有多余键 `title`，读起来与上一行 `@ts-expect-error`（断言它不该被接受）方向相反；该用例真正的护栏在 `tsc`——`packages/dsh-plugin-shared/tsconfig.json` 的 `include` 含 `tests/**/*.tsx`，字段一旦回归 `@ts-expect-error` 即成 TS2578，用例自动变红。即这条运行时断言不承担判据，删掉它用例的有效性不变，留着反而容易被读成「title 在运行时被接受」。属可选收紧，不阻塞。

2. `FYI`（暂存前置条件）— 本任务改动尚未提交：`git status --porcelain` 只有两条 ` M` 加未跟踪的 `task-back/impl-4.2.md`，`tasks.md:48` 的 4.2 仍是 `[ ]`，与回执「未创建提交」一致。按覆盖层「task-back 随任务提交」，收口暂存须显式列入两个改动文件、`task-back/impl-4.2.md` 与本回执，再勾 `tasks.md`；`impl-4.2.log` 按覆盖层不入库（已核该 `.md` 与 `.log` 内 `/Users/` 命中 0，无本机绝对路径）。

3. `FYI` — `.kiro/specs/20261214-config-page-design-alignment/task-back/impl-2.3.md:12` 仍写「`title` 保留为可选 prop 以兼容既有调用方」。那是另一份 spec 的历史回执，不在本任务边界与 4.3 的声明根内（`packages/` 与 `docs/`），不改动是正确处置；仅作追溯备注。

### 总结

行内分支的遗留 `title` 与不实注释一并移除，分栏分支的必填 `title` 与标题渲染断言原样保留，只为自证「字段不渲染」的旧用例删除、代之以编译期负例（仓内已有同形用法 `dsh-figma-mcp/tests/shared/protocol.spec.ts`，且 `tsconfig` 覆盖测试目录，负例真实生效）；独立复跑 `test` 与 `typecheck` 均 `RC=0`（329/329），三个消费包 `typecheck` 亦 `RC=0`，改动面与 `_Boundary: ActionRow_` 一致，判 `APPROVED`；发现 1 为可选收紧，发现 2 属暂存动作。
