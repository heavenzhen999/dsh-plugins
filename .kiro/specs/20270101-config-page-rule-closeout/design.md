# 设计文档：20270101-config-page-rule-closeout

## Overview

**Purpose**：本规格把规则 02（配置页规则收口）落为可验证的规则、最小实现同步与登记，让标准、配置页说明、测试与台账对 `N-02`、`N-04`、`N-11` 给出同一事实。**Users**：规则维护者据此复核与继续推进规则 03；配置页使用者获得随草稿即时切换的启用字段后果与恢复提示。**Impact**：两个 MCP 插件的启用字段说明改为按草稿切换，open-design 的测试失败句收为单条字典模板，三条标准条款、共享限制档与总待办台账同步；不新增屏级结构、宿主 API 或运行依赖。

### Goals

- 需求 1～2：三个带启用字段的包中，缺少假态说明的两个包（figma、open-design）按草稿切换说明；`R-CONFIG-ENABLE-GATES` 的负例经过真实注入并回填结论。
- 需求 3～4：`N-04` 点名的旧配置页与承接事项逐项有定论；`R-CONFIG-SECTION-ORDER` 从迁移占位改为现行两段口径；核出的 open-design 拼句违规得到修复。
- 需求 5：`plugins.row.config` 与字段 id 前缀按「存在需求时适用」书写，并登记当前例外；不实现无消费方的能力。
- 需求 6：改动面限定在规则收口必需范围内，证据、登记与门禁闭环。

### Non-Goals

- 不实现 `N-05`、`N-06`、`N-15`，不重写 `R-CONFIG-NO-STRING-CONCAT`、`R-CONFIG-ICON-HIT-AREA` 等仍为迁移占位的条款，不把它们自动化。
- 不实现 `plugins.row.config` 注册分支、槽名常量、`idPrefix`，不改宿主槽契约；不迁现有整包配置页。
- 不改保存草稿模型、两层开关语义、两段页结构、屏级布局或宿主 `SettingsForm` 行为；不新增依赖、不发布版本。

## Boundary Commitments

### This Spec Owns

- `N-02`：figma 与 open-design 的启用字段假态说明、字典键、按草稿选择逻辑与测试；`R-CONFIG-ENABLE-GATES` 的立据与负例复核结论。ui-plus 仅作既有形态的回归验证。
- `N-04`：`task-back/n04-audit.md` 的逐项对账；`R-CONFIG-SECTION-ORDER` 的现行化；open-design `connection-view` 的失败句拼句整改及其测试；旧档中与这些事项相关的日期化失效/收口说明。
- `N-11`：`R-CONFIG-SLOT-BUNDLE` 的行槽条件适用条款与 `docs/limits/plugin-shared.md` 的当前例外登记；不新增能力。
- 规则收口的证据：负例注入记录、逐项审计、验证日志与门禁结果；总待办台账中对应行和汇总数字的同步。

### Out of Boundary

- 规则 03 的三项（设计类/配置类机械判据、负例复核字段与元检查、规格状态与任务回填）及其余批次的任何规则、产品能力。
- `R-CONFIG-SLOT-BUNDLE` 以外的 `R-CONFIG-*` 条款重写；特别是 `R-CONFIG-CUSTOM-COPY`、`R-CONFIG-NO-STRING-CONCAT`、`R-CONFIG-ICON-HIT-AREA`、`R-CONFIG-RUNTIME-*` 的迁移占位与负例。
- 共享包 API 变更（`ConfigFieldSpec`、`SettingsFieldRow`、`PluginConfigPage`、`slot-names.ts`、`plugins-config-slot.ts`）；宿主 `SettingsForm` 与配置写入口变更；新依赖；其它插件的配置页。
- 屏级 UI 结构、样式、视觉回归，稿面改动；旧台账的历史正文批量改写。
- 重新引入三段结构、独立状态段、徽章、清除入口或通用的「保存/启用/清除后重拉」要求。

### Allowed Dependencies

- 既有共享面：`@heavenzhen999/dsh-plugin-shared/client` 的 `ConfigFieldSpec`、`SettingsFieldRow`（按 `spec.hintKey` 取词、`disabledReasonKey` 优先）、`PluginConfigPage` 与 `SavePreparer`（不改接口）。
- 既有包内面：figma/open-design 的 `fields.ts`、`settings-card.tsx`、`i18n/index.ts`、`connection-view.ts`；open-design 的 `enabledFieldSpecFor(pluginRowEnabled, draft)` 调用点已传入草稿。
- 既有文档和流程：`docs/standards/08-配置页.md`、`docs/limits/plugin-shared.md`、`docs/todo/`；DSH 0.4 限制调查结论；仓库 `pnpm` 的检查与测试脚本。
- 依赖方向：`packages/<插件>` → `dsh-plugin-shared`；共享包不依赖插件；文档不得成为运行期依赖。禁止新增反向 import。

### Revalidation Triggers

- `SettingsFieldRow` 改变 hint 渲染、`disabledReasonKey` 优先级，或 `ConfigFieldSpec.hintKey` 的语义；宿主 `SettingsForm` 改变 `state.field(...).text` 的草稿/已保存值语义或保存载荷。
- MCP 类配置页的段结构、段属性或新增 MCP 类配置包，须复核 `R-CONFIG-SECTION-ORDER` 的覆盖。
- 首次出现 `plugins.row.config` 真实需求，或宿主槽契约变化，须先补共享行槽与 `idPrefix` 能力并重新收紧本条款。
- 修改 `R-CONFIG-ENABLE-GATES`、`R-CONFIG-SECTION-ORDER`、`R-CONFIG-SLOT-BUNDLE` 任一文本，须重跑对应负例、交叉引用和文档门禁。
- 给其它包新增启用字段，须扩展需求 1 的语义与测试覆盖，而不只复制字典键。

## Architecture

### Existing Architecture Analysis

