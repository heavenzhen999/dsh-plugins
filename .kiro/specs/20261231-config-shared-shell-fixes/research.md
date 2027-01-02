# 差距分析 · 20261231-config-shared-shell-fixes

> 方法：`.kiro/settings/rules/gap-analysis.md`。分析对象为已批准的 `requirements.md`（4 条需求 / 17 条验收标准），结论供 design 阶段引用；本文件只给分析与选项，不做实现选择。

## 1 分析摘要

1. 三项需求全部落在**既有单站点代码**上：需求 1 只改共享字段行一处渲染分支，需求 2 只补 Figma 集成用例的断言（测试脚手架已具备写入计数与已保存配置的读口），需求 3 是三处表述与一条宿主类证据。无新增模块、无外部依赖、无数据模型变更。
2. 需求 1 的机制已定位到唯一停放点：`nativeFieldOf` 无条件夹带 `p[data-settings-field-hint]`，字段壳的 `gap: 6px` 让空节点仍占一份间距。修法只有「不渲染」一条（撤 CSS 会伤到有文案字段），故属**删条件**而不是加能力。
3. 需求 2 是**证据缺口**而非能力缺口：`integration-save.spec.tsx` 的 `ScopeHarness` 已暴露 `writes` / `mutateCalls()` / `saved`，两个「测试」用例却一条断言都没用；写入口计数为 0 是 `R-CONFIG-TEST-SAVE-SOURCE` 派生约束已明文要求的判据。
4. 需求 3 的三项里，两项是文本陈旧（用例标题「五种」、动作行 `title` 的注释声称有既有调用方），一项是**证据面**（switch 控件不挂宿主字段类，文档未区分）。均属低风险，但需求 3.2 与 3.3 都允许「表述收敛」与「补断言」两条路，需在设计阶段择一并写明理由。
5. 唯一需要人裁决的是需求 4.1 的旧口径去留（保留 / 修订），以及需求 3.3 是否要同时补一条几何量测（本仓测试环境无布局引擎）。

## 2 现状调查

### 2.1 资产与落点

| 关注点 | 现有资产 | 状态 |
| --- | --- | --- |
| 字段行渲染 | `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`（467 行；`nativeFieldOf` 在 `:214`，hint 节点在 `:313-321`） | 无条件渲染空 hint |
| 字段壳布局 | 同目录 `settings-field-row.module.css`（`.fieldFallback` `:24-30`：`gap: 6px`、`padding: 12px 0`；相邻行分隔线 `:32-34`） | 空 hint 仍吃一份 gap |
| 宿主字段类借用 | `host-field-classes.ts`（六角色 `field/label/labelGroup/input/hint/invalid` 同组才借；对外只暴露 5 个） | select / textarea 挂 `host.input`，switch 挂共享 `css.switchEnd` |
| 声音提醒卡片 | `packages/dsh-session-notification/src/client/components/settings/settings-card.module.css`（`.rows > * + *` 顶层分隔线） | 只画线，不负责上下留白 |
| 声音提醒字段规格 | 同包 `settings-card.tsx:45-113`（音量 slider、三类事件 boolean、两个开关 boolean、重复间隔 number/select、静音时段 multiline） | 该包 `hintKey` 命中数为 **0**（九个字段全无提示文案） |
| Figma 集成用例 | `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx`（632 行，12 个用例） | `makeScope()` 已给 `writes: WriteCall[]`、`mutateCalls()`、`saved`；「测试」两个用例在 `:537-585` |
| 可编辑形态计数 | `packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts`（`EDITABLE_FIELDS` 六项在 `:42`） | 用例标题 `:64`、`:250` 仍写「五种」 |
| 动作行 | `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx`（inline 分支 `title?: string` 在 `:25-26`，split 分支 `title` 必填在 `:38`） | 仓内无调用方给 inline 传 `title`（figma / open-design 用 split，cost-panel 用 inline 不传） |
| 文档表述 | `docs/limits/plugin-shared.md:53-58`（字段类借用与实测读数） | 未区分「控件类借用」与「控件由宿主组件自带样式」 |

### 2.2 约定

