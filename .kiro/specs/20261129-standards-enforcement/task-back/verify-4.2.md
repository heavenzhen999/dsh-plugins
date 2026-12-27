# 验证证据 · 任务 4.2（工程基线族 15 条文案与注入复核）

命令原始输出：`task-back/impl-4.2.log`（不入库）。当前代码状态：`docs/standards/1-common-工程基线.md` + `inventory.md` 两处改动（无提交、未改 `tasks.md`）。

注入对象全部是真实仓库里的临时改动（不建 fixture）；恢复一律 `git checkout -- <路径>`，新建文件用 `rm`；未使用 `git stash` / `git reset --hard`。每例恢复后以 `git status --porcelain -- <路径>` 核对为空（下表「恢复后状态」列）。

## 1 逐条注入（15 条 / 15 例）

| 条款 | 段 / 载体 | 注入内容 | 报出编号 | 注入 RC / 命中 | 恢复后 RC / 命中 | 恢复后状态 |
| --- | --- | --- | --- | --- | --- | --- |
| RT-1 | `package-json` | `packages/dsh-open-in-editor/package.json` 的 `engines.node` → `^20.0.0` | `R-1-CM-RT-1` | 1 / 1 | 0 / 0 | clean |
| RT-2 | `package-json` | 同包 `exports` 增 `./extra` 键 | `R-1-CM-RT-2` | 1 / 1 | 0 / 0 | clean |
| RT-3 | `config` | 同包 `tsconfig.json` 的 `extends` → `../../tsconfig.other.json` | `R-1-CM-RT-3` | 1 / 1 | 0 / 0 | clean |
| RT-4 | `config` | 同包 `tsdown.config.ts` 改为 `export default [{ entry, outDir, format }]`（不走工厂） | `R-1-CM-RT-4` | 1 / 1 | 0 / 0 | clean |
| RT-5 | `config` | 同包 `vitest.config.ts` 改为 `import { defineConfig } from 'vitest/config'` 自写 | `R-1-CM-RT-5` | 1 / 1 | 0 / 0 | clean |
| RT-6 | `config` | 同包 `tsconfig.json` 增 `compilerOptions.verbatimModuleSyntax` | `R-1-CM-RT-6` | 1 / 1 | 0 / 0 | clean |
| RT-7 | `deps` | 同包 `package.json` 的 `version` → `0.12.1`（不同步 `src/version.ts`） | `R-2-CM-DEP-2` | 1 / 3 | 0 / 0 | clean |
| RT-8 | `package-json` | 同包 `dsh.engines.dsh` → `>=0.2.0`（只注入已建的一半） | `R-1-CM-RT-8` | 1 / 1 | 0 / 0 | clean |
| RT-9 | `package-json` | 同包 `dependencies` 增 `@deepseek-ai/dsh-client-runtime` | `R-1-CM-RT-9` | 1 / 1 | 0 / 0 | clean |
| RT-10 | `package-json` | 同包 `files` 增 `src` | `R-1-CM-RT-10` | 1 / 1 | 0 / 0 | clean |
| RT-11 | `root` | 仓库根新建 `notes.txt` | `R-1-CM-RT-11` | 1 / 1 | 0 / 0 | clean |
| RT-12 | `artifacts` | 同包 `tsconfig.build.json` 的 `outDir` → `dist/types` | `R-1-CM-RT-12` | 1 / 1 | 0 / 0 | clean |
| RT-13 | `scripts` | 新建 `scripts/MyScript.mjs` | `R-1-CM-RT-13` | 1 / 1 | 0 / 0 | clean |
| RT-14 | `halves` | 新建 `src/behaviors/tmp-version-probe.ts`，导出 `definePluginVersion(...)` | `R-1-CM-RT-14` | 1 / 1 | 0 / 0 | clean |
| RT-15 | `pnpm fmt:check` | 同包 `src/index.ts` 追加未格式化行（多空格） | 载体自带消息（无条码） | 1 / — | 0 / — | clean |

补充读数：

