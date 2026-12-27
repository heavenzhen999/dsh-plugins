---
VERDICT: APPROVED
TASK: T01
---

## 变更摘要以外的核验（≤10 行）

1. 四条读数独立复跑全部吻合：`plugins.row.config` 在 `packages` 下 0 命中；`registerBundleConfigPage` 恰 2 行（`plugins-config-slot.ts:87` 定义 + `client/index.ts:68` 桶导出），槽文件内 1 个定义；协议 `enabled` 仅 `:30` 注释 + `:45` 字段；`config.enabled|values.enabled` 恰 2 处（`mount.ts:51`、`:144`，均为 `values.enabled`，`config.enabled` 0 命中）。
2. 宿主三处契约行号未漂移：`slot-contract.ts:167` 为 `{ kind:'keyed'; scope:'root'; owner:PluginConfigViewProps }`，owner 形态 `view:'summary'|'page'` + 可选 `form`（:26-31）；`PluginManagerPage.tsx:711` 逐字 `renderSlot('plugins.row.config', { view: 'page', form }, { entryKey: key })`，`:688` 取 `rowConfigKey(pkg.name, row.rowId)`；`config-ledger.ts:36-38` 返回 `${bundle}#${rowId}`。宿主仓该目录 `git status` 为空。
3. 共享导出面五项签名与报告一致，「槽 key 取包名、不支持 `#rowId`」成立：`:105` `key: options.packageName`，且注册槽名硬编码 `PLUGINS_BUNDLE_CONFIG_SLOT`、注册期造 `SettingsFormModel` —— 行槽注册器不可复用本体，2 号票须新写；shared 内无第二个 config 页注册器，`row-config-slot.ts` 与 `PLUGINS_ROW_CONFIG_SLOT` 均不存在。
4. rowId 三方逐字：patch `:9` `id: heavenzhen999-dsh-figma-mcp` = `config.ts:34` `ENTRY_ID` = `design.md:236` 期望值；`PACKAGE_NAME`（:37）= `@heavenzhen999/dsh-figma-mcp`，与行 id 不同名。
5. 边界合规：`git status --porcelain -uall` 仅 `task-back/impl-T01.md` 未跟踪；产品源码零改动，无提交（HEAD `913f8494`）；宿主与 shared 均只读。
6. 日志可独立复现：四条命令原文 + 输出 + `RC`、宿主三处逐行摘录、逐条「一致」结论均在 `logs/baseline-T01.log`；按日志复跑得到相同值。
7. 非阻塞：实现者 CONCERN 称「票面宿主路径为 `apps/web/packages/client/...`」，该路径在 spec 内不存在（`requirements.md:22`、`design.md:402` 已写 `packages/client/ui-plugin-manager/src/client/...`），属 CONCERN 误述，应撤销、不向下游传递。

## 证据明细

### A. 四条读数（自行复跑，工作树 `auto-fd04b131`）

| 读数 | 复跑命令（摘） | 实读 | 票面期望 | 判定 |
| --- | --- | --- | --- | --- |
| 行槽使用数 | `grep -rn 'plugins\.row\.config' packages -e '*.ts' -e '*.tsx' -e '*.md' -e '*.yml' -l \| grep -v node_modules \| wc -l` | `0` | 0 | 一致 |
| shared 注册器 | `grep -rn 'registerBundleConfigPage' packages/dsh-plugin-shared/src` | 2 行：`plugins-config-slot.ts:87`、`client/index.ts:68`；槽文件内 `grep -c` = 1 | 2 行 / 1 个 | 一致 |
| 协议 `enabled` | `grep -n 'enabled' packages/dsh-figma-mcp/src/shared/protocol.ts` | `30:` 注释、`45: enabled: boolean` | `:45` 字段 + `:30` 注释 | 一致 |
| 配置启用读数 | `grep -rnE 'config\.enabled\|values\.enabled' packages/dsh-figma-mcp/src` | `mount.ts:51`、`mount.ts:144`，均 `values.enabled` | 2 处 `:51`/`:144` | 一致 |

### B. 宿主三处契约（亲读 `~/Workspaces/deepseek-harness/packages/client/ui-plugin-manager/src/client/`）

