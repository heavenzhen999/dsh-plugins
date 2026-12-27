# 设计文档 —— 设置卡路径写入通路

## Overview

**Purpose**：给 `dsh-plugin-shared` 的 `SettingsCardShell` 补一条**路径写入通路**，使设置卡在实时写入形态下能写回任意深度的配置路径（`set` / `unset` 两种 op），让 8 个消费包中 5 个包的非标量字段第一次可被表达。

**Users**：消费卡作者（`20261104-spec-settings-card-migration` 执行者）经 render prop 拿到新入口；最终用户看到的仍是同一套行内反馈（`已更新` / `更新失败`），交互语义零变化。

**Impact**：发写通道从「只能 `set(field)` 单段」扩为「单段走 `set`、深路径走 `mutate(ops)`」。同值判据、连点计数、行内两态、全卡禁用一律不动 —— 本 spec 只换**发写管道**，不换**状态机**。

### Goals
- 露出 `commitPath(path, value)` 与 `commitOps(ops)`，支持 N ≥ 1 段路径与 `set` / `unset` 两种 op。
- 单段 `commit(field, value)` 的调用形态、类型、发写管道（`scope.set`）与结算语义逐字不变。
- 记账键按路径确定化：同根字段下不同子路径互不覆盖；`statusOf('x')` ≡ `statusOf(['x'])`。
- 既有 17 条用例、CSS 类名集、`classes.ts` 导出面、`SettingsPathOp` 字段语义一处不改。
- 宿主能力不全（无 `mutate` / 无 `set`）一律落 `error`，不静默、不假装成功。

### Non-Goals
- 不迁移任何消费卡：5 包接线、默认值归并、文案收缩属迁移 spec；不编辑任何 `packages/dsh-{cost-panel,...}/src/**`。
- 不引入 optimistic 本地镜像：`value` 仍 100% 由快照驱动（需求 4.6）。
- 不实现数组元素级 op：数组整体替换即够（需求 6.4）。
- 不承担「输入中的非法文本」中间态：归卡体本地状态（需求 6.5）。
- 不改宿主 `ui-settings`，不新增 revision 管理，不新增日志/遥测面。

## Boundary Commitments

### This Spec Owns
- `SettingsCardShellRenderCtx`（`settings-card-shell.tsx:60-72`）写入面的最终签名与语义：`commit` / `commitPath` / `commitOps` / `statusOf`。
- `SettingsPathOp`（`:25-29`）的既有字段语义；`SettingsScopeFace`（`:48-54`）成员的必选/可选性。
- 壳内记账结构（`marks` / `pendingRef` / `timersRef`）的**键函数**与结算规则。
- 路径写在宿主能力不全时的降级与失败姿态（缺成员 / 返回 `false` / reject）。

### Out of Boundary
- 5 包的接线、`buildOps` / `draft` 删改、默认值归并、chrome 文案收缩。
- 壳的 CSS 类名集与 `components/classes.ts` 导出面；`shell-css-consistency.spec.ts:107` / `:129` 的判据不得被触碰。
- `value` 的乐观更新、revision fence 取值、Host 拒绝后的重读恢复 —— 全在宿主 `ConfigFormController`。
- `unset` 的业务语义（宿主已定义为「重新继承组合层」），壳只原样传达。

### Allowed Dependencies
- 宿主写入契约 `mutate(ops, expectedRevision?): Promise<boolean>` 与 `set(field, value): Promise<boolean>`（`config-form-types.ts:48-68`）。
- 事实锚点：宿主 `set` 内部即 `mutate([{ op: 'set', path: [field], value }])`（`config-form.ts:114-115`）—— 单段两条通道语义全等，不存在两套写语义。
- `ConfigFormSnapshot` 的 `status` / `revision` / `writable` / `value`；`SHELL_KEY` / `SHELL_TEXT`；`settings-card-shell.module.css`。
- 约束：壳维持本地最小类型面，不 import 平台 `JsonValue` / `SettingsPathOpView`（`:24` 的既有约定）。

### Revalidation Triggers
- 宿主 `mutate` 返回类型离开 `Promise<boolean|void>`，或 `set` 不再是 `mutate` 的语法糖。
- 宿主把 `set` 的 `field` 契约放宽为可接受多段路径 —— 则「长度 1 走 `set`、≥2 走 `mutate`」可合并，D2 需重估。
- `SettingsPathOp.path` 形态变化，或宿主 `mutate` 开始接受元素级数组 op。
- 出现「一批 op 必须逐条取得宿主应答」的需求（当前 `mutate` 是原子批，不提供逐条应答）。

## Architecture

### Existing Architecture Analysis
- 壳是**受控壳**：`value` 来自 `useSyncExternalStore` 快照（`:118-122`），写经 render prop 回宿主，壳不持副本。
- 状态机三件套已成型且不动：`pendingRef`（按键在飞计数）、`marks`（按键最终态）、`timersRef`（按键定时器）+ `SAVED_HOLD_MS = 2000`（`:108`）+ `liveRef` 卸载闸（`:136-143`）；`mark`（`:146-161`）负责覆盖同名定时器与卸载后拒发。
- 既有唯一发写点 `commit`（`:164-199`），`const writer = scope.set`（`:182`）为单通道，`writer === undefined → settle(false)`（`:183-186`）。
- 被偿还的技术债：`:46-47` 自述「各包现存配置键全是标量」已被 `package-survey.md:432` 证伪（5/8 包有非标量字段）。
- 必须保持的集成点：`disabled = inFlight || snapshot.writable === false`（`:203-205`）按 `marks` 派生，键函数改变后仍成立。

### Architecture Pattern & Boundary Map

选定 **单结算核 + 双管道分流**：三条对外入口归一到唯一内部核 `runOps(ops)`，核内完成同值过滤 → 唯一路径去重 → pending 记账 → 管道选择 → 统一结算。

