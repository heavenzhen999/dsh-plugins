RC=0；失败清单：无

# 批次 2 批内验证证据 · dsh-session-notification（任务 2.2）

- 采集时间：2026-12-17 21:04–21:15 +0800（Asia/Shanghai）
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 所检 HEAD：`0a52f5af599bb58bdc0a507bc1342acd8af47f81`（`feat(20261216-directory-structure-migration): 迁移 dsh-ui-plus 批次`）
- 任务边界：仅迁移 `packages/dsh-session-notification` 的 Node 面（无二级目录），同步本包活路径引用与标准文档本包条目行号，删除包级 `.gitignore`；未创建提交，未改 `tasks.md`，未触碰 `.kiro/steering/roadmap.md` 既有改动。
- 迁移前 `git status --porcelain`：仅预存 ` M .kiro/steering/roadmap.md`，无本批改动。

## 1. PathMap 生成与校验

PathMap 来源：迁移前 `git ls-files packages/dsh-session-notification/src packages/dsh-session-notification/tests`（42 个已跟踪文件），按实际面生成：`src/{behaviors,routes}/**` → `src/host/{behaviors,routes}/**`、`tests/{behaviors,routes}/**` → `tests/host/{behaviors,routes}/**`，其余恒等映射；本包无二级目录。

校验结果：

| 校验项 | 结果 |
| --- | --- |
| oldPath 迁移前存在 | 42/42 存在（迁移前 `git ls-files` 枚举并逐项 `fs.existsSync`） |
| newPath 互不重复 | 42 个 newPath 去重后 42 个（无重复） |
| newPath 迁移后存在 | 42/42 存在 |
| moved 旧路径迁移后不存在 | 7/7 已移除 |
| 恒等面未被映射改写 | 35/35 identity 的 oldPath == newPath 且迁移后仍存在；恒等路径仅必要内容同步，无路径变化 |
| 恒等面分布 | `src/client` 11、`src/shared` 3、`src/index.ts`+`src/version.ts` 2、`tests/client` 12、`tests/stubs` 4、`tests/` 根级 spec 3（`locale-meta.spec.ts`、`package-assets.spec.ts`、`version.spec.ts`） |

moved 映射（7 项，均以 `git mv` 保留改名历史）：

| oldPath | newPath | PathMap 校验 |
| --- | --- | --- |
| `packages/dsh-session-notification/src/behaviors/config.ts` | `packages/dsh-session-notification/src/host/behaviors/config.ts` | 前存在 / 后存在 / 旧路径已不存在 |
| `packages/dsh-session-notification/src/routes/index.ts` | `packages/dsh-session-notification/src/host/routes/index.ts` | 前存在 / 后存在 / 旧路径已不存在 |
| `packages/dsh-session-notification/src/routes/voice.ts` | `packages/dsh-session-notification/src/host/routes/voice.ts` | 前存在 / 后存在 / 旧路径已不存在 |
| `packages/dsh-session-notification/tests/behaviors/config.spec.ts` | `packages/dsh-session-notification/tests/host/behaviors/config.spec.ts` | 前存在 / 后存在 / 旧路径已不存在 |
| `packages/dsh-session-notification/tests/behaviors/scaffold.spec.ts` | `packages/dsh-session-notification/tests/host/behaviors/scaffold.spec.ts` | 前存在 / 后存在 / 旧路径已不存在 |
| `packages/dsh-session-notification/tests/routes/host-entry.spec.ts` | `packages/dsh-session-notification/tests/host/routes/host-entry.spec.ts` | 前存在 / 后存在 / 旧路径已不存在 |
| `packages/dsh-session-notification/tests/routes/voice.spec.ts` | `packages/dsh-session-notification/tests/host/routes/voice.spec.ts` | 前存在 / 后存在 / 旧路径已不存在 |

恒等 35 项（oldPath = newPath，位置未改）：`src/client/**` 11 文件、`src/index.ts`、`src/shared/**` 3 文件、`src/version.ts`、`tests/client/**` 12 文件、`tests/locale-meta.spec.ts`、`tests/package-assets.spec.ts`、`tests/version.spec.ts`、`tests/stubs/**` 4 文件。

## 2. 改动面与引用同步

`git diff HEAD -M --name-status`（本批相关；不含预存 roadmap 改动）：

