---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md
---

## 变更摘要

- `packages/dsh-open-in-editor/cordis.patch.yml`：删除官方打开插件的停用块（`- id: ui-open-in-app`、`disabled: true` 及「接管会话头槽位」相关注释），仅保留本包自身 `insert` 条目（`id: heavenzhen999-dsh-open-in-editor`、`name: @heavenzhen999/dsh-open-in-editor`）；文件头注释更新为「本补丁只插入本包自身条目，不修改其它插件启用状态」。
- 经核对，无既有测试或静态夹具断言该停用块（包内测试未引用 `cordis.patch.yml`；仓库级 `R-PKG-CORDIS-PATCH-FILE` 只校验 `insert` 结构与本包名恰一条），因此未新增/修改测试；按任务允许的方式以稳定可复现的解析 + grep 检查命令证明前后差异。
- 运行时核对：`packages/dsh-open-in-editor/src` 内无 `ui-open-in-app` 引用，无对官方插件启用状态的读取/写入、无自动隐藏/停用逻辑（`dsh-open-in-app` 仅出现在编辑器名册顺序的注释中）。
- 未修改 `tasks.md`、其它源码、README/文档、版本号或 CHANGELOG；未创建提交。

## 证据明细

- RED（改配置前）：`node --input-type=module -e <解析并断言 cordis.patch.yml>` → RC=1，输出 `FAIL: contains ui-open-in-app; contains disabled: true; expected exactly one insert operation (got 2 ops)`。
- GREEN（改配置后）：
  - 同一解析检查命令 → RC=0，`PASS: patch has only own insert entry, no official disable entry`；解析结果 `[{"insert":[{"id":"heavenzhen999-dsh-open-in-editor","name":"@heavenzhen999/dsh-open-in-editor"}]}]`。
  - `node scripts/check/r-pkg/index.mjs R-PKG-CORDIS-PATCH-FILE` → RC=0，`check:pkg通过（扫描 1 项）`。
- 运行时静态核对：
  - `rg -n "ui-open-in-app" packages/dsh-open-in-editor/src` → RC=1（无匹配）。
  - `rg -n "dsh-open-in-app|disabled.*plugin|plugin.*disabled|profile.*(read|write|patch)|patchReload" packages/dsh-open-in-editor/src` → 仅 3 条注释（`settings/register.ts:11`、`shared/editor-catalog.ts:50`、`shared/config.ts:8`），无启用状态探测/写入代码。
- 检查命令：解析断言脚本内联于 `task-back/impl-2.3.log`，关键判据为：源码不含 `ui-open-in-app` 与 `disabled: true`、顶层仅一个 `insert` 操作、`insert` 仅含本包自身条目。
- 完整命令输出：`task-back/impl-2.3.log`（含 RED 失败段与 GREEN/静态门禁通过段）。
