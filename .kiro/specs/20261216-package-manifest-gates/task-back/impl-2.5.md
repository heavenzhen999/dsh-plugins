---
STATUS: READY_FOR_REVIEW
TASK: 2.5
RC: 1
EVIDENCE: task-back/impl-2.5.md
---

## 变更摘要

- `scripts/check-repo.mjs`：`ROOT_ALLOWED_FILES` 追加 `'LICENSE'`（共 2 行改动）。
- `checkRoot()` 末尾增加根 `LICENSE` 存在性判定：缺失时 `add('R-1-CM-RT-16', 'LICENSE', '仓库根缺少 LICENSE 文件')`，不抛异常。
- 白名单外条目判定、`ROOT_ALLOWED_DIRS` 与必需目录检查保持不变；未改其他函数与文档，未新增依赖。
- 最终 `node scripts/check-repo.mjs root` 在仓库根缺 `LICENSE` 的当前基线下命中 1 条 `R-1-CM-RT-16`（RC=1），属预期中间态，由 `20261216-plugin-publish-metadata` 承接。

## 证据明细

### RED 阶段（实现前）

临时创建根 `LICENSE` 后运行 `node scripts/check-repo.mjs root`：

```
LICENSE: R-1-CM-RT-11: 仓库根出现白名单之外的条目
check:repo失败（1 处）
RED_RC=1
```

删除临时 `LICENSE` 后还原检查无残留。

### GREEN 与注入场景（实现后）

1. 基线（仓库根无 `LICENSE`）：`LICENSE: R-1-CM-RT-16: 仓库根缺少 LICENSE 文件`，`check:repo失败（1 处）`，RC=1。
2. 临时创建根 `LICENSE`：`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`，RC=0，无 `R-1-CM-RT-11` / `R-1-CM-RT-16` 命中。
3. 删除根 `LICENSE`：`LICENSE: R-1-CM-RT-16: 仓库根缺少 LICENSE 文件`，`check:repo失败（1 处）`，RC=1。
4. 临时创建根 `LICENSE` + 白名单外探针 `probe-2-5-whitelist-check.tmp`：仅 `probe-2-5-whitelist-check.tmp: R-1-CM-RT-11: 仓库根出现白名单之外的条目`，RC=1；根 `LICENSE` 未被报 RT-11，RT-16 消失。
5. 删除临时文件后：`RESTORE_OK: temp files removed`；`git status --porcelain`（排除既有未跟踪 spec/计划与 roadmap 改动）仅显示 `M scripts/check-repo.mjs`。
6. `git diff --stat -- scripts/check-repo.mjs`：`1 file changed, 2 insertions(+)`。

### 定位与文件

- 判据实现：`scripts/check-repo.mjs` 的 `ROOT_ALLOWED_FILES` 与 `checkRoot()`（`R-1-CM-RT-11` 白名单分支不变，新增末尾 `R-1-CM-RT-16` 判定）。
- 原始命令输出：`task-back/impl-2.5.log`（未提交）。
- 最终验证命令 `node scripts/check-repo.mjs root` 退出码 RC=1，源于仓库根尚无 `LICENSE` 文件（预期中间态）。
