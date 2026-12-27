---
STATUS: READY_FOR_REVIEW
TASK: 3.3
RC: 0
EVIDENCE: task-back/negative-matrix.md
---

## 变更摘要

- 集成验证任务 3.3：只临时注入 README 并逐项还原，未改实现、文档或 README 最终内容，未新增测试文件，未提交。
- 在成对插件包英文 README 注入坏链、裸路径、缺工作目录 `sh` 块与计划期坐标，确认 `R-1-CM-DOC-8` / `R-1-CM-DOC-2` 指向 `packages/dsh-cost-panel/README.en.md` 实际行号。
- 在临时根 `README.en.md` 注入同类违规，确认 `R-1-CM-DOC-8` 命中根英文文件、根 README 不进入坐标判定面（无根 `R-1-CM-DOC-2`）。
- 在根与共享库临时英文镜像写入错误机器解析表，确认 `packages` / `shared` 输出与基线一致；破坏中文源表后 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 仍按既有消息报错。
- 证据已追加到 `task-back/negative-matrix.md` 的 `## 3.3 文档引用、坐标与机器解析表单源` 小节；`impl-3.3.md` 为本次唯一新增文件，工作区无临时 README 残留。

## 证据明细

- `task-back/negative-matrix.md` 第 3.3 节（基线 + A / B / C1–C5 各注入配方、复现命令、退出码、完整实测输出与还原结果；含汇总表与结论）。
- 完整注入过程日志：`task-back/impl-3.3-inject.log`（逐条命令、退出码与完整输出）。
- 基线（还原态）：`node scripts/check-repo.mjs docs` / `coordinates` / `packages` / `shared` 均 RC=0，零条目。
- 案例 A（包成对英文 README）：`node scripts/check-repo.mjs docs` RC=1、`coordinates` RC=1；`R-1-CM-DOC-8` 命中 `packages/dsh-cost-panel/README.en.md:17/19/21`，`R-1-CM-DOC-2` 命中 `packages/dsh-cost-panel/README.en.md:25`；附加 `R-1-CM-DOC-10` :21（注入多出围栏代码块），无 `R-1-CM-DOC-5`；还原后两命令 RC=0、零条目。
- 案例 B（临时根 README.en.md）：`docs` RC=1，`R-1-CM-DOC-8` 命中 `README.en.md:140/144`（另 56/99 为镜像既有历史 `sh` 块），根 `README.md:54/97` 既有历史 `sh` 命中与根缺中文切换行（3.1 已登记风险）如实记录，`R-1-CM-DOC-10` 附加命中 `README.en.md:144`；`coordinates` RC=0、零条目（根计划期坐标无 `R-1-CM-DOC-2`）；删除后两命令 RC=0、零条目。
- 机器解析基线：`node scripts/check-repo.mjs packages` RC=0、`shared` RC=0，均零条目。
- 案例 C1（根 README.en.md 错误包清单行）：英文表正则提取含 `dsh-ghost`、缺 `dsh-cost-panel`；`packages` RC=0 输出与基线一致；还原后 RC=0。
- 案例 C2（共享库 README.en.md 错误导出使用方行）：英文表含 `| 导出 |` 表头与错误行；`shared` RC=0 输出与基线一致；还原后 RC=0。
- 案例 C3/C4（破坏根 README.md 包清单表）：`packages` RC=1，分别命中 `R-2-CM-PKG-4` 2 条（缺 `packages/dsh-cost-panel`、`packages/dsh-ghost` 不存在）与 1 条（解析不到任何包行）；每次还原后 RC=0、零条目。
- 案例 C5（破坏共享库 README.md 导出使用方表）：`shared` RC=1，命中 `R-2-CM-SHARE-4` 2 条（`ActionRow` 登记不一致、`GhostExport` 不在导出面内）；还原后 RC=0、零条目。
- 还原后合并校验：`node scripts/check-repo.mjs docs coordinates packages shared` RC=0（`check:repo通过（扫描 4 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- `pnpm lint` RC=0（日志 `task-back/impl-3.3-lint.log`）；`pnpm fmt:check` RC=0（日志 `task-back/impl-3.3-fmt.log`）。
- 最终 `git status --porcelain` 仅 `task-back/negative-matrix.md` 修改与 `task-back/impl-3.3.md` 新增，无临时 `README.en.md` 残留。
