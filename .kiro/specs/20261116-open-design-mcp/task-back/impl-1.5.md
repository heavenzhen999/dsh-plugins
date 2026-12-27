---
STATUS: READY_FOR_REVIEW
TASK: 1.5 落配置 schema（node 侧单测）
RC: 0（票内三道 RC 门禁全绿：typecheck 0、test 0、`pnpm check:repo` 的 `R-1-HS-CFG-1` 零命中；`pnpm check:repo` 整体 RC=1，命中 `R-2-CM-PKG-2` / `R-2-CM-PKG-6` 两条，均为 1.8 承接项）
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-1.5-{red-test,green-test,test-final,typecheck,check-repo,lint,fmt-check}.log
---

## 变更摘要

本票只做配置 schema 面（design.md 的 ConfigSchema 一节），不写 `apply`、不碰 client 面：

- **新增 `packages/dsh-open-design-mcp/src/behaviors/config.ts`**：`export const Config = z.object({ enabled: z.boolean().default(false).volatile(), rawConfig: z.string().default('').volatile() })`。两字段都走 `.default(x).volatile()` 的 volatile-**defined** 形态（漏 `.default()` 会退化成 `Volatile<T | undefined>`）；字段只有两个，且**不存解析结果**（解析随时可重放，避免两份真相）。schema 层只校验类型，结构与 `servers.open-design` 条目的判定归 PasteParser（1.7 之后）。
- **改 `packages/dsh-open-design-mcp/src/index.ts`**：加且仅加一行 `export { Config } from './behaviors/config.ts'`（原样再导出，无别名、非裸 `export *`、不内联 schema），并把头部注释的「已落位」清单补上这一项。`apply` 仍是 1.2 的占位空实现（装配归 3.1）。
- **新增 `packages/dsh-open-design-mcp/tests/behaviors/config.spec.ts`**：12 个断言，四组——字段面（键集恰两键、两字段都带 `.default(...)`）、默认值（`meta.default` 与实取两条路：`enabled=false`、`rawConfig=''`，含显式值 round-trip 与类型拒绝）、volatile 语义（逐键 `Config.dict.<k>.meta.volatile === true`，附「未标 volatile 的对照 schema 上同一断言不成立」的判别力自证，以及两字段都按 volatile 引用输出）、包根再导出（`ConfigFromRoot` 与 `Config` 为**同一实例**，`toBe` 而非结构相等）。
- **`vitest.config.ts` 未改动**：已满足票面第 3 条——只声明 `stubs: ['ui-primitives', 'dsh-host-webserver']` 与 `tests/stubs/` 落点（路径约定在 `scripts/lib/vitest.base.ts` 的 `stubPath()` 里，配置侧无需另写），未引入 jsdom（jsdom 冒烟随 3.4）。**未建 `tests/stubs/*.ts` 空替身**：当前无用例引用那两个 specifier，建空文件属占位，替身随首个真正引用它的票据落地（工厂注释同口径：「未引用时不参与解析」）。

未触碰：`tasks.md`、README、`docs/limits/`、client 组件、1.2/1.3 的既有改动；未提交。

## 证据明细

### RED（实现之前）

命令：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → **RC=1**

```
FAIL  tests/behaviors/config.spec.ts
Error: Cannot find module '../../src/behaviors/config.ts' imported from
  .../packages/dsh-open-design-mcp/tests/behaviors/config.spec.ts
 Test Files  1 failed | 1 passed (2)
      Tests  3 passed (3)
```

（`tests/version.spec.ts` 的 3 条仍绿，失败只来自新 spec 对未落地的 `behaviors/config.ts` 的依赖。）日志：`logs/impl-1.5-red-test.log`。

### GREEN

