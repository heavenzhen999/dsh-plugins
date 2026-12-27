# 设计文档：spec-standard-shared-surface

## Overview

**Purpose**：把「跨包共用面」从**三处各自为真的现状**收敛为**三个单一真源**——一张槽名常量表、一个命名空间常量、零半区越界。本 feature 向写注册点的人交付「槽改名只改一处」，向配设置卡的人交付「一个包只有一个命名空间」，向在浏览器半区工作的人交付「不必假设同进程」。

**Users**：本仓九名插件作者与评审者；以及依赖本仓插件设置面与槽位入口的最终用户（他们的可见行为必须一字不变）。

**Impact**：改动落在 `dsh-plugin-shared` 的 client 出口面与两个插件的命名空间常量上；`pnpm check:repo` 的 `slots` 段 3 → 0、`locales` 段 2 → 0、`imports` 段的 `R-1-CM-TYPE-6` 3 → 0（该段读数在 `spec-standard-types` 之后为 4，本 feature 之后为 1——剩下那 1 处是 types 登记的 `.mjs` 脚本导入例外，不归本 feature）。共享包是**源码直出**（无产物），改动后全部消费包都要重跑 `typecheck` 与 `test`。

### Goals

- `R-1-CL-SLOT-1` 零命中，且槽名常量表覆盖本仓全部注册点（本仓自持常量的 3 条 + 上游官方另有 6 条）。
- `R-1-CL-I18N-1` 零命中，十个包的 `NS` 形态统一为 `heavenzhen999-dsh-<短名>`，且每包只剩一份命名空间常量。
- `R-1-CM-TYPE-6` 零命中，`client`↔`host` 的相对 import 双向为 0（`imports` 段读数由开工的 40 降到 1：`TYPE-4` 37 → 1 由 `spec-standard-types` 完成，`TYPE-6` 3 → 0 由本 spec 完成，余下 1 处即它登记的 `.mjs` 例外）。
- 三条改动的后果按 `docs/limits/<pkg>.md` 的取值口径落文档，故障可追溯。
- 出口面、槽语义、注册时机、用户可见行为一律不变。

### Non-Goals

- 不改任何槽的 `kind` / `scope` / `id` / `order` 与注册时机。
- 不新增共享包出口（仍是 `.` 与 `./client` 两个），不改 host 面约束。
- 不统一 `slot-contract.ts` 与 `css-modules.d.ts` 的多包镜像形态（`R-2-CM-SHARE-2` 已登记豁免）。
- 不改 `scripts/check-*.mjs` 的判定逻辑，不改 `docs/standards/**` 的条款文本。
- 不为本 feature 新增豁免登记；不处理 `历史计划归档`。

## Boundary Commitments

### This Spec Owns

- `packages/dsh-plugin-shared/src/client/` 下**槽名常量表**的落点、命名与出口（唯一字面量来源）。
- 十个插件包 `src/client/locales.ts` 的 `NS` 取值，以及包内所有以命名空间为键的引用（含类型级座位）。
- 三处 `client`→`host` 越界的消除方案与落点选择（纯函数经入口 / 常量进 `src/shared/**`）。
- 上述三类的后果登记：`docs/limits/plugin-shared.md`、`docs/limits/git-worktree.md`、`docs/limits/open-in-editor.md`。
- 共享包新增导出的使用方清单与钉值 spec（`R-2-CM-SHARE-4`）。

### Out of Boundary

- **槽的语义与注册时机**。任何需要改 `kind`/`scope`/`order`、改 apply 汇合点、改 disposer 归属才能达成的方案，一律不采用。
- **共享包出口划分**。不新增 `/host`、`/utils` 之类第三出口；不把 host 面改成 re-export client。
- **镜像文件形态**。`slot-contract.ts` 与 `css-modules.d.ts` 的多包同名同形态差异不在本 spec 统一。
- **判定逻辑与标准文本**。`check-repo.mjs` 的 `SLOT_LITERALS` 只有 4 条，本 spec 不扩充它；未纳入检测的 6 条官方槽名靠本 spec 的清单类验收（grep 计数）兜底，见 §Testing Strategy。
- **用户配置迁移**。不改 `cordis.patch.yml` 的条目 `id`，因此不存在配置搬迁工作（理由见 §Migration Strategy）。

### Allowed Dependencies

- 上游已完成的四个 spec 的终态：`spec-standard-config-base`（`tsconfig.base.json` + 共享 tsdown/vitest 工厂）、`spec-standard-structure`（**文件路径终态**；本 spec 的落点全部写在其终态路径上）、`spec-standard-comments`（注释终态）、`spec-standard-types`（类型写法终态，越界修复产生的 `typeof` 类型实参依赖它已清空逃逸）。
- `packages/dsh-plugin-shared` 既有的 `client` 出口与 `src/index.ts` host 出口。
- 平台事实：`@deepseek-ai/dsh-client-ui-slots` 的 `SlotMap` 合并、`ctx.slots.inject/register`、`ctx.locale.register/bind`、`ctx.configForms.get(entryId)`。

**依赖约束**：不得引入新的包间依赖（`R-2-CM-DEP-1`）；插件包之间仍不得互相 import（`R-1-CM-TYPE-5`），故 `dsh-git-worktree` 对 `dsh-open-in-editor` 命名空间的镜像只能继续以本地字面量形式存在。

### 为什么不拆成三个 spec

三条链（槽名 / 命名空间 / 越界）**共享同一个接缝**：`dsh-plugin-shared` 的 client 出口面与 `pnpm check:repo` 的同一个判定族。拆开会让「谁最后改 `client/index.ts`」变成三次串行冲突，且三条链各自的验收都是同一段读数。roadmap 已把它定为「改 shared 导出面、放最后」的单个 spec，本设计沿用该切分；三条链在 tasks 里仍是三个可提交的批次（见 §Modified Files 分组）。**但「一条链一次提交即可独立回滚」有例外**：`dsh-open-in-editor/src/client/index.ts` 同时被链 A（`NATIVE_WS_ROW_MENU_SLOT` 的 re-export 换源）与链 B（删 `OPEN_IN_EDITOR_NS`、`LocaleNamespaceMap` 键改名）改，故 SS-B2 与 SS-B3 回滚时**必须成对回滚**；其余文件仍可按链单独回滚。

### Revalidation Triggers

- **契约形态变化**：槽名常量表新增/改名条目 → 全部消费包注册点重跑 `typecheck`；`NS` 取值变化 → 对应包的 `cordis.patch.yml` 条目 id 与 `LocaleNamespaceMap` 键必须同时复核。
- **数据归属变化**：常量在 `host`/`client`/`shared` 三半区之间移动 → 两侧 import 路径全部复核（本次有 1 处：`MAX_CACHE_IDS`）。
- **依赖方向变化**：共享包 client 侧出现对自身包名的引用（自引用）→ 消费包的打包链与纯度门需复核。
- **运行前置条件变化**：无（本 feature 不新增运行时分支）。

