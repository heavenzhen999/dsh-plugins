# 实现计划

- [x] 1. 基线：安装依赖并记录迁移前快照
  - 在 worktree 运行 `pnpm install --frozen-lockfile`，确认退出码为 0；记录当前 `git rev-parse HEAD` 作为迁移前 HEAD 基线
  - 逐包运行 `pnpm -C packages/<pkg> typecheck` 与 `pnpm -C packages/<pkg> test`（全包运行，`-- <name>` 过滤不生效），记录 8 个插件包各自的测试文件数、用例数与 typecheck 结果
  - 记录 8 包 `src/index.ts` 全部转出说明符/导出名集合作为迁移前对照，以及 `node scripts/check-repo.mjs` 迁移前存量红点分类计数（旧布局与 7 份包级 `.gitignore`）；读取 8 包 `git ls-files` 的 `src/`、`tests/` 布局与二级目录清单，核对 13 个二级目录及 `commands/`、`tools/`、`routes/` 的实际存在情况
  - 核对根 `.gitignore` 已覆盖 7 份包级 `.gitignore` 的全部条目（`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`），记录核对结果；以上基线写入 `task-back/verify-baseline.md`，随第 1 个迁移批次（2.1）的提交收录；不修改任何已跟踪文件、不删除包级 `.gitignore`、不提交
  - 可观察完成：`pnpm install --frozen-lockfile` 退出码 0；`task-back/verify-baseline.md` 含所检 HEAD、8 包 typecheck/test 计数、`src/index.ts` 转出集合、check-repo 分类计数与根 `.gitignore` 覆盖核对；`git status --porcelain` 无本任务产生的已跟踪文件改动
  - _Requirements: 1.3, 5.2, 6.2, 7.1_