- 配置页由宿主 `SettingsForm` 承载保存行，共享 `PluginConfigPage` 包装表单并把字段草稿投影给卡，`SettingsFieldRow` 按 `ConfigFieldSpec.hintKey` 取词；当 `disabledReasonKey` 命中时优先显示不可用原因。该模式已由 ui-plus 的 `draftSpecOf` 验证：按草稿文本覆盖 `hintKey` 即可实现假态说明，无需新共享接口。
- figma 与 open-design 的 `fields.ts` 已持有字段规格与启用默认值（figma 默认真、open-design 默认假）；figma 的卡目前固定传 `ENABLED_FIELD`，open-design 的卡已把 `enabledField.text` 传给 `enabledFieldSpecFor`，因此前者需在卡里接入按草稿选择，后者只需扩展已有 helper。
- MCP 类配置页已由 `20261215-config-page-form-revision` / `20261219-config-page-panel-refine` 改为两段（`params` → `verify`），测试用 `[data-config-section]` 断言段名与顺序；现行 `R-CONFIG-SECTION-ORDER` 文本仍是迁移前占位，需要以现行实现为准重写，而不是反向改代码。
- open-design 的 `connection-view.ts` 是描述行的唯一取句处。当前 `probeSentenceOf` 将 `testFailedTitle`、可选 `testTimedOut`、`testFailedBody` 多段字典句用 `MIDDLE_DOT` 串接；同文件其余取句均已是单条字典模板。按现行 `R-CONFIG-COPY-DICTIONARY` 禁拼句口径，需要改成按 `timedOut` 二选一的单条模板。
- 行配置槽没有消费方：`slot-names.ts` 只导出整包槽，`registerBundleConfigPage` 只注入整包槽，`SettingsFieldRow` 以字段名直接作 DOM id；DSH 0.4 调查明确不迁 `plugins.row.config`。因此采用条款条件化与例外登记，不引入能力。

### Architecture Pattern & Boundary Map

**Architecture Integration**：

- 选定模式：包内「字段规格装饰 + 既有共享渲染」与文档/台账的「单一现行口径 + 历史记录附注」。不新建组件或服务。
- 领域边界：各包拥有自己的字段提示文字与选择纯函数；共享行只消费 `hintKey`；标准文件拥有规则文本；总待办台账拥有面向维护者的当前状态；spec `task-back` 拥有逐项证据，不反向成为运行期依赖。
- 保留的既有模式：`SettingsFieldRow` 的可用性优先级、`PluginConfigPage` 的保存边界、open-design 的连接视图纯度、`docs/todo` 的状态头格式与仓库规则面同批验证。
- 新组件的理由：无新增运行组件；仅新增包的 i18n 键、既有 helper 的纯函数分支、证据文档。
- Steering 符合度：遵循 `AGENTS.md` 的规则面单独立项与同批门禁；只改文案/规则，不触屏级 UI 布局，故 UI 设计门判否。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / 客户端 | TypeScript `~5.7.2`，React `^19.3.1`（各包已有依赖） | 字段规格、说明渲染、连接视图纯函数 | 不新增依赖，不改构建配置 |
| 共享 UI 契约 | `@heavenzhen999/dsh-plugin-shared`（仓内包） | `ConfigFieldSpec` / `SettingsFieldRow` / `PluginConfigPage` 的既有契约 | 仅消费，不改导出面 |
| 测试 | Vitest `^4.1.12` + 既有 jsdom 组件测试 | 字段说明、保存负例、连接句与 i18n 键审计 | 按包运行；不使用过滤参数 |
| 文档 / 规则 | Markdown 标准、限制档与待办台账 | 三条条款、例外、对账与总台账 | 由 `pnpm check:docs` / `check:all` 检查 |
| 运行时 / 宿主 | DSH `0.4.0-rc.2` 冒烟环境（不改宿主） | 全量启动冒烟、验证无新增未激活条目 | 仅验证，不改宿主代码或 profile |

## File Structure Plan

### Directory Structure

```
.kiro/specs/20270101-config-page-rule-closeout/
├── requirements.md
├── research.md
├── design.md
└── task-back/
    ├── n04-audit.md          # N-04 七项逐项结论与依据
    ├── negative-checks.md    # ENABLE-GATES / SECTION-ORDER 注入复验记录
    └── validate-full.md      # 收尾门禁、需求覆盖与边界核对

docs/
├── limits/
│   └── plugin-shared.md      # 行槽/idPrefix 当前例外登记
├── standards/
│   └── 08-配置页.md          # ENABLE-GATES 回填；SECTION-ORDER 重写；SLOT-BUNDLE 条件化
└── todo/
    ├── 20261026-规范落地差距.md       # §11 追加日期化复核指针
    ├── 20261203-配置页迁移差异.md     # D-06 追加收口说明
    ├── 20261205-配置页迁移中间批承接.md # §2 旧重拉子句注明被取代
    └── 20261231-todo项状态汇总.md     # N-02/N-04/N-11 收口与计数同步

packages/dsh-figma-mcp/
├── src/client/
│   ├── i18n/index.ts
│   └── components/settings/
│       ├── fields.ts
│       └── settings-card.tsx
└── tests/client/
    ├── i18n/locales.spec.ts
    └── components/settings/
        ├── settings-card.spec.tsx
        └── integration-save.spec.tsx

packages/dsh-open-design-mcp/
├── src/client/
│   ├── i18n/index.ts
│   └── components/settings/
│       ├── fields.ts
│       └── connection-view.ts
└── tests/client/
    ├── i18n/locales.spec.ts
    └── components/settings/
        ├── parameters-section.spec.tsx
        ├── settings-card.spec.tsx
        ├── connection-view.spec.ts
        └── register.spec.tsx
```

交付时另在 `task-back/` 保留必要验证 markdown；运行日志属仓库忽略项，写入临时位置并在验证文件中引用。

**组件到文件**：

| 组件 | 主要文件 |
| --- | --- |
| FigmaEnabledHint | `packages/dsh-figma-mcp/src/client/components/settings/fields.ts`、`settings-card.tsx`、`src/client/i18n/index.ts` 及对应测试 |
| OpenDesignEnabledHint | `packages/dsh-open-design-mcp/src/client/components/settings/fields.ts`、`src/client/i18n/index.ts` 及对应测试 |
| OpenDesignTestCopy | `packages/dsh-open-design-mcp/src/client/components/settings/connection-view.ts`、`src/client/i18n/index.ts` 及对应测试 |
| StandardClauses | `docs/standards/08-配置页.md` |
| N04AuditAndLedger | `task-back/n04-audit.md`、`docs/todo/20261231-todo项状态汇总.md`、三份旧 todo 档、`docs/limits/plugin-shared.md` |
| NegativeCheckEvidence | `task-back/negative-checks.md`（配合包测试与临时注入） |
| CloseoutVerification | `task-back/validate-full.md`、`docs/todo/20261231-todo项状态汇总.md`（§8 最终验证读数） |

