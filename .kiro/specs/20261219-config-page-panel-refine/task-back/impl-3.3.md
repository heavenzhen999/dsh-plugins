---
STATUS: DONE
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log
---

## 变更摘要

- `packages/dsh-figma-mcp/README.md` 第 2 条前置（L18）：把纯文本「已导入 Figwright 插件 **v0.6.0**」改为「已下载并导入 [Figwright 插件 v0.6.0](release URL)」，下载链接与 `src/shared/bridge.ts` 的 `BRIDGE_PLUGIN_RELEASE_URL`（`https://github.com/awdr74100/figwright/releases/tag/v0.6.0`）逐字一致；三条前置步骤、版本要求（Node / pnpm / dsh CLI / Figwright v0.6.0）与「使用前置」标题保留。
- `README.md` 配置卡结构句（L80）：删去「→ 使用前置提示块」，改为「两段之间一条分隔线」，与 3.2 落地的 `params` / `verify` 两段结构一致；「不另设状态段或状态徽章，也不加段落标题」保留。
- `README.en.md` 同两处镜像改写（L21 下载并导入链接、L92-93 配置卡结构句），中英结构对齐，无新旧话语并存。
- 就地改写：未新增段落或补丁式说明；插件详情侧说明、配置/其他章节、`docs/limits/figma-mcp.md` 未动（该文件不承载配置卡段结构描述，全文无「使用前置 / 提示块」表述，无需同步）；未改源码、未改 `tasks.md`、无提交。
- 文档门禁：任务原文命令 `node scripts/check-repo.mjs docs limits` 在本仓已无该脚本（RC=1，ERR_MODULE_NOT_FOUND）；按现役等价入口 `node scripts/check/r-docs/index.mjs` 执行 → RC=0（12 项检查全过）。

目录：变更摘要 L8 · 证据明细 L18 · Status Report L33

## 证据明细

- 派发路由（显式）：model=deepseek-v4.1-flash，reasoning_effort=high。
- 环境：worktree 内 `pnpm install --frozen-lockfile` → RC=0（914ms）。
- 门禁命令与 RC：
  - `node scripts/check-repo.mjs docs limits`（任务原文）→ RC=1：`ERR_MODULE_NOT_FOUND`，`scripts/check-repo.mjs` 不存在；本仓文档门禁已拆分为 `scripts/check/r-docs/index.mjs`（`package.json` 的 `check:docs`），其可传参数是 12 个检查项名（`r-docs-*.mjs` 的 `name`），无 `docs` / `limits` 两个位置参数。
  - `node scripts/check/r-docs/index.mjs`（docs 组等价入口）→ RC=0，末行 `check:docs通过（扫描 12 项）`，无 `R-DOCS-*` 违规（含 `R-DOCS-LINK-TARGET`、`R-DOCS-LINK-REFERENCE`、`R-DOCS-TEXT-CURRENT-DOCS`、`R-DOCS-BILINGUAL`）。
- 链接与常量一致性：两份 README 各 1 处 `https://github.com/awdr74100/figwright/releases/tag/v0.6.0`；常量源为 `BRIDGE_PLUGIN_RELEASE_URL = \`https://github.com/awdr74100/figwright/releases/tag/v${BRIDGE_VERSION}\`` + `BRIDGE_VERSION = '0.6.0'`，拼出值逐字相同。
- 旧表述残留扫描：`grep -c '提示块\|hint block\|使用前置提示'` → `README.md:0`、`README.en.md:0`。
- 保留项核对：`README.md` L15-20 为「使用前置」标题 + 3 条步骤（桌面版 / 下载并导入 v0.6.0 / 在目标文件中运行）；`README.en.md` L18-23 对应 3 条；版本要求（Node `>=24.9.0`、pnpm 11.x、dsh CLI `>=0.2.2-rc.2 <0.3.0`、Figwright v0.6.0）两语言均未动；插件详情侧说明（本包 README 正文其余章节）零改动。
- 改动面（`git status --porcelain`）：仅 `packages/dsh-figma-mcp/README.md`、`packages/dsh-figma-mcp/README.en.md` 两个已跟踪文件（`git diff --stat`：2 files, 4 insertions(+), 4 deletions(-)），外加本回执与 `.log`；无源码、无 `tasks.md`、无提交。
- 命令原始输出：`task-back/impl-3.3.log`（含 RC、残留扫描与一致性核对明细）。

## Status Report

```
## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.3
- TASK_BRIEF: 中英文 README 的配置卡结构描述去掉「使用前置」提示块；使用前置第 2 条补 Figwright 插件下载链接，URL 与 BRIDGE_PLUGIN_RELEASE_URL 一致；三条前置步骤、版本要求与插件详情文档内容保留；文档门禁 RC=0 并落盘。
- FILES_CHANGED: packages/dsh-figma-mcp/README.md, packages/dsh-figma-mcp/README.en.md
- REQUIREMENTS_CHECKED: 4.3, 4.4
- DESIGN_CHECKED: Components and Interfaces › Figma Client / 提示块移除与失败句（design.md:285-306，含「README 中文 / 英文均保留使用前置三条步骤，并在该处提供与 BRIDGE_PLUGIN_RELEASE_URL 一致的 Markdown 下载链接」）；文件清单表 README 行（design.md:147）；Requirements Traceability 4.3 / 4.4（design.md:207-208）；校验清单「文档核对」（design.md:389）
- RED_PHASE_OUTPUT: 非行为性文档任务，无代码可测面；按「直接验证」执行：改动前两份 README 的 `提示块` 表述在 `README.md:80`、`README.en.md:93`，且下载链接 `grep -c` 命中 0 —— 两条判据在改动前均为红；改动后分别为 0 命中与各 1 命中。
- TESTS_RUN: `node scripts/check-repo.mjs docs limits`（任务原文）→ RC=1（脚本已不存在，ERR_MODULE_NOT_FOUND）；`node scripts/check/r-docs/index.mjs`（现役 docs 组等价门禁）→ RC=0，「check:docs通过（扫描 12 项）」；额外核对：链接 / 常量逐字一致、旧表述 0 命中、三条前置与版本要求保留、`git status` 改动面仅两份 README。
- CONCERNS: ① 任务原文门禁命令指向已被拆分掉的 `scripts/check-repo.mjs`，本任务按现役 docs 组入口执行并已记录两者 RC，未跑全仓 `check:all`；② 未新增「README 链接与常量一致」的自动化断言 —— 设计「校验」节提到该断言，但本任务边界为 Figma README 且不改测试，链接一致性由本次日志的逐字比对承载，若需长期守护建议另开任务补 spec 断言；③ 配置卡结构句顺带写明「两段之间一条分隔线」以与 3.2 落地形态一致，属同一句的结构描述改写，未新增段落。
- BLOCKER: 无
- EVIDENCE: task-back/impl-3.3.log（门禁 RC、链接一致性、残留扫描、改动面）；改动文件 packages/dsh-figma-mcp/README.md:18,80 与 README.en.md:21,92-93
```
