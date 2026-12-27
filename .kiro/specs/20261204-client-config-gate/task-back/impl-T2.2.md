---
STATUS: DONE
TASK: T2.2
RC: 0
EVIDENCE: task-back/impl-T2.2.log
---

## 变更摘要

- `docs/standards/2-client-配置页形态.md` 的 `R-2-CL-CFG-7` 块：只改 **判定方式** 与 **负例复验** 两行（`git diff --stat` = 1 file / 2 行，单 hunk `@@ -87,5 +87,5 @@`）。
- 判定方式首句逐字保留 `人工判定。`；正文改为读配置源逐字段比对（停用前 / 停用中 / 重启用后三次读取对照），页面渲染类断言全部删除。
- 读法命令与任务 1.1 基线同一条 awk（逐字含 `printf "%d:%s\n"` 与 `~/.dsh/profiles/web/cordis.patch.yml`），凭据类字段沿用 `<...>` 遮蔽口径。
- 负例复验改为一个人工注入形态：停用期间把 `thresholds.rollingMinAvailablePercent` 的 `20` 写成默认值 `10`，期望读数 = 差异行 1 行、判不过、点名 `R-2-CL-CFG-7` 与「停用改写了取值」。
- 未动该块标题 / 条款栏 / 立据核查栏，未动 `R-2-CL-CFG-11`、`packages/**`、`scripts/**`、其它 `.md` 与 `tasks.md`；无 git 提交。

## 证据明细

- 门禁 `pnpm check:standards`：RC=0（19 个族登记、143 条条款、31/31 规则登记）。
- A1 判定方式首句 == `人工判定。`：True。
- A2 判定方式栏内 `快照` / `渲染结果非空` 命中：0 / 0（改写前 2 / 1）。
- A3 负例 `人工注入` 出现次数 1；含 `R-2-CL-CFG-7`、`停用改写了取值`、`期望读数` 均 True（改写前后两项 False）。
- A4 判定方式栏逐字含任务 1.1 的 awk 命令：True（`baseline-T01.log` 内同一命令亦逐字命中 True）。
- 全块 L84–93 `快照|渲染结果非空` 命中 0（`rg -c` 无输出、RC=1）。
- 路径：`.kiro/specs/20261204-client-config-gate/task-back/impl-T2.2.log`。