- RT-7 的 3 处命中分别落在 `packages/dsh-open-in-editor/src/version.ts`、`packages/dsh-open-in-editor/README.md`、`docs/limits/open-in-editor.md`（版本 lockstep 的三处既有断言面）。
- RT-15 注入后 `pnpm fmt:check` 的输出：`Checking formatting...` → `packages/dsh-open-in-editor/src/index.ts (0ms)` → `Format issues found in above 1 files. Run without `--check` to fix.`，RC=1；恢复后 `All matched files use the correct format.`、RC=0（741 文件）。
- 15 例的注入与恢复共 30 次门禁运行，`TOTAL_CASES=30`，即 15 红 + 15 绿。

## 2 条款面三处改动

| 改动 | 范围 | 复核法 | 结果 |
| --- | --- | --- | --- |
| ① 首句 `机械判定。` 插入 `**判定方式**：` 之后 | 15 条 | 删首句后与 HEAD 同位置行逐字节比对（design C6） | PASS，15/15；非预期改动行：无 |
| ② `**负例复验**：` 改单行已复核 | 15 条 | 行首状态词形态 `已复核——2026-12-01：<消息段>` | 15/15 翻转 |
| ③ 删本族 `**立据核查**` 整段 | 0 处 | `grep -c '立据核查'` | 0（本族机械判据本无该段） |

改动行合计 30 条（`git diff -U0` 的 `-` 行 30 / `+` 行 30），无第三类改动。

## 3 消息段逐字回查

15 条已复核行的 17 个消息段（RT-7 有三段）全部在 `impl-4.2.log` 的注入运行输出里逐字命中：`B. 消息段 17/17 在段输出中逐字命中`。回查方式是 `seg in log`（子串精确匹配），不经过任何重排或标点归一。

## 4 验收读数

| 命令 | RC | 尾部 |
| --- | --- | --- |
| `node scripts/check-repo.mjs package-json` | 0 | `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs config` | 0 | 同上 |
| `node scripts/check-repo.mjs root` | 0 | 同上 |
| `node scripts/check-repo.mjs scripts` | 0 | 同上 |
| `node scripts/check-repo.mjs halves` | 0 | 同上 |
| `node scripts/check-repo.mjs artifacts` | 0 | 同上 |
| `pnpm check:standards` | 0 | `check:standards通过（19 个族登记、143 条条款、20 条规则登记 / 20 条启用）` |
| `pnpm lint` | 0 | `oxlint … --deny-warnings packages scripts` 零告警 |
| `grep -c '未复核' docs/standards/1-common-工程基线.md` | — | `0` |

## 5 CONCERNS

1. **RT-8 只复核了已建的一半**：负例注入落在 `dsh.engines.dsh` 的下限一致性（`>=0.2.0`）；`client.inject` ⇄ `devDependencies` 集合一致仍无判据（4.1 已登记为 spec 缺口：现仓两个方向各恒红，消除须改 12 份 `package.json` 与 lockfile）。条款正文与本条负例都没有声称判据覆盖条款全文。
2. **RT-15 的消息段无工具标签**：`oxfmt --check` 的输出只有文件列（`<文件> (0ms)`）与正文（`Format issues found in …`），没有规则名或诊断码。`规范维护.md` §1.4 对工具原生载体要求「标签 + 冒号 + 正文」，本条无标签可抄，故消息段按工具正文逐字抄、不补造标签；该口径缺口对 oxfmt 载体普遍成立，归维护层裁决。
3. **RT-4 的纯 Node 侧分档未进负例行**：仓内无纯 Node 侧包（4.1 用临时包验证过），本票只注入「自写完整 config」一条。同 RT-8，未在负例行里声称全档覆盖。
4. **RT-7 只跑了 `check:repo` 的 `deps` 段**：条款的判定方式另含 `pnpm test`（`version.spec.ts`），本票按任务卡给定的验收命令集执行，未重跑包级 `vitest`；`deps` 段编号 `R-2-CM-DEP-2` 与 4.1 登记一致（判据与 DEP-2 共用实现）。
5. **归属表仍未登记 `artifacts` 段与 `fmt:check` 载体**：`门禁规范.md` §1 的 RT 行照旧只列五个段与 `pnpm check:repo`，属维护层（C7）收敛项，不在本票 `_Boundary`（C6 / C3 复核 / C8）内。
