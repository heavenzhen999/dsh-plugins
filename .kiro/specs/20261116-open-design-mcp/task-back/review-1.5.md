---
VERDICT: APPROVED
TASK: 1.5 落配置 schema（node 侧单测）
RC: 0
EVIDENCE: task-back/review-1.5.md
---

## 发现明细

1. **[Suggestion]** `src/index.ts` 的改动除票面允许的那一行 `export { Config } from './behaviors/config.ts'` 外，还就地改写了文件头注释 `src/index.ts:1-13`（把「本票（1.2）只建立骨架」改为「已落位：… 1.5 的产物」）。票面 _Boundary_ 写的是「仅 src/index.ts 的 Config 再导出一行」，字面上注释改动超出该一行。判为 Suggestion 而非越界驳回的理由：注释与导出承载同一事实（schema 已落位），不改变行为、不引入耦合，且符合本仓「就地改写、不让新旧说法并存」的约定；1.2 原有的「后续票据按序补齐」信息未被删除。若后续票据要求严格的逐行边界，可将注释更新并入 3.1。
2. **[Suggestion]** `impl-1.5.md` 首段 `RC:` 值写成 `0（票内三道 RC 门禁全绿…）`，非纯数字。本仓覆盖层要求父控制器先读该段判 `STATUS`/`RC` 放行，虽仍能识别为 0，但建议后续回执把 RC 收敛为纯数字、明细移入正文，避免机械解析歧义。
3. **[FYI]** `tests/stubs/` 目录本票未创建，`tests/stubs/ui-primitives.ts` 与 `tests/stubs/dsh-host-webserver.ts` 均不存在。核实 `scripts/lib/vitest.base.ts:54-72`：替身仅作为 `resolve.alias` 映射产出，未引用时不会参与解析，故当前不建空替身不影响任何用例；建空文件反而会让首个引用方拿到无导出模块。票面第 3 条要求的是「`vitest.config.ts` 只声明 stubs 名单与落点」，该形态已由 1.2 落地（`vitest.config.ts:5-8`，`stubs: ['ui-primitives', 'dsh-host-webserver']`，落点由工厂 `stubPath()` 派生为 `tests/stubs/`），且 jsdom 冒烟明确不在本票。判为可接受的后续承接。
4. **[FYI]** `impl-1.5.md`「需求 1.4 与 design 的落点说明」把 `.volatile()` 的可写性与「重启后仍被使用」的持久化并提。二者的承载不同：volatile 只决定设置表单投影与 `loader/volatile-update` 写入通道，落盘归 `configEditor`、生效归 3.1 的事件订阅（design.md:369-372 已明确）。本票只交付 schema 面，不影响判定，但表述宜区分「可写」与「已持久化」。

## 逐条核实

### 1. `src/behaviors/config.ts` 字段与形态

- `packages/dsh-open-design-mcp/src/behaviors/config.ts:34-37`：`export const Config = z.object({ enabled: z.boolean().default(false).volatile(), rawConfig: z.string().default('').volatile() })`。
- 两字段**都**带 `.default(...)` 与 `.volatile()`，顺序均为 `.default(x).volatile()`（volatile-defined 形态，产出非 undefined 的 `Volatile<T>`），与 design.md:357 及 372 的「两个字段都是 `.volatile()`」逐字一致。
- 默认值：`enabled` 为 `false`（布尔字面量）、`rawConfig` 为 `''`（空串），与 tasks.md:45 一致。
- 无夹带字段：schema 恰两键，无多 server、无额外开关；未保存解析结果（design.md:358 的不变量）。
- 文件头注释记载的三条约束（进程侧面不得被 `src/client/**` 引用、loader 经包根读、语义校验归 PasteParser）与 design 的落点划分一致。

### 2. `src/index.ts` 的再导出形态（R-1-HS-CFG-1）

- `src/index.ts:20`：`export { Config } from './behaviors/config.ts'`，无 `as` 别名、非裸 `export *`、非纯类型导出、未内联 schema。
- 门禁判据实现逐条读过（`scripts/check-repo.mjs:198-273`、`configValueExports()` L306-332）：落点判 `z.object(`（跳过 `target` 与 `entry`）、纯度判 `src/shared/**` 的 schemastery import、转出残留判 `./defaults.ts`、内联判模块根出现 `z.object(` 或 `schemastery`、导出形态判 `Config` 值说明符的别名与来源、存在性判零值导出时是否 `export *` / `export type`。本实现命中全部合规分支；`src/index.ts` 注释里也无 `schemastery` 字面、无 `z.object(`。
- `apply` 仍为 1.2 的占位空实现（`src/index.ts:30`），本票未写装配——与 tasks.md:46「`apply` 由 3.1 写」一致。

### 3. 单测是否真能判别 volatile 语义