- [x] 2. 小包批次迁移：无二级目录
- [x] 2.1 迁移 dsh-ui-plus 并提交本批
  - 由该包 `git ls-files` 的实际面生成 PathMap：整面 `src/<面>/**` → `src/host/<面>/**`、`tests/<面>/**` → `tests/host/<面>/**`；`src/index.ts`、`src/version.ts`、`src/client/**`、`src/shared/**`、`tests/client/**`、`tests/shared/**`、`tests/stubs/**` 与根级 spec/辅助保持恒等
  - 留存 PathMap 校验结果（写入本批证据）：oldPath 迁移前均存在、newPath 互不重复且迁移后均存在、恒等面未被映射改写
  - 用 `git mv` 整面迁入并保留改名历史；按 PathMap 重写相对 import、`new URL(...)` 字符串、路径断言与仓根路径注释，同步 Node 面 `@module` 标签为 `<包名>/host/<面>/<模块>`；`src/index.ts` 转出说明符改 `./host/...` 且转出集合不变；`client`/`shared`/根入口与版本模块标签保持；不改逻辑与无关行（本包无二级目录）
  - 同步本包活文档引用（包 README、共享库 README、三份标准文档与 `docs/limits` 中本包对应条目）为迁移后真实路径与行号；`cordis.patch.yml` 若含旧路径同步；删除本包级 `.gitignore`，删除后用 `git check-ignore` 确认代表性路径（`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`）仍被根 `.gitignore` 忽略；共享/标准文档只改本包对应条目行（不改他包条目、条款语义或其他行），改后以全库旧路径正则扫描确认未越界误改，并逐条核对 `路径:行号` 仍指向同一符号；不改冻结面与规则面
  - 若本批搬迁暴露规则判据缺口，或断点只能落在 `src/client/**`、`src/shared/**`、共享库源码、`docs/plans/**` 等冻结面，停下并回报上游 `20261216-directory-structure-rules`，不越界修改
  - 批内验证：`pnpm -C packages/dsh-ui-plus typecheck`、`pnpm -C packages/dsh-ui-plus test` RC=0 且文件数/用例数与基线一致；8 包相对 import 只读解析扫描无未解析说明符且 `src/index.ts` 转出集合不变；`node scripts/check-repo.mjs` 无 `packages/dsh-ui-plus/` 命中；该包旧 Node 面路径残留扫描无未解释命中；目录枚举确认 `src/host/` 与 `tests/host/` 面内仅文件、深度 ≤6；逐条核对标准文档中本包 `路径:行号` 仍指向同一符号（读目标文件对应行）；写入 `task-back/verify-batch-1-dsh-ui-plus.md`
  - 以一次提交落库本批改动（仅本包源码、测试、README、共享活文档本包条目、删除的 `.gitignore`、迁移前基线 `task-back/verify-baseline.md` 与当批证据；`--no-verify` 并在提交说明登记剩余批次；提交首行符合 `<type>(<scope>): <subject>` 且 ≤72 字符）；可观察完成：本批提交落库、全部验证通过、工作区无本批残留
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 2.2 迁移 dsh-session-notification 并提交本批
  - 由该包实际面生成 PathMap 并整面迁入 `src/host/<面>/`、`tests/host/<面>/`（本包无二级目录），保留 `src/index.ts`、`src/version.ts`、`client/`、`shared/`、`tests/stubs/` 与根级 spec/辅助恒等
  - 留存 PathMap 校验结果（写入本批证据）：oldPath 迁移前均存在、newPath 互不重复且迁移后均存在、恒等面未被映射改写
  - 用 `git mv` 保留改名历史；按 PathMap 重写相对 import、`new URL(...)` 字符串、路径断言/注释与 Node 面 `@module` 标签；`src/index.ts` 转出改 `./host/...` 且转出集合不变；不改逻辑与无关行
  - 同步本包活文档引用（包 README、共享库 README、三份标准文档与 `docs/limits` 中本包对应条目）为迁移后真实路径与行号，同步 `cordis.patch.yml` 旧路径（如有）；删除本包级 `.gitignore`，删除后用 `git check-ignore` 确认代表性路径（`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`）仍被根 `.gitignore` 忽略；共享/标准文档只改本包对应条目行（不改他包条目、条款语义或其他行），改后以全库旧路径正则扫描确认未越界误改，并逐条核对 `路径:行号` 仍指向同一符号；不改冻结面与规则面
  - 若本批搬迁暴露规则判据缺口，或断点只能落在 `src/client/**`、`src/shared/**`、共享库源码、`docs/plans/**` 等冻结面，停下并回报上游 `20261216-directory-structure-rules`，不越界修改
  - 批内验证：`pnpm -C packages/dsh-session-notification typecheck` 与 `test` RC=0 且计数与基线一致；8 包相对 import 可解析、`src/index.ts` 转出集合不变；`node scripts/check-repo.mjs` 无 `packages/dsh-session-notification/` 命中；该包旧路径残留扫描无未解释命中；目录枚举与深度 ≤6；逐条核对标准文档中本包 `路径:行号` 仍指向同一符号（读目标文件对应行）；写入 `task-back/verify-batch-2-dsh-session-notification.md`
  - 以一次提交落库本批（仅本包源码、测试、README、共享活文档本包条目、删除的 `.gitignore` 与当批证据；`--no-verify` 并登记剩余批次；提交首行合规 ≤72 字符）；可观察完成：本批提交落库、验证通过、工作区无本批残留
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 3. 含二级目录的小包批次迁移
- [x] 3.1 迁移 dsh-open-design-mcp 并提交本批
  - 生成 PathMap：整面迁入 `src/host/<面>/` 与 `tests/host/<面>/`，拍平 `src/routes/shared/` 到 `src/host/routes/`；根入口与版本、`client/`、`shared/`、`tests/stubs/` 与根级 spec/辅助恒等
  - 留存 PathMap 校验结果（写入本批证据）：oldPath 迁移前均存在、newPath 互不重复且迁移后均存在、恒等面未被映射改写；若拍平目标位置已有同名文件，停下记录按语义重命名的旧→新映射并回报待人工确认，不覆盖
  - 用 `git mv` 整面迁入与拍平并保留历史；按 PathMap 重写相对 import、`new URL(...)` 字符串、路径断言/注释与 Node 面 `@module` 标签；`src/index.ts` 转出改 `./host/...` 且集合不变；同步 `cordis.patch.yml` 中的旧 `src/behaviors/config.ts` 注释路径；本包无包级 `.gitignore`，不删不建
  - 同步本包活文档引用（包 README、共享库 README、三份标准文档与 `docs/limits` 中本包对应条目）为迁移后真实路径与行号；共享/标准文档只改本包对应条目行（不改他包条目、条款语义或其他行），改后以全库旧路径正则扫描确认未越界误改，并逐条核对 `路径:行号` 仍指向同一符号；不改冻结面与规则面
  - 若本批搬迁暴露规则判据缺口，或断点只能落在 `src/client/**`、`src/shared/**`、共享库源码、`docs/plans/**` 等冻结面，停下并回报上游 `20261216-directory-structure-rules`，不越界修改
  - 批内验证：`pnpm -C packages/dsh-open-design-mcp typecheck` 与 `test` RC=0 且计数与基线一致；8 包相对 import 可解析、`src/index.ts` 转出集合不变；`node scripts/check-repo.mjs` 无 `packages/dsh-open-design-mcp/` 命中；本包旧路径残留扫描无未解释命中；目录枚举确认面内仅文件（无 `shared/` 子目录）与深度 ≤6；逐条核对标准文档中本包 `路径:行号` 仍指向同一符号（读目标文件对应行）；写入 `task-back/verify-batch-3-dsh-open-design-mcp.md`
  - 以一次提交落库本批（仅本包源码、测试、README、cordis.patch.yml、共享活文档本包条目与当批证据；`--no-verify` 并登记剩余批次；提交首行合规 ≤72 字符）；可观察完成：本批提交落库、验证通过、工作区无本批残留
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 3.2 迁移 dsh-open-in-editor 并提交本批
  - 生成 PathMap：整面迁入 `src/host/<面>/` 与 `tests/host/<面>/`，拍平 `src/behaviors/core/` 与 `src/routes/shared/`；其余保持恒等
  - 留存 PathMap 校验结果（写入本批证据）：oldPath 迁移前均存在、newPath 互不重复且迁移后均存在、恒等面未被映射改写；若拍平目标位置已有同名文件，停下记录按语义重命名的旧→新映射并回报待人工确认，不覆盖
  - 用 `git mv` 整面迁入与拍平并保留历史；按 PathMap 重写相对 import、`new URL(...)`、路径断言/注释与 Node 面 `@module` 标签；`src/index.ts` 转出改 `./host/...` 且集合不变；同步包 README 与 `cordis.patch.yml`（如有旧路径）；删除本包级 `.gitignore`，删除后用 `git check-ignore` 确认代表性路径（`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`）仍被根 `.gitignore` 忽略
  - 同步本包活文档引用（包 README、共享库 README、三份标准文档与 `docs/limits` 中本包对应条目）为迁移后真实路径与行号；共享/标准文档只改本包对应条目行（不改他包条目、条款语义或其他行），改后以全库旧路径正则扫描确认未越界误改，并逐条核对 `路径:行号` 仍指向同一符号；不改冻结面与规则面
  - 若本批搬迁暴露规则判据缺口，或断点只能落在 `src/client/**`、`src/shared/**`、共享库源码、`docs/plans/**` 等冻结面，停下并回报上游 `20261216-directory-structure-rules`，不越界修改
  - 批内验证：`pnpm -C packages/dsh-open-in-editor typecheck` 与 `test` RC=0 且计数与基线一致；8 包相对 import 可解析、`src/index.ts` 转出集合不变；`node scripts/check-repo.mjs` 无 `packages/dsh-open-in-editor/` 命中；旧路径残留扫描无未解释命中；目录枚举确认面内仅文件与深度 ≤6；逐条核对标准文档中本包 `路径:行号` 仍指向同一符号（读目标文件对应行）；写入 `task-back/verify-batch-4-dsh-open-in-editor.md`
  - 以一次提交落库本批（仅本包源码、测试、README、共享活文档本包条目、删除的 `.gitignore` 与当批证据；`--no-verify` 并登记剩余批次；提交首行合规 ≤72 字符）；可观察完成：本批提交落库、验证通过、工作区无本批残留
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 4. 中包批次迁移
- [x] 4.1 迁移 dsh-figma-mcp 并提交本批
  - 生成 PathMap：整面迁入 `src/host/<面>/` 与 `tests/host/<面>/`，拍平 `src/tools/shared/`、`src/routes/shared/` 与 `tests/tools/shared/`；根入口、版本、`client/`、`shared/`、`stubs` 与根级 spec/辅助恒等
  - 留存 PathMap 校验结果（写入本批证据）：oldPath 迁移前均存在、newPath 互不重复且迁移后均存在、恒等面未被映射改写；若拍平目标位置已有同名文件，停下记录按语义重命名的旧→新映射并回报待人工确认，不覆盖
  - 用 `git mv` 整面迁入与拍平并保留历史；按 PathMap 重写相对 import、`new URL(...)`、路径断言/注释与 Node 面 `@module` 标签；`src/index.ts` 转出改 `./host/...` 且集合不变；同步包 README 与 `cordis.patch.yml`（如有旧路径）；删除本包级 `.gitignore`，删除后用 `git check-ignore` 确认代表性路径（`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`）仍被根 `.gitignore` 忽略
  - 同步本包活文档引用（包 README、共享库 README、三份标准文档与 `docs/limits` 中本包对应条目）为迁移后真实路径与行号；共享/标准文档只改本包对应条目行（不改他包条目、条款语义或其他行），改后以全库旧路径正则扫描确认未越界误改，并逐条核对 `路径:行号` 仍指向同一符号；不改冻结面与规则面
  - 若本批搬迁暴露规则判据缺口，或断点只能落在 `src/client/**`、`src/shared/**`、共享库源码、`docs/plans/**` 等冻结面，停下并回报上游 `20261216-directory-structure-rules`，不越界修改
  - 批内验证：`pnpm -C packages/dsh-figma-mcp typecheck` 与 `test` RC=0 且计数与基线一致；8 包相对 import 可解析、`src/index.ts` 转出集合不变；`node scripts/check-repo.mjs` 无 `packages/dsh-figma-mcp/` 命中；旧路径残留扫描无未解释命中；目录枚举确认面内仅文件与深度 ≤6；逐条核对标准文档中本包 `路径:行号` 仍指向同一符号（读目标文件对应行）；写入 `task-back/verify-batch-5-dsh-figma-mcp.md`
  - 以一次提交落库本批（仅本包源码、测试、README、共享活文档本包条目、删除的 `.gitignore` 与当批证据；`--no-verify` 并登记剩余批次；提交首行合规 ≤72 字符）；可观察完成：本批提交落库、验证通过、工作区无本批残留
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 4.2 迁移 dsh-git-worktree 并提交本批
  - 生成 PathMap：整面迁入 `src/host/<面>/` 与 `tests/host/<面>/`，拍平 `src/behaviors/core/`、`src/tools/shared/`、`src/routes/shared/` 与 `tests/behaviors/core/`；其余恒等
  - 留存 PathMap 校验结果（写入本批证据）：oldPath 迁移前均存在、newPath 互不重复且迁移后均存在、恒等面未被映射改写；若拍平目标位置已有同名文件，停下记录按语义重命名的旧→新映射并回报待人工确认，不覆盖
  - 用 `git mv` 整面迁入与拍平并保留历史；按 PathMap 重写相对 import、`new URL(...)`、路径断言/注释与 Node 面 `@module` 标签；`src/index.ts` 转出改 `./host/...` 且集合不变；同步包 README 与 `cordis.patch.yml`（如有旧路径）；删除本包级 `.gitignore`，删除后用 `git check-ignore` 确认代表性路径（`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`）仍被根 `.gitignore` 忽略
  - 同步本包活文档引用（包 README、共享库 README、`docs/limits/git-worktree.md`、三份标准文档中本包条目）为迁移后真实路径与行号，`docs/limits/git-worktree.md` 的版本号与限制描述文本不变；共享/标准文档只改本包对应条目行（不改他包条目、条款语义或其他行），改后以全库旧路径正则扫描确认未越界误改，并逐条核对 `路径:行号` 仍指向同一符号；不改冻结面与规则面
  - 若本批搬迁暴露规则判据缺口，或断点只能落在 `src/client/**`、`src/shared/**`、共享库源码、`docs/plans/**` 等冻结面，停下并回报上游 `20261216-directory-structure-rules`，不越界修改
  - 批内验证：`pnpm -C packages/dsh-git-worktree typecheck` 与 `test` RC=0 且计数与基线一致；8 包相对 import 可解析、`src/index.ts` 转出集合不变；`node scripts/check-repo.mjs` 无 `packages/dsh-git-worktree/` 命中；旧路径残留扫描无未解释命中；目录枚举确认面内仅文件与深度 ≤6；逐条核对标准文档中本包 `路径:行号` 仍指向同一符号（读目标文件对应行）；写入 `task-back/verify-batch-6-dsh-git-worktree.md`
  - 以一次提交落库本批（仅本包源码、测试、README、`docs/limits/git-worktree.md` 路径行、共享活文档本包条目、删除的 `.gitignore` 与当批证据；`--no-verify` 并登记剩余批次；提交首行合规 ≤72 字符）；可观察完成：本批提交落库、验证通过、工作区无本批残留
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 5. 大包批次迁移
- [x] 5.1 迁移 dsh-prompt-hub 并提交本批
  - 生成 PathMap：整面迁入 `src/host/<面>/` 与 `tests/host/<面>/`，拍平 `src/routes/shared/`；其余恒等
  - 留存 PathMap 校验结果（写入本批证据）：oldPath 迁移前均存在、newPath 互不重复且迁移后均存在、恒等面未被映射改写；若拍平目标位置已有同名文件，停下记录按语义重命名的旧→新映射并回报待人工确认，不覆盖
  - 用 `git mv` 整面迁入与拍平并保留历史；按 PathMap 重写相对 import、`new URL(...)`、路径断言/注释与 Node 面 `@module` 标签；`src/index.ts` 转出改 `./host/...` 且集合不变；同步包 README 与 `cordis.patch.yml`（如有旧路径）；删除本包级 `.gitignore`，删除后用 `git check-ignore` 确认代表性路径（`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`）仍被根 `.gitignore` 忽略
  - 同步本包活文档引用（包 README、共享库 README、三份标准文档与 `docs/limits` 中本包对应条目）为迁移后真实路径与行号；共享/标准文档只改本包对应条目行（不改他包条目、条款语义或其他行），改后以全库旧路径正则扫描确认未越界误改，并逐条核对 `路径:行号` 仍指向同一符号；不改冻结面与规则面
  - 若本批搬迁暴露规则判据缺口，或断点只能落在 `src/client/**`、`src/shared/**`、共享库源码、`docs/plans/**` 等冻结面，停下并回报上游 `20261216-directory-structure-rules`，不越界修改
  - 批内验证：`pnpm -C packages/dsh-prompt-hub typecheck` 与 `test` RC=0 且计数与基线一致；8 包相对 import 可解析、`src/index.ts` 转出集合不变；`node scripts/check-repo.mjs` 无 `packages/dsh-prompt-hub/` 命中；旧路径残留扫描无未解释命中；目录枚举确认面内仅文件与深度 ≤6；逐条核对标准文档中本包 `路径:行号` 仍指向同一符号（读目标文件对应行）；写入 `task-back/verify-batch-7-dsh-prompt-hub.md`
  - 以一次提交落库本批（仅本包源码、测试、README、共享活文档本包条目、删除的 `.gitignore` 与当批证据；`--no-verify` 并登记剩余批次；提交首行合规 ≤72 字符）；可观察完成：本批提交落库、验证通过、工作区无本批残留
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 5.2 迁移 dsh-cost-panel 并提交本批
  - 生成 PathMap：整面迁入 `src/host/<面>/` 与 `tests/host/<面>/`，拍平 `src/behaviors/balance/`、`src/behaviors/usage/`、`src/routes/shared/`、`src/tools/shared/` 以及 `tests/behaviors/balance/`、`tests/behaviors/usage/`、`tests/routes/shared/`；其余恒等
  - 留存 PathMap 校验结果（写入本批证据）：oldPath 迁移前均存在、newPath 互不重复且迁移后均存在、恒等面未被映射改写；若拍平目标位置已有同名文件，停下记录按语义重命名的旧→新映射并回报待人工确认，不覆盖
  - 用 `git mv` 整面迁入与拍平并保留历史；按 PathMap 重写相对 import、`new URL(...)`、路径断言/注释与 Node 面 `@module` 标签；`src/index.ts` 转出改 `./host/...` 且集合不变；同步包 README 与 `cordis.patch.yml`（如有旧路径）；删除本包级 `.gitignore`，删除后用 `git check-ignore` 确认代表性路径（`node_modules/`、`lib/`、`*.tsbuildinfo`、`.DS_Store`）仍被根 `.gitignore` 忽略
  - 同步本包活文档引用（包 README、共享库 README、`docs/limits/cost-panel.md`、三份标准文档中本包条目）为迁移后真实路径与行号，`docs/limits/cost-panel.md` 的版本号与限制描述文本不变；共享/标准文档只改本包对应条目行（不改他包条目、条款语义或其他行），改后以全库旧路径正则扫描确认未越界误改，并逐条核对 `路径:行号` 仍指向同一符号；不改冻结面与规则面
  - 若本批搬迁暴露规则判据缺口，或断点只能落在 `src/client/**`、`src/shared/**`、共享库源码、`docs/plans/**` 等冻结面，停下并回报上游 `20261216-directory-structure-rules`，不越界修改
  - 批内验证：`pnpm -C packages/dsh-cost-panel typecheck` 与 `test` RC=0 且计数与基线一致；8 包相对 import 可解析、`src/index.ts` 转出集合不变；`node scripts/check-repo.mjs` 无 `packages/dsh-cost-panel/` 命中；旧路径残留扫描无未解释命中；目录枚举确认面内仅文件与深度 ≤6；逐条核对标准文档中本包 `路径:行号` 仍指向同一符号（读目标文件对应行）；写入 `task-back/verify-batch-8-dsh-cost-panel.md`
  - 以一次提交落库本批（仅本包源码、测试、README、`docs/limits/cost-panel.md` 路径行、共享活文档本包条目、删除的 `.gitignore` 与当批证据；`--no-verify` 并登记剩余批次；提交首行合规 ≤72 字符）；可观察完成：本批提交落库、验证通过、工作区无本批残留
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 6. 收尾：特性级校验
- [x] 6.1 全量套件与覆盖矩阵
  - 在 8 个迁移批次全部提交后的最终迁移提交状态运行一次 `pnpm check:all`（9 项：lint、fmt:check、check:repo、check:standards、check:gate、check:git、typecheck、test、build）与 `node scripts/check-repo.mjs`，输出落盘为验证证据 `task-back/verify-full.md`：首行给出所检 HEAD、`RC` 与失败清单，末行为退出码
  - 逐条给出 34 条需求 ID 的实现位与测试位（机械判据以 `check-repo` 零违规、包测试与批内审计扫描为准），列出未满足项
  - 核对 8 包测试文件数/用例数与 `task-back/verify-baseline.md` 基线一致；以 `git diff -M <基线 HEAD>..HEAD` 与 `git log --follow` 核对搬迁仅路径/注释差异、改名历史可达迁移前提交；逐条核对三份标准文档活引用 `路径:行号` 仍指向同一符号
  - 白名单/不变面审计：`scripts/**`、`AGENTS.md`、规则条文、`src/client/**`、`src/shared/**`（仅 4.1 注释文本）、共享库源码、`tests/stubs/**`、`docs/plans/**`、既有 spec 产物、`.kiro/steering/**`、`docs/todo/**`、版本与 lockstep 文件、`package.json`/锁文件零改动；白名单例外仅 6 份包 README、共享库 README、两份 limits、三份标准文档指定活引用行与 `src/**` 的路径注释/转出说明符
  - 跨任务一致性核对：同一契约在条款、判据、索引与迁移改动中无矛盾
  - 设计端到端对齐核对：design.md 的 C1–C5、PathMap 契约、批次边界与冻结面审计均有落点
  - 可观察完成：`task-back/verify-full.md` 存在，记录所检 HEAD，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 6.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟（按 design 记为不适用：本次仅目录与路径/注释改动，由 `build` 与包测试覆盖可编译性）、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

