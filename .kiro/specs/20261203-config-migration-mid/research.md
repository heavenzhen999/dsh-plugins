# 调研与设计决策：20261203-config-migration-mid

## 概要

- **功能**：`20261203-config-migration-mid`
- **调研范围**：扩展（既有系统改造）——轻量发现，聚焦集成点、既有模式与兼容性
- **关键发现**：
  1. 共享壳（M1 交付）已具备本批全部所需能力：按包槽注册器、七形态字段规格、逐字段草稿态、复位启用判据、默认值回退、同包幂等；本批不需要改共享包。
  2. 三包缺的都是自己那一侧：没有字段表、卡仍按 `SettingsCardShell` 的实时写面（`{value, commit}`）渲染、注册项带 `id/order/tab`。
  3. `dsh-figma-mcp` 是三包里唯一没有写入模型的一屏，且它的「参数 → 验证 → 状态」没有共享通用件可复用——现有唯一先例（open-design 的探针结果组件）是包内私有的，抽成共享件属推测性抽象。

## 调研日志

### 三包现行配置面与注册链

- **背景**：确认待迁移的文件面、配置项清单与旧入口的落点。
- **参考来源**：worktree `packages/dsh-figma-mcp`、`packages/dsh-open-in-editor`、`packages/dsh-git-worktree` 源码与测试。
- **发现**：卡组件行数 302 / 199 / 151；三个包分别有 1 / 3 / 4 个布尔配置项，默认值 `false` / 全 `true` / 全 `true`；schema 与默认值各有唯一出处；注册一律经 `registerPluginsSettingsCard` 写自有子槽，三处各有「缺 scope 早退」。
- **影响**：字段表可以从既有 schema 与默认值直接派生，不需要新的存储契约；迁移只需换注册面与卡面。

### M1 目标形态契约

- **背景**：本批要照抄 M1 的接入形态，必须拿到准确的接口签名。
- **参考来源**：`packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`、`.../behaviors/plugins-config-slot.ts`、`.../settings/config-field-specs.ts`、已迁三包的 `register.ts`。
- **发现**：注册器只收四样（包名、命名空间、字段表、卡）；注入面是 `view` / `t`，卡面是 `{ state, actions, t }`，草稿经 `state.field(name)` 取、保存行由宿主 `SettingsForm` 出；复位启用判据是 `isDraftAtDefault`；`plugins.row.config` 在本仓全无消费。
- **影响**：设计以共享契约为准，不改边界。

### 注册守卫口径的实测修正

- **背景**：前置勘察报告称 M1 先例「保留包内守卫」，与 `cost-panel` 注册文件的注释相反，需以代码为准。
- **参考来源**：`packages/dsh-cost-panel/src/client/index.ts:183` 与 `.../settings/register.ts` 全文。
- **发现**：`cost-panel` **没有**守卫，直接调注册器；注册器在缺 `configForms` 时仍注册并按默认值成页（注释明写「缺 configForms 时仍注册，页面走不可用回退」）。
- **影响**：本批三包一律去掉早退，与先例同侧；`dsh-open-in-editor` 的早退还兼作后段注入的前置，改为「注册提前到早退之前，后段注入保持原守卫」。

### 屏清单与条款事实

- **背景**：承接哪几屏、条款编号以哪份为准。
- **参考来源**：`.kiro/specs/20261125-spec-plugin-config-unified/ui-design.md`、`docs/standards/2-client-配置页形态.md`、`docs/standards/2-client-设计稿.md`、`docs/todo/20261126-配置聚合待迁移.md`、`docs/todo/20261203-配置页迁移差异.md`。
- **发现**：本批在册 3 屏（SC-01 / SC-06 / SC-09）；屏清单实登记 17 行，SC-05 / SC-11 无正文；`2026-11-26` 登记簿引用的 `2-client-配置项形态.md` 已不存在，条款号须按现行 `2-client-配置页形态.md`（`-1`–`23`）复核。
- **影响**：`ui-design.md` 只认领三屏，不按「19 屏」计数；条款引用一律用现号。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 结论 |
| --- | --- | --- | --- | --- |
| A 每包自建按包槽注册 | 三包各写一份槽注册与投影 | 包内自治 | 复制 M1 已稳定的契约，三份漂移风险高 | 否决 |
| B 直接复用共享 `registerBundleConfigPage` | 注册、投影、字段转换、草稿态全部取共享 | 与已迁三包同一条链，改面最小 | 共享壳若再变需三包同批跟 | 采纳 |
| C 抽一个「字段表工厂」共享件 | 用帮助函数生成三份字段表 | 少写三份常量 | 字段是包内事实，工厂只包一层声明，属推测性抽象 | 否决 |

## 设计决策

### 决策：三包各持一份字段表模块

