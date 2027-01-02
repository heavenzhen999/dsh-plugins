# 设计文档 · 20261231-config-shared-shell-fixes

## Overview

**Purpose**：去掉共享字段行在「没有提示文案」时留下的空提示位与它占用的 6px 间距，并把「同一事实只有一处说法」落到用例与文档上——使用者看到的两侧留白一致，维护者改动这条链路时用例当场失败。
**Users**：逐项配置插件的使用者（感知字段行留白）；维护者与评审者（依据用例与文档复核实现）。
**Impact**：自绘形态的字段行在无提示文案时不再渲染提示位，八个配置页中这类字段行的底缘各少一份 6px 间距；Figma 配置页集成用例增加「测试不写盘」断言；三处表述与实现的偏差被就地改正。

### Goals

- 需求 1：共享字段行的提示位改为「文案非空才渲染」，有文案 / 非法 / 不可用三种既有情形不变；八个配置页中只有无文案字段行的几何变化。
- 需求 2：Figma 配置页集成用例在成功与失败两个分支各断言一次「写入口计数为 0、已保存配置逐字段不变」。
- 需求 3：可编辑形态数量、动作行遗留字段、switch 形态的宿主类归属三处表述与实现对正，且各自有可复核证据。
- 成功标准：全量门禁 `pnpm check:all` 通过；声音提醒配置页分隔线两侧实测等距；其余七页字段行读数不变。

### Non-Goals

- 不补宿主侧 switch / select / textarea 的字段组件或字段类（属宿主面，另行立项）。
- 不做像素级自动回归：测试环境无布局引擎，几何只做人工量测。
- 不修订 `20261215-config-page-form-revision` 的任何已批准产物。
- 不改字段行的其它几何（行首 12px 内衬、`.row` 的 72px 右内衬、相邻行分隔线）。
- 不另行拆分 spec：三组改动互不共享接口（字段行渲染、Figma 用例断言、三处表述），但每组工作量均小于半天、彼此无依赖，共同验收面是同一份全量门禁与同一次人工量测；拆分只会增加交接成本，故按 roadmap 的非规则 02 分组同批交付。

## Boundary Commitments

### This Spec Owns

- 自绘字段壳的提示位渲染判据：文案为空时不建节点。
- 共享字段行用例对「提示位存在性」与「提示位宿主类」的断言口径。
- Figma 配置页集成用例的「测试不写盘」断言形态与失败信息可读性。
- 配置字段规格用例的形态数量表述、动作行 inline 分支的字段面、switch 形态的宿主类归属断言。
- `docs/limits/plugin-shared.md` 中「借用宿主字段类」与「控件自带样式」的分句。
- `docs/todo/20261228-配置页面板收口遗留项.md` 的 2.1 收口结论与验证证据指引。

### Out of Boundary

- 宿主侧字段组件与字段样式表（`fields.tsx` / `fields.module.css` 只读，不改）。
- 八个包各自的配置页版式、卡片容器与分隔线绘制（本 spec 只经由共享字段行间接影响留白）。
- 几何取值的定义权：仍归既有 UI 契约 `20261219-config-page-panel-refine` 的 SC-3，本设计不写数值。
- `20261215-config-page-form-revision` 的 `requirements.md` / `ui-design.md` / `design.md` / `tasks.md`。
- 规则面载体（`.repo-lint.yaml`、`docs/standards/**`）的条款与判据。

### Allowed Dependencies

- 宿主 `Switch` 组件与 `host-field-classes.ts` 的六角色借用链路（同组才借，借不到退包内兜底）。
- 共享包既有测试脚手架（React `createElement` + `act` + jsdom 桩）。
- Figma 用例既有的 `ScopeHarness`（`writes`、`mutateCalls()`、`saved`）与 `makeScope()`。
- 既有 UI 契约 `20261219-config-page-panel-refine` 的 SC-3（只读引用，作为几何取值真源）。

### Revalidation Triggers

