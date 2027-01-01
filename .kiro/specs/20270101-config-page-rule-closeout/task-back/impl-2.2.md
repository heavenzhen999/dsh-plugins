---
STATUS: DONE
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- `i18n/index.ts` 新增 `KEY.hintEnabledOff`（值逐字 `hintEnabledOff`），zh `关闭后 Open Design 的 MCP 工具未注册给模型；打开启用字段并保存后恢复。`、en `When off, Open Design's MCP tools are not registered with the model; turn Enable on and save to restore them.`，均为单条字典句，无拼接。
- `fields.ts` 扩展 `enabledFieldSpecFor(pluginRowEnabled, draft)`：先按 `draft.trim() === 'false'` 选假态 / 常态 `hintKey` 得基础规格，再沿用现行行关判断（`pluginRowEnabled || text === '' || text === ENABLED_DEFAULT_DRAFT`），不满足时在同一规格上附 `disabledReasonKey: KEY.hintPluginRowOff`；`labelKey` / `kind` / `field` / `defaultValue` 与 `FIELDS`、`ENABLED_FIELD` 不变。
- `settings-card.tsx` 未改（已是 `enabledFieldSpecFor(pluginRowEnabled, enabledField.text)`）；共享包、figma、ui-plus、规则文档、`connection-view.ts`、`tasks.md` 均未触碰；未提交 git；无临时注入开关。
- 测试：`parameters-section.spec.tsx` 新增「启用说明随草稿切换」5 例并改行关默认态一例，`settings-card.spec.tsx` 与 `register.spec.tsx` 的原恒等翻译 / 命名空间回退断言由常态键改假态键，`locales.spec.ts` 登记新键并断言中英文语义。
- **越界一处（请裁决）**：`tests/client/i18n/copy-audit.spec.ts` 冻结分母 30 → 31（该文件自注「新增或删除文案键会让分母变化：这是读数，不是允许漂移的松弛断言——同步改这里的期望值」）。新增字典键必然使其变化，不在本任务允许清单内；不改则该包测试恒 1 红。若判定越界，撤销此文件即可，2.2 的其余改动不受影响。

## 证据明细

### RED（先写测试，未改实现）

命令：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1 > /tmp/task-2.2-test-red.log 2>&1`
读数：`RC=1`；`Test Files 4 failed | 20 passed (24)`；`Tests 10 failed | 291 passed (301)`
日志：`/tmp/task-2.2-test-red.log`

失败用例：

- `locales.spec.ts > 内容面覆盖 > 每个词条都归属某个界面分支（没有未登记的键）`
- `locales.spec.ts > 内容面覆盖 > 假态说明键 hintEnabledOff 两侧各一份：讲清未注册给模型的后果与打开保存的恢复动作`
- `parameters-section.spec.tsx > 7.3 · 行关形态 > 行关但启用草稿等于默认值（假）：仍可编辑，行关原因不覆盖假态说明`
- `parameters-section.spec.tsx > 启用说明随草稿切换：常态 / 假态（行开） > 默认已保存为假且草稿为假：说明位显示假态说明，不出现常态说明`
- `parameters-section.spec.tsx > 启用说明随草稿切换：常态 / 假态（行开） > 草稿在保存前由假切真：说明位即时切回常态说明`
- `parameters-section.spec.tsx > 启用说明随草稿切换：常态 / 假态（行开） > 已保存为真、草稿为假：按草稿显示假态说明，不等保存`
- `parameters-section.spec.tsx > 启用说明随草稿切换：常态 / 假态（行开） > 去空白后为 false 才走假态：带空白的 false 算假，空串不算假`
- `parameters-section.spec.tsx > 参数段：文案全经 t 取词 > 换一份字典即整体换词`
- `register.spec.tsx > 2.5 / 2.6 · registerSettingsCard > 不可用命名空间回退：仍只渲染启用字段…`
- `settings-card.spec.tsx > 2.6 · 文案全经 t 取词 > 换一份字典即整体换词`

典型失败行：`AssertionError: expected '开启后把 Open Design 的 MCP 工具注册给模型；关掉即从工具列表移除。' to be undefined`（假态键尚未存在，说明位仍取常态键）；`settings-card.spec.tsx:672` 处 `getByText('⟨undefined⟩')` 找不到节点（`spec.hintKey` 为 `undefined` 时字段行不渲染说明）。

### GREEN（实现后全量包测试）

命令：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1 > /tmp/task-2.2-test.log 2>&1`
读数：`RC=0`；`Test Files 24 passed (24)`；`Tests 301 passed (301)`（较前次 301 例同量：新增 5 例 + 改写的 5 例，未删除任何用例）
日志：`/tmp/task-2.2-test.log`

