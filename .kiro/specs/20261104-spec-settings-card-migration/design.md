# 设计文档

## Overview

**Purpose**：把 8 个插件包的设置卡从「壳的旧草稿契约」迁移到已定型的实时写入契约 `{ value, commit, commitPath, commitOps, statusOf, disabled }`，交付一个全仓只有一种接线的设置卡形态。写入口按字段的**路径深度**选择：单段标量用 `commit`，非单段路径用 `commitPath`，一次交互写多处用 `commitOps`（需求 1.9）。

**Users**：插件维护者按本设计逐包执行即可；插件使用者感知到的变化是「拨动即生效、行内看得到写没写成」，不再有保存/放弃按钮。

**Impact**：迁移前 6 包共 31 处 `tsc` 错误、`pnpm check:all` 的 `typecheck` / `test` / `build` 三项长期为红。本 spec 收口后九项全绿。壳（`dsh-plugin-shared`）与样板卡（`dsh-ui-plus`）**已是基线，本 spec 不重做、不改其契约**（见 `brief.md` 第五~七节、`requirements.md` 边界上下文）。

### Goals

- 8 张卡按同一个 render prop 面接线：只解构 `value` / `commit` / `commitPath` / `commitOps` / `statusOf` / `disabled`，删掉全部 `draft` / `setDraft` / `current` 与向壳传 `buildOps` 的旧面。`buildOps` 函数可以保留，但只能**产出 op 列表供 `commitOps` 消费**，不得再自行发往宿主。
- 卡内快照订阅与三份兜底常量清零（`useSyncExternalStore` 仅剩 figma-mcp 的一处 `status` 豁免；`UNAVAILABLE_SNAPSHOT` / `makeFallbackScope` / `INITIAL_DRAFT` 零命中）。
- 文案两层化：壳 chrome 键只由 `shell-text.ts` 的 `SHELL_KEY` 自持，各包只留自定义层，键集统一为 `KEY` 常量对象形态。
- 默认值一份一个名字：`initialDraft` 直连各包 `CONFIG_DEFAULTS`，删别名常量、读值兜底与包内类型别名。
- 每个可写字段接线 `status` / `statusText`，`pnpm check:all` 九项全绿。

### Non-Goals

- 不改壳 `settings-card-shell.tsx`、`shell-text.ts`、`setting-row.tsx`、`classes.ts` 与壳 CSS（`shell-css-consistency.spec.ts` 因此天然通过）。
- 不改 `dsh-ui-plus`（只读样板）；不抽通用卡体（`open-in-editor` / `session-notification` 是编辑器形态，不是表单）。
- 不新增壳能力：路径写入通路（`commitPath` / `commitOps`）已由 `20261104-spec-shell-path-write` 交付，本 spec **只消费、不改壳**；不再往 render prop 塞 `revision` / `status` / `writable`，不加写入成功回调钩子。
- 不做写入失败自动重试、不做 `commitMany` 批量写、不改 `mutate(ops, expectedRevision)` 的并发语义、不搬运 `src/` 路径、不改 `docs/standards/`。

## Boundary Commitments

### This Spec Owns

- 6 个包 `src/client/components/settings/` 下卡体文件、`src/client/i18n/index.ts`、`src/client/index.ts` 注册点、各包 `src/shared/config.ts` 的类型面与默认值落点、各包 `tests/client/components/settings/`。
- 「消费卡如何消费实时写入契约」这一层的形态裁决，含需求 7 的六个本包特殊点的**留 / 删判据**。
- 迁移批次划分、每包可机检的收口命令，以及行为等价性论证（哪条语义删掉后由谁承接）。

### Out of Boundary

- 壳与通用文案层的一切契约与实现（含壳 CSS 类集、`SHELL_KEY` 的 5 个键）。
- `dsh-ui-plus`：既已完成，也只作参照；本 spec 不得回头改它的形态来「对齐」。
- 并发与冲突语义：`revision` 围栏已删、`mutate` 留在 `SettingsScopeFace` 上但不被壳调用——不在本 spec 重新讨论。
- 宿主平台包版本、`docs/standards/**` 条款判据、`历史计划归档`。

### Allowed Dependencies

- `@heavenzhen999/dsh-plugin-shared/client` 的既有导出：`SettingsCardShell` / `SHELL_KEY` / `SHELL_TEXT` / `registerPluginLocale` / `SettingRow` / `FieldStatus` / `SettingRowStatus` / `SettingsScopeFace` / `SettingsScopeSnapshotFace` / `SettingsPathOp` / `SettingsPathTarget` / `pluginDisplayName`。
- 发写通道的唯一入口是 render prop 的 `commit` / `commitPath` / `commitOps`；`SettingsScopeFace` 上的 `set` / `mutate` 属壳的内部实现面，**消费卡不得直接调用**（需求 1.9a）。
- 各包 `src/shared/config.ts` 的 `ConfigValues` 与 `CONFIG_DEFAULTS`；`dsh-cost-panel` 的 `settings-model.ts`；`dsh-git-worktree` 的 `switches.ts`。
- `dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx` 与 `tests/client/components/settings/ui-plus-settings-card.spec.tsx` 的 `makeScope`——**只读参照，不修改**。
- 约束：不得为本 spec 新增 shared 导出；不得让任一消费包反向依赖另一个消费包。

### Revalidation Triggers

- **契约形态变化**：`SettingsCardShellRenderCtx` 增删字段、`SettingsCardShellProps` 增删 prop、`SettingRow` 的 `status` / `statusText` 语义变化 → 6 包全部重新接线并重跑本 spec 的验收。
- **键集变化**：`SHELL_KEY` 的 5 个键增删改名 → 各包 `KEY` 对象、字典与 `rowStatusTextOf` 重验（壳 chrome 与自定义层的两层关系会变）。
- **写入口变化**：`commit` / `commitPath` / `commitOps` 任一的签名、路径展开语义或结算判据变化 → 6 包全部重验；特别是 `commitPath` 若开始拼接或截断路径，`cost-panel` 的 3 段与 `session-notification` 的 2 段会静默写错位置。
- **scope 写面变化**：`SettingsScopeFace.set` / `mutate` 的签名或返回语义变化 → 壳的 `pickWriter` 逐级回落行为重验（本 spec 不直接依赖它们）。
- **默认值落点变化**：任一包 `CONFIG_DEFAULTS` 的键集或必填性变化 → 该包 `initialDraft`、`value.<field>` 取值与类型面重验。
- **依赖方向变化**：出现「消费包 → 消费包」的引用，或消费包引用 shared 未导出符号时，本 spec 的隔离前提失效，须重新划分边界。

## Architecture

### Existing Architecture Analysis

壳（`dsh-plugin-shared`）在本次迁移前已承担四件事，消费卡只应剩下「渲染控件 + 发写」两件事：

