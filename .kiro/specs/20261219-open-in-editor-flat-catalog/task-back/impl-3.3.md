---
STATUS: DONE
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log
---

## 变更摘要

- 新增 `packages/dsh-open-in-editor/tests/host/routes/host-integration.spec.ts`（19 个用例）：真实 `makeRoutes` 列表与打开路由共享同一份真实 `makeLastOpenedStore`，配探测/启动/图标替身与内存 `storageDomain` 夹具做端到端组合测试。
- 覆盖列表 → 打开 → 列表的默认项联动（精确命中、连续切换）、无记录/记录不在列表全 `false`、关闭重装后持久化保留、PNG/SVG base64 data URI 内联与 `null`/抛错兜底、探测失败空表 200 及恢复。
- 覆盖存储服务缺席、打开失败后重试、写入失败降级：打开仍 `200 { result }` 原形状、失败不改变已存默认项、无错误信封与 `console.error`。
- 覆盖 `editors` 既有 405/403 围栏，以及打开路由 403/400/500/502 全错误码与响应信封（含 SSH 拒绝、非契约异常归一），并验证失败不写入、不改默认项；另用真实 `makeEditorRuntime` 回归 linux 启动参数与 SSH 零解析零启动。
- 全文件 `beforeEach`/`afterEach` 守卫 `console.error` 零调用；未改产品源码、配置、客户端、文档、`tasks.md`，未删改任何既有断言（旧图标路由断言保留至 6.1），未提交。

## 证据明细

- 测试清单（`packages/dsh-open-in-editor/tests/host/routes/host-integration.spec.ts`）：
  - 列表与打开端到端组合：`列表 → 打开 → 列表：PNG/SVG/null 图标内联，成功后仅命中项 default=true 并写入存储`、`无记录或记录不在本次列表：全部 default=false，不回退把首项标为默认`、`持久化跨重启：关闭旧存储并重建路由后，列表仍标出此前成功打开的应用`、`探测失败：列表 200 空表且无错误信封；探测恢复后打开与默认项联动照常`、`存储服务缺席：打开仍为原 200 形状，列表全部 default=false 且图标仍内联`、`存储打开失败：先降级为不持久化，后续请求重试成功恢复写入与默认项`、`存储写入失败：打开仍返回原 200 { result }，已有默认项保持不变`、`列表路由既有围栏：非 GET 回 405 裸状态码与 allow 头，非本端 Host 回 403 且不探测`（8 例）。
  - 请求校验与既有错误码回归：Host 非本端 403、非法 JSON 400、缺字段 400、目录不存在 400、未知编辑器 400、定位失败 400、spawn 失败 500、SSH 会话拒绝 502、非契约异常归一 500 共 9 例，逐项断言原状态码、原错误信封、`no-store`、不改变已存默认项、失败后列表仍为原默认项。
  - 真实运行时回归：2 例，分别断言 linux 探测/启动命令与展开参数/打开后默认项同步，及 SSH 会话 502 `launch-failed` + `reason=ssh-session` 且零解析零启动零写入。
- 既有断言保留核对：未修改既有测试文件；启动/SSH 相关断言（`tests/host/routes/open-editor.spec.ts`）、失败提示与忙时重复点击断言（`tests/client/menu/open-in-app-menu.spec.tsx`）、旧图标路由断言（`tests/host/routes/icons.spec.ts` 与 `tests/host/routes/index.spec.ts`）均未删减。
- RED 说明：本任务为集成/回归测试补充，全部行为已由前序任务实现；新增 19 例在既有实现上直接通过，无 RED 失败（无失败日志需保存）。
- 命令结果（完整日志 `task-back/impl-3.3.log`）：
  - `pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0（`All matched files use the correct format.`）
  - `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0（`Test Files 36 passed (36)`、`Tests 660 passed (660)`，失败 0）
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0
  - `node scripts/check-repo.mjs` → RC=0（`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`）
  - `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-open-in-editor/tests/host/routes/host-integration.spec.ts` → RC=0（0 warnings / 0 errors）
- 路径：日志 `task-back/impl-3.3.log`；新增测试 `packages/dsh-open-in-editor/tests/host/routes/host-integration.spec.ts`。
