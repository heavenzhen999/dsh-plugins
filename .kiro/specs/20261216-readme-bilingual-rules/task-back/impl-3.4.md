---
STATUS: READY_FOR_REVIEW
TASK: 3.4
RC: 0
EVIDENCE: task-back/negative-matrix.md
---

## 变更摘要

- 在 `task-back/negative-matrix.md` 末尾追加 `## 3.4 文件白名单`（保留 3.1–3.3 原内容），记录基线、A–D 注入配方/命令/退出码/完整实测输出与还原结果。
- 根 `README.en.md` 注入放行（RC=0、零条目），删除后 RC=0；根未允许文件 `rt11-probe-file.txt` 与一级目录 `rt11-probe-dir/a.txt` 分别命中 `R-1-CM-RT-11` 现行消息（RC=1、2 条），删除后 RC=0、无残留。
- 单包 `packages/dsh-cost-panel/package.json` 的 `files` 加入 `README.en.md` 放行（RC=0、零条目）；同次再加入 `src` 仅报 `R-1-CM-RT-10: \`files\` 出现不允许的条目 src`（RC=1、1 条）。
- 每次 `package.json` 注入后均从原字节备份还原，`cmp` 一致、sha256 复原为 `a1c4f6df901d0bb77d68b714fdcefa346c8221c608495381b9beba8ae80e883b`，还原后 RC=0。
- 未修改任何实现、文档或 README 为最终改动，未新增测试文件，未提交。

## 证据明细

- 证据位置：`task-back/negative-matrix.md` 的 `## 3.4 文件白名单` 节（基线、A 根 `README.en.md`、B 根未允许文件/目录、C 包 `files` 放行、D 包 `files` 未允许条目、汇总、结论）。
- 注入全过程日志：`task-back/impl-3.4-inject.log`（含每条命令、完整输出、RC、修改后 `files` 数组、`cmp` 结果与最终 `git status`）。
- 最终校验：`node scripts/check-repo.mjs root package-json` → RC=0、零条目（`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- Lint / 格式：`pnpm lint` → RC=0（`task-back/impl-3.4-lint.log`）；`pnpm fmt:check` → RC=0（`task-back/impl-3.4-fmt.log`）。
- 工作区：根无探测文件/目录残留；`git status --porcelain` 仅 `task-back/negative-matrix.md` 修改与 `task-back/impl-3.4.md` 新增（`.log` 被 `.gitignore` 忽略）。