## Architecture

### Existing Architecture Analysis

三个半区制（`src/host` / `src/client` / `src/shared`）已由 `R-2-CM-PKG-1` 与 `R-1-CM-TYPE-6` 固定；偏离点都是**局部塌陷**而非设计意图缺失：

1. **槽名真源半途**。共享包已建立「自有槽名的唯一字面量来源」（`settings-slot.ts` 与 `plugins-settings-seat.ts` 各持一条，头注均自称唯一来源），但官方槽名没有登记处——于是注册点或包内常量直接写字面量，`R-1-CL-SLOT-1` 只能靠 `SLOT_LITERALS` 里的 4 条名字抓到 3 处。
2. **命名空间双真源**。`R-1-CL-I18N-1` 要「三处同值」，实作上两个包把它拆成两份常量：`locales.ts` 的 `NS`（短名，喂 `locale.register` / 槽的 `locale` 座位）+ 另一份条目 id 常量（喂 `configForms.get`）。两份靠注释里的「手工 lockstep」维持一致。
3. **半区边界靠巧合**。三处 `client`→`host` 相对 import 的共享对象分别是两个纯函数（`fmt` / `messageOf`）与一个数值常量（`MAX_CACHE_IDS`）。构建期纯度门只拦 `@deepseek-ai/*` 值导入，故三处一路绿灯。

被绕过的技术债：`src/shared/` 的语义（「只放两侧共用的类型与常量」，`R-2-CM-PKG-1`）此前没有被用作常量落点，导致常量留在 host 侧、被 client 反向拉取。

### Architecture Pattern & Boundary Map

```mermaid
flowchart TB
  subgraph SHARED["dsh-plugin-shared"]
    SN["src/client/slot-names.ts<br/>槽名常量表（9 条，唯一字面量来源）"]
    SS["src/client/settings-slot.ts<br/>owner 类型 + re-export"]
    SEAT["src/client/plugins-settings-seat.ts<br/>席位 / order / 共享 NS 文案 + re-export"]
    SHELL["src/client/settings-card-shell.tsx"]
    IDX["src/index.ts（host 出口）<br/>fmt / messageOf / …"]
    SN --> SS
    SN --> SEAT
    SHELL -- "经包入口自引用" --> IDX
  end

  subgraph PKGS["七个插件包"]
    GW["dsh-git-worktree<br/>NS + 2 槽"]
    OIE["dsh-open-in-editor<br/>NS + 2 槽"]
    CP["dsh-cost-panel<br/>1 槽"]
  end

  IDX -->|"@heavenzhen999/dsh-plugin-shared/client"| GW
  IDX -->|"/client"| OIE
  SN -->|"/client"| CP
```

**Architecture Integration**：

- **选定模式**：单一真源 + 单向依赖。三类共享物各归一个落点，消费方只读。
- **领域边界**：槽名表归 client 出口（类型座位与运行期注册共用一份字面量）；命名空间归各包 `locales.ts`（仍是「包内单一定义」，不抽到共享包——`NS` 是包身份，抽走会让包名与命名空间脱钩）；跨半区常量归**包内** `src/shared/**`（不是共享包，因为只有本包两半区用）。
- **保留的既有模式**：席位协商「先到者得」、卡 `order` 表、`slot-contract.ts` 镜像、host 面零 `react`/零 `@deepseek-ai/*` 值导入。
- **新组件的理由**：`slot-names.ts` 是唯一新增文件。它必须存在，因为现有两条自有槽常量分居两个语义模块（一条管 keyed 槽座位、一条管聚合 Tab 席位），官方槽名无论塞进哪一个都会错位；而「一张表」要求字面量单点，故把三条自有槽的字面量也收到该文件，原模块改为 re-export（对外名与出口不变）。该文件按 `R-1-CM-DOC-3` 与上游 `spec-standard-comments` 的终态写**模块首部 JSDoc + `@module dsh-plugin-shared/client/slot-names`**（详见 C1 与 C6）。
- **Steering 符合度**：符合 `docs/standards/` 的 `SLOT-1/6`、`I18N-1`、`TYPE-6/7`、`SHARE-2/3/4`、`PKG-1`；不触碰 roadmap 的「不改判据」约束。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 语言 / 编译 | TypeScript ~5.7.2（`moduleResolution: bundler`） | 常量与 `typeof` 类型实参 | 无新编译开关 |
| 构建 | tsdown（共享工厂）+ 消费包 `tsdown.config.ts` 纯度门 | 校验 client 侧不出现非白名单平台值导入 | 只认 `@deepseek-ai/`，不认包内半区 |
| 测试 | vitest 4（共享工厂）+ jsdom | 钉值 spec 与既有注册单测 | 不改 `include` |
| 判定 | `scripts/check-repo.mjs`（`slots` / `locales` / `imports` / `shared` / `limits` / `tests`） | 三段读数归零的唯一证据源 | 判定逻辑一字不改 |

## File Structure Plan

### Directory Structure

```
packages/dsh-plugin-shared/
├── src/
│   ├── index.ts                     # host 入口：从 ./host/* re-export（本次不改）
│   ├── host/…                        # 本次不改
│   └── client/
│       ├── slot-names.ts             # ★ 新增：槽名常量表（9 条字面量的唯一来源）
│       ├── settings-slot.ts          # 改：字面量迁出，改为 re-export + 保留 owner 类型与「为什么不能进共享包」的说明
│       ├── plugins-settings-seat.ts  # 改：两条槽名字面量迁出，改为 re-export；头注「唯一来源」口径改指 slot-names.ts
│       ├── settings-card-shell.tsx   # 改：两个越界 import 改为经包入口自引用
│       └── index.ts                  # 改：新增 6 条官方槽名常量导出
└── tests/client/
    ├── slot-names.spec.ts            # ★ 新增：9 条常量逐条钉值
    └── …（其余不动）

```

> 七个插件包的 `src/client/locales.ts`、`src/client/index.ts`、各 `register.ts` / 视图组件的改动见 §Modified Files；同一模式（槽名去掉包内别名 → 引用共享常量；命名空间去掉第二份常量 → 引用 `NS`）只描述一次。
>
> **C7 不变式守卫无新增文件**：它不产生任何代码，证据源是**既有** spec——`dsh-plugin-shared/tests/client/plugins-settings-seat.spec.ts`、`…/settings-card-shell.spec.tsx`、`dsh-open-in-editor/tests/client/client-index.spec.ts`、`dsh-git-worktree/tests/client/client-index.spec.ts`。本 spec 对这些文件的唯一允许改动是**钉值的同步**与**常量来源的替换**（`_Requirements: 6.5_`）。

### Modified Files

按三条改动链分组，一组一职责：

**链 A · 槽名常量表**

