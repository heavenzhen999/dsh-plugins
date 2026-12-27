---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要

- `packages/dsh-open-in-editor/package.json`：`dependencies` 增加 `"zod": "4.6.6"`（沿用 `dsh-cost-panel` 同版本线）；`devDependencies` 增加 `"@deepseek-ai/dsh-storage-domain": "^0.2.2-rc.2"`；`peerDependencies` 增加 `"@deepseek-ai/dsh-storage-domain": ">=0.2.2-rc.2 <0.3.0"`（与 `dsh-cost-panel`/design 同款声明）。
- `pnpm-lock.yaml`：经 `pnpm install --lockfile-only` 仅更新 `packages/dsh-open-in-editor` importer，新增 `zod@4.6.6` 与 `@deepseek-ai/dsh-storage-domain@0.2.2-rc.5(...)` 声明共 +6 行，复用既有包实体，无无关变更。
- 未新增其它依赖，未改源码、测试、README 或 `tasks.md`；未创建提交。

## 证据明细

- 改动文件：`packages/dsh-open-in-editor/package.json`（+4/-1）、`pnpm-lock.yaml`（+6/-0 importer）及本回执/日志（`task-back/` 未跟踪）。
- `pnpm install --lockfile-only` → RC 0（锁文件生成）。
- `pnpm install --frozen-lockfile` → RC 0（日志 1–299 行，4.6s）。
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC 0（`tsc --noEmit`，日志 300–302 行）。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC 0，`Test Files 34 passed (34)`、`Tests 592 passed (592)`，失败 0（日志 303–352 行）。
- 包内解析验证：在 `packages/dsh-open-in-editor` 下解析 `zod`（`zod@4.6.6`）与 `@deepseek-ai/dsh-storage-domain`（`0.2.2-rc.5`）均成功，运行时可导入 `z`/`defineDomain`/`domainTable`，RC 0（日志 353–359 行）。
- 完整日志：`task-back/impl-1.2.log`（359 行）。
