STATUS: READY_FOR_REVIEW
TASK: 5.3 注册点与包入口切换
RC: 0
EVIDENCE: /tmp/t53-red.log（RED RC=1，4 条全 AssertionError）/ /tmp/t53-full2.log（包全量 18 files 466 tests RC=0）/ /tmp/t53-typecheck2.log（RC=0）/ /tmp/t53-fmt2.log（本票文件零差异，仅剩既有 tests/tools/index.spec.ts）/ /tmp/t53-lint.log（RC=0）/ /tmp/t53-repo.log（RC=1，6 条 R-2-CM-SHARE-4，承接 8.2）

## 变更摘要

- `src/client/components/settings/register.ts` 改写为按包槽注册点：撤 `registerRowConfigPage` 与 `plugins.row.config`，改调 shared `registerBundleConfigPage`；四必填项 = `packageName`（`PLUGIN_PACKAGE_NAME`）、`namespace`（`NS` = `ENTRY_ID`，与槽 key 不同名）、`fields`（只含 `enabled`）、`card`（5.2 新卡）。旧 `getApi` deps 与座位拼装随组件页退场（卡自建取数面）。
- 字段表 `FIELDS` 直接引用卡内 `ENABLED_FIELD`（`kind: 'boolean'`、默认 `true`、`labelKey` 走本包字典），标签与默认值单一真源；`figma-mcp-settings-card.tsx` 仅加一处 `export`，卡本体一字未动。
- `src/client/index.ts`：`inject` 改为 `['locale','slots','configForms']`（`slots` 保留）；停调组件页注册、改调 `registerConfigPage`；行槽七处陈述整体改写（头部装配面 ②、`slots` 说明、取数面单例、apply 注释、effect 名），无新旧并存；`cardApi` 单例与 `createFigmaMcpCardApi` 引用一并删除。
- 删 `figma-mcp-component-page.tsx` 与其 `.module.css`（删前全仓 rg：代码/测试侧引用只剩 `register.ts` 自身，已随改写消失；README / docs 引用属票 8.2 文档面）。
- `tests/client/components/settings/register.spec.ts` 重写为整包槽断言：整包槽恰一条、注册项三键、`namespace` = `ENTRY_ID` 且 ≠ 包名常量、`fields` 恰一项且布尔默认真、`inject` 恰三项含 `slots`、两视图分支渲染新卡。

## 证据明细

| 项 | 命令 / 日志 | 结果 |
| --- | --- | --- |
| RED | `pnpm -C packages/dsh-figma-mcp exec vitest run tests/client/components/settings/register.spec.ts --maxWorkers=1` → `/tmp/t53-red.log` | RC=1，`Tests 4 failed (4)`，4 条全 `AssertionError`（行槽 vs 整包槽、`FIELDS` undefined、`inject` 两项），无收集期失败 |
| GREEN（本票 spec） | 同命令 → `/tmp/t53-green2.log` | RC=0，`Tests 4 passed (4)` |
| 包全量 | `pnpm -C packages/dsh-figma-mcp exec vitest run --maxWorkers=1` → `/tmp/t53-full2.log` | RC=0，`Test Files 18 passed (18)` / `Tests 466 passed (466)`（含 5.4 口径的脏值/保存/重挂既有用例，无一变红） |
| 类型检查 | `pnpm -C packages/dsh-figma-mcp typecheck` → `/tmp/t53-typecheck2.log` | RC=0 |
| 零命中 A | `rg 'component-page' packages/dsh-figma-mcp/src/client` | 0 命中 |
| 零命中 B | `rg 'plugins\.row\.config' packages/dsh-figma-mcp/src/client` | 0 命中 |
| 零命中 C | `rg 'registerRowConfigPage' packages/dsh-figma-mcp/src/client` | 0 命中 |
| 调用点唯一 | `rg 'registerBundleConfigPage\(' packages/dsh-figma-mcp/src/client` | 恰 1 处（`register.ts:51`，注释不计） |
| inject 三项 | `rg 'export const inject' packages/dsh-figma-mcp/src/client/index.ts` | `['locale', 'slots', 'configForms']`（spec 另有等式断言） |
| 静态检查 | `oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-figma-mcp` → `/tmp/t53-lint.log` | RC=0 |
| 格式检查 | `oxfmt --check packages/dsh-figma-mcp` → `/tmp/t53-fmt2.log` | RC=1，仅剩**既有** `tests/tools/index.spec.ts`（非本票改动）；本票两文件已 `oxfmt` 且零差异 |
| 仓内自查 | `node scripts/check-repo.mjs` → `/tmp/t53-repo.log` | RC=1，6 条全为 `R-2-CM-SHARE-4`（shared README 使用方清单，见 CONCERNS），本票代码面 0 命中 |

## CONCERNS

- `check:repo` 的 6 条 `R-2-CM-SHARE-4` 全落在 `packages/dsh-plugin-shared/README.md` 的使用方清单：本票使 figma 实际导入 `registerBundleConfigPage`、不再导入 `PLUGINS_ROW_CONFIG_SLOT` / `registerRowConfigPage`（另 3 条 `SettingsFieldRow` / `booleanOnlyFieldRowLabels` / `ActionRow` 自 5.2 起既有）。设计 line 146 已把该文件登记为票 **8.2** 收口，本票未越界改文档；中间提交据此预期 `check:repo` 红。
- `packages/dsh-figma-mcp/tests/tools/index.spec.ts` 在 HEAD 即不在 `oxfmt` 口径内（非本票改动）：全量 `fmt:check` 会因此红，承接给该文件所属任务或 8.x 统一格式化。
- `src/client/i18n/index.ts` 头部三处「组件页」措辞（含「组件页无字段、无保存」）已被本票与 5.2 证伪，但该文件属票 5.1 文件面、不在本票边界；建议 8.2 文档收口一并改写。