```text
M    docs/standards/1-common-规则集承载.md
M    packages/dsh-plugin-shared/README.md
D    packages/dsh-session-notification/.gitignore
M    packages/dsh-session-notification/README.md
M    packages/dsh-session-notification/src/client/behaviors/voice-cache.ts
M    packages/dsh-session-notification/src/index.ts
R095 packages/dsh-session-notification/src/{behaviors => host/behaviors}/config.ts
R073 packages/dsh-session-notification/src/{routes => host/routes}/index.ts
R096 packages/dsh-session-notification/src/{routes => host/routes}/voice.ts
M    packages/dsh-session-notification/tests/client/behaviors/engine.spec.ts
R097 packages/dsh-session-notification/tests/{behaviors => host/behaviors}/config.spec.ts
R071 packages/dsh-session-notification/tests/{behaviors => host/behaviors}/scaffold.spec.ts
R086 packages/dsh-session-notification/tests/{routes => host/routes}/host-entry.spec.ts
R098 packages/dsh-session-notification/tests/{routes => host/routes}/voice.spec.ts
```

逐文件内容改动（仅路径/模块标签/说明符与行号后缀，无逻辑改动）：

| 文件 | 改动 | 依据 |
| --- | --- | --- |
| `src/index.ts:9,12` | import `./routes/index.ts` → `./host/routes/index.ts`；export `./behaviors/config.ts` → `./host/behaviors/config.ts` | 需求 1.3；转出集合不变 |
| `src/host/behaviors/config.ts:4,14` | `@module dsh-session-notification/host/behaviors/config`；`../shared/config.ts` → `../../shared/config.ts` | 需求 4.9 / 相对说明符重算 |
| `src/host/routes/index.ts:2,4` | 注释 `routes/voice.ts` → `host/routes/voice.ts`；`@module dsh-session-notification/host/routes`（面根 `index.ts` 省略尾段）；`./voice.ts` 不变 | 需求 4.1 / 4.9 |
| `src/host/routes/voice.ts:4,11-12` | `@module dsh-session-notification/host/routes/voice`；`../shared/protocol.ts`、`../shared/sound.ts` → `../../shared/...` | 需求 4.9 / 相对说明符重算 |
| `tests/host/behaviors/config.spec.ts` | `../../src/behaviors/config.ts` → `../../../src/host/behaviors/config.ts`；`../../src/shared/config.ts`（2 处）→ `../../../src/shared/config.ts` | 需求 3.2 / 3.3 |
| `tests/host/behaviors/scaffold.spec.ts` | `../../src/index.ts`（4）、`../../src/behaviors/config.ts`（2）→ `../../../src/host/behaviors/config.ts`、`../../src/shared/config.ts`（2）→ `../../../src/shared/config.ts` | 需求 3.2 / 3.3 |
| `tests/host/routes/host-entry.spec.ts` | `@module dsh-session-notification/tests/host/routes/host-entry`；`../../src/routes/voice.ts` → `../../../src/host/routes/voice.ts`；`../../src/index.ts`（3）→ `../../../src/index.ts` | 需求 3.2 / 3.3 / 4.9 |
| `tests/host/routes/voice.spec.ts` | `@module dsh-session-notification/tests/host/routes/voice`；import 改 `../../../src/host/routes/voice.ts`；`PKG_ROOT = new URL('../../', ...)` → `'../../../'`；`import('../../src/index.ts')` → `'../../../src/index.ts'` | 需求 3.2 / 3.3 / 4.9 |
| `tests/client/behaviors/engine.spec.ts:3` | `../../../src/behaviors/config.ts` → `../../../src/host/behaviors/config.ts`（测试位置不变，仅指向移动后的源） | 需求 3.3 / 4.1 |
| `src/client/behaviors/voice-cache.ts:2` | 注释 `routes/voice.ts` → `host/routes/voice.ts`（恒等面仅注释路径文本） | 需求 4.1 / 7.3 例外 |
| `packages/dsh-session-notification/README.md:56,115` | 测试路径 `tests/routes/host-entry.spec.ts`、`tests/behaviors/config.spec.ts`、`tests/routes/voice.spec.ts` → 带 `host/`；`src/behaviors/config.ts` → `src/host/behaviors/config.ts` | 需求 4.2 |
| `packages/dsh-plugin-shared/README.md:112,113` | `packages/dsh-session-notification/src/routes/voice.ts` → `.../src/host/routes/voice.ts`（2 处；同行的 `dsh-open-in-editor` 路径未动） | 需求 4.3 |
| `docs/standards/1-common-规则集承载.md:89,90` | 本包行号校正：`engine.ts:329`/`:346` → `:246`/`:263`；`sounds.spec.ts:69` → `:60`（仅本包条目的行号后缀） | 需求 4.6 / 4.7（活引用行号校正） |
| `packages/dsh-session-notification/.gitignore` | 删除（原 4 行：`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`） | 需求 5.1 |

