---
STATUS: READY_FOR_REVIEW
TASK: 2.5
RC: 0
EVIDENCE: task-back/impl-2.5.md
---

## 变更摘要
- `scripts/check-repo.mjs` 的 `root` 段 `ROOT_ALLOWED_FILES` 加入 `README.en.md`（紧随 `README.md` 一项）；`ROOT_ALLOWED_DIRS` 与其他根允许文件不变。
- `scripts/check-repo.mjs` 的 `package-json` 段 `files` 允许集 `allowed` 加入 `README.en.md`（紧随 `README.md` 一项）；其余允许条目不变。
- 未改其他校验、错误消息、机器解析函数、`check:all` 步骤数；未改任何实际 `package.json`、README、`docs/**`、`tasks.md`；未提交。
- 改动严格限于 `scripts/check-repo.mjs` 两处白名单集合各追加一项。

## 证据明细
- RED_PHASE_OUTPUT: not-applicable（静态门禁脚本无单测框架；按任务要求不新增测试文件，以临时注入矩阵验证白名单接入面）。
- 修改前基线 `node scripts/check-repo.mjs root package-json`：RC=0，`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- 修改后基线：`node scripts/check-repo.mjs root package-json`：RC=0，输出同上（日志首段 `task-back/impl-2.5-inject.log` 第 0 节）。
- 临时在仓库根创建 `README.en.md`（内容 `# English README`）：`node scripts/check-repo.mjs root` RC=0，输出 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`，未出现 `R-1-CM-RT-11`；已删除。
- 临时在仓库根创建未允许文件 `rt11-probe-file.txt`：`node scripts/check-repo.mjs root` RC=1，命中 `rt11-probe-file.txt: R-1-CM-RT-11: 仓库根出现白名单之外的条目`；已删除。
- 临时在仓库根创建未允许一级目录 `rt11-probe-dir/a.txt`：`node scripts/check-repo.mjs root` RC=1，命中 `rt11-probe-dir/: R-1-CM-RT-11: 仓库根出现白名单之外的目录`；已删除。
- 临时在 `packages/dsh-cost-panel/package.json` 的 `files` 加入 `README.en.md`（备份后 JSON 改写）：`node scripts/check-repo.mjs package-json` RC=0，`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`，未出现 `R-1-CM-RT-10`；已从备份还原。
- 临时在 `packages/dsh-cost-panel/package.json` 的 `files` 加入未允许条目 `src`：`node scripts/check-repo.mjs package-json` RC=1，命中 ``packages/dsh-cost-panel/package.json: R-1-CM-RT-10: `files` 出现不允许的条目 src``；已从备份还原。
- 还原核对：`cmp -s` 原始备份与 `packages/dsh-cost-panel/package.json` 结果一致（`RESTORE_CMP=identical`）；还原后 `node scripts/check-repo.mjs root package-json` RC=0、输出 `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`；`git status --short` 仅 `M scripts/check-repo.mjs`，无注入残留。
- 注入矩阵完整日志：`task-back/impl-2.5-inject.log`。
- `pnpm lint`：RC=0；日志 `task-back/impl-2.5-lint.log`。
- `pnpm fmt:check`：RC=0（`All matched files use the correct format.`）；日志 `task-back/impl-2.5-fmt.log`。
- 改动范围复核：`git diff -- scripts/check-repo.mjs` 为 2 处白名单集合各追加 `README.en.md` 一项，无其他文件改动。