- 宿主字段类借用面变化：角色增减、`.field` 的纵向 `gap` 改动，或宿主导出字段类。
- 共享字段行新增形态，或提示位语义从「说明句」扩为其它用途。
- Figma 配置页写入模型变化（新增写入口、保存动作或草稿面）。
- 动作行 inline 分支出现真实的 `title` 调用方。

## Architecture

### Existing Architecture Analysis

- 字段行按形态分成两条渲染路径：值类形态（text / number）交宿主 `SettingsValueField` / `SettingsSecretField`，提示位由宿主渲染；原生四形态（boolean / select / slider / multiline）由自绘字段壳承载标签、控件与提示位。
- 纵向间距来自两层，叠加成当前读数：字段壳 `padding: 12px 0` 提供内衬，列向 `gap: 6px` 提供「控件与提示位之间」的间隙；布尔行的行首内衬另由 `.rowHead` 的 `padding-top: 12px` 提供。
- 因此「空提示位」不是零成本：节点没有文字，但 `gap` 仍然生效，形成一层多余间隙。
- 字串口径：字段文案一律经字典键取词（`labelKey` / `hintKey` / `placeholderKey`），规格对象里不出现成品文案；字典缺键时取词结果为空串。

### Architecture Pattern & Boundary Map

```mermaid
graph TB
    Card[配置页卡片] --> Row[共享字段行]
    Row --> HostValue[宿主值字段]
    Row --> NativeShell[自绘字段壳]
    NativeShell --> HintGate[提示位渲染判据]
    NativeShell --> HostClasses[宿主字段类借用]
    HostClasses --> HostSheet[宿主字段样式表]
```

- 关键决策：提示位的渲染判据落在「自绘字段壳」这一侧；宿主值字段的提示位仍由宿主决定，本 spec 不介入。
- 依赖方向：卡片 → 字段行 → 自绘字段壳 → 宿主字段类借用 → 宿主样式表，单向；判据不反向依赖任何卡片或页面。
- 保留的既有模式：数据驱动的形态分派（`kind`）、字典取词、宿主类借用与兜底。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 | TypeScript + 宿主 React 组件（`Switch` 等） | 字段行渲染 | 无新增依赖 |
| 样式 | 共享 CSS Modules | 字段壳几何 | 本设计不改 CSS 取值 |
| 测试 | 仓内 vitest + jsdom（`createElement` + `act`） | 结构断言 | 无布局引擎，像素靠人工量测 |

## File Structure Plan

### Directory Structure

```
packages/
├── dsh-plugin-shared/
│   ├── src/client/components/settings/
│   │   ├── settings-field-row.tsx                 # 提示位渲染判据（1.1–1.3）
│   │   └── action-row.tsx                         # inline 分支字段面收窄（3.2）
│   └── tests/client/components/settings/
│       ├── settings-field-row.spec.tsx            # 提示位存在性 / 宿主类归属断言（1.1–1.3、3.3）
│       ├── config-field-specs.spec.ts             # 形态数量表述（3.1）
│       └── action-row.spec.tsx                    # 删除只验证遗留字段的用例（3.2）
├── dsh-session-notification/tests/client/components/settings/
│   └── settings.spec.tsx                          # 提示位循环断言改为正向断言（1.1–1.3）
└── dsh-figma-mcp/tests/client/components/settings/
    └── integration-save.spec.tsx                  # 测试不写盘断言（2.1–2.5）

docs/
├── limits/plugin-shared.md                        # 控件类借用与自带样式的分句（3.3）
└── todo/20261228-配置页面板收口遗留项.md            # 2.1 收口结论（1.4、1.5）
```

### Modified Files