**Architecture Integration**：领域边界 —— 壳只负责「把 ops 发出去并记账」，路径合法性 / schema 校验 / revision fence 全归宿主；保留的既有模式 —— 按键 `pending` 计数、`marks` 最终态、`SAVED_HOLD_MS` 定时回收、`liveRef` 卸载闸（`:146-180` 语义原样保留）；**不新增组件**，只在既有文件内加 2 个模块级纯函数（`pathKey` / `leafOf`）与 1 个核（`runOps`）；Steering 符合度 —— 单包变更、不改 CSS 面、无破坏性导出变更、不 import 平台类型。

### Technology Stack

| 分层 | 选择 | 在本功能中的角色 | 备注 |
|---|---|---|---|
| 前端 | React 18 + `useSyncExternalStore` | 壳订阅与渲染 | 既有，不改 |
| 类型 | TypeScript strict（禁 `any`） | 契约面 | 新增类型全部具象 |
| 服务 / 数据 | 宿主 `ui-settings` `ConfigForm` | 写管道与快照真源 | `set` = `mutate` 糖 |
| 消息 / 事件 | 快照 `subscribe` | 状态回流 | 壳不新增事件 |
| 基础设施 | pnpm workspace + vitest(jsdom) | 单包门禁 | 不触 `apps/web` |

## File Structure Plan

本 spec 只改 `dsh-plugin-shared` 一个包。

### Directory Structure

```
packages/dsh-plugin-shared/
├── src/client/
│   ├── settings/settings-card-shell.tsx         # 改：commitPath / commitOps / runOps / pathKey / leafOf，statusOf 泛化
│   ├── settings/settings-card-shell.module.css  # 不改：类名集不动（需求 5.2）
│   ├── components/classes.ts                    # 不改：导出面 12 名逐字保留（需求 5.2）
│   └── index.ts                                 # 改：只增 type SettingsPathTarget 一行（需求 5.4 禁删改、不禁新增）
└── tests/client/components/settings/
    ├── settings-card-shell.spec.tsx             # 不改：17 条一行不动（需求 5.1）
    └── settings-card-shell-path.spec.tsx        # 新增：路径写覆盖（唯一新增文件）
```

### Modified Files
- `src/client/components/settings/settings-card-shell.tsx` —— 唯一实质改动文件，五个改点：
  1. `SettingsCardShellRenderCtx`（`:60-72`）增 `commitPath` / `commitOps`，`statusOf` 参数泛化为 `SettingsPathTarget`。
  2. 新增模块级纯函数 `pathKey` / `normalizeTarget` / `leafOf`（位于 `SAVED_HOLD_MS` 之后、组件之前）。
  3. `commit`（`:164-199`）签名与行为不变，函数体收窄为「包装成 1 条单段 `set` op 后调 `runOps`」。
  4. 新增 `runOps`（`useCallback`，依赖 `[mark, scope]`）作为唯一结算核。
  5. `:46-47` 自述注释改写为真实约束（单段 / 非单段分流），保留 `:41-44` 的 `Promise<boolean>` 语义说明。
- `src/client/index.ts` —— 在既有 re-export 块（`:11-19`）内新增 `type SettingsPathTarget` 一行；既有 7 名（`SettingsCardShell` / `FieldStatus` / `SettingsCardShellProps` / `SettingsCardShellRenderCtx` / `SettingsPathOp` / `SettingsScopeFace` / `SettingsScopeSnapshotFace`）逐字不动（需求 5.4）。

### New Files
- `tests/client/components/settings/settings-card-shell-path.spec.tsx` —— 路径写专用用例文件，自带 `makePathScope`（含 `mutate` mock），不 import 既有用例文件，故既有 17 条不因新增测试变动一个字符。

## System Flows

### 发写通路（commit / commitPath / commitOps → 结算 → marks）

```mermaid
flowchart TD
    S["入口：commit(field,v) / commitPath(path,v) / commitOps(ops[])"] --> W["归一为 SettingsPathOp[]"]
    W --> E{"ops 为空?"}
    E -->|是| R0["return：不发写、不记账"]
    E -->|否| F1["同值过滤：unset 恒放行；set 取 leafOf(snapshot.value, path)"]
    F1 --> F2{"found && leaf === value ?"}
    F2 -->|是| R1["静默 return：不发写、不改行内状态"]
    F2 -->|否| U["按 pathKey 去重（保序）得唯一键集"]
    U --> P["每个唯一键：pendingRef +1，mark(key,'saving')"]
    P --> CH{"恰好 1 条 op 且为单段 set ?"}
    CH -->|是| S1["writer = scope.set"]
    CH -->|否| S2["writer = scope.mutate(ops)"]
    S1 --> MV{"writer 存在?"}
    MV -->|否| BAD["settleAll(false) → 每键 error"]
    MV -->|"是"| CALL["Promise.resolve(writer(...))"]
    CALL -->|"accepted === true"| OK["settleAll(true) → left>0 保持 saving；否则 saved(2000ms)"]
    CALL -->|reject| NG["settleAll(false) → 每键 error"]
    OK --> M["marks 更新 → statusOf / disabled 派生"]
    NG --> M
    BAD --> M
```

流程层要点（细节见 D2 / D5 / Error Handling）：**放行条件** —— 仅「`found` 为真且叶子 `===` 入参」静默返回，`unset` 不参与判据、恒发写；**批原子性** —— 多条 op 合为一次 `mutate`，保留宿主单 revision fence，不拆 N 次请求；**revision** —— 壳不传 `expectedRevision`，由宿主默认（最新已知 revision）决定；**重试** —— 无重试，失败即 `error` 并留到该路径下次写。

## Requirements Traceability

需求 1–6 共 31 条验收标准，逐条映射。

