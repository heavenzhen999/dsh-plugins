RC=0；失败清单：无

# 批次 1 批内验证证据 · dsh-ui-plus（任务 2.1）

- 采集时间：2026-12-17 20:46–21:07 +0800（Asia/Shanghai）
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 所检 HEAD：`161305f3fabf89b9b90c405967ec8548b12d76e8`（`feat(20261216-directory-structure-migration): 基线快照与核验`）
- 评审整改（第 1 轮，2026-12-17）：校正 `docs/standards/1-common-规则集承载.md:76` 本包行号；按需求 4.8 修正残留扫描表述，单列冻结/历史例外并证明活引用命中 0。
- 任务边界：仅迁移 `packages/dsh-ui-plus` 的 Node 面（无二级目录），同步本包活路径引用，校正本包标准文档条目行号，删除包级 `.gitignore`；未创建提交，未改 `tasks.md`，未触碰 `.kiro/steering/roadmap.md` 既有改动。
- 迁移前 `git status --porcelain`：` M .kiro/steering/roadmap.md`（预存）与 `?? .kiro/specs/20261216-directory-structure-migration/task-back/verify-baseline.md`（任务 1 未跟踪证据），无本批改动。

## 1. PathMap 生成与校验

PathMap 来源：迁移前 `git ls-files packages/dsh-ui-plus/src packages/dsh-ui-plus/tests`（32 个已跟踪文件），整面迁移 `src/behaviors/**` → `src/host/behaviors/**`、`tests/behaviors/**` → `tests/host/behaviors/**`，其余按恒等映射；本包无二级目录。

校验结果：

| 校验项 | 结果 |
| --- | --- |
| oldPath 迁移前存在 | 32/32 存在（迁移前 `git ls-files` 枚举并逐项 `fs.existsSync`） |
| newPath 互不重复 | 32 个 newPath 去重后 32 个（无重复） |
| newPath 迁移后存在 | 32/32 存在 |
| moved 旧路径迁移后不存在 | 2/2 已移除（`src/behaviors/config.ts`、`tests/behaviors/config.spec.ts`） |
| 恒等面未被映射改写 | 30/30 identity 的 oldPath == newPath；`git diff HEAD -M --name-status` 中恒等路径仅内容同步，无路径变化 |
| 恒等面分布 | `src/client` 12、`src/shared` 1、`src/index.ts`+`src/version.ts` 2、`tests/client` 9、`tests/stubs` 3、`tests/` 根级 spec 3 |

moved 映射（2 项，均以 `git mv` 保留改名历史）：

| oldPath | newPath | PathMap 校验 |
| --- | --- | --- |
| `packages/dsh-ui-plus/src/behaviors/config.ts` | `packages/dsh-ui-plus/src/host/behaviors/config.ts` | 前存在 / 后存在 / 旧路径已不存在 |
| `packages/dsh-ui-plus/tests/behaviors/config.spec.ts` | `packages/dsh-ui-plus/tests/host/behaviors/config.spec.ts` | 前存在 / 后存在 / 旧路径已不存在 |

恒等 30 项（oldPath = newPath，位置未改）：`src/client/**` 12 文件、`src/index.ts`、`src/shared/config.ts`、`src/version.ts`、`tests/client/**` 9 文件、`tests/locale-meta.spec.ts`、`tests/smoke.spec.ts`、`tests/version.spec.ts`、`tests/stubs/**` 3 文件。

## 2. 改动面与引用同步

`git diff HEAD -M --name-status`（本批相关；不含预存 roadmap 改动）：

```text
M    docs/standards/1-common-规则集承载.md
D    packages/dsh-ui-plus/.gitignore
M    packages/dsh-ui-plus/README.md
M    packages/dsh-ui-plus/src/index.ts
R080 packages/dsh-ui-plus/src/behaviors/config.ts -> packages/dsh-ui-plus/src/host/behaviors/config.ts
M    packages/dsh-ui-plus/src/shared/config.ts
R097 packages/dsh-ui-plus/tests/behaviors/config.spec.ts -> packages/dsh-ui-plus/tests/host/behaviors/config.spec.ts
```

逐文件内容改动（仅路径/模块标签/说明符文本与标准文档本包行号，无逻辑改动）：

| 文件 | 改动 | 依据 |
| --- | --- | --- |
| `packages/dsh-ui-plus/src/index.ts:13` | `export { Config } from './behaviors/config.ts'` → `'./host/behaviors/config.ts'` | 需求 1.3；转出集合不变 |
| `packages/dsh-ui-plus/src/host/behaviors/config.ts` | `@module dsh-ui-plus/behaviors/config` → `@module dsh-ui-plus/host/behaviors/config`；`../shared/config.ts` → `../../shared/config.ts` | 需求 4.9 / 相对说明符重算 |
| `packages/dsh-ui-plus/tests/host/behaviors/config.spec.ts` | `../../src/behaviors/config.ts` → `../../../src/host/behaviors/config.ts`；`../../src/shared/config.ts` → `../../../src/shared/config.ts` | 需求 3.2 / 3.3 / 4.9 |
| `packages/dsh-ui-plus/src/shared/config.ts:11` | 注释 `` `behaviors/config.ts` `` → `` `host/behaviors/config.ts` `` | 需求 4.1（恒等面仅注释路径文本） |
| `packages/dsh-ui-plus/README.md:96` | `` `src/behaviors/config.ts` `` → `` `src/host/behaviors/config.ts` `` | 需求 4.2 |
| `docs/standards/1-common-规则集承载.md:76` | 本包条目行号 `dsh-ui-plus/src/client/components/badge/contracts.ts:111` → `:86`（仅行号后缀；条款与行内其余文本不变） | 需求 4.6 / 4.7（活引用行号校正） |
| `packages/dsh-ui-plus/.gitignore` | 删除（原 4 行：`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`） | 需求 5.1 |

