---
STATUS: APPROVED
TASK: "3.4"
RC: 0
EVIDENCE: task-back/impl-3.4.log, task-back/red-3.4.log, logs/{lint,fmt-check,check-repo,check-standards,check-gate,check-git,typecheck,test,build}.log
---

## 变更摘要

- 改动面恰为三文件（`src/host/behaviors/config.ts`、`tests/host/behaviors/config.spec.ts`、`tests/client/i18n/locales.spec.ts`），共 8 增 4 删；无 figma-mcp、共享包、`docs/standards/**`、`scripts/**` 改动，工作区未提交。
- 契约不变：`enabled` 字段表达式提为模块级 `const enabledSchema` 后，`z.object` 内仍是唯一键 `enabled`，默认值仍取 `CONFIG_DEFAULTS.enabled`、仍带 `.volatile()`，`export const Config` 形态不变；`config.spec.ts` 的键集 / volatile / 默认值来源 / 往返 / 拒收 / 残留键用例全部保留且未弱化（`test.log` exit 0 佐证）。
- 两处测试文件改动为纯格式化（`expect(` 调用折行、`parse` 箭头函数收行），断言与语义零变化；`oxfmt --check` 对三文件复跑 RC=0。
- 证据新鲜度成立：三文件 mtime 21:30:55–21:31:07，`logs/` 九条 21:31–21:32:20、`impl-3.4.log` 21:32:20 均晚于最后一次代码改动，其后无改动。
- 边界内收口：R-PKG-31 由「改配置形态」而非「登记为例外」消解，属用户裁决的方案 2；`node scripts/check-repo.mjs shared` 复跑 RC=0（scan 1 段 / 9 包）。

## 证据明细

### 1. 门禁证据真实性（读 `task-back/impl-3.4.log`，未重跑全量）

- 全文 1139 行，`ok <step>` 行恰 9 条（lint / fmt:check / check:repo / check/standards / gate / git / typecheck / test / build），末行 `check:all 通过（9 项）`；无真实失败条目（日志中 `失败` / `FAIL` 命中均为既有测试用例标题，非门禁失败）。
- `logs/` 九条齐全，逐条末行 `# exit: 0`（lint 4 行 / fmt-check 8 / check-repo 5 / check-standards 5 / check-gate 5 / check-git 5 / typecheck 22 / test 797 / build 293）。
- 末行文案出处核实：`scripts/check-all.mjs:65`（失败）、`:68`（通过），与回执 §5 一致。

### 2. RED 证据

- `task-back/red-3.4.log`：修复前 `node scripts/check-repo.mjs shared` 报 2 处 `R-PKG-31`（figma-mcp 与 ui-plus 的 `src/host/behaviors/config.ts` 未登记逐字镜像）、`pnpm fmt:check` 报 2 文件格式问题，两处 RC=1；末段修复后复核 shared RC=0、全仓 22 段 RC=0、fmt RC=0（838 文件）。RED 与本任务判据（门禁收口）直接相关。

### 3. 独立抽查（轻量，未重跑全量门禁）

- `git diff --stat`：三文件；`git status --porcelain`：仅三个 M 加两个未跟踪 task-back 文件。
- `node scripts/check-repo.mjs shared` → RC=0，`check:repo通过（扫描 1 段 / 9 包）`。
- `npx oxfmt --check` 对三文件 → RC=0。
- 占位标记 / 密钥模式 grep（TBD/TODO/FIXME/HACK/XXX/api key/secret/token=）→ 零命中。
- 规则归属抽查：`docs/standards/02-包与发布.md` R-PKG-31（未登记镜像按 R-PKG-30 判违规）、`docs/standards/06-主机运行时.md` R-HOST-13 / R-HOST-14；具名 schema 常量在本仓有先例（`dsh-cost-panel/src/host/behaviors/config.ts:14,22,96`），本次形态不属新造惯例。

### 4. 残余观察（非阻塞）

- `enabledSchema` 与 figma-mcp 的字段表达式仍**语义同构**，差异只在源码形态；若 figma-mcp 侧后续做出同样的提常量改写，R-PKG-31 会再次触发。属方案 2 的已知代价，记录备查，不要求本票处理。
- 新常量未加注释；R-PKG-31 的归一化忽略注释，是否有注释不影响判据，按本仓注释精简口径可接受。
