---
STATUS: DONE
TASK: 2, 3
RC: 0
EVIDENCE: task-back/verify-loopback.md
---

## 变更摘要

- 判据 `TRUST_FENCE_HELPERS` 增 `guardRoute`、`BODY_READ_CALLEES` 增 `readObjectBody`；规则 JSDoc 与 `meta.docs.description` 同步；`notFirst` 文案去掉写死的围栏名。
- 条款 `R-1-HS-ROUTE-3` 三处（正文 / 判定方式 / 负例复验）与判据对齐，保留「机械判定。」首句、两个字面量围栏名、`req.headers` / `req.body` 两种成员读取形态。

## 证据明细

### 前置与基线

- `pnpm install --frozen-lockfile`：RC=0（开工时已装，重跑幂等）。
- 基线 `pnpm check:all`（改动前，日志 `/tmp/baseline-gate.log`）：RC=0，9 项全 ok，失败清单：无。

### 判别力（一次注入、两次实跑）

命令：`./node_modules/.bin/oxlint --config .oxlintrc.json --format=unix packages/dsh-open-in-editor/src/routes/open-editor.ts`

- 实跑①（原样）：零命中，RC=0。
- 注入：把该文件第 44 行 `const body = await readObjectBody(req)` 移到第 41 行 `guardRoute(req, res, writeRouteError, ROUTE_GUARD)` 之前。
- 实跑②（注入后）：RC=1，输出
  `packages/dsh-open-in-editor/src/routes/open-editor.ts:41:24: 「readObjectBody」出现在信任围栏之前，围栏须是 handler 的第一段（R-1-HS-ROUTE-3） [Error/dsh(loopback-first)]`
  这条同时证明「读体名被认」与「围栏名被认」：若 `guardRoute` 不在围栏集合里，`fences.length === 0` 会直接放行、不会报出。
- 实跑③（`git checkout --` 撤销后）：零命中，RC=0。

### 差异核对

- 5.1：`git diff dc152c3c -- scripts/oxlint-plugin-dsh/index.mjs` 共 22 行增删，逐条核对只落在三处——`TRUST_FENCE_HELPERS` / `BODY_READ_CALLEES` 成员、规则 JSDoc 与 `meta.docs.description`、`notFirst` 文案；无判定顺序、判定面（`routes/**`）与 `messageId` 变更。
- 5.2：`git diff dc152c3c --name-only` = `scripts/oxlint-plugin-dsh/index.mjs`、`docs/standards/1-host-路由与端面.md`；加上未跟踪的 `.kiro/specs/20261212-loopback-shared-guard/**`，共三处。
- 5.3：`git status --porcelain` 与 `git diff dc152c3c --name-only` 中 `packages/**` 均为 0 条（注入已撤回）。

### 存量与文档门

- 全仓 `pnpm lint`：RC=0，`dsh(loopback-first)` 零命中（需求 4.1）。
- `node scripts/check-standards.mjs`：RC=0（S3「机械判定。」首句在位）。
- `node scripts/check-repo.mjs`：RC=0。