| 文件 | 改什么 | 承载需求 |
| --- | --- | --- |
| `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx` | 提示位由无条件创建改为「文案非空才创建」；不触碰 CSS 与其它几何 | 1.1、1.2、1.3 |
| `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx` | 改写「字典缺键」用例的断言口径；补「无文案不渲染 / 有文案仍渲染」用例；补 switch 控件的类归属断言；修正依赖空提示节点的既有断言 | 1.1、1.2、1.3、3.3 |
| `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx` | 两个「测试」用例各加一次不写盘断言，配一个共用断言helper | 2.1、2.2、2.3、2.4、2.5 |
| `packages/dsh-plugin-shared/tests/client/components/settings/config-field-specs.spec.ts` | 两处用例标题的形态数量由「五种可编辑形态」改为「六种（含滑块）」（`:64` 与 `:250`） | 3.1 |
| `packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx` | 删除 inline 分支的遗留 `title` 与不实注释 | 3.2 |
| `packages/dsh-plugin-shared/tests/client/components/settings/action-row.spec.tsx` | 删除只为验证遗留字段「不渲染」的用例 | 3.2 |
| `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx` | 两处「遍历提示位断言文案为空」的循环在提示位不再渲染后恒真，改写为「不存在提示位节点」的正向断言 | 1.1、1.2、1.3 |
| `docs/limits/plugin-shared.md` | 补一句「switch 控件样式来自宿主组件本身，不借用字段类」 | 3.3 |
| `docs/todo/20261228-配置页面板收口遗留项.md` | 2.1 追加收口结论与验证证据路径 | 1.4、1.5、4.1 |

> 可并行边界：共享包组（字段行判据 + 三个共享包用例文件）与 Figma 用例组（`integration-save.spec.tsx`）互不依赖，可各自实现；`action-row.tsx` 与 `settings-field-row.tsx` 同属共享包但改动点不重叠，由同一组承接以免同文件并发。
> 不改 `20261219-config-page-panel-refine` 目录下的任何文件；其 SC-3 差异登记在 `docs/todo/20261228-配置页面板收口遗留项.md` 标注关闭，并指向本 spec 的验证证据。

## System Flows

```mermaid
graph TB
    Start[渲染自绘字段壳] --> TextOf[取提示文案：不可用时取原因，否则取 hintKey 词条]
    TextOf --> Empty{文案为空?}
    Empty -->|是| NoNode[不建提示位节点，壳内只剩标签与控件]
    Empty -->|否| Node[建提示位节点并挂宿主 hint 类]
    Node --> Invalid{非法态?}
    Invalid -->|是| InvalidClass[类切到宿主 invalid 角色]
    Invalid -->|否| HintClass[类保持宿主 hint 角色]
```

- 放行条件：判据只看「最终文案是否为空」，不看形态；因此 boolean / select / slider / multiline 四种自绘形态同一条规则。
- 布尔形态另有一处措辞入口：提示文案同时作 `title` 属性，该处的既有「非空才挂」条件保持不变，避免两处口径分叉。
- 非法态与不可用态不受影响：非法文案来自必填的 `labels.invalid`，不可用态文案来自 `disabledReasonKey` 的取词结果，两者正常非空，节点仍会渲染。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 无文案不渲染提示位 | 自绘字段壳 | 提示位渲染判据 | 提示位判定流 |
| 1.2 | 有文案仍渲染并挂宿主类 | 自绘字段壳 + 宿主类借用 | 提示位渲染判据、`host.hint` | 提示位判定流 |
| 1.3 | 非法 / 不可用态照旧 | 自绘字段壳 | `labels.invalid`、`disabledReasonKey` 取词 | 提示位判定流 |
| 1.4 | 分隔线两侧留白相等 | 共享字段行 + 声音提醒卡片 | 几何取值引用既有 SC-3 | 人工量测 |
| 1.5 | 有文案字段几何不变 | 共享字段行 | 同上 | 人工量测 + 结构断言 |
| 2.1 | 测试过程写入计数为 0 | Figma 集成用例脚手架 | `ScopeHarness.writes` / `mutateCalls()` | 不写盘断言 |
| 2.2 | 已保存配置逐字段不变 | 同上 | `ScopeHarness.saved` 前后快照 | 不写盘断言 |
| 2.3 | 失败信息给出写入条数 | 同上 | 集合长度断言 | 不写盘断言 |
| 2.4 | 成功 / 失败两分支各一次 | 同上 | 两个既有用例 | 不写盘断言 |
| 2.5 | 既有断言不回退 | 同上 | 按钮文案 / 禁用态 / 结果句 / 状态点 | 不写盘断言 |
| 3.1 | 形态数量表述与实现一致 | 配置字段规格用例 | `EDITABLE_FIELDS` 六项 | — |
| 3.2 | 遗留字段与不实注释移除 | 动作行 | inline 分支字段面 | — |
| 3.3 | 三形态对齐有直接证据 | 共享字段行用例 + 限制档 | 控件类归属断言 | — |
| 3.4 | 不符实现的表述零残留 | 配置字段规格用例、动作行、限制档 | `五种可编辑形态`、`兼容既有调用方` 在声明根（`packages/` 排除 `packages/*/lib/**`、`docs/`）下零命中；两份引文档按基线「不新增」 | — |
| 4.1 | 旧口径处置留痕 | 限制档与登记档 | 处置结论字段 | — |
| 4.2 | 他 spec 已批准产物不变 | 边界约束 | 文件面清单 | — |
| 4.3 | 若修订则回原 spec 流程 | 边界约束 | — | — |

