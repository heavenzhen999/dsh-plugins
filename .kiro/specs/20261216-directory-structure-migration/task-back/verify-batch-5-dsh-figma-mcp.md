RC=0；本包迁移与全部批内验证通过：typecheck RC=0、test 21 文件 / 488 用例与基线一致、`check-repo` 本包命中 0（其余 174 处为未迁包存量）、8 包 1925 条相对说明符未解析 0、`src/index.ts` 转出集合不变、`src/**` 旧路径活引用 0（四形态扫描：旧面目录、`<面>/shared/`、`shared/<拍平文件>`、`shared/**`）、目录与深度达标、包级 `.gitignore` 删除后根覆盖 4/4；第 1 轮评审整改后全量复核；未创建提交

# 批次 5 批内验证证据 · dsh-figma-mcp（任务 4.1）

- 采集时间：2026-12-18 01:40–02:05 +0800
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 所检 HEAD：`865715b357b709e6c3aece026f8029db2979e174`（`feat(20261216-directory-structure-migration): 迁移 dsh-open-in-editor 批次`）；本批改动仍在工作区（`git mv` 已暂存），未提交
- 任务边界：仅迁移 `packages/dsh-figma-mcp` 的 Node 面（整面迁入 + `src/tools/shared/`、`src/routes/shared/`、`tests/tools/shared/` 拍平）、同步本包活路径引用、删除本包级 `.gitignore`；未改 `tasks.md`、未创建提交、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有改动、未改规则面 `scripts/**`
- 基线对照：`task-back/verify-baseline.md` §2 `dsh-figma-mcp` typecheck RC 0、测试 21 文件 / 488 用例；§3 `src/index.ts` 转出 `L22 export { Config } from './behaviors/config.ts'`，导出名集合 `name`、`inject`、`apply`、`Config`。迁移前核对 `git diff --stat 4d5ee47b HEAD -- packages/dsh-figma-mcp` 为空（本包自基线以来未变），基线与本批起点同一代码状态

## 1. PathMap 生成与校验

PathMap 来源：迁移前 `git ls-files packages/dsh-figma-mcp` 的 68 个已跟踪文件中 `src/**`、`tests/**` 共 55 个（迁移后仍为 55），按实际面生成：`src/{behaviors,tools,routes}/**` → `src/host/{behaviors,tools,routes}/**`，`tests/{behaviors,tools,routes}/**` → `tests/host/{behaviors,tools,routes}/**`，`shared/` 段剥除，其余恒等。

| 校验项 | 结果 |
| --- | --- |
| oldPath 迁移前存在 | 30/30 存在（`git ls-files` 枚举后逐项 `Path.exists`） |
| newPath 互不重复 | 30 个 newPath 去重后仍 30 个（无重复；收尾复核仍为 True） |
| 拍平目标冲突 | 无：`src/tools/shared/{tool-map,tool-runtime}.ts`、`src/routes/shared/route-face.ts`、`tests/tools/shared/tool-map.spec.ts` 的目标位置迁移前均不存在，未覆盖任何文件 |
| newPath 迁移后存在 | 30/30 存在；moved 旧路径 30/30 已移除（坏项 0） |
| 恒等面未被映射改写 | 25/25 identity 不在 PathMap 中且迁移后位置未变（坏项 0） |
| 恒等面分布 | `src/client` 8、`src/shared` 2、`src/index.ts`+`src/version.ts` 2、`tests/client` 6、`tests/shared` 1、`tests/stubs` 3、`tests/` 根级 spec 3（`bundle-entry-id`、`locale-meta`、`version`） |
| 拍平文件数 | `src/tools/shared/` 2、`src/routes/shared/` 1、`tests/tools/shared/` 1，共 4 个（与基线 §6 二级目录清单中 figma 的 3 行计数一致） |

moved 映射（30 项，均 `git mv` 保留改名历史）：

