---
VERDICT: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.md
---

## 评审摘要

- 首轮结论维持：3.2 新增集成/共存/回归断言覆盖任务原文全部条目（默认双会话目标 + 工作区贡献、图标槽、双开关独立与重开恢复、双关设置卡、宿主菜单缺失/残缺降级、清理幂等、后续设置不重挂、会话列表观察源与 cwd 晚到、三处菜单共享列表/默认项/图标/失败提示、同 order 官方风格贡献共存、旧会话头槽位退役、卸载后动作失效、并发重复点击去重、补丁清单静态断言）；边界仅限测试文件，既有断言未被削弱；首轮机检全绿。
- 第一次整改复评（已驳回）：共享常量值导入与 4.1「使用方清单只保留 dsh-git-worktree」冲突，改为字面量并加文件头 `oxlint-disable dsh/R-CLIENT-SLOT-CONSTANTS`；该抑制是静态形态规则的未登记逐文件豁免，违反 `docs/规范维护.md` §5.1/§5.2.5/§7.1，已要求改为不点名的穷尽断言。
- 第二次整改复评（本次，通过）：`git diff` 确认 `tests/client-index.spec.ts` 仅删除 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 值导入与两行旧槽字面量断言，保留 `:661` `expect(slots).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT, CONTEXT_MENU_ICON_SLOT])`，并新增 `:662` `expect(registerCalls.map((call) => call.spec.name)).toEqual([])`；文件头无 `oxlint-disable`、全文无 `conversation.session.header.utilities` 字面量或共享常量引用（grep RC=1）。旧槽「未注入/未注册」由穷尽相等断言证明（重新引入旧槽注入或任何 apply 期直接槽注册即失败），覆盖强度不低于原断言；同时满足 `R-CLIENT-SLOT-CONSTANTS`（无字面量）、`R-PKG-SHARED-USAGE`（无非用导入，`check:pkg` 维持通过）与 §5.1（无豁免）。`impl-3.2.md` 回执已同步；4.1 未提交文档改动未被触碰；未新增生产/配置/文档/版本改动。
- 非阻塞备注（Suggestion，沿用首轮）：`cordis-patch.spec.ts` 可改用 YAML 解析替代正则；共存用例可在 dispose 官方贡献后补一条本包贡献仍 active 的断言；`menu-service-integration.spec.tsx` 的 `activeContributions` 助手已无调用方，可删。

## 证据明细

- 本次（第二次整改后）机械验证（本 worktree 独立复跑）：
  - `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=0，`Test Files 36 passed (36)`，`Tests 646 passed (646)`
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0
  - `node scripts/check/r-pkg/index.mjs` → RC=0，`check:pkg通过（扫描 25 项）`
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <3 个改动测试文件>` → RC=0（无抑制注释）
  - `pnpm exec oxfmt --check <3 个改动测试文件>` → RC=0
  - `grep -n "oxlint-disable\|conversation.session.header.utilities\|CONVERSATION_SESSION_HEADER_UTILITIES_SLOT" packages/dsh-open-in-editor/tests/client-index.spec.ts` → RC=1（无匹配）
  - `git status --short`：3.2 相关仅 `M tests/client-index.spec.ts`、`M task-back/impl-3.2.md`、`M task-back/review-3.2.md`；其余为 4.1 文档改动（README、limits、内部契约、standards/05）与 `impl-4.1.md`，未触碰
- `git diff -- packages/dsh-open-in-editor/tests/client-index.spec.ts`：本工作区相对 3.2 提交 `55b0d95` 仅为整改差异——删除 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 导入；`:660-662` 保留 `slots` 穷尽相等并新增 `registerCalls` 空注册断言；无 `oxlint-disable`。
- 首轮与第一次整改的覆盖/边界核对结论保留：3.2 提交 `55b0d95` 内三份测试文件改动均在 `_Boundary: TestSuite_`；`git diff -U0 | grep '^-'` 无既有断言被删除或削弱；`cordis-patch.spec.ts` 读取真实 `cordis.patch.yml` 并断言无 `ui-open-in-app`/`disabled:`/`enabled:`/disable-remove 操作、唯一 id 与单个 `insert`。
- 规则依据（确认冲突已消解）：
  - `scripts/oxlint-plugin-dsh/r-client-slot-constants.mjs:16-21` `SLOT_LITERALS` 含 `conversation.session.header.utilities`；现文件不再命中。
  - `scripts/check/r-pkg/r-pkg-shared-usage.mjs:13,66,113-118` 按 `packages/*/src|tests` 实际 import 统计消费方；现文件不再导入该常量，README 使用方仅余 `dsh-git-worktree`。
  - `docs/规范维护.md` §5.1（静态形态规则不得豁免，`:245-254`）与 §7.1（已批准豁免「暂无」，`:351-355`）：本次无任何豁免被引入。
- 结论：无阻塞发现，通过。