- `packages/dsh-plugin-shared/src/client/slot-names.ts`（新增）— 9 条槽名字面量的唯一落点，见 §C1。
- `packages/dsh-plugin-shared/src/client/settings-slot.ts` — `SETTINGS_PLUGIN_ITEM_SLOT` 的字面量迁出，本文件保留 `SettingsPluginItemOwnerProps` 与「模块合并增强为何落在消费包镜像」的完整说明，并把常量改为 re-export。
- `packages/dsh-plugin-shared/src/client/plugins-settings-seat.ts` — `PLUGINS_SETTINGS_ITEM_SLOT` / `SETTINGS_PLUGINS_TAB_SLOT` 的字面量迁出并 re-export；文件头注里「本模块是唯一来源」一句收窄为「席位、order 表与共享 NS 文案的唯一来源」，槽名指回 `slot-names.ts`。
- `packages/dsh-plugin-shared/src/client/index.ts` — 新增 6 条官方槽名常量的导出（`R-2-CM-SHARE-4` 的使用方清单落在 README）。
- `packages/dsh-plugin-shared/tests/client/slot-names.spec.ts`（新增）— 9 条钉值。
- `packages/dsh-plugin-shared/README.md` — 导出表补 6 条常量 + 使用方清单（文件→槽名→消费包）。
- `docs/limits/plugin-shared.md` — 新增一行：上游槽改名/删槽的后果。
- `packages/dsh-git-worktree/src/client/index.ts` — 2 个槽共 4 行字面量（`inject` 实参与 `name:`）改为共享常量。
- `packages/dsh-open-in-editor/src/client/components/menu/register.ts` — 删除包内别名 `OPEN_MENU_SLOT`，注册 meta 直接用共享常量。
- `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx` — `PropsRuntime<'…'>` 改为 `PropsRuntime<typeof …>`。
- `packages/dsh-open-in-editor/src/client/components/workspace-menu/mount.ts` — 删除包内别名 `NATIVE_WS_ROW_MENU_SLOT`，改用共享常量；`client/index.ts` 的同名 re-export 改指共享包。
- `packages/dsh-cost-panel/src/client/components/panels/register.ts` — 注册点 2 处（`inject` 实参与 `name:`）改共享常量；**`declare module` 的合并键保留字面量**（见 §C1 的共存规则）。
- `packages/dsh-cost-panel/src/client/components/panels/balance-footer-card.tsx` — 1 处 `PropsRuntime<"…">`（**双引号形态**，判定器与单引号 grep 都会漏）改为 `PropsRuntime<typeof …>`。
- 跟随测试（别名删除的连带）：`dsh-open-in-editor/tests/client/client-index.spec.ts`、`tests/client/components/menu/register.spec.ts`、`tests/client/components/menu/service.spec.ts` — 常量改为从 `@heavenzhen999/dsh-plugin-shared/client` 取同名常量；**钉值断言的期望字面量保留**。

**链 B · 命名空间统一**

- `packages/dsh-git-worktree/src/client/locales.ts` — `NS` 改为 `'heavenzhen999-dsh-git-worktree'`，头注去掉硬编码旧名。
- `packages/dsh-git-worktree/src/client/index.ts` — 删除 `SETTINGS_ENTRY_ID`，`configForms?.get(NS)`；相关注释（「与 `NS` 刻意解耦」「旧命名空间已失效」）重写为「`NS` 即条目 id」。
- `packages/dsh-git-worktree/src/host/settings.ts` — 注释里对 `SETTINGS_ENTRY_ID` 的指针改为 `NS`。
- `packages/dsh-git-worktree/src/client/open-in-editor-entries.ts` — 注释里的真源指针改为对方 `src/client/locales.ts` 的 `NS`（**字面量值不变**）。
- `packages/dsh-git-worktree/src/client/fork-entry-menu.ts` — **功能性断点**：`ctx.locale.bind('dsh-git-worktree')` 是**代码里的旧 NS 字面量**，`NS` 改名后该 bind 会命中未注册命名空间而回落 key 原文（fork 菜单文案**静默失效**）→ 改为 `ctx.locale.bind(NS)` 并 import `NS`；上方注释同步。**上游 `types` 在该文件已改**：2 处 `console.debug` 已换成 `opts.onDiagnostic?.(...)`（`ForkEntryMenuOptions.onDiagnostic?` 为可选注入回调，缺省静默）；本 spec 只改 bind 的目标，不动日志出口。行号不作口径（按符号名定位）。
- `packages/dsh-git-worktree/src/client/fork-entry-actions.ts`、`.../worktree-api.ts` — 注释里的 `bind('dsh-git-worktree')` 指针同步改写（无代码改动）。
- `packages/dsh-git-worktree/tests/client/client-index.spec.ts` — 去掉 `SETTINGS_ENTRY_ID` 的导入与断言，改为对 `NS` 取值钉值；`NS = dsh-git-worktree` 的旧断言同步更新。
- `packages/dsh-open-in-editor/src/client/locales.ts` — `NS` 改为 `'heavenzhen999-dsh-open-in-editor'`。
- `packages/dsh-open-in-editor/src/client/components/menu/register.ts` — **包内第三、第四份命名空间字面量**：`OpenInAppMenuSlotMeta.locale` 的类型（`:98` 附近的字段声明）与 `openInAppMenuSlotMeta(scope, locale)` 的形参类型（`:109`）都写着 `'open-in-editor'`，改为 `typeof NS`；`index.ts` 传参处随之传 `NS`。该文件因此同时出现在链 A（槽名）与链 B（命名空间）里——两处改动互不重叠，同批完成。
- `packages/dsh-open-in-editor/src/client/index.ts` — 删除 `OPEN_IN_EDITOR_NS`（`configForms.get(NS)`）；`LocaleNamespaceMap` 的接口键改为新 `NS` 原文。**上游 `types` 在该文件已改**：4 处 `as never`（设置卡座位 2 处 + 自建菜单槽 `register(meta, seat)` 2 处）已换成「具名 props + 单一收窄点」，导出面未变；本 spec 只在其上做命名空间与常量来源的改动，不重写那两处收窄。
- `packages/dsh-open-in-editor/src/index.ts` — 注释里对 `OPEN_IN_EDITOR_NS` 的指针改为 `NS`。
- `packages/dsh-open-in-editor/tests/client/client-index.spec.ts` — 去掉 `OPEN_IN_EDITOR_NS` 的导入与断言，改为 `NS`。
- `packages/dsh-open-in-editor/tests/host/config.spec.ts` — 文件头注里的指针改为 `NS`。
- `docs/limits/git-worktree.md`、`docs/limits/open-in-editor.md` — 新增「命名空间 = 条目 id」限制行，见 §C5。

**链 C · 半区越界**