- `tests/behaviors/config.spec.ts:84-104` 逐键断言 `Config.dict.<k>.meta.volatile === true`，路径与仓内先例 `packages/dsh-figma-mcp/tests/behaviors/config.spec.ts:31-41` 同形（同一 `dict().meta` 读取面）。
- 判别力推演：去掉任一字段的 `.volatile()`，`meta.volatile` 变 `undefined`，该键断言红；且 L93-96 用 `z.boolean().default(false)` 的对照 schema 断言 `meta?.volatile === undefined`，实证「未标即 undefined」，故前述断言不是恒真壳。L98-103 另断言两字段 resolve 后是带 `.get()` 的 volatile 引用，去标后返回原始值、`.get` 不存在，同样红。
- 非 happy-path 壳：另有键集恰两键（L46-48）、默认值 `meta.default` 与实取双路（L58-70）、显式值 round-trip（含 `enabled: true` 不被默认值吞）、类型面拒绝 `enabled: 'yes'` / `rawConfig: 1`（L78-81）、包根与 behaviors 同一实例 `toBe`（L107-109）。`tests/stubs` 与本 spec 无引用关系。

### 4. RED 证据真实性

- `task-back/logs/impl-1.5-red-test.log:14-19`：`FAIL tests/behaviors/config.spec.ts`，`Error: Cannot find module '../../src/behaviors/config.ts'`，报错位置 `config.spec.ts:22:1`，同 run `tests/version.spec.ts (3 tests)` 绿，`Tests 3 passed (3)`、`Test Files 1 failed | 1 passed`。
- 时间顺序自洽（文件 mtime，11-18）：`impl-1.5-red-test.log` 11:49:09 < `src/behaviors/config.ts` 11:49:23 < `src/index.ts` 11:49:38 < `impl-1.5-green-test.log` 11:50:02 < `config.spec.ts` 最终落盘 11:50:29（oxfmt 格式化）< `impl-1.5-test-final.log` 11:50:40（15 passed）。
- RED 报的缺失模块名与后建文件路径逐字对得上（`src/behaviors/config.ts`）；RED 日志中 spec 的行号（22）与最终文件 `import { Config } from '../../src/behaviors/config.ts'`（L22）一致，格式化未改行号，故该 RED 属于本 spec 的真实首跑，而非事后补造。

### 5. `vitest.config.ts` 与票面第 3 条

- `packages/dsh-open-design-mcp/vitest.config.ts` 工作区无改动（`git status` 中为纯 staged `A`，无 `M`），内容为 `createPluginVitestConfig({ packageUrl, stubs: ['ui-primitives', 'dsh-host-webserver'] })`，未引入 jsdom、未另写 alias 路径——与 tasks.md:47 的「只声明 stubs 名单与落点」相符，`R-1-CM-RT-5`（须用共享工厂）亦满足。
- 替身文件缺失见发现 3，属可接受承接。

### 6. 实测命令（本次评审自行重跑）

| 命令 | RC | 关键输出 |
|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | `tests/behaviors/config.spec.ts (12 tests)`、`tests/version.spec.ts (3 tests)`、`Test Files 2 passed / Tests 15 passed` |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | `tsc --noEmit` 无输出 |
| `pnpm check:repo` | 1 | `CFG1_HITS=0`（`grep -c 'R-1-HS-CFG-1'`）；全量仅两条：`packages/dsh-open-design-mcp/README.md: R-2-CM-PKG-2: 缺少必备文件`、`docs/limits/open-design-mcp.md: R-2-CM-PKG-6: 缺少已知限制文档`——均为 1.8 承接项，与控制器口径一致 |
| `oxlint --deny-warnings --config .oxlintrc.json packages/dsh-open-design-mcp` | 0 | `Found 0 warnings and 0 errors`（8 files） |
| `oxfmt --check packages/dsh-open-design-mcp` | 0 | `All matched files use the correct format`（13 files） |
| `grep -rnE 'TODO\|FIXME\|TBD\|HACK\|XXX' src/ tests/` | 1 | 零命中 |

### 7. 越界与 1.2/1.3 回退

- 工作区全量 `git status --porcelain -uall` 只出现三类路径：`.kiro/specs/20261116-open-design-mcp/task-back/**`、`packages/dsh-open-design-mcp/**`、`pnpm-lock.yaml` + `pnpm-workspace.yaml`。`tasks.md`、`design/**`、根 `README.md`、`docs/limits/**`、`src/client/**` 零改动（`tasks.md` 仅为 1.2/1.3 的已暂存勾选，1.5 行仍为 `- [ ]`，本票未自行勾选）。
- 本票未提交改动面（unstaged + untracked）恰四项：`src/behaviors/config.ts`（新）、`tests/behaviors/config.spec.ts`（新）、`src/index.ts`（+1 导出行 + 注释改写）、`task-back/impl-1.5.md`（新）。
- 1.2/1.3 未被回退：`git diff -- src/index.ts` 相对暂存版本为纯增量（新增 `export { Config } …` 与注释重写，无删除 1.2 的 `name`/`apply`）；`package.json`、`version.ts`、`tests/version.spec.ts`、`cordis.patch.yml`、`tsconfig*.json`、`tsdown.config.ts`、`vitest.config.ts` 在 `git status` 中均无第二列改动。
- 未触碰 `src/shared/**`（1.7 的落点），未引入 client 面依赖。
