---
STATUS: READY_FOR_REVIEW
TASK: 4.5
RC: 0
EVIDENCE: task-back/verify-4.5.md
---

## 变更摘要

- **条款面（8 条）**：`**判定方式**：` 后插首句 `机械判定。`（其余逐字保留）；`**负例复验**：` 收敛为单行。7 条写 `已复核——2026-12-01：<消息段>`（消息段逐字取自本轮注入输出），`R-1-CM-TEST-7` 写 `未落地——2026-12-01 实测：…`（判据未建，不作已复核声明，理由见 CONCERNS 1）。本族无 `**立据核查**` 段（实测 0 处）。条款正文与判定方式正文零改动。
- **判据面（`tests` 段）**：`scripts/check-repo.mjs` 的 `checkTests()` 从「镜像 + 留根」扩为八条条款的段：
  - `TEST-2` 三面：含用例调用锚（`describe(` / `it(` / `test(`，前置非标识符字符，挡掉 `RETIRED_MARKERS.test(` 一类正则方法调用）的文件必须带 `.spec.ts` / `.spec.tsx` 后缀；`packages/` 与 `scripts/` 的可入库面禁 `*.test.*` 命名；禁 `__tests__/` 目录。
  - `TEST-3` 三面：替身映射表（`scripts/lib/vitest.base.ts` 的 `STUB_TABLE`）登记的 `file` 须与被替身包名同源，表内零条按「判定无法执行」报；包 `vitest.config.ts` 声明的替身须落在本包 `tests/stubs/<file>.ts`，声明的名字不在表内也报；本包测试不得 import 别包 `tests/stubs/`（相对说明符按该文件目录归一后判归属）。
  - `TEST-4`：`describe` / `it` / `test` / `suite` / `context` / `bench` 的成员位出现 `.skip` / `.only` / `.todo` / `.fails`；在原文行上判，注释形态一并计入（条款要求「无论以代码还是注释形态出现」）。
  - `TEST-5`：标题非空 + 不含整词占位词（`should work` / `test <数字>` / `basic`）；不判「必须含场景-期望连接词」。
  - `TEST-6` 两面：剥注释与字符串后出现 `fetch(` / `axios` / `net|tls.connect` / `dgram.createSocket` / `new WebSocket|EventSource`；同行写调用（`writeFile` / `mkdir` / `rm` 一族）的实参出现 `homedir()` 或 `~` 起头的字面量。
- **先量存量后落判据的读数**（口径见「证据明细」§1，全部为落判据前的实测）：

| 条款 | 判定口径 | 存量命中 |
| --- | --- | --- |
| `TEST-1` | `tests/` 一级目录 ⊆ 该包 `src/` 实际一级目录 ∪ `{stubs}` | 0 |
| `TEST-2` | 三面（非 `.spec` 用例文件 / `*.test.*` / `__tests__/`） | 0 |
| `TEST-3` | 三面（命名同源 / `tests/stubs/` 落点 / 跨包 import）；命名按**严格** `dsh-<包名>` 判则 10 处（全是 `ui-primitives.ts`） | 0（收窄后，见 CONCERNS 2） |
| `TEST-4` | 标记成员位（含注释形态） | 0 |
| `TEST-5` | 5508 条标题 | 0 |
| `TEST-6` | 网络面 + 同行用户目录写面；网络面按「出现即违规」判，裸 `net.Socket()` 构造不算出站 | 0 |
| `TEST-7` | 按 import 重算应落目录，四条规则 | **9**（见 CONCERNS 1，判据未落地） |
| `TEST-8` | 留根且只 import 单一面 | 0 |

  除 `TEST-7` 外无一条超 30 处；`TEST-7` 的 9 处未触停口径（>30），但无法在本任务文件边界内消除，处置见 CONCERNS 1。