- `packages/dsh-plugin-shared/src/client/settings-card-shell.tsx` — `../host/error-message.ts` 与 `../host/text.ts` 两条相对 import 合并为一条 `import { fmt, messageOf } from '@heavenzhen999/dsh-plugin-shared'`。
## System Flows

### 流程 1：槽名的引用链（改造后）

```mermaid
flowchart LR
  L["槽名原文<br/>（只在 slot-names.ts 出现一次）"] --> C["具名常量<br/>X_SLOT"]
  C --> E["client/index.ts 出口"]
  E --> R1["注册点：ctx.slots.inject(C, …)<br/>meta.name = C"]
  E --> R2["类型位置：PropsRuntime&lt;typeof C&gt;"]
  E --> T["测试：import 常量 + 钉值断言原文"]
  M["slot-contract.ts 的合并键<br/>（字面量，SLOT-6 管辖）"] -.->|"与常量同值，不由常量生成"| E
```

流程层决策：**合并键不是常量的使用者，而是常量的同值孪生**。理由——`declare module` 的接口键必须写成字面量类型表达式（本仓既有形态：`settings-slot.ts` 已把常量与镜像文件里的字面量键明确分工），把键改成常量表达式会让「镜像文件逐字相同」这条判据失去可读性。因此 §C1 的共存规则是：**常量管引用，键管座位，两者靠钉值 spec 咬合**。

### 流程 2：命名空间的三处同值（改造后）

```mermaid
sequenceDiagram
  participant L as "locales.ts"
  participant I as "client/index.ts"
  participant H as "Host 设置系统"
  participant S as "槽 renderer"
  L->>I: NS（唯一字符串定义）
  I->>H: ctx.configForms.get(NS)
  H-->>I: scope（条目 id 与 NS 同值才非 undefined）
  I->>H: ctx.locale.register(NS, {zh,en})
  I->>S: 槽 meta.locale = NS
  S-->>I: props.t（按 NS 取译文）
  Note over I,L: 类型面：LocaleNamespaceMap 的接口键 = NS 原文（手工同批）
```

流程层决策：`configForms.get(NS)` 的入参是**条目 id**，而 `locale.register(NS)` 的入参是**文案命名空间**；两者能合并成一个常量的前提是「设置命名空间 = 条目 id」这条平台事实（dsh ≥ 0.1.7）。因此 `NS` 必须是长名 `heavenzhen999-dsh-<短名>`，短名形态不再合法。`scope === undefined` 时的早退行为**保持不动**（`R-1-CL-SLOT-4` 的 fail-open）。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1–1.2 | 槽名表覆盖自有 + 官方 | C1 槽名常量表 | `X_SLOT` 常量 | 流程 1 |
| 1.3–1.4 | 包内只经常量引用，含类型位置 | C2 消费点改造 | `typeof X_SLOT` | 流程 1 |
| 1.5 | 钉值 spec | C1 的 spec | `tests/client/slot-names.spec.ts` | — |
| 1.6 | 合并键保留字面量 | C1 共存规则 | — | 流程 1 |
| 1.7 | `slots` 段零命中 | C1 | `check-repo.mjs slots` | — |
| 2.1–2.3 | `NS` = 条目 id，删第二份常量 | C3 命名空间统一 | `NS` | 流程 2 |
| 2.4 | 类型级座位同批同步 | C3 的 `LocaleNamespaceMap` | 接口键 | 流程 2 |
| 2.5 | patch id 不变 | C3 | — | §Migration |
| 2.6–2.7 | 跨包镜像值与真源指针 | C3 | `open-in-editor-entries.ts` | — |
| 3.1–3.4 | 后果登记与文档一致性 | C5 限制文档 | `docs/limits/*.md` | — |
| 4.1 | `imports` 段零命中 | C4 越界消除 | — | — |
| 4.2–4.3 | 纯函数经入口 / 常量进 shared | C4 的两条路径 | 包入口 / `src/shared/**` | — |
| 4.4–4.6 | 原文件不持有副本、出口面不变、无法消除时停下 | C4 | — | — |
| 5.1–5.2 | 出口面不变 + 使用方清单 | C1 / C6 | `exports` / README | — |
| 5.3–5.4 | 不改判据与标准 | §Boundary | — | — |
| 5.5 | 类型位置与注册点同常量 | C2 | `typeof` | 流程 1 |
| 6.1–6.5 | 语义/时机/行为不变 + 测试不减少 | C7 不变式 | — | — |
| 6.6 | 注释面非回归（两族计数不升） | C7 不变式 | `pnpm lint` 的 `dsh(no-plan-coordinate)` / `dsh(no-change-history)` 计数 | 收尾 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| C1 槽名常量表 | shared · client | 9 条槽名字面量的唯一落点 | 1.1–1.7, 5.1 | 无（纯常量） | State |
| C2 消费点改造 | 9 个插件包 · client | 注册点与类型位置改引常量 | 1.3–1.4, 5.5, 6.1 | C1（P0） | — |
| C3 命名空间统一 | 10 个插件包 · client | `NS` = 条目 id，删第二份常量 | 2.1–2.7, 6.5 | 平台 `configForms`（P0） | State |
| C5 限制文档 | docs | 后果登记与口径一致 | 3.1–3.4 | 无 | — |
| C6 使用方清单与 spec | shared | SHARE-4 的伴随证据 | 1.5, 5.2 | C1（P0） | API |
| C7 不变式守卫 | 全仓 | 语义/时机/行为不变 | 6.1–6.4 | 各包测试（P0） | — |

### Shared · client

#### C1 槽名常量表

| 字段 | 细节 |
| --- | --- |
| Intent | 一张表登记本仓全部槽名，字面量在此出现且只出现一次 |
| Requirements | 1.1–1.7, 5.1, 5.5 |
| 落点 | `packages/dsh-plugin-shared/src/client/slot-names.ts`（新文件） |
| 命名 | `<位置大写下划线>_SLOT`；`conversation.session.header.utilities` → `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` |

**Responsibilities & Constraints**

- 持有 9 条 `as const` 常量：本仓自持常量的 3 条 + 上游官方另有 6 条（下表）。**不含** `shell.overlay`（残留，见下）。
- **文件首部 JSDoc + `@module dsh-plugin-shared/client/slot-names`**：本仓把「每个 `src` 模块有首部 JSDoc 且带 `@module`」写成了终态（`R-1-CM-DOC-3`，由上游 `spec-standard-comments` 落地），新增文件必须同形，否则本 spec 会在注释面制造一处新的缺口。定位句只写该模块的可核对事实（「槽名字面量的唯一落点；零 import、零运行期逻辑」），不复述文件名。
- 零 import、零运行期逻辑、零 `@deepseek-ai/*`（类型座位仍由各包 `slot-contract.ts` 承担）。
- 每条常量带一行归属注释：槽的**声明者**（本仓自有 / 官方哪个包）与消费包。
- **`kind` / `scope` 不写进常量表**：6 条官方槽的 kind/scope 是上游声明包的事实（`@deepseek-ai/dsh-client-ui-conversation/client` 等），本仓只在 `sidebar.footer.action` 一处自持合并声明；把上游契约抄进注释会制造第二份可能失真的真源。槽的语义由声明者与 `slot-contract.ts` 承担，本 spec 不改（需求 6.1）。

