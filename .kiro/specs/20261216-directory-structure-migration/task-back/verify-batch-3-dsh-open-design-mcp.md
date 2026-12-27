RC=0；本包 `node scripts/check-repo.mjs` 命中 0（剩余 242 处均为未迁包存量旧布局），上游规则 `R-2-CM-PKG-7` 修复后原阻塞已解除，实质迁移与全部批内验证通过；未创建提交

# 批次 3 批内验证证据 · dsh-open-design-mcp（任务 3.1）

- 采集时间：2026-12-17 21:22–21:43（首次采集）、2026-12-18 01:04–01:10 +0800（上游规则修复后收尾复核）
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 所检 HEAD：`8602ada3964e2e6d4d041cca4640b5df21000af3`（`docs(20261216-directory-structure-rules): 同步 PKG-7 判据说明`，含判据修复 `7a5b730699ae9e56dc2955a5a681d470378e0f95`）；本批改动仍在工作区，未提交
- 任务边界：仅迁移 `packages/dsh-open-design-mcp` 的 Node 面（整面迁入 + `src/routes/shared/` 拍平），同步本包活路径引用与标准文档本包条目行号；本包无包级 `.gitignore`（未删未建）；未创建提交，未改 `tasks.md`，未触碰 `.kiro/steering/roadmap.md` 既有改动。
- 迁移前 `git status --porcelain`：仅预存 ` M .kiro/steering/roadmap.md` 与 ` M tasks.md`（任务 3.1 的 _Blocked_ 行，由父控制器登记），无本批改动。

## 1. PathMap 生成与校验

PathMap 来源：迁移前 `git ls-files packages/dsh-open-design-mcp/src packages/dsh-open-design-mcp/tests`（56 个已跟踪文件），按实际面生成：`src/behaviors/**`、`src/routes/**` → `src/host/{behaviors,routes}/**`（其中 `src/routes/shared/route-face.ts` → `src/host/routes/route-face.ts` 拍平），`tests/behaviors/**`、`tests/routes/**` → `tests/host/{behaviors,routes}/**`，其余恒等。

| 校验项 | 结果 |
| --- | --- |
| oldPath 迁移前存在 | 56/56 存在（迁移前 `git ls-files` 枚举并逐项 `fs.existsSync`） |
| newPath 互不重复 | 56 个 newPath 去重后 56 个（无重复） |
| 拍平目标冲突 | 无冲突（`src/host/routes/route-face.ts` 目标位置迁移前不存在） |
| newPath 迁移后存在 | 56/56 存在 |
| moved 旧路径迁移后不存在 | 19/19 已移除 |
| 恒等面未被映射改写 | 37/37 identity 的 oldPath == newPath 且迁移后仍存在 |
| 恒等面分布 | `src/client` 11、`src/shared` 4、`src/index.ts`+`src/version.ts` 2、`tests/client` 14、`tests/shared` 2、`tests/stubs` 2、`tests/` 根级 spec 2（`locale-meta.spec.ts`、`version.spec.ts`） |

moved 映射（19 项，均以 `git mv` 保留改名历史）：