| 需求 | 概要 | 设计章节 | 承载契约 |
|---|---|---|---|
| 1.1 | N ≥ 1 段路径原样交宿主，不截断/重排/降级 | System Flows；D2 | `SettingsPathOp.path` 直通 `mutate` |
| 1.2 | `set` 携带任意 JSON 值不收窄；`unset` 不带值 | runOps；Data Models | `SettingsPathOp.value?: unknown` |
| 1.3 | 长度 1 时 `commit(field, value)` 形态与语义逐字不变 | D1；Service Interface | `pickWriter` 单段走 `scope.set` |
| 1.4 | 立即发写，无确认中间态 | System Flows（无中间态节点） | `runOps` 同步发起 |
| 2.1 | 叶子严格相等时不发写、不改行内状态 | D4；leafOf | `leafOf().found && value ===` |
| 2.2 | 叶子为对象/数组按引用恒发写 | D4 | 引用相等即 `===`，新引用恒不等 |
| 2.3 | 同路径连点累计在飞数，最后一次结算说话 | runOps | `pendingRef` 按唯一键计数 |
| 2.4 | 接受→`saved` 2000ms 回 `idle`；失败→`error` 留存 | runOps；Error Handling | `SAVED_HOLD_MS` |
| 2.5 | 任一写在飞则 `disabled = true` | Data Models › 不变量 4 | `marks` 含 `saving` |
| 2.6 | `writable === false` 则 `disabled = true` | Existing Architecture Analysis | `:205` 原式保留 |
| 3.1 | 同根不同子路径行内状态互不影响 | D3；Data Models | `pathKey` NUL 分隔 |
| 3.2 | `statusOf('x')` ≡ `statusOf(['x'])` | D3；statusOf | `normalizeTarget` |
| 3.3 | 一批多 op 各自独立记账、不合并 | D5；runOps | 唯一键逐条 `mark` |
| 3.4 | 卸载清定时器、不再发布状态 | Existing Analysis（不改） | `liveRef` `:136-143` |
| 4.1 | 无路径写成员 → `error`，不静默 | Error Handling E1 | `writer === undefined` |
| 4.2 | 返回 `false` → `error`（正常返回非异常） | Error Handling E2 | `accepted === true` 才 `saved`（D7） |
| 4.3 | reject → `error`，不抛给消费卡 | Error Handling E3 | `.then(_, () => settleAll(false))` |
| 4.4 | 无 `mutate` 但 `set` 存在时单段写仍成功 | D2；E4 | 单段分流走 `set` |
| 4.5 | 无 `set` 时单段写落 `error` | Error Handling E5 | `scope.set === undefined` |
| 4.6 | Host 拒绝后纠正值由快照驱动，壳不改值 | Existing Analysis | 壳无本地副本 |
| 4.7 | 结算值 `undefined` / `void` → `error` | D7；E6 | `accepted === true` 才 `saved` |
| 4.8 | 唯一成功判据是 `accepted === true` | D7；D2 不变量 | 一条判据覆盖 `set` / `mutate` / `write` |
| 5.1 | 既有 17 条全绿且意图不变 | Testing › 兼容性矩阵 | 分流设计 + 新用例独立文件 |
| 5.2 | 允许为 `:236` / `:313` / `:325` 补 `onSet: async () => true` | Testing › 兼容性矩阵（按 D7 修订） | 断言对象与期望值不变 |
| 5.3 | CSS 类名集与 `classes.ts` 导出面不变 | File Structure Plan（不改项） | 零 CSS 变更 |
| 5.4 | 5 包 `typecheck` 报错数不劣于基线 | Testing › 门禁 | 成员可选性不变 |
| 5.5 | `SettingsPathOp` 导出名与字段语义不变 | Components › SettingsPathOp | 类型零改动 |
| 5.6 | `SettingsScopeFace` 成员可选性不变 | Components › SettingsScopeFace | 只读不改 |
| 5.7 | 变更文件面只含 `dsh-plugin-shared` | Boundary Commitments › Out of Boundary | `git diff --name-only` 对基线 SHA 求差 |
| 6.1 | `providers.<id>.<field>` 3 段写，旁支保持原值 | D6 | 叶路径 op，不写父对象 |
| 6.2 | `<kind>.{enabled,sound}` 2 段叶路径，不整行写 | D6 | 2 段 op |
| 6.3 | `defaultPosition.{corner,offsetX,offsetY}` 3 段，不整节点替换 | D6 | 3 段 op |
| 6.4 | 数组字段单段整体替换，不拆元素 | D6；Non-Goals | `value: unknown` 直传 |
| 6.5 | `number \| string` 原样发写，不承担输入中间态 | D6 | 壳无校验层 |

## Components and Interfaces

| 组件 | 层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
|---|---|---|---|---|---|
| `SettingsCardShell` | client/settings | 受控卡壳：渲染 + 行内写入反馈 | 2.5, 2.6, 3.4, 5.2 | `SettingsScopeFace`（P0） | State |
| `RenderCtx`（写入面） | 契约 | 三条发写入 + 状态读取 | 1.1–1.4, 3.1–3.3, 4.4 | `SettingsScopeFace`（P0） | Service |
| `runOps`（内部核） | 逻辑核 | 唯一结算核：过滤/记账/分流/结算 | 2.1–2.4, 3.3, 4.1–4.3 | `marks` / `pendingRef`（P0） | State |
| `pathKey` / `normalizeTarget` / `leafOf` | 纯函数 | 键确定化、入参归一、叶子取值 | 2.1, 2.2, 3.1, 3.2 | 无 | — |

### 关键决策

#### D1 · API 形态：选定 (d) 组合，否决 (a)(b)(c)

