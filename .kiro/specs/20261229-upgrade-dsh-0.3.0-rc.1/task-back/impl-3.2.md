# impl-3.2 回执 — 迁移共享包 React 19 JSX 类型并清理旧 API

- 任务：3.2（自主模式实现者；未改 `tasks.md`、未建提交、未越界）
- 结果：READY_FOR_REVIEW
- 改动文件：`packages/dsh-plugin-shared` 下 8 个源码/测试文件，各 +1 行导入（合计 8 行新增、0 行删除）
- 日志：`.kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1/task-back/impl-3.2.log`

## Task Brief（据 requirements 2.1 / 2.3 与 design 的 ClientRuntimeSurface、Modified Files）

- 验收标准：共享包内所有使用全局 `JSX.Element` 的文件都改由显式 `import type { JSX } from 'react'` 提供该命名空间；
  `JSX.Element` 写法本身不改；源码与测试不再出现 React 19 已移除的 API/类型（`ReactDOM.render`、
  `findDOMNode`、`unmountComponentAtNode`、`react-dom/test-utils`、函数组件 `defaultProps`、全局 `JSX.Element`）；
  共享包类型检查与测试通过。
- 完成定义：8 个文件的导入区各增补一行 `import type { JSX } from 'react'`；不改 `lib/` 生成物、不改槽位文件与构建配置。
- 设计约束：只增补导入、保留 `JSX.Element` 原写法（design「Client / ClientRuntimeSurface」：47 文件 / 153 处口径，
  本任务只承担共享包 8 文件 / 33 处）；`ui-primitives` 仍按包根名做运行时值导入（本次未触碰任何值导入）。
- 验证方式：`pnpm -C packages/dsh-plugin-shared typecheck`（RED → GREEN）、
  `pnpm -C packages/dsh-plugin-shared exec vitest run --maxWorkers=1`、旧 API 扫描、导入覆盖比对、改动文件的 oxlint / oxfmt。

## 实现

| 文件 | 增补行 | 原 `JSX.Element` 处数 |
| --- | --- | --- |
| `src/client/components/base/select.tsx` | 7 | 1 |
| `src/client/components/base/setting-row.tsx` | 7 | 1 |
| `src/client/components/settings/action-row.tsx` | 8 | 6 |
| `src/client/components/settings/settings-field-row.tsx` | 8 | 9 |
| `src/client/components/settings/settings-reset-button.tsx` | 8 | 1 |
| `tests/stubs/ui-primitives.ts` | 2 | 9 |
| `tests/client/components/settings/plugin-config-page.spec.tsx` | 7 | 4 |
| `tests/client/behaviors/plugins-config-slot.spec.ts` | 3 | 2 |

新行一律紧跟在各文件既有的 `react` 导入行之后，形态为 `import type { JSX } from 'react'`；类型导入经类型擦除，
不改变任何模块的运行时导入图（值导入 `useState` / `createElement` / `createRoot` / `renderToStaticMarkup` 原样保留）。
`git diff --stat`：8 files changed, 8 insertions(+), 0 deletions(-)。

## 旧 API / 旧类型扫描（清理项）

扫描范围 `packages/dsh-plugin-shared/src` 与 `packages/dsh-plugin-shared/tests`，模式
`ReactDOM|findDOMNode|unmountComponentAtNode|react-dom/test-utils|defaultProps|React.JSX` → **0 命中**
（改前改后同为 0：共享包本就不含这些用法，本任务在该面无改动，无需删除任何代码）。

全局 `JSX` 归属核对（两侧清单逐项相同，8 = 8）：

- 引用 `JSX.` 的文件：上述 8 个文件（共 33 处，与 RED 阶段 33 × TS2503 一一对应）；
- 含显式 `import type { JSX } from 'react'` 的文件：同一 8 个文件。
- `tsconfig.base.json` 仍为 `"jsx": "react-jsx"`，未依赖、也不再存在对全局 `JSX` 命名空间的隐式依赖。

## 验证证据

- RED（改前）`pnpm -C packages/dsh-plugin-shared typecheck` → **RC=2**，`TS2503 Cannot find namespace 'JSX'` **33 处**，
  覆盖 `src/client/**/*.tsx` 与 `tests/**`，例如
  `tests/stubs/ui-primitives.ts(264,61): error TS2503: Cannot find namespace 'JSX'.`
- GREEN（改后）同一命令 → **RC=0**，`tsc --noEmit` 无诊断（共享包类型零错误）。
- 测试：`pnpm -C packages/dsh-plugin-shared exec vitest run --maxWorkers=1`
  → 改前 **RC=0 / 22 files / 323 tests passed**，改后 **RC=0 / 22 files / 323 tests passed**（无回归、无新增失败）。
- 改动文件门禁：`oxlint --config .oxlintrc.json --format=unix --deny-warnings <8 files>` → RC=0；
  `oxfmt --check <8 files>` → RC=0（导入行未触发布局改动）。

## CONCERNS

1. 本任务的 RED 证据只能来自**类型检查**：`vitest` 侧走 esbuild 转译、不做类型检查，故 33 × TS2503 在改前不会让测试变红
   （改前 323 用例已全绿）。这不影响验收判据（类型迁移任务以 typecheck 为红绿信号），但评审时不应把「改前测试绿」读成
   「测试先行」。行为面无变化——本次仅增删类型导入，未触及任何断言或运行时路径。
2. 需求 2.1 的「9 个包类型检查通过」只在共享包范围内满足；其余 8 包的 `JSX.Element`（design 口径 47 文件 / 153 处减去本包的
   8 文件 / 33 处）由任务 4.1–4.5 承接，本任务未触碰，也未在那些包内跑任何命令。
3. 共享包内 `SETTINGS_PLUGIN_ITEM_SLOT` 等旧槽位导出与其测试断言按派发约束原样保留（任务 5.2 承接），
   本次未修改 `slot-names.ts` / `settings-slot.ts` / `src/client/index.ts`，也未改 `tsdown-base.ts`。
4. 未跑 `pnpm check:all` 与任何 `pnpm install` / `check:pkg`（避免改写锁文件与越界全仓门禁）；改动文件的 oxlint / oxfmt
   已单独验过。共享包构建（`tsdown`）未跑：本任务只动类型导入，不涉及构建产物与平台表（3.1 已验）。