| oldPath | newPath |
| --- | --- |
| `packages/dsh-open-design-mcp/src/behaviors/assembly.ts` | `packages/dsh-open-design-mcp/src/host/behaviors/assembly.ts` |
| `packages/dsh-open-design-mcp/src/behaviors/autodetect.ts` | `packages/dsh-open-design-mcp/src/host/behaviors/autodetect.ts` |
| `packages/dsh-open-design-mcp/src/behaviors/config.ts` | `packages/dsh-open-design-mcp/src/host/behaviors/config.ts` |
| `packages/dsh-open-design-mcp/src/behaviors/probe.ts` | `packages/dsh-open-design-mcp/src/host/behaviors/probe.ts` |
| `packages/dsh-open-design-mcp/src/behaviors/registration.ts` | `packages/dsh-open-design-mcp/src/host/behaviors/registration.ts` |
| `packages/dsh-open-design-mcp/src/behaviors/status.ts` | `packages/dsh-open-design-mcp/src/host/behaviors/status.ts` |
| `packages/dsh-open-design-mcp/src/routes/detect.ts` | `packages/dsh-open-design-mcp/src/host/routes/detect.ts` |
| `packages/dsh-open-design-mcp/src/routes/index.ts` | `packages/dsh-open-design-mcp/src/host/routes/index.ts` |
| `packages/dsh-open-design-mcp/src/routes/shared/route-face.ts` | `packages/dsh-open-design-mcp/src/host/routes/route-face.ts` |
| `packages/dsh-open-design-mcp/src/routes/status.ts` | `packages/dsh-open-design-mcp/src/host/routes/status.ts` |
| `packages/dsh-open-design-mcp/src/routes/test.ts` | `packages/dsh-open-design-mcp/src/host/routes/test.ts` |
| `packages/dsh-open-design-mcp/tests/behaviors/assembly.spec.ts` | `packages/dsh-open-design-mcp/tests/host/behaviors/assembly.spec.ts` |
| `packages/dsh-open-design-mcp/tests/behaviors/autodetect.spec.ts` | `packages/dsh-open-design-mcp/tests/host/behaviors/autodetect.spec.ts` |
| `packages/dsh-open-design-mcp/tests/behaviors/config.spec.ts` | `packages/dsh-open-design-mcp/tests/host/behaviors/config.spec.ts` |
| `packages/dsh-open-design-mcp/tests/behaviors/cross-component.spec.ts` | `packages/dsh-open-design-mcp/tests/host/behaviors/cross-component.spec.ts` |
| `packages/dsh-open-design-mcp/tests/behaviors/probe.spec.ts` | `packages/dsh-open-design-mcp/tests/host/behaviors/probe.spec.ts` |
| `packages/dsh-open-design-mcp/tests/behaviors/registration.spec.ts` | `packages/dsh-open-design-mcp/tests/host/behaviors/registration.spec.ts` |
| `packages/dsh-open-design-mcp/tests/behaviors/status.spec.ts` | `packages/dsh-open-design-mcp/tests/host/behaviors/status.spec.ts` |
| `packages/dsh-open-design-mcp/tests/routes/index.spec.ts` | `packages/dsh-open-design-mcp/tests/host/routes/index.spec.ts` |

恒等 37 项（oldPath = newPath，位置未改）：`src/client/**` 11、`src/index.ts`、`src/shared/**` 4、`src/version.ts`、`tests/client/**` 14、`tests/locale-meta.spec.ts`、`tests/shared/**` 2、`tests/stubs/**` 2、`tests/version.spec.ts`。

## 2. 改动面与引用同步

`git diff HEAD -M --name-status`（本批相关，不含预存 roadmap 改动）：

```text
M    docs/standards/2-client-配置页形态.md
M    docs/standards/2-common-能力降级.md
M    packages/dsh-open-design-mcp/README.md
M    packages/dsh-open-design-mcp/cordis.patch.yml
M    packages/dsh-open-design-mcp/src/index.ts
R092 packages/dsh-open-design-mcp/src/behaviors/assembly.ts -> .../src/host/behaviors/assembly.ts
R098 ... autodetect.ts  R085 ... config.ts  R097 ... probe.ts  R096 ... registration.ts  R094 ... status.ts
R086 packages/dsh-open-design-mcp/src/routes/detect.ts -> .../src/host/routes/detect.ts
R077 packages/dsh-open-design-mcp/src/routes/index.ts -> .../src/host/routes/index.ts
R097 packages/dsh-open-design-mcp/src/routes/shared/route-face.ts -> .../src/host/routes/route-face.ts
R080 packages/dsh-open-design-mcp/src/routes/status.ts -> .../src/host/routes/status.ts
R091 packages/dsh-open-design-mcp/src/routes/test.ts -> .../src/host/routes/test.ts
M    packages/dsh-open-design-mcp/src/shared/paste.ts
M    packages/dsh-open-design-mcp/tests/client/components/settings/draft-invalid-route.spec.ts
R097 packages/dsh-open-design-mcp/tests/behaviors/assembly.spec.ts -> .../tests/host/behaviors/assembly.spec.ts
R098 ... autodetect.spec.ts  R089 ... config.spec.ts  R095 ... cross-component.spec.ts  R097 ... probe.spec.ts
R097 packages/dsh-open-design-mcp/tests/behaviors/registration.spec.ts -> .../tests/host/behaviors/registration.spec.ts
R095 packages/dsh-open-design-mcp/tests/behaviors/status.spec.ts -> .../tests/host/behaviors/status.spec.ts
R097 packages/dsh-open-design-mcp/tests/routes/index.spec.ts -> .../tests/host/routes/index.spec.ts
M    packages/dsh-plugin-shared/README.md
```

逐类内容改动（仅路径/模块标签/说明符/注释文本与文档行号，无逻辑改动）：

