# 差距分析：20261219-remove-ui-plus-model-badge

## 1. 现状调查

### 1.1 包与目录布局

`packages/dsh-ui-plus` 是纯 client 插件（`inject = ['slots', 'locale', 'configForms']`），现有两块能力：

- **侧栏展开态样式修正**（保留）：`src/client/behaviors/styles.ts` + `ui-plus.module.css`，由 `enabled` 开关控制。
- **会话头模型徽章**（本次下线）：
  - `src/client/badge/model-badge.tsx`（徽章组件：三段展示、仅主会话判定、两行复制）
  - `src/client/badge/contracts.ts`（组件入参与结构面）
  - `src/client/badge/provider-display.ts`（provider 显示名解析、目录读取绑定）
  - `src/client/badge/badge.module.css`
  - `src/client/index.ts`（槽注册、门控 `gateBadgeSlot`、`ctx.inject(['modelDirectories'])` 目录注入、`ctx.remote.llm` 绑定，集中在 52–176、199–247 行）
- **配置面**：
  - `src/shared/config.ts`：`ModelBadgeMode`、`ConfigValues.modelBadge`、`CONFIG_DEFAULTS.modelBadge`、`Config.modelBadge`
  - `src/host/behaviors/config.ts`：schemastery `Config`，两键 `enabled` + `modelBadge`（union 三值，均 `.volatile()`）
  - `src/client/settings/ui-plus-fields.ts`：`UIPLUS_FIELDS` 两项（`enabled` boolean → `modelBadge` select 三值）
  - `src/client/settings/ui-plus-settings-card.tsx`：两行设置卡
  - `src/client/i18n/index.ts`：5 个 `modelBadge*` 键（zh / en 两套）
