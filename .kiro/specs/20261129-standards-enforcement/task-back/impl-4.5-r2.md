---
STATUS: READY_FOR_REVIEW
TASK: 4.5-r2
RC: 0
EVIDENCE: task-back/impl-4.5-r2.md
---

## 结论

上一轮 `verify-4.5.md` 的 CONCERNS 1 / 2 / 6 三项收尾完成：`R-1-CM-TEST-7` 判据落地并迁移 9 个错位 spec，`R-1-CM-TEST-8` 面集合放宽（与 TEST-7 共用 `specFaces()` 派生）并下沉漏判对象，`R-1-CM-TEST-3` 的 `dsh-` 前缀半边按裁决**只登记、不改判据**。`pnpm check:repo`（20 段）RC=0，TEST-7 / TEST-8 各一次注入即红、还原即零命中，迁移涉及的 6 个包全包测试全绿。

## 1 事一：TEST-7 落判据 + 迁移 9 个 spec

按条款四条规则重算（面集合见 §3）：

1. 单一 `client/<二级目录>` → `tests/client/<二级目录>/`；
2. 单一面 → `tests/<面>/`（面目录之下允许镜像下沉，如 `tests/behaviors/balance/`）；
3. 只 import `src/client/index.ts` → `tests/client/` 根；
4. `src/shared/` 与 `src/version.ts` 不计入归属（包入口 `src/index.ts` 同样不计——四条规则不为它定义落点，`TEST-8` 才把它算作一面）。

重算读数：271 个 spec 中 128 条「单一面」，9 条与实际目录不符，全部 `git mv` 迁移：

| # | 旧路径 | 新路径 | 依据（唯一归属面） |
| --- | --- | --- | --- |
| 1 | `packages/dsh-cost-panel/tests/shared/channel-identity.spec.ts` | `packages/dsh-cost-panel/tests/behaviors/channel-identity.spec.ts` | `src/behaviors/` |
| 2 | `packages/dsh-cost-panel/tests/shared/route.spec.ts` | `packages/dsh-cost-panel/tests/behaviors/route-model.spec.ts` | `src/behaviors/`；与既有 `tests/behaviors/route.spec.ts`（`src/behaviors/route.ts`）同名冲突，故改名 |
| 3 | `packages/dsh-figma-mcp/tests/behaviors/index.spec.ts` | `packages/dsh-figma-mcp/tests/tools/index.spec.ts` | `src/tools/` |
| 4 | `packages/dsh-git-worktree/tests/client/error-message.spec.ts` | `packages/dsh-git-worktree/tests/client/i18n/error-message.spec.ts` | `src/client/i18n/` |
| 5 | `packages/dsh-open-in-editor/tests/client/error-message.spec.ts` | `packages/dsh-open-in-editor/tests/client/i18n/error-message.spec.ts` | `src/client/i18n/` |
| 7 | `packages/dsh-open-in-editor/tests/client/components/menu/workspace-dom.spec.ts` | `packages/dsh-open-in-editor/tests/client/components/workspace-menu/workspace-dom.spec.ts` | `src/client/components/workspace-menu/` |
| 8 | `packages/dsh-session-notification/tests/behaviors/host-entry.spec.ts` | `packages/dsh-session-notification/tests/routes/host-entry.spec.ts` | `src/routes/` |

迁移附加改动（只改路径与引用，不改断言）：`git-worktree` / `open-in-editor` 的三处 `tests/client/*` 下沉一层，`../../src/` → `../../../src/`；`open-in-editor` 的 `./workspace-menu-fakes.ts` → `../menu/workspace-menu-fakes.ts`（替身文件留在 `tests/client/components/menu/`，另一消费方 `workspace-menu.spec.tsx` 不动）；`session-notification` 文件头自述路径同步到新路径。`vitest` 配置用 `tests/**/*.spec.ts` glob，未改配置。

迁移后按同一规则复算：非根 spec 错位数 0。