- `slot-contract.ts:167`：`'plugins.row.config': { kind: 'keyed'; scope: 'root'; owner: PluginConfigViewProps }`；注释 `:160-166` 明写 keyed by `<package name>#<row id>`、absent description 回落 `view: 'summary'`。
- `slot-contract.ts:26-31`：`PluginConfigViewProps { readonly view: 'summary' | 'page'; readonly form?: ConfigPageForm | undefined }`。
- `PluginManagerPage.tsx:688` `const key = rowConfigKey(pkg.name, row.rowId)`；`:706` summary 注入；`:711` 逐字 `{ view: 'page', form }`。
- `config-ledger.ts:36-38` `rowConfigKey(bundle, rowId)` → `` `${bundle}#${rowId}` ``。
- 宿主仓 `git -C ~/Workspaces/deepseek-harness status --porcelain -- packages/client/ui-plugin-manager` 输出为空 → 只读边界成立。

### C. 共享包导出面五项（亲读）

- `registerBundleConfigPage(ctx: ConfigSlotContext, options: BundleConfigPageOptions): () => void`（`:87`）；`BundleConfigPageOptions`（`:62`）= `{ packageName; namespace; fields: readonly ConfigFieldSpec[]; card }`；`ConfigSlotContext`（`:47`）= `{ slots: { inject, register }; configForms?: { get<T> }; locale?: unknown }`；`unregister`（`:114`）清去重键 + `model?.dispose()` + `disposeInjection()`。
- `ConfigPageTranslate`（`i18n/plugin-config-page-text.ts:59`）；`configPageText(t, key)`（`:68`，缺键落 zh 默认值）。
- `TAG_TONE_OF_TIER`（`settings/status-tier.ts:25`）、`DOT_STATE_OF_TIER`（`:37`）、`StatusTier`（`:16`）。
- 「不可复用本体」判据：`plugins-config-slot.ts:105` `key: options.packageName`（包名即 key）+ 注册槽名固定 `PLUGINS_BUNDLE_CONFIG_SLOT` + 注册期强制造 `SettingsFormModel`；行槽需要 `<包名>#<行 id>` key 与不挂表单的渲染，二者语义冲突，结论成立。
- 旁证：shared 内 `export function register.*Config` 仅 `registerBundleConfigPage` 一处；`behaviors/` 下无 `row-config-slot.ts`。

### D. rowId 逐字比对

- `packages/dsh-figma-mcp/cordis.patch.yml:9` `- id: heavenzhen999-dsh-figma-mcp`；`:10` `name: '@heavenzhen999/dsh-figma-mcp'`；`:11-12` 仍有 `config: enabled: false`（基线现状，归 3 号票删）。
- `packages/dsh-figma-mcp/src/shared/config.ts:34` `ENTRY_ID = 'heavenzhen999-dsh-figma-mcp'`；`:37` `PACKAGE_NAME = '@heavenzhen999/dsh-figma-mcp'`。
- `design.md:236` 期望 `heavenzhen999-dsh-figma-mcp` → 三方逐字一致；拼出的行槽 key 为 `heavenzhen999-dsh-figma-mcp#heavenzhen999-dsh-figma-mcp`。

### E. 边界与机械项

- `git status --porcelain -uall`：仅 `?? .kiro/specs/20261207-figma-two-level/task-back/impl-T01.md`；`logs/baseline-T01.log` 命中 `.gitignore:15` 的 `*.log`（预期不跟踪）。
- 占位标记（`TBD|TODO|FIXME|HACK|XXX`）在 `task-back/` 0 命中；无硬编码密钥。
- 测试：N/A —— 本票为只读基线勘测，票面无测试/构建命令；RED 阶段 N/A。

### F. 日志审计性

`baseline-T01.log` 逐段可追溯：`[1]` install `RC=0`；`[2]` 四条读数各带 `$ ` 原文、输出与 `RC`；`[3]` 宿主三处逐行摘录 + 路径更正；`[4]` 五项签名与转出位；`[5]` rowId 比对；`[6]` 汇总。按该日志复跑，各读数与摘录均可重现，结论不依赖实现者口述。

### G. 发现

1. `Suggestion` —— `baseline-T01.log` 的读数 1 用了 `-l` + 扩展 include 的变体命令，与 `requirements.md:17` 的命令形态不同；同日志内也已给出票面原形（`RC=1`、空输出），结论不受影响。建议后续票照抄票面命令形态。
2. `FYI` —— `impl-T01.md` 的 CONCERN（宿主路径 `apps/web/...`）在 spec 内无对应文本（`requirements.md:22`、`design.md:402` 均已正确），属误述，不应传递到 2 号票。
3. `FYI` —— `impl-T01.md` 尚未提交（HEAD `913f8494`），按 `kiro-impl` 步骤 e 与本层覆盖由收口提交承接，非本票缺陷。