- **版本点位（共 6 处）**：`package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:22`、`README.md:5`、`README.en.md:5`、`docs/limits/ui-plus.md:3`，当前均为 `0.16.0`。
- **共享面**：`src/client/index.ts:9` 消费 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT`；该常量另被 `packages/dsh-git-worktree/src/client/index.ts` 使用，共享包本身不改代码，但 `packages/dsh-plugin-shared/README.md:81` / `README.en.md:81` 的使用方清单登记了 `dsh-ui-plus`。

### 1.2 约定与门禁

- 设置卡走共享配置页字段数组（`dsh-plugin-shared/src/client/settings/plugin-config-page.tsx:121,174-178` 按 `fields` 遍历），单字段已有先例（`dsh-prompt-hub`）。
- 配置 schema 由 `@deepseek-ai/schemastery` 非 strict 解析：未声明键被静默保留/忽略且不抛错（实测 `z.object({enabled})` 接收 `{enabled, modelBadge}` 不抛错；`resolve(..., true)` 才丢弃）；仓内先例见 `docs/projects/内部契约-open-in-editor.md:66` 与 `内部契约-ui-plus.md:62`。
- 门禁面：
  - `R-PKG-33`：共享包 README 使用方清单与实际 import 消费包逐项比对（`scripts/check-repo.mjs:3015-3060,3119`）。
  - `R-PKG-20`（`scripts/check-repo.mjs:3144-3196`）与 `R-DOCS-14`（`:4163-4197`）：版本 lockstep 与中英文 README 一致。
  - 双语 README：标题层级序列与围栏代码块正文逐字相等（`scripts/check-repo.mjs:4206-4228`），二级节骨架固定（`:4231-4249`）。
  - `R-DOCS-8`（`:3949-3962`）：`src/**` 注释内仓内路径须存在。
  - limits 三节骨架（`:4643-4655`）；截图门禁只判 `screenshots.json` 存在、条数 1–8 与文件存在（`:624-676`），不校验画面内容。
  - 包内 `tests/locale-meta.spec.ts:26-46` 逐字断言 locale zh/en 描述，且 `package.json:4` description 必须等于 `locale/en.json:4` 描述。
  - 构建基座 `scripts/lib/tsdown.base.ts` 的 `clean:false`：删组件后不先清 `lib/` 会残留已删组件的 `.d.ts`（v0.5.0 已有先例记录）。

### 1.3 测试与资产现状

- 徽章测试：`tests/client/badge/*`（3 文件）、`tests/stubs/model-catalog.ts`。
- 受影响断言：`tests/smoke.spec.ts`（63 处徽章相关）、`tests/client/settings/ui-plus-settings-card.spec.tsx:157-166`（rows=2 / switch=1 / select=1）、`tests/client/settings/register-render.spec.ts:163`、`tests/client/settings/ui-plus-fields.spec.ts`、`tests/client/settings/register.spec.ts`、`tests/client/i18n/locales.spec.ts`、`tests/host/behaviors/config.spec.ts:10`（`KEYS`）、`tests/version.spec.ts:22`、`tests/locale-meta.spec.ts`。
- 移除后将成为孤儿的替身：`tests/stubs/segmented-control.spec.tsx`（`src/` 零消费）。
- 资产：`screenshots.json` 仅一条 `assets/screenshots/overview.png`（1280×800），画面含会话头模型徽章与「显示模型徽章」设置行。

### 1.4 文档现状（含旧口径）

- `packages/dsh-ui-plus/README.md` / `README.en.md`：7、43–56、62、66–67、69、76 行均描述模型徽章能力、显示方式三值与配置示例。
- `locale/zh.json:4`、`locale/en.json:4`、`package.json:4` description：提及模型徽章与两行设置卡。
- `docs/limits/ui-plus.md`：3、16、18–20、24 行（三条仅徽章可用的非公开契约限制行）。
- `docs/projects/内部契约-ui-plus.md`：3、24、26–51、56、59、61–62、71–76 行。
- `docs/projects/配置页整包配置槽契约.md:32`：称 `dsh-ui-plus` 的 `enabled` 决定「侧栏展开态样式修正与模型徽章挂载是否生效」。
- 根 `README.md:15` / `README.en.md:15` 包表描述含模型徽章。
- 历史记录不改：`.kiro/specs/**`、`.kiro/steering/roadmap.md`、`docs/todo/**`（含 2026-12-05/06/08/14 等多处观察记录）。
- 规则面文本不改：`docs/standards/07-客户端运行时与界面.md:148` 以 `badge/model-badge.tsx` 为举例。

## 2. 需求可行性分析

### 2.1 需求-资产映射与差距

| 需求 | 相关资产 | 差距标签与说明 |
| --- | --- | --- |
| 需求 1 会话头不再显示模型徽章 | `src/client/badge/**`、`src/client/index.ts`、共享槽名常量、smoke 与 badge 测试 | **Missing**：当前仍注册并挂载徽章，目标态为不挂载；需删除整链并去掉结构面。**Constraint**：共享槽名常量仍被 `dsh-git-worktree` 使用，不得删除共享导出；但共享包 README 使用方清单需同批更新（`R-PKG-33`）。 |
| 需求 2 设置卡只保留 `enabled` 一行 | `ui-plus-fields.ts`、`ui-plus-settings-card.tsx`、`i18n/index.ts`、设置卡/字段/注册/语言包测试 | **Missing**：当前为两行字段表与卡渲染；需删 `modelBadge` 行并收起卡片。**Constraint**：共享配置页已支持单字段（prompt-hub 先例），不改共享包代码；单字段布局外观由共享组件承接，本包不写新样式。 |
| 需求 3 配置下线与旧配置兼容 | `shared/config.ts`、`host/behaviors/config.ts`、config 测试 | **Missing**：当前声明并读取 `modelBadge`；需移除类型、默认值、schema 键。**Constraint**：schemastery 非 strict 对残留键静默忽略（已验证），无需迁移代码，也不得为残留键新增兼容层；添加残留键不破坏加载的测试断言属增量覆盖。 |
| 需求 4 描述、文档与显示元数据收口 | 包 README 中英、locale zh/en、`package.json` description、limits、内部契约、配置槽契约、根 README、共享包 README 中英 | **Missing**：多处文档仍写旧能力，需按新事实改写。**Constraint**：双语 README 标题层级/代码块逐字相等；locale meta 与 `package.json` 描述三方一致；limits 三节骨架保留；`src/**` 注释内路径须存在（`R-DOCS-8`）；规则面文档与历史 todo 不改。 |
| 需求 5 截图、版本与仓库残留 | `assets/screenshots/overview.png`、`screenshots.json`、6 处版本点位、全仓引用清扫 | **Missing**：截图画面含已删功能；版本仍为 `0.16.0`；需升 `0.17.0` 并清扫残留引用。**Unknown（Research Needed）**：概览截图重出的宿主环境、窗口尺寸/分辨率基线与截图流程未在仓内找到自动化命令，需在设计/实现阶段确认。**Constraint**：6 处 lockstep 点位必须同批；发版提交与门禁全绿；非部署不推远端。 |

### 2.2 复杂度信号

- 属**机械删减 + 文档口径收口**类工作：无新算法、无新外部集成、无新数据模型；主要风险在引用面广（约 25+ 文件）与门禁联动（版本、双语、共享使用方清单、locale meta）。
- 唯一外部依赖动作是概览截图重拍，需要宿主实测环境。

## 3. 实施方式选项

### 方案 A：原地删减现有包内模块（推荐）

- **要改动/删除的具体文件**：
  - 删除 `src/client/badge/**` 与 `tests/client/badge/**`、`tests/stubs/model-catalog.ts`、`tests/stubs/segmented-control.spec.tsx`。
  - 精简 `src/client/index.ts`、`src/shared/config.ts`、`src/host/behaviors/config.ts`、`src/client/settings/ui-plus-fields.ts`、`src/client/settings/ui-plus-settings-card.tsx`、`src/client/i18n/index.ts`。
  - 改写包内测试、包 README 中英、locale JSON、`package.json` 描述、limits、内部契约、配置槽契约、根 README 包表、共享包 README 中英使用方清单；6 处版本升 `0.17.0`；替换截图。
- **兼容性评估**：不新增对外接口；旧配置残留键由非 strict 解析静默忽略（不迁移、不报错）；共享槽名常量与 `dsh-git-worktree` 消费不受影响（仅 README 登记同步）。
- **复杂度与维护性**：删除后本包只剩样式修正一条职责，文件与测试体积同步下降；无新认知负担。
- **取舍**：✅ 改动直白、无新增抽象、符合最小实现偏好；✅ 测试与文档随代码同批收敛。❌ 一次触及文件面较宽（约 25+ 文件），需同批过全量门禁；❌ 截图需宿主环境重拍。

### 方案 B：新建/重建包结构

- **新建理由**：把 `dsh-ui-plus` 重写为仅样式修正的包结构。
- **集成点与职责边界**：保持包名与 `enabled` 配置契约不变，重建源码与测试布局。
- **取舍**：✅ 结构最干净；❌ 对本需求严重过度，会引入包清单、发布元数据、共享消费表、版本与 README 骨架的二次迁移风险；❌ 与「不新增抽象层、最小可用实现」偏好冲突。不推荐。

### 方案 C：混合方式（原地删减 + 废弃兼容层/两阶段下线）

- **组合策略**：第一阶段只隐藏徽章与设置行、保留 `modelBadge` schema 与代码；第二阶段再删代码与文档。或在 host schema 侧保留对旧键的显式声明与忽略逻辑作为兼容层。
- **分阶段实施**：先行为下线，后代码删除；风险缓解可回滚到旧版本。
- **取舍**：✅ 可分两次发布、可回滚；❌ 与本仓已验证的 schemastery 静默忽略行为相比，兼容层是多余代码；❌ 两阶段会让中间态存在「配置项存在但无界面」的悬挂口径，增加文档与测试维护；❌ 用户已明确一次性整枚下线。不推荐。

## 4. 界外事项与 Research Needed

- **Research Needed**：概览截图重出的宿主环境与操作流程（启动哪个 profile、需要打开哪些面板、窗口尺寸/分辨率基线、是否需要重置会话状态）。
- **Research Needed**：`docs/standards/07-客户端运行时与界面.md:148` 中旧文件路径举例属规则面文本，留待规则面 spec 或不阻塞本次收口，需在设计阶段确认不触发任何门禁（预期不触发）。
- 界外：不改写历史 spec、roadmap、`docs/todo/**`；不发布 npm、不推远端。

## 5. 实施复杂度与风险

- **工作量：S** —— 沿用既有删减与文档同步模式，无新模式、无新依赖，主要成本是文件面清扫与门禁收口。
- **风险：低** —— 技术路径全部已知（残留键行为已实测、单字段卡有先例、门禁点位已逐一列出）；仅截图重出依赖宿主实测环境，可能带来一次人工往返。

## 6. 面向设计阶段的建议

- **偏好方式**：方案 A（原地删减 + 文档与版本同批收口）。
- **关键决策带入 design**：
  1. `src/client/index.ts` 精简后的最终形状（保留 `inject = ['slots', 'locale', 'configForms']` 与配置页注册，去掉徽章槽门控与目录注入）。
  2. 设置卡单字段化采用共享配置页既有形态（不新写组件/样式）。
  3. 残留键不做迁移代码；是否在 limits/内部契约里补一句「残留旧键不参与读取」的说明。
  4. 孤儿测试替身 `segmented-control.spec.tsx` 随删除测试一并清理。
  5. 概览截图重出流程与尺寸基线（Research Needed 的落点）。
  6. 提交/发版切分：功能面一次提交（含代码、测试、文档、版本与截图替换），确认不混入规则面改动。

---

## 7. 设计阶段发现、综合与决策记录（kiro-spec-design）

### 7.1 咨询的技能与指引

kiro-heaven-custom、kiro-spec-design、session-hygiene、design-discovery-light（扩展/删减类项目，轻量发现；无新引入库，不做外部 Web 调研）、design-principles、design-synthesis、design-review-gate、模板 `settings/templates/specs/design.md`。

### 7.2 设计综合（三视角）

- **泛化**：不做泛化。本要求是删减而非新增能力，不引入「徽章是否显示」之类的可配置抽象；唯一复用的既有模式是配置默认值回落（`CONFIG_DEFAULTS`）与共享配置页的单字段渲染。
- **自建与采纳**：采纳 schemastery 非 strict 对未声明键的静默忽略与共享配置页既有单字段能力（`dsh-prompt-hub` 先例）；不新建兼容层、不写迁移代码、不新增组件。
- **简化**：不保留废弃配置键、不做两阶段下线、不新增样式；删除孤儿测试文件（`tests/stubs/segmented-control.spec.tsx`、`tests/stubs/model-catalog.ts`），`tests/stubs/ui-primitives.ts` 只删 `SegmentedControl` 相关替身（该文件仍被 `vitest.config.ts` 的 `stubs: ['ui-primitives']` 别名与共享组件测试使用，不能整文件删除）。

### 7.3 设计期补充核实与决策

- `tests/stubs/ui-primitives.ts`：仅 `SegmentedControl`、`SegmentedControlOption`、`SegmentedControlProps` 及其辅助函数仅被徽章多选控件与自检用例使用；其余导出（`Button`、`Switch`、`Menu`、图标等）继续服务共享配置页/字段行测试，保留。
- `enabledOffHint` 的既有文案提到「本插件的工具未注册给模型」，与本包实际能力不一致；属既有文案遗留，不在本 spec 的行为边界内改动，记录为风险/后续清理项。
- 共享包 README 使用方清单中 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 一行在删除后只剩 `dsh-git-worktree` 消费，需同步中英两处与消费处计数。
- 截图重出仍需宿主实测环境（Research Needed 保留到实现期）。
- 设计评审门：机械核对需求 ID 全覆盖（1.1–5.5）、边界章节与 File Structure Plan 非空且无孤立组件；判断性评审通过后写入 `design.md`。
