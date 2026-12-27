STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/review-4.1.md

## 评审摘要

- 评审结论：APPROVED
- 任务 4.1（Boundary: README Pair Migration (dsh-cost-panel), Topic Docs Extraction (内部契约-cost-panel.md), Package Manifest Sync (dsh-cost-panel)；Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 4.1, 4.2, 4.4, 4.5, 6.1, 6.3）的可观察完成项全部满足，实现真实、在边界内、与已批准 requirements/design 一致。
- 机械检查：复跑 `pnpm fmt:check` RC=0（760 个文件格式正确）、`node scripts/check-repo.mjs docs package-json` RC=0 单行通过零条目、`node scripts/check-repo.mjs coordinates` RC=0 零条目；改动文件无 `TBD/TODO/FIXME/HACK/XXX`、无硬编码密钥；`git diff 49224c57` 仅 `packages/dsh-cost-panel/README.md` 与 `packages/dsh-cost-panel/package.json`，未跟踪文件仅 `README.en.md`、`docs/projects/内部契约-cost-panel.md`、`task-back/impl-4.1.md`，`tasks.md`、包源码、版本、locale、`docs/limits/**`、`docs/plans/**`、`scripts/**` 与其他包均零改动。
- 头部与成对核对：中英均为一级标题（L1）→ 精确切换行（L3，`简体中文 | [English](README.en.md)` / `[简体中文](README.md) | English`）→ 版本 blockquote（L5，`> 当前版本：**v0.16.0**` / `> Current version: **v0.16.0**`，均位于首个二级标题 L9 之前）→ 非空定位段（L7）→ 首个二级标题（L9）；版本号与 `package.json.version`（0.16.0）一致；块外标题层级序列与出现顺序一致（H1, H2, H3×3, H2×4）；3 个 `sh` 围栏代码块（L13–20、L25–28、L82–87）的 info 与正文逐字一致。
- 骨架与限制核对：中文二级节精确为 `安装 / 功能 / 配置 / 已知限制 / 开发 / 其他`，英文为 `Installation / Features / Configuration / Known limitations / Development / Other`，无骨架外二级标题；中文 `## 已知限制`（L76–78）与英文 `## Known limitations`（L76–78）节内均含可达的 `../../docs/limits/cost-panel.md` 链接（目标文件存在）；面向使用者的功能说明与配置字段表保留在 README。
- 下沉与清单核对：新建 `docs/projects/内部契约-cost-panel.md` 含定位 blockquote 与 `本文**不是条款载体**` 声明，承载 `/host` 9 行端点与字段表、`session_usage` / `cost_route_pick` 参数与输出字段表、配置与读数内部契约（默认值来源、已删键、配置页注册、凭据发现、删除链路、落盘口径等）及源码/测试布局，被中英 README 相对链接可达且目标存在；中英 README 正文已无 `/host 说明` 端点表、模型工具参数表、`/api/dsh-cost-panel` 路由、源码/测试路径或配置内部实现残留；`package.json` 仅在 `files` 数组追加 `README.en.md`，原有 `lib` / `locale` / `cordis.patch.yml` / `README.md` 条目保留，其余字段未改。
- 发现（非阻塞）：FYI 1：主题文档 §3 与 README 对「同一实例三面读数一致」「当前计费档由 host 判定」保留概述性重叠，其中内部取值真源（`/state` 的 `instances[].quota`）与下发路径只在主题文档；属 design 内容映射允许的面向使用者事实概述，非双份内部契约，不作阻断。
- RED 阶段：N/A（纯文档迁移任务，无行为测试）。
- 未执行动作：未修改任何产品文件或 `tasks.md`；未 `git add` / `git commit`；门禁原始输出落 `/tmp/review41-*.log`（不纳入版本库）。

## 证据明细

| 检查项 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 格式门禁 | `pnpm fmt:check`（worktree 内） | RC=0，`All matched files use the correct format.`（760 文件） |
| 文档与清单门禁 | `node scripts/check-repo.mjs docs package-json` | RC=0，`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`，零条目 |
| 坐标门禁 | `node scripts/check-repo.mjs coordinates` | RC=0，`check:repo通过`，零条目 |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 覆盖 README 中英文、主题文档、`package.json` | 零匹配（CLEAN） |
| 密钥模式 | `grep -nEi` 常见密钥前缀覆盖上述文件 | 零匹配（CLEAN） |
| 改动范围 | `git status --porcelain` 与 `git diff --name-only 49224c57` | 追踪改动仅 `packages/dsh-cost-panel/README.md`、`packages/dsh-cost-panel/package.json`；未跟踪仅 `README.en.md`、`docs/projects/内部契约-cost-panel.md`、`task-back/impl-4.1.md`；基线 `49224c57` 核对无越界 |
| `files` 差异 | `git diff 49224c57 -- packages/dsh-cost-panel/package.json` | 仅 `files` 追加 `"README.en.md"`，原有条目保留，其余字段未改 |
| 内部细节残留 | `grep` 覆盖 `/host`、`/api/dsh-cost-panel`、`src/`、`tests/`、`vitest.config`、`instance-dialog`、`config-provider-card`、`add-provider-dialog`、`sidebar.footer.action`、`plugins.bundle.config`、`balance-cache`、`instances[]`、`providerCandidates`、`DEFAULT_`、`traceSession` | README 中英文均零匹配（NO_INTERNAL_RESIDUE） |
| 链接可达性 | 检查 `../../docs/limits/cost-panel.md`、`../../docs/projects/内部契约-cost-panel.md`、`../../docs/门禁规范.md`、`../../README.md` 目标文件 | 均存在 |
- 完整输出落 `/tmp/review41-fmt.log`、`/tmp/review41-gate.log`、`/tmp/review41-coord.log`，正文不内联。