| 候选 | 做法 | 裁决 | 理由 |
|---|---|---|---|
| (a) 只加 `commitPath` | 一条路径入口 | 否决（不完整） | 需求 3.3 要求批写每条独立记账，单条入口只能靠调用方循环 → N 次 `mutate`，破坏宿主原子批与单 revision fence |
| (b) 泛化 `commit` 为 `string \| readonly string[]` | 一条入口吃两种入参 | 否决 | `commit` 是「单段标量写」的语义锚点（`:63-67`、`:187-188` 注释均建立在单段前提）；多态入参把分流判定藏进入口，且改动了单段调用点的类型签名 —— 需求 1.3 要求逐字等价 |
| (c) 暴露 `applyOps(ops)` 让调用方自拼 op | 只给原始 op 通道 | 否决 | 把同值判据、连点计数、行内两态推给 5 包各实现一遍，违反需求 2「路径写继承既有 `commit` 语义」的立意 |
| (d) `commit` 不动 + `commitPath` + `commitOps`；`statusOf` 泛化 | 见 Service Interface | **选定** | 单段入口零改动（1.3）；单条路径有便利入口（1.1/1.2 主用法）；批写有原子入口（3.3）；三者共用一个核，结算规则只有一份 |

三项硬约束的落点：**1.3** —— `commit` 签名 `(field: string, value: unknown) => void` 与 `:207`/`:217` 调用点一字不改，实现只从「直连 `scope.set`」改为「包装成 1 条单段 op 走 `runOps`」，最终仍调 `scope.set(field, next)` 且参数全等；**3.1** —— `marks` 键 = `pathKey(path)`，3 段路径得独立键；**3.2** —— `statusOf` 参数取 `SettingsPathTarget`，经 `normalizeTarget` 归一后过同一 `pathKey`，单段与单元素路径必然同键。

#### D2 · 发写通道：三级回落（`mutate` → `write` → `error`），单段必走 `set`

**先钉事实**（依据是本仓实际安装的宿主产物，而非设计假设）：

| 层级 | 能力 | 取证 | 契约地位 |
|---|---|---|---|
| `dsh-client-runtime` 的 `SettingsScope<T>` | 仅 `getSnapshot` / `subscribe` / `set(field)` / `unset(field)` | `dsh-client-runtime@0.1.1-rc.2/lib/types/client/contract/settings-scope.d.ts` | **公开契约，无任何路径写** |
| `dsh-client-ui-settings` 的 `SettingsScopeController` | 同上 + 私有 `write(op)` | `lib/types/client/settings-scope.d.ts` 里 `private write`；`lib/client.js:1035-1042` 实现为 `ops: [op]` | `write` 是**私有实现细节**，不在类型面 |
| 宿主 `ConfigForm`（`ctx.configForms`） | `set` / `unset` / `mutate(ops, revision)` | `ui-settings/src/client/config-form.ts:114-134` | 公共 API，但与本仓 8 包使用的 `SettingsScope` **不是同一个对象** |

因此本仓 8 包拿到的 scope 在 `^0.1.1-rc.2` 上**只有 `set` / `unset`**。设计的路径写必须按这个真实面排队，而不是按 `ConfigForm` 的面。

**三级回落**：

| 优先级 | 条件 | 通道 | 说明 |
|---|---|---|---|
| 1 | 恰好 1 条 op 且 `op === 'set'` 且 `path.length === 1` | `scope.set(path[0], value)` | 需求 4.4 + 既有 17 条用例的 mock 只提供 `set`（`spec.tsx:66-79`）；**单段一律走 `set`，不上探 `mutate`** |
| 2 | 其余情形（多条 / 深路径 / `unset`），且 `scope.mutate` 存在 | `scope.mutate(ops)` | 面向未来版本；`ConfigForm` 侧的同名能力 |
| 3 | 同上，但 `mutate` 缺失、`scope.write` 存在 | `scope.write(op)` 逐条调用 | 面向 rc.2 的实际形态；**需类型收窄**（见下） |
| 4 | 以上皆无 | 落 `error` | 与既有 `:183-186` 同姿态（需求 4.1） |

**`write` 的类型收窄**（路由 3 的前置，不可省）：`write` 不在 `SettingsScope<T>` 上，直接访问是类型错误。收窄面必须**只声明用到的形状**，并逐条判 `typeof === 'function'`：

```typescript
/** rc.2 实现层存在、契约层未声明的通路。只声明壳要用的那一支。 */
interface PathWriterFace {
  write?(op: SettingsPathOp): Promise<void> | void
}

function asPathWriter(scope: SettingsScopeFace<unknown>): PathWriterFace['write'] {
  const candidate = (scope as Partial<PathWriterFace>).write
  return typeof candidate === 'function' ? candidate.bind(scope) : undefined
}
```

用 `Partial<...>` 而非 `as unknown as`：前者保留「该成员可能不存在」的类型事实，后者会吞掉拼写错误。

**为什么不降级成 `set(path.join('.'), value)`**：它把 3 段路径压成一个非法字段名，Host 必拒（`package-survey.md:433` 已点名静默失败），且违反需求 1.1 的「不降级为单段字段名」。

**`unset` 的单段情形**：`scope.unset?.(field)` 与 `set` 同契约只接单段，但 rc.2 的 `unset` 同样 resolve `void` 且失败不拒——结算判据同一套（见 D7）。单段 `unset` 走路由 2/3，不走 `unset` 方法：壳改动前从未调用过 `scope.unset`，走哪条都不构成回归。

#### D7 · 结算判据：显式成功才 `saved`（R1 的核心修正）

**问题**：rc.2 的 `write` 在失败时 `catch { recover(); return }`、在 `!response.result.ok` 时同样 `recover(); return`（`lib/client.js:1045-1051`）——**resolve `undefined`，既不 reject 也不返回 `false`**。而壳现有判据是 `accepted !== false`，`undefined !== false` 为真 → **写入失败被显示成「已更新」**。

这不是本 spec 引入的缺陷，但本 spec 要新增路径写，若不修，会把同一缺陷复制到新通路上。

**新判据**（同一套用于 `set` / `mutate` / `write`）：

| 结算值 | 语义 | 落态 |
|---|---|---|
| `false` | Host 显式拒绝 | `error` |
| `true` | 显式接受 | `saved` |
| `undefined` / `void` | **无成功信号**（rc.2 的失败与成功都走这里） | `error` |
| reject | transport 故障 | `error` |

