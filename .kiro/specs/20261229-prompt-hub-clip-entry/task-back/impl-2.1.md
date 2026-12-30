---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: .kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.1.log
---

> 环境判定纯函数任务，不走 Feature Flag Protocol；按 TDD 先写测试并留下 RED 失败输出；未改 `tasks.md`；未创建提交。

## 变更摘要

- 新增 `packages/dsh-prompt-hub/src/client/behaviors/environment.ts`：只导出 `isDesktopRuntime(host: object = globalThis): boolean`，以 `'dshDesktop' in host` 判定桌面端，缺省 host 为 `globalThis`；不读取属性值、不修改 host、不抛出；未从任何 `.tsx` 组件读取全局，仅留待组合根/注册模块调用（2.5 接入）。
- 新增 `packages/dsh-prompt-hub/tests/client/behaviors/environment.spec.ts`（9 例）：
  - 注入 host：标记存在、标记存在但值为 `undefined`、标记缺失、getter 抛错时仍按存在性判定且不读值、不改写 host（不新增属性且冻结对象可用）。
  - 默认全局：显式设置 `globalThis.dshDesktop` 判桌面端、显式清理判网页端，测试前后保存并恢复原描述符避免跨例污染；判定不改写全局标记存在性。
  - 源码检查：遍历 `src/client/components/**/*.tsx`（先断言文件数 >0 防空跑），断言不含 `isDesktopRuntime` 与 `dshDesktop`。

## 需求与设计核对

- Requirements：3.7（桌面端判定供组合根分流，不显示网页浮标）；5.2（桌面端按环境只启用桌面入口）；5.3（网页端按环境只启用网页入口）。
- Design：Boundary Commitments（环境判定留在 `client/behaviors`，组件不读全局；不触碰宿主 preload 与共享包）；`EnvironmentProbe` 签名 `isDesktopRuntime(host: object = globalThis): boolean`、后置条件 `'dshDesktop' in host`、不读写属性值/不抛错、不变量（仅组合根与注册模块调用，`.tsx` 不调用/不读全局）；File Structure Plan（仅新增 `environment.ts` 与其测试）；Testing Strategy（标记存在/缺失与不改写全局）。

## 证据明细

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| RED | `pnpm -C packages/dsh-prompt-hub exec vitest run tests/client/behaviors/environment.spec.ts --maxWorkers=1` | `RC=1`，`Test Files 1 failed (1)`、`Tests no tests`；`Error: Cannot find module '../../../src/client/behaviors/environment.ts'` |
| GREEN（单文件） | 同上 | `RC=0`，`Test Files 1 passed (1)`、`Tests 9 passed (9)` |
| 首次 typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=2`；测试第 73 行对 `globalThis` 索引 `dshDesktop` 报 TS7053，改为读取属性描述符值后修复 |
| FINAL typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=0`（无报错） |
| FINAL test | `pnpm -C packages/dsh-prompt-hub test --maxWorkers=1` | `RC=0`，`Test Files 31 passed (31)`、`Tests 714 passed (714)`（基线 705 + 新增 9） |
| 原始输出 | `.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-2.1.log` | 含 RED 段、GREEN 单文件段、首次失败 typecheck 与 FINAL typecheck/test 全文及各自退出码 |

## 备注

- `impl-2.1.log` 不提交；`tasks.md` 未改；未创建提交；仅新增上述两个文件，未触碰其它业务文件。
- 全包测试命令附加 `--maxWorkers=1` 以限制并发为单 CPU；等价于 `pnpm -C packages/dsh-prompt-hub test`。