| 职责 | 归属 | 现状 |
| --- | --- | --- |
| 快照订阅（`useSyncExternalStore`） | 壳 | **已自持**（`settings-card-shell.tsx:116` 起），消费卡不得再订阅 |
| 当前值推导（`snapshot.value ?? initialDraft`） | 壳 | **已自持**，经 render prop 的 `value` 下发 |
| 写入状态机（按字段 `pending` 计数 + `marks` 表 + `SAVED_HOLD_MS=2000`） | 壳 | **已自持**，经 `statusOf(field)` 下发 |
| 可编辑性（写入中 / 宿主文档不可写） | 壳 | **已自持**，经 `disabled` 下发 |

6 包当前处在「旧契约消费方」状态，共 4 类残留写法（各包混用）：

| 残留形态 | 出现包 | 本设计处置 |
| --- | --- | --- |
| 卡内 `useSyncExternalStore` 自订阅 | cost-panel / figma-mcp / git-worktree(经假 scope) / open-in-editor / session-notification | 删除；figma-mcp 仅保留读 `status` 的一处标量订阅（§Components 特殊点 1） |
| `UNAVAILABLE_SNAPSHOT` 兜底常量 | figma-mcp | 删除，由壳的 `value ?? initialDraft` 承接 |
| `makeFallbackScope()` 假 scope | git-worktree | 整函数与其两处调用删除；卡内改读壳传入的 `value`。`readWorktreeSwitches(scope)` 签名保留（行为侧 4 处调用依赖其三态），另抽 `value` 版纯函数供卡内复用 |
| wrapper scope 覆写 `getSnapshot` | cost-panel | **整层删除**——新壳只接 `scope` 与 `initialDraft`，不接受派生或包装后的 scope；`toShellScope` 整体删除 |

必须保持的集成点：`ctx.configForms.get(NS)` 取出的 scope 原样透传给壳；`locale: NS` 合成的 `t` 只喂壳与卡体；`metaName` / `metaVersion` 的取值口径（`pluginDisplayName(PLUGIN_NAME)` / `PLUGIN_VERSION.version`）不变。

### Architecture Pattern & Boundary Map

```mermaid
graph LR
  subgraph Host["宿主平台"]
    CF["ctx.configForms.get(NS)<br/>SettingsScopeFace"]
    LC["ctx.locale.register<br/>（经 registerPluginLocale 垫底）"]
  end
  subgraph Card["消费卡（6 包，本 spec 改动面）"]
    ENTRY["XxxSettingsCard<br/>scope 缺席 → null"]
    BODY["XxxBody<br/>渲染控件 + commit(field,next)"]
    DICT["i18n/index.ts<br/>KEY 对象 + zh/en"]
  end
  subgraph Shared["dsh-plugin-shared（基线，不改）"]
    SHELL["SettingsCardShell<br/>订阅 / value / commit / statusOf / disabled"]
    ROW["SettingRow<br/>status + statusText"]
    ST["shell-text.ts<br/>SHELL_KEY 5 键 + registerPluginLocale"]
  end
  CF -->|scope 透传| SHELL
  SHELL -->|render prop| ENTRY
  ENTRY --> BODY
  BODY -->|t(KEY.x)| DICT
  BODY -->|statusOf / statusText| ROW
  LC --> ST
  ST -->|SHELL_TEXT 垫底| DICT
```

**Architecture Integration**：

- **选定模式**：壳-消费卡两层，壳持有全部状态、消费卡退化为纯渲染 + 发写（"controlled shell" 的实时写变体）。不引入新抽象层。
- **领域/功能边界**：跨包边界只有 shared 一个；消费卡之间零引用，6 包文件面两两互斥（§Migration Strategy 据此判并行）。
- **保留的既有模式**：`scope` 缺席即 `return null` 的 fail-open；`initialDraft` 作为快照未到达时的显示值；`metaName` / `metaVersion` 卡头元信息。
- **新组件的理由**：不新增组件。`XxxBody` 子组件在各包内**已存在或多数字段卡需要**，本设计只规定它的 props 面（§Components），不新造包裹层（禁止 `<XxxEffects>` 之类，见 `brief.md` §2.3）。
- **Steering 符合度**：遵守 `AGENTS.md` 的「一包一插件、共享基建在 shared」「提交前跑 `pnpm check:all`」「spec 目录名带日期」；不触碰 `docs/standards/` 与 Figma 标准。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 前端 / CLI | React 18 + TypeScript（workspace 现状） | 8 张卡的 render prop 改造与字典类型收口 | 不引入新依赖 |
| 后端 / 服务 | 无 | — | 纯客户端改动 |
| 数据 / 存储 | 宿主 `ConfigForm`（`ctx.configForms.get(NS)`） | 读快照 / `set(field, value)` 实时写 | `set` 在 `SettingsScopeFace` 上是**可选成员**（`set?`），缺 `set()` 即按失败处理 |
| 消息 / 事件 | `scope.subscribe`（壳内消费） | 快照推送驱动 `value` 与行内状态 | 消费卡不再直接订阅 |
| 基础设施 / 运行时 | pnpm workspace、vitest、`pnpm check:all` 九项 | 逐包验收与收口门禁 | 单包 `test` 恒跑全包 |

## File Structure Plan

### Directory Structure

```
packages/<pkg>/
├── src/
│   ├── client/
│   │   ├── settings/
│   │   │   ├── <card>.tsx        # 卡体：render prop 只解构 value/commit/statusOf/disabled
│   │   │   └── ...               # 本包独有辅助（switches.ts / settings-model.ts / draft.ts）
│   │   ├── i18n/index.ts         # KEY 常量对象 + zh/en（只留自定义层）
│   │   └── index.ts              # 注册点：registerPluginLocale(locale, NS, { zh, en })
│   └── shared/config.ts          # ConfigValues 必填化 + CONFIG_DEFAULTS（唯一的默认值落点）
└── tests/client/components/settings/…       # 迁移后用例（makeScope + 同值不发写 / 行内两态）
```

> 6 包结构同构，模式只描述一次。`dsh-plugin-shared` 与 `dsh-ui-plus` 不在上图范围内。

### Modified Files

| 包 | 文件 | 改什么 |
| --- | --- | --- |
| 6 包共通 | `src/client/components/settings/<card>.tsx` | render prop 换面；删 `INITIAL_DRAFT` / 兜底常量 / 卡内订阅；`onChange` 按路径深度改 `commit` 或 `commitPath`；`checked` / `value` 改读 `value.x`；每行补 `status` / `statusText` |
| 6 包共通 | `src/client/i18n/index.ts` | 键集改 `KEY` 常量对象；删壳 chrome 键；`cardTitle` / `cardDescription` → `title` / `description` |
| 6 包共通 | `src/client/index.ts` | `ctx.locale.register(NS, { zh, en })` → `registerPluginLocale(ctx.locale, NS, { zh, en })` |
| 6 包共通 | `src/shared/config.ts` | `ConfigValues` 字段可选 → 必填；`CONFIG_DEFAULTS: Required<…>` → `ConfigValues`（判据见 §Components 类型面） |
| 6 包共通 | `tests/client/components/settings/*.spec.tsx` | `makeScope` 补 `set`；补「同值不发写」与「行内两态」用例；键集断言改 `Object.values(KEY)` |
| `dsh-cost-panel` | `settings-model.ts` | `toShellScope` **整体删除**（快照透传与 `onSaved` 包装都无从挂载）；`buildOps` 保留为 op 列表产出器，交卡体的 `commitOps`；删 `applySettingsPathOps` 依赖 |
| `dsh-git-worktree` | `settings/switches.ts` | `readWorktreeSwitches(scope)` **签名与三态口径不变**（行为侧 `client/index.ts` 4 处调用依赖）；新增 `switchesOf(value)` 纯函数，二者共用 `!== false` 判据 |

