---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

- `src/client/menu/editors-api.ts`：`isEditorStatus` 补齐新载荷校验——`id` 属于名册、`name`/`resolved` 为字符串、`default` 为布尔、`icon` 为字符串或 `null`，非法条目丢弃；非空缓存、共享请求与失败不缓存语义保持不变。
- `src/client/menu/editors-api.ts`：`openEditor` 返回 `Promise<readonly BuiltinEditorStatus[] | null>`；POST 成功后把模块缓存所有条目 `default` 重写为仅 `entry.id === editorId` 命中并返回新列表，无缓存返回 `null`；失败/中止抛错且不修改缓存，既有请求与错误行为保留。
- `tests/client/menu/editors-api.spec.ts`：夹具更新为含 `default`/`icon` 的完整条目；新增载荷校验/非法过滤/过滤后非空缓存、无缓存返回 `null`、成功重写默认标记并返回、连续打开重写、失败/中止不改缓存、重置清空重写缓存等用例（31 例）。
- 边界：仅改上述两文件；保留 `iconUrl` 与旧可见行模块待 6.1；未改 `tasks.md`、消费方测试、配置或文档，未提交。

## 证据明细

- RED（实现前）：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/menu/editors-api.spec.ts --maxWorkers=1` → RC=1，`Test Files 1 failed (1)`，`Tests 6 failed | 25 passed (31)`；关键失败含 `expected undefined to deeply equal`（旧 `openEditor` 无返回值，日志 L36–L75）与非法字段条目未被过滤（日志 L1–L34；输出仅保留尾部 80 行）。
- GREEN（实现后，同最小集）：RC=0，`Test Files 1 passed (1)`，`Tests 31 passed (31)`（日志 `### GREEN`，L84–L100）。
- FORMAT：`pnpm exec oxfmt <两改动文件>` → RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0，`All matched files use the correct format.`（日志 L101–L111）。
- FULL-TEST：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=1，`Test Files 2 failed | 34 passed (36)`，`Tests 59 failed | 618 passed (677)`；失败全部落在消费方套件 `open-in-app-menu.spec.tsx`（44）与 `service-face.spec.tsx`（15）：3 项为 4.1 既有旧 `iconUrl` 断言，另 56 项因这些套件仍以旧三字段 `/editors` 夹具、被新载荷校验过滤导致列表为空，属 5.1/5.2/5.3 承接的消费方测试同步范围（日志 `### FULL-TEST`，L112–L139 与 L148 起）。
- TYPECHECK：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（日志 L140–L143）。
- CHECK-REPO：`node scripts/check-repo.mjs` → RC=0，`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`（日志 L144–L147）。
- 测试路径：`packages/dsh-open-in-editor/tests/client/menu/editors-api.spec.ts`；完整日志 `task-back/impl-4.2.log`。

## CONCERNS

- 全包新增 56 项消费方夹具失败（非本任务文件面，5.1/5.2/5.3 改消费方测试时补 `default`/`icon` 即可消除）；本任务目标数据层测试 31/31 全绿。
