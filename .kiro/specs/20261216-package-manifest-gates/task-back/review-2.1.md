---
VERDICT: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.md
---

## 评审摘要

- 结论：APPROVED。任务 2.1 的两处判据改动全部落在 `scripts/check-repo.mjs`（Package Manifest Gate），与 design.md 的 Responsibilities & Constraints 及 Data Models 一致。
- `R-1-CM-RT-2`：`expectedKeys` 改为 `[...productKeys, './package.json']`，`allowedKeys` 仍为 `expectedKeys` 加 `./locale/*.json`；`./src/*` 落入未知键分支报「`exports` 多出 ./src/* 键」；`productKeys` 分档、locale 目标与目录条件、`types`/`default` 双键逻辑及共享库 `./src/**` 分支均未改动。
- `R-1-CM-RT-10`：`allowed` 集合恰为 `lib`、`cordis.patch.yml`、`README.md`、`locale`、`assets`、`SKILL.md`、`LICENSE`、`icon.svg`、`screenshots.json`；`src`/`tests` 等仍拒绝，消息文本不变。
- 边界：实际 `git diff` 中实现改动仅 `scripts/check-repo.mjs`；`.kiro/steering/roadmap.md` 的阶段 11 登记属规格流程产物，非本任务判据改动；`packages/**` 无持久改动、无注入残留。

## 证据明细

- 静态检查：`node --check scripts/check-repo.mjs` → RC=0；diff 新增行无占位标记（TBD/TODO/FIXME/HACK/XXX）与密钥模式。
- 主验证命令：`node scripts/check-repo.mjs package-json` → RC=1，9 行输出；8 个旧插件包各一条 `R-1-CM-RT-2: exports 多出 ./src/* 键`，末行 `check:repo失败（8 处）`；`packages/dsh-plugin-shared` 无输出（预期中间态）。
- 自行临时注入（目标 `packages/dsh-open-in-editor/package.json`，`try/finally` 逐字节还原）：
  - 删除 `./src/*`：目标包无 `R-1-CM-RT-2` / `R-1-CM-RT-10` 命中（整体 RC=1 来自其余 7 包）。
  - 保留/加回 `./src/*`：报 `R-1-CM-RT-2` 未知键（键集 `. / ./client / ./package.json`）。
  - 加入 `./foo`：报 `R-1-CM-RT-2` 未知键，证明未知键分支生效。
  - `files` 追加 `LICENSE`、`icon.svg`、`screenshots.json`：无新增 `R-1-CM-RT-10`。
  - `files` 追加 `src`、`tests`：分别报 `R-1-CM-RT-10: files 出现不允许的条目 src` / `tests`。
  - 删除 `./locale/*.json`：报缺该键（存在 `locale/` 目录时须导出），按需 locale 判据保持。
  - 还原校验：SHA-256 与原文一致（`exact=True`），`git status --porcelain -- packages/` 为空。
- 未运行 `pnpm check:all`（本任务中间态按约定不跑）；实现者 RED 证据已在 `task-back/impl-2.1.md` 中记录且与上述注入结果一致。