| oldPath（相对包） | newPath（相对包） |
| --- | --- |
| `src/behaviors/{bridge-client,config,mount,session-port,skill-contract,skill,timeouts}.ts` | `src/host/behaviors/{同名}`（7 项） |
| `src/tools/{figma-delete,figma-edit,figma-files,figma-read,figma-status,index}.ts` | `src/host/tools/{同名}`（6 项） |
| `src/tools/shared/{tool-map,tool-runtime}.ts` | `src/host/tools/{同名}`（2 项，拍平） |
| `src/routes/{index,status,test}.ts` | `src/host/routes/{同名}`（3 项） |
| `src/routes/shared/route-face.ts` | `src/host/routes/route-face.ts`（1 项，拍平） |
| `tests/behaviors/{bridge-client,config,mount,session-port,skill-contract,skill}.spec.ts` | `tests/host/behaviors/{同名}`（6 项） |
| `tests/routes/index.spec.ts` | `tests/host/routes/index.spec.ts`（1 项） |
| `tests/tools/{index,skill-bundle,tool-registry}.spec.ts` | `tests/host/tools/{同名}`（3 项） |
| `tests/tools/shared/tool-map.spec.ts` | `tests/host/tools/tool-map.spec.ts`（1 项，拍平） |

恒等 25 项（位置未改）：`src/client/**` 8、`src/shared/**` 2、`src/index.ts`、`src/version.ts`、`tests/client/**` 6、`tests/shared/**` 1、`tests/stubs/**` 3、`tests/{bundle-entry-id,locale-meta,version}.spec.ts`。

## 2. 改动面与引用同步

`git diff HEAD -M --shortstat`：38 个文件、138 insertions / 109 deletions（含预存 `.kiro/steering/roadmap.md`，非本批）。`git diff HEAD -M --summary`：30 条 `rename`（相似度 80%–99%）+ 1 条 `delete mode 100644 packages/dsh-figma-mcp/.gitignore`，无「删除后新建同路径」。

相对说明符与标签重写（脚本按「旧 importer 目录解析旧目标 → 查 PathMap → 从新 importer 目录重算相对路径」执行，`old→new` 逐条落盘 `/tmp/rewrite-figma.log`）：改动 32 个文件（30 个 moved + `src/index.ts` + `tests/client/components/settings/integration-save.spec.tsx`），共 92 处 = 相对说明符 67 处 + `@module` 25 处；另有注释内路径文本 6 处。

| 位置 | 改动 |
| --- | --- |
| `src/index.ts` | 8 条 Node 面说明符改 `./host/...`（含 `export { Config } from './host/behaviors/config.ts'`）；`:24` 注释仓根路径改 `packages/dsh-figma-mcp/src/host/behaviors/skill.ts`；`SKILL_BODY_URL`（`new URL('../SKILL.md')`）不变 |
| `src/host/behaviors/*`（7） | `../shared/*` → `../../shared/*`；`session-port.ts` 的 `../tools/shared/tool-map.ts` → `../tools/tool-map.ts`；`@module` 改 `dsh-figma-mcp/host/behaviors/<模块>` |
| `src/host/tools/*`（8） | 面内 `./shared/tool-runtime.ts` → `./tool-runtime.ts`、`./shared/tool-map.ts` → `./tool-map.ts`；`tool-runtime.ts` 的 `../../behaviors/*` → `../behaviors/*`；`tool-runtime.ts:2` 注释仓根路径改 `.../src/host/tools/tool-map.ts`；面根 `index.ts` 标签 `dsh-figma-mcp/host/tools`（省略尾段），其余 `.../host/tools/<模块>` |
| `src/host/routes/*`（4） | 面内 `./shared/route-face.ts` → `./route-face.ts`；`../shared/protocol.ts` → `../../shared/protocol.ts`；面根 `index.ts` 标签 `dsh-figma-mcp/host/routes`、`route-face.ts` 标签 `dsh-figma-mcp/host/routes/route-face` |
| `tests/host/**`（11） | `../../src/<面>/x` → `../../../src/host/<面>/x`；`../../src/index.ts`、`../../src/shared/*` 改 `../../../src/...`（恒等目标按新深度重算）；`../../SKILL.md` → `../../../SKILL.md`（`skill.spec.ts`、`skill-bundle.spec.ts`）、`../../scripts/verify-skill-bundle.mjs` → `../../../scripts/...`；`@module` 改 `dsh-figma-mcp/tests/host/<面>/<模块>`（原无 `@module` 的 4 个文件不新增）；`mount.spec.ts:2`、`bridge-client.spec.ts:2`、`routes/index.spec.ts:2`、`tool-map.spec.ts:2` 注释路径改 `src/host/...` |
| `tests/client/components/settings/integration-save.spec.tsx` | 恒等面仅改 1 条被搬迁目标的说明符：`../../../src/tools/shared/tool-map.ts` → `../../../src/host/tools/tool-map.ts` |