> 不新增文件、不移动路径（`20261101-spec-src-faces` 已定六面布局）。

## System Flows

一次拨动的完整路径（成功与失败合流在壳的 `marks` 表）：

```mermaid
sequenceDiagram
  participant U as 用户
  participant B as XxxBody
  participant S as SettingsCardShell
  participant SC as scope（宿主）
  participant H as ConfigForm（Host）
  U->>B: 拨动开关
  B->>S: commit('field', next)
  S->>S: 同值短路（next === snapshot.value[field] → return）
  S->>SC: set('field', next)
  SC->>H: ConfigForm.set
  alt 被接受
    H-->>SC: true
    SC-->>S: 快照推新（subscribe）
    S-->>B: value 更新 + statusOf('field') = 'saved'
    B-->>U: 行内「已更新」（role=status，2s 后清除）
  else 拒绝 / reject / 无 set()
    S-->>B: statusOf('field') = 'error'
    B-->>U: 行内「更新失败」（role=alert，留到下次改动）
  end
```

**流程层决策**：放行条件只有一条——`commit` 内部先比 `snapshot.value[field]`，同值不发写（需求 5.5）。重试策略为「无自动重试，用户再拨一次即重试」（需求 5.7）。写入期间壳把 `disabled` 置真挡住同卡后续点击，卡内不写防抖 / 队列 / 代际号（需求 5.6）。

## Requirements Traceability

| 需求 | 概要 | 设计落点 | 章节 |
| --- | --- | --- | --- |
| 1.1 | cost-panel 换面、删 `buildOps`（`:232/:233/:246`） | `cost-panel-settings-card.tsx` 卡体骨架 + 写回包装层 | Components §1.1 |
| 1.2 | figma-mcp 换面、删 `buildOps`（`:263/:275`） | `figma-mcp-settings-card.tsx` + 特殊点 1 | Components §1.2 / §特殊点 |
| 1.3 | git-worktree 换面、删 `buildOps`（`:102/:103/:125`） | `worktree-settings-card.tsx` + `switches.ts` | Components §1.3 / 特殊点 2 |
| 1.4 | open-in-editor 换面、删 `buildOps`（`:15/:28/:69/:459`） | `open-in-editor-settings-card.tsx` + 特殊点 4 | Components §1.4 / 特殊点 |
| 1.5 | session-notification 换面、删 `buildOps`（`:14/:169/:289`） | `notifications-section.tsx` | Components §1.5 |
| 1.10 | 每行接 `statusOf(field)` + `statusTextOf(t,status)` | `rowStatusTextOf` 本地私有函数 | Components §行内提示 |
| 2.1 | `useSyncExternalStore` 仅剩 figma-mcp 一处豁免 | 特殊点 1 的单值 status 订阅 | Components §特殊点 1 |
| 2.2 | `UNAVAILABLE_SNAPSHOT` / `makeFallbackScope` 零命中 | 删除表（figma-mcp/git-worktree） | Architecture §残留形态 |
| 2.3 | 渲染值只经 `value`，不再 `scope.getSnapshot()` | 特殊点 4（open-in-editor `:419`/`:478`） | Components §特殊点 4 |
| 2.4 | 快照无值时由壳回落 `initialDraft`，卡内不自造兜底 | 壳既有语义；各包 `initialDraft={CONFIG_DEFAULTS}` | Components §骨架 |
| 2.5 | 副作用 `useEffect` 写在卡体内、依赖取标量 | 卡体 effect 规约（禁包裹容器） | Components §副作用 |
| 3.1 | 各包字典不含壳 chrome 键 | `KEY` 对象只列自定义层 | Components §文案 |
| 3.2 | 不声明 `TITLE_KEY` / `DESCRIPTION_KEY`，不传 `titleKey` / `descriptionKey` | 6 包调用点逐条删除 | Components §文案 |
| 3.3 | `ctx.locale.register` → `registerPluginLocale` | 6 包注册点替换表 | Components §注册点 |
| 3.4 | `KEY` 常量对象形态，禁 `XXX_KEYS` 数组 | `git-worktree` 的 `WORKTREE_KEYS` 删除 | Components §文案 |
| 3.5 | `settings.cardTitle` / `cardDescription` → `title` / `description` | git-worktree `:22/:23` | Components §文案 |
| 3.6 | 壳以 `SHELL_KEY.title` / `description` 取键，各包同名键覆盖 | `registerPluginLocale` 的 `{ ...SHELL_TEXT, ...text }` 垫底 | Components §注册点 |
| 3.7 | `satisfies Record<XxxKey,string>`，类型不退化成 `string` | `as const` + `satisfies` 机理说明 | Components §类型推导 |
| 4.1 | `INITIAL_DRAFT` 零命中（figma-mcp） | 删除表；`initialDraft={CONFIG_DEFAULTS}` | Components §骨架 |
| 4.2 | 删读值兜底 `read[X](draft)` 与 `?? 字面量` | 字段必填化 + 直读 `value.x` | Components §类型面 |
| 4.3 | `initialDraft` 直连本包 `CONFIG_DEFAULTS`，不新造别名 | 各包 `src/shared/config.ts` 唯一落点 | Components §类型面 |
| 4.4 | 删包内类型别名（`type XxxSettings = ConfigValues`） | 直接使用 `ConfigValues` | Components §类型面 |
| 4.5 | 卡 / 行为入口 / schema 三处指向同一常量 | `CONFIG_DEFAULTS` 单一真源 | Components §类型面 |
| 5.1 | 成功显示「已更新」，`role="status"`，2s 消失 | `SettingRow.status='saved'`（壳 `SAVED_HOLD_MS`） | Error Handling |
| 5.2 | 拒绝 / 异常 / 无 `set()` 显示「更新失败」，`role="alert"`，留到下次改动 | `statusOf` 的 `error` 态 | Error Handling |
| 5.3 | `saving` / `idle` 不渲染提示 | `rowStatusTextOf` 返回 `undefined` | Components §行内提示 |
| 5.4 | 每个可写字段都接 `status` / `statusText` | 逐行接线清单 | Components §骨架 |
| 5.5 | 同值不发写、不出现「已更新」 | 壳 `commit` 内同值短路；用例断言 `setCalls.length===0` | Testing Strategy |
| 5.6 | 写入期间由壳 `disabled` 挡点击，卡内无防抖 | `disabled` 直传控件 | Components §骨架 |
| 5.7 | 失败后再拨即重试，无自动重试 | Error Handling 的「无补偿写回」 | Error Handling |
| 6.1 | 6 包各补至少一条迁移后用例 | 用例落点表（6 行） | Testing Strategy |
| 6.2 | 覆盖「同值不发写」或「行内两态」之一，`pnpm -C` 通过 | 用例矩阵 | Testing Strategy |
| 6.3 | mock scope 改带 `set` 形态（`makeScope` 为模板） | 各包本地 `makeScope` 复制 | Testing Strategy |
| 6.4 | 断言字典不含壳键、引用键用 `Object.values(KEY)` | 文案用例规约 | Testing Strategy |
| 6.5 | shared 既有 17 条不改写、语义钉点不删 | 边界：shared 零改动 | Boundary Commitments |
| 7.1 | figma-mcp 保留 `scope` 直读 `status`，不得变成第二次值订阅 | 特殊点 1（只读标量） | Components §特殊点 1 |
| 7.2 | git-worktree 删 `makeFallbackScope`，`readWorktreeSwitches` 签名与 fail-open 三态**均保持**，另增 `switchesOf(value)` | 特殊点 2（6 调用者行为等价论证） | Components §特殊点 2 |
| 7.4 | open-in-editor 删 `:406` 订阅、`:419`/`:478` 改消费 `value` | 特殊点 4 | Components §特殊点 4 |
| 7.5 | cost-panel `toShellScope` 整体删除，`buildOps` 改为供 `commitOps` 消费 | 特殊点 5（壳不接受包装 scope；`onSaved` 失去事件源） | Components §特殊点 5 |
| 8.1 | `pnpm check:all` 九项全绿、退出码 0 | 迁移批次收口命令 | Migration Strategy |
| 8.2 | `pnpm -r --no-bail typecheck` 零报错 | 全仓断链判据 | Migration Strategy |
| 8.3 | 逐包 `typecheck` / `test` 覆盖 6 包 | 逐包验收命令表 | Migration Strategy |
| 8.4 | 不再出现 `draft` / `buildOps` 不存在、`applySettingsPathOps` 无导出 | 删除表 + cost-panel 写回改写 | Components §特殊点 5 |
| 1.9 | 写入口按路径深度选择（`commit` / `commitPath` / `commitOps`） | 特殊点 5 与 §Components 写入口裁决表 | Components §写入口裁决表 |
| 1.9a | 卡内不调 `scope` 写方法、不包装 scope | 特殊点 2 / 5 / 6 的删除项 | Components §写入口裁决表 |
| 8.5 | 不新增/删改壳 CSS 类，`shell-css-consistency` 与 132 条保持通过 | 边界：壳 CSS 零改动 | Testing Strategy |
| 8.6 | `settings/` 下四符号 `rg` 零命中 | 可机检收口命令 | Migration Strategy |