## Components and Interfaces

| 组件 | 领域 / 分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| `settings-field-row.tsx` 自绘字段壳 | 共享 UI / 渲染 | 按形态渲染字段并决定提示位是否存在 | 1.1、1.2、1.3、3.3 | 宿主类借用（P0）、字典取词（P0） | State |
| `integration-save.spec.tsx` 断言helper | Figma 客户端测试 | 把「测试不写盘」钉成断言 | 2.1–2.5 | `ScopeHarness`（P0） | State |
| `action-row.tsx` | 共享 UI / 契约 | 动作行的字段面与渲染 | 3.2 | 无 | — |
| `plugin-shared.md` 限制档 | 文档 | 记录字段类借用与控件自带样式的分界 | 3.3、4.1 | 无 | — |

### 共享 UI

#### 自绘字段壳（`settings-field-row.tsx`）

| 字段 | 细节 |
| --- | --- |
| Intent | 按形态渲染字段行，并决定提示位节点是否存在 |
| Requirements | 1.1, 1.2, 1.3, 3.3 |

**Responsibilities & Constraints**

- 职责：给出提示位的存在判据与类归属；保证布尔形态的 `title` 属性与提示位同源、不出现两种「空」的口径。
- 不变量：提示位节点存在 ⇔ 最终文案非空；节点存在时类来自 `host.hint`，非法态切到 `host.invalid`，两者都借不到时挂空类（与既有兜底一致）。
- 边界：不决定文案内容（字典取词），不决定几何取值（字段壳 CSS 与 UI 契约）。

**Dependencies**

- 入向：`configFieldText` / `reasonTextOf`（取词，P0）、`borrowFieldClasses`（宿主类，P0）、宿主 `Switch`（布尔控件，P0）。
- 出向：被 `PluginConfigPage` 与八包的配置卡消费（P1）。
- 外部：无新依赖。

**Contracts**：State [x]

##### 状态契约

- 渲染判据（纯函数语义）：输入「最终文案是否为空」，输出「是否创建提示位节点」。文案为空的来源有两种且判定等价：规格未声明 `hintKey`、字典缺键。
- 非法态：文案取 `labels.invalid`（必填），节点存在；`data-invalid` 仍挂在同一节点上。
- 不可用态：文案取 `disabledReasonKey` 的取词结果，节点存在。

**Implementation Notes**

- 集成：判据只作用于自绘壳；宿主值字段路径不动，因此 text / number 两种形态的提示位行不受影响。
- 校验：结构断言（节点存在与否、类归属）+ 人工量测（分隔线两侧读数）。
- 风险：跨包影响面由数据决定，不做手工清单；以「各包既有用例全绿 + 有文案字段读数不变」作回归判据。