```
accepted === true ? saved : error
```

**对既有 17 条用例的影响（已实测）**：这会转红 2 条。

`makeScope` 的默认 mock 是 `set: vi.fn(async (field, value) => await hooks.onSet?.(field, value))`，不传 `onSet` 时返回 `undefined`，且该行注释明写「`undefined` = 旧线」（`spec.tsx:53-58`）。下列用例走默认 mock 且断言「成功」：

| 行 | 用例 | 现断言 | D7 下会 |
|---|---|---|---|
| `:236` | saved → 2000ms 后 idle | 期望 `saved` | 转红（`undefined` → `error`） |
| `:301` | 按字段隔离（写 `a` 后 `saved` / `idle`） | 期望 `saved` | 转红 |
| `:207` | `set` 被调用 `('a',2)` | 只断言调用参数 | 不变红（不断言状态） |
| `:313` | 连点两次 | 只断言 `set` 调用次数 | 不变红（无状态断言） |
| `:325` | 在飞 disabled | 自带 `resolve(true)` 的 `onSet` | 不变红（字面量已有 `onSet`，再加键是 TS1117） |

**处置**：D7 要成立，这 2 条（`:236` / `:301`）的 mock 必须补 `onSet: async () => true`。这属于**修改既有用例**，与需求 5.1「17 条断言意图不变」冲突——断言意图确实不变（仍是「成功后显示已更新」），但用例文件要动。

因此 D7 是**需求 5.1 的一个例外**，需在需求层显式放行（见 `sanity-review.md` 的 FOLLOW-UP：需求 5.1 措辞要求「断言意图不变」，与 D7 要求的 mock 补充相容，但需注明 3 条用例的 mock 可加 `onSet`）。若不放行，唯一替代是保留 `accepted !== false` 判据，即**继续把 rc.2 的失败显示成「已更新」**——R1 的收益归零。

**这是 R1 的全部代价：3 条既有用例补一行 mock。** 取舍应如实呈现给裁决者，不掩盖。


#### D3 · 状态键：`pathKey(path) = path.join('\u0000')`

| 输入 | 键 | 说明 |
|---|---|---|
| `'completed'` → `['completed']` | `completed` | 与既有 `marks['completed']` 逐字相同，`:301` 无需改写 |
| `['completed']` | `completed` | 需求 3.2 的等价性由此成立 |
| `['completed','enabled']` | `completed\u0000enabled` | 需求 6.2 |
| `['providers','alpha','warnThreshold']` | `providers\u0000alpha\u0000warnThreshold` | 需求 6.1；3.1 的独立性由此成立 |

用 NUL 而非 `.`：配置键允许含 `.`，`.` 分隔会把 `['a.b']` 与 `['a','b']` 撞成同键，把两条独立路径的行内状态合并 —— 恰是需求 3.1 要排除的。NUL 不出现在任何 JSON 键中，且单段 join 结果与既有键名逐字一致。

#### D4 · 同值判据推广：`leafOf` + 严格相等

```typescript
interface Leaf { readonly found: boolean; readonly value: unknown }

function leafOf(root: unknown, path: readonly string[]): Leaf {
  let cursor: unknown = root
  for (const segment of path) {
    if (typeof cursor !== 'object' || cursor === null) return { found: false, value: undefined }
    if (!Object.prototype.hasOwnProperty.call(cursor, segment)) return { found: false, value: undefined }
    cursor = (cursor as Readonly<Record<string, unknown>>)[segment]
  }
  return { found: true, value: cursor }
}
```

| 情形 | 判据 | 与现状一致性 |
|---|---|---|
| 快照缺失 | `found: false` → 发写 | 等价于 `:166` 的 `section !== undefined` 闸 |
| 叶子严格相等 | 不发写、不改状态 | 与 `:168` `section[field] === next` 一致 |
| 对象/数组传入新引用 | `===` 恒 false → 恒发写 | 需求 2.2，同引用判据 |
| 对象/数组传入快照里同一引用 | `===` true → 不发写 | 与现状同判据，不改变既有语义 |
| 中途缺失（`providers.alpha` 不存在） | `found: false` → 发写 | 更正确的收紧：无叶子值谈不上相等 |
| `op === 'unset'` | 不参与判据，恒发写 | 无值可比 |

#### D5 · 多 op 结算：一次 `mutate`，按唯一路径逐条记账

宿主 `mutate` 文档明确「All operations share one revision fence, Host validation, persistence decision, and recovery read」（`config-form-types.ts:48-58`）—— 一批 op 是**一个原子事务**，Host 只给一个应答，「逐 op 独立应答」在语义上不存在；需求 3.3 要的是**记账粒度**独立。

| 环节 | 做法 |
|---|---|
| 去重 | 对过滤后的 op 按 `pathKey` 保序去重得 `keys`；同路径 2 条 op 只记 1 次在飞，计数不泄漏 |
| 记账 | `for key of keys`：`pendingRef[key] += 1`，`mark(key, 'saving')` |
| 发写 | 一次 `mutate(dispatched)`（或单段情形一次 `set`），**不拆 N 次请求** |
| 结算 | 单个 `settleAll(ok)` 遍历 `keys`：逐个 `-1`，`left > 0` 保持 `saving`；`left === 0` 时 `ok ? saved(2000) : error` |
| 独立性 | 每条路径有独立 `marks` 条目与定时器，任一路径的 `saved` / `error` 不写入另一条 |

一句话：**一次事务、一个应答、N 份逐路径账**。

#### D6 · 五类字段形态的承载方式