- `src/host/routes/voice.ts:22` 的 `new URL('../assets/voice/', import.meta.url)` **保持原样**：该常量按文件自身注释「`lib/index.js` 与 `assets/` 同级」解析的是**构建产物**位置（tsdown 单入口 `src/index.ts` → `lib/` 不变），并不随源目录深度变化；若机械改为 `../../assets/voice/`，构建产物会指向包外 `packages/assets/voice/` 造成运行期静默 404。已重建 `lib/`（忽略产物）并以 `apply` 真实路由用例 6 组合全 200 验证运行期路径不变。
- 测试 `@module` 注释同步为 `dsh-session-notification/tests/host/routes/{host-entry,voice}`，与本包既有 `tests/client/i18n/copy-audit` 标签形态一致。
- `cordis.patch.yml`、`package.json`、`tsconfig*.json`、`tsdown.config.ts`、`vitest.config.ts`、`src/shared/**`（内容）、`tests/stubs/**` 与其余包内配置无旧 Node 面路径，未改。

## 3. 批内验证命令与结果

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | `tsc --noEmit` 通过 |
| `pnpm -C packages/dsh-session-notification build`（附加核对，产物落忽略的 `lib/`） | 0 | `tsc -p tsconfig.build.json && tsdown` 通过；`lib/index.js` 保留 `new URL("../assets/voice/", import.meta.url)` |
| `pnpm -C packages/dsh-session-notification test --maxWorkers=1`（build 后复跑，真实 `apply` 用例走 `lib/index.js`） | 0 | Test Files 19 passed (19) / Tests 275 passed (275)，与基线 19/275 一致 |
| `node scripts/check-repo.mjs` | 1 | 合计 265 处，均为其它未迁包存量（基线 283 → 批次 1 后 277 → 本批后 265，降 12 处均属本包）；`grep -c 'packages/dsh-session-notification/'` = 0，`grep -c 'session-notification'` = 0 |
| `node scripts/check-standards.mjs` | 0 | `check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）`，行号校正后复跑通过 |
| 8 包相对 import 只读解析扫描 | 0 | 8 包 `src/**`+`tests/**` 共 601 文件、1925 条相对说明符（静态 import/export、动态 `import()`、`vi.mock`、`vi.importActual`；剥离注释后解析），未解析 0；按包：cost-panel 800、figma-mcp 132、git-worktree 279、open-design-mcp 179、open-in-editor 212、prompt-hub 160、session-notification 101、ui-plus 62 |
| `src/index.ts` 转出集合比对 | 0 | 8 包导出名集合与迁移前逐包相同；本包 `Config,HostConfig,apply,inject,name` 不变，仅 `src/index.ts` 的 import/export 来源改为 `./host/...` |
| 旧 Node 面路径残留扫描（全库原始，含隐藏/忽略） | — | 以固定串逐条扫描 `dsh-session-notification/(src\|tests)/(behaviors\|routes)` 等 10 个形态（仅排除 `node_modules/**`、`.git/**`），命中文件全部属于：① 既有 `.kiro/specs/**` 历史规格产物与忽略日志（`20261104-spec-settings-card-migration/task-back/impl-T01.3.md`、`20261129-standards-enforcement/{inventory,task-back/*}`、`20261205-config-migration-tail/task-back/impl-7.1.md`、`20261206-gate-parity/task-back/review-9.md`、`20261211-config-page-basics/task-back/review-8.1.md`、`20261215-config-page-form-revision/task-back/impl-3.3.md`、`20261216-directory-structure-rules/task-back/impl-*.log`、`20261216-directory-structure-migration/task-back/impl-1.log`）；② 本批证据文档本身（`task-back/verify-batch-2-dsh-session-notification.md`、`task-back/impl-2.2.md`）。无其他文件命中；冻结/历史文件均未修改 |
| 旧 Node 面路径残留扫描（活引用与冻结面） | 1 | `git grep -n -E 'dsh-session-notification/(src\|tests)/(behaviors\|routes)' -- . ':(exclude).kiro/**' ':(exclude)docs/plans/**' ':(exclude)docs/todo/**'` 无命中（RC=1）；`docs/plans`、`docs/todo`、`.kiro/steering` 同样 RC=1；包内 42 个跟踪的 src/tests 文件（含 README、cordis）对 `src/(behaviors\|routes)`、`tests/(behaviors\|routes)`、`@module dsh-session-notification/(behaviors\|routes)`、`` `routes/voice.ts` `` 等旧形态扫描 0 命中 |
| 活文档裸旧路径例外 | — | 按需求 4.8 单列：`docs/standards/2-common-插件包骨架.md:167` 的「运行期 `src/routes/voice.ts` 以 `../assets/voice/` 读取」为 2026-12-17 带日期负例复验记录，不是本批三份指定标准文档条目，保持原样未改（非活引用；且该旧路径描述的是源文件读取 bundle 资产的行为，`../assets/voice/` 串本身未变） |
| 目录枚举与深度 | 0 | `src/` 顶层仅 `client/ index.ts host/ shared/ version.ts`；`src/host/` 顶层仅 `behaviors/ routes/`（无根文件）；`src/host/{behaviors,routes}/` 各仅文件（config.ts；index.ts、voice.ts）；`tests/` 顶层 `client/ locale-meta.spec.ts host/ package-assets.spec.ts stubs/ version.spec.ts`；`tests/host/{behaviors,routes}/` 各仅文件；无旧面目录；Node 面文件最大深度 6（≤6） |