#### 动作行（`action-row.tsx`）

| 字段 | 细节 |
| --- | --- |
| Intent | 动作行的两种形态与字段面收窄 |
| Requirements | 3.2 |

**Responsibilities & Constraints**

- 契约变化：inline 分支删除 `title?: string`；split 分支的必填 `title` 保留（有真实调用方）。
- 依据：仓内无调用方给 inline 传 `title`，唯一引用是「验证它不渲染」的用例本身，注释所称「既有调用方」不存在。
- 备选（未采纳）：保留该字段、把注释改为「无调用方，仅为类型兼容保留」。取舍见 Open Decisions。

### Figma 客户端测试

#### 不写盘断言（`integration-save.spec.tsx`）

| 字段 | 细节 |
| --- | --- |
| Intent | 用既有脚手架把「测试不写盘」钉成断言 |
| Requirements | 2.1, 2.2, 2.3, 2.4, 2.5 |

**Responsibilities & Constraints**

- 断言契约：点击「测试」前取已保存配置快照；结论到达后断言写入调用 0 次、写入路径集合为空、已保存配置与快照逐字段相等。
- 断言形态：写入次数与写入路径数用集合长度断言（长度为 0），失败时消息自带实际条数；快照用结构化相等断言，新增配置字段自动进入比较。
- 复用：两个既有「测试」用例（成功分支、失败分支）各调用一次同一个 helper，不新建 spy、不改客户端源码。
- 不变量：既有断言（按钮文案与禁用态、结果描述行与状态点、失败错误码与原因）全部保留。

**Implementation Notes**

- 校验：断言在「客户端源码无改动」的前提下通过，即证明测试动作本就不写盘；负向有效性通过临时注入一次写入复核（不入库）。
- 风险：`ScopeHarness` 只覆盖客户端写入面；服务端路由写盘不在本用例范围（Figma 测试路由不接收请求体、也不写配置）。

## Testing Strategy

| 层 | 用例 | 验证点 | 需求 |
| --- | --- | --- | --- |
| 组件 | 无文案字段行 | 壳内无提示位节点，标签与控件仍在 | 1.1 |
| 组件 | 有文案字段行 | 提示位存在、文案正确、类为宿主 hint 角色 | 1.2 |
| 组件 | 非法态 / 不可用态 | 提示位存在，类切到宿主 invalid 角色 / 文案取原因 | 1.3 |
| 组件 | 借不到宿主类 | 退包内兜底时结构不变（不新增节点） | 1.1、1.2 |
| 组件 | switch 类归属 | 控件挂共享定位类、不挂宿主字段类 | 3.3 |
| 组件 | 形态数量表述 | 标题写「六种」，`EDITABLE_FIELDS` 六项 | 3.1 |
| 组件 | 动作行字段面 | inline 分支不再声明 `title`，行内无标题节点 | 3.2 |
| 集成 | 测试成功分支 | 写入计数 0、配置逐字段不变 | 2.1、2.2、2.4 |
| 集成 | 测试失败分支 | 写入计数 0、配置逐字段不变 | 2.1、2.2、2.4 |
| 组件 | 消费包提示位断言 | 改写的循环断言在无提示位时给出正向结论（非空转） | 1.1、1.2 |
| 人工 | 改动前基线 | 「音量」行两侧读数与七页抽测读数落基线文件 | 1.4、1.5 |
| 人工 | 声音提醒配置页 | 分隔线两侧等距（取值按 SC-3） | 1.4 |
| 人工 | 其余七页 | 有文案字段行读数与调整前一致 | 1.5 |
| 门禁 | 全量 | `pnpm check:all` 全绿 | 全部 |

