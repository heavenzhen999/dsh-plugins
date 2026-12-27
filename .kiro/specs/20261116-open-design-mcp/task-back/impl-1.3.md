---
STATUS: READY_FOR_REVIEW
TASK: 1.3 装依赖、锁更新与版本 lockstep
RC: 0（票内四道 RC 门禁全绿；`pnpm check:repo` RC=1，命中的 3 条全为 1.8/1.5 承接项，非本票范围）
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-1.3-{red-test,frozen-install,typecheck,test,build,check-repo}.log
---

## 变更摘要

本票只做锁/版本收口，不写业务实现。唯一新增文件：

- `packages/dsh-open-design-mcp/tests/version.spec.ts`（新建，3 个断言组）——形态照抄 `packages/dsh-figma-mcp/tests/version.spec.ts`：`node:fs` 读 `../package.json`（经 `new URL(..., import.meta.url)`）、`assertVersionMatchesPackageJson(PLUGIN_VERSION)` 共享 helper 咬合、显式再断一次 `PLUGIN_VERSION.version === pkg.version`、短名去 scope 对照、以及 `0.1.0` 字面量回归。README 与 `docs/limits/open-design-mcp.md` 的行号断言按票面留给 1.8，未在本文件出现。

未改动（全程零写入）：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/dsh-open-design-mcp/package.json`、`src/version.ts`、`README`/`limits`/`tasks.md`。1.2 留下的未提交改动全部保留。

依赖与锁状态：`pnpm install --frozen-lockfile` 直接 RC=0（`Already up to date`，253 ms），说明 1.2 那次非 frozen 安装生成的锁已是冻结可用状态，本票无需再改锁。

## 证据明细

### RED（实现前，先跑并留失败输出）

`pnpm -C packages/dsh-open-design-mcp test` → **RC=1**

```
No test files found, exiting with code 1
include: tests/**/*.spec.ts, tests/**/*.spec.tsx
```

日志：`logs/impl-1.3-red-test.log`。与票面「本包 test 目前 RC=1 No test files found」一致；写完 spec 后转绿。

### GREEN（六条可观察完成逐条）

| # | 票面判据 | 实测 |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` RC=0 | **RC=0**，`Scope: all 11 workspace projects` / `Already up to date` |
| 2 | `pnpm -C packages/dsh-open-design-mcp typecheck` RC=0 | **RC=0**（无输出） |
| 3 | `pnpm -C packages/dsh-open-design-mcp test` RC=0 且 version.spec 通过 | **RC=0**，`✓ tests/version.spec.ts (3 tests) 2ms` / `Test Files 1 passed (1)` / `Tests 3 passed (3)`；按 §2 并发压 1，命令为 `pnpm -C ... test -- --maxWorkers=1`（工厂未拦该参数，vitest 4.1.11 正常接受） |
| 4 | `pnpm -r build` RC=0 且 `lib/index.js`、`lib/client.js` 均在 | **RC=0**；两文件均存在（2026-11-18 11:38 构建，`lib/client.js`、`lib/index.js`） |
| 5 | `pnpm check:repo` 中 `R-1-CM-RT-2`/`RT-8`/`RT-9`/`RT-10` 零命中 | **零命中**（`rg` 在 check-repo 日志内对四条规则计数 = 0；全日志仅 3 条命中，无 RT 族） |
| 6 | 锁文件里三包 `resolved` 落在 `>=0.2.2-rc.4 <0.3.0` | **落在区间内**：`dsh-open-design-mcp` importer 里 `@deepseek-ai/dsh-mcp-client`、`-mcp-manager`、`-host-webserver` 三条均为 `specifier: '>=0.2.2-rc.4 <0.3.0'` → `version: 0.2.2-rc.4(...)` |
| 7 | `package.json` 的 `version` 为 `0.1.0` | **`"version": "0.1.0"`**（package.json:3），与 `src/version.ts:20` 的 `definePluginVersion(PLUGIN_NAME, '0.1.0')` 一致，并由测试咬合 |

日志：`logs/impl-1.3-{frozen-install,typecheck,test,build,check-repo}.log`。

### `pnpm check:repo` 现状（RC=1，全部为承接项）

```
packages/dsh-open-design-mcp/README.md: R-2-CM-PKG-2: 缺少必备文件
packages/dsh-open-design-mcp/src/index.ts:1: R-1-HS-CFG-1: 模块根缺少 `Config` 的值再导出（导出形态）
docs/limits/open-design-mcp.md: R-2-CM-PKG-6: 缺少已知限制文档
check:repo失败（3 处）
```

- `R-2-CM-PKG-2`（包内 `README.md` 尚不存在）：**1.8** 承接项，本票不提前补。
- `R-2-CM-PKG-6`（`docs/limits/open-design-mcp.md` 尚不存在）：**1.8** 承接项。
- `R-1-HS-CFG-1`（`src/index.ts` 缺 `Config` 值再导出）：**1.5** 承接项（tasks.md:46 明写「本票只加这一行导出」）。

三条均在派发方给定范围内，按票面写入 CONCERNS，不做提前实现。

### 工作区改动面（`git status --porcelain -uall`，共 15 条）

本票新增仅 1 条：`?? packages/dsh-open-design-mcp/tests/version.spec.ts`。其余为本票之前的既有状态（`M pnpm-lock.yaml`、`M pnpm-workspace.yaml`、1.2 的骨架十文件与 `impl-1.2.md`/`review-1.2.md`），未回退、未提交。

### 设计/规格对照

- `requirements.md` 5.1（设置区入口显示注册与连接可用性）——本票为 lockstep 骨架收口，不产生 5.1 的界面行为；版本常量出口 `src/version.ts` 按 `design.md:129` 落点，未新建模块。
- `design.md` 目录结构 118–153：`src/version.ts` 为叶子模块（仅 import 共享包），`tests/` 镜像结构，测试落在 `tests/` 根（零 half 归属）。与本票实现一致。

### CONCERNS

1. `check:repo` 整体 RC 仍为 1，因 PKG-2 / PKG-6 / HS-CFG-1 三条承接项（分属 1.8 / 1.5）。票面判据只要求 RT 族零命中，已达成；全量 RC 0 由 1.8 承接。
2. 测试并发参数：`--maxWorkers=1` 经 `pnpm ... test -- --maxWorkers=1` 传入并被 vitest 接受；单文件 suite 本身也只起 1 个 worker。
3. `version.spec.ts` 保留第三组「版本字面量回归（`0.1.0`）」——与 `dsh-figma-mcp`、`dsh-git-worktree` 两个兄弟包形态逐行一致，属仓内既有 lockstep 惯例；后续升版需同步该字面量。
