---
STATUS: DONE
TASK: 3
RC: 0
EVIDENCE: task-back/impl-3.log
---

## 变更摘要

- `scripts/lib/src-scan.mjs`：`countActionDefinitions('routes')` 新增第三支——扫调用，实参里出现以 `/` 起首的路径字面量即计一条（`PATH_LITERAL_IN_CALL` + `callPathLiterals()` + `isCallHead()`：不按函数名白名单认，只认落在调用实参区间内）；三支共用一把「路径值」钥匙（`directPathValue()`），同一路由在清单数组、`path` + `handler` 对象与工厂调用里各出现一次只计一次，路径值取不到时退回对象下标计（计数只增不减）；模块头与 routes 分支注释就地改写为三形态口径。
- `docs/standards/2-common-插件包骨架.md`：`R-2-CM-PKG-7` 的 `**判定方式**` 行把「`routes` 数两种形态」改写为三种形态 + 按路径值去重口径；`**负例复验**` 行追加本例读数（工厂调用命中计数 2、数组 + 工厂同路径仍 2、无路径字面量的调用零命中）。
- `docs/门禁规范.md` §1 的 `R-2-CM-PKG-` 行：承载描述补「`R-2-CM-PKG-7` 的动作定义计数含三个路由形态（含位置参数式工厂调用的路径实参）并按路径值去重」。
- 可观察完成：7 包 24 个路由动作文件读数与基线逐文件一致（全仓零新增条目，`pnpm check:repo faces` RC=0）；负例恰好命中一条、读数 2。

## 证据明细

- RED：实现前在 `packages/dsh-cost-panel/src/routes/refresh.ts` 加 `route('/probe', handler)` → `pnpm check:repo faces` RC=0、零命中（位置参数式工厂调用当时不进判定面）。
- GREEN：落地后还原该行 → RC=0、零命中；再落同一行 → RC=1、恰好一条 `单个动作文件出现 2 个动作定义`。
- 需求 3.2：同文件再加 `[{ path: '/probe', handler }]` 与 `route('/probe', handler)` 各一条 → 读数仍为 2（按路径值去重，不双计）。
- 需求 3.3：只加 `register(handler)`（实参里没有路径字面量）→ RC=0，不进判定面、不产生条目。
- 需求 3.4：实现前后逐文件路由计数一致（24 文件各 1，`dsh-git-worktree/src/routes/manage.ts` 基线即为 0）；`faces` 段零条目。
- `pnpm check:repo` 全段：RC=1，唯一失败为既有基线 `R-1-CM-RT-14`（`BRIDGE_VERSION` 误判，非本任务引入），无其它新增红。
- 口径微测（合成文本 11 例，见日志 §11）：数组 / 对象 / 工厂调用各 1 条；同路径数组 + 工厂去重后 1 条；无路径字面量的调用、非调用处字面量、注释内字面量、`if` 括号内比较操作数、模板插值、单独 `/` 均 0 条；两个不同路径 2 条。
- `pnpm check:standards`：RC=0（19 族 / 143 条 / 31 条规则登记）；`pnpm lint` RC=0、零 warning；`npx oxfmt --check scripts/lib/src-scan.mjs` RC=0。
- 命令原始输出：`task-back/impl-3.log`。
- 说明（基线同值、非本任务引入）：`packages/dsh-git-worktree/src/routes/manage.ts` 的读数为 0——其 `path` 与 `handler` 之间夹行注释，`directKeys()` 不剥注释故漏读 `handler`；该文件在任务前后读数相同，本任务未改这条既有口径。
