---
STATUS: DONE
TASK: 3
RC: 1
EVIDENCE: task-back/review-3.md
---

## 变更摘要

- VERDICT：APPROVED。边界内：改动只有 `scripts/lib/src-scan.mjs`、`docs/standards/2-common-插件包骨架.md`（`R-2-CM-PKG-7` 两行）、`docs/门禁规范.md`（§1 `R-2-CM-PKG-` 行）与 `task-back/impl-3.md`；`packages/**`、`scripts/check-repo.mjs`、条款编号均未动。
- 需求 3.1 实测：注入 `route('/probe', handler)` 后 `countActionDefinitions('routes')` 由 1 → 2，`pnpm check:repo faces` 命中一条「单个动作文件出现 2 个动作定义」；还原后 RC=0、零命中。
- 需求 3.2 实测（非注释承诺）：`[{ path: '/probe', handler }]` 与 `route('/probe', handler)` 同文件并存 → 计数 1；对象形态 `return { path: '/a', handler }` 与 `route('/a', h)` 并存 → 计数 1。
- 需求 3.3 结构性成立：判定面仍由 `checkActionFaceFiles()` 经 `ACTION_FACE_DIRS` + `actionFiles()` 限定在 `src/{tools,commands,routes}` 的动作文件，非路由目录里的 `route('/x', h)` 不进 `countActionDefinitions('routes')`；实参无路径字面量（`register(handler)`）读数 0。
- 需求 3.4 实测：25 个路由动作文件（7 包）按 HEAD 版与新实现逐文件比对，`diff(old vs cur)=0`；24 条各 1、`dsh-git-worktree/src/routes/manage.ts` 为 0（基线同值，见发现 2）。faces 段 RC=0、零新增条目。
- RED 不采信日志：用 `git show HEAD:scripts/lib/src-scan.mjs` 独立复跑，旧版对注入文本读 1（未命中）、新版读 2（命中），RED 成立且与 `impl-3.log` §1 一致。
- 基线：`pnpm check:repo` 全段 RC=1，唯一红点 `R-1-CM-RT-14`（非本任务引入）；`check:standards` RC=0、`lint` RC=0、`oxfmt --check` RC=0。
- 无 `TBD/TODO/FIXME/HACK/XXX`、无密钥模式；新增三支均有调用点，无死代码。
- 发现三条均非阻断：同路径同形态被去重（旧 2 → 新 1）、`manage.ts` 0 读数、第三支无工厂名白名单（见证据明细）。

## 证据明细

`git status --porcelain`：`M scripts/lib/src-scan.mjs`、`M docs/standards/2-common-插件包骨架.md`、`M docs/门禁规范.md`、`?? .kiro/specs/20261206-gate-parity/task-back/impl-3.md`；`git diff --stat` 3 文件 165+/10-，全部在边界内。

需求 3.1 / 负例复验（自跑，未采信报告）：`python3` 在 `packages/dsh-cost-panel/src/routes/refresh.ts` 的 `return { kind: 'exact', path: PATH_REFRESH, handler }` 前插 `  route('/probe', handler)` → `pnpm check:repo faces` RC=1，命中恰好 1 条 `packages/dsh-cost-panel/src/routes/refresh.ts: R-2-CM-PKG-7: 单个动作文件出现 2 个动作定义，一文件至多一个动作`；`git checkout --` 还原后 `git status --porcelain packages/` 空、faces RC=0。

需求 3.2 / 3.3 / 边界微测（直接调 `countActionDefinitions('routes', …)`，新旧两版并跑）：
- `array+call 同路径` = 1（需求 3.2 成立；旧版也为 1，因两形态原本各计一次 → 故对「同路径对象 + 同路径调用」再测：`return { path: '/a', handler }` + `route('/a', h)` = 1，旧版 2，去重确实生效）；
- `register(handler)` = 0（需求 3.3 成立）；`const x = '/a'` = 0；`// route('/a', h)` = 0；`if (p === '/a')` = 0；`url.split('/')` = 0；`route('/a')` + `route('/b')` = 2；
- 边界：`rg -n "countActionDefinitions"` 仅 `scripts/lib/src-scan.mjs` 定义与 `scripts/check-repo.mjs:1760` 调用，调用处 `face` 来自 `ACTION_FACE_DIRS`（`tools` / `commands` / `routes`），非路由目录文件不会走 `routes` 分支。

需求 3.4（逐文件计数，HEAD 版 vs 工作区版）：`files=25 diff(old vs cur)=0 zeroFiles=1`，唯一 0 读数为 `packages/dsh-git-worktree/src/routes/manage.ts`。7 包分布：`dsh-cost-panel` 7、`dsh-figma-mcp` 2、`dsh-git-worktree` 7、`dsh-open-design-mcp` 3、`dsh-open-in-editor` 3、`dsh-prompt-hub` 2、`dsh-session-notification` 1。

RED 独立复跑：`git show HEAD:scripts/lib/src-scan.mjs` 落到 `/tmp/sc-old.mjs`（import 改绝对路径）后与工作区版并跑注入文本 → `old(base)=1 old(inj)=1 cur(base)=1 cur(inj)=2`，即实现前该形态零命中、实现后命中，与日志 §1 一致。

门禁读数：`pnpm check:repo faces` RC=0（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）；`pnpm check:repo` RC=1（唯一 `R-1-CM-RT-14`，过滤后无其它 `R-…` 行）；`pnpm check:standards` RC=0（19 族 / 143 条 / 31 条登记）；`pnpm lint` RC=0；`npx oxfmt --check scripts/lib/src-scan.mjs` RC=0。

发现（三条，均不构成阻断）：
1. Suggestion — 去重键取路径值后，**同一形态内同路径**的两条定义被折叠：`[{ path: '/a', handler }, { path: '/a', handler }]` 旧版读数 2、新版 1；两条 `return { path: '/a', handler }` 同样 2 → 1。当前仓无此形态，且「三支按路径值去重」是任务原文，故不要求改；若去重本意只在「跨数组 / 工厂调用」之间，需在条款或任务原文收紧口径，否则该形态的既有违规从「命中」退化为「静默通过」。
2. FYI — `manage.ts` 读数为 0（`path` 与 `handler` 之间夹行注释，`directKeys()` 不剥注释故漏读 `handler`），属既有口径、本任务前后同值，实现者已在 `impl-3.md` 证据明细披露；因此任务卡的「7 包路由计数与清单条数一致」实际是 24/25 一致，而非全部。该文件的修法在 `directKeys()`，属本任务 `_Boundary_` 之外。
3. Suggestion — 第三支不按工厂名白名单，`routes` 动作文件里任何带 `/` 起首字面量实参的调用都会计一条（如未来在路由文件里写 `fetch('/api/x')` 将使读数变 2 并红）。当前仓零命中（faces RC=0），且需求 3.1 的措辞即「路径作为实参的字符串字面量」，属按条款实现。

未覆盖项：`scripts/lib/src-scan.mjs` 无单测（仓内 `scripts/**` 无测试面），本任务的行为证据只能走门禁 + 合成文本，与既有规则面做法一致。
