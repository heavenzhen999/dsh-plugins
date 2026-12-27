---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.md
---

## 变更摘要

- `packages/dsh-cost-panel/package.json`（净 5 行）：`dependencies` 新增 `zod: 4.6.6`；`devDependencies` 新增 `@deepseek-ai/dsh-storage-domain: ^0.2.2-rc.2`（解析到 `0.2.2-rc.5`）；`peerDependencies` 新增 `@deepseek-ai/dsh-storage-domain: >=0.2.2-rc.2 <0.3.0`。包版本、`dsh.engines.dsh`（已是 `>=0.2.2-rc.2 <0.3.0`，与新 peer 区间逐字一致）、其它包依赖均未改动。
- `zod` 归 `dependencies` 的依据：它被 `src` 运行期导入（领域记录 schema、写入前校验），与既有运行期库 `@deepseek-ai/schemastery` 同一归置口径（tsdown 对 node 半区只把 `@deepseek-ai/cordis` 钉为 external，`dependencies`/`peerDependencies` 按默认 external，`lib/index.js` 中 schemastery 即为 external import）；`zod` 非 `@deepseek-ai/*` 平台包，不受 `R-1-CM-RT-9`「平台包不得进 dependencies」约束。钉 `4.6.6` 精确版本与宿主 `@deepseek-ai/dsh-storage-domain@0.2.2-rc.*` 自身声明的 `zod: 4.6.6` 同版本线。
- `pnpm-lock.yaml`：新增 `@deepseek-ai/dsh-storage-domain@0.2.2-rc.5` 包条目（`integrity` + `peerDependencies: cordis ~4.1.0 / dsh-storage 0.2.2-rc.5`）与 cost-panel importer 的两条依赖边；附带改写来自 pnpm 对整图的重新解析：`zod` 收敛到 4.6.6（`zod@4.6.5` 条目消失）、`@deepseek-ai/dsh-client-locale` 等包 peer 后缀哈希重算、`dsh-mcp-client`/`dsh-mcp-manager` 的 peer 后缀归一、`vitest` 快照 peer 表补 `vite`。逐条核对：无任何其它包的版本身份（`x.y.z`）变化，无新增第三方包。
- 附带改写的归因（对照实验，均已回滚）：HEAD 干净树上 `pnpm install --lockfile-only` 零改动；仅加 `@deepseek-ai/dsh-storage-domain`（不加 zod）时 lockfile 已变动 43 行 → 该部分来自「新增带 peer 的宿主包触发整图重解析」，与 zod 的归置方式无关（zod 进 `dependencies` 或 `devDependencies` 两种写法实测改动量同为 61 行）。
- 未引入其它第三方依赖；未新增运行期必需服务注入（本任务不含 `src` 改动，`ctx.get('storageDomain')` 读取口属后续任务）；未新增 `@deepseek-ai/dsh-storage` 声明（`autoInstallPeers: false`，运行期由 DSH profile 树解析，与既有 `@deepseek-ai/dsh-tools` peer 同格局）。
- 边界遵守：改动仅 `packages/dsh-cost-panel/package.json` 与 `pnpm-lock.yaml`；未改 `tasks.md`、`src`、`tests`、`docs`，未创建提交，未触碰主工作区；诊断用临时探针 `src/__tmp_storage_probe.ts` 已删除（`git status` 无未跟踪文件），诊断期 `git stash` 已清空。

## 证据明细

| 判据 | 命令 | 结果 |
| --- | --- | --- |
| 锁文件冻结安装 | `pnpm install --frozen-lockfile` | RC=0（唯一输出为 store 不含硬链接的既有 WARN） |
| lockfile 更新 | `pnpm install` | RC=0（耗时 2.3s；仅有 peer WARN） |
| 单包类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| 单包测试 | `pnpm -C packages/dsh-cost-panel test` | RC=0（85 文件 / 1903 用例全通过） |
| 仓库门禁 | `node scripts/check-repo.mjs` | RC=0（扫描 25 段 / 9 包） |
| 宿主类型可解析 | 临时 `src/__tmp_storage_probe.ts` 导入 `defineDomain`、`domainTable` 与类型 `Domain<DomainSpec>`、`DomainSpec`、`DomainChanged`、`DomainError`，并 `import { z } from 'zod'`（`z.ZodType`），跑 `tsc --noEmit` | 首次因探针自身少传 `Domain` 泛型报 TS2314（模块解析无报错）；修正泛型后 RC=0，探针删除后重跑单包 typecheck 仍 RC=0 |
| 宿主包落位 | `packages/dsh-cost-panel/node_modules/@deepseek-ai/dsh-storage-domain` → `@deepseek-ai+dsh-storage-domain@0.2.2-rc.5`；`lib/types/index.d.ts` 存在 | 通过（导出含 `defineDomain`/`domainTable`/`Domain`/`DomainSpec`/`DomainChanged`/`DomainError`，与设计 Allowed Dependencies 一致） |
| zod 版本 | `packages/dsh-cost-panel/node_modules/zod` → `.pnpm/zod@4.6.6`，包内 `version` = `4.6.6` | 通过 |
| 文件面 | `git diff --stat` | 仅 `packages/dsh-cost-panel/package.json`（+4/−1）与 `pnpm-lock.yaml`（41 增 / 25 删，共 61 行） |

- 命令原始输出：`task-back/impl-1.2.log`（各命令退出码 + 尾部输出）。
- 已知观察（不影响本任务完成条件）：`pnpm install` 打印 `[WARN] Issues with peer dependencies found`——`@deepseek-ai/dsh-storage-domain@0.2.2-rc.5` 的 peer `@deepseek-ai/cordis ~4.1.0` 与本仓 cordis `4.0.4` 不满足，`@deepseek-ai/dsh-storage` 同属未自动安装的 peer；退出码仍为 0，类型解析与测试实测不受影响。若后续任务发现 0.2.2-rc.5 的 API 与设计不符，可在 `>=0.2.2-rc.2 <0.3.0` 区间内换点（rc.2–rc.5 均可解析），无需改动 peer 区间。