## Components and Interfaces

### 统一卡体骨架（6 包逐字照此形态）

外壳组件（`XxxSettingsCard`）：

```tsx
export function XxxSettingsCard({ scope, t }: XxxSettingsCardProps): JSX.Element | null {
  // `t` 缺省回退 key 名（恒等）：直接渲染卡的单测与无 locale 的宿主都不炸。
  const translate = useCallback((key: string): string => (t === undefined ? key : t(key)), [t])
  if (scope === undefined) return null

  return (
    <SettingsCardShell<ConfigValues>
      t={translate}
      metaName={pluginDisplayName(PLUGIN_NAME)}
      metaVersion={PLUGIN_VERSION.version}
      scope={scope}
      initialDraft={CONFIG_DEFAULTS}
    >
      {({ value, commit, statusOf, disabled }) => (
        <XxxBody t={translate} value={value} commit={commit} statusOf={statusOf} disabled={disabled} />
      )}
    </SettingsCardShell>
  )
}
```

卡体组件（字段数 1–3 与 6 用**同一形状**：传 `statusOf` 函数而非单个 `status` 值）：

```tsx
function XxxBody(props: {
  t: (key: string) => string
  value: ConfigValues
  commit: (field: string, value: unknown) => void
  statusOf: (field: string) => FieldStatus
  disabled: boolean
}): JSX.Element {
  const { t, value, commit, statusOf, disabled } = props
  const row = (field: string) => ({
    status: statusOf(field),
    statusText: rowStatusTextOf(t, statusOf(field)),
  })
  return (
    <ul className={css.list}>
      <SettingRow label={t(KEY.visibleLabel)} {...row('visible')} first>
        <Switch checked={value.visible} onChange={(next) => commit('visible', next)} disabled={disabled} />
      </SettingRow>
      {/* …其余字段同形；末行加 last */}
    </ul>
  )
}
```

> **与样板的差异及理由**：`dsh-ui-plus` 只有 1 个字段，它把 `status={statusOf('enabled')}` 作为**单个值**传进 Body。本设计对 6 包统一传 **`statusOf` 函数**：1–2 字段的包传函数亦无损失。两种形态都只消费同一 render prop 面，不构成契约差异，且本 spec 不改 ui-plus 去「对齐」。

**卡体三件事（缺一不可）**：

1. **控件写回走 `commit`**：`onChange={(next) => commit('<field>', next)}`；`checked` / `value` 读 `value.<field>`；可编辑取 `disabled`。
2. **行内提示**：`status={statusOf('<field>')}` + `statusText={rowStatusTextOf(t, statusOf('<field>'))}`。
3. **副作用跟快照**（只在有副作用的卡）：`useEffect(() => sideEffect(value.<field>), [value.<field>])` 直接写在 Body 内，**禁止**为 `value` 另起包裹组件（`brief.md` §2.3）。

```tsx
// 行内状态 → 文案：每包私有的 4 行纯函数（不进 shared，避免新增导出）
function rowStatusTextOf(t: (key: string) => string, status: FieldStatus): string | undefined {
  if (status === 'saved') return t(SHELL_KEY.updated)
  if (status === 'error') return t(SHELL_KEY.updateFailed)
  return undefined
}
```

> `rowStatusTextOf` **不进 `dsh-plugin-shared`**：它依赖各包的 `t` 签名，且只有 4 行；上提会新增 shared 导出面，违反本 spec 的边界。命名统一为 `rowStatusTextOf`，以免与 figma-mcp 既有的「测试连接」文案函数重名。

### 写入口裁决表（需求 1.9 / 1.9a）

壳下发三个写入口，**选哪个由字段的路径形状决定，不是由卡的偏好决定**。壳的 `pickWriter` 按「op 数 + `op` 种类 + 路径段数」三级回落，故卡只需按形状选对入口。

| 字段形状 | 入口 | 实际到达宿主的通道（壳内部） | 出现包 |
|---|---|---|---|
| 单段标量，如 `showSessionBadge` | `commit(field, v)` | `scope.set(field, v)`（路由 1） | 7 包全部 |
| 多段路径，如 `['providers', id, field]` | `commitPath(path, v)` | `mutate(ops)` → rc.2 回落到私有 `write(op)`（路由 2/3） | `cost-panel`（3 段） |
| 多段路径，如 `[kind, 'enabled']` | `commitPath(path, v)` | 同上 | `session-notification`（2 段） |
| 一次交互写多处 | `commitOps(ops)` | 同上，一批只发一次 | `cost-panel`、`session-notification` 的整段保存 |

