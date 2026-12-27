---
STATUS: READY_FOR_REVIEW
TASK: T14
RC: 0
EVIDENCE: task-back/impl-T14.log
---

## 变更摘要

- 新增 `src/client/behaviors/route-api.ts`：`createRouteApi()` 提供三条调用——`getRoute()`（GET `/cost-panel/route`）、`postEntry()`（POST `/cost-panel/route/entries`，`{ op, entry }` 判别联合）、`postLimitMode()`（POST `/cost-panel/route/limit-mode`）。
- 错误口径直接复用 `api.ts` 的 `ApiError` 与四个兜底 code：非 2xx 解包 `{ error: { code, detail? } }`，400 / 409 / 500 的 code 与 status 原样透传；信封不可解码回落 `http-error`。
- 成功体闸门与既有数据桥同档：写端点必须带 `config` + `verdict`（否则 `invalid-response`），读端点的 `models` / `instances` 非数组或残缺行丢弃为空数组，不半解析。
- `src/client/i18n/index.ts` 按设计清单一次性补齐 24 个键的四处（`KEY` / `CostPanelKey` 自动派生 / `zh` / `en`），中文措辞与 design `### 文案键（i18n）` 逐字相等，未改造既有结构。
- 新增测试：`tests/client/behaviors/route-api.spec.ts`（13 例）、`tests/client/i18n/route-locales.spec.ts`（24 例）。

## 证据明细

- RED（实现前，日志第 1–37 行）：`FAIL tests/client/behaviors/route-api.spec.ts` → `Error: Cannot find module '../../../src/client/behaviors/route-api.ts'`（日志 38–39 行）；`route-locales.spec.ts` 的 R1/R2/R3 全红（`zh[routeTitle] = 「undefined」`），结果 `Test Files 2 failed (2)`、`Tests 23 failed | 1 passed (24)`，RC=1。
- GREEN（日志末段）：`pnpm -C packages/dsh-cost-panel typecheck` → RC=0；`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → `Test Files 64 passed (64)`、`Tests 1581 passed (1581)`，RC=0。
- 键集合对齐：`route-locales.spec.ts` R1 以 design 清单（24 条快照）与 `Object.keys(KEY)` 中 `route*` / `limitMode*` 前缀集合做双向相等断言（无缺键、无多余键）；R2 逐条断言 `zh[KEY[name]]` 与清单措辞全等（含全角冒号与 `{tier}` 占位符）；R3 断言 en 为真翻译且占位符一致；R4 断言已入原型的 17 条措辞在 `route.html` / `add-route.html` 可见文本里逐字出现。
- 错误用例：`400 bad-request`、`409 instance-not-found`（信封 code 原样透传、status=409）、`500 internal-error` 各一例；另覆盖信封不可解码 → `http-error`、成功体非 JSON → `invalid-response`、fetch 拒绝 → `network-error`、超时 → `timeout`。
- 端点按 design `### routes` 写成相对路径常量（前缀引自 `shared/protocol.ts` 的 `API_PREFIX`），测试用 fetch 替身注入，未启动服务、未改 `protocol.ts` 与 `api.ts`。
- 格式/静态检查：`oxfmt --check` 四个文件通过；`oxlint --deny-warnings` 两个源码文件 RC=0；本票文件无 `TBD|TODO|FIXME`。
