---
VERDICT: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md（L23-24 R2 整改记录）；task-back/impl-3.2.log（L466-542 REVISION-R2 段）；`git diff` 8 个改动文件；复评实测 `pnpm exec oxfmt --check <8 文件>` RC=0；`01-figma-mcp.html:384,576` 与 `assets/settings-form.css:424-426`（OD 项目 `~/Workspaces/open-design-workspace/dsh-plugins`）
---

## 首评结论

首评 REJECTED，唯一必改项 F1：`tests/client/i18n/locales.spec.ts:124` 新增行未过 `oxfmt --check`（8 文件 RC=1，唯一命中；同文件 HEAD 版本 RC=0，属本次引入），而 `fmt:check` 是 `scripts/check-all/gates.mjs:24` 的第 2 项，提交必挂。另列 F2（Figma 分隔线类钩子 vs design 追溯表 3.3 行的属性选择器）、F3（zh 渲染上断言英文串恒真）、F4（断言重复 / 防御性选择器）、F5（包内 README 旧提示块表述，3.3 承接）为建议项。实质结论首评即已核实成立：只剩 params / verify 两段、无 `[data-guide]` 与下载链接、验证段上边界单条 0.5px `--dsw-alias-border-l2`、guide 键三处消失、失败句自包含、状态机与保存覆盖保留、边界零外溢、RED 真实。

## 复评：F1–F5 逐条

- **F1 关闭（必改项已改）**：`locales.spec.ts:124` 已按 oxfmt 期望形态折成三行（`expect(` / 过滤表达式 + `name` / `).toEqual([])`），断言主体、比较器与期望值一字未动；`git diff -U2` 该 hunk 除折行外无其它差异。复评独立实测 `pnpm exec oxfmt --check`（8 个改动文件）→ `RC=0`（整改前 `RC=1`）；日志 R2 段同时记录 `FMT_RC=0` / `TYPECHECK_RC=0` / `TEST_RC=0`（`Test Files 20 passed (20)`、`Tests 488 passed (488)`，impl-3.2.log:469-542）。
- **整改面干净**：`stat` 逐文件核对，19:32 那批文件 mtime 仍为 19:32:07 / 19:32:59，仅 `locales.spec.ts` 为 19:39:48；日志 19:39:57、回执 19:40:22 均晚于最后一次改动，属新鲜证据。`git status --porcelain` 仍是题面 8 个改动文件 + 两份未跟踪回执，未提交（HEAD 仍 `499ba91`）。
- **F2**（Suggestion，未关闭，不阻塞）：design.md:203（追溯表 3.3 行）写的是 `[data-figma-settings-card] > [data-config-section] + [data-config-section]`，实现是 `section[data-config-section="verify"]` 上的 `className={css.divider}` + `.divider { border-top: 0.5px solid var(--dsw-alias-border-l2) }`。design 正文「顶层结构契约」只约束落线位置（第二个 section 上边界）与作用域，两条都满足；01 正式屏本身就是类钩子（`.cfg-div`），取值与共享层 `settings-field-row.module.css:32-34` 同形同 token；实现者已在 `CONCERNS` 披露，非静默替换。建议后续把 design 该行选择器就地改成类钩子口径，或在统一收口时把四页机制归一。
- **F3**（Suggestion，未关闭）：`settings-card.spec.tsx:350-351` 在默认 `T_ZH` 渲染下断言不含 `'Before you start'` / `'Import plugin from manifest'`，对中文词典恒真；en 侧已由「文案面 › en 侧文案逐字取英文字典」用例覆盖，可删或改在 `T_EN` 渲染内断言。
- **F4**（FYI）：`locales.spec.ts:124` 的「全表无 `settings.guide.` 前缀键」断言在逐键循环内对 zh / en 各重复 5 次，可提到循环外；`register.spec.ts:179` 保留 `[data-guide]` 属防御性写法，可留。
- **F5**（FYI）：`packages/dsh-figma-mcp/README.md:80` 仍描述「→ 使用前置提示块」，属任务 3.3 边界；`docs/standards/08-配置页.md:334` 属 design.md:306 明示不随本功能修改的旧引文。