- **7 条注入全部实证**（`TEST-1`～`TEST-6`、`TEST-8`，其中 `TEST-2/3/5/6` 各注入两种以上形态，共 13 次注入）：注入即红（退出码 1、报出本条款编号与逐字消息段）、恢复即零命中（改动的既有文件一律用改前副本 `cp` 回写并用 `cmp` 校逐字节一致，探针文件用 `rm` 删除）。逐条表见 `verify-4.5.md`。
- **登记同步**：`docs/门禁规范.md` §1 的 `R-1-CM-TEST-` 行、`inventory.md` 的 `TEST-1`～`TEST-8` 行与「缺口按波次汇总」（波次 3 由 29 改 25、合计由 50 改 46、其余 93 改 97）、`docs/todo/20261026-规范落地差距.md` 新增 §12.3（6 行差额）。`tasks.md` 零改动。

## CONCERNS

1. **`R-1-CM-TEST-7` 的判据未落地，`tests` 段本来就没有它**：清点表原把本条记为「无缺口、载体 `tests` 段」，实测 `tests` 段只判 `TEST-1` 与 `TEST-8`，四条重算规则从未实现。本轮按四条规则重算 128 条「只 import 单一面」的 spec，**9 条与实际目录不符**（逐条清单见 `inventory.md` 的 `R-1-CM-TEST-7` 行）：`dsh-cost-panel/tests/shared/` 两处只 import `src/behaviors/`；`dsh-figma-mcp/tests/behaviors/index.spec.ts` 只 import `src/tools/`；`dsh-git-worktree` / `dsh-open-in-editor` 的 `tests/client/error-message.spec.ts` 只 import `client/i18n/`；`dsh-open-in-editor/tests/client/components/menu/workspace-dom.spec.ts` 只 import `client/workspace-menu/`；`dsh-session-notification/tests/behaviors/host-entry.spec.ts` 只 import `src/routes/`。消除这 9 处 = 移动 9 个 spec 文件（改路径不改内容，行为不变），但本任务的硬边界是「只动 `tests` 段在内的 7 个文件」，测试文件不在其中；故此条**不改判据、不改测试**，缺口回填进清点表，负例复验如实写「未落地」。因此「8 条逐条注入验证」实做 7 条（`TEST-1`～`6`、`8`）。**需要裁决**：是否单开一票先迁这 9 个 spec、再落 `TEST-7` 判据（建议与 `TEST-8` 的面集合放宽同批，两面共用一套面集合派生）。
2. **`R-1-CM-TEST-3` 的 `dsh-` 前缀未收紧（判据面窄于条款形态）**：条款形态是 `dsh-<被替身包名>.ts`（例 `dsh-client-ui-primitives.ts`）；按严格口径存量红 **10 处**，全是 `tests/stubs/ui-primitives.ts`（10 个包各一份），与 `scripts/lib/vitest.base.ts` 替身表的 `file: 'ui-primitives'` 一致。收紧须同批改替身表 `file` 字段与 10 个文件名，两者都不在本任务边界内，故判据按「文件名与被替身包名同源（同包名，或包名的 kebab 尾段且 ≥2 段）」落地：`ui-primitives` 是 `dsh-client-ui-primitives` 的尾段，`dsh-scope` / `dsh-timeout` / `dsh-host-webserver` 与包名全等。判据仍有判别力（改成 `timeout.ts` 这类单段名即报，本轮 #5 注入即此形态）。差额已登 `inventory.md` 差异列与 `todo/20261026-规范落地差距.md` §12.3。
3. **`R-1-CM-TEST-5` 只判「非空 + 整词占位词」**：条款第二句「写清什么场景下应当产生什么期望」的语义面不判——「是否写清」没有静态判据；按任务给定的已裁定口径落地，未在条款正文里收窄。另有两类标题不在判定面内（判不了，不是放过）：`describe.each(BANNED_WORDS)('banned word: "%s"', …)` / `it.each([...])('… %s', …)` 一类参数化标题（标题在表参之后的字面量里，判据只认测试 API 紧随的 `(` 后字面量；仓内此类声明 52 处）、以及标题含 `${}` 插值或跨行拼接的形态。存量 5508 条标题零命中。
4. **`R-1-CM-TEST-6` 只判条款点名的两半**：① 网络面按「出现即违规」判（`fetch(` / `axios` / socket 出站 / WebSocket 建连），裸 `new net.Socket()` 只是构造 `IncomingMessage` 的载体、不出站，不判；② 用户目录面要求写调用与 `homedir()` / `~` **同行**，先 `const dir = homedir()` 再 `writeFile(dir)`、以及写 `os.tmpdir()` 之外的其它绝对路径都不判。「文件系统操作只允许 `os.tmpdir()` 下的临时目录」的完整面需要数据流追实参来源，本轮未做，登记为差额。
5. **`R-1-CM-TEST-4` 的标记面比条款多收 `.fails`、少收链式后置形态**：多收 `.fails`（「预期不通过」与 `.todo` 同属条款「等」字覆盖的待补标记，仓内 0 处）；少收 `it.each([...]).skip(...)` 这类「测试 API 之后先有别的方法、标记再后置」的链式形态（判据只认 `test` / `it` / `describe` 紧随其后的成员位；逐行放开会与业务对象的 `.skip()` 方法混同）。仓内两者均 0 处。
6. **`R-1-CM-TEST-8` 的面集合只认 `src/client/` 与 `src/index.ts`**（既有实现，非本轮改动）：`tools` / `commands` / `routes` / `behaviors` 不计入面计数，由此两个方向都出偏——① 漏判：`dsh-figma-mcp/tests/skill-bundle.spec.ts` 只 import `../src/tools/shared/tool-map.ts`，按 `TEST-7` / `TEST-8` 同口径应下沉 `tests/tools/`，判据算成 0 面而放过；② 误报方向：根 spec 同时 import 一个 node 面与 `src/client/` 时只算 1 面，会被判「单一面」（仓内 0 处）。本轮按任务边界只复核不改造，已登 `inventory.md` 与 §12.3，建议与 `TEST-7` 同批修。
7. **条款文件头的载体名沿革未动**：`1-common-测试形态.md` 头部「判定方式口径」写 `scripts/check-tests.mjs`（该文件不存在），实际载体是 `scripts/check-repo.mjs` 的 `tests` 段；各条条款正文写的是 `pnpm check:repo`，判定不受影响。与 `R-1-CM-DOC-8` 同类（4.4 亦未动其头部），改载体名属条款正文改写，需作者批准。