| 需求 | 字段形态 | 壳内表达 | 为何不动旁支 |
|---|---|---|---|
| 6.1 | `providers.<id>.<field>` 3 段 | `commitPath(['providers', id, field], v)` → 1 条 3 段 set op | 叶路径写只改该叶；op 未列出的 provider 行与其它字段不受影响 |
| 6.2 | `<kind>.{enabled,sound}` 2 段 | `commitPath([kind, 'enabled'], true)` | 不产出整行对象 op，故 `sound` 不被覆盖，绕开「整行写被 Host 拒」 |
| 6.3 | `defaultPosition.{corner,offsetX,offsetY}` 3 段 | `commitPath(['defaultPosition', key], v)` | 不整节点替换，`PositionConfig` 另一分支保留 |
| 6.4 | `workspaceMenuItems` / `customCommands` 数组 | `commitPath(['workspaceMenuItems'], next)` 单段 + 整数组 | 壳对 `value` 零处理（不收窄、不展开、不拆元素），集合差由卡体算好再传 |
| 6.5 | `cacheMaxEntries` / `cacheTtlDays` 为 `number \| string` | `commitPath(['cacheMaxEntries'], raw)` 原样发写 | 壳无校验层、无草稿层，非法中间态留卡体本地，不进 `marks` |

### client / settings › SettingsCardShell（改）

| 字段 | 细节 |
|---|---|
| Intent | 受控卡壳：折叠 chrome + 卡体 + 按路径的行内写入反馈 |
| Requirements | 2.5, 2.6, 3.4, 4.6, 5.2 |

**Responsibilities & Constraints**：订阅快照并渲染 `children({ value, commit, commitPath, commitOps, statusOf, disabled })`；维护三张按键表，键统一走 `pathKey`；不持副本、不校验、不判路径合法性；卸载清空定时器（`:136-143` 保留）。**Dependencies**：入向 `SettingsScopeFace`（P0）、`SHELL_KEY`（P1）；出向无；外部 `IconChevronDownOutlineRegular`（P1）。**Contracts**：Service [x] / State [x]。

##### Service Interface（render prop 面最终形态）

```typescript
interface Leaf { readonly found: boolean; readonly value: unknown }

function leafOf(root: unknown, path: readonly string[]): Leaf {
  let cursor: unknown = root
  for (const segment of path) {
    if (typeof cursor !== "object" || cursor === null) return { found: false, value: undefined }
    if (!Object.prototype.hasOwnProperty.call(cursor, segment)) return { found: false, value: undefined }
    cursor = (cursor as Readonly<Record<string, unknown>>)[segment]
  }
  return { found: true, value: cursor }
}
```

- 前置条件：`getSnapshot()` 可调用；`scope` 提供 `set`，或 `mutate` / `write` 至少之一（否则深路径写必落 `error`，但仍可渲染）。
- 后置条件：接受 → `statusOf(target) === 'saved'`，2000ms 后 `idle`；被拒/异常/reject → `error` 并留存。
- 不变量：单段路径的发写**必然**经 `scope.set`（只要它存在），不经 `mutate` / `write` —— 需求 4.4 与既有用例的硬约束；`scope.set` 缺席时直接落 `error`，不回落路由 2/3。
- 不变量：结算判据只有一条 —— `accepted === true` 才 `saved`，其余（含 `undefined` / `void`）一律 `error`（D7）。

### client / settings › runOps（新增内部核）

```typescript
const PATH_SEP = "\u0000"
const pathKey = (path: readonly string[]): string => path.join(PATH_SEP)
const normalizeTarget = (t: SettingsPathTarget): readonly string[] => (typeof t === "string" ? [t] : t)

/** rc.2 实现层存在、契约层未声明的通路（D2 路由 3）。只声明壳要用的那一支。 */
interface PathWriterFace {
  write?(op: SettingsPathOp): Promise<void> | void
}

/** 三级回落取发写调用（D2）。返回 undefined = 无可用通道，调用方落 `error`。 */
function pickWriter(
  scope: SettingsScopeFace<unknown>,
  ops: readonly SettingsPathOp[],
): Promise<boolean | void> | undefined {
  const only = ops.length === 1 ? ops[0] : undefined
  // 路由 1：单段 set 必走 `scope.set`（需求 4.4 + 既有 17 条 mock 只提供 set）
  if (only !== undefined && only.op === "set" && only.path.length === 1) {
    const set = scope.set
    return set === undefined ? undefined : set(only.path[0], only.value)
  }
  // 路由 2：未来版本 / ConfigForm 形态
  const mutate = scope.mutate
  if (mutate !== undefined) return mutate(ops)
  // 路由 3：rc.2 的私有 write；逐条发，最后一条的结算代表整批
  const candidate = (scope as Partial<PathWriterFace>).write
  if (typeof candidate !== "function") return undefined
  const write = candidate.bind(scope)
  const settleAllOps = async (): Promise<boolean | void> => {
    let last: boolean | void
    for (const op of ops) last = await write(op)
    return last
  }
  return settleAllOps()
}

const runOps = useCallback((incoming: readonly SettingsPathOp[]): void => {
  const ops = incoming.filter((op) => op.path.length > 0)                     // E7 防御
  if (ops.length === 0) return
  const section = scope.getSnapshot().value
  const dispatched = ops.filter((op) =>                                       // D4 同值过滤
    op.op === "unset" ? true : isDifferentLeaf(section, op.path, op.value))
  if (dispatched.length === 0) return
  const keys = uniqueKeys(dispatched)                                         // D5 保序去重
  for (const key of keys) {
    pendingRef.current[key] = (pendingRef.current[key] ?? 0) + 1
    mark(key, "saving")
  }
  const settleAll = (ok: boolean): void => {                                  // 单应答、N 份逐路径账
    for (const key of keys) {
      const left = (pendingRef.current[key] ?? 1) - 1
      pendingRef.current[key] = left
      if (left > 0) continue
      if (ok) mark(key, "saved", SAVED_HOLD_MS)
      else mark(key, "error")
    }
  }
  const call = pickWriter(scope, dispatched)
  if (call === undefined) { settleAll(false); return }                        // E1 / E5
  void Promise.resolve(call).then(
    (accepted) => { settleAll(accepted === true) },                           // D7：显式 true 才算成功
    () => { settleAll(false) },                                               // E3
  )
}, [mark, scope])

// 三条入口共用同一个核；commit 的签名与调用点一字不变
const commit = useCallback((field: string, next: unknown) => { runOps([{ op: "set", path: [field], value: next }]) }, [runOps])
const commitPath = useCallback((path: readonly string[], next: unknown) => { runOps([{ op: "set", path, value: next }]) }, [runOps])
const commitOps = useCallback((ops: readonly SettingsPathOp[]) => { runOps(ops) }, [runOps])
const statusOf = useCallback((t: SettingsPathTarget): FieldStatus => marks[pathKey(normalizeTarget(t))] ?? "idle", [marks])
```