**关键实测事实**：rc.2（`@deepseek-ai/dsh-client-ui-settings@0.1.1-rc.2`）的 `SettingsScopeController` **没有 `mutate`**（`lib/types/client/settings-scope.d.ts:63-71` 只有 `set` / `unset` / `private write`）。故上表所有「多段」路径在 rc.2 上**实际走的是私有 `write(op)`**，它把 `path` 原样转发给宿主的 `api.settings.mutate({ ops: [op] })`（`lib/client.js:1035-1053`）。这条通路的两个已知特性必须在设计里写明：

1. **可写**：`path` 不被 `write` 改动，3 段与 2 段都能真写进嵌套字段——这是 5 个包得以迁移的前提。
2. **失败静默**：`write` 在 `catch` 与 `!response.ok` 两条失败路径上都 `recover(); return`，**resolve `undefined` 而非 reject 或 `false`**。壳的结算判据已收紧为 `accepted === true` 才算成功（`settings-card-shell.tsx:306`），故这些失败会正确显示为「更新失败」。**但宿主的具体拒绝原因不可得**（`recover` 吞掉了它），卡内不得试图区分失败类型。

**禁止形态（需求 1.9a）**：卡内直接调 `scope.set` / `scope.unset` / `scope.mutate` / `scope.write`，或包装一个 scope 交给壳。理由不是洁癖——绕过壳就没有 `marks` 记账，行内 `saved` / `error` 不会出现，需求 5 整条失效。

**豁免形态**：`figma-mcp` 读 `status`（需求 7.1）、`cost-panel` 若保留只读直读——这些是**读**，不是写，不受 1.9a 约束。

### 逐包改造面操作表（手册第五节序 + 第七节 7.5 步骤 4–8 合并）

「删」= 整体移除；「改」= 改形态；「特判」= 见下文特殊点编号。操作表内步骤号对应 `brief.md` §7.5 的 4–8 步。

| 批 | 手册序 | 包 | 卡文件（行） | 删 | 改 | 特判 |
| --- | --- | --- | --- | --- | --- | --- |
| A | 4 | `dsh-git-worktree` | `worktree-settings-card.tsx`（162） | `makeFallbackScope()`（`:73`）与两处调用（`:69`/`:100`）、`buildOps`（`:102/:103/:125`）、`titleKey`/`descriptionKey`（`:119/:120`） | `readWorktreeSwitches(scope)` 签名保留（行为侧 4 处依赖）+ 新增 `switchesOf(value)` 供卡内；`WORKTREE_KEYS` 数组 → `KEY` 对象；`cardTitle`/`cardDescription` → `title`/`description`（`i18n:22/23`）；`registerPluginLocale`（`index.ts:195`） | 2 |
| A | 1 | `dsh-figma-mcp` | `figma-mcp-settings-card.tsx`（282） | `INITIAL_DRAFT`（`:73`）、`UNAVAILABLE_SNAPSHOT`（`:76`）、`:259` 值订阅、`buildOps`（`:263/:275`） | 保留一处 status 标量订阅；`statusTextOf` 改名 `bridgeStatusTextOf`；`KEY` 对象；`registerPluginLocale`（`index.ts:61`） | 1 |
| B | 3 | `dsh-cost-panel` | `cost-panel-settings-card.tsx`（253）+ `settings-model.ts` | `:212` 订阅、`applySettingsPathOps` 导入与降级分支、`toShellScope`、`onSaved`/`savedAt` 三件套 | `buildOps` 改为供 `commitOps` 消费；深路径走 `commitPath`；`KEY` 对象；`registerPluginLocale`（`index.ts:97`） | 5 |
| C | **补** | `dsh-session-notification` | `notifications-section.tsx`（409） | `buildOps`（`:14/:169/:289`）、卡内订阅、`titleKey`/`descriptionKey`（`:283/:284`） | render prop 换面；行内两态；`KEY` 对象；`registerPluginLocale`（`index.ts:244`） | — |
| C | 7 | `dsh-open-in-editor` | `open-in-editor-settings-card.tsx`（632） | `:406` 订阅、`buildOps`（`:15/:28/:69/:459`）、裸读 `:419`/`:478` | 渲染值统一取 `value`；`titleKey`/`descriptionKey`（`:453/:454`）；`registerPluginLocale`（`index.ts:161`） | 4 |

> **手册第五节的表只列了 7 个包，漏了 `dsh-session-notification`**（需求 1.5 明确在范围内）。本设计补为第 8 个包，放在批 C：它的 `notifications-section.tsx` 是 409 行的编辑器形态（音效 / 音量 / 事件行），风险与 open-in-editor 同档。

### 文案两层化：落点与类型推导

**层职责（不重叠）**：

| 层 | 维护方 | 内容 | 本 spec 动作 |
| --- | --- | --- | --- |
| 通用层 | `dsh-plugin-shared/src/client/i18n/shell-text.ts` | `SHELL_KEY` 5 键（`title` / `description` / `updated` / `updateFailed` / `loading`）+ `SHELL_TEXT_ZH/EN` + `registerPluginLocale` | **不动**（已是基线） |
| 自定义层 | 各包 `src/client/i18n/index.ts` | 本包字段文案；`settings.title` / `settings.description` 的**真实文案**（覆盖通用层的「插件设置」占位） | 收缩键集、改 `KEY` 对象 |

**键集形态（需求 3.4）**：

```ts
export const KEY = {
  title: 'settings.title',            // 覆盖通用层兜底值（必须写，否则 9 张卡卡头一模一样）
  description: 'settings.description',
  enabledLabel: 'settings.enabledLabel',
} as const

export type XxxKey = (typeof KEY)[keyof typeof KEY]

export const zh = {
  [KEY.title]: '…',
  [KEY.description]: '…',
  [KEY.enabledLabel]: '…',
} satisfies Record<XxxKey, string>
```

- 删 `XXX_KEYS = [...] as const` 数组（`git-worktree` 的 `WORKTREE_KEYS`、其余包同形态数组）：数组除推导类型外零运行时用途，且键名要在「数组 + zh + en」写三遍。
- 键的字面量只写一遍：`zh` / `en` 用 `[KEY.x]`，组件内写 `t(KEY.x)`。

**类型为什么不退化成 `string`（需求 3.7）**：`as const` 使 `KEY` 的每个值成为字面量类型，`(typeof KEY)[keyof typeof KEY]` 因此是**字面量联合**而非 `string`；`satisfies Record<XxxKey, string>` 只在赋值处做兼容性检查、不回写变量类型，故 `zh` / `en` 的推断键集仍是那三个字面量。三条纪律不得违反：

1. 用 `satisfies`，**不得**写成类型注解 `const zh: Record<XxxKey, string> = …`（注解会把推断替换成索引签名）；
2. `record` 键用 `[KEY.x]` 计算属性，**不得**写裸字面量（裸字面量失去「键名来自唯一真源」的约束，但仍有 `satisfies` 兜缺键）；
3. `KEY` 的类型参数取 `(typeof KEY)[keyof typeof KEY]`，**不得**写 `keyof typeof KEY`（后者是 `'title' | 'description' | …` 属性名，与键值不是一回事）。

**注册点替换（需求 3.3 / 3.6）**：