| 常量 | 值 | 声明者（真源） | 仓内合并声明 | 消费点（改造后） |
| --- | --- | --- | --- | --- |
| `SETTINGS_PLUGIN_ITEM_SLOT` | `settings.plugin.item` | 官方 `ui-settings-plugins`（不进 node_modules） | 8 份 `slot-contract.ts` | 仅类型座位（`slot-contract.ts` 的 re-export 与合并键） |
| `PLUGINS_SETTINGS_ITEM_SLOT` | `heaven.plugins.settings.item` | **本仓自有** | `plugins-settings-seat.ts` | `plugins-settings-seat.ts`、`plugins-settings-tab.tsx`、9 张卡注册 |
| `SETTINGS_PLUGINS_TAB_SLOT` | `settings.plugins.tab` | 官方 `ui-settings-plugins` | 无（运行期 `inject` 只收字符串） | `plugins-settings-seat.ts` |
| `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` | `conversation.session.header.utilities` | 官方 `ui-conversation` | 无（type-only import 拉上游声明） | `dsh-git-worktree`（探针）、`dsh-open-in-editor`（自建菜单 + `PropsRuntime`） |
| `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` | `conversation.session.header.actions` | 官方 `ui-conversation` | 无（同上） | `dsh-git-worktree`（徽章） |
| `SIDEBAR_FOOTER_ACTION_SLOT` | `sidebar.footer.action` | 官方 `ui-layout` | **`dsh-cost-panel/src/client/components/panels/register.ts:40`**（本包自持） | `dsh-cost-panel`（费用入口注册） |
| `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` | `sidebar.workspaces.row-menu` | 官方 shell | **不在 `SlotMap`**（故只读探针走窄化签名） | `dsh-open-in-editor`（native 槽探针，不注册） |

**与 `slot-contract.ts` 模块合并键的共存规则（`R-1-CL-SLOT-6`）**

三条硬规则，逐条给出理由与判定依据：

1. **合并键一律保留字面量**，不改成常量表达式。理由：`declare module` 的接口成员键是**类型座位**，不是对槽名的运行期引用；本仓既有形态（`settings-slot.ts` 的头注与 8 份 `slot-contract.ts`）已经把「常量」与「键」明确分工。判定依据：`check-repo.mjs` 的 `checkSlots` 对 `slot-contract.ts` **按路径整文件豁免**，即标准层面已承认「镜像文件里的键不受 `SLOT-1` 判」。
2. **键与常量靠钉值 spec 咬合**，不靠引用。`tests/client/slot-names.spec.ts` 逐条断言常量值等于期望原文；`slot-contract.ts` 的键是同一原文的手工副本，两侧任何一侧改动而另一侧未改，都会与 C1 的钉值断言或 `SLOT-6` 的「镜像两两比对」判据冲突。
3. **本 spec 不改镜像文件**。8 份 `slot-contract.ts` 与 3 份 `css-modules.d.ts` 的形态差异属 `R-2-CM-SHARE-2` 已登记豁免，不在本 spec 统一。

**残留清单（显式登记，含关闭条件）**

| 残留 | 位置 | 为何本次不处理 | 关闭条件 |
| --- | --- | --- | --- |
| `declare module` 合并键（`'settings.plugin.item'`、`'sidebar.footer.action'`、`'shell.overlay'`） | 8 份 `slot-contract.ts` + `dsh-cost-panel/src/client/components/panels/register.ts:40` | 键是类型座位，规则 1 已定 | 若判定器将来把 `sidebar.footer.action` 纳入 `SLOT_LITERALS`，须先把该合并键收进本包的 `slot-contract.ts` |
| 测试内的字面量 | 各包 `tests/**` | 测试里写字面量是**钉值**（`expect(X_SLOT).toBe('…')`），改成引用常量会让「常量被改错」失去防护；且 `SLOT-1` 的判定面只扫 `src` | 不关闭（有意保留） |

**Contracts**：State ☑

##### State Management

- 状态模型：9 个冻结字符串常量（`as const`，无运行期可变状态）。
- 持久化与一致性：无持久化；一致性由钉值 spec 与 `SLOT-6` 镜像比对双边咬合。

**Implementation Notes**

- 集成：`client/index.ts` 追加 6 条 `export { … } from './slot-names.ts'`；本仓自持常量的 3 条继续经 `settings-slot.ts` / `plugins-settings-seat.ts` 转出，**对外名与出口路径不变**（消费方 `import { PLUGINS_SETTINGS_ITEM_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'` 一字不改）。
- 校验：新增文件必须零 import（`R-2-CM-PKG-1` 的 `src/client` 侧无 node 内置模块要求自动满足）。
- 风险：把自有槽字面量迁出会让两条「本模块是唯一来源」的头注失真——两个文件头注必须同批收窄口吻，否则注释与现实相反。

#### C2 消费点改造

| 字段 | 细节 |
| --- | --- |
| Intent | 把 9 处 `src` 内的槽名引用改为共享常量，含类型位置 |
| Requirements | 1.3, 1.4, 5.5, 6.1 |

**Responsibilities & Constraints**

- **删除包内别名**。`R-1-CL-SLOT-1` 的条款文本明确「不允许在包内另写字面量或本地别名」，故两个别名常量必须删除而非改成同值再导出：`OPEN_MENU_SLOT`（open-in-editor）、`NATIVE_WS_ROW_MENU_SLOT`（open-in-editor）。
- **`OPEN_MENU_SLOT_ID` / `OPEN_MENU_SLOT_ORDER` 不是槽名**，保留在原文件（它们是注册 id 与 order）。
- **`NATIVE_WS_ROW_MENU_SLOT` 的对外 re-export** 改为 `export { SIDEBAR_WORKSPACES_ROW_MENU_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'`：这是**换回共享常量的本名**，不是再造包内别名；`dsh-open-in-editor/src/client/index.ts` 的导出名因此由旧别名改为本名，两处测试引用同批改名。
- **类型位置**一律写 `typeof <常量>`；`PropsRuntime<K extends keyof SlotMap & string>` 对 `typeof` 得到的字面量类型等价，故不引入断言。
- `sidebar.workspaces.row-menu` 不在 `SlotMap` 内，其**只读探针**继续走既有的窄化签名（`spec?: (k: string) => unknown`），常量类型为字面量、可赋给 `string`，不引入新断言。

##### Service Interface