同文件内的非导出辅助：`isDifferentLeaf` = `!leafOf(...).found || leafOf(...).value !== value`；`uniqueKeys` = 依序 `pathKey` 去重；二者均无副作用、无状态。

## Data Models

### Domain Model

| 概念 | 定义 |
|---|---|
| 路径 | `readonly string[]`，长度 ≥ 1，段序即语义；空数组不是合法路径（防御性跳过） |
| op | `{ op: 'set', path, value }` 或 `{ op: 'unset', path }`；`unset` 不得带 `value` |
| 目标键 | `pathKey(path)` 的字符串结果，是三张记账表的唯一标识 |
| 在飞 | 某键满足 `pendingRef[key] > 0` |

### Logical Data Model

| 表 | 值类型 | 生命周期 | 谁清 |
|---|---|---|---|
| `marks` | `FieldStatus` | 渲染状态；`saved` 2000ms 后由定时器改回 `idle` | `mark` 的定时器 |
| `pendingRef` | `number` | 在飞计数器，结算归零 | `settleAll` |
| `timersRef` | `ReturnType<typeof setTimeout>` | 每键至多一个未决定时器 | `mark` 覆盖 / 卸载清空 |

**不变量**：① `pendingRef[key] ≥ 0`（`?? 1` 兜底）；② `left === 0` 时必写一次最终态；③ `marks` 键集 ⊆ 曾出现的键集；④ `disabled ≡ (∃ status ∈ marks, status === 'saving') || snapshot.writable === false`（`:204-205` 原式）；⑤ 卸载后 `liveRef.current === false`，`mark` 直接 return，迟到结算不触碰 state。

### Data Contracts & Integration

| 方向 | 数据 | 约束 |
|---|---|---|
| 壳 → 宿主 | `set(field, value)` | `field` 为单段字段名（仅 `path.length === 1` 时取 `path[0]`） |
| 壳 → 宿主 | `mutate(ops)` | 本地结构兼容 `SettingsPathOp`；**不传** `expectedRevision` |
| 宿主 → 壳 | `Promise<boolean \| void>` | `false` = 拒绝；`void` = 旧线无信号，按成功；reject = transport 故障 |
| 宿主 → 壳 | 快照 `value` | 壳只为同值判据读它，不做乐观修改 |

## Error Handling

### Error Strategy
壳无重试、无拼接降级、无兜底写。每条失败收敛为**该路径的 `error` 标记**并保留到该路径下次写（需求 2.4）。消费卡永远收不到异常：所有 reject 分支就地消化。

### Error Categories and Responses

| 编号 | 条件 | 检测点 | 结算 | 用户可见 | 需求 |
|---|---|---|---|---|---|
| E1 | 深路径写但 `mutate` 与 `write` 皆缺失 | `pickWriter` 返回 `undefined` | `settleAll(false)` | `更新失败`，`disabled` 复原 | 4.1 |
| E2 | 宿主返回 `false`（拒绝） | `accepted === true` 为假 | `settleAll(false)` | `更新失败`，值由快照纠正 | 4.2, 4.6 |
| E3 | 宿主 reject（transport） | 第二回调 | `settleAll(false)`，不外抛 | `更新失败` | 4.3 |
| E4 | 旧线：`mutate` 缺失但 `set` 在，且单段写 | 单段分流走 `set` | 正常结算 | `已更新` | 4.4 |
| E5 | `set` 缺失且是单段写 | `pickWriter` 返回 `undefined` | `settleAll(false)` | `更新失败` | 4.5 |
| E6 | 宿主返回 `void` / `undefined`（rc.2 的成功与失败都走这里） | `accepted === true` 为假 | `settleAll(false)` | `更新失败`（**D7**：宁可误报失败，不可误报成功） | 2.4, 4.7, 4.8 |
| E7 | 空 op 批 / `path.length === 0` | `runOps` 入口过滤 | 不发写、不记账、不改状态 | 无变化 | 1.1（防御） |

### Monitoring
壳是纯 UI 组件，不新增日志/上报/遥测。可观测面只有既有两处：`statusOf` 的行内状态与 `disabled` 派生值。失败诊断依赖宿主侧已有的恢复读（`config-form-types.ts:55`）。

## Testing Strategy

### 单元测试（纯函数，新增）
`U1` `pathKey(['completed']) === 'completed'`；`U2` `pathKey(['a','b']) !== pathKey(['a.b'])`（NUL 不撞键）；`U3` `leafOf({a:{b:2}}, ['a','b'])` → `{found:true, value:2}`；`U4` `leafOf({a:null}, ['a','b'])` 与 `leafOf({}, ['a'])` 均 `{found:false}`（不下钻 `null`）。

### 集成测试（新文件 `settings-card-shell-path.spec.tsx`，自带含 `mutate` 的 `makePathScope`）