| 文件/组 | 改动 | 依据 |
| --- | --- | --- |
| `src/host/behaviors/*.ts`（6） | `@module` 加 `host/behaviors`；`../shared/*.ts` → `../../shared/*.ts`；`assembly.ts:14,25` 的 `behaviors/config.ts`、`packages/.../src/behaviors/registration.ts` 同步为 `host/...` | 需求 1.4 / 4.1 / 4.9 / 2.2 |
| `src/host/routes/*.ts`（5，含拍平 `route-face.ts`） | `@module` 改为 `host/routes(/detect|index|status|test|route-face)`；`../shared/*.ts` → `../../shared/*.ts`；`./shared/route-face.ts` → `./route-face.ts`；`index.ts:2` 助手注释改为仓根全路径；`route-face.ts` 仅 `@module` 改动 | 需求 2.1 / 2.2 / 4.1 / 4.9 |
| `src/index.ts` | 6 条 import 与 `Config` 再导出说明符改 `./host/...`；导出名集合 `Config,apply,inject,name` 与基线逐项相同 | 需求 1.3 |
| `src/shared/paste.ts:28` | 注释 `packages/.../src/behaviors/autodetect.ts` → `.../src/host/behaviors/autodetect.ts`（恒等面仅注释文本） | 需求 4.1 / 7.3 例外 |
| `tests/host/behaviors/*.spec.ts`（7） | `@module` 改为 `tests/host/behaviors/<name>`；`../../src/...` → `../../../src/...`（含 `src/host/behaviors/*`、`src/host/routes/index.ts`、`src/index.ts`、`src/shared/*`）；`../stubs/*` → `../../stubs/*`；`config.spec.ts:70` 测试标题 `behaviors/config.ts` → `host/behaviors/config.ts` | 需求 3.1–3.3 / 4.9 |
| `tests/host/routes/index.spec.ts` | `@module` 改为 `tests/host/routes/index`；`../../src/...` → `../../../src/...`（含 `src/host/routes/index.ts`）；`../stubs/*` → `../../stubs/*` | 需求 3.1–3.3 / 4.9 |
| `tests/client/components/settings/draft-invalid-route.spec.ts:13` | `../../../src/routes/index.ts` → `../../../src/host/routes/index.ts` | 需求 3.3 / 4.1 |
| `packages/dsh-open-design-mcp/README.md:58,62,64,68,70,95` | `src/behaviors/` → `src/host/behaviors/`（7 处） | 需求 4.2 |
| `packages/dsh-open-design-mcp/cordis.patch.yml:6` | `src/behaviors/config.ts` → `src/host/behaviors/config.ts` | 需求 4.1 |
| `packages/dsh-plugin-shared/README.md:71` | `packages/dsh-open-design-mcp/src/routes/detect.ts` → `.../src/host/routes/detect.ts` | 需求 4.3 |
| `docs/standards/2-common-能力降级.md:79` | 本包登记行：代码位置与 spec 路径改 `host/`，并校正行号 `assembly.ts:117→69`、`registration.ts:65→26` | 需求 4.5 |
| `docs/standards/2-client-配置页形态.md:258,286` | 本包立据核查行：Node 路径改 `host/`，并校正本包源码行号（见 §4） | 需求 4.7 |
| `packages/dsh-open-design-mcp/.gitignore` | 本包无此文件：未删除、未新建 | 任务 3.1 明文 |

- `package.json`、`vitest.config.ts`、`tsdown.config.ts`、`tsconfig*.json` 无旧路径、未改；`registry`/`client`/`shared`/`tests/stubs` 位置未动；`src/client/**` 内容未改（仅 `src/shared/paste.ts` 注释与 `src/index.ts` 转出说明符）。
- `docs/limits/open-design-mcp.md` 无旧 Node 面路径，未改；`docs/standards/1-common-规则集承载.md` 无本包条目，未改。
- `packages/dsh-plugin-shared/README.md` 的表格对齐：`pnpm fmt:check` 报该文件不合规，以 `pnpm exec oxfmt --write` 收口；实际改动为同一张表格的列宽重排——`:71` 内容（本包路径改为 `src/host/routes/detect.ts`）与 `:112,113` 纯空白填充（他包条目文本未变，`git diff -w` 仅 1 行内容变更）。该文件 HEAD 版本单独跑 `oxfmt --check` 同样不通过，属迁移前既有格式债，本次一并收口。