> 断言改写说明：既有「字典缺键时说明位与标签退化为空」用例的意图是「不泄键名」，改写后改为断言「不渲染提示位 + 标签为空 + 不出现键名」，意图不变而口径与实现一致；另有依赖空提示节点的宿主类断言改用带 `hintKey` 的规格对象，避免断言空转。
> 人工量测的形态固定：**改动前**先起隔离实例取基线（「音量」行控件底到分隔线、分隔线到下一行标签盒顶两个读数，另加其余七页各有提示文案字段行各一处），落 `task-back/verify-geometry-baseline.md`；改动后再按同一位点取读数，落 `task-back/verify-geometry.md`。1.5 的「与调整前一致」以基线文件为比对对象，1.4 的两侧读数直接对照基线。隔离实例按 3083 系端口起，与并行 spec 错峰，避免读数互扰。
> 表述检索的形态固定：检索词取「五种可编辑形态」（同时覆盖 `:64` 的「只有五种可编辑形态」与 `:250` 的「五种可编辑形态一致」）与「兼容既有调用方」，根为 `packages/`（排除 `packages/*/lib/**` 构建产物）与 `docs/`；两份把它作为旧口径证据**引用**的登记档（`docs/todo/20261231-todo项状态汇总.md`、`docs/todo/20261216-配置页表单修订SC-3上传中态差异.md`）改判「不得新增」——以改动前命中行数与行内容为基线，改动后保持相等。放宽到 `五种` 会命中 git-worktree 包一处无关用例（「五种删除类动作」），故检索词停在「五种可编辑形态」，该用例自然不命中。检索结果作为验证证据落 `task-back/verify-text.md`，不新增门禁判据（规则面不在本 spec 边界内）。

## Error Handling

- 文案缺失（规格未声明 `hintKey`、字典缺键）：按「无提示位」处理，不回显键名，不抛错。
- 宿主类借不到：提示位仍按判据渲染，类退化为未定义（既有兜底），结构不变，避免「借不到就多一个空节点」的次生差异。
- 断言失败：不写盘断言失败时消息含实际写入条数，直接指向被引入的写入点。

## Decisions

| 项 | 裁决（2026-12-31 用户选 A + A） | 对实现的影响 |
| --- | --- | --- |
| 4.1 旧口径（事件行「已上传」标记与「清除」按钮未在 SC-3 核对要点与需求 4.5 中列举） | **A 保留现状**：列举范围不改，`20261215-config-page-form-revision` 的 `requirements.md` 与 `ui-design.md` 保持原文；在 `docs/todo/20261228-配置页面板收口遗留项.md` 追加收口结论时写明该旧口径保留及其依据 | 任务只在登记档留痕，不产生任何跨 spec 修订；4.2、4.3 因此以「未触达」形态满足 |
| 3.3 证据深度 | **A 三层证据**：switch 控件的类归属断言 + `docs/limits/plugin-shared.md` 分句 + 人工量测读数；读 CSS 常量的静态断言不做 | 用例只断言开关控件挂共享定位类、不挂宿主字段类；几何读数走人工量测并落 `task-back/verify-*.md` |

## Risks

- 共享包对外契约收窄：删除 inline 分支的可选 `title`，对仓外消费者是类型面收窄；因该字段从不进入渲染树、仓内零调用方，判定为低风险，回退方案为「保留 + 注释写实」。本 spec 不改任何 `package.json` 版本号，该收窄随下一次按发版流程的版本决策生效。
- 跨包几何影响面由数据驱动，无法用一条断言覆盖全部页面；以人工量测（含改动前基线）+ 各包既有用例兜底。
- 共享资源争用：全量门禁与 3083 系隔离实例本 spec 各只用一次，但与并行 spec 共用宿主机 CPU 与端口段，须错峰；本 spec 在独立任务 worktree 内执行，否则 6.3 的 `git status` 改动面判据会读到他 spec 的未提交文件。
- 断言改写若只删不加，会让「零写入」缺少负向有效性证据；因此要求临时注入一次写入复核（不入库）。