## 2 事二：TEST-8 面集合放宽

- 面派生统一为 `specFaces()`：`client/<二级目录>`、`client/index.ts`（记 `client`）、包入口 `src/index.ts`（记 `entry`）与 `tools` / `commands` / `routes` / `behaviors` 各计一面；`src/shared/` 与 `src/version.ts` 不计。`TEST-7` 取 `entry` 之外的面做归属，`TEST-8` 把 `entry` 计入「横跨两面」——`entry` 在归属侧没有落点目录，在留根侧是真实的半区（`dsh-prompt-hub/tests/smoke.spec.ts` 靠 `src/index.ts` + `src/client/index.ts` 两面留根）。
- 放宽后冒出 1 处存量命中：`packages/dsh-figma-mcp/tests/skill-bundle.spec.ts`（只 import `../src/tools/shared/tool-map.ts`）→ `git mv` 到 `tests/tools/skill-bundle.spec.ts`，`../src/` → `../../src/`、`../scripts/` → `../../scripts/`、`new URL('../SKILL.md')` → `'../../SKILL.md'`。该迁移同时消掉 `TEST-7` 侧同一处错位。
- 复跑 `node scripts/check-repo.mjs tests` 零命中。

## 3 判据实现（`scripts/check-repo.mjs` 的 `tests` 段）

- 新增 `TEST_SPEC_SUFFIX`、`specFaces(pkg, path)`、`checkTestAttribution(faces, path, local)`。
- `CHECKTests()` 内：留根分支改用 `specFaces()` 计面（原「只认 `client/` 与 `src/index.ts`」的内联映射删除）；非根 spec 追加 `checkTestAttribution()`。
- `TEST-7` 只判 `.spec.ts` / `.spec.tsx`：`tests/stubs/` 的替身与 fixture 不镜像 `src/`（`TEST-3` 口径），判据误伤面已消。
- `TEST-7` 判「唯一可归属面」：两面及以上由人工归属，判据不猜；留根由 `TEST-8` 判。
- 消息文案：`R-1-CM-TEST-7: 按 import 重算的应落目录是 tests/<面>/，实际在 tests/<实际目录>/`。

## 4 注入验证（新建探针 → 跑 → 删除；未改既有文件，故无需副本回写，全程未用 `git checkout --`）

| # | 条款 | 注入 | 报告行（逐字） | RC | 还原 |
| --- | --- | --- | --- | --- | --- |
| 1 | `R-1-CM-TEST-7` | 新建 `packages/dsh-cost-panel/tests/shared/probe-attrib.spec.ts`（只 import `../../src/behaviors/config.ts`） | `packages/dsh-cost-panel/tests/shared/probe-attrib.spec.ts: R-1-CM-TEST-7: 按 import 重算的应落目录是 tests/behaviors/，实际在 tests/shared/` | 1 | `rm` 后 RC=0 |
| 2 | `R-1-CM-TEST-8` | 新建 `packages/dsh-cost-panel/tests/probe-root.spec.ts`（只 import `../src/behaviors/config.ts`） | `packages/dsh-cost-panel/tests/probe-root.spec.ts: R-1-CM-TEST-8: 留在 tests/ 根但只 import 单一面，应下沉到该面目录` | 1 | `rm` 后 RC=0 |
| 3 | `R-1-CM-TEST-8`（反方向，期望零命中） | 同路径探针改为只 import `../src/index.ts` + `../src/client/index.ts`（两面） | 无条目 | 0 | `rm` 后 RC=0 |

#2 是放宽前**判不出来**的形态（node 面不计面 → 0 面 → 放过），#3 是放宽前会被误判的形态（只算 client 一面 → 误报）——两向均按预期。

## 5 验收读数

