---
STATUS: APPROVED
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.md
---

## 变更摘要

- 越界检查：`git diff --name-only` 仅 `packages/dsh-cost-panel/package.json`、`pnpm-lock.yaml`；未动 `src`/`tests`/`docs`/版本号（0.17.0）与 `engines`；`task-back/impl-1.2.log` 属命令原始输出，按约定不入库（`git status --porcelain` 未列，命中 `*.log` 忽略规则）。
- `package.json`：`dependencies` +`zod: 4.6.6`；`devDependencies` +`@deepseek-ai/dsh-storage-domain: ^0.2.2-rc.2`（解析 0.2.2-rc.5）；`peerDependencies` +`>=0.2.2-rc.2 <0.3.0`，与 design Allowed Dependencies（第 49 行）逐字一致，与既有 `dsh.engines.dsh` 同区间；版本 lockstep 归任务 6.1，本任务不越界。
- `pnpm-lock.yaml`：新增 `@deepseek-ai/dsh-storage-domain@0.2.2-rc.5` 条目（integrity + peer `cordis ~4.1.0`、`dsh-storage 0.2.2-rc.5`）与 importer 两条边（zod、storage-domain）。附带改写归为两类：zod 解析 4.6.5→4.6.6（6 处 MCP 链快照，各包声明区间内的 patch 级去重）与 peer 后缀重算（client-locale `97c1…`→`5750…`、mcp-client/mcp-manager 归一、vitest 元数据补 `vite`）；无其它包自身版本变化，无新增第三方包。
- 实测（本评审独立执行，非引用实现者报告）：`pnpm install --frozen-lockfile` RC=0；`pnpm -C packages/dsh-cost-panel typecheck` RC=0；`pnpm -C packages/dsh-cost-panel test` RC=0（85 文件 / 1903 用例）；`node scripts/check-repo.mjs` RC=0。
- 类型可解析性独立验证：临时探针 `src/__review_probe.ts`（仅 `import type`/`typeof import`）typecheck RC=0，落地后立即删除，`git status --porcelain` 复原为评审前状态。
- 非阻断发现：① impl 报告「无任何其它包的版本身份变化」表述不准（zod 解析版本确有去重），建议补一句归属；② storage-domain 的 peer `cordis ~4.1.0`/`dsh-storage@0.2.2-rc.5` 仓内不满足（cordis 4.0.4、`autoInstallPeers=false`），运行期由宿主 profile 树提供，任务 2.x 真实消费 `ctx.storageDomain` 时须复验。

## 证据明细

| 判据 | 命令 / 核查 | 结果 |
| --- | --- | --- |
| 依赖安装与锁文件一致性 | `pnpm install --frozen-lockfile`（pnpm 12.18.0，lockfileVersion 9.0） | RC=0；`Lockfile is up to date, resolution step is skipped`；仅 store 位置 WARN 与 storage-domain 未满足 peer 的 WARN |
| 单包类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| 单包测试 | `pnpm -C packages/dsh-cost-panel test` | RC=0；Test Files 85 passed、Tests 1903 passed |
| 仓门禁 | `node scripts/check-repo.mjs` | RC=0（扫描 25 段 / 9 包） |
| 宿主类型可解析 | 探针 `import type { DomainChanged } from '@deepseek-ai/dsh-storage-domain'` + `typeof import(...)`，`tsc --noEmit` | RC=0；未出现 TS2307/TS2664（包内 `lib/types/index.d.ts` 自带 `declare module '@deepseek-ai/dsh-storage'`，故 peer 未装仍可解析） |
| 边界 | `git diff --name-only` / `git status --porcelain` | WITHIN：`packages/dsh-cost-panel/package.json`、`pnpm-lock.yaml`（外加未跟踪的 `task-back/impl-1.2.md` 交付物） |
| 占位标记 / 密钥 | `grep -e TBD -e TODO -e FIXME -e HACK`（改动文件） | 无匹配 |
| peer / engines 兼容 | 读 `package.json` 第 71–83 行 | peer `>=0.2.2-rc.2 <0.3.0` == design 第 49 行 == `dsh.engines.dsh`；`engines.node` 未改 |
| 锁文件附带改写影响面 | 逐 hunk 核对 `pnpm-lock.yaml` diff；`pnpm -C packages/dsh-open-design-mcp typecheck`（mcp-client 唯一 importer） | 附带改写不引入包版本变化（除 zod 4.6.5→4.6.6 patch 去重）；该包 typecheck RC=0，其 mcp-client 类型不引用 `dsh-llm` |
| 版本面 | `git diff` 中 `"version"` 无 hunk | 0.17.0 未改，符合任务边界（lockstep 属任务 6.1） |
| RED 阶段 | — | N/A：依赖与锁文件任务，无行为用例 |