```typescript
// 语义示意（不是新增实现文件）：消费侧两种引用形态
ctx.slots.inject(CONVERSATION_VIEW_SLOT, () => ctx.slots.register({ name: CONVERSATION_VIEW_SLOT }, View))
type Props = PropsRuntime<typeof CONVERSATION_VIEW_SLOT>
```

- 前置条件：消费包 `devDependencies` 已有 `@heavenzhen999/dsh-plugin-shared: workspace:*`（九包均已具备）。
- 后置条件：`src/**` 内不再出现这 9 条槽名原文；`slot-contract.ts` 除外。
- 不变量：注册 meta 的 `name` / `id` / `order` 与 `locale` 取值不变。

**Implementation Notes**

- 集成：改动是**逐行替换**，不调整任何注册顺序或条件分支。
- 校验：`grep -rn "<槽名原文>" packages/*/src | grep -v slot-contract` 必须为 0；`node scripts/check-repo.mjs slots` 必须零命中。
- 风险：测试里的钉值断言引用别名时，删别名会连带改 5 个 spec 文件；只改**标识符来源**，不改断言期望的字面量。

#### C3 命名空间统一

| 字段 | 细节 |
| --- | --- |
| Intent | 每包一个 `NS`，其值 = 条目 id，三处取用共用同一常量 |
| Requirements | 2.1–2.7, 6.5 |

**Responsibilities & Constraints**

- 逐包现状核对（实测 `node scripts/check-repo.mjs locales` + 逐文件读数）：

| 包 | `NS` 现状 | patch 条目 `id` | 结论 |
| --- | --- | --- | --- |
| `dsh-cost-panel` | `heavenzhen999-dsh-cost-panel` | 同名 | 已合规，不动 |
| `dsh-figma-mcp` | `ENTRY_ID`（来自 `src/shared/config.ts`） | 同名 | 值合规；判定器只认字面量形态，故体检为「未命中」而非违规，**不动**（见风险 R3） |
| `dsh-git-worktree` | `dsh-git-worktree` | `heavenzhen999-dsh-git-worktree` | **不一致，本次修** |
| `dsh-open-in-editor` | `open-in-editor` | `heavenzhen999-dsh-open-in-editor` | **不一致，本次修** |
| `dsh-session-notification` | `heavenzhen999-dsh-session-notification` | 同名 | 已合规，不动 |
| `dsh-ui-plus` | `heavenzhen999-dsh-ui-plus` | 同名 | 已合规，不动 |
| `dsh-plugin-shared` | `PLUGINS_SETTINGS_TAB_NS = 'dsh-plugin-shared-settings-tab'` | 无 patch 文件（源码直出库） | 不适用 `I18N-1`（该共享 NS 是**席位文案**的命名空间，不是 profile 条目），不动 |

- **第二份常量必须删除，不是改成同值**：`SETTINGS_ENTRY_ID`（git-worktree）与 `OPEN_IN_EDITOR_NS`（open-in-editor）在本次之后与 `NS` 完全同值，留着就是「包内第二份命名空间字符串」（`I18N-1` 明文禁止）。
- **类型级座位同批同步**：`dsh-open-in-editor/src/client/index.ts` 的 `LocaleNamespaceMap` 接口键 `'open-in-editor'` 改为新 `NS` 原文。该键是**判定器看不到的第二份命名空间**（`checkLocales` 只读 `export const NS` 的正则），漏改不会报错、只会让 `bind(NS)` 的类型面退化——故把它列为**同批必改项**并写进任务卡。
- `dsh-git-worktree` 没有 `LocaleNamespaceMap` 合并（其 `bind(NS)` 结果被收宽为 `(key: string) => string`），因此该包**无类型键需同步**；其一致性的唯一防线是 `checkLocales` 判定器本身。
- 跨包镜像：`dsh-git-worktree/src/client/open-in-editor-entries.ts` 的 `OPEN_IN_EDITOR_NS` 是**对方条目 id** 的本地镜像（值本就是长名），本次**值不变**，只把注释里的真源指针从「对方 `client/index.ts` 的 `OPEN_IN_EDITOR_NS`」改为「对方 `client/locales.ts` 的 `NS`」。

##### State Management

- 状态模型：每包一个字符串常量。
- 持久化与一致性：`NS` 本身不持久化；持久化的是**条目 id**（profile roster 的 `cordis.patch.yml` 与设置存储），本次不动。
- 并发策略：不适用。

**Implementation Notes**

- 校验：`node scripts/check-repo.mjs locales` 零命中 + 每包 `typecheck` 通过 + 相关 spec 的钉值断言已同步。
- 风险：见 R3、R4。

#### C4 越界消除

| 字段 | 细节 |
| --- | --- |
| Intent | 三处 client→host 相对 import 消除，两条路径按对象性质分开 |
| Requirements | 4.1–4.6 |

**Responsibilities & Constraints**

落点差异的判据是 `R-2-CM-PKG-1`：`src/shared/**` **只放两侧共用的类型与常量**，不得放组件、服务或进程侧代码。据此：

| 越界点 | 共享对象 | 性质 | 落点 | 原文件怎么改 | 谁跟着改 |
| --- | --- | --- | --- | --- | --- |
| `dsh-plugin-shared/src/client/settings-card-shell.tsx:3` | `messageOf`（`host/error-message.ts`） | **运行期函数** | 不能进 `src/shared/**` → 经**包入口**取值 | 两条相对 import 合并为 `import { fmt, messageOf } from '@heavenzhen999/dsh-plugin-shared'`（自引用），删掉 `../host/*` 两行 | 无（`src/index.ts` 的 re-export 不变；消费方不变） |
| 同上 `:4` | `fmt`（`host/text.ts`） | **运行期函数** | 同上 | 同上 | 无 |

- **为什么纯函数不能进 `src/shared/**`**：`fmt` 与 `messageOf` 是有分支的运行期逻辑；`R-2-CM-PKG-1` 的条款文本是「只放两侧共用的类型与常量」。把它们放进 `shared` 虽能过掉该条的静态判定（无 `.tsx` / 无 `react` / 无 `node:`），但违反条款语义，且会给后来者立一个「函数放 shared」的坏先例。故走入口。
- **为什么常量可以进 `src/shared/**`**：`MAX_CACHE_IDS` 是纯数值，两侧必须同值才有意义，正是 `R-2-CM-PKG-1` 说的「两侧共用的常量」。
- **为什么不把 `MAX_CACHE_IDS` 放进共享包**：它只被本包两半区使用，进共享包会给全仓增加一个无第二消费方的导出（并触发 `R-2-CM-SHARE-4` 的伴随义务），属于扩大出口面。
- **出口面不变的具体含义**：`MAX_CACHE_IDS` 从 `host/routes.ts` 的**文件级**导出消失，但该包的**包出口面**（`src/index.ts` 的 cordis 装配面）从未导出它——实测 `src/index.ts` 只导出 `name` / `inject` / `Config` / `SETTINGS_NS` / `apply`，故需求 4.4 的「对外导出面不变」成立。`protocol.ts` 新增一个常量导出属于**包内**导出（不是共享包出口），不触碰 `R-2-CM-SHARE-3`。