`cordis.patch.yml`、包内配置（`package.json`、`tsconfig*.json`、`tsdown.config.ts`、`vitest.config.ts`）及共享库 README、`docs/limits/**`、其余标准文档中本包无旧 Node 面路径，未改。

## 3. 批内验证命令与结果

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-ui-plus typecheck` | 0 | `tsc --noEmit` 通过 |
| `pnpm -C packages/dsh-ui-plus test --maxWorkers=1` | 0 | Test Files 14 passed (14) / Tests 208 passed (208)，与基线 14/208 一致 |
| `node scripts/check-repo.mjs`（含标准文档行号校正后复跑） | 1 | 合计 277 处，均为其它未迁包存量；`grep -c 'packages/dsh-ui-plus/'` = 0，`grep -ci 'ui-plus'` = 0（基线 283 处 → 277 处，ui-plus 相关命中归零） |
| `node scripts/check-standards.mjs` | 0 | `check:standards通过（19 个族登记、149 条条款、31 条规则登记 / 31 条启用）`，标准文档行号校正后通过 |
| 8 包相对 import 只读解析扫描 | 0 | 8 包（cost-panel/figma-mcp/git-worktree/open-design-mcp/open-in-editor/prompt-hub/session-notification/ui-plus）`src/**`+`tests/**` 相对说明符 1702 条，未解析 0 |
| `src/index.ts` 转出集合比对 | 0 | 迁移前后 8 包导出名集合与说明符逐包 diff：仅 `dsh-ui-plus` 来源路径 `./behaviors/config.ts` → `./host/behaviors/config.ts`；导出名 `Config,apply,name` 不变，其余 7 包完全一致 |
| `@module` 标签扫描 | 0 | `src/host/behaviors/config.ts` 为 `dsh-ui-plus/host/behaviors/config`；`src/client/**`、`src/shared/config.ts`、`src/index.ts`、`src/version.ts` 标签保持不变 |
| 旧 Node 面路径残留扫描（全库原始，含隐藏/忽略） | — | 正则 `dsh-ui-plus/(src\|tests)/(behaviors\|tools\|commands\|routes)(/\|\.)|dsh-ui-plus/behaviors\|ui-plus/(src\|tests)/behaviors` 以 `rg -uuu`（仅排除 `node_modules/**`、`.git/**`）扫描，命中文件全部属于下列例外，无其他文件：① 既有 `.kiro/specs/**` 冻结/历史规格产物与忽略的 `task-back/*.log`（`20261103-spec-config-face-split/tasks.md`、`20261113-prompt-hub/research-form.md`、`20261113-prompt-hub/task-back/review-5.3.md`、`20261216-directory-structure-rules/task-back/impl-*.log`、`20261216-directory-structure-migration/task-back/impl-1.log`）；② 当批证据 `task-back/verify-batch-1-dsh-ui-plus.md`、`task-back/impl-2.1.md`；③ 忽略构建产物 `packages/dsh-ui-plus/lib/index.js`（根 `.gitignore` 的 `lib/` 忽略，非跟踪、不入库）。上述冻结/历史文件均未修改；当批证据按评审要求重建 |
| 旧 Node 面路径残留扫描（活引用） | 0 | `git grep -n -E '<旧路径正则>' -- . ':(exclude).kiro/**' ':(exclude)docs/plans/**' ':(exclude)docs/todo/**'` 无命中（RC=1）；单独对冻结面 `docs/plans/**`、`docs/todo/**`、`.kiro/steering/**` 扫描同样无命中；包内活路径（`rg` 默认尊重 ignore）旧面命中 0（`src/client/behaviors/` 为 client 面合法目录） |
| 目录枚举与深度 | 0 | `src/` 顶层 `client/ index.ts host/ shared/ version.ts`；`src/host/` 顶层仅 `behaviors/`（无根文件）；`src/host/behaviors/` 仅 `config.ts`；`tests/` 顶层 `client/ locale-meta.spec.ts host/ smoke.spec.ts stubs/ version.spec.ts`；`tests/host/behaviors/` 仅 `config.spec.ts`；无旧面目录；面内仅文件、无子目录；面内文件最大深度 6（≤6） |

## 4. 活文档同步与路径/行号核对

| 文档 | 本包条目/引用核对 |
| --- | --- |
| `docs/standards/1-common-规则集承载.md` | 1 条 `dsh-ui-plus` 条目（`:76`）：`dsh-ui-plus/tests/client/components/badge/contracts.spec.ts` 存在；行号已由 `dsh-ui-plus/src/client/components/badge/contracts.ts:111` 校正为 `:86`（仅本包条目行号后缀，条款与行内其余文本不变）。目标行实读：`contracts.ts:86` 为 `* 三段都是**已落地的显示文本**：provider 显示名、模型显示名与思考等级可读名（\`resolveEffort().label\`）——本函数只拼接，`（`formatModelLine` 的 JSDoc 首句）；同文件 `:65-66` 为 `/** 思考等级段的前导分隔：全角空格；它同时承担「第二段与第三段之间」的可见分隔。 */` 与 `const EFFORT_PREFIX = '\u3000'`（全角空格分隔以转义字面量书写，对应条目所述 `provider · model　effort` 三段形态）。原 `:111` 现为 `ModelCatalogModelLike.name` 字段，系既有 `8d70bb0d`（comment-cleaner）后漂移，已校正；无旧 Node 面路径 |
| `packages/dsh-ui-plus/README.md` | `:96` 已改 `src/host/behaviors/config.ts`；README 中 4 处 `src/**` 引用（`src/client/behaviors/styles.ts`、`src/client/i18n/index.ts`、`src/host/behaviors/config.ts`、`src/shared/config.ts`）均存在 |
| `packages/dsh-plugin-shared/README.md` | 13 处 `dsh-ui-plus` 提及，列出的本包路径仅 `packages/dsh-ui-plus/src/client/index.ts`、`packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx`，均存在且为恒等面；无旧 Node 面路径，未改 |
| `docs/standards/2-common-能力降级.md` | `dsh-ui-plus`/`ui-plus` 命中 0，无本包登记条目，未改 |
| `docs/standards/2-client-配置页形态.md` | 1 条 `dsh-ui-plus` 条目（`:104`）：`packages/dsh-ui-plus/tests/stubs/ui-primitives.ts` 存在；无旧 Node 面路径，未改 |
| `docs/limits/ui-plus.md` | 2 处提及（标题与 README 链接），无 Node 面路径；链接目标 `packages/dsh-ui-plus/README.md` 存在，未改 |
| `packages/dsh-ui-plus/cordis.patch.yml` | 无旧 Node 面路径，未改 |

- 三份标准文档、共享库 README、`docs/limits/**` 中本包无旧 Node 面路径；仅 `docs/standards/1-common-规则集承载.md:76` 的本包行号后缀校正；活引用旧 Node 面路径扫描命中 0，未越界改他包条目或冻结/历史文件。

## 5. 包级 `.gitignore` 删除与忽略校验

删除前任务 1 已核对根 `.gitignore` 覆盖 4 个唯一条目；本批 `git rm packages/dsh-ui-plus/.gitignore` 后以 `git check-ignore -v` 复核：

| 代表性路径 | `git check-ignore -v` 命中 |
| --- | --- |
| `packages/dsh-ui-plus/node_modules/` | `.gitignore:3:node_modules/` |
| `packages/dsh-ui-plus/lib/` | `.gitignore:5:lib/` |
| `packages/dsh-ui-plus/foo.tsbuildinfo` | `.gitignore:9:*.tsbuildinfo` |
| `packages/dsh-ui-plus/.DS_Store` | `.gitignore:29:.DS_Store` |

`packages/dsh-ui-plus/.gitignore` 磁盘已不存在，`git status --porcelain` 无 `lib/`、`node_modules/`、`*.tsbuildinfo` 或 `.DS_Store` 新跟踪产物（`packages/dsh-ui-plus/lib/index.js` 为忽略的既有构建产物，未入库）。

## 6. 边界与提交状态

- `git diff HEAD -M --summary`：`delete mode 100644 packages/dsh-ui-plus/.gitignore`、`rename packages/dsh-ui-plus/src/{ => node}/behaviors/config.ts (80%)`、`rename packages/dsh-ui-plus/tests/{ => node}/behaviors/config.spec.ts (97%)`；改名历史经 `git mv` 进入暂存区。
- 本批改动严格限于本包源码/测试/README、删除的 `.gitignore`、`docs/standards/1-common-规则集承载.md:76` 本包条目行号校正与当批证据；未改 `scripts/**`、`docs/limits/**`、共享库源码、`tests/stubs/**`、`docs/plans/**`、`.kiro/specs/**` 既有文件、版本号与 lockfile，未修改任何冻结/历史文件（`.kiro/specs/**` 既有规格/日志、`docs/plans/**`、`docs/todo/**`、`.kiro/steering/**`），未改 `.kiro/steering/roadmap.md` 既有改动（保持预存的 ` M` 状态）。
- 未创建提交；工作区保留本批已暂存/未暂存改动供父控制器评审后提交。本任务新增证据：`task-back/verify-batch-1-dsh-ui-plus.md`、`task-back/impl-2.1.md`。

退出码：0