| 包 | 注册点 | 改法 |
| --- | --- | --- |
| `dsh-cost-panel` | `src/client/index.ts:97` | `registerPluginLocale(ctx.locale, NS, { zh, en })` |
| `dsh-figma-mcp` | `src/client/index.ts:61`（另 `:10` / `:41` 为注释，一并改口径） | 同上 |
| `dsh-git-worktree` | `src/client/index.ts:195` | 同上 |
| `dsh-open-in-editor` | `src/client/index.ts:161` | 同上 |
| `dsh-session-notification` | `src/client/index.ts:244` | 同上 |

`registerPluginLocale(locale, ns, text)` 内部做 `{ ...SHELL_TEXT_ZH, ...text.zh }`——**通用层垫底、本包覆盖**；因此各包的 `settings.title` / `settings.description` 只要写进自己字典就能覆盖占位值，没写则落通用层兜底。

**旧键改名清单（需求 3.5）**：`dsh-git-worktree/src/client/i18n/index.ts:22`/`:23` 的 `settings.cardTitle` / `settings.cardDescription` → `settings.title` / `settings.description`。改名后须同步 `t()` 调用点与测试断言；`rg -n "cardTitle|cardDescription" packages/*/src` 应零命中。

### 类型面收敛：`ConfigValues` 必填化（需求 4.2 / 4.4 的落地前提）

需求 4.2 要求控件「直接读壳传入的 `value.<field>`，不得再出现 `?? <字面量>`」。若配置字段仍为可选（`visible?: boolean`），删兜底后 `checked={value.visible}` 在 `tsc` 阶段即报「`boolean | undefined` 不能赋给 `boolean`」。故**类型面收敛是本需求的先行动作**，照 `brief.md` §3.1 的 ui-plus 先例执行：

| 包 | 现状 | 改法 |
| --- | --- | --- |
| `dsh-figma-mcp` | `CONFIG_DEFAULTS: Required<ConfigValues>` | 同上：可选字段收必填，去掉 `Required<>` |
| `dsh-session-notification` | `ConfigValues` 与 `Stored*` 两套均可选 | 卡内消费的 `ConfigValues` 收必填；`Stored*`（宿主存储面）**保持可选**——它描述「用户没写过的字段」，与「schema 已补默认值之后的形状」不是同一层 |
| 其余 5 包 | 多为必填 | 逐个核对 `rg -n '\?: ' packages/<pkg>/src/shared/config.ts`，按同一判据处理 |

判据（三条同时成立才收必填）：① 该字段有 `CONFIG_DEFAULTS` 默认值；② 宿主 schema 侧挂了 `.default(CONFIG_DEFAULTS.x)`；③ 卡内不再需要区分「未写入」与「值为假」。任一不成立则保留可选、并把兜底集中到 `initialDraft`（`value` 已由壳回落，故卡内仍可直读）。

**默认值唯一真源（需求 4.1 / 4.3 / 4.5）**：

- 删 `INITIAL_DRAFT`（`figma-mcp:73` 的 `= { ...CONFIG_DEFAULTS }` 别名）；`initialDraft={CONFIG_DEFAULTS}` 直接引用。
- 删包内类型别名（`type XxxSettings = ConfigValues` 一类），一律用 `ConfigValues`；`rg -n "type \w+Settings = ConfigValues" packages/*/src` 应零命中。
- 卡 / 行为入口 / schema 三处引用同一默认值时必须指向同一常量，不得出现第三份字面量。

### 五个「本包特殊」点的留删判据

**总判据**：只保留「本包业务判断或本包副作用」，删除「对当前值的第二次订阅」与「为绕过旧契约而造的中间层」。

#### 特殊点 1 — `dsh-figma-mcp`：保留 `scope` 直读 `status`（需求 7.1 / 2.1）

- **留**：「测试连接」状态行判定 `status !== 'ready'` 所需的 status 读取。**删**：`UNAVAILABLE_SNAPSHOT`（`:76`）、`INITIAL_DRAFT`（`:73`）、`:259` 的值订阅与 `:262` 的 `current` 推导。**行为**：不变：状态行仍三段式；卡体值改由壳的 `value` 提供

做法：**只订阅标量 `status`，不订阅 `value`**，从形态上杜绝「第二次值订阅」：

```tsx
const subscribeStatus = useCallback((listener: () => void) => scope.subscribe(listener), [scope])
const readStatus = useCallback(() => (scope === undefined ? 'unavailable' : scope.getSnapshot().status), [scope])
const status = useSyncExternalStore(subscribeStatus, readStatus)   // 只取 status 标量
```

`readStatus` 必须用 `useCallback`（`useSyncExternalStore` 要求 `getSnapshot` 引用稳定，否则每帧新值触发重渲染）。**注释写明豁免理由**并计入需求 2.1 的唯一豁免点。

**命名冲突处置**：该文件 `:119` 已有 `statusTextOf(t, status: BridgeStatusSnapshot | null)`（「测试连接」文案）。迁移前先把它改名为 `bridgeStatusTextOf` 并同步 `:237` 调用点，再接新增的 `rowStatusTextOf(t, FieldStatus)`——否则两个 `statusTextOf` 语义不同却同名，是最容易埋错的地方。

#### 特殊点 2 — `dsh-git-worktree`：删 `makeFallbackScope`，`readWorktreeSwitches` 签名保留（需求 7.2）

**先说清为什么不能改签名**：`readWorktreeSwitches` 有 6 个调用者，其中 4 个在**行为侧** `src/client/index.ts:377 / :504 / :535 / :579`，手里只有 `{ scope }`、没有 `value`。改成吃 `value` 需要调用方先自己取快照——那正是它内部 `snapshot.status === 'ready'` 判定在做的事，等于把 fail-open 三态（scope 缺席 / 非 ready → 全开，`switches.ts:23-33`）拆散到 4 处调用点。

- **留**：`readWorktreeSwitches(scope)` 的签名、`SettingsSnapshotRead` 读面接口、三态口径。**唯一真判据**：仅显式 `false` 才关（`!== false`），不得写成 `=== true`。
- **删**：`worktree-settings-card.tsx` 的 `makeFallbackScope()` 整函数（`:73`）与其两处调用（`:69` / `:100`）。
- **增**：`switchesOf(value)` 纯函数，接受壳下发的 `value`，与 `readWorktreeSwitches` 共用同一套 `!== false` 判据。

```ts
// switches.ts：三态读面（行为侧）与纯值读面（卡内）并存，判据只有一处
function project(value: Partial<Record<keyof WorktreeSwitches, unknown>> | undefined): WorktreeSwitches {
  return {
    showSessionBadge: value?.showSessionBadge !== false,
    showForkEntries: value?.showForkEntries !== false,
    showArmingPanel: value?.showArmingPanel !== false,
    showWorkspaceMenuRow: value?.showWorkspaceMenuRow !== false,
  }
}

/** 行为侧：scope 缺席 / 非 ready → 全开（fail-open 三态保持）。 */
export function readWorktreeSwitches(scope: SettingsSnapshotRead | undefined): WorktreeSwitches {
  if (scope === undefined) return { ...WORKTREE_SWITCH_DEFAULTS }
  const snapshot = scope.getSnapshot()
  return project(snapshot.status === 'ready' ? (snapshot.value as Partial<WorktreeSwitches> | undefined) : undefined)
}

/** 卡内：壳已经做好「未就绪回落 initialDraft」，此处只做值投影。 */
export function switchesOf(value: WorktreeSwitches): WorktreeSwitches {
  return project(value)
}
```