| 命令 | RC | 关键输出 |
|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | `tests/behaviors/config.spec.ts (12 tests)`、`tests/version.spec.ts (3 tests)`，`Test Files 2 passed / Tests 15 passed` |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | `tsc --noEmit` 无输出 |
| `pnpm check:repo` | 1 | `grep -c 'R-1-HS-CFG-1'` = **0**；仅命中 `packages/dsh-open-design-mcp/README.md: R-2-CM-PKG-2: 缺少必备文件` 与 `docs/limits/open-design-mcp.md: R-2-CM-PKG-6: 缺少已知限制文档` |
| `oxlint --deny-warnings packages/dsh-open-design-mcp` | 0 | 无输出 |
| `oxfmt --check packages/dsh-open-design-mcp` | 0 | `All matched files use the correct format.`（首轮 check 报新 spec 未格式化，`oxfmt` 落盘后复跑为 0；格式化后 test 与 typecheck 已重跑，见 `logs/impl-1.5-test-final.log`） |

`check:repo` 里 `R-1-HS-CFG-1` 的六类判据（落点 / 纯度 / 转出残留 / 内联 / 导出形态 / 导出形态存在性）逐类零命中：schema 落在 `src/behaviors/config.ts`（唯一含 `z.object(` 的文件）、`src/shared/**` 下本票未新增文件故无 schemastery 边、`src/index.ts` 既无 `z.object(` 也无 `schemastery` 字面、`Config` 值导出无 `as` 别名且来源正是 `./behaviors/config.ts`、非 `export *` 也非纯类型导出。

### 验收标准对照（tasks.md 1.5）

1. 「定义 `enabled`（默认 `false`）与 `rawConfig`（默认空串），两个字段都标 `.default(...).volatile()`」→ `src/behaviors/config.ts:35-36`；由 spec「默认值」组与「volatile 语义」组逐键钉住。
2. 「`src/index.ts` 原样再导出 `Config`」→ `src/index.ts:20`；由 spec「包根原样再导出」的实例恒等断言钉住。
3. 「`vitest.config.ts` 只声明 stubs 名单与 `tests/stubs/` 落点，jsdom 冒烟不落本票」→ 文件现状即此形态，本票未改动。
4. 「node 环境的 schema 单测落在 `tests/behaviors/` 并跑通；`pnpm check:repo` 中 `R-1-HS-CFG-1` 零命中」→ 15 测试全绿（`environment: 'node'` 由共享工厂固定），CFG-1 零命中。

### 需求 1.4 与 design.md ConfigSchema 的落点说明

需求 1.4「保存后重启仍被使用」在本票的可观察面是**配置字段可被设置面写入并持久生效**：两个字段都标 `.volatile()`，故宿主 `isVolatilePath` 投影会把它们放进设置表单（漏标则 `SettingsForms.write` 抛 `has no volatile fields`，配置根本写不进去）。写入只派发 `loader/volatile-update`、`apply` 不重跑——生效依赖 PluginEntry 订阅该事件并按新值重放注册，归 3.1；落盘归 `configEditor`（design.md「实现说明」）。本票不含该订阅，属设计预期。

### 自审

- 改动文件内 `TODO` / `FIXME` / `TBD` 零残留（`grep -rnE` RC=1）。
- 无 mock / 桩 / 占位实现；测试断言的是 schema 的真实行为（volatile 标记经 `meta` 读取而非 `toJSON()` 的可传输面）。
- 运行时绑定真实：`import z from '@deepseek-ai/schemastery'` 与 `import { Config } from '../../src/behaviors/config.ts'` 均为值导入，spec 里 `ConfigFromRoot` 也是值导入（`toBe` 恒等即证两者同一实例）。
- 未引入新的运行时敏感依赖或打包假设：`@deepseek-ai/schemastery` 已在 1.2 的 `dependencies` 里。

### CONCERNS

1. `pnpm check:repo` 整体 RC=1，命中 `R-2-CM-PKG-2`（本包 README 缺失）与 `R-2-CM-PKG-6`（`docs/limits/open-design-mcp.md` 缺失）。按票面属 1.8 承接，本票未补。
2. `tests/stubs/` 目录本票未创建（理由见变更摘要第 4 条）。若评审要求「目录先落位」，需明确替身文件内容——空文件会让 `vitest.base.ts` 的 alias 指向一个无导出的模块，反而在首个引用方落地前制造一次假绿。