| # | 场景 | 断言 | 需求 |
|---|---|---|---|
| P1 | `commitPath(['providers','alpha','warnThreshold'], 50)` | `mutate` 1 次，收到 1 条 3 段 set op；`set` 零调用 | 1.1, 6.1 |
| P2 | `commitPath(['a'], 2)` | `set` 收到 `('a', 2)`；`mutate` 零调用 | 1.3, 3.2, 4.4 |
| P3 | 写 `['a']` 成功后 | `statusOf(['a'])` 与 `statusOf('a')` 同为 `saved`，`statusOf(['b'])` 为 `idle` | 3.1, 3.2 |
| P4 | 写 `['p','x']` 成功后 | `statusOf(['p','y'])` 仍 `idle` | 3.1 |
| P5 | `commitOps(3 条 3 段 set op)` | `mutate` 1 次带 3 条 op；三条路径各自 `saved`；`set` 零调用 | 1.1, 3.3 |
| P6 | `commitOps([{op:'unset', path:['p','y']}])` | `mutate` 收到该 op 且无 `value` 键 | 1.2, 6.2 |
| P7 | 深路径同值（快照叶子已等于入参） | `mutate` 与 `set` 均零调用，状态不变 | 2.1 |
| P8 | 只给 `set` 的 scope 写 `['p','x']` | `statusOf(['p','x'])` 为 `error`（不改走 `set`） | 4.1 |
| P9 | 深路径 `mutate` 返回 `false` / reject | 两情形均 `error`，消费卡未捕获异常 | 4.2, 4.3 |
| P10 | 深路径在飞 | `disabled === true`，`statusOf(['p','x']) === 'saving'` | 2.5, 3.3 |
| P11 | `commitPath(['workspaceMenuItems'], ['a','b'])` | `mutate` 收到整数组，未展开成元素 op | 6.4 |

### 既有 17 条用例的兼容性矩阵（需求 5.1）

前提：mock `makeScope`（`spec.tsx:49-81`，`:73` 注入 `set`）**不提供 `mutate`**，故「单段走 `set`」是这 17 条继续成立的必要条件。

| 行 | 断言形态 | 成立 | 说明 |
|---|---|---|---|
| `:162` | 默认折叠，卡体不挂载 | ✅ | 与写通道无关 |
| `:170` | 展开后 `value === '1,2'` | ✅ | `value` 来源未变 |
| `:176` | 快照无值回落 `initialDraft` | ✅ | 同上 |
| `:182` | `loading` 渲占位 | ✅ | 同上 |
| `:189` | 卡头展示名 + 版本 | ✅ | 同上 |
| `:207` | `commit('a', 2)` → `handle.set` 1 次且 `('a', 2)` | ✅ | 单段 → `pickWriter` 路由 1 选 `scope.set`；mock 无 `mutate` 不影响 |
| `:217` | `commit('a', value.a)` → `set` 零调用 | ✅ | `leafOf` 单段走 `['a']`，`found && 1 === 1` → 静默返回 |
| `:226` | 无「保存/放弃/未保存」文案 | ✅ | 不新增任何文案节点 |
| `:236` | 成功 → `saved`，2000ms 回 `idle` | ✅ | `SAVED_HOLD_MS` 与 `mark` 未改 |
| `:252` | `onSet` 返回 `false` → `error` | ✅ | D7 下同样落 `error` |
| `:261` | `onSet` reject → `error` | ✅ | 第二回调原样保留 |
| `:277` | `hasSet: false` → `error` | ✅ | 单段 `pickWriter` 见 `scope.set === undefined` → 直接返回 `undefined`（**路由 1 不回落**，否则会误走 `mutate`/`write` 破坏该用例语义）→ `settleAll(false)` |
| `:286` | `error` 不自动清除 | ✅ | `error` 分支不挂定时器 |
| `:301` | 写 `a` 后 `status-a === saved`、`status-b === idle` | ✅ | `pathKey(['a']) === 'a'`，键名与旧 `marks['a']` 逐字相同 |
| `:313` | 连点两次同值 → `set` 仅 1 次 | ✅ | 第二次被同值判据挡下 |
| `:325` | 在飞 `disabled === true`、结束后 `saved`、`set` 1 次 | ✅ | `pendingRef` 计数与 `marks` 派生未变 |
| `:356` | `li.className` 含 `shell` + `shellOpen` | ✅ | CSS 面零改动 |

**结论（按 D7 修订）**：`:236` / `:313` / `:325` 三条会因判据收紧转红，处置是给它们的 `makeScope` 补 `onSet: async () => true`——**断言意图不变，用例文件的 mock 需加一行**。其余 14 条不改。三个最敏感点各有明确归属：`:207`/`:325` 的 `set` 调用（单段分流）、`:217` 的同值（`leafOf` 单段形态）、`:277` 的无 `set` 落 `error`（路由 1 不回落）。

### 门禁

| 门禁 | 命令 | 判据 |
|---|---|---|
| 壳用例（既有 + 新增） | `pnpm -C packages/dsh-plugin-shared test` | 全绿；既有 17 条零 diff |
| 类型面 | `pnpm -r --no-bail typecheck` | 报错条数不高于落地前基线（5.3） |
| 文件面 | `git diff --name-only` | 只含 `packages/dsh-plugin-shared/**`（5.6） |
| CSS 面 | `tests/client/shell-css-consistency.spec.ts` | `:107` 与 `:129` 仍绿（5.2） |

## Migration Strategy

无数据迁移、无 schema 变更、无版本号变更（lockstep 点位不动）。落地顺序即回滚粒度：

| 阶段 | 内容 | 回滚触发 → 动作 |
|---|---|---|
| 1 | 加 `pathKey` / `leafOf` / `pickWriter` / `runOps`，`commit` 改为包装器（行为等价） | 既有 17 条任一红 → `commit` 恢复直连 `scope.set` |
| 2 | 露出 `commitPath` / `commitOps`，`statusOf` 泛化，`index.ts` 增一行 | `typecheck` 劣于基线 → 撤阶段 2；阶段 1 可独立留用 |
| 3 | 新增 `settings-card-shell-path.spec.tsx` | 新用例红 → 删新文件即可，壳仍可用 |

消费侧：本 spec 未合入前，迁移 spec 的 5 包无法接线（依赖顺序见 `research.md` 决策 6 选项 C）；合入后 5 包可**逐包独立**迁移，互不阻塞。
