RC=0 ｜ 失败清单=无（0 项）

STATUS: PASS
TASK: 6.1（冒烟前全仓构建 + 客户端平台模块外置检查；产物留给 6.2）
COMMAND: `pnpm -r --workspace-concurrency=2 build`（Node v24.22.3 / pnpm 12.18.0）
RAW_LOG: `task-back/verify-build.log`（145 行 / 14,499 B，`.log` 不跟踪）
BASE: `d724623`，工作区无被跟踪改动（`git status --porcelain` 空）

## 构建结论（需求 5.3）

一次命令跑通，8 个带 `build` 脚本的插件包全部 `Done`，零 error / 零 warn（log 全文关键词命中数为 0）。

| 包 | build 脚本 | 客户端半区 `dsh.client` | `lib/index.js` | `lib/client.js` | `Done` 行 |
| --- | --- | --- | --- | --- | --- |
| dsh-cost-panel | 有 | 有 | 有 | 有 | 38 |
| dsh-figma-mcp | 有 | 有 | 有 | 有（含 `verify-skill-bundle` 通过，19 行） | 20 |
| dsh-git-worktree | 有 | 有 | 有 | 有 | 56 |
| dsh-open-design-mcp | 有 | 有 | 有 | 有 | 74 |
| dsh-open-in-editor | 有 | 有 | 有 | 有 | 110 |
| dsh-prompt-hub | 有 | 有 | 有 | 有 | 101 |
| dsh-session-notification | 有 | 有 | 有 | 有 | 145 |
| dsh-ui-plus | 有 | 有 | 有 | 有 | 128 |
| dsh-plugin-shared | 无 | 无 | — | — | — |

9 包口径说明：`dsh-plugin-shared` 是源码型共享包（无 `dsh.client` 半区、无 `build` 脚本），升级前后一致
（基线 `c5346f38` 的 `packages/dsh-plugin-shared/package.json` 的 `scripts` 仅 `typecheck` / `test`），
属既有形态而非本次迁移遗漏。故 `pnpm -r build` 实际覆盖 8 个插件包，8/8 全绿；
插件包产物齐全且与 `dsh.client.inject` 声明一致（有客户端半区的包都有 `lib/client.js`，无半区的包不产出）。

## 产物清单（`packages/*/lib`）

8 个插件包均为同一形态：`index.js`（宿主半区）、`client.js` + `client.js.map`（客户端半区）、`types/`（类型声明，
各包 `types/index.d.ts` 齐备，含 client / host / shared 子目录合计 51 个 `index.d.ts`）。

| 包 | client.js | client.js.map | index.js |
| --- | --- | --- | --- |
| dsh-cost-panel | 232,228 B | 411,970 B | 199,340 B |
| dsh-figma-mcp | 68,764 B | 126,414 B | 75,762 B |
| dsh-git-worktree | 172,603 B | 305,338 B | 95,630 B |
| dsh-open-design-mcp | 81,360 B | 160,217 B | 38,718 B |
| dsh-open-in-editor | 120,288 B | 222,544 B | 72,984 B |
| dsh-prompt-hub | 145,412 B | 274,716 B | 33,547 B |
| dsh-session-notification | 90,818 B | 172,574 B | 6,484 B |
| dsh-ui-plus | 52,231 B | 100,158 B | 781 B |

产物未清理，按任务约定留给 6.1 之后的冒烟（6.2）消费；`lib/` 被 `.gitignore` 覆盖（`git check-ignore` 命中），
本次未产生任何提交；构建未改动任何被跟踪文件，工作区新增只有本证据文件（未跟踪），`.log` 被 `.gitignore` 覆盖。

## 平台模块外置检查（需求 5.3 后段）

- **平台表**：`packages/dsh-plugin-shared/tsdown-base.ts` 的 `PLATFORM_MODULES` 共 11 项
  （react、react/jsx-runtime、react-dom、react-dom/client、@deepseek-ai/cordis、zod、@tanstack/react-virtual、
  @deepseek-ai/dsh-client-store、@deepseek-ai/dsh-client-ui-slots、@deepseek-ai/dsh-client-ui-primitives、
  @deepseek-ai/dsh-client-ui-dockkit），与 5.3 记录的 0.3.0-rc.1 宿主表一致；`CLIENT_EXTERNALS` 直接取该表，
  `neverBundle` 同表，另有纯度门对表外 `@deepseek-ai/` import 直接 throw。
- **外部 specifier 与表比对**：对 8 个 `lib/client.js` 抽取全部 `require(...)` / `from "..."` 的非相对 specifier，
  并集为 `react`、`react/jsx-runtime`、`react-dom`、`react-dom/client`、`@deepseek-ai/dsh-client-ui-primitives`，
  **全部在平台表内，表外外部依赖 0 项**（逐包 `extra=[]`）。表内未使用项（cordis、zod、client-store、dockkit、
  react-virtual、ui-slots）在本批客户端代码中没有平台模块引用，非外置遗漏。
- **React 未内联**：8 个 `client.js` 中 `ReactCurrentDispatcher` / `ReactCurrentOwner` / `__CLIENT_INTERNALS` /
  `react.production` / `react-dom.development` / `Invalid hook call` 全部 0 命中；React 只以外部 `require` 出现
  （每包至少 `require("react")` 与 `require("react/jsx-runtime")`，用到 ReactDOM 的包另有对应 require）。
- **其余平台模块未内联**：`ZodError` / `ZodType`、`useVirtualizer` / `virtual-core`、`dockkit`、
  `dsh-client-ui-slots`、`dsh-client-store` 在 8 个 `client.js` 中均 0 命中。

结论：客户端产物保持宿主平台模块外置，不内联 React 等平台模块。

## 范围说明

本任务只做构建与验证：未跑 `pnpm install` / `check:pkg`，未改任何源码、`package.json`、锁文件或 `tasks.md`。
唯一的既有问题说明（非本次失败）：`dsh-plugin-shared` 无 `build` 脚本，见上文 9 包口径。

0