- `pnpm check:repo`（20 段 / 10 包）RC=0；`node scripts/check-repo.mjs tests` RC=0 零命中。
- 迁移涉及包的全包测试：`dsh-cost-panel` 1928 passed / `dsh-figma-mcp` 455 / `dsh-git-worktree` 901 / `dsh-open-in-editor` 637 / `dsh-session-notification` 238，全部 RC=0（`pnpm -C packages/<pkg> test --maxWorkers=1`）。
- `pnpm check:standards` RC=0（19 个族 / 143 条条款 / 21 条规则登记）；`pnpm lint` RC=0；`pnpm fmt:check` RC=0（741 文件）；`pnpm typecheck` RC=0（10 包）。
- 迁移后按同一规则复算：`non-root single-face specs=129 mismatches=0`；`grep -c '未落地' docs/standards/1-common-测试形态.md` = 0。
- 读数时间 2026-12-01 14:49～14:55；同工作区有一个并发写者（见 CONCERNS 1，最近一次落盘 14:53:51），本节读数是在它当次落盘之后取得的。

## 6 事三：TEST-3 的 `dsh-` 前缀半边（只登记）

严格口径（`dsh-<被替身包名>.ts`）存量红 10 处，全是 10 个包各一份 `tests/stubs/ui-primitives.ts`；这与 `scripts/lib/vitest.base.ts` 替身表的 `file: 'ui-primitives'` 一致。收紧须同批改替身表 `file` 与这 10 个文件名（行为不变），不在本票边界；判据保持现口径（同包名，或包名 kebab 尾段 ≥2 段即算同源），判别力仍在（`timeout.ts` 一类单段名即报，上一轮注入 #5 实测）。已写进 `inventory.md` 的 TEST-3 差异列与 `docs/todo/20261026-规范落地差距.md` §12.3「不判」结论。

## 7 CONCERNS

1. **开工时工作区不干净，且有并发写者**：本票派发说明「工作区干净」，实测开工时 193 个 `packages/*/src/**` 文件带未提交改动（注释内仓内路径改写，`R-1-CM-DOC-3` / `DOC-6` 形态），会话结束时增至 218 个。会话期间该并发写者仍在活动（14:42:17 / 14:47:20 / 14:51:06 / 14:53:51 四次落盘），并同时改了 `docs/standards/1-common-注释与文档.md` 与 `task-back/impl-4.4.md`，并顺手把本票迁移造成的 3 处 `DOC-6` 引用修到新路径。因此 `git status --short` 不只是本票文件（见回执 FILES_CHANGED 的「环境外」分段）；本票只改 `scripts/check-repo.mjs` 的 `tests` 段、条款/登记文件与 `packages/*/tests/**` 迁移面，与那批 `src/**` 改动零重叠。
2. **边界外的两处旧路径引用已订正**（迁移副产物，纯路径字符串，非判定面）：`packages/dsh-session-notification/README.md:56`、`docs/standards/1-common-规则集承载.md:86`。两者不在 `check:repo` 的判定面（前者只判章节，后者不判路径），但不订正就会指向已不存在的文件，故一并改；如边界要求严格，可回滚这两行、改由文档票承接。
3. **两处同名冲突改名**：`tests/shared/route.spec.ts` → `tests/behaviors/route-model.spec.ts`、`tests/behaviors/index.spec.ts` → `tests/routes/entry-contract.spec.ts`，因为目标目录已有同名 spec（分别测 `src/behaviors/route.ts` 与 routes 装配面）。改名只改文件名与文件头自述，断言未动。
4. **`src/index.ts` 在两条条款里的口径不同**：`TEST-8` 把它算一面（留根「横跨两面」），`TEST-7` 不把它算作可归属面（四条规则没有它的落点）。这是条款文本决定的，已在条款判定方式与清点表差异列写明；若后续要求「包入口也要有测试目录」，需先改条款。

## 8 MISSING

无。`R-1-CM-TEST-6` 的完整写盘面、`R-1-CM-TEST-5` 的标题语义面仍按上一轮登记保持差额（非本票范围）。
