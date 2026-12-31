RC: test=0 typecheck=0 ｜ 失败清单：无（测试 0 文件失败 / 0 用例失败；类型检查 0 条诊断）

# Baseline — 任务 1.1 工作区依赖与包级基线读数

- 规格：`.kiro/specs/20261231-ui-plus-selector-migration`
- 日期：2026-12-31
- worktree：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/auto-5c358267`（本 spec 专属独立 worktree，与同批其它 spec 不共享工作区、索引与分支）
- 被测包：`packages/dsh-ui-plus`

## 依赖安装状态

- 已由控制器在本 worktree 执行 `pnpm install --frozen-lockfile`，RC=0；本任务未重复安装
- 实测 `node_modules` 存在，包级测试脚本可执行（日志首行为 `$ vitest run`，套件完整跑通，无 `Cannot find package` / 缺类型定义类报错）
- 结论：本 worktree 依赖就绪，本 spec 后续任务不再重复安装

## 包级基线：测试

- 命令：`pnpm -C packages/dsh-ui-plus test`（脚本体为 `vitest run`）
- RC：`0`
- 失败清单：无
- 用例读数：`Test Files 9 passed (9)`、`Tests 105 passed (105)`
- 与本 spec 改动面相关的一行：`tests/client/behaviors/styles.spec.ts (19 tests)` 全通过
- 日志：`/tmp/ui-plus-baseline-test.log`（系统临时目录，不入仓）

## 包级基线：类型检查

- 命令：`pnpm -C packages/dsh-ui-plus typecheck`（脚本体为 `tsc --noEmit`）
- RC：`0`
- 失败清单：无（除命令回显外无任何诊断输出）
- 日志：`/tmp/ui-plus-baseline-typecheck.log`（系统临时目录，不入仓）

## 备注

- 本文件的两条 `RC` 与失败清单是任务 4.1 的比对基准；4.1 只比对读数，不重复安装。
- 测试日志含一条 vitest 提示（`vite-tsconfig-paths` 插件冗余，建议改用 `resolve.tsconfigPaths`）：非失败项、不影响 `RC`，不在本任务处置。
- 两条命令按票面原样串行执行，未附加并发参数，以保证基线读数与后续比对逐字同形。

总退出码：0