### Modified Files

- `docs/standards/08-配置页.md` — 三条条款的事实回填/重写/条件化；不动的条款保持原文。
- `docs/limits/plugin-shared.md` — 在「已知功能缺口（不修的理由）」增加不提供行槽注册分支与 `idPrefix` 的当前例外说明。
- `docs/todo/20261231-todo项状态汇总.md` — 回填三个 N 项并同步计数、逐文件覆盖、§5.2 取代说明、§4 收口记录、§7 顺序与 §8 验证/边界。
- `docs/todo/20261026-规范落地差距.md`、`docs/todo/20261203-配置页迁移差异.md`、`docs/todo/20261205-配置页迁移中间批承接.md` — 仅追加日期化复核/收口说明，不改历史原句。
- `packages/dsh-figma-mcp/src/client/i18n/index.ts`、`src/client/components/settings/fields.ts`、`src/client/components/settings/settings-card.tsx` — 假态键、草稿选键 helper 与卡接线。
- `packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/client/components/settings/integration-save.spec.tsx` — 按新语义更新并覆盖草稿切换。
- `packages/dsh-open-design-mcp/src/client/i18n/index.ts`、`src/client/components/settings/fields.ts` — 假态键与 helper 扩展；替换旧失败句键。
- `packages/dsh-open-design-mcp/src/client/components/settings/connection-view.ts` — 单条失败模板选择，删除句间拼接。
- `packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts`、`tests/client/components/settings/parameters-section.spec.tsx`、`settings-card.spec.tsx`、`connection-view.spec.ts`、`register.spec.tsx` — 假态/键清单/新句/负例断言更新。
- 新建 `.kiro/specs/20270101-config-page-rule-closeout/task-back/n04-audit.md`、`negative-checks.md`、`validate-full.md` — 审计与收尾证据。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 证据 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 关闭态显示未注册与恢复动作 | FigmaEnabledHint、OpenDesignEnabledHint | `KEY.hintEnabledOff`、字典值、组件测试 | — |
| 1.2 | 开启态仍为常态说明 | FigmaEnabledHint、OpenDesignEnabledHint | `KEY.hintEnabled`、组件测试 | — |
| 1.3 | 说明随草稿切换、不等保存 | FigmaEnabledHint、OpenDesignEnabledHint | `enabledFieldSpecFor(draft)` 及既有 open-design 签名 | — |
| 1.4 | 三包与中英文同时成立 | FigmaEnabledHint、OpenDesignEnabledHint、既有 ui-plus | 三包字典与测试；ui-plus 回归 | — |
| 2.1 | 常量注入使保存测试失败并指出不一致 | NegativeCheckEvidence | open-design 保存用例 + 可读断言消息 | 负例注入流程 |
| 2.2 | 测试不捕获时补最小测试 | NegativeCheckEvidence、OpenDesignEnabledHint | 测试文件与注入记录 | 负例注入流程 |
| 2.3 | 撤销后恢复通过 | NegativeCheckEvidence | 注入前后测试记录 | 负例注入流程 |
| 2.4 | 条款记录日期/注入点/失败/回归 | StandardClauses | `R-CONFIG-ENABLE-GATES` 的立据与负例段 | — |
| 2.5 | 既有保存/两面/说明位要求保持 | StandardClauses、OpenDesignEnabledHint | 条款正文不改语义；既有测试回归 | — |
| 3.1 | 七项旧事项逐项列出结论 | N04AuditAndLedger | `task-back/n04-audit.md` 矩阵 | — |
| 3.2 | 每项归入三类并附证据 | N04AuditAndLedger | 矩阵的结论列与证据列 | — |
| 3.3 | 仍遗漏项在本 spec 补齐或登记 | StandardClauses、OpenDesignTestCopy、N04AuditAndLedger | SECTION-ORDER、connection-view、审计矩阵 | — |
| 3.4 | 台账/标准/实现证据一致 | N04AuditAndLedger | 总台账、标准文本、审计记录互查 | 收尾核对 |
| 3.5 | 保留历史并标出取代/关闭 | N04AuditAndLedger | 三处旧档日期化附注、§5.2 | — |
| 4.1 | SECTION-ORDER 脱离占位 | StandardClauses | `R-CONFIG-SECTION-ORDER` 重写 | — |
| 4.2 | 两段结构与引用一致 | StandardClauses | 条款文本 + 既有卡片测试 | — |
| 4.3 | 重拉子句有定论或写成要求 | StandardClauses、N04AuditAndLedger | 审计矩阵、旧档附注、§5.2 | — |
| 4.4 | 判定方式与不判边界明确 | StandardClauses、NegativeCheckEvidence | 条款判定方式、负例记录 | 负例注入流程 |
| 4.5 | 条款/登记引用一致 | StandardClauses、N04AuditAndLedger | 引用检索与文档门禁 | 收尾核对 |
| 5.1 | 行槽条款条件适用 | StandardClauses | `R-CONFIG-SLOT-BUNDLE` 重写 | — |
| 5.2 | 当前缺行槽能力不判违规 | StandardClauses | 条款判定方式与例外 | — |
| 5.3 | 当前例外可检索 | StandardClauses、N04AuditAndLedger | 标准正文 + `docs/limits/plugin-shared.md` | — |
| 5.4 | 未来首个单行需求先补能力 | StandardClauses | 条款的准入句 | — |
| 5.5 | 整包注册要求不放宽 | StandardClauses | 条款保留项 + 既有整包注册测试 | — |
| 6.1 | 三 N 项结论入规则/登记/证据 | StandardClauses、N04AuditAndLedger、CloseoutVerification | 标准、总台账、`validate-full.md` | 收尾核对 |
| 6.2 | 全量门禁与冒烟通过 | CloseoutVerification | `pnpm check:all`、`pnpm smoke` | 收尾验证 |
| 6.3 | 既有行为与结构不变 | 所有实现组件 | 既有测试回归 + 变更文件边界核对 | 收尾核对 |
| 6.4 | 无法闭合项登记为范围外 | N04AuditAndLedger、CloseoutVerification | 审计矩阵的范围外条目与总台账 | — |
| 6.5 | 不夹带规则 03/其它批次 | `Boundary Commitments`、CloseoutVerification | 文件清单与实际 diff 核对 | 收尾核对 |

