---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/verify-batch-3-dsh-open-design-mcp.md
---

## 变更摘要

- 以 `git mv` 渲染 19 个 moved 映射：`src/behaviors/*`、`src/routes/*`（含 `src/routes/shared/route-face.ts` 拍平为 `src/host/routes/route-face.ts`）→ `src/host/`；`tests/behaviors/*`、`tests/routes/*` → `tests/host/`，`git diff HEAD -M --summary` 19 条 rename（R077–R098），无删除后重建
- PathMap 56 项（19 moved / 37 identity）复核通过：oldPath 在 HEAD 均存在、newPath 去重 56 且工作区均存在、moved 旧路径 19/19 已移除、恒等面 37/37 未被映射改写；拍平目标位置迁移前无同名文件（无覆盖）
- 重写相对说明符、`@module` 标签（Node 面 `<包名>/host/<面>/<模块>`，`client`/`shared`/根入口/版本标签 `@module` 改动数 0）、路径与注释文本；`src/index.ts` 6 条 import 与 `Config` 再导出改 `./host/...`，导出名集合 `Config,apply,inject,name` 与基线逐项相同
- 同步本包活文档：包 README（`:58,62,64,68,70,95` 7 处）、`cordis.patch.yml:6`、共享库 README`:71`、`2-common-能力降级.md:79`（路径 + 行号 `69/26`）、`2-client-配置页形态.md:258,286`（路径 + 本包可映射源码行号）；`1-common-规则集承载.md` 无本包条目、`docs/limits/open-design-mcp.md` 无旧路径，未改
- 本包无包级 `.gitignore`（未删未建）；`git check-ignore -v` 确认 `node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store` 仍命中根 `.gitignore` L3/L5/L9/L29（4/4）
- 上游 `R-2-CM-PKG-7` 修复后原阻塞解除：`7a5b7306` 把动作文件判定改为按动作定义计数（定义数为 0 的共用助手不算动作文件），`8602ada3` 同步判据说明；`route-face.ts` 因此不再要求进 `routes/index.ts` 清单，`check-repo` 本包命中 0。本批未改 `scripts/**`、未给 `routes/index.ts` 加条目/导入
- 格式收口：`pnpm fmt:check` 报本批改过的 `packages/dsh-plugin-shared/README.md` 不合规，`pnpm exec oxfmt --write` 后 758 文件全绿；实际改动为同表列宽重排（本包路径行内容 + 他包两行纯空白，`git diff -w` 仅 1 行内容变更），该文件 HEAD 版本本就不过 `oxfmt --check`，属既有格式债
- 验证：typecheck RC=0；test RC=0（25 文件 / 295 用例，与基线一致）；`check-standards` RC=0；`fmt:check` RC=0；8 包 580 文件 1916 条相对说明符未解析 0；`check-repo` RC=1 但本包 0 命中（242 处全为未迁包存量）
- 未创建提交、未改 `tasks.md`、未 reset、未触碰 `.kiro/steering/roadmap.md` 既有改动；`src/client/**`、`src/shared/**`（除 `paste.ts` 注释文本）、`tests/stubs/**` 等冻结面未改

## 证据明细

