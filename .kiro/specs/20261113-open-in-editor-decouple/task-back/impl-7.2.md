---
STATUS: DONE
TASK: 7.2
RC: 0（lint / fmt 0；typecheck 中 mount.ts 归零）
EVIDENCE: task-back/impl-7.2.md
---

## 变更摘要

- `src/client/components/workspace-menu/mount.ts`：`WorkspaceMenuDeps` 新增 `editorRows: () => boolean`；注入门从「`enabled()` + 清单非空」改为 `if (!deps.enabled() || !deps.editorRows()) return`，**删除**按配置清单长度的早退（中间态消失）。`items()` 保留为「渲染行来源」，注释明确其为空**不影响**注入门。同批把已删模块的 `loadBuiltinEditors` 换成 `editors-api.listInstalledEditors`。
- `src/client/index.ts`：装配点改为 `const config = readWorkspaceMenuConfig(scope)`，不提前早退（避免与 mount 内判定两处语义分叉）；deps 传 `enabled: () => config.enabled`、`editorRows: () => config.editorRows`。

## 证据明细

- 注入门判定现为单点：`mount.ts:159` 一行覆盖「菜单开关关 → 零注入」与「编辑器行开关关 → 零编辑器行」。
- `grep 'length === 0' mount.ts` 零命中——「清单空则整段不注入」的中间态已不存在。
- `pnpm -C packages/dsh-open-in-editor typecheck` RC=2，26 条（较上一票 28 条 -2）：`mount.ts` 的 2 条已归零，余者全在 `open-in-app-menu.tsx` / `rows.tsx` / `run-api.ts` / 四个 spec / `smoke.spec.ts` / `behaviors/index.spec.ts`，分别归 8 与 10.1。
- `pnpm lint` RC=0、`pnpm fmt:check` RC=0。

## 遗留与承接

- 本票无可运行的四布尔组合断言：验收文件 `tests/client/components/menu/workspace-menu.spec.tsx` 因 `apps-api.ts`（5.1 删）、`resetBuiltinEditorsCache`（5.2 删）、`run-api.ts` 的 `cmd:` 用例（8 删）三处悬空引用而整文件 0 test，而这些 import 所在的 `rows.tsx` 正是 **7.3** 的重写对象。故 spec 迁移与四布尔断言已写入 7.3 的正文与边界（台账已改），7.2 的可观察完成落在「中间态消失 + mount.ts typecheck 归零」这两条可机械核验的事实上。
- `rows.tsx` 的行装配仍是清单语义，归 7.3。