## MISSING

1. `R-1-CM-TEST-7` 的判据（四条重算规则）与其注入验证——被 9 个 spec 的目录迁移挡住，迁移属测试面改动，超出本任务文件边界（CONCERNS 1）。
2. `R-1-CM-TEST-3` 的 `dsh-` 前缀半边——被 10 个 `ui-primitives.ts` 改名与替身表改动挡住（CONCERNS 2）。
3. `R-1-CM-TEST-6` 的「任意非临时目录写盘」与「先绑 `homedir()` 再写」两面——需数据流判定，本轮未建（CONCERNS 4）。
4. `R-1-CM-TEST-5` 的标题语义面（「场景 + 期望」是否写清）——静态不可判（CONCERNS 3）。

## 证据明细

### 1 判据分支建表（条款正文 → 判据分支）

| 条款 | 条款正文要求 | 判据分支（`scripts/check-repo.mjs` 的 `tests` 段） | 覆盖 |
| --- | --- | --- | --- |
| TEST-1 | `tests/` 镜像 `src/` 的面与二级目录，`stubs/` 例外 | `allowed = actualTopDirs(pkg) ∪ {stubs}`（既有，`checkTests()` 内） | 全覆盖（仅判一级目录，二级目录镜像由 `TEST-7` 承接） |
| TEST-2 | 用例文件一律 `*.spec.ts` / `*.spec.tsx`；禁 `*.test.*` 与 `__tests__/` | `TEST_CASE_SUFFIX` + `TEST_CASE_CALL`（`checkTestCaseSuffix()`）；`FORBIDDEN_TEST_FILE` / `TESTS_COLLECTION_DIR`（`checkForbiddenTestFileNames()`） | 全覆盖 |
| TEST-3 | 宿主替身放 `tests/stubs/`、命名 `dsh-<被替身包名>.ts`、禁跨包 import | `stubTable()` + `stubNameDerivedFrom()`（`checkStubNames()`）；`packageStubKeys()` + 存在性（`checkPackageStubs()`）；`checkStubCrossImport()` | 覆盖落点与跨包两面；命名面收窄（CONCERNS 2） |
| TEST-4 | 禁 `.skip` / `.only` / `test.todo`（含注释形态） | `DISABLED_TEST_MARKER`（`checkDisabledMarkers()`） | 全覆盖（多收 `.fails`、少收链式后置，CONCERNS 5） |
| TEST-5 | 标题写清场景与期望；禁 `should work` / `test 1` / `basic` | `TEST_TITLE_START` + `titleLiteral()` + `PLACEHOLDER_TITLES`（`checkTestTitles()`） | 覆盖「非空 + 占位词」；语义面不判（CONCERNS 3） |
| TEST-6 | 不实连网络、不写真实用户目录；FS 只在 `os.tmpdir()` | `NETWORK_CALLS` + `FS_WRITE_CALL` + `USER_HOME_ARG`（`checkTestIsolation()`） | 覆盖条款点名的两半（CONCERNS 4） |
| TEST-7 | 按 import 重算应落目录（四条规则） | 无 | **未覆盖**（CONCERNS 1） |
| TEST-8 | 留 `tests/` 根的判据（横跨两面 / 零 src import） | `checkTests()` 内的 `faces` 集合（既有） | 面集合窄（CONCERNS 6） |