| 项 | 命令 / 结果 | 证据位置 |
| --- | --- | --- |
| PathMap 校验 | 56 文件，19 moved / 37 identity；old 在 HEAD 全存在、new 去重 56 且工作区存在、moved 19/19 已移除、拍平无冲突 | `task-back/verify-batch-3-dsh-open-design-mcp.md` §1 |
| 改动面与改名 | `git diff HEAD -M --summary`：19 条 rename（77%–98%），0 删除 / 0 新建；本批 27 路径改动 + 2 证据文档 | 同上 §2 / §6 |
| 包内验证 | `pnpm -C packages/dsh-open-design-mcp typecheck` RC=0；`test --maxWorkers=1` RC=0，Test Files 25 passed / Tests 295 passed（基线 25/295） | 同上 §3 |
| 规则面检查 | `node scripts/check-standards.mjs` RC=0；`pnpm fmt:check` RC=0（758 文件）；`node scripts/check-repo.mjs` RC=1 但本包 0 命中（242 处：cost-panel 100、figma-mcp 36、git-worktree 57、open-in-editor 32、prompt-hub 17） | 同上 §3 / §5 |
| 相对 import / 导出集 | 8 包 580 文件、1916 条相对 import/export/`vi.mock` 说明符未解析 0；导出名集合逐包不变（8/8 SAME），本包 `Config,apply,inject,name` | 同上 §3 |
| 结构 / 残留 | `src/host/{behaviors,routes}`（11 文件）、`tests/host/{behaviors,routes}`（8 文件）仅文件、无 `shared/` 子目录、仓根相对最大深度 6；旧面目录已不存在；全库活引用旧路径 0，唯一残留为 `2-common-能力降级.md:23` 带日期负例（需求 4.8 例外） | 同上 §3 |
| 忽略规则 | 本包无 `.gitignore`；`git check-ignore -v` 4/4 命中根 `.gitignore` L3/L5/L9/L29 | 同上 §3 |
| 标准文档行号核对 | `2-common-能力降级.md:79` → `assembly.ts:69`/`registration.ts:26` 实读均为 `ctx.get('mcpManager')`；`2-client-配置页形态.md:258` → `shared/server.ts:24-28` 五支联合、`status.ts:33` `foldState`、`card-model.ts:63` `StatusTone`、`:80` `statusToneOf`；`:286` → `card-model.ts:105` `summaryOf`、`status.ts:22` `command`、`i18n:92/93/95/96/97/119`、测试 `:386-394` | 同上 §4 |
| 上游修复复核 | `7a5b7306` + `8602ada3`；`check-repo` 本包原命中消失；`routes/index.ts` 无新增 import/清单条目 | 同上 §5 |
| 提交状态 | 未创建提交；`git mv` 与改动保留在工作区/暂存区；未改 `tasks.md`、roadmap、冻结面 | 同上 §6 |

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 3.1
- TASK_BRIEF: 将 dsh-open-design-mcp Node 面整面迁入 `src/host/`、`src/routes/shared/route-face.ts` 拍平到 `src/host/routes/route-face.ts`、tests 镜像迁入 `tests/host/`，恒等面与转出集合/用例数不变，同步路径/模块标签/活文档行号；`check-repo` 本包命中归零
- FILES_CHANGED: docs/standards/2-client-配置页形态.md, docs/standards/2-common-能力降级.md, packages/dsh-plugin-shared/README.md, packages/dsh-open-design-mcp/README.md, packages/dsh-open-design-mcp/cordis.patch.yml, packages/dsh-open-design-mcp/src/index.ts, packages/dsh-open-design-mcp/src/shared/paste.ts, packages/dsh-open-design-mcp/tests/client/components/settings/draft-invalid-route.spec.ts, packages/dsh-open-design-mcp/src/behaviors/*→src/host/behaviors/*（6）, packages/dsh-open-design-mcp/src/routes/*→src/host/routes/*（5，含 routes/shared/route-face.ts→host/routes/route-face.ts）, packages/dsh-open-design-mcp/tests/behaviors/*→tests/host/behaviors/*（7）, packages/dsh-open-design-mcp/tests/routes/index.spec.ts→tests/host/routes/index.spec.ts, .kiro/specs/20261216-directory-structure-migration/task-back/verify-batch-3-dsh-open-design-mcp.md, .kiro/specs/20261216-directory-structure-migration/task-back/impl-3.1.md
- REQUIREMENTS_CHECKED: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3
- DESIGN_CHECKED: File Structure Plan, System Flows F1/F2, Components and Interfaces（Mapping 契约、引用同步契约、PathMap 分批映射表、约束与实现说明）, Testing Strategy, Error Handling
- RED_PHASE_OUTPUT: N/A（机械搬迁，非行为类任务）；等价证明为迁移前后用例数 25/295 与 `src/index.ts` 导出集合逐项不变
- TESTS_RUN: `pnpm -C packages/dsh-open-design-mcp typecheck` RC=0；`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=0（25 文件/295 用例）；`node scripts/check-standards.mjs` RC=0；`pnpm fmt:check` RC=0（758 文件）；`node scripts/check-repo.mjs` RC=1，本包 0 命中，242 处为未迁包存量；8 包相对说明符 1916 条未解析 0
- CONCERNS: `2-client-配置页形态.md:258,286` 仍含 20261215 改版前的陈旧符号（`BadgeTone`/`badgeOf`/`badge` CSS 行段、已移除的 `statusUnparsedInvalidJson` 等键），属迁移前存量文档漂移，本次仅按迁移范围改路径与可映射行号；`packages/dsh-plugin-shared/README.md` 的 `oxfmt --write` 顺带重排了他包两行的纯空白填充（内容未变）
- EVIDENCE: .kiro/specs/20261216-directory-structure-migration/task-back/verify-batch-3-dsh-open-design-mcp.md（PathMap 校验、改动面、验证命令与 RC、行号核对、上游修复复核）、.kiro/specs/20261216-directory-structure-migration/task-back/impl-3.1.md（本回执）
