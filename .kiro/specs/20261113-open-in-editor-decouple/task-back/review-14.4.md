---
STATUS: APPROVED
TASK: 14.4
RC: 0
EVIDENCE: task-back/review-14.4.md（本文件）｜/tmp/rv14-probe.log、/tmp/rv14-checks.log、/tmp/rv14-catalog.log、/tmp/rv14-chain.log、/tmp/rv14-env.log｜task-back/terminal-rows.md、task-back/impl-14.4.log
---

## 变更摘要

- 边界 WITHIN：`git status --porcelain` 只有两处未跟踪 `impl-14.4.md`、`terminal-rows.md`（均在 `task-back/`），`git diff --stat` 为空、tracked 改动 0；HEAD `9f57a1e1` 与证据声明一致；生产代码 / 测试 / 名册 / `tasks.md` 零改动；`/tmp/probe-14-4` 已无残留。本评审另落 `review-14.4.md` 一份。
- 真实性 PASS：按证据记录的入口独立重写 `/tmp/rv14/probe.ts`（只桩 `ctx.subprocess.resolveExecutable` → 真实 `/usr/bin/which`，`makeEditorRuntime` / `visibleEditorIds` / `resolveVisibleEditors` 均为仓库真代码）并复跑 RC=0，输出与 `impl-14.4.log` 逐项相同：已装 4 项（`finder` / `vscode` / `ghostty` / `terminal`，`resolved` 路径全同）→ 可见 3 项（`finder` → `vscode` → `ghostty`）、`current = finder`、`含 ghostty: true` / `含 terminal: false` / `可见列表为空: false`，终端族命中 `["ghostty"]`。
- 推理 PASS（当前 HEAD 源码复核）：`visible-editors.ts:56-65` 的 `terminalHit && id === TERMINAL_ROW_ID` 条件剔除 + `EDITOR_ORDER` 过滤；`builtin-editors.ts:43` 在 qoder 未装时原样返回，故行序 = 名册序 `finder(0) < vscode(4) < ghostty(25)`；`defaultEditorId` 在记忆为 `null` 时取首个 `finder`。装了 `terminal` 与 `ghostty` 时泛化行确实被移除，符合需求 1.8。
- 宿主事实核对一致：`node v24.22.2`、`xcode-select -p` = `/Library/Developer/CommandLineTools`（不以 `.app` 结尾 → xcode 行不出现）、`Finder.app` / `Visual Studio Code.app` / `Ghostty.app` / `Terminal.app` 四个 bundle 均存在、`Qoder.app` 与 `Warp.app` 均不存在；名册 35 项、`macApp` 28 + `macDeveloper` 1 + 未声明 6 = 35，与证据「6 项退回可执行解析」口径吻合。
- 缺项登记 PASS：需求 1.9 正向分支（无终端族命中 → 保留泛化行）本机不可复现，证据按实测记缺项、未改判定口径，与 `tasks.md:384`（12.7 惯例「证据按实测记缺项，不改判定口径凑数」）同口径；1.9 另有单测落点 `tests/client/components/menu/visible-editors.spec.ts:44` / `:50`，该文件 15 用例在基线日志内全过。
- 基线证据：`impl-14.4.log` 含完整 vitest 输出 `Test Files 28 passed (28)` / `Tests 504 passed (504)` / RC=0；HEAD 未变且零代码改动 → 按 `kiro-heaven-custom`「读落盘证据、无改动不重跑」判为新鲜，本评审未重复跑全量。
- Suggestion（非阻塞，见下）：单 CPU 参数形式未生效；证据表「名册顺序」列编号实为已装列表下标。

## 证据明细

1. 探测器入口与桩边界（`terminal-rows.md:16-19`）逐条对源：`makeEditorRuntime(ctx, internals)`（`editors.ts:165`）、`detect()` 实为 `:240-251`、`resolveTarget` `:214-228`、`appSourceOf` `:193-207`，行号全部命中；`platform` 取 `process.platform`（`:169`）、存在判定取 `node:fs existsSync`（`:102-108`）、开发者目录取 `execFileSync('xcode-select')`（`:111-119`）——因此把 `ctx` 收窄到 `{ subprocess: { resolveExecutable } }` 足以跑通探测，桩边界与证据声明一致。
2. 生产链路行号：`src/routes/editors.ts:51` = `editors = await deps.editorRuntime.detect()`（try/catch → 空表 fail-open，`:48-55`）；`src/client/components/menu/editors-api.ts:65` = `export function listInstalledEditors`。证据串的探测 → 路由 → API → 结算四段均存在。
3. 独立复跑（`/tmp/rv14-probe.log`，RC=0）：
   ```
   ### platform: darwin | installed: 4
     [0] finder   /System/Library/CoreServices/Finder.app/Contents/MacOS/Finder
     [1] vscode   /Applications/Visual Studio Code.app/Contents/MacOS/Electron
     [2] ghostty  /Applications/Ghostty.app/Contents/MacOS/ghostty
     [3] terminal /System/Applications/Utilities/Terminal.app/Contents/MacOS/Terminal
   ### visible: 3 ["finder","vscode","ghostty"]
   ### current: finder
   ### terminal-family installed: ["ghostty"]
   ### has ghostty: true | has terminal: false | empty: false
   ```
   → 与 `impl-14.4.log:6-20` 一致；结论（1.8 两条、1.9 记缺项、空态未触发）成立。脚本用后删除，仓库无残留。
4. 机械门：`TBD|TODO|FIXME|HACK|XXX` 两文件 0 命中；`api_key|token|secret|password` 0 命中；`git status --porcelain` 仅 2 条未跟踪文档；`git diff --stat` 空。
5. 需求对位：`requirements.md:28`（1.8 终端族各自成行 + 有命中时不显示泛化行）由复跑直接成立；`requirements.md:29`（1.9）正向分支记缺项，守护在 `visible-editors.spec.ts:44,50`；`tasks.md:317-324` 的三项可观察完成（证据文件存在、逐行给已装集合 → 可见列表 → 结论）在 `terminal-rows.md:21-51` 齐备。
6. 设计一致性：`design.md:561-582`（AppRoster 唯一持有终端条件剔除判据）与 `visible-editors.ts:56-65` 一致，证据未把判据安到渲染层。
7. FINDINGS：
   - Suggestion：`impl-14.4.log:23-25` 的 `$ vitest run -- --maxWorkers=1` 显示该参数落在 `--` 之后，日志仍是全量 28 文件全跑，单 CPU 限额实际未生效；后续基线宜写成 `vitest run --maxWorkers=1` 的等价形态。
   - Suggestion：`terminal-rows.md:25-30` 表头写「名册顺序」，但 `#` 列 0–3 是已装列表下标（`vscode` 在名册实际位 4）；建议改「已装列表序」以免与名册位次混淆。
