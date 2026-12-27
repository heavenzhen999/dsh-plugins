---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要

- 测试改为先调用一次 `postDetect` 读取最新安装信息：成功则以 `formatPastedConfig(outcome.server)` 作请求体调用既有 `postTest`（不写配置）；`DetectFailure` 四支或网络层失败不发测试、不落探测结果，落 `readFailure`。
- 新增 `save-gate.ts` 保存读取失败容器（`SaveFailure` / `getSnapshot` / `subscribe` / `setFailure` / `clear`、`readFailureOf`）与 `connection-view.ts` 纯函数取句：测试中（按钮「测试中…」禁用）> 保存读取失败 > 测试读取失败 / 测试错误 / 测试结果 > 状态读数档位句。
- `register.ts` 注册期创建 gate 与 `CardApi`，保存前准备入口每次 `gate.clear()` → `postDetect()`：成功清 gate 并交回 `edits.rawConfig` 最新配置草稿给宿主保存，失败置 gate 返回 `proceed:false`（写入 0 次）；包裹卡注入 gate。
- 卡片挂载（重新进入）清 gate、测试开始清 gate；状态刷新只更新 `status`，不覆盖测试结果或读取失败；`card-model.ts` 去掉 `detect` / `detecting` / `update`，保留状态读数与测试数据并补 `readFailure`。
- 删除旧结果详情组件 `probe-result.tsx`、对应 CSS 与旧结果句键（`testRunningHint` / `testMore` / `testEndpointSuccess` / `errorNoConfig` / `errorUnparsed`）；`card-api.ts` 注释与 `testDraftInvalid` 措辞对齐新流程（不新增路由），路由注释同步。
- 测试更新 / 新增：`connection-view.spec.ts`、`save-gate.spec.ts`，重写 `settings-card.spec.tsx` / `register.spec.tsx` / `card-model.spec.ts` / `card-api.spec.ts` / `draft-invalid-route.spec.ts`，同步 `locales.spec.ts` 与 `copy-audit.spec.ts` 读数（30 / 30），删除旧 `probe-result*.spec.*`。

## 证据明细

- RED：`.kiro/specs/20261215-config-page-form-revision/task-back/impl-4.1-red.log`，命令 `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`，RC=1，8 files failed / 21 tests failed（230 passed / 251 total），失败点为新测试在实现前缺 `save-gate.ts` / `connection-view.ts` 与旧测试链路（测试未先读 detect、保存未走 prepareSave、旧结果组件与旧键仍在）。
- 最终验证（完整输出见 `task-back/impl-4.1.log`）：
  - `pnpm -C packages/dsh-open-design-mcp typecheck` RC=0
  - `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=0（24 files / 291 tests passed，失败 0）
  - 改动 19 个 ts/tsx 文件 `oxlint --config .oxlintrc.json --deny-warnings` RC=0、`oxfmt --check` RC=0
- 改动文件：
  - `packages/dsh-open-design-mcp/src/client/components/settings/{connection-view.ts,save-gate.ts,card-model.ts,card-api.ts,register.ts,open-design-mcp-settings-card.tsx,open-design-mcp-settings-card.module.css}`
  - `packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx`（删除）
  - `packages/dsh-open-design-mcp/src/client/i18n/index.ts`
  - `packages/dsh-open-design-mcp/src/routes/{detect.ts,test.ts}`（仅注释对齐）
  - `packages/dsh-open-design-mcp/tests/client/components/settings/{connection-view.spec.ts,save-gate.spec.ts,settings-card.spec.tsx,register.spec.tsx,card-model.spec.ts,card-api.spec.ts,draft-invalid-route.spec.ts,draft-harness.tsx}` 与删除 `probe-result.spec.tsx` / `probe-result-css.spec.ts`
  - `packages/dsh-open-design-mcp/tests/client/i18n/{locales.spec.ts,copy-audit.spec.ts}`
- 依据：`requirements.md` 2.1、2.2、2.3、2.4、2.5、3.3、3.4、3.5、5.2；`design.md` Boundary Commitments、Architecture、File Structure Plan、System Flows、Components and Interfaces → Open Design Client：SaveGate、register 与 prepareSave / OpenDesignMcpSettingsCard 与连接流程、Error Handling、Testing Strategy；`ui-design.md` SC-2 屏明细与核对要点 1–8。
- 边界核对：仅改本包 `src/client/components/settings/**`、`src/client/i18n/index.ts`、`src/routes/{detect,test}.ts` 注释与本包测试；未改共享包、`src/shared/**`、`src/behaviors/**`、其它包、`tasks.md`；未新增路由、未创建提交。
