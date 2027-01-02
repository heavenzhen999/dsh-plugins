---
STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

- `i18n/index.ts` 新增 `KEY.hintEnabledOff`（`settings.field.enabled.offHint`），中英文各一句：关闭后本包工具未注册给模型，打开启用字段并保存后恢复。
- `fields.ts` 新增并导出纯函数 `enabledFieldSpecFor(draft)`：`draft.trim() === 'false'` 返回只换 `hintKey` 的假态规格，其余返回 `ENABLED_FIELD`；`labelKey` / `kind` / `field` / `defaultValue` 与 `FIELDS` 注册内容不变。
- `settings-card.tsx` 改用 `state.field('enabled').text` 调该 helper，说明位随草稿而非已保存值切换；配置写入口、禁用态与标签文案未动。
- 测试：原先「假态仍显示常态说明」的三条断言改为假态断言，补草稿偏离已保存值（真假/假真）、去空白判定、拨开关后保存前即时切换、中英文与字典键断言。
- 未触碰共享包、open-design/ui-plus、规则文档、`tasks.md`，未提交 git。

## 证据明细

### RED（先写测试，未改实现）

命令：`pnpm -C packages/dsh-figma-mcp test --maxWorkers=1 > /tmp/task-2.1-test-red.log 2>&1`
读数：`RC=1`；`Test Files 3 failed | 18 passed (21)`；`Tests 7 failed | 487 passed (494)`

失败用例（日志 `/tmp/task-2.1-test-red.log`）：

- `locales.spec.ts > 假态说明键 hintEnabledOff 两侧各一份：讲清未注册给模型的后果与打开保存的恢复动作`
- `settings-card.spec.tsx > 参数段：enabled 布尔行 > 已保存为假、草稿为假时说明位切到假态说明且只出现一句`
- `settings-card.spec.tsx > 参数段：enabled 布尔行 > 已保存为真、草稿为假时按草稿显示假态说明（不等保存）`
- `settings-card.spec.tsx > 参数段：enabled 布尔行 > 草稿去空白后为 false 才走假态说明：带空白的 false 仍算假，空串不算`
- `settings-card.spec.tsx > 参数段：enabled 布尔行 > 拨到假后说明位在保存前即时切换，且不触发保存`
- `settings-card.spec.tsx > 文案面 > en 侧文案逐字取英文字典（标签 / 复位 / 标题 / 描述 / 按钮）`
- `integration-save.spec.tsx > 保存后重挂：与票 4 的服务端门控同一条链 > enabled 假→真并保存后 5 个 figma_* 重新注册，状态路由始终在`

典型失败行：`expected [ '开启后把本包的工具注册给模型，关闭时从工具列表移除。' ] to deeply equal [ undefined ]`（假态键尚未存在，说明位仍取常态键）。

### GREEN（实现后全量包测试）

命令：`pnpm -C packages/dsh-figma-mcp test --maxWorkers=1 > /tmp/task-2.1-test.log 2>&1`
读数：`RC=0`；`Test Files 21 passed (21)`；`Tests 494 passed (494)`

类型检查：`pnpm -C packages/dsh-figma-mcp typecheck > /tmp/task-2.1-typecheck.log 2>&1` → `RC=0`（`satisfies ConfigFieldSpec` 与 `KEY` 键联合锁定通过）。

### 改动文件

- `packages/dsh-figma-mcp/src/client/i18n/index.ts`
- `packages/dsh-figma-mcp/src/client/components/settings/fields.ts`
- `packages/dsh-figma-mcp/src/client/components/settings/settings-card.tsx`
- `packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts`
- `packages/dsh-figma-mcp/tests/client/components/settings/settings-card.spec.tsx`
- `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx`

`git status --porcelain` 仅上述 6 个文件为 `M`，无新增/删除。

### 需求与设计核对

- 需求 1.1：草稿为假 → `hintEnabledOff`（zh 含「未注册给模型」，en 含 `not registered with the model`）并给出「打开启用字段并保存」/「turn Enable on and save」恢复动作；用例覆盖 zh/en 两态。
- 需求 1.2：草稿为真 → 仍取 `hintEnabled`（开启注册、关闭移除）；假态键句式不含开启态语义。
- 需求 1.3：`拨到假后说明位在保存前即时切换` 用例用有状态草稿替身点击开关后立即断言切到假态，且 `calls.saves === 0`；`已保存为真/草稿为假`、`已保存为假/草稿为真` 两组证明选择基于草稿而非 `state.value`。
- 需求 1.4：zh / en 两侧均有新键与逐字断言；本包为 `dsh-ui-plus` 之外的两个包之一（本任务只改 figma，open-design 由 2.2 承接）。
- 需求 2.5：`R-CONFIG-ENABLE-GATES` 的保存语义与说明位结构未改——写入口仍 `actions.edit('enabled', …)`，禁用条件仍 `!state.writable || state.saving`，未新增/移除段。
- 设计 `FigmaEnabledHint`：键名 `settings.field.enabled.offHint`、中英文文案、`enabledFieldSpecFor(draft: string): ConfigFieldSpec` 签名与语义、`settings-card.tsx` 改接 `state.field('enabled').text`、保留 `ENABLED_FIELD`/`FIELDS` 导出，逐条落地。
- 设计 `Error Handling`：草稿空串/带空白/非布尔文本均不误判假态（`空串不算` 用例断言回常态说明），不抛错、不写配置。
- 设计 `Testing Strategy`（figma 段）：改说明前切换、真↔假两组偏离、zh/en、键清单与语义子串、`integration-save.spec.tsx` 假态断言改假态键，全部覆盖。
- 设计 `Boundary Commitments`：仅动本包三源三测；共享包、open-design、规则文档零改动。