- 共享 UI 基建集中在 `packages/dsh-plugin-shared`，消费包只通过 `@heavenzhen999/dsh-plugin-shared/client` 取组件（无 `./src/*` 深链）。
- 测试放置：`packages/<pkg>/tests/**`，一源文件对一 `*.spec.ts(x)`；组件测试用 React `createElement` + `act`，不引测试框架之外的库。
- 本仓测试跑在 jsdom 之上，**无布局引擎**：几何读数（像素）只能人工量测，自动化只能断言 DOM 形状与类归属。

### 2.3 集成面

- 需求 1 改的是共享组件，影响面 = 全部八个配置页；实测口径：`hintKey` 命中数按包为 cost-panel 5、figma 1、git-worktree 1、open-design 1、open-in-editor 3、prompt-hub 3、ui-plus 2、session-notification **0**。
- 需求 2 只动测试，不触及路由与客户端写入口。
- 需求 3 的 `action-row.tsx` 是共享包导出类型，删字段属**对外契约变更**（可选 prop），需在设计中记录兼容取舍。

- 需求 1 的回归面比初稿估计的宽：除共享包自身 63 例外，`[data-settings-field-hint]` 断言还散在六个消费包测试里；其中 `dsh-session-notification/tests/client/components/settings/settings.spec.tsx` 有两处是「遍历提示位断言文案为空」的循环，提示位不再渲染后集合为空、断言恒真（该包九个字段均无提示文案，全部受影响），须一并改写。
- 需求 3.4 的检索判据必须可交付：宽词 `五种` 另命中 git-worktree 包一处无关用例（「五种删除类动作」）与两份把该句作为旧口径证据**引用**的登记档；`兼容既有调用方` 另命中八份 `packages/*/lib/*.js.map` 构建产物。故判据取「五种可编辑形态」（同时覆盖 `:64` 与 `:250` 两处标题）并排除构建产物，两份引文档改判「不得新增」。

## 3 需求-资产映射与差距标签

| 需求 | 技术面 | 差距标签 | 说明 |
| --- | --- | --- | --- |
| 1.1 | 共享字段行渲染分支 | **Missing** | 无「文案为空即不渲染」分支；`:313` 无条件建 `p` |
| 1.2 | 同上 + 宿主 `.hint` 类 | Constraint | 有文案时必须仍挂宿主类；boolean 形态另把文案挂 `title` 属性，不得一起丢 |
| 1.3 | `reasonTextOf` / `labels.invalid` | Constraint | 不可用态与非法态文案来自必填 prop，正常非空；为空时等同无提示 |
| 1.4 | 声音提醒分隔线两侧留白 | **Missing** | 当前上侧 18px（12 内衬 + 6 gap）/ 下侧 12px；无自动化几何断言 |
| 1.5 | 八页几何回归 | Constraint | 有文案字段不得位移；既有 63 例 `settings-field-row.spec.tsx` 中 `:492-501` 明确断言「空 hint 节点存在且文案为空」，该用例须改写 |
| 2.1 | 集成用例写入口计数 | **Missing** | `ScopeHarness.writes` 已有，未用 |
| 2.2 | 已保存配置快照 | **Missing** | 未做前后逐字段比较 |
| 2.3 | 失败信息可读 | Constraint | 断言须给出实际条数（用集合长度断言自然带出） |
| 2.4 | 成功 / 失败两分支 | **Missing** | 两个分支各缺一次 |
| 2.5 | 既有断言 | Constraint | 不得回退按钮文案 / 禁用态 / 结果句 / 状态点 |
| 3.1 | 用例标题文本 | **Missing** | 两处「五种」陈旧（`:64`、`:250`），断言本身成立 |
| 3.2 | inline `title` + 注释 | **Missing** | 源码注释原文称该字段「兼容既有调用方的旧字段」，实际无对应调用方；仅 `action-row.spec.tsx:73-81` 用它自证「不渲染」 |
| 3.3 | 三形态宿主类证据 | **Unknown → Missing** | select / textarea 有直接断言（`:939-940` 的 `zzz_input`）；switch 只有「字段壳挂宿主类」的间接断言，控件本身无类断言 |
| 4.1 | 旧口径去留 | **Unknown** | 需裁决：保留（现状，README 已述）或修订（须回该 spec 重批） |
| 4.2 | 他 spec 已批准产物 | Constraint | `20261215-config-page-form-revision` 的 `requirements.md` / `ui-design.md` 不得改 |
| 4.3 | 流程边界 | Constraint | 若选「修订」，须回该 spec 自己的规格流程 |

