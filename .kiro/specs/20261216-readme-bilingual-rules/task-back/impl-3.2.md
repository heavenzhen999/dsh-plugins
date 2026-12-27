---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/negative-matrix.md
---

## 变更摘要
- 本任务为集成验证：不改任何实现、文档、README、`package.json` 或 `tasks.md`，不新增测试文件，不提交；所有临时注入均已当场还原。
- 仅更新证据文件 `.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md`（保留 3.1 原内容，末尾追加 `## 3.2 目标骨架与存量兼容` 全量实测记录）并新增 `.kiro/specs/20261216-readme-bilingual-rules/task-back/impl-3.2.md`；完整注入日志为 `task-back/impl-3.2-inject.log`（`*.log` 被 `.gitignore` 忽略，不纳入提交）。
- 插件包目标骨架（`packages/dsh-cost-panel`）：成对基线（含全部节/省略可选节）零条目；定位段缺失、首二级节前缺 H1、必备节缺失（安装/功能/已知限制/开发各一例）、额外二级节、乱序、英文标题映射错误、已知限制节缺 limits 链接（中/英/链接移至其他节）、链接目标错误均命中 `R-1-CM-DOC-5` 并指向实际文件与行号。
- 共享库目标骨架（`packages/dsh-plugin-shared`）：成对基线（含/省略可选节其他）零条目；缺消费方式/设计约束、乱序、缺失 `docs/limits/plugin-shared.md` 链接、英文标题映射错误与缺多个必备节（安装/功能/已知限制/开发对应英文）均按预期命中两份文件。
- 根 README 成对边界：仅临时创建根 `README.en.md`（自定义英文二级标题、R-B 另删定位段），不修改根 `README.md`；未出现 `R-1-CM-DOC-5`（根不做定位段/包骨架判定），既有缺中文切换行 `R-1-CM-DOC-10` 与 `sh` 首行历史文案 `R-1-CM-DOC-8` 命中如实记录（design.md Implementation Notes 已登记风险）。
- 存量兼容：无英文镜像 9 包基线 `docs` RC=0 零条目；`dsh-prompt-hub` 临时成对且中英保留旧四节旧骨架时命中两份 `R-1-CM-DOC-5` 且无 `R-1-CM-DOC-10`，不回退旧骨架；无英文单语包删 `## 安装` 或缺 limits 链接仍按既有 `R-1-CM-DOC-5` 消息原文命中；各项还原后均 RC=0 零条目。
- 5.3 核对：`scripts/check-repo.mjs` 的 `checkDocs()`（第 4480–4519 行）仅以 `README.en.md` 是否存在分流（4484、4495–4514），`pkg.isShared` 只来自 `listPackages()`（`scripts/lib/repo.mjs:99–114`，111 行）区分插件包/共享库；全脚本 `README.en.md` 出现位置仅为白名单、消息/常量、`checkDocs()` 分支与坐标目标，未见按包名、生效日期或包数量维护的静态豁免列表；L1 单包成对输出只出现该包路径，其余 8 包仍走存量分支。

## 证据明细
- 注入矩阵：`.kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 的 `## 3.2 目标骨架与存量兼容` 节（第 528 行起；夹具说明、插件包 P0/P0b/P1–P8、共享库 SH0/SH0b/SH1–SH6、根 R-A/R-B、存量 L0–L3 共 29 项，每项含注入配方、复现命令、退出码、逐字实测输出与还原后结果）；完整日志：`task-back/impl-3.2-inject.log`。
- 插件包关键实测（`node scripts/check-repo.mjs docs`）：P0/P0b RC=0 零条目；P1 `packages/dsh-cost-panel/README.md:5` 与 `README.en.md:5` 各命中 `R-1-CM-DOC-5: 首个二级标题前缺少定位段（除语言切换行外至少一段非空正文）`（并因移除版本 blockquote 附加 `README.en.md` 的 `R-1-CM-DOC-10` 缺英文版本，如实记录）；P2 两份行 7 `首个二级标题前缺少一级标题`；P3a–P3d 中英各命中 `缺必备二级节「## 安装/功能/已知限制/开发」` 与对应英文；P4 行 33 `骨架外二级标题`（`## /host 说明` / `## Host notes`）；P5 行 13 `二级标题顺序不符：「## 安装」应位于「## 功能」之前` 及英文对应；P6 英文行 13 `骨架外二级标题「## Capabilities」` + 无行号 `缺必备二级节「## Features」`；P7a/P7b 行 21 分中英命中 `节内缺少指向 docs/limits/cost-panel.md 的相对链接`；P7c 链接移至其他节仍命中中文行 21；P8 目标改 `prompt-hub.md` 中英均命中行 21 且无死链；以上注入态 RC=1。
- 共享库关键实测：SH0/SH0b RC=0 零条目；SH1/SH2 中英各命中缺 `消费方式`/`Usage`、`设计约束`/`Design constraints`；SH3 行 21 顺序不符；SH4 行 25 中英命中缺指向 `docs/limits/plugin-shared.md` 的相对链接；SH5 英文行 17 骨架外标题 `## How to use` + 缺 `## Usage`；SH6 中英各 4 条缺必备节（共 8 处）；注入态 RC=1。
- 根与存量关键实测：R-A/R-B RC=1，仅既有 `README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）` 与 `R-1-CM-DOC-8: sh 代码块首行未声明工作目录`（R-A 中文 54/97、英文 57/100；R-B 中文 54/97、英文 54/97），无 `R-1-CM-DOC-5`；L0 RC=0 零条目；L1 RC=1，仅 `packages/dsh-prompt-hub/README.md:36` / `README.md` / `README.en.md:36` / `README.en.md` 四条 `R-1-CM-DOC-5`（顺序不符 + 缺 `已知限制`/`Known limitations`），无其它包或 `R-1-CM-DOC-10` 命中；L2 RC=1 `packages/dsh-prompt-hub/README.md: R-1-CM-DOC-5: 缺「## 安装」节`；L3 RC=1 `packages/dsh-prompt-hub/README.md: R-1-CM-DOC-5: 「其他」节未链接 docs/limits/prompt-hub.md`。
- 5.3 源码核对：`scripts/check-repo.mjs` `checkDocs()` 4480–4519 行、`README_SECTIONS` 3790 行；`scripts/lib/repo.mjs` `listPackages()` 99–114 行（111 行 `isShared: dir === 'dsh-plugin-shared'`）；全脚本 `README.en.md` 出现位置（383、1951、4130、4241、4245、4255、4268、4280、4288、4484、4486、4490、4495、4497、4517、5496）无静态豁免表；详见 `negative-matrix.md` 的「5.3 静态豁免列表核对（源码核对）」。
- 还原核对：29/29 项还原后 `node scripts/check-repo.mjs docs` 均 RC=0、零条目；全部用例结束后无 `README.en.md` 残留，四份原 `README.md` 与备份逐字一致（`task-back/impl-3.2-inject.log` 末节）。最终 `git status --porcelain` 仅显示 `negative-matrix.md` 修改与 `impl-3.2.md` 新增（`.log` 为忽略文件）。
- 最终 `node scripts/check-repo.mjs docs`：RC=0，输出 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`；日志 `task-back/impl-3.2-docs-restored.log`。
- `pnpm lint`：RC=0；日志 `task-back/impl-3.2-lint.log`。
- `pnpm fmt:check`：RC=0；日志 `task-back/impl-3.2-fmt.log`。
- 完整 `pnpm check:all` 未跑，由评审复跑。