## 已核实成立（首评结论，复评无变化）

- 卡片：渲染树只有 `section[data-config-section="params"]` 与 `section[data-config-section="verify"]`，二者为 `[data-figma-settings-card]` 下相邻兄弟；`[data-guide]` / `[data-guide-title]` / `[data-guide-body]` 与 release `<a>` 均不存在；分隔线只在验证段上边界一条，0.5px + `--dsw-alias-border-l2`，与共享层同值同形，未引入新 token，未在共享层新增通用类或组件（design.md:258-261、:281）。
- 字典：`guideTitle` / `guideDesktop` / `guideImport` / `guideRelease` / `guidePort` 已从 `KEY`、`zh`、`en` 三处删除，随之失效的 `BRIDGE_VERSION` / `BRIDGE_RELAY_PORT` 导入同步清掉；`BRIDGE_PLUGIN_RELEASE_URL` 仍在 `src/shared/bridge.ts:20` 保留（供 3.3 README 与测试对照）；`testFail` 中英文仍是单一键、`{code}` / `{reason}` 占位符未变、句内自带失败原因与下一步（「再点一次「测试」」/「click Test again」），不再出现「使用前置」；其余状态键与按钮文案键未删。
- 测试：5 个测试文件用例数 `7/12/4/22/7` → `7/12/4/22/9`，除字典侧净增 2 例外无删用例；RED（先改测试）`Test Files 5 failed | 15 passed`、`Tests 10 failed | 478 passed`，失败点正是新断言；GREEN `20 passed (20)` / `488 passed (488)`、`tsc --noEmit` 无输出。
- 边界：只有题面声明的 8 个文件 + 未跟踪回执；`connection-view.ts` / `card-api.ts` / `fields.ts` 零改动（探测、保存、恢复默认、状态切换不变），未动 `docs/standards/**`、`tasks.md`、其它包，未提交。

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.2
- MECHANICAL_RESULTS:
  - Tests: PASS（读 `task-back/impl-3.2.log`：RED `RC=1` / `5 failed | 15 passed` files、`10 failed | 478 passed` tests；GREEN `RC=0` / `20 passed (20)`、`488 passed (488)`；R2 段 `TEST_RC=0` 同计数；`TYPECHECK_RC=0`；按派发要求未重跑全量门禁）
  - TBD/TODO grep: CLEAN（8 个改动文件 `TBD|TODO|FIXME|HACK|XXX` 0 命中）
  - Secrets grep: CLEAN（`api_key|secret|token =|Bearer` 0 命中）
  - Static checks: PASS（复评实测 `pnpm exec oxfmt --check` 8 文件 `RC=0`，首评的 F1 已消除；`oxlint --deny-warnings` `RC=0`、`check:code` `RC=0`、`check:client` `RC=0`、`check:test` `RC=0`、`check:pkg` `RC=0`、包内 `tsc --noEmit` `RC=0`）
  - Boundary: WITHIN（`settings-card.{tsx,module.css}`、`i18n/index.ts` 及题面点名的 5 个测试文件；另有未跟踪回执 `.md`）
  - Boundary audit: CLEAN（未越界到共享层、探测 / 保存 / 恢复默认 / 状态切换、其它包、`docs/standards/**`、`tasks.md`；未提交）
  - RED phase: VERIFIED（先测试后实现，日志含 10 条新断言失败原文）
- FINDINGS: F1 已关闭（折行改动，断言语义未变，`oxfmt --check` RC=0）。F2（design 追溯表 3.3 行选择器与类钩子口径不一致）、F3（zh 渲染上断言英文串恒真）、F4（断言重复 / 防御性选择器）、F5（包内 README 旧提示块表述，3.3 承接）为未关闭的建议项，均不阻塞接受。
- REMEDIATION: 无必改项；F2–F5 可在后续任务（3.3 / 统一收口）或顺手修中处理。
- SUMMARY: 唯一阻塞项已按格式门禁整改且未触碰断言语义与其它文件，实质结论（两段结构、单条分隔线、无提示块与下载链接、guide 键三处消失、失败句自包含、状态机与保存覆盖保留、边界零外溢、RED 真实）复评保持成立，接受本任务。
