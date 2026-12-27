---
VERDICT: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.md
---

本文件绝对路径：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f24aa968/.kiro/specs/20261116-open-design-mcp/task-back/review-3.2.md`

任务：提供状态、测试与自动填充三条路由并在装配点挂载（`_Boundary: Routes, PluginEntry_`）。
第 2 轮（复评）。定义裁决：**A —— 按 `R-1-HS-ROUTE-2` 改路径，不动门店条款**。
评审基线（自查，不采信实现者自述）：`git status --porcelain -uall` = `M .kiro/specs/20261116-open-design-mcp/design.md`、`M docs/limits/open-design-mcp.md`、`M packages/dsh-open-design-mcp/src/index.ts`（`git diff --stat` 与第 1 轮同为 +81 −5，未再改动），加第 1 轮已核的 8 个新增文件；`git diff --stat` 合计 3 files / +88 −12。

## 发现明细（第 2 轮）

无 Critical、无 Important。第 1 轮的阻塞项已闭环，余下为 FYI。

### 1. FYI — `docs/limits/open-design-mcp.md:24` 的改动越出本票 `_Boundary: Routes, PluginEntry_`

该行属「共存与冲突结论」节的文档面，不在 `Routes` / `PluginEntry` 之内。但它承载的事实是「三条路由共用宿主 webServer 的 `/api/open-design-mcp` 前缀（唯一）」，路径口径一改该句即失真，属必要的连带同步（同一事实不得新旧并存）；改动只有前缀一处、未触碰同节其它结论，故判为恰当，不构成范围违约，仅登记。

### 2. FYI — 旧口径在 `task-back/` 的历史记录里仍有 3 处，均属追溯刻度

全仓 `rg` 旧口径命中 3 处，全部落在 `task-back/`：`impl-3.2.md:50`（整改回执自带的「变更前的前缀…仅作追溯刻度」括注）、`review-1.8.md:11`（1.8 轮的历史评审记录）、本文件第 1 轮正文。代码、design、limits、README、`docs/`、`lib/` 产物面**零残留**（见逐条核实 1）。这三处不承担判定力，不回改。

### 3. FYI — design 目录树仍缺三个已落文件（第 1 轮已登记，非本次整改范围）

`design.md:125-153` 仍未列 `behaviors/assembly.ts`、`src/shared/routes.ts`、`src/routes/shared/route-face.ts`。前者属 3.1，后两者分别有 `R-1-HS-ROUTE-2`（路径字面量落 `src/shared/`）与 `R-2-CM-PKG-7`（面下 `shared/` 子目录）明文出处。不影响本票接受，建议 3.4–3.7 收口时一并补树。

## 逐条核实（第 2 轮五点）

1. **旧口径零残留——确认成立。** `rg -n --no-ignore --hidden -g '!node_modules' -g '!.git' 'api/open-design-mcp' .`（打开 `--no-ignore` 以覆盖被 `.gitignore` 忽略的 `lib/` 等产物面）：排除 `task-back/` 后命中数 = **0**。`lib/index.js` 反向验证已落到新口径（`rg -c 'dsh-open-design-mcp/status' packages/dsh-open-design-mcp/lib/*.js` → `lib/index.js:2`）。包 `README.md` 共 82 行、`api/` 零命中；根 `README.md` 同样零命中——实现者「README 无可改」的自述成立，且是我自己查出来的，不是采信。
2. **`design.md` 只改路径口径——确认无夹带。** `git diff` 全文 12 行（6 删 6 加），全部是 `138-140`（目录树三行注释）与 `559-561`（端面表三行）里的 `/api/open-design-mcp/` → `/api/dsh-open-design-mcp/`；连同上下文行在内的其余字节未变，无新增句、无删除句、无格式漂移。
3. **新断言确实咬得住——变异验证通过。** 断言在 `tests/routes/index.spec.ts:204-208`（`Object.values(OPEN_DESIGN_MCP_ROUTES).every(p => p.startsWith('/api/dsh-open-design-mcp/'))` → `toBe(true)`）。我把 `src/shared/routes.ts` 的 `status` 常量临时改回 `/api/open-design-mcp/status` 后 `vitest run tests/routes/index.spec.ts` → **RC=1**，`Tests 1 failed | 14 passed (15)`，失败项恰为该断言（`AssertionError: expected false to be true`）；用备份恢复后 `diff -q` 与备份逐字节相同（`ROUTES_RESTORED_IDENTICAL`）。即常量一旦漂移，测试当场红。
4. **limits 与 README 同步恰当、无越界改到无关内容——成立。** `docs/limits/open-design-mcp.md` 的 diff 只有 1 行 1 处（`/api/open-design-mcp` → `/api/dsh-open-design-mcp`），同节「与 dsh-figma-mcp 共存」「注册期同步失败、不抢占」等结论原样；README 无需改（见核实 1）。越界性质见发现明细 1。
5. **没有引入新问题——成立。** `src/index.ts` 本轮零改动（`git diff --stat` 仍 +81 −5，与第 1 轮逐字相同，第 1 轮已核其 effect 注册 / disposer / 围栏注入未变）；`src/shared/routes.ts` 头部注释也已就地改写为「路径形态按 R-1-HS-ROUTE-2 的 `/api/dsh-<pkg>/<action>`，与 `design.md:559–561` 同口径（本包 pkg = open-design-mcp）」，无新旧口径并存；三个动作文件的端点注释各 2 处、共 6 处全部同步（`rg 'api/dsh-open-design-mcp' src/routes/*.ts` 恰 6 命中）；拼写为单层 `dsh-` 前缀（`/api/dsh-open-design-mcp/`，非 `dsh-dsh-`）。占位标记 grep = 0、密钥/凭据 grep = 0；工作区无临时残留（比对改动面后剩余条数 = 0）。

### 门禁实测（第 2 轮，本轮现跑）

| 验证 | 命令 | RC | 结果 |
| --- | --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | 12 files / **145 tests passed**（第 1 轮 144，+1 = 新断言） |
| 类型检查 | `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | — |
| 构建 | `pnpm -C packages/dsh-open-design-mcp build` | 0 | `lib/index.js` 已含新口径 |
| 仓检 | `pnpm check:repo` | 0 | 18 段 / 10 包通过 |
| 格式 | `node_modules/.bin/oxfmt --check packages/dsh-open-design-mcp` | 0 | 43 files 通过 |
| 断言咬住 | 常量变异 + `vitest run tests/routes/index.spec.ts` | 1（预期） | 唯一失败 = 前缀断言；已复原 |

## 第 1 轮记录（已闭环，追溯刻度，不承担判定力）

- **Important（已闭环）**：路径形态违反 `R-1-HS-ROUTE-2`（`docs/standards/1-host-路由与端面.md:22-28` 要求 `/api/dsh-<pkg>/<action>`；框架层不得豁免，`docs/规范维护.md:17,203-205`，§7.1 无该条豁免）；`check:repo` 零命中不构成该条证据（`docs/门禁规范.md:22` 标「待落地」，`scripts/check-repo.mjs` 的 `SEGMENTS` 无 `routes` 段，`scripts/check-routes.mjs` 不存在）。第 2 轮已按裁决 A 改路径并补上防漂移断言。
- **Suggestion（未要求整改）**：`/test` 缺配置的两条自拼中文 `message`（`test.ts:39,42`）会绕过 3.3 字典；`/status` 无 405（合规于 `design.md:559`，属 design 缺口）。
- **FYI**：413 只认 `content-length`；`ROUTE_DEFS` 无消费者；RED 属「模块缺失」型；测试 dispatch 为自写 `routes.find` 而非宿主 dispatcher。
- 第 1 轮已核为非问题（第 2 轮未改动、结论沿用）：围栏 403/405/413 各自只在触发条件出现；`/status` 无 body 限制、不测 413；探测与推断失败恒 200 + `ok:false` 且 body 结构由类型与精确断言双证；三条端点经真实 `apply` + `ctx.webServer.register` + 真实 `node:http` 交换测到（非只测 handler）；配置只经 `readers` 取、`StatusView` 只由 `readStatus(readers)` 产出；`routes/shared/route-face.ts` 与 `src/shared/routes.ts` 未越出 face 定义（我以临时负例独立复现 faces 段在判）；`probe` 注入 `ctx.logger` 与 2.4 的缝一致（恰一条、不含 env 值）。