## Components and Interfaces

| 组件 | 领域 / 分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| FigmaEnabledHint | figma / 客户端 UI | 按草稿为启用字段选假态/常态说明 | 1.1–1.4、2.5 | 共享 `ConfigFieldSpec` / `SettingsFieldRow`（P0） | State、UI 文案 |
| OpenDesignEnabledHint | open-design / 客户端 UI | 同上，并保留行关不可用原因优先级 | 1.1–1.4、2.5 | 共享字段行（P0）、现有 `enabledFieldSpecFor` | State、UI 文案 |
| OpenDesignTestCopy | open-design / 客户端 UI | 失败描述句改为自包含字典模板 | 3.3、6.1 | 共享 `fmt`（P0）、包字典（P0） | UI 文案 |
| StandardClauses | 规则 / 文档 | 三条标准条款与例外登记更新 | 2.4–2.5、3.3–3.5、4.1–4.5、5.1–5.5、6.1 | 需求与审计证据（P0） | 规则文档 |
| N04AuditAndLedger | 规则 / 登记 | N-04 逐项对账、旧档附注、总台账同步 | 3.1–3.5、4.3、5.3、6.1、6.4 | 实测代码/测试证据（P0） | 文档契约 |
| NegativeCheckEvidence | 验证 | 两次负例注入/撤销与结论 | 2.1–2.3、4.4 | 包测试与共享保存边界（P0） | 验证记录 |
| CloseoutVerification | 验证 | 门禁、冒烟、需求覆盖与边界核对 | 6.1–6.5、2.5、4.5 | 仓库脚本（P0） | 验证记录 |

### Client UI

#### FigmaEnabledHint

| 字段 | 细节 |
| --- | --- |
| Intent | 让 figma 配置卡的启用字段按当前草稿显示假态或常态说明 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 2.5 |

**Responsibilities & Constraints**

- 新增 `KEY.hintEnabledOff`（值 `settings.field.enabled.offHint`），中英文各一条：zh `关闭后本包的工具未注册给模型；打开启用字段并保存后恢复。`，en `When off, this package's tools are not registered with the model; turn Enable on and save to restore them.`。
- 在 `fields.ts` 提供并导出纯函数 `enabledFieldSpecFor(draft: string): ConfigFieldSpec`：`draft.trim() === 'false'` 时返回以 `KEY.hintEnabledOff` 替换 `hintKey` 的规格，其余情况返回 `ENABLED_FIELD`；其余字段不变。
- `settings-card.tsx` 用 `state.field('enabled').text` 调用该 helper，不再把 `ENABLED_FIELD` 直接交给 `SettingsFieldRow`。
- 不改共享字段行、不写配置、不改变默认值或 `FIELDS` 的注册内容；不回显草稿到任何持久化位置。

**Contracts**：State [x] / UI 文案 [x] / Service [ ] / API [ ] / Event [ ] / Batch [ ]

##### Service Interface

```typescript
export function enabledFieldSpecFor(draft: string): ConfigFieldSpec
```

- 前置条件：`draft` 为该卡从宿主表单模型取到的启用字段草稿文本；空串、`'true'`、`'false'` 均合法。
- 后置条件：仅 `'false'` 返回假态 `hintKey` 的规格；`labelKey`、`kind`、`field`、`defaultValue` 与 `ENABLED_FIELD` 相同。
- 不变量：不读写配置、不修改传入值、不依赖语言环境；取词由 `SettingsFieldRow` 与包字典完成。

**Implementation Notes**

- 集成：保留 `ENABLED_FIELD` 和 `FIELDS` 现有导出供注册点使用；卡片只在渲染期替换规格。`SettingsFieldRow` 的 `spec.hintKey` 取词与 `spec.disabledReasonKey` 优先级保持原样。
- 校验：`settings-card.spec.tsx` 覆盖已保存真/假、已保存与草稿不一致、拨动开关后的说明切换、中文与英文；`locales.spec.ts` 覆盖新键存在与语义子串；`integration-save.spec.tsx` 中原先等旧说明的假态断言改为假态键。
- 风险：若把选择基于 `state.value` 而非草稿，用户拨动后到保存前会显示旧提示，与需求 1.3 冲突；测试必须专门覆盖这一情形。

#### OpenDesignEnabledHint

| 字段 | 细节 |
| --- | --- |
| Intent | 让 open-design 配置卡按草稿切换启用说明，并保留行关不可用的原因优先级 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 2.5 |

**Responsibilities & Constraints**

- 新增 `KEY.hintEnabledOff`（值 `hintEnabledOff`）；zh `关闭后 Open Design 的 MCP 工具未注册给模型；打开启用字段并保存后恢复。`，en `When off, Open Design's MCP tools are not registered with the model; turn Enable on and save to restore them.`。
- 扩展现有 `enabledFieldSpecFor(pluginRowEnabled: boolean, draft: string): ConfigFieldSpec`：先依据 `draft.trim() === 'false'` 得到基础规格（假态替换 `hintKey`，否则 `ENABLED_FIELD`）；再沿用现行行关判断 `pluginRowEnabled || text === '' || text === ENABLED_DEFAULT_DRAFT`，不满足时在同一规格上保留 `disabledReasonKey: KEY.hintPluginRowOff`。`disabledReasonKey` 的显示优先于普通 `hintKey`，由共享字段行既有逻辑执行。
- 保留 `ENABLED_FIELD`、`FIELDS` 与 `settings-card.tsx` 的既有调用方式（卡已传 `enabledField.text`），无共享 API 变更。
- 假态与行关提示不互相改写：行开时显示按草稿的常态/假态；行关且草稿偏离默认时报行关不可用原因。

**Contracts**：State [x] / UI 文案 [x] / Service [ ] / API [ ] / Event [ ] / Batch [ ]

##### Service Interface

