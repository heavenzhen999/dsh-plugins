---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

# 任务 3.2 评审回执

## Review Verdict
- VERDICT: APPROVED
- TASK: 3.2
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑 `pnpm -C packages/dsh-open-design-mcp typecheck` RC=0；`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=0，24 files / 274 tests passed）
  - TBD/TODO grep: CLEAN（改动 12 文件 0 命中）
  - Secrets grep: CLEAN（改动文件无凭据 / 密钥字面量；仅既有 `secret*` 字段文案键）
  - Static checks: PASS（typecheck RC=0；改动 12 文件 `oxlint --config .oxlintrc.json --deny-warnings` RC=0、`oxfmt --check` RC=0）
  - Boundary: WITHIN（仅改 `packages/dsh-open-design-mcp/src/client/i18n/index.ts`、`src/client/components/settings/{card-model.ts,fields.ts,open-design-mcp-settings-card.tsx,open-design-mcp-settings-card.module.css}` 5 个源文件与本包 7 个测试文件；未改共享包、`card-api.ts`、`register.ts`、`src/shared/config.ts`、服务端路由、`tasks.md`；未创建提交）
  - Boundary audit: CLEAN（未提前实现 4.1 的 detect 读取 / prepareSave / SaveGate / connection-view；未删除 `probe-result.tsx`、结果详情样式与旧结果句键；测试与保存取值链路未改；无跨边界新耦合）
  - RED phase: VERIFIED（`task-back/impl-3.2-red.log`：4 files / 8 tests failed、266 passed（274 total），失败点为状态兜底句禁用词、`statusUnparsedHint` 未登记、字典分组 / 移除键与取词读数；随后源码改动完成，最终全量 RC=0）
- FINDINGS:
  1. Critical 整改已闭环：`card-model.ts:102-117` 的 `summaryOf` 在 idle 无配置取 `KEY.statusIdleHint`、unparsed 统一取 `KEY.statusUnparsedHint`（不再按 `ParseFailure` 分支拼句）；`i18n/index.ts:89/91`（zh）与 `:139-144`（en）分别为「未配置：没有读取到 Open Design 的安装信息 · 先启动 Open Design，再点「测试」重试」与「配置无法解析：Open Design 的安装信息无法识别 · 点「测试」重新读取」及英文对应句，与工作区 `02-open-design-mcp.html:340/350` 稿面状态四档表逐字一致；不含「粘贴 / 配置原文 / 配置 JSON」及英文对应词，下一步指向当前配置节的「启动 Open Design」「测试」，不再指向已移除编辑区。
  2. Important 整改已闭环：`tests/client/components/settings/settings-card.spec.tsx:298-357` 在渲染态断言 idle（未配置 / 已停用）、四类 unparsed 与 failed 的描述行含期望句且 `BANNED_COPY` 零命中，并覆盖 idle / unparsed 的 zh 与 en；`tests/client/components/settings/status-tone.spec.ts:180-192` 对全部 10 个状态分支的 `summaryOf` 做 zh / en 禁用词零命中与动作词断言；`tests/client/i18n/locales.spec.ts:106-131` 对 6 个状态兜底键两侧锁步扫描禁用词。若兜底句回退或漏删旧键，这些断言会直接失败（`impl-3.2-red.log` 已证实）。
  3. 既有结果句与 4.1 留待项保持：`probeResultOf` 三态结果句（测试中 / 成功 / 失败 / 草稿被拒）仍由 split 描述行承载，`settings-card.spec.tsx:360-459` 与 `probe-result.spec.tsx:221-295` 保留结果句断言与取值链路（测试体取 `state.field(rawConfig).text`、不发 detect、不写配置）；`probe-result.tsx`、结果详情样式与 `test*` / `errorNoConfig` / `errorUnparsed` / `testDraftInvalid` 结果句键均未删除，`ProbeResult` 仅不再挂到卡上；`card-model.ts` 仍保留 `detect` 状态与 `parsePastedConfig` / `formatPastedConfig` 出口，`register.ts` / `card-api.ts` / `src/shared/config.ts` 未动，未提前做 4.1。
  4. 结构面复核无回退：配置卡仍为 `parameters → verify` 两段（`open-design-mcp-settings-card.tsx:94-126`），参数段仅启用字段（唯一「恢复默认」，`RAW_CONFIG_FIELD` 仍在 `FIELDS` 但不渲染 / 不计字段与复位数，保留 `rawConfig` 供宿主保存解析与写入），验证段唯一 `ActionRow variant="split"`；无原文编辑区 / 粘贴说明 / 端点摘要 / 同步按钮 / 状态段 / `Tag` 徽章 / `ProbeResult` 详情 / 卡内段标题；启用说明、禁用态与行关不可用态既有测试保持通过；整页「配置」标题属共享包装框架标题（稿面 `pkg-section-title`），不是卡内块标题。
  5. 非阻塞备注（FYI）：`open-design-mcp-settings-card.module.css:17` 注释仍写「结果句本身由共享 `ActionRow` 在动作行下方呈现」，`card-model.ts` 顶注仍描述 `detect` 为自动填充结果，二者属 4.1 统一迁移 / 清理面；`src/shared/config.ts:9` 仍保留 `rawConfig` 的旧 `labelKey` / `hintKey` 字面量，客户端已不经 `fieldSpecOf` 取词，`RAW_CONFIG_FIELD` 显式置空，宿主字段转换不消费该文案键。均不阻断本任务。
- REMEDIATION: 无
- SUMMARY: 上一轮两处驳回项（状态兜底句含粘贴 / 配置原文 / 配置 JSON 并指向已移除编辑区、测试将违规文案定额为预期）已按批准稿面与禁用词断言彻底整改，结构精简、旧入口移除、结果句保留、4.1 留待项与边界均符合任务要求，独立复查与全量测试 / 类型检查通过，评审通过。

## 证据明细
- 独立复跑（本次评审）：`pnpm -C packages/dsh-open-design-mcp typecheck` RC=0；`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=0（24 files / 274 tests passed）；改动 12 文件 `oxlint --config .oxlintrc.json --format=unix --deny-warnings` RC=0、`oxfmt --check` RC=0。
- 独立核读：`git diff`（12 files）、`git status --porcelain`、`src/client/{i18n/index.ts,settings/{card-model.ts,fields.ts,open-design-mcp-settings-card.tsx,open-design-mcp-settings-card.module.css}}`、`probe-result.tsx`、`register.ts`、`src/shared/config.ts` 与 7 个测试文件；`02-open-design-mcp.html` 状态四档表（340、350 行）与卡结构稿面（153-178 行）。
- RED 与最终证据：`task-back/impl-3.2-red.log`（16:37:11，4 files / 8 tests failed，266 passed / 274 total）、`task-back/impl-3.2.log`（16:38:21，TYPECHECK_RC=0、TEST_RC=0，24 / 274）、`task-back/impl-3.2.md`（RC=0）；源码最后改动 16:38:06，最终证据晚于代码改动。
- 规格对照：`requirements.md` 2.1、2.2、2.6、3.1、3.2、3.6、5.2；`design.md` Boundary Commitments、Architecture、File Structure Plan、Components and Interfaces → Open Design Client：OpenDesignMcpSettingsCard 与连接流程、Testing Strategy；`ui-design.md` SC-2 核对要点 1–8；`tasks.md` 3.2 文本与 4.1 边界。