- **行为**：卡内等价（壳的 `value ?? initialDraft` 已承接三态中的「未就绪」分支）；行为侧逐字不变。

#### 特殊点 4 — `dsh-open-in-editor`：`:419` / `:478` 两处裸读改消费 `value`（需求 7.4 / 2.3）

- **留**：卡体全部编辑器形态逻辑（工作区菜单项、打开方式选择等）；`metaName` / `metaVersion` 口径。**删**：`:406` 的 `readScopeSnapshot` + `:407` 的 `useSyncExternalStore`；`:419` 的 `const current = scope.getSnapshot().value ?? {}`；`:478` 的 `scope.getSnapshot().value?.workspaceMenuItems ?? EMPTY_ITEMS`。**改**：两处裸读改为消费壳传入的 `value`（`value.workspaceMenuItems`），渲染值来源唯一。**行为**：等价且更正确：原 `?? {}` 表示「无值就当空配置」，迁移后由 `initialDraft = CONFIG_DEFAULTS` 充当「无值」的显示值

**前提**：`initialDraft` 必须指向本包 `CONFIG_DEFAULTS`（不得传 `{}`）。若原 `?? {}` 的语义（空对象 → 各界读 `undefined`）与 `CONFIG_DEFAULTS` 不同，须在实现期逐处核对：`EMPTY_ITEMS` 这类空集合常量改为由 `CONFIG_DEFAULTS.workspaceMenuItems` 提供。风险最高的包（632 行），批 C 单独做。

#### 特殊点 5 — `dsh-cost-panel`：`toShellScope` 整体删除，深路径走 `commitPath` / `commitOps`（需求 7.5 / 1.9 / 8.4）

**两件事必须一起解决，否则会做出一个「看起来迁移了、其实写不进去」的卡。**

**其一，包装 scope 无处挂载。** 新壳 `settings-card-shell.tsx:220-226` 直接读 `snapshot.value ?? initialDraft` 与 `scope.subscribe`，render prop 只下发 `value`，**不接受派生或包装后的 scope**。`toShellScope` 返回的 `{ getSnapshot, subscribe, mutate }` 因此没有任何入口——它的 `mutate` 分支在实时写入下从未被调用过（这句话在旧设计里就写错了：旧设计以为「壳会调 `mutate`」，实际壳只调 `set`，所以 `onSaved` 早已失效）。

**其二，`onSaved` 失去事件源。** `onSaved` 唯一职责是清 `apiKey` 暂存与阈值文本中间态（`cost-panel-settings-card.tsx:126-131`）。新壳不暴露「写成功」事件：`statusOf` 的 `saved` 在 `SAVED_HOLD_MS`（2000ms）后回 `idle`，同一行连续失败会把中间态吞掉，无法作为事件源。

- **删**：`toShellScope` 整函数、`:212` 的 `useSyncExternalStore` 值订阅、`applySettingsPathOps` 导入与降级分支、`savedAt` / `setSavedAt` / `onSaved` 三件套。
- **改**：`settings-model.ts` 的 `buildOps` 保留，但只产出 op 列表；卡体把它交给 `commitOps`，不自行发往宿主。`apiKey` 在实时写入下改为**逐字符原文直写**——不再有跨渲染的暂存草稿，故清理对象本身消失。阈值文本中间态改为**输入框失焦时提交**，不依赖写回回调。
- **写入口**：`providers.<id>.<field>` 是 3 段，必须走 `commitPath(['providers', id, field], v)`；一次保存多个 provider 字段时用 `commitOps`（op 列表由 `buildOps` 产出）。

```tsx
// settings-model.ts：只产出 op 列表，不再发写
export function buildProviderOps(base: CostPanelSettings, draft: CostPanelDraft): readonly SettingsPathOp[] {
  // 逐 provider 逐字段 diff，产出 { op: 'set' | 'unset', path: ['providers', id, field], value? }
}

// 卡体：整批交 commitOps，壳统一记账、逐路径给行内状态
const { value, commitPath, commitOps, statusOf, disabled } = shot

// 单字段：3 段深路径
<Input value={value.providers[id].warnThreshold} disabled={disabled}
       onBlur={(e) => commitPath(['providers', id, 'warnThreshold'], e.target.value)} />
```

- **行为**：写回语义**加强**——旧线 `applySettingsPathOps` 对深路径显式失败（`path.join('.')` 会写成顶层伪字段、整节点替换会静默删掉 schema 声明的 secret `apiKey`），新线经壳的 `commitPath` 走 `mutate` / 私有 `write` 真能写进嵌套字段。

## Data Models

本 spec **不新增数据模型、不改存储结构**。只涉及两处类型面收敛（详见 §Components 类型面）：

| 模型 | 变化 | 归属 |
| --- | --- | --- |
| `FieldStatus` = `'idle' \| 'saving' \| 'saved' \| 'error'` | 不变，消费方从「壳导出」改为「卡内接线」 | shared（只读） |
| `ConfigValues`（各包） | 可选字段 → 必填（figma-mcp 若干个、session-notification 的消费面） | 各包 `src/shared/config.ts` |
| `CONFIG_DEFAULTS` | `Required<ConfigValues>` → `ConfigValues` | 同上 |

不变量：任一字段在「卡体显示值 / schema 默认值 / 行为入口读值」三处的类型与默认值必须来自同一 `ConfigValues` / `CONFIG_DEFAULTS`（需求 4.5）。

## Error Handling

### Error Strategy

写入失败**不重试、不回滚到本地缓存**：宿主 `ConfigForm.recover()` 已把该字段恢复成服务端真值，界面靠壳下一次快照推送自动归位；本次失败只在行内留痕（需求 5.7）。

| 场景 | 判定处 | 用户可见结果 | 恢复 |
| --- | --- | --- | --- |
| 写入成功 | 壳 `commit` 的 settle | 行内「已更新」（`role="status"`），2s 后自动消失 | — |
| Host 拒绝（`false`） | 壳显式判 `=== false` | 行内「更新失败」（`role="alert"`），留到该行下次改动 | 用户再拨一次 |
| 写口抛错 / reject | 壳的 settle 异常分支 | 同上 | 同上 |
| 缺 `set()`（`SettingsScopeFace.set` 是可选成员） | 壳与 `toWriteScope` 各自判定 | 同上 | 同上；cost-panel 包装层额外要求 `typeof scope.set === 'function'` |
| 写入进行中 | 壳 `disabled` | 同卡控件整体禁用，行内静默（`saving` 不渲染提示） | 写结束后自动解除 |
| 迁移期编译错误 | `tsc` | 构建失败，属预期中间态 | 按批次逐包推进，批内不回退 |

### Monitoring