- **背景**：注册器要 `ConfigFieldSpec[]`，三包都还没有。
- **考虑过的备选**：① 写在注册文件里；② 每包新建 `settings/<pkg>-fields.ts`；③ 抽共享工厂。
- **选定做法**：每包新建一个字段表模块，只放「键、形态、默认值、标签与说明的取词键」。
- **理由**：与 `cost-panel` 的 `config-fields.ts`、`open-design-mcp` 的 `fields.ts` 同形；字段值域属于包内事实，不该下沉共享。
- **取舍**：多三个小文件；换来注册文件只负责接线。
- **后续事项**：默认值必须与包内既有 schema / 配置默认值同源，不得重新手写常量。

### 决策：`dsh-figma-mcp` 的测试与状态留在包内

- **背景**：三段形态（参数 → 验证 → 状态）只有 figma 一例。
- **考虑过的备选**：① 抽共享「探针三段」组件；② 留在包内，经座位注入 `api`。
- **选定做法**：`card-api.ts` 原样保留，卡在包内渲染测试按钮行与只读状态行，注册点座位注入 `api`（照 `cost-panel` 的 `api` 先例）。
- **理由**：只有一例实现，抽共享即推测性抽象；两行布局与四档取值是本屏特有排布。
- **取舍**：共享包多一处可能的重复；等出现第二个 MCP 类包时再抽。
- **后续事项**：状态四档的档位取色必须走共享 `TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER`，不自造色值。

### 决策：去掉三包的「缺 configForms 早退」

- **背景**：三包现在的早退与 M1 先例相反（先例仍注册并按默认值成页）。
- **选定做法**：`dsh-figma-mcp`、`dsh-git-worktree` 删除守卫，直接调用注册器；`dsh-open-in-editor` 把注册调用移到早退之前，早退只保留给它之后的菜单注入段。
- **理由**：同仓不能有两套语义；页面在缺服务时仍有可用的默认值视图，比整页消失更可解释。
- **取舍**：缺服务时用户看到的是默认值页而非「没有配置」，需范围说明文案兜住。
- **后续事项**：三包的注册测试要钉「缺 configForms 仍注册」。

### 决策：`dsh-open-in-editor` 第三项联动禁用按草稿判

- **背景**：第三项（编辑器行）受第二项（工作区菜单）节制，而字段规格里的 `disabledReasonKey` 是静态的。
- **选定做法**：规格不带 `disabledReasonKey`；卡内按 `state.field('showWorkspaceMenu')` 的草稿文本（缺草稿时回落已保存值）判禁用，并在行说明位渲染原因文案。
- **理由**：用户拨开菜单但未保存时就该看到第三项随之可用/不可用；静态规格表达不了这层依赖。
- **取舍**：这段判据在卡内，不在字段表里；由卡测试钉住。
- **后续事项**：禁用态不得清空第三项的草稿。

### 决策：`dsh-open-in-editor` 卡头版本行随迁移删除

- **背景**：现有卡头由共享卡壳渲染「（OpenInEditor）v0.12.0」，并被 `settings-card.spec.tsx:298,300` 断言。
- **选定做法**：新卡不渲染卡头与版本行；两条断言随卡头删除。版本可见性由宿主包详情页承担（M1 已迁三包同样不在卡内渲染版本）。
- **理由**：配置页只有字段区加底部保存行，多一行版本会破「字段数 = 配置项数」与 SC-06 的核对要点。
- **取舍**：lockstep 点位从 6 值降为 4 值（`package.json` / `src/version.ts` / `tests/version.spec.ts` / `README.md:3` / `README.md` 配置片段注释 / `docs/limits/*.md` 仍然各自断言）。
- **后续事项**：收尾按屏核对时若宿主头部没有版本展示，登记 `docs/todo` 差异，不把版本行塞回卡内。

## 风险与缓解

- 中间态红：三包旧注册断言与本批改写同批落地；共享聚合面断言留末批，若因此红，按 `docs/规范维护.md` 第 6.4 节提交。
- 共享壳若在实施期再变：本批以 M1 章程为前置，开工前核对 `registerBundleConfigPage` 签名未变；变则先改本设计。
- 宿主侧既有偏差（复位按钮位置、字段类映射）不可在本批收口：按 `docs/todo/20261203-配置页迁移差异.md` 的 D-02 / D-04 口径记录，不判「符合」。

## 参考资料

- `docs/standards/2-client-配置页形态.md`（`R-2-CL-CFG-1`–`23`）
- `docs/standards/2-client-设计稿.md`（`R-2-CL-DESIGN-1`–`12`）
- `.kiro/specs/20261125-spec-plugin-config-unified/ui-design.md`（屏清单与屏明细）
- `.kiro/specs/20261203-config-migration-foundation/`（M1 契约与先例）
- `docs/todo/20261126-配置聚合待迁移.md`、`docs/todo/20261203-配置页迁移差异.md`（已登记偏差）