### 2 改动文件

- `scripts/check-repo.mjs`（`tests` 段；本任务以 387 行替换原 45 行，另含 4.4 未提交的 `docs` 段改动）：新增 `TEST_CASE_SUFFIX` / `TEST_CASE_CALL` / `FORBIDDEN_TEST_FILE` / `TESTS_COLLECTION_DIR` / `DISABLED_TEST_MARKER` / `TEST_TITLE_START` / `PLACEHOLDER_TITLES` / `NETWORK_CALLS` / `FS_WRITE_CALL` / `USER_HOME_ARG` / `STUB_TABLE_PATH` / `STUB_TABLE_ENTRY` / `STUB_DECLARATION` / `STUB_QUOTED_NAME` / `PLATFORM_SCOPE` 与 `stubTable()` / `packageStubKeys()` / `stubNameDerivedFrom()` / `checkForbiddenTestFileNames()` / `checkTestCaseSuffix()` / `checkDisabledMarkers()` / `titleLiteral()` / `checkTestTitles()` / `checkTestIsolation()` / `checkStubNames()` / `checkPackageStubs()` / `checkStubCrossImport()`；`checkTests()` 由「镜像 + 留根」扩为八条条款的编排，`TEST-1` / `TEST-8` 的既有语义未改。
- `docs/standards/1-common-测试形态.md`：8 条各两处（首句 + 负例复验单行）。条款正文与判定方式正文逐字保留。
- `docs/门禁规范.md` §1 的 `R-1-CM-TEST-` 行、`.kiro/specs/20261129-standards-enforcement/inventory.md` 的 `TEST-1`～`TEST-8` 行与波次汇总、`docs/todo/20261026-规范落地差距.md` §12.3。

### 3 验收命令读数

> 读数时间 2026-12-01 13:18～13:19（工作区含 4.4 的未提交改动；同工作区的 4.4 子代理在 13:16:49 又改了 `check-repo.mjs` 的 `docs` 段三处——`EXPORT_DECL` 收窄到 `const` / `function` / `class` / `interface` / `type`、`MACHINE_PATH` 增 `/opt/` `/tmp/` `/srv/` `/mnt/`、`TODO` 归属判据由 `\([^)]*\)` 改 `\([^)]+\)`——与本任务的 `tests` 段无重叠；本节读数是在那次改动已落地的工作区上取得的）。

`node scripts/check-repo.mjs tests` RC=0（1 段）；`node scripts/check-repo.mjs`（`pnpm check:repo`）RC=0（20 段 / 10 包）；`pnpm check:standards` RC=0（19 个族 / 143 条条款 / 21 条规则登记）；`pnpm lint` RC=0；`pnpm fmt:check` RC=0（741 文件）；`pnpm typecheck` RC=0（10 包）；`grep -c '未复核' docs/standards/1-common-测试形态.md` = 0。13 次注入的原始输出见 `verify-4.5.md`；`node scripts/check-repo.mjs tests` 在每次恢复后均 RC=0。