无新增监控。可机检信号即门禁：`pnpm check:all` 九项、`pnpm -r --no-bail typecheck`、§Migration Strategy 的四符号 `rg` 零命中。

## Testing Strategy

### 用例落点与内容（需求 6.1–6.4）

| 包 | 用例文件 | 必补断言 |
| --- | --- | --- |
| `dsh-cost-panel` | `tests/client/components/settings/settings.spec.tsx` | 拨到同值不发写；`toWriteScope` 的 `set` 成功后触发 `onSaved` |
| `dsh-figma-mcp` | `tests/client/components/settings/figma-mcp-settings-card.spec.tsx` | 行内 `saved` / `error` 两态；status 豁免订阅不引起值重渲染 |
| `dsh-git-worktree` | `tests/client/components/settings/settings-register.spec.tsx` | `switchesOf(value)` 的「仅显式 false 才关」；`readWorktreeSwitches(scope)` 三态（缺席 / 非 ready → 全开）不回归 |
| `dsh-open-in-editor` | `tests/client/components/settings/settings-card.spec.tsx` | 渲染值取自 `value`（改 scope 快照后不重渲染，改 `value` 后重渲染） |
| `dsh-session-notification` | `tests/client/components/settings/settings.spec.tsx` | 同值不发写；行内两态 |

### mock scope 模板（需求 6.3）

照 `dsh-ui-plus/tests/client/components/settings/ui-plus-settings-card.spec.tsx:41` 的 `makeScope(initial, onSet)` 复制到各包测试文件内（**不抽到 shared**——shared 不在改动面）：

- `getSnapshot` / `subscribe` 保持引用稳定；内部持 `snapshot` 与 `listeners`；
- 新增 `set: (field, value) => { setCalls.push({ field, value }); return onSet(field, value) }`；
- 暴露 `setCalls` 供断言「同值不发写」（`setCalls.length === 0`）；
- 不得再断言 `buildOps` / `save` / `draft`（已不存在）。

文案断言（需求 6.4）：`Object.values(KEY)` 取键集；断言本包 `zh` / `en` 不含 `SHELL_KEY` 的任一值；断言 `SHELL_TEXT_ZH['settings.updated']` 等由通用层提供。

### 壳侧约束（需求 8.5）

`dsh-plugin-shared/tests/client/components/settings/shell-css-consistency.spec.ts` 要求壳 CSS 顶层类名集与 `classes.ts` 导出键集**双向一致**。本 spec 不动壳 CSS 与 `classes.ts`，该用例天然保持通过；各包若需新增样式，只能落在**本包自己的** `.module.css`，命名不得与壳的类名撞车。

### 门禁

逐包 `typecheck` + `test`；批末 `pnpm -r --no-bail typecheck`；收口 `pnpm check:all` 九项。命令一律 `<cmd> > /tmp/<name>.log 2>&1; echo RC=$?; tail -n 30 /tmp/<name>.log`。

## Migration Strategy

### 并行可行性判定

6 包的改动面**两两互斥**：各包只改自己的 `src/client/components/settings/**`、`src/client/i18n/index.ts`、`src/client/index.ts`、`src/shared/config.ts`、`tests/client/components/settings/**`；`dsh-plugin-shared` 与 `dsh-ui-plus` 零改动，消费包之间零引用 → **无共享写点，可全并行**。批次划分只受「评审与验证的排队成本」约束，不受文件冲突约束。

| 批 | 包 | 文件面 | 依据 |
| --- | --- | --- | --- |
| A（2 包并行） | git-worktree / figma-mcp | 各包 settings/ + i18n/ + index.ts + tests/ | 1–3 字段、直抄样板；figma-mcp 含唯一 status 豁免，紧接样板最容易对照 |
| B（2 包并行） | cost-panel | 同上，另加 cost-panel 的 `src/shared/config.ts`、cost-panel 的 `settings-model.ts` | 多字段与包装层/类型面收敛，彼此无交集 |
| C（2 包并行） | session-notification / open-in-editor | 各包 settings/ + i18n/ + index.ts + tests/ | 编辑器形态、409 / 632 行，风险最高，最后做且批内只并行 2 |

> `dsh-cost-panel` 与 `dsh-open-in-editor` 都读 `scope.getSnapshot()`，但分属两个批、两个文件面，**不构成冲突**，只是同一类形态要按同一判据处理（特殊点 4 / 5）。

### 每包的完成判据（可机检，需求 8.3 / 8.6）

```bash
pnpm -C packages/<pkg> typecheck > /tmp/tc.log 2>&1; echo RC=$?; tail -n 20 /tmp/tc.log
pnpm -C packages/<pkg> test      > /tmp/ts.log 2>&1; echo RC=$?; tail -n 20 /tmp/ts.log
rg -n "INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|toShellScope" packages/<pkg>/src/ ; echo "rg-rc=$?"
rg -n "scope\.(set|unset|mutate|write)\(" packages/<pkg>/src/client/components/settings/ ; echo "write-rc=$?"
```

四符号 `rg` 必须零命中（`rg` 退出码 1 即零命中；`figma-mcp` 的 status 豁免不在四符号之列）。

### 批次收口与回退

| 检查点 | 判据 | 失败处置 |
| --- | --- | --- |
| 批 A 末 | 三包 `typecheck` + `test` 绿；`pnpm -r --no-bail typecheck` 报错数下降 | 单包回退到该包上一提交，其余两包保留（文件面互斥，可独立回退） |
| 批 B 末 | 同上，另加 cost-panel 包装层用例绿 | 同上；类型面收敛若引发跨包错误，先查 `pnpm -r` 输出定位是本包还是 shared 契约 |
| 批 C 末 | 同上 | open-in-editor 的 `initialDraft` 语义若与原 `?? {}` 不等价，只回退该包 |
| 收口 | `pnpm check:all` 九项全绿、退出码 0；`pnpm -r --no-bail typecheck` 零报错 | 按失败项定位到批，不整批回退 |

**回退单元 = 单个包的一次提交**。禁止回退 `dsh-plugin-shared` 或 `dsh-ui-plus` 的既有成果（那是本 spec 的基线，不是改动面）。

### 风险评估

| 风险 | 触发条件 | 缓解 |
| --- | --- | --- |
| cost-panel 写回绕过壳 | 卡内直接调 `scope` 写方法或保留包装 scope | 边界判据：写入口只有 `commit`/`commitPath`/`commitOps`；`rg 'scope\.(set|unset|mutate|write)'` 应为零（特殊点 5、需求 1.9a） |
| 类型面必填化引发其它包的连带错误 | `pnpm -r typecheck` 报无关包错误 | 说明该字段被跨包消费，需检查是否有 `docs/limits/<pkg>.md` 登记的共享面；本 spec 不改共享契约，改回可选并把兜底集中到 `initialDraft` |
| figma-mcp 两个 `statusTextOf` 混用 | 命名未先改 | 迁移第一步就改名 `bridgeStatusTextOf`（特殊点 1） |
| 深路径写入需求复现 | 未来出现嵌套配置键 | `applySettingsPathOps` 已删，届时按新需求给壳加能力，不在本 spec 复活降级分支 |