```typescript
export function enabledFieldSpecFor(pluginRowEnabled: boolean, draft: string): ConfigFieldSpec
```

- 前置条件：`pluginRowEnabled` 是插件行开启态；`draft` 是启用字段草稿文本。
- 后置条件：返回规格的 `hintKey` 由 `draft.trim() === 'false'` 决定；当且仅当行关且 `draft.trim()` 既非空也不等于 `ENABLED_DEFAULT_DRAFT` 时附 `disabledReasonKey: KEY.hintPluginRowOff`。
- 不变量：不写配置；`labelKey` / `kind` / `field` / `defaultValue` 不变；不禁用其它字段，也不改变行与字段互不覆盖的保存语义。

**Implementation Notes**

- 集成：`settings-card.tsx` 已是 `enabledFieldSpecFor(pluginRowEnabled, enabledField.text)`，本 spec 不改其保存与状态刷新接线。
- 校验：`parameters-section.spec.tsx` 改用/新增断言：默认已保存假且草稿假显示 `hintEnabledOff`；草稿真显示 `hintEnabled`；已保存假、草稿真在保存前已切常态；行关 + 草稿真显示 `hintPluginRowOff` 且不可编辑；行关 + 草稿等于默认（假）可编辑并显示假态说明。`settings-card.spec.tsx` 的恒等翻译断言改为假态键；`register.spec.tsx` 的不可用命名空间回退等默认假态断言改假态键。
- 风险：open-design 的 `CONFIG_DEFAULTS.enabled` 为假；不要复制 figma/ui-plus 的「默认真」假定。测试断言按实际默认值写。

#### OpenDesignTestCopy

| 字段 | 细节 |
| --- | --- |
| Intent | 把 open-design 测试失败描述句改成单条自包含字典模板，消除多段字典句拼接 |
| Requirements | 3.3, 6.1 |

**Responsibilities & Constraints**

- 用两个新键替换旧组合：`KEY.testFailedSentence` 与 `KEY.testFailedTimeoutSentence`；删除 `KEY.testFailedTitle`、`KEY.testFailedBody`、`KEY.testTimedOut` 及它们在字典中的条目。
- zh：`testFailedSentence = 测试失败 · {stage} · {message} — 先启动 Open Design，再重试。`，`testFailedTimeoutSentence = 测试失败 · {stage} · 等待超时 · {message} — 先启动 Open Design，再重试。`。
- en：`testFailedSentence = Test failed · {stage} · {message} — start Open Design first, then retry.`，`testFailedTimeoutSentence = Test failed · {stage} · Timed out · {message} — start Open Design first, then retry.`。
- `probeSentenceOf` 按 `probe.timedOut` 选择键，仅调用 `fmt(t(key), { stage: t(stageKey), message: probe.message })`；`testStageConnect` / `testStageList` 保留为 `{stage}` 的词。删除 `MIDDLE_DOT` 与任何模板串拼接。
- 保留成功句、超时状态档（红）、失败阶段映射与 `openDesignConnectionViewOf` 的入参/出参形态。

**Contracts**：UI 文案 [x] / State [ ] / Service [ ] / API [ ] / Event [ ] / Batch [ ]

**Implementation Notes**

- 集成：`connection-view.ts` 的返回值仍是 `description` 一条字符串与 `statusTier: 'red'`；调用方不变。
- 校验：`connection-view.spec.ts` 断言非超时与超时两条均逐字命中各自填充后的模板、阶段标签与 `message` 在位、超时句含「等待超时」；旧键从键清单中消失。`settings-card.spec.tsx` 的失败句断言改用新键；`locales.spec.ts` 检查新键在 zh/en 存在、占位符集合为 `stage` 与 `message`，并移除旧键条目。
- 风险：`testFailedTimeoutSentence` 的英文字串与“Timed out”大小写需与 en 期望一致；不能用拼句断言掩盖漏键，i18n 类型 `satisfies` 与键清单测试共同兜底。

### Rules and Ledgers

#### StandardClauses

| 字段 | 细节 |
| --- | --- |
| Intent | 使 `08-配置页.md` 三条内在相关的条款与当前代码、审计结论一致 |
| Requirements | 2.4, 2.5, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1 |

**Responsibilities & Constraints**

- **`R-CONFIG-ENABLE-GATES`**：条款与判定方式的行为要求不变；在实现完成后更新 `立据核查` 为当前（2027-01-01）三包实测结论（ui-plus 既有、figma/open-design 新落；不得保留“文案仍无实现面/未核过”的旧描述），更新 `负例复验` 为已复核（日期、注入点、实际失败结论、撤销后回归；见 `task-back/negative-checks.md`）。若实际注入未使测试失败或失败消息未指出 `enabled` 与草稿不一致，先补测试并重做，不改条款降低期望。
- **`R-CONFIG-SECTION-ORDER`**：整条重写，取消迁移占位与「拆分细则待逐条整理」。正文规定：MCP 类配置页（有连接测试操作行的插件配置页；当前为 figma 与 open-design）在包详情页内恰有两个页面级配置段，按自上而下顺序为参数段（`params`：呈现配置项，当前含启用字段；open-design 的隐藏 `rawConfig` 不渲染、不计配置项）与验证段（`verify`：恰一条 `split` 操作行，含标题、带状态点与状态句的描述行、唯一动作按钮「测试」）。不得出现第三段、独立状态段、卡内第二份同源状态或把状态句写进按钮（按钮文案与状态点形态按 `R-CONFIG-ACTION-WORDS`、`R-CONFIG-STATUS-ACTION`）。宿主 `SettingsForm` 的底部保存行在卡之外，不计入两段；非 MCP 配置页不判；加载/测试中/失败等描述行内容与按钮禁用态不在本条判定面。`判定方式` 写明静态结构（`[data-config-section]` 的顺序与数量、验证段含恰一 split 操作行、参数段含配置项、全卡无独立状态段）配合各包组件测试读数；给出不判边界。说明旧三段/独立状态段与「保存/启用/清除后重拉」已被 `20261215`/`20261219` 取代，旧「清除」入口已退场；open-design 的保存/启用后状态刷新是现行实现记录，不写成通用要求。`负例复验` 写出 2027-01-01 的注入验证结论（临时追加第三段或调换段序使卡片测试失败；撤销后回归通过；见 `task-back/negative-checks.md`），不再保留该条的迁移占位与「待补充负例」。
- **`R-CONFIG-SLOT-BUNDLE`**：把 `plugins.row.config`、其注册器与字段 id 前缀要求写成「存在单行配置需求时适用」；始终要求整包配置落 `plugins.bundle.config`、key 为包名、同一配置项不得双槽并存、整包配置只在包详情页内一级呈现、无第二层入口。新增现行事实：当前无单行配置需求与 `plugins.row.config` 注册；不提供 `PLUGINS_ROW_CONFIG_SLOT` 常量、行槽注册分支或 `SettingsFieldRow.idPrefix` 为已登记例外，不得据此判现存整包页违规；未来首个单行需求须先补齐行槽注册（key `<包名>#<行 id>`）与字段 id 唯一性能力及验证，再允许注册。同步修正 `判定方式`（当前只判整包槽与 key/注册点/层级；无行槽注册是当前预期读数，不写「仓内尚无按包配置页」）与 `负例复验` 的槽名措辞（仍不将本条负例扩成全量复核）；`修订单` 记录里保留旧口径注释。
- **不改动**：`R-CONFIG-NO-STRING-CONCAT`、`R-CONFIG-CUSTOM-COPY`、`R-CONFIG-ICON-HIT-AREA`、`R-CONFIG-COPY-DICTIONARY` 与其他条款正文；本次对 `connection-view` 的判定依据引用 `R-CONFIG-COPY-DICTIONARY`，不借机重写这些条款。