- [x] 6.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 6.1、6.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 以单独收口证据提交收录 `task-back/**` 证据与 spec 产物（仅 `.kiro/specs/20261216-directory-structure-migration/**` 文档；`--no-verify` 并在提交说明登记只含 spec 证据；提交首行合规；不改任何代码/规则/包文件；证据记录所检 HEAD 且代码状态未变，不重跑全量）
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3_

## Implementation Notes

- 共享库 README 中通配条目（如 `packages/*/src/routes/shared/route-face.ts`）未被按包批次逐行覆盖，收尾前需按迁移后真实路径（`packages/*/src/host/routes/route-face.ts`）更新核对。
- `dsh-git-worktree/README.md` 的 `src/host/*`、`tests/host/*` 属更早布局遗留（与本次 PathMap 无一一对应），本迁移不改，另立文档任务。

## 收口证据（任务 6.3）

- 证据清单：`task-back/evidence-manifest.md`（所检 HEAD、迁移/规则提交边界、`task-back/**` 索引与复跑口径）
- 全量门禁：`task-back/verify-full.md`——所检 HEAD `56cd0fd7`，`pnpm check:all` RC=0（9/9）、`node scripts/check-repo.mjs` RC=0，结论 `GO`（34/34 条需求满足，未满足项无）
- 完成断言：`task-back/complete-assertion.md`——`FEATURE_GO`
- 评审：`task-back/review-6.1.md`、`task-back/review-6.2.md`（均 `APPROVED`）；任务 6.3 复评新增的 `task-back/review-6.3.md` 随本收口证据提交收录
- 复跑命令（须在仓库根运行）：`pnpm check:all` → 预期退出码 0；`node scripts/check-repo.mjs` → 预期退出码 0
- 证据复用口径：全量门禁只在 HEAD `56cd0fd7` 跑过一次；6.2 断言与 6.3 复核读的是同一份 `task-back/verify-full.md`，未各跑一次、未重跑全量
