---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- `src/host/routes/open-editor.ts`：依赖面注入 `lastOpenedStore`；`launch` 成功后以结果中的实际 `result.editorId` best-effort 写入，忽略布尔结果并捕获任意写入异常，保持原 `200 { result }` 与既有错误码/围栏/校验/SSH 语义；所有失败路径不写入。
- `src/host/routes/route-deps.ts`、`src/host/routes/index.ts`、`src/host/routes/editors.ts`：将 3.1 过渡可选依赖收紧为必填 `lastOpenedStore`，由 `makeRoutes` 同时注入列表与打开路由。
- `src/index.ts`：每次装配只创建一次 `makeLastOpenedStore`，惰性经 `ctx.get('storageDomain')` 取宿主领域服务并 fail-open；经 `ctx.effect(..., 'open-in-editor: last-opened-store')` 在 fiber 释放时返回 `close()`，热重载释放后重装可重新读取；OR 门、路由挂摘与既有运行时/图标存储门控不变。
- 测试：`tests/host/routes/open-editor.spec.ts` 覆盖成功写入实际标识、写失败/抛错仍成功、所有拒绝/校验/启动失败不写；`tests/host/routes/index.spec.ts` 覆盖依赖注入两路由共享；`tests/host/behaviors/index.spec.ts` 覆盖单存储装配、volatile 重挂不重建/不冲突、卸载幂等关闭与重装读取、服务缺席/写失败降级且无 `console.error`。
- 降级点登记：`docs/standards/05-测试与能力降级.md` 增 `open-in-editor-storage-domain` 行（R-TEST-10 机械门禁要求），对应 spec 加 `// degrade: open-in-editor-storage-domain` 标记。
- 未改 `tasks.md`、客户端、配置、产品文档与旧图标路由；未创建提交。

## 证据明细

- RED：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/host/routes/open-editor.spec.ts tests/host/routes/index.spec.ts tests/host/behaviors/index.spec.ts --maxWorkers=1` → RC=1，`Test Files 3 failed (3)`，`Tests 5 failed | 63 passed (68)`；关键失败：打开成功写入未被调用（`expected "vi.fn()" to be called 1 times, but got 0 times`）、组合根注入写入后存储记录 `undefined`、打开后句柄数为 0（未注入 `lastOpenedStore`）及热重挂/卸载关闭断言失败（日志 `### RED` 段）。
- GREEN（目标测试）：同一命令 → RC=0，`Test Files 3 passed (3)`，`Tests 68 passed (68)`（日志 `### GREEN` 段）。
- 格式化：`pnpm exec oxfmt <8 个改动文件>` → RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0（`All matched files use the correct format.`）。
- 最终全包测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0（`Test Files 35 passed (35)`，`Tests 641 passed (641)`，失败 0）。
- 最终类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 最终仓库门禁：`node scripts/check-repo.mjs` → RC=0（`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`）；此前因新增 `ctx.get('storageDomain')` 读取口报 R-TEST-10 1 处，补降级点登记行与 `// degrade:` 标记后消除。
- 完整日志：`task-back/impl-3.2.log`；改动测试：`packages/dsh-open-in-editor/tests/host/routes/open-editor.spec.ts`、`packages/dsh-open-in-editor/tests/host/routes/index.spec.ts`、`packages/dsh-open-in-editor/tests/host/behaviors/index.spec.ts`。
