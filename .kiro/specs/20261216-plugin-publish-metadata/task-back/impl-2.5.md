---
STATUS: READY_FOR_REVIEW
TASK: 2.5
RC: 0
EVIDENCE: 8 包 locale-meta 定向测试（vitest run tests/locale-meta.spec.ts --maxWorkers=1）RED 各 3 failed / 2 passed → GREEN 各 5 passed (5)，8/8 RC=0；三处文案对齐与旧文案零残留校验脚本通过；oxlint 0 errors / 0 warnings、oxfmt --check 全通过；24 个变更文件均在允许范围内（locale/en.json、locale/zh.json、tests/locale-meta.spec.ts）
---

# 任务 2.5 实现回执

## 变更摘要

- 确认依赖 2.4：8 个非共享包的 `package.json.description` 已与 `design.md` Data Models → Package Manifest Contract 的逐包文案表英文句逐字一致，本任务未修改任何 `package.json`。
- 更新 8 个包（`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`）的 `locale/en.json` 与 `locale/zh.json`：仅替换 `meta.description` 为文案表对应英文/中文句；`meta.title` 保留现值；文案不含 `Private`、`local-only`。
- 同步更新 8 份 `tests/locale-meta.spec.ts`：
  - 精确期望（`EXPECTED_ZH_META` / `EXPECTED_EN_META` 或内联 `toBe`）更新为文案表新文案。
  - 每份新增 1 条断言：`package.json` 的 `description` 与 `locale/en.json` 的 `meta.description` 逐字相等（`expect(pkg.description).toBe(...)`），并给各测试读取的 manifest 类型补上 `description` 字段。
  - 保留非空字符串断言、`exports['./locale/*.json']` 映射断言与 `files` 含 `locale` 断言，未删除或放宽任何既有断言。
- 用 `oxfmt` 对 8 份测试文件做格式整理，未改变测试语义。

## 证据明细

- 实现前确认（2.4 已完成）：脚本逐包比对 `package.json.description` 与文案表英文句，8/8 相等；`git diff` 不含任何 `package.json`。
- RED 阶段（先改测试、未改 locale）：逐包运行
  `pnpm -C packages/<pkg> exec vitest run tests/locale-meta.spec.ts --maxWorkers=1`
  → 8 包均 `RC=1`，各 `Tests 3 failed | 2 passed (5)`：
  - 中/英文 locale 精确断言失败（旧 locale 文案 vs 新期望）；
  - `package.json.description` 与旧 `locale/en.json` 的 `meta.description` 不一致（新 `description` vs 旧 locale 描述）失败。
  - 首次运行 `dsh-git-worktree` 因英文新文案中的 `repository's` 引号导致解析报错，已修正转义后重跑，得到上述 3 failed 的 RED 基线（未改 locale）。
- GREEN 阶段（写入新 locale 后）：同样命令 8 包均 `RC=0`，各 `Tests 5 passed (5)`：
  `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`。
  完整日志位于 `/tmp/green-<pkg>.log`（RED 日志 `/tmp/red-<pkg>.log`）。
- 三处对齐与残留校验（脚本 `/tmp/impl_2_5_verify.py`）：
  - 8 包 `package.json.description` == `locale/en.json.meta.description`，`locale/zh.json.meta.description` 非空，三处均不含 `Private` / `local-only`：`ALIGN_ISSUES []`。
  - 16 条旧文案片段在 8 包 `tests/locale-meta.spec.ts`、`locale/en.json`、`locale/zh.json` 中检索：`OLD_COPY_HITS 0`。
  - `meta.title` 8 包与设计约束列举的现值一致（成本面板/Cost panel、Figma MCP、工作树/Worktree、Open Design MCP、在编辑器中打开/Open in editor、提示词库/Prompt library、声音提醒/Sound notifications、界面增强/UI enhancements）。
- 静态检查：`pnpm exec oxlint --config .oxlintrc.json <8 份 locale-meta.spec.ts>` → `RC=0`（0 warnings / 0 errors）；`pnpm exec oxfmt --check <8 份测试 + 8 份 locale JSON>` → `RC=0`（全部符合格式）。
- 范围核对：`git status --short` 仅 24 个已跟踪修改文件（8 包 × `locale/en.json`、`locale/zh.json`、`tests/locale-meta.spec.ts`）；`git diff --stat` 为 24 files changed, 82 insertions(+), 36 deletions(-)；未改 `package.json`、`tasks.md`、其它包与规则面；未创建提交。