##### State Management

- 状态模型：`MAX_CACHE_IDS = 200`（单一定义）；`fmt` / `messageOf` 无状态。

**Implementation Notes**

- 集成：`settings-card-shell.tsx` 的自引用是**唯一可验证风险点**（见 R1）。
- 校验：`node scripts/check-repo.mjs imports` 中 `R-1-CM-TYPE-6` 归零；`grep -rn "\.\./host/" packages/*/src/client | wc -l` 为 0。
- 风险：R1。

#### C5 限制文档

| 字段 | 细节 |
| --- | --- |
| Intent | 三条改动的后果按仓库既有取值口径落文档 |
| Requirements | 3.1–3.4 |

**Responsibilities & Constraints**

后果取值口径（`docs/limits/*.md` 既有四值）：`静默失效` / `信息丢失` / `报错` / `数值回退`。逐条落点：

| 文档 | 新增/修改的行 | 后果取值 | 依据 |
| --- | --- | --- | --- |
| `docs/limits/git-worktree.md` | 依赖面新增「命名空间 = profile 条目 id」 | **静默失效** | 两值分离时 `configForms.get(NS)` 返回 `undefined` → `registerSettingsCard` 早退 → 设置卡不出现、无报错（`R-1-CL-SLOT-4` 的 fail-open） |
| 同上 | 追加一句：v0.12.0 之前落在自定命名空间 `dsh-git-worktree` 下的配置不再被读取、回落 schema 默认值 | **静默失效** | 该迁移已在 v0.12.0 发生，本行只是如实登记既有后果，**不是本次引入** |
| `docs/limits/open-in-editor.md` | 同第一条形态 | **静默失效** | 同上（`scope === undefined` → 整段注册不执行） |
| `docs/limits/plugin-shared.md` | 依赖面新增「上游官方槽名」一行：槽改名 / 删槽 | **静默失效** | `slots.inject(槽名)` 永不回调 → 消费包对应入口不出现，无报错 |

- 文档里的后果必须与实现一致（需求 3.4）：本次不改任何 `throw` / `warn` 分支，故四行都是「静默失效」，不存在「写静默、实现抛错」的冲突。

**Implementation Notes**

- 校验：`node scripts/check-repo.mjs limits` 零命中（必备节齐全）；`docs/limits/*.md` 的版本 blockquote 与包版本 lockstep 不由本 spec 触发（不改版本号）。

#### C6 使用方清单与 spec

| 字段 | 细节 |
| --- | --- |
| Intent | 新增导出必须带使用方清单与 spec（`R-2-CM-SHARE-4`） |
| Requirements | 1.5, 5.2 |

**Responsibilities & Constraints**

- 清单落在 `packages/dsh-plugin-shared/README.md` 的「功能」表 + 一段使用方清单（文件 → 槽名 → 消费包）。
- spec 落在 `packages/dsh-plugin-shared/tests/client/slot-names.spec.ts`：9 条 `expect(X_SLOT).toBe('<原文>')`，外加一条「表内 9 个值两两不同」的断言（防止将来复制粘贴写重）。该 spec 落在既有半区子目录，不需要模块首部 `@module`（`DOC-3` 只约束 `src/**`）；需要首部的是 `src/client/slot-names.ts` 本身，见 C1。

##### API Contract

| 导出 | 入口 | 消费方（文件级清单） |
| --- | --- | --- |
| `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` | `/client` | `dsh-git-worktree/src/client/index.ts`、`dsh-open-in-editor/src/client/components/menu/register.ts`、`…/menu/open-in-app-menu.tsx` |
| `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` | `/client` | `dsh-git-worktree/src/client/index.ts` |
| `SIDEBAR_FOOTER_ACTION_SLOT` | `/client` | `dsh-cost-panel/src/client/components/panels/register.ts`、`…/panels/balance-footer-card.tsx` |
| `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` | `/client` | `dsh-open-in-editor/src/client/components/workspace-menu/mount.ts`、`…/client/index.ts`（re-export） |

#### C7 不变式守卫

| 字段 | 细节 |
| --- | --- |
| Intent | 用既有测试证明语义、时机、行为未变 |
| Requirements | 6.1–6.5 |

**Responsibilities & Constraints**

- 不新增测试文件（除 C6 的钉值 spec 外），只跑既有 spec；断言内容除钉值同步外一字不改。
- 逐包 `pnpm -C packages/<pkg> test` 退出码 0，用例数不减。
- 「注册恰一次」「fail-open 返回 undefined」「disposer 归 `ctx.effect`」这三类既有断言是「时机未变」的证据源，不得删改。
- **副作用读数守卫**（需求 5.4）：收尾时跑全量 `node scripts/check-repo.mjs`（不带段名，14 段全跑），逐段与开工基线比对——`slots` / `locales` / `imports` 三段必须下降，其余十一段不得上升。`tests` 段**不受影响**：新增的 `tests/client/slot-names.spec.ts` 落在既有半区子目录里，不命中 `R-1-CM-TEST-8`（该条只判「留在 `tests/` 根 + 单半区」），故 `tests` 段的期望变化是 0，不需要任何点名豁免。

## Error Handling

### Error Strategy

本 feature 不新增运行时错误路径；错误处理集中在**改造期**的编译期与判定期失败，一律「停下报告」而非就地绕过。

### Error Categories and Responses

| 类别 | 触发 | 响应 |
| --- | --- | --- |
| 编译期（可修） | 删别名后某处 import 断链、`typeof` 类型实参不被 `PropsRuntime` 接受 | 就地修引用点；**不许**加 `as never` / `as unknown as` / 恢复别名 |
| 编译期（不可就地修） | 共享包自引用 `@heavenzhen999/dsh-plugin-shared` 在该包 `typecheck` 下 TS2307 解析不到 | 停止该链后续任务并报告（R1）；**不许**改 `R-2-CM-PKG-1`、不许新增出口、不许把函数放进 `src/shared/**` |
| 判定期 | 三段读数未归零 | 回到对应链定位；**不许**改 `check-repo.mjs` |
| 判定期（判定器盲区） | 6 条官方槽名不在 `SLOT_LITERALS`，清零无门禁证据 | 用清单类 grep 计数作证据，并把计数写进提交说明 |
| 语义漂移 | 注册数量/顺序/`locale` 座位与基线不一致 | 回滚该处改动（需求 6.3） |

### Monitoring

不适用（无运行期监控面）。改造期的观测面是 `logs/` 下的判定日志与本 worktree 的 `git diff`。

## Testing Strategy

### 单元测试