## 4 实施方式选项

### 方案 A：扩展现有单站点（推荐前提：最小改动）

- 改 `nativeFieldOf` 的 hint 夹带为条件渲染；空文案不建节点，不改 CSS（gap 自然不生效）。
- 在既有 `ScopeHarness` 上加一个断言helper，两个「测试」用例各调一次。
- 改两处用例标题、删 inline `title` 与只为其存在的用例、补一条 switch 类归属断言、文档补一句。
- 取舍：✅ 零新文件、零新抽象、沿用既有测试脚手架；❌ 需求 3.3 的证据仍限于「类归属」，几何仍靠人工量测。

### 方案 B：新建小组件与断言工具

- 抽 `hintNodeOf()` 工厂、新建几何量测脚本（读 CSS 常量而非布局）、为 switch 派生 `settings-switch` 类。
- 取舍：✅ 语义更显式；❌ 单站点使用即建工厂属推测性抽象；新造 switch 类要扩 `host-field-classes` 六角色约定并在八个包回归；几何量测脚本无法反映真实布局，收益为空。

### 方案 C：A + 为「无提示位」补独立用例文件

- 取舍：✅ 无提示位行为有独立命名；❌ 与既有 `settings-field-row.spec.tsx` 的 describe 组织重复，同一文件已按形态分块。

**复杂度与风险**：工作量 **S**（沿既有模式、单站点、集成直白）；风险 **低**（数据驱动的影响面已按包量化；唯一风险点是 inline `title` 属共享包导出类型，删可选 prop 对外是契约收窄）。

## 5 面向设计阶段的建议

- 偏好方案 A；需求 3.2 建议取「删除」支（无调用方 + 注释不实），并把「保留 + 注释写实」列为备选。
- 需求 3.3 建议同时做两件事的最小组合：补 switch 的类归属断言 + 文档补一句「控件样式来自宿主组件本身，不借用字段类」，不新造类、不做像素比对。
- 需求 4.1 与「是否补几何量测」作为未决项带入设计（列选项与推荐，不代选）。
- Research Needed：无外部依赖调研项；`ui_design.required` 已在需求阶段定为 `false`，本文件不再复核。

## 6 设计综合（步骤 3 结论）

### 6.1 泛化

三项需求是同一底层问题的三个变体：**同一事实有两个说法**。需求 1 是行为面（空提示位的存在与否）、需求 2 是证据面（写入口计数与配置快照）、需求 3 是表述面（形态数量、遗留字段、类归属）。泛化的接口只到「判据唯一」这一层：字段行只有一处决定提示位是否存在，用例只在既有脚手架上加断言，**不为三处共性另建共享校验层或抽象**——三处的实现面彼此独立，强行抽象会引入跨包耦合。

### 6.2 自建与采纳

- 提示位判据：采纳既有渲染分支（条件化），不引工具库、不建工厂函数。
- 不写盘断言：采纳既有 `ScopeHarness`（`writes` / `mutateCalls()` / `saved`），不自建 spy，不改客户端源码。
- 几何校验：不采纳「读 CSS 常量做静态断言」的做法——它无法反映真实布局，且字段壳与宿主样式同值的断言已存在。
- 宿主字段类：不采纳「新造 switch 字段类」的做法——会扩 `host-field-classes` 的六角色约定并在八个包回归，超出本 spec 价值。

### 6.3 简化

删去以下候选，均属推测性抽象或超出当前需求：`hintNodeOf()` 渲染工厂、几何量测脚本、独立的新用例文件、switch 专用类、`title` 兼容字段的「保留 + 说明」双写方案（改为直接删除，并把保留方案留在 design 的 Risks 作为回退）。
