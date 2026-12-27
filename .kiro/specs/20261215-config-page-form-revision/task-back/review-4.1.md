---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

# 任务 4.1 评审回执

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.1
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑 `pnpm -C packages/dsh-open-design-mcp typecheck` RC=0；`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=0，24 files / 291 tests passed）
  - TBD/TODO grep: CLEAN（改动源文件与测试 0 命中）
  - Secrets grep: CLEAN（改动文件无凭据 / 密钥字面量；仅既有 `secret*` 文案键）
  - Static checks: PASS（typecheck RC=0；改动源文件 `oxlint --config .oxlintrc.json --deny-warnings` RC=0、`oxfmt --check` RC=0）
  - Boundary: WITHIN（仅本包 `src/client/components/settings/**`、`src/client/i18n/index.ts`、`src/routes/{detect,test}.ts` 注释与本包测试；新增 `connection-view.ts` / `save-gate.ts` 及其 spec；未改共享包、其它包、`tasks.md`，未新增路由，未提交）
  - Boundary audit: CLEAN（未改共享 `plugin-config-page.tsx` / `plugins-config-slot.ts` 的 2.3 实现与 barrel；未提前做后续任务；测试与保存读取均复用既有 `/detect`、`/test` 与宿主 `actions.save()`，无隐藏跨边界耦合）
  - RED phase: VERIFIED（`task-back/impl-4.1-red.log`：8 files / 21 tests failed、230 passed（251 total），失败点覆盖新模块缺失、测试未先读 detect、保存未走 prepareSave、旧键 / 旧结果组件未清；最终源码改动后全量 RC=0）
- FINDINGS:
  1. 测试路径（3.3 / 3.5）：`card-model.ts:147-175` 先 `publish({ busy: 'testing', probe: null, probeError: null, readFailure: null })`，再调用一次 `api.postDetect()`；成功以 `formatPastedConfig(outcome.server)` 作为 `postTest(body)` 请求体（1 次），无任何 `actions.edit/reset/save` 调用；DetectOutcome 失败四支与网络层失败均落 `readFailure` / transport 失败且不调用 `/test`。`settings-card.spec.tsx:401-477` 与 `register.spec.tsx:447-467` 断言调用顺序、请求体、detect/test 次数与写入 0 次；`draft-invalid-route.spec.ts` 以真实路由验证探测参数取最新配置且已保存配置逐字段不变，覆盖 400 draft-invalid 路径。
  2. 保存路径（3.4 / 3.5）：`register.ts:33-62` 在注册期创建 `SaveGate` 与 `CardApi`，`prepareSave` 每次 `gate.clear()` → `postDetect()`；成功清 gate 并返回 `{ proceed: true, edits: { rawConfig: formatPastedConfig(outcome.server) } }`，失败置 gate 返回 `{ proceed: false }`；通过共享 `prepareSave` 写入表单草稿后仅调用一次宿主 `actions.save()`。`register.spec.tsx:316-444` 断言成功 detect 1 次、写入 1 次且 rawConfig 为最新格式化体；DetectOutcome 失败与网络失败写入 0 次且描述行显示原因 + 下一步；下一次保存尝试清除旧失败并成功写入；重新进入清除旧失败并回到状态读数。`SaveGate` 是保存读取失败唯一状态容器（`save-gate.ts`），异常经 `readFailureOf` 保留可读原因 / 字典键，不静默吞错。
  3. 连接视图与文案（2.1–2.5 / 3.5 / SC-2）：`connection-view.ts:67-99` 实现唯一取句优先级「测试中 > 保存读取失败 > 测试读取失败 > 测试错误 > 测试结果 > 状态读数档位句」，测试中统一返回「测试中…」且禁用，其余按钮为动作词；`failureSentenceOf` 对 `DetectFailure` 四支与 transport 失败逐支产出原因 + 下一步，`probeSentenceOf` 保留成功读数、失败阶段 / 超时 / 原因与下一步。`settings-card.spec.tsx` 覆盖四支读取失败、网络失败、进行中按钮禁用与文案、状态刷新不覆盖测试结果 / 读取失败、保存读取失败按优先级覆盖且下一次测试清除；`connection-view.spec.ts:222-249` 断言旧结果详情组件 `probe-result.tsx` 与 CSS 类已删除、旧结果句键（`testRunningHint` / `testMore` / `testEndpointSuccess` / `errorNoConfig` / `errorUnparsed`）已从 `KEY` 移除、结果句键保留；描述行与文案审计对「粘贴 / 配置原文 / 配置 JSON」及英文对应词零命中，无旧入口 / 端点读数 / 同步 / 徽章 / 结果详情 / 块标题。
  4. 清理与边界（4.1 文本 / design File Structure Plan）：`card-model.ts` 移除 `detect`、`detecting` 与 `update`，保留 `status` / `probe` / `probeError` 并新增 `readFailure`，初始快照键集合由 `card-model.spec.ts:121-138` 锁定；`probe-result.tsx`、`probe-result*.spec.*` 与结果详情样式删除彻底，`grep` 无源码 / 测试死引用；`card-api.ts` 仅注释与文案键对齐、未改路由契约；`src/routes/{detect,test}.ts` diff 各仅 1 行注释；`probe-result` 旧构建产物 `lib/types/...` 为未跟踪生成物，不影响源码与评审。`rawConfig` 不出现在渲染树，仅启用字段渲染且唯一复位为启用字段；`FIELDS` 保留内部 `rawConfig`。
  5. 验证证据：`task-back/impl-4.1.log` 记录 typecheck RC=0、test 24 files / 291 tests RC=0、oxlint RC=0、oxfmt RC=0；证据时间晚于最后源码改动；`task-back/impl-4.1-red.log` 与 `impl-4.1.md` 一致，可复核。
- REMEDIATION: 无
- SUMMARY: 测试与保存两条读取链路、失败状态与描述行优先级、旧结果详情与旧键清理、文本禁用词及边界均符合已批准 spec 与 SC-2，独立类型检查与全量测试通过，评审通过。