中间读数（仅记录，用于支撑上节越界说明）：去掉 copy-audit 分母同步时 `RC=1`，唯一失败为 `copy-audit.spec.ts:432 expect(READING.denominator).toBe(30)` 实收 31。

类型检查：`pnpm -C packages/dsh-open-design-mcp typecheck > /tmp/task-2.2-typecheck.log 2>&1` → `TC=0`（`satisfies Record<OpenDesignMcpKey, string>` 两侧锁步、`KEY.hintEnabledOff` 类型可见）。

### 改动文件

- `packages/dsh-open-design-mcp/src/client/i18n/index.ts`（+5）
- `packages/dsh-open-design-mcp/src/client/components/settings/fields.ts`（+7/−2）
- `packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts`（+13/−1）
- `packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx`（+57/−4）
- `packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx`（+1/−1）
- `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`（+1/−1）
- `packages/dsh-open-design-mcp/tests/client/i18n/copy-audit.spec.ts`（+3/−3，越界一处，见变更摘要）

### 需求与设计核对

| 项 | 落点 |
| --- | --- |
| 1.1 关闭态显示未注册后果 + 打开保存的恢复动作 | `KEY.hintEnabledOff` 两句；`parameters-section.spec.tsx` 默认假、已保存真草稿假、行关默认态三例断言说明位逐字取该句 |
| 1.2 开启态仍为常态说明、不混入恢复动作 | 草稿真切常态、已保存假草稿真、行开行关两态断言；`locales.spec.ts` 断言两句不相同 |
| 1.3 随草稿切换、不等保存 | `enabledFieldSpecFor` 只读 `draft`；「草稿在保存前由假切真」「已保存与草稿不一致」两例 |
| 1.4 该包中英文同时成立 | zh/en 两侧键与文案；`locales.spec.ts` 语义子串（`未注册给模型` / `打开启用字段并保存` / `not registered with the model` / `save to restore`）；恒等翻译用例走包字典 |
| 2.5 既有行关不可用语义不被削弱 | 行关 + 草稿真仍 `disabledReasonKey` 且不可编辑；行关 + 草稿等于默认可编辑且行关原因不覆盖说明；`settings-card.tsx` 与共享字段行未改 |
| `design.md` OpenDesignEnabledHint | 键名 / 键值 / 两句文案逐字一致；helper 签名与「基础规格 → 叠加行关原因」两段顺序一致；验证清单五条全覆盖 |
| `design.md` Error Handling | 仅 `trim() === 'false'` 走假态（带空白 false 算假、空串与 `true` 不算）；行关与假态并存时由共享字段行既有优先级显示行关原因，测试断言两态都不含另一句 |
| `design.md` Testing Strategy | `parameters-section.spec.tsx` 六项（默认假 / 草稿真切真 / 已保存与草稿不一致 / 行关叠加 / 行关默认态 / 恒等翻译）齐备；`settings-card.spec.tsx` 恒等翻译、`register.spec.tsx` 命名空间回退改假态键 |
| 边界 | 未改共享包、`connection-view.ts`、figma/ui-plus、规则文档、`tasks.md`；旧失败句（任务 2.3）相关断言保持原样 |
