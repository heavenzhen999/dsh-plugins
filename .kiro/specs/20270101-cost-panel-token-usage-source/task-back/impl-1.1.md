---
STATUS: READY_FOR_REVIEW
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.log
---

## 变更摘要
- `packages/dsh-cost-panel/package.json`：`devDependencies` 新增 `@deepseek-ai/dsh-token-meter: ^0.4.0-rc.1`，`peerDependencies` 新增 `@deepseek-ai/dsh-token-meter: >=0.4.0-rc.1 <0.5.0`；未引入其它依赖。
- `pnpm-lock.yaml`：仅新增 `@deepseek-ai/dsh-token-meter@0.4.0-rc.2` 的 importer / packages / snapshots 条目（+24 行），无其它改动。
- 临时探针（src 与 tests 各一份，已删除）确认 `deriveTurnTokenUsage`、`TurnTokenUsage`、`TurnTokenUsageRoute` 可从 `@deepseek-ai/dsh-token-meter/client` 解析。
- `pnpm -C packages/dsh-cost-panel typecheck`（含探针与清理后各一次）RC=0；`pnpm install --frozen-lockfile` RC=0；未复制宿主源码、未改其它包与规格、未提交。

## 证据明细
- 临时探针 typecheck（src+tests）：RC=0，0 errors；探针文件已删除，无残留。
- Node 运行期解析探针：`import { deriveTurnTokenUsage } from '@deepseek-ai/dsh-token-meter/client'` → `typeof = function`，`deriveTurnTokenUsage([]) === undefined`，RC=0。
- 清理后 typecheck：`pnpm -C packages/dsh-cost-panel typecheck` RC=0。
- 锁文件门禁：`pnpm install --frozen-lockfile` RC=0。
- 工作区：仅 `packages/dsh-cost-panel/package.json` 与 `pnpm-lock.yaml` 修改。
- 原始输出日志：`task-back/impl-1.1.log`（相对 spec 目录）。