**Contracts**：规则文档 [x]；无代码接口。

**Implementation Notes**

- 集成：改动是 `docs/standards/08-配置页.md` 的三段局部；保持文档状态头、标题、`**范围**` / `**判定方式**` / `**负例复验**` 等现有结构。
- 校验：`pnpm check:docs` 与 `pnpm check:all`；另做全文检索，确保不再有三段现行要求、旧两槽必填句或「当前无按包配置页」的现行表述；留下的旧口径只能在明确的「原口径/已被取代」段落中。
- 风险：把旧「三段」或「重拉」重新写进现行条款，或漏改 `判定方式` 中的旧读数；必须与 `n04-audit.md` 逐项对照。

#### N04AuditAndLedger

| 字段 | 细节 |
| --- | --- |
| Intent | 为 N-04 七项与 N-11 例外留下可追溯结论，并同步总台账和旧档注记 |
| Requirements | 3.1, 3.2, 3.3, 3.4, 3.5, 4.3, 5.3, 6.1, 6.4 |

**Responsibilities & Constraints**

- 新建 `task-back/n04-audit.md`，至少包含以下七行；结论标签只取「已被现行条款吸收」「已被后续规格撤回或取代」「仍有效但遗漏」三类，最后一行/备注可写本 spec 的处置：
  1. `R-CONFIG-SECTION-ORDER` 的迁移占位与拆分：`仍有效但遗漏` → 由本 spec 重写条款（需求 4.1–4.5）。
  2. 三段结构与独立状态段：`已被后续规格撤回或取代` → `20261215-config-page-form-revision` / `20261219-config-page-panel-refine` 的两段与描述行状态承载；不恢复旧三段。
  3. 启用字段（结构、假态文案与负例）：`仍有效但遗漏`（结构修复已由既有条款吸收，但假态文案与负例仍未落） → 由本 spec 需求 1–2 补齐并收口。
  4. 测试与保存取值来源：`已被现行条款吸收` → 引用 `R-CONFIG-TEST-SAVE-SOURCE` 的两支条款、open-design 的 `postDetect → postTest`/`prepareSave` 与现有测试位。
  5. 文案拼接：`仍有效但遗漏` → open-design `connection-view.ts` 多段字典拼句，由本 spec 的 `OpenDesignTestCopy` 修复并测试；`R-CONFIG-NO-STRING-CONCAT` 条款占位与自动化仍归规则 03。
  6. 图标按钮命中区：`仍有效但遗漏`（旧代码差距已由后续实现修复；`R-CONFIG-ICON-HIT-AREA` 条款仍是迁移占位，条款正文与自动化未落） → 本 spec 记录 `.badgeCopy` 已 24×24、`runtime-surface.spec.tsx` 覆盖运行时命中区的证据；把该条款的占位/自动化明确登记为范围外挂账，承接为规则 03，不在本 spec 重写条款。
  7. 「保存 / 启用 / 清除后重拉」：`已被后续规格撤回或取代` → 两段结构取消独立状态段；「清除」入口已不在现行页；open-design 保存/启用后的状态刷新仅作现行实现事实；旧承接附注引用此结论。
  - 每行给出证据指针（文件路径、行号、测试名/命令、规格编号），不写无出处的泛泛断言；标出到规则 03 的范围外事项。
- 更新 `docs/todo/20261231-todo项状态汇总.md`（仅按实际完成结果写，不预写 GO）：
  - 头部状态日期、§1 结论速览的可直接处理组数与总组数、§3.1 删除 N-02/N-04/N-11 三行并改计数为 3 个剩余 N 项；§4 增加 `### 4.6 规则 02 收口（20270101）` 摘要并引用 spec 证据；§5.2 增加三段/独立状态段/重拉/清除被取代的条目；§6 对应行去掉已关闭的 N 编号并保留 E/P 及 N-05/N-06/N-15；§7 把已完成的规则 02 移除/标为完成，不留下过期下一步。§8 的最终验证日期、门禁结果、证据与变更边界留给收尾在门禁实际通过后回填，本任务不得预写。另在 §4.6 的闭口摘要中用一句写明：`R-CONFIG-ICON-HIT-AREA` 等仍为迁移占位的条款正文/自动化登记给规则 03（N-05/N-06 边界），不属于本 spec 的遗漏；旧 `N-04` 中的图标命中区差距本身已由现行实现满足。
  - 同时核对计数（如仍有 17 份无独立遗留、12 份有残留等）：按实际表格而非机械套旧数字，保持数字与行一致。
