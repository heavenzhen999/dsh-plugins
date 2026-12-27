---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/verify-4.2.md
---

## 变更摘要

- `docs/standards/1-common-工程基线.md`：15 条各插入首句 `机械判定。`、负例复验收敛为单行已复核（改动 30 行；删首句后逐字节等于原文 PASS，无非预期改动行）。本族无 `**立据核查**` 段（`grep -c` 为 0），删除 0 处。
- 15 条逐条注入真实违规：14 条由 `check-repo` 各段报出对应编号、RT-15 由 `pnpm fmt:check` 报出，全部退出码 1；每例恢复后复跑 RC=0、零命中，恢复路径 `git status --porcelain` 全空。
- `inventory.md` 差异列回填 3 处：RT-4（负例只覆盖工厂判据）、RT-8（负例只落 `engines.dsh` 一半）、RT-15（载体无工具标签，消息段按正文抄）。
- 未发现新判据缺口；RT-8 的另一半按 4.1 既有缺口登记，本票不声称判据覆盖条款全文。
- 验收 8 条命令全 RC=0，`未复核` 计数 0，17 条消息段逐字命中注入输出。

## 证据明细

命令原始输出：`task-back/impl-4.2.log`（不入库）。注入对象一律为真实仓库里的临时改动，恢复用 `git checkout -- <路径>` 与 `rm <新建文件>`，未用 `git stash` / `git reset --hard`。

### 1 逐条注入（15 条 / 15 例）

| 条款 | 段 / 载体 | 注入内容 | 报出编号 | 注入 RC / 命中 | 恢复后 RC / 命中 | 恢复后状态 |
| --- | --- | --- | --- | --- | --- | --- |
| RT-1 | `package-json` | `packages/dsh-open-in-editor/package.json` 的 `engines.node` → `^20.0.0` | `R-1-CM-RT-1` | 1 / 1 | 0 / 0 | clean |
| RT-2 | `package-json` | 同包 `exports` 增 `./extra` 键 | `R-1-CM-RT-2` | 1 / 1 | 0 / 0 | clean |
| RT-3 | `config` | 同包 `tsconfig.json` 的 `extends` → `../../tsconfig.other.json` | `R-1-CM-RT-3` | 1 / 1 | 0 / 0 | clean |
| RT-4 | `config` | 同包 `tsdown.config.ts` 改为 `export default [{ entry, outDir, format }]`（不走工厂） | `R-1-CM-RT-4` | 1 / 1 | 0 / 0 | clean |
| RT-5 | `config` | 同包 `vitest.config.ts` 改为 `import { defineConfig } from 'vitest/config'` 自写 | `R-1-CM-RT-5` | 1 / 1 | 0 / 0 | clean |
| RT-6 | `config` | 同包 `tsconfig.json` 增 `compilerOptions.verbatimModuleSyntax` | `R-1-CM-RT-6` | 1 / 1 | 0 / 0 | clean |
| RT-7 | `deps` | 同包 `package.json` 的 `version` → `0.12.1`（不同步 `src/version.ts`） | `R-2-CM-DEP-2`（共用实现） | 1 / 3 | 0 / 0 | clean |
| RT-8 | `package-json` | 同包 `dsh.engines.dsh` → `>=0.2.0`（只注入已建的一半） | `R-1-CM-RT-8` | 1 / 1 | 0 / 0 | clean |
| RT-9 | `package-json` | 同包 `dependencies` 增 `@deepseek-ai/dsh-client-runtime` | `R-1-CM-RT-9` | 1 / 1 | 0 / 0 | clean |
| RT-10 | `package-json` | 同包 `files` 增 `src` | `R-1-CM-RT-10` | 1 / 1 | 0 / 0 | clean |
| RT-11 | `root` | 仓库根新建 `notes.txt` | `R-1-CM-RT-11` | 1 / 1 | 0 / 0 | clean |
| RT-12 | `artifacts` | 同包 `tsconfig.build.json` 的 `outDir` → `dist/types` | `R-1-CM-RT-12` | 1 / 1 | 0 / 0 | clean |
| RT-13 | `scripts` | 新建 `scripts/MyScript.mjs` | `R-1-CM-RT-13` | 1 / 1 | 0 / 0 | clean |
| RT-14 | `halves` | 新建 `src/behaviors/tmp-version-probe.ts`，导出 `definePluginVersion(...)` | `R-1-CM-RT-14` | 1 / 1 | 0 / 0 | clean |
| RT-15 | `pnpm fmt:check` | 同包 `src/index.ts` 追加未格式化行（多空格） | 载体自带消息（无条码） | 1 / — | 0 / — | clean |

RT-7 的 3 处命中为 `src/version.ts`、`README.md`、`docs/limits/<pkg>.md` 三点（条款的四点 lockstep 里的三处文档/常量面）。

### 2 三处改动互不牵连的复核（design C6）

- 改动行 30 条 = 首句 15 + 负例复验 15；删掉 `机械判定。` 后与 HEAD 同位置行逐字节相同 —— **PASS**，非预期改动行：无。
- `**立据核查**` 计数为 0（本族机械判据本无该段），S4 无报出。

### 3 消息段逐字回查

15 条已复核行的 17 个消息段全部能在 `impl-4.2.log` 的注入运行输出里逐字找到（`B. 消息段 17/17 在段输出中逐字命中`）。

### 4 验收读数

| 命令 | RC | 尾部 |
| --- | --- | --- |
| `node scripts/check-repo.mjs package-json` | 0 | `check:repo通过（扫描 1 段 / 10 包…）` |
| `node scripts/check-repo.mjs config` | 0 | 同上 |
| `node scripts/check-repo.mjs root` | 0 | 同上 |
| `node scripts/check-repo.mjs scripts` | 0 | 同上 |
| `node scripts/check-repo.mjs halves` | 0 | 同上 |
| `node scripts/check-repo.mjs artifacts` | 0 | 同上 |
| `pnpm check:standards` | 0 | `check:standards通过（19 个族登记、143 条条款、20 条规则登记 / 20 条启用）` |
| `pnpm lint` | 0 | 零告警 |
| `grep -c '未复核' docs/standards/1-common-工程基线.md` | — | `0` |
