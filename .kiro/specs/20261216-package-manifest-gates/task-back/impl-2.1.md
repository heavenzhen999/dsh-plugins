---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 1
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

- `scripts/check-repo.mjs`：非共享包 `expectedKeys` 移除 `./src/*`（保留产物入口键与 `./package.json`；`allowedKeys` 仍含按需 `./locale/*.json`），`./src/*` 落入未知键分支报 `R-1-CM-RT-2`；共享库 `./src/**` 分支未改。
- `scripts/check-repo.mjs`：`files` 允许集追加 `LICENSE`、`icon.svg`、`screenshots.json`；`src`/`tests` 等仍报 `R-1-CM-RT-10`，消息文本不变。
- 主验证命令 `node scripts/check-repo.mjs package-json` 退出码 1：当前 8 个旧包仍带 `./src/*`，各报一条未知键 `R-1-CM-RT-2`（预期中间态，由 `20261216-plugin-publish-metadata` 承接）；共享库无报错。
- 注入验证脚本退出码 0：正反例断言全部 PASS；每次注入后 `packages/**` 逐字节还原，`git status --porcelain` 无注入残留。
- 未运行 `pnpm check:all`；未改 docs / tasks.md / `packages/**`，未创建提交。

## 证据明细

命令原始输出落盘：`task-back/impl-2.1.log`（60 行，不提交）。

- 主验证 `node scripts/check-repo.mjs package-json`：RC=1，9 行；8 个非共享插件包各命中一条
  「packages/<pkg>/package.json: R-1-CM-RT-2: `exports` 多出 ./src/* 键（该包形态的键集为 . / ./client / ./package.json）」（实际行中 `exports` 带反引号），
  末行「check:repo失败（8 处）」；`packages/dsh-plugin-shared` 无任何输出（共享库分支不受影响）。
- 改判据前 RED 注入（临时改 `packages/dsh-open-in-editor/package.json` 后立即还原）：
  - 删除 `./src/*`：报「R-1-CM-RT-2: `exports` 缺 ./src/* 键」（旧口径仍强制该键）；
  - `files` 追加 `LICENSE`/`icon.svg`/`screenshots.json`：各报「R-1-CM-RT-10: `files` 出现不允许的条目 <条目>」。
- GREEN 注入（同一包，每个场景在 `try/finally` 内写回原文，脚本输出 `restore exact=true; failures=0`，RC=0）：
  - A 删除 `./src/*`：目标包无 `R-1-CM-RT-2` / `R-1-CM-RT-10` 命中；
  - B 加回 `./src/*`：报「R-1-CM-RT-2: `exports` 多出 ./src/* 键（该包形态的键集为 . / ./client / ./package.json）」；
  - C 加入未知键 `./foo`：报「R-1-CM-RT-2: `exports` 多出 ./foo 键（该包形态的键集为 . / ./client / ./package.json）」；
  - D `files` 追加 `LICENSE`、`icon.svg`、`screenshots.json`：目标包无 `R-1-CM-RT-10`；
  - E `files` 追加 `src`、`tests`：分别报「R-1-CM-RT-10: `files` 出现不允许的条目 src」与「… tests」；
  - F 删除 `./locale/*.json`（包内存在 `locale/`）：报「R-1-CM-RT-2: `exports` 缺 ./locale/*.json 键（存在 locale/ 目录时须导出）」；
  - G 删除 `exports["."].types`：报「R-1-CM-RT-2: `exports["."]` 缺 types 子键（产物入口 ./lib/types/index.d.ts）」。
- 还原后 `git status --porcelain` 仅有既有/本次有意改动（`.kiro/steering/roadmap.md`、`scripts/check-repo.mjs` 及未跟踪的规格/计划目录），`packages/**` 无改动。
- 已执行 `pnpm install --frozen-lockfile`（RC=0，锁文件未变）。