## 3. 批内验证命令与结果

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | 0 | `tsc --noEmit` 通过 |
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | 0 | Test Files 25 passed (25) / Tests 295 passed (295)，与基线 25/295 一致 |
| `node scripts/check-standards.mjs` | 0 | `check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）` |
| `pnpm fmt:check` | 0 | 758 个文件全部合规；先以 `pnpm exec oxfmt --write packages/dsh-plugin-shared/README.md` 收口本批改过文件的表格对齐（改动范围见 §2 末） |
| `node scripts/check-repo.mjs` | 1 | 合计 242 处，全部属 5 个未迁包存量（cost-panel 100、figma-mcp 36、git-worktree 57、open-in-editor 32、prompt-hub 17）；`grep -c 'packages/dsh-open-design-mcp/'` = 0（另 2 行含 `open-design` 的是 `dsh-cost-panel` 自身的 `open-design.ts` 文件）；本包 0 命中（见 §5） |
| 8 包相对 import 只读解析扫描 | 0 | 8 包 `src/**`+`tests/**` 共 580 个 TS/TSX 文件、1916 条相对 import/export/动态 `import()`/`vi.mock`/`vi.importActual` 说明符（剥注释后计数），未解析 0；`new URL(..., import.meta.url)` 宽扫描 37 条中 1 条未命中源树，为已知运行期资产 URL `packages/dsh-session-notification/src/host/routes/voice.ts -> ../assets/voice/`（批次 2 保留，按构建产物解析，非 import 说明符） |
| `src/index.ts` 转出集合比对 | 0 | 8 包导出名集合与迁移前逐项相同；本包 `Config,apply,inject,name` 不变，仅 `src/index.ts` 的 import/export 来源改为 `./host/...` |
| 旧 Node 面路径残留扫描（全库 tracked，排除 `.kiro/**`、`docs/plans/**`、`docs/todo/**`、`node_modules/**`） | 0 | `PKG_OLD_LIVE_HITS 0`；冻结/历史例外单列见下 |
| 包内裸旧路径/旧 `@module` 扫描 | — | 除 `src/host/routes/status.ts:8` 的合法新相对 import `../behaviors/status.ts`（解析到 `src/host/behaviors/status.ts`）外 0 命中 |
| 目录枚举与深度 | 0 | `src/` 顶层 `client/ index.ts host/ shared/ version.ts`；`src/host/` 顶层仅 `behaviors/ routes/`（无根文件）；`src/host/behaviors/` 6 文件、`src/host/routes/` 5 文件，均仅文件、无 `shared/` 子目录；`tests/` 顶层 `client/ locale-meta.spec.ts host/ shared/ stubs/ version.spec.ts`；`tests/host/behaviors/` 7 文件、`tests/host/routes/` 1 文件，均仅文件；旧面目录已不存在；Node 面文件最大深度 6（≤6） |
| `git diff HEAD -M --summary` | 0 | 19 条 `rename`（相似度 75%–98%），无删除后重建；本批无 `.gitignore` 增删 |
| `git check-ignore -v`（本包生成路径） | 0 | `node_modules/` 命中 `.gitignore:3:node_modules/`；`lib/` 命中 `.gitignore:5:lib/`；`foo.tsbuildinfo` 命中 `.gitignore:9:*.tsbuildinfo`；`.DS_Store` 命中 `.gitignore:29:.DS_Store` |

冻结/历史例外（需求 4.8，保持原样）：`docs/standards/2-common-能力降级.md:23` 的 `packages/dsh-open-design-mcp/tests/behaviors/registration.spec.ts` 属 2026-12-01 带日期负例复验记录；`.kiro/specs/**` 既有历史规格与日志中同形旧路径属冻结/历史证据，未修改。

## 4. 活文档同步与路径/行号核对