- 旧档只追加日期化说明、不删改历史正文：
  - `20261026-规范落地差距.md` §11 标题后加一段 2027-01-01 复核说明，指向 `task-back/n04-audit.md` 与仍属规则 03/环境项的部分。
  - `20261203-配置页迁移差异.md` D-06 末追加：当前无单行需求，按 `R-CONFIG-SLOT-BUNDLE` 条件适用与 `docs/limits/plugin-shared.md` 例外登记收口，不补 `idPrefix`。
  - `20261205-配置页迁移中间批承接.md` §2 旧「保存/启用/清除后重拉」条目追加：经本 spec N-04 复核为已被后续规格取代，不再作为现行普遍要求；open-design 保留的刷新行为见本 spec 审计记录。
- `docs/limits/plugin-shared.md` 的已知功能缺口增加一条：不提供 `plugins.row.config` 注册分支与 `SettingsFieldRow.idPrefix`；理由是当前无单行配置需求、共享注册器只服务整包槽，与 `N-11` 的现行标准条件适用一致；列明未来首个单行需求的补齐门槛，避免被误当成遗漏。

**Contracts**：文档/台账契约 [x]；验收以 `pnpm check:docs` 与逐项可读性为准。

**Implementation Notes**

- 集成：对账细节只在 spec `task-back` 保存，面向未来维护者的结论写入现行标准、总台账和旧档一句话注记；不在多个长期位置复制整张矩阵。
- 校验：收尾前人工复核七行均有三类标签与证据；核对总台账数字和分组数；检查旧档追加后原有条目仍在。
- 风险：在多处写不同结论；须明确「本次实测后」的状态，任何未完成验证的结论不得提前写成已完成。

### Verification

#### NegativeCheckEvidence

| 字段 | 细节 |
| --- | --- |
| Intent | 重放 `R-CONFIG-ENABLE-GATES` 与 `R-CONFIG-SECTION-ORDER` 负例并保留可复核记录 |
| Requirements | 2.1, 2.2, 2.3, 4.4 |

**Responsibilities & Constraints**

- 写入 `task-back/negative-checks.md`，每条记录日期、被测命令、注入位置与 diff 摘要、注入前基线、实际失败输出摘要、撤销方式、撤销后的回归结果与残留检查。
- **ENABLE-GATES 注入**：当前启用字段的保存由宿主 `SettingsForm`/共享 `PluginConfigPage` 承载，历史条款所写的卡内保存位置已不存在。在共享 `PluginConfigPage` 的 `onSave` 等价保存边界临时注入：保存前强制将 `enabled` 写为常量 `true`（不随草稿）；运行 `pnpm -C packages/dsh-open-design-mcp test`。`register.spec.tsx` 的「保存前重读最新配置」用例将草稿从 true 切到 false 后保存，必须失败并指出保存入参错误。为此在既有 `expect` 上补可读失败消息，使测试输出同时包含 `R-CONFIG-ENABLE-GATES`、`enabled`、草稿 `false` 与实际常量 `true`（测试改动保留在提交中）；不改共享保存逻辑作为最终改动。
- **SECTION-ORDER 注入**：在 figma（或两个 MCP 包）的临时工作副本中向配置卡追加第三个 `data-config-section="status"` 段或调换 `params`/`verify` 顺序；运行对应包测试，必须失败并指出段数/段序违反 `R-CONFIG-SECTION-ORDER`。撤销后包测试恢复通过。
- 所有注入改动在记录后全部撤销；以 `git diff`/`git status` 确认最终提交不含注入代码。若失败消息不足以指出违规，则补最小行为断言（如保存入参消息）后重做；不得修改规则降低断言。
- 将实际结果回填 `R-CONFIG-ENABLE-GATES` 与 `R-CONFIG-SECTION-ORDER` 的负例段；不将 `R-CONFIG-SLOT-BUNDLE` 或其它条款纳入本次负例复核。

**Contracts**：验证记录契约 [x]。

**Implementation Notes**

- 集成：负例注入为临时验证，不是发布改动；证据文档保存在该 spec 的 `task-back`。测试文件的永久改动只限可读断言消息与新增覆盖用例。
- 校验：任何一次命令都保留退出码与失败摘要；摘录失败输出时必须包含测试名、期望/实际或清楚的不一致说明。
- 风险：共享保存边界与旧条款示例位置不同，记录中必须说明这一适配理由，避免后来者按失效的卡内位置重做。

#### CloseoutVerification

| 字段 | 细节 |
| --- | --- |
| Intent | 用新鲜证据证明规则、实现、测试与文档闭环，且未越界 |
| Requirements | 2.5, 4.5, 6.1, 6.2, 6.3, 6.4, 6.5 |

**Responsibilities & Constraints**

- 首项任务在改动任何文件前运行 `pnpm install --frozen-lockfile`，记录依赖安装退出码、初始 HEAD 与基线读数；收尾不重复安装。
- 按顺序运行并记录：`pnpm check:docs`、`pnpm check:all`、`pnpm smoke`。受影响包测试已随各实现任务完成并落盘，收尾直接复用其结果；`pnpm check:all` 已含全量测试套件，不再另行重复执行全量测试。回填台账 §8 后只重跑 `pnpm check:docs` 验证最终文本，不重跑全量套件或 smoke。不把忽略的日志文件当交付物。
- 新建 `task-back/validate-full.md`：记录改动前基线（HEAD 与必要读数）、各命令的退出码与尾部摘要、29 条需求标准的实现/测试映射（可逐条引用 `requirements.md` 的 ID）、跨文档交叉核对（R-CONFIG 相关引用、台账计数、旧档注记）、实际变更文件清单与边界比对、阻塞/未验证项（如有）以及最终 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 结论。
- 若 `pnpm check:all` 或 `pnpm smoke` 失败，先定位是规则/编码/文档门禁问题，在本 spec 边界内修复并重跑；不得跳过检查、放宽门禁或删除负例。
- 保护既有行为：确认图 span/卡片结构、保存草稿、测试不写盘、整包注册、连接状态行无多余改动；实际 diff 必须落在 `File Structure Plan` 内，若需要改动新文件，先更新设计并重审。
- 需求 6.5 的边界核对：在验证文档中逐项确认未修改 `N-05`/`N-06`/`N-15` 相关实现、未新增 `plugins.row.config` 代码、未改其它包、未新增依赖。
- 收尾门禁通过后，将总待办台账 §8 的验证日期、门禁结果、证据与变更边界按实际结果回填，并同步必要状态日期；不得预写未产生的读数。