- `packages/dsh-plugin-shared`：新增 `tests/client/slot-names.spec.ts`（9 条钉值 + 9 值互异）。既有 `plugins-settings-seat.spec.ts` / `settings-card-shell.spec.tsx` 必须保持全绿——前者覆盖席位协商，后者覆盖壳的 `fmt`/`messageOf` 行为，是本链的回归网。

### 集成测试（既有 spec，作为不变式证据）

- `dsh-open-in-editor/tests/client/client-index.spec.ts`：自建菜单「恰注册一次」+ `configForms.get` 入参断言 + 早退断言 → 证明 `NS` 改名未改注册时机。
- `dsh-git-worktree/tests/client/client-index.spec.ts`：徽章与两个槽的注册断言 + 「每 id 每槽恰一次」→ 证明槽名改常量未改 `id`/`order`。
- `dsh-cost-panel/tests/client/components/panels/panels.spec.tsx` 与 `client-inject.spec.ts`：`sidebar.footer.action` 的注入断言（期望值是字面量，保留）。

### 判定（门禁）测试

- `node scripts/check-repo.mjs slots locales imports`：`slots` 与 `locales` 零命中、`imports` 段的 `R-1-CM-TYPE-6` 零命中（主判据）。`imports` 段整体允许余 1 处——那是 `spec-standard-types` 需求 8.4 登记的 `.mjs` 脚本导入例外，不是本 spec 的任务。
- `node scripts/check-repo.mjs shared limits tests` 零新增命中（副判据：出口面、限制文档必备节、测试目录归属）。新增的 `tests/client/slot-names.spec.ts` 落既有半区子目录，`tests` 段不因此变化。
- 清单类：`grep -rn` 对 9 条槽名原文在 `packages/*/src`（排除 `slot-contract.ts`）计数为 0；`grep -rn "\.\./host/" packages/*/src/client` 计数为 0。

### 非目标

- **注释面非回归门（需求 6.6）**：收尾跑 `pnpm exec oxlint … packages scripts | grep -c 'dsh(no-plan-coordinate)'` 与 `… | grep -c 'dsh(no-change-history)'`，两个数必须与本 spec 开工值**相等**（不上升）。本 spec 会改动共享包常量表的头注与若干消费点注释（C1 的「唯一来源」口径收窄、`locale.bind` 的指针改写），而这两族的归零归上游 `spec-standard-comments`；上升即说明本 spec 在注释面引入了新形态，须回滚该处。
- 不做 E2E / UI 测试（无视觉与交互变更）；不做性能测试（无热路径变更）。

## Migration Strategy

**结论：本 feature 对既有用户配置零迁移。**

理由（按读取路径逐段核对）：

1. **设置表单读取的面**：`ctx.configForms.get(入参)` 的入参必须是 **profile 条目 id**（dsh ≥ 0.1.7 的平台事实）。两个待改包**改造前就已经用条目 id 取值**——`dsh-git-worktree` 用 `SETTINGS_ENTRY_ID`、`dsh-open-in-editor` 用 `OPEN_IN_EDITOR_NS`，两者值都是 `heavenzhen999-dsh-*` 长名。本次删除的是这两个常量本身，取值改为同值的 `NS`，**入参值一字不变**。
2. **配置存储的键**：存储键由 `cordis.patch.yml` 的条目 `id` 决定，本次**不改任何 `cordis.patch.yml`**（需求 2.5）。因此 profile roster 与已存配置的键完全不变。
3. **文案注册的面**：`ctx.locale.register(NS, …)` 与槽的 `locale: NS` 都指向运行期内存中的字典表，**不落盘、不进配置**。`NS` 改名的影响面是「同一进程内以此为键的其它记录」，本次无第二方以旧短名 `bind` 这两个包（跨包镜像用的是**条目 id**，值未变）。
4. **旧短名的历史后果**：`dsh-git-worktree` 在 v0.12.0 之前确实用 `dsh-git-worktree` 作设置命名空间；该迁移早已发生（源码注释留痕：「旧插件自定命名空间 `'dsh-git-worktree'` 已失效」）。从 v0.11.x 直接升级到当前版本的用户，其配置在 v0.12.0 起就不再被读取、回落 schema 默认值——这是**既有**后果，本次只在 `docs/limits/git-worktree.md` 补登记（需求 3.2），不是新引入。

**回滚触发条件**：若 `check-repo.mjs locales` 在改造后出现新命中，或任一包的设置卡在既有 spec 中不再注册，则该包回滚到改造前并报告。

```mermaid
flowchart LR
  A["改造前"] --> B["删除第二份条目 id 常量"]
  B --> C["NS 取值改为长名"]
  C --> D["类型级座位键同批改"]
  D --> E{"locales 段零命中？"}
  E -- 是 --> F["docs/limits 补登记"]
  E -- 否 --> G["回滚该包并报告"]
  A -. "不变" .-> H["cordis.patch.yml 条目 id<br/>（配置存储键）"]
```

## Supporting References

不适用——本设计自足；实测读数与逐文件落点均已内联。

### 风险登记

| 编号 | 风险 | 影响面 | 缓解 | 停止条件 |
| --- | --- | --- | --- | --- |
| R1 | 共享包**自引用**（`import { fmt } from '@heavenzhen999/dsh-plugin-shared'`）在 `moduleResolution: bundler` + `exports` 自引用下无法解析（TS2307） | 链 C 的前两处 | 落地的**第一个动作**是跑 `pnpm -C packages/dsh-plugin-shared typecheck`；解析失败先试的**唯一**替代是「把 `fmt`/`messageOf` 的引用点改为经 `client/index.ts` 内部再导出」——但该形态等同自持副本，若也不成立则停止 | 两条都不成立 → 报告阻塞（不改 `R-2-CM-PKG-1`、不新增出口、不把函数放 `src/shared/**`） |
| R2 | 删除三个包内别名会连带改 5 个 spec 文件 | 链 A 的尾部 | 只改标识符来源，钉值期望字面量保留 | 若某 spec 的断言依赖别名标识符做「同源证明」，改为断言 `toBe('<字面量>')` 而非放弃断言 |
| R3 | `checkLocales` 只认 `export const NS = '<literal>'` 的字面量形态（`dsh-figma-mcp` 用 `ENTRY_ID` 引用即不被检测） | 判定盲区 | 本 spec 不改 `dsh-figma-mcp`（其值已合规）；在 design 显式登记该盲区，不在本 spec 扩判定器 | — |
| R4 | 6 条官方槽名不在 `SLOT_LITERALS`，改造无门禁证据 | 验收强度 | 用清单类 grep 计数并落进提交说明；不扩判定器（roadmap「不改判据」） | — |
| R5 | 共享包源码直出，改动波及全部 9 个消费包 | 时间成本 | 逐包 `typecheck` + `test`；不跑全量 `pnpm test` 作为唯一证据 | — |