`@module` 复核：`src/host/**` 19 条（面根 `index.ts` 2 条省略尾段）全部等于 `expectedModule` 派生值；`src/client/**` 8 条、`src/shared/**` 2 条、`src/index.ts`、`src/version.ts`、`tests/client/**` 6 条、`tests/stubs/**` 1 条与根级 spec 2 条保持迁移前形态（需求 4.9）。

逐文件内容核对：对 30 个 moved 文件做「剥注释后相对说明符/`@module`/仓内路径词元归一化」比对，28 个文件归一化后与 HEAD 版本逐行相同；余 3 个（`session-port.spec.ts`、`skill-contract.spec.ts`、`tool-registry.spec.ts`）差异仅为新路径变长触发的 `oxfmt` 导入换行（多行 specifier 列表），无内容改动。

第 1 轮评审整改（FINDINGS 1，`src/**` 注释内 8 行旧形态路径，仅动注释行）：`src/shared/protocol.ts:15` 的 `routes/shared/route-face.ts` → `packages/dsh-figma-mcp/src/host/routes/route-face.ts`；`src/host/tools/figma-{delete,edit,files,read,status}.ts:2` 的 `tools/shared/tool-runtime.ts` → `packages/dsh-figma-mcp/src/host/tools/tool-runtime.ts`；`src/host/routes/index.ts:2` 的 `shared/route-face.ts` → 同 route-face 全路径；`src/host/tools/index.ts:2` 的 `shared/**`（拍平后该子目录已不存在）→ `tool-map.ts`/`tool-runtime.ts` 两份共用助手的仓根全路径。整改首版把这 8 行写成 src 相对形态与裸文件名，`R-1-CM-DOC-6` 反报 `tool-map.ts`/`tool-runtime.ts` 两处「注释里的仓内路径须基于仓根写全路径」（`check-repo` 174→176），按判据改为仓根全路径后回落 174、本包 0 命中；导入语句、逻辑与其余无关行均未改。

## 3. 批内验证命令与 RC