**Contracts**：验证记录契约 [x]。

**Implementation Notes**

- 集成：最终回复引用验证摘要与关键文件；不把未执行的验证描述成通过。
- 校验：命令结果必须晚于最后一次代码与规则改动；负例注入撤销后的回归记录同属新鲜证据。
- 风险：全量门禁运行时间较长，日志放临时位置（Ignored）避免污染提交；若 `check:all` 中某失败与本 spec 无关，记录现状与归因，不擅自扩界修复。

## Data Models

本规格不新增持久化数据与领域实体；涉及的仅有两个内存/接口契约维度：

- **字段显示规格**：由 `ConfigFieldSpec` 表达，新增的仅是既有 `hintKey` 字段在不同草稿下的取值变化；`field`、`kind`、`defaultValue` 等身份字段不变。
- **测试结果描述视图**：`openDesignConnectionViewOf` 返回的 `{ description, statusTier, buttonLabel, buttonDisabled }` 形状不变；`description` 的来源从多段字典拼接改为单条模板 `fill`。

无 schema、迁移、索引或数据一致性变更。

## Error Handling

- **字典缺键 / 类型漂移**：各包 `KEY` 与 `satisfies` 字典类型在编译/类型检查期阻止缺键或多余键；`locales.spec.ts` 的键清单与占位符断言在测试期兜底。不得用空串或英文回退掩盖漏键。
- **占位符不匹配**：`testFailedSentence` / `testFailedTimeoutSentence` 的 `{stage}` / `{message}` 必须同时在 zh/en 存在，测试断言填充结果；`fmt` 继续按既有实现处理。
- **启用草稿不可用或非布尔文本**：仅当草稿文本（去空白）为 `'false'` 时选假态说明，其余走常态说明；不抛错、不写配置、不改变草稿。空文本时不误报假态。
- **行关与假态并存**：`disabledReasonKey` 由共享字段行既有优先级展示，避免把行关原因换成普通假态说明；测试覆盖两态，禁止以 CSS 或隐藏节点绕过。
- **旧档/台账格式**：追加注记遵守现有 Markdown/头部格式与 `check:docs` 规则；删除历史原句会被视为越界并回退。若文档门禁对台账状态头有要求，按规则修改状态头形态，不绕过检查。

## Testing Strategy

### 单元 / 组件测试

- **figma**：`settings-card.spec.tsx` 覆盖默认真→拨到假的说明在保存前切换；已保存真/草稿假与已保存假/草稿真两组；中文与英文；`locales.spec.ts` 检查 `hintEnabledOff` 两侧存在、含「未注册…模型」与「打开…保存」语义；`integration-save.spec.tsx` 中假态断言改为假态键。
- **open-design**：`parameters-section.spec.tsx` 覆盖默认（假）即显示假态说明、草稿真切常态、已保存与草稿不一致时随草稿、行关 + 草稿偏离默认显示行关原因、行关 + 默认态可编辑且显示假态说明、恒等翻译取假态键；`settings-card.spec.tsx` 更新假态键与失败句断言；`register.spec.tsx` 更新不可用命名空间回退的假态断言，并为保存入参断言补可读错误消息。
- **open-design 文案**：`connection-view.spec.ts` 断言非超时与超时失败的逐字填充句（含 stage 与 message）、超时字段只在超时模板出现、旧键已删除；`locales.spec.ts` 断言新键存在、旧键不存在、两模板占位符各为 `stage`/`message`、中英文均有效。
- **ui-plus 回归**：不改代码；在验证中运行包测试或全量测试，确认已有假态说明用例保持通过。

### 集成 / 流程测试

- **负例注入（手动验证）**：见 `NegativeCheckEvidence`，两次注入与撤销记录入 `task-back/negative-checks.md`；失败消息需指出对应条款与不一致点，回归后恢复全绿。
- **规则与台账交叉核对**：以检索确认 `08-配置页.md` 不再出现旧三段现行表述、旧两槽必填句或过时脚注；`docs/todo/20261231-todo项状态汇总.md` 的 N 项、分组数与 §6/§7 一致；旧档注记与 `n04-audit.md` 结论不矛盾。
- **全量门禁与冒烟**：`pnpm check:all`（15 项）、`pnpm smoke`（8 插件真 boot、零未激活条目、HTTP 可达），记录在 `validate-full.md`。不需要性能、安全扫描或视觉像素测试；无 UI 结构改动。

## Security Considerations

本规格不引入凭据、权限、网络请求、持久化或宿主接口变化；用户可见的新增运行时文本只有固定字典句与运行时 `message` 占位符（既有行为），不把草稿或内部状态写入日志。无额外威胁面。

## Migration Strategy

无数据或运行时迁移；不需要回滚代码以外的步骤。文档更改可随提交回退；负例注入不留存在最终树中。

## Supporting References

- 需求与差距分析：本 spec 的 `requirements.md`、`research.md`。
- 现行目标条款与判定依据：`docs/standards/08-配置页.md` 的 `R-CONFIG-COPY-DICTIONARY`、`R-CONFIG-ENABLE-GATES`、`R-CONFIG-SECTION-ORDER`、`R-CONFIG-SLOT-BUNDLE`；改动以本设计 `StandardClauses` 为准。
- 既有实现样例：`packages/dsh-ui-plus/src/client/components/settings/{fields.ts,settings-card.tsx}`；测试 `packages/dsh-ui-plus/tests/client/components/settings/{ui-plus-fields.spec.ts,settings-card.spec.tsx}`。
- 现行两段结构依据：`.kiro/specs/20261215-config-page-form-revision/` 与 `.kiro/specs/20261219-config-page-panel-refine/` 的 requirements/design/task-back；旧档见 `docs/todo/20261026-规范落地差距.md` §11、`docs/todo/20261203-配置页迁移差异.md` D-06、`docs/todo/20261205-配置页迁移中间批承接.md` §2。
- 移交规则 03 的条款占位：`docs/standards/08-配置页.md` 的 `R-CONFIG-NO-STRING-CONCAT`、`R-CONFIG-ICON-HIT-AREA`、其余 `拆分迁移` 占位；不得在本 spec 顺手重写。