## 4. 活文档同步与路径/行号核对

| 文档 | 本包条目/引用核对 |
| --- | --- |
| `docs/standards/1-common-规则集承载.md` | 2 条本包路径引用（`:89`、`:90`）均校正行号：`engine.ts:246` 为 `for (const rootId of [...roots.keys()]) {`，`:263` 为 `for (const rootId of [...roots.keys()]) cancelRoot(rootId)`（对应条目所述回调会增删集合的 spread 遍历）；`sounds.spec.ts:60` 为 mock 音频类构造器内 `instance = this`（对应条目所述 `typescript/no-this-alias` 有意放行）。两行其余文本与他包引用未动 |
| `docs/standards/2-common-能力降级.md` | 降级点登记表无 `dsh-session-notification` 行，未改 |
| `docs/standards/2-client-配置页形态.md` | 本包 1 条（`:126`）引用 `packages/dsh-session-notification/tests/client/behaviors/custom-audio.spec.ts`（恒等面测试，无行号），文件存在，未改 |
| `docs/limits/session-notification.md` 与其余 `docs/limits/*.md` | 仅提及包名/README 链接/设置命名空间/路由路径，无旧 Node 面路径，未改 |
| `packages/dsh-plugin-shared/README.md` | `:112`、`:113` 的 `writeBytes` / `writeEmpty` 行本包路径已改为 `src/host/routes/voice.ts`（目标存在）；同表其他行本包仅引用 client/identity 路径或包短名，未改 |
| `packages/dsh-session-notification/README.md` | `:56` 的 3 个测试路径已带 `host/`（目标均存在）；`:115` 的 `src/host/behaviors/config.ts` 存在；其余 `src/client/**`、`tests/client/**` 引用为恒等面 |
| `packages/dsh-session-notification/cordis.patch.yml` | 仅包名/安装命令，无旧 Node 面路径，未改 |

- 全库旧路径正则扫描确认未越界改他包条目、条款语义、冻结/历史文件；标准文档仅本包 2 行 3 处行号后缀变化，共享库 README 仅本包 2 行路径变化。

## 5. 包级 `.gitignore` 删除与忽略校验

删除前任务 1 已核对根 `.gitignore` 覆盖 4 个唯一条目；本批 `git rm packages/dsh-session-notification/.gitignore` 后以 `git check-ignore -v` 复核：

| 代表性路径 | `git check-ignore -v` 命中 |
| --- | --- |
| `packages/dsh-session-notification/node_modules/` | `.gitignore:3:node_modules/` |
| `packages/dsh-session-notification/lib/` | `.gitignore:5:lib/` |
| `packages/dsh-session-notification/foo.tsbuildinfo` | `.gitignore:9:*.tsbuildinfo` |
| `packages/dsh-session-notification/.DS_Store` | `.gitignore:29:.DS_Store` |

`packages/dsh-session-notification/.gitignore` 磁盘已不存在，`git status --porcelain` 无 `lib/`、`node_modules/`、`*.tsbuildinfo` 或 `.DS_Store` 新跟踪产物（本批重建的 `lib/` 为根规则忽略的构建产物，未入库）。

## 6. 边界与提交状态

- `git diff HEAD -M --summary`：`delete mode 100644 packages/dsh-session-notification/.gitignore` 与 7 条 `rename`（7 个文件均经 `git mv` 进入暂存区，改名相似度 71%–98%）。
- 本批改动严格限于本包源码/测试/README、删除的 `.gitignore`、`packages/dsh-plugin-shared/README.md` 本包两条路径、`docs/standards/1-common-规则集承载.md` 本包两行行号校正与新增当批证据；未改 `scripts/**`、`AGENTS.md`、共享库源码、`tests/stubs/**`、`src/shared/**`、`docs/plans/**`、`.kiro/specs/**` 既有文件、版本号、lockfile 或规则条文；`src/client/**` 仅 `voice-cache.ts:2` 注释路径文本。
- 未创建提交，未改 `tasks.md`，未触碰 `.kiro/steering/roadmap.md` 既有改动（保持预存 ` M` 状态）；工作区保留本批已暂存/未暂存改动供父控制器评审后提交。本任务新增证据：`task-back/verify-batch-2-dsh-session-notification.md`、`task-back/impl-2.2.md`。

退出码：0
