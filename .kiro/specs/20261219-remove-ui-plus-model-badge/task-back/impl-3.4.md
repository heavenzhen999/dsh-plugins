---
STATUS: READY_FOR_REVIEW
TASK: 3.4 全仓门禁收口
RC: 0（`pnpm check:all`，9/9 项全部 ok；末行「check:all 通过（9 项）」）
EVIDENCE: task-back/impl-3.4.log（check:all 全文 1139 行，末行「check:all 通过（9 项）」）；task-back/red-3.4.log（RED + 修复后复核，34 行）；logs/{lint,fmt-check,check-repo,check-standards,check-gate,check-git,typecheck,test,build}.log 九条齐全且末行均为 `# exit: 0`
---

## 变更摘要

- RED：`node scripts/check-repo.mjs shared` RC=1（`R-PKG-31` 两条：ui-plus 与 figma-mcp 的 `host/behaviors/config.ts` 去注释后逐字相同）；`pnpm fmt:check` RC=1（`tests/host/behaviors/config.spec.ts`、`tests/client/i18n/locales.spec.ts` 未格式化）。
- 按用户裁决（方案 2 最小形态差异）：仅改 `packages/dsh-ui-plus/src/host/behaviors/config.ts`，把 `enabled` 字段表达式提为具名局部常量 `enabledSchema` 再传入 `z.object`；默认值仍取 `CONFIG_DEFAULTS.enabled`，`.volatile()` 与 `export const Config` 形态不变，行为等价。
- 用仓库格式化器（`oxfmt`）就地格式化上述两个测试文件；改动仅换行/缩进，断言与语义零变化。
- 未改 figma-mcp、共享包、规则面（`docs/standards/**`、`scripts/**`）、tasks.md；未创建提交。
- 复核：`node scripts/check-repo.mjs shared` RC=0、`node scripts/check-repo.mjs`（22 段）RC=0、`pnpm fmt:check` RC=0。
- 全量门禁：`pnpm check:all` RC=0，9 项逐条 ok，末行「check:all 通过（9 项）」。

## 证据明细

### 1. RED（`task-back/red-3.4.log` 首段）

- `node scripts/check-repo.mjs shared` → 两条 `R-PKG-31`（dsh-figma-mcp 与 dsh-ui-plus 的 `src/host/behaviors/config.ts` 互为同形态），`check:repo失败（2 处）`，`RC=1`。
- `pnpm fmt:check` → `Format issues found in above 2 files`（`packages/dsh-ui-plus/tests/client/i18n/locales.spec.ts`、`packages/dsh-ui-plus/tests/host/behaviors/config.spec.ts`），`RC=1`。

### 2. 修复内容

- `packages/dsh-ui-plus/src/host/behaviors/config.ts`：新增 `const enabledSchema = z.boolean().default(CONFIG_DEFAULTS.enabled).volatile()`，`Config` 内 `enabled: enabledSchema`。schema 键集仍为 `['enabled']`、默认值仍为 `true`、volatile 标记与导出名不变（`config.spec.ts` 与 `test` 项全绿佐证）。
- 两个测试文件：`oxfmt` 就地格式化（`locales.spec.ts` 的 `expect(...)` 折行、`config.spec.ts` 的 `parse` 箭头函数收为一行）。

### 3. 修复后复核（`task-back/red-3.4.log` 末段）

- `node scripts/check-repo.mjs shared` → `check:repo通过（扫描 1 段 / 9 包）`，`RC=0`。
- `node scripts/check-repo.mjs` → `check:repo通过（扫描 22 段 / 9 包）`，`RC=0`。
- `pnpm fmt:check` → `All matched files use the correct format.`（838 files），`RC=0`。

### 4. 全量门禁（`task-back/impl-3.4.log`，1139 行）

- 命令：`pnpm check:all`（= `node scripts/check-all.mjs`，9 项：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）。
- 逐项结果：`ok lint`、`ok fmt:check`、`ok check:repo`、`ok check:standards`、`ok check:gate`、`ok check:git`、`ok typecheck`、`ok test`、`ok build`；末行 `check:all 通过（9 项）`；RC=0。
- `logs/` 九条 step 日志齐全（`build.log`、`check-gate.log`、`check-git.log`、`check-repo.log`、`check-standards.log`、`fmt-check.log`、`lint.log`、`test.log`、`typecheck.log`），逐条末行均为 `# exit: 0`，与 RC=0 一致。

### 5. 门禁规范参照

- `docs/门禁规范.md` §4 的落盘形态（头部两行 + 末行退出码）由 `scripts/check-all.mjs` 生成，本票未改该脚本；`check:all` 末行文案由 `scripts/check-all.mjs:65,68` 产生，与判据文案逐字一致。
- design.md「Testing Strategy」末项「`pnpm check:all` 9 项全绿」由此证据满足；「Revalidation Triggers」四条本次均未触发（共享包字段行、宿主 strict 解析、槽名常量导出、截图资产规范均未改）。