| 文档 | 本包条目/引用核对（实读目标文件对应行） |
| --- | --- |
| `docs/standards/2-common-能力降级.md:79` | `assembly.ts:69` 为 `const manager: ReadonlyListManager \| null \| undefined = ctx.get('mcpManager')`；`registration.ts:26` 为 `const manager: RegistrationManager \| null \| undefined = ctx.get('mcpManager')`；spec `tests/host/behaviors/registration.spec.ts` 存在且含 `// degrade: open-design-mcp-mcp-manager`（L158）。`:23` 带日期负例保持原样 |
| `docs/standards/2-client-配置页形态.md:258` | `server.ts:24-28` 为 `RegistrationState` 五支联合；`status.ts:33-60` 为 `foldState` 完整折叠次序；`card-model.ts:63` 为 `StatusTone` 五名类型；同文件 `:80-94` 为 `statusToneOf` 逐支映射；`i18n/index.ts:97` 为 `statusFailedHint` 中文值。该行仍含 20261215 改版前的旧描述（`BadgeTone`/`badgeOf`/`.badge` CSS 样式 `:57-101` 在当前 15 行 CSS 文件中已不存在），属迁移前存量文档漂移，本次仅按迁移范围改路径与可映射行号 |
| `docs/standards/2-client-配置页形态.md:286` | `i18n/index.ts:97`（`statusFailedHint`）、`:92`（`statusIdleHint`）、`:93`（`statusDisabledHint`）、`:95`（`statusConnectingHint`）、`:96`（`statusConnectedHint`）、`:119`（`testFailedBody`）；`card-model.ts:105-119` 为 `summaryOf`；`host/behaviors/status.ts:22` 为 `command` 计算；`tests/client/components/settings/settings-card.spec.tsx:386-394` 为按字典键值断言状态文本的用例段。该行另含 20261215 改版前已移除键的陈旧引用（`statusUnparsedInvalidJson` 等 `:150-153`、`testRunningHint` `:155`）及旧文案引文，未改文案，属迁移前存量漂移 |
| `docs/standards/1-common-规则集承载.md` | 无 `dsh-open-design-mcp` 取证条目（`grep 'open-design'` 0 命中），未改 |
| `packages/dsh-plugin-shared/README.md:71` | 本包路径已改 `packages/dsh-open-design-mcp/src/host/routes/detect.ts`（目标存在）；`:60,61,63,114` 为跨包通配/汇总行（`packages/*/src/routes/**`、`packages/*/src/routes/shared/route-face.ts` 等，覆盖 5 个未迁包），无本包具体旧路径、未改 |
| `packages/dsh-open-design-mcp/README.md` | `:58,62,64,68,70,95` 目标均为 `src/host/behaviors/*.ts`，文件均存在；`:77` `src/shared/routes.ts` 为恒等面 |
| `packages/dsh-open-design-mcp/cordis.patch.yml` | `:6` `src/host/behaviors/config.ts` 存在 |
| `docs/limits/open-design-mcp.md` | 仅包名/README 链接/配置说明，无旧 Node 面路径，未改 |

## 5. 原阻塞的解除：上游规则修复后复核（R-2-CM-PKG-7）

- 上游修复：`7a5b7306`（`fix(20261216-directory-structure-rules): 修正面根共用助手被误判为未列动作文件`）把 `R-2-CM-PKG-7` 的动作文件判定改为**按动作定义计数**——`scripts/lib/src-scan.mjs` 的 `actionFiles(faceDirAbs, face)` 按面统计每个 `.ts` 的动作定义数，定义数为 0 的共用助手不再计入动作文件集合、也不再要求进入面 `index.ts` 清单；`index.ts` 与面下 `shared/**` 的排除口径保留。`8602ada3` 同步规则 spec 的 `PKG-7` 判据说明（`design.md` 3 行）。
- 本包适配结果：`src/host/routes/route-face.ts` 在 routes 面内动作定义数为 0（`detect` / `status` / `test` 三条动作各自独立成文件），按新判据不再属动作文件，无需进入 `src/host/routes/index.ts` 清单。
- 复核实测：`node scripts/check-repo.mjs` 本包命中 0；原先唯一命中（`route-face.ts: 动作文件未进清单`）消失，未通过放宽判据换绿（判据改动在上游规则 spec 的独立提交内，本批未改 `scripts/**`）。
- 形态保持：`src/host/routes/index.ts` 未新增 import 或清单条目，相对迁移前只有 `@module` 注释中的仓根路径文本改动；`route-face.ts` 仅 `@module` 行改动；三个动作文件继续以 `./route-face.ts` 直接导入共用助手。
- 结论：本批不因原阻塞做任何代码/判据改动，迁移面与首次采集时完全一致。

## 6. 边界与提交状态

- 本批改动限于本包源码/测试/README/cordis、`packages/dsh-plugin-shared/README.md` 本包路径 1 行（另同表 2 行为 `oxfmt` 纯空白重排）、两份标准文档本包 3 行、新增当批证据；未改 `scripts/**`、`AGENTS.md`、共享库源码、`tests/stubs/**`、`src/client/**`（内容）、`docs/plans/**`、`.kiro/specs/**` 既有文件、版本号、lockfile、规则条文或 `tasks.md`。
- 未创建提交；`git mv` 产生的重命名与其余改动保留在暂存区/工作区供父控制器裁决；未触碰 `.kiro/steering/roadmap.md` 既有 ` M` 改动。
- 收尾复核实测（上游修复后）：`pnpm -C packages/dsh-open-design-mcp typecheck`、`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`（25 文件 / 295 用例，与基线一致）、`node scripts/check-standards.mjs`、`pnpm fmt:check` 均 RC=0；`node scripts/check-repo.mjs` RC=1 但本包 0 命中，剩余 242 处全部为未迁包存量旧布局（见 §3 / §5）。

退出码：0
