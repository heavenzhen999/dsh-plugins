---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

## 变更摘要

- Open Design 配置卡精简为两段：参数段只渲染启用字段 `SettingsFieldRow`（唯一带「恢复默认」），验证段只渲染连接测试 `ActionRow variant="split"`；移除配置原文编辑、同步动作行与 `/detect` 回填、端点摘要、状态段与 `Tag` 徽章、`ProbeResult` 详情块；无段标题 / 块标题。
- 连接测试描述行承载既有 `probeResultOf` 结果句（测试中 / 成功 / 失败 / 草稿被拒），未测试时以 `summaryOf` 状态读数兜底句承载，状态点随 `probeView.statusTier ?? statusTierOf(status)` 取四档；测试仍以 `state.field(rawConfig).text` 发起，保存 / 草稿 / 复位仍走宿主 `SettingsForm`，取值链路不变。
- 本轮整改：`summaryOf` 兜底句改写为当前配置节可执行的下一步，不再出现「粘贴 / 配置原文 / 配置 JSON」及英文对应词。`statusIdleHint` zh / en 改为「未配置：没有读取到 Open Design 的安装信息 · 先启动 Open Design，再点「测试」重试」及对应英文；`unparsed` 收敛为单一 `statusUnparsedHint`「配置无法解析：Open Design 的安装信息无法识别 · 点「测试」重新读取」及对应英文；原四支 `statusUnparsed*`（invalid-json / missing-servers / missing-entry / invalid-field）从 `KEY` 与 zh / en 字典锁步删除，`card-model.ts` 移除 `unparsedNote` 与 `ParseFailure` 导入（保留 `ParseFailure` / `ParseResult` 再导出）。
- 启用字段说明、禁用态（只读 / 保存中）与行关不可用态（`hintPluginRowOff` + 禁用）保持既有行为。
- 字段表保留内部 `RAW_CONFIG_FIELD`（`FIELDS = [rawConfig, enabled]`）供宿主保存解析与写入，但不带展示文案键、不进入渲染树、不计字段 / 复位数量。
- 保留 `probe-result.tsx`、结果详情样式与旧结果句键（`test*`、`errorNoConfig`、`errorUnparsed`、`testDraftInvalid`）供 4.1 迁移 / 清理；未实现 4.1 的 detect / prepareSave / SaveGate 链路。
- 测试更新：`settings-card.spec.tsx` 覆盖状态点四档、四类 unparsed 分支与 zh / en 描述行禁用词零命中；`status-tone.spec.ts` 更新分支预期（四类 unparsed 均取 `statusUnparsedHint`）并断言 zh / en 兜底句无禁用词；`locales.spec.ts` 更新分组、把删除的四支旧键列入已移除断言并校验状态兜底句无禁用词；`copy-audit.spec.ts` 取词键读数 30 → 27。测试中 / 成功 / 失败 / 草稿被拒结果句由描述行承载的既有断言保留。

## 证据明细

- 失败先写测试（本轮新增断言先红）：`task-back/impl-3.2-red.log`，`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=1，4 files / 8 tests failed（266 passed，274 total）；失败点包括 idle / unparsed 兜底句命中禁用词、`statusUnparsedHint` 尚未登记、字典键集与取词数变化。
- 最终验证（完整输出见 `task-back/impl-3.2.log`）：
  - `pnpm -C packages/dsh-open-design-mcp typecheck` RC=0
  - `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=0（24 files / 274 tests passed，失败 0）
  - 改动文件 `oxfmt --check` RC=0、`oxlint --deny-warnings` RC=0
- 改动文件：
  - `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx`
  - `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css`
  - `packages/dsh-open-design-mcp/src/client/components/settings/fields.ts`
  - `packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts`
  - `packages/dsh-open-design-mcp/src/client/i18n/index.ts`
  - `packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx`
  - `packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx`
  - `packages/dsh-open-design-mcp/tests/client/components/settings/probe-result.spec.tsx`
  - `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`
  - `packages/dsh-open-design-mcp/tests/client/components/settings/status-tone.spec.ts`
  - `packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts`
  - `packages/dsh-open-design-mcp/tests/client/i18n/copy-audit.spec.ts`
- 依据：`requirements.md` 2.1、2.2、2.6、3.1、3.2、3.6、5.2；`design.md` Boundary Commitments、Architecture、File Structure Plan、Components and Interfaces → Open Design Client：OpenDesignMcpSettingsCard 与连接流程、Testing Strategy；`ui-design.md` SC-2 核对要点 1–8；`docs/standards/2-client-配置页形态.md` R-2-CL-CFG-19′ / -20′ / -24′（仅作核对，未改规则面）。
- 边界核对：仅改 `packages/dsh-open-design-mcp/src/client/components/settings/**`、`src/client/i18n/index.ts` 与本包测试；未改共享包、`card-api.ts`、服务端路由、其它包、`tasks.md`；未删除 `probe-result.tsx` / 结果详情样式 / 旧结果句键；未实现 `save-gate.ts` / `prepareSave`；未创建提交。