| 命令 / 检查 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-figma-mcp typecheck` | 0 | 通过（整改后 `/tmp/tc-figma4.log`） |
| `pnpm -C packages/dsh-figma-mcp test --maxWorkers=1` | 0 | `Test Files 21 passed (21)`、`Tests 488 passed (488)`，与基线 21/488 一致（整改后 `/tmp/test-figma4.log`） |
| `node scripts/check-repo.mjs` | 1 | 合计 174 处（`R-1-CM-NAME-6` 80、`R-1-CM-TEST-1` 76、`R-1-HS-CFG-1` 6、`R-1-CM-NAME-5` 6、`R-2-CM-PKG-1/2` 6），`grep 'dsh-figma-mcp'` **0**；余量全部属未迁包 `dsh-cost-panel`、`dsh-git-worktree`、`dsh-prompt-hub`（整改后 `/tmp/repo-figma4.log`） |
| `node scripts/check-standards.mjs` | 0 | `check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）`（整改后 `/tmp/std-figma4.log`） |
| `pnpm fmt:check` | 0 | 758 文件全部合规（整改后 `/tmp/fmt-figma4.log`）；首跑 1 处红：本批 3 个测试文件与 `packages/dsh-plugin-shared/README.md` 因路径变长超宽，仅对这 4 个本批已改文件跑 `oxfmt` 收口，未动他文件 |
| 8 包相对说明符只读解析扫描 | — | 601 文件、1925 条相对说明符（`import`/`from`/`import()`/`vi.mock`），未解析 **0**；本包 132 条、未解析 0（整改后 `/tmp/scan-figma2.log`） |
| `new URL(..., import.meta.url)` 宽扫描 | — | 8 包 37 条静态首参，未命中 1 条为 `dsh-session-notification/src/host/routes/voice.ts -> ../assets/voice/`（构建期资产目录，批次 2 已登记）；本包 4 条（`src/index.ts -> ../SKILL.md`、`tests/version.spec.ts -> ../package.json`、`skill.spec.ts`/`skill-bundle.spec.ts -> ../../../SKILL.md`）全部命中，`tests/locale-meta.spec.ts` 的模板串动态路径同目录命中 |
| `src/index.ts` 转出集合比对 | — | 导出名集合 `Config,apply,inject,name` 与基线逐项相同（值 4 项、无类型导出）；`Config` 说明符由 `./behaviors/config.ts` 改为 `./host/behaviors/config.ts`，语义不变 |
| 旧 Node 面路径残留扫描（全库 tracked；排除 `.kiro/**`、`docs/plans/**`、`docs/todo/**`；第 1 轮整改后由 1 种形态扩为 4 种） | — | 形态 ① 旧面目录 `(src|tests)/(behaviors|tools|routes)/`、② 面内二级目录 `(behaviors|tools|routes)/shared/`、③ 拍平文件 `shared/(tool-map|tool-runtime|route-face)`、④ 通配 `shared/**`：包内 `src`+`tests` 四形态均 **0** 命中；全库活面合并正则 `dsh-figma-mcp/(src|tests)/...` **0** 命中。冻结/历史例外单列：`.kiro/**` 67 处、`docs/plans/**` 6 处、`docs/todo/**` 3 处（合计 76 处，含本 spec `task-back/impl-1.log` 的旧布局读数、其他 spec 历史产物与带日期记录），按需求 4.8 未改 |
| `R-1-CM-DOC-6`（注释路径须仓根全路径） | — | 整改首版裸文件名反报 2 处（174→176），改仓根全路径后回落 174、本包 0 命中（即上条整改说明） |
| 目录枚举与深度 | — | `src/` 顶层 `client/ index.ts host/ shared/ version.ts`；`src/host/` 顶层仅 `behaviors/ routes/ tools/`（无根文件、无 `index.ts`）；`src/host/behaviors/` 7 文件、`routes/` 4、`tools/` 8，面内子目录 0；`tests/` 顶层 `bundle-entry-id.spec.ts client/ locale-meta.spec.ts host/ shared/ stubs/ version.spec.ts`；`tests/host/behaviors/` 6、`routes/` 1、`tools/` 4，面内子目录 0；旧面目录已 `rmdir` 清除；Node 面文件最大深度 6（≤6） |
| `git diff HEAD -M --summary` | 0 | 30 条 `rename`（80%–99%）+ 1 条 `.gitignore` 删除，无删除后重建（需求 1.4） |
| `git check-ignore -v --no-index` | 0 | `packages/dsh-figma-mcp/node_modules/x` → `.gitignore:3`；`lib/x` → `:5`；`x.tsbuildinfo` → `:9`；`.DS_Store` → `:29`（4/4 仍被根 `.gitignore` 忽略；需求 5.2） |
| 生成目录混入检查 | — | `git ls-files packages/dsh-figma-mcp/lib packages/dsh-figma-mcp/node_modules` 为空；包内已跟踪 67 个文件（迁移前 68，差值为删除的 `.gitignore`）；新增行 `TODO|FIXME|TBD` 0 处 |

## 4. 活文档同步与路径/行号核对

| 文档 | 改动与实读核对 |
| --- | --- |
| `packages/dsh-figma-mcp/README.md:138,183` | `src/behaviors/mount.ts` → `src/host/behaviors/mount.ts`、`src/behaviors/config.ts` → `src/host/behaviors/config.ts`；目标文件存在（`PROBE_TIMEOUT_MS`、`Config` schema 各在其内）；本包 README 再无 `src/<旧面>/` 形态引用 |
| `packages/dsh-plugin-shared/README.md:71,114` | 本包 4 处路径改 `src/host/routes/test.ts`、`tests/host/routes/index.spec.ts`、`src/host/routes/route-face.ts`、`src/host/routes/status.ts`；同表 `packages/*/src/routes/shared/route-face.ts` 等通配条目（`:60,61,63,105`）仍覆盖未迁包，未改；`git diff -w` 仅这 2 行（列宽由 `oxfmt` 对齐） |
| `docs/standards/2-common-能力降级.md:71,72` | 本包两行：用例路径改 `tests/host/tools/tool-registry.spec.ts`、`tests/host/behaviors/session-port.spec.ts`（均存在）；代码位置行号 `src/index.ts:124→103`、`:131→109`——实读 `:103` = `seam.get('attachments') as ImageAdmission \| undefined`、`:109` = `seam.get('sessions') as SessionLookupSeam \| undefined`（恒等 `src/index.ts` 行数未变，原行号属存量漂移，按需求 4.5「真实行号」校准）；他包条目未改 |
| `docs/standards/1-common-规则集承载.md:89` | `dsh-figma-mcp/src/behaviors/bridge-client.ts:198` → `dsh-figma-mcp/src/host/behaviors/bridge-client.ts:184`；实读 `:184` = `for (const resolve of [...pendingCalls.values()])`（该文件唯一 `[...` 命中，即条目所述集合遍历），原 `:198` 为 `let line = buffer.slice(0, index)`（存量漂移，按需求 4.6「真实行号」校准） |
| `docs/standards/2-client-配置页形态.md` | 本包引用（`:258` 的 `src/client/components/settings/figma-mcp-settings-card.tsx`、`src/client/i18n/index.ts`；`:286` 的 `src/client/i18n/index.ts` 与 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx`）全为恒等 `client/` 面路径，无旧 Node 面路径，未改（其行号相对当前 client 面属功能迭代后的存量差异，与本批迁移无关，记入 CONCERNS） |
| `docs/limits/figma-mcp.md`、`packages/dsh-figma-mcp/cordis.patch.yml`、`packages/dsh-figma-mcp/SKILL.md` | 均无旧 Node 面路径（limits 仅包 README 链接与命令；cordis 仅包名与 profile 行；SKILL.md 无源码路径），未改 |
| `docs/standards/1-common-注释与文档.md:68` | 含 `dsh-figma-mcp/src/index.ts` 的 2026-12-07 带日期负例复验记录，属需求 4.8 冻结例外，未改 |

## 5. 边界与提交状态

- 未创建提交；30 条改名与 `.gitignore` 删除在暂存区，内容改动在工作区，供父控制器裁决。
- `git status --porcelain` 本批条目：`D` 1（`packages/dsh-figma-mcp/.gitignore`）、`RM` 30（改名带内容改动）、`M` 4（包内：`src/index.ts`、`src/shared/protocol.ts`（1 行注释路径，需求 4.1 允许）、`tests/client/components/settings/integration-save.spec.tsx`、`README.md`），包外 `M` 4（`packages/dsh-plugin-shared/README.md`、`docs/standards/1-common-规则集承载.md`、`docs/standards/2-common-能力降级.md`，以及非本批、预存的 ` M .kiro/steering/roadmap.md`），另有本批两份未跟踪证据文档与评审留下的 `review-4.1.md`；`git status --porcelain` 合计 42 条。
- 未改规则面：`scripts/**`、`AGENTS.md`、`docs/standards` 条款语义与他包条目、`docs/门禁规范.md`、`docs/规范维护.md` 均未动；`package.json`、`tsconfig*.json`、`vitest.config.ts`、`tsdown.config.ts`、锁文件未动（6.3/7.4）。
- 未改冻结面：`src/client/**`、`src/shared/**` 结构/逻辑（`src/shared/protocol.ts:15` 仅 1 行注释路径文本，属需求 4.1 允许的同步）、`tests/stubs/**`、共享库源码、`docs/plans/**`、`docs/todo/**`、既有 spec 产物、版本与 lockstep 文件均未动；`tests/client/**` 仅 `integration-save.spec.tsx` 1 条被搬迁目标的 import 说明符（需求 3.2）。
- 未暴露规则判据缺口：`R-2-CM-PKG-7` 已由上游修复，本包面根零动作助手（`tools/index.ts`、`routes/index.ts` 为动作面清单）未触发清单缺失；本批未改判据、未改代码形态规避。
- 原始命令输出：`/tmp/tc-figma2.log`、`/tmp/test-figma2.log`、`/tmp/repo-figma2.log`、`/tmp/std-figma2.log`、`/tmp/fmt-figma2.log`、`/tmp/scan-figma2.log`、`/tmp/rewrite-figma.log`、`/tmp/pathmap-figma.log`；整改后复核 `/tmp/tc-figma4.log`、`/tmp/test-figma4.log`、`/tmp/repo-figma4.log`、`/tmp/std-figma4.log`、`/tmp/fmt-figma4.log`、`/tmp/url-figma2.log`；均未入库。

退出码：0
