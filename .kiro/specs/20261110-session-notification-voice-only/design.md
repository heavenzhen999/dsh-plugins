# 设计文档

## 概述

本设计把 `dsh-session-notification` 的提示音面从「七选一音色 + 每事件默认映射 + 合成音兜底」收窄为单链语音：每个事件开启即播放内置语音，用户上传 mp3 时覆盖之。

**Purpose**：向插件使用者交付「不读界面也能知道发生了什么」的语音提示，并去掉音色概念。
**Users**：设置声音提醒的 DSH 插件使用者。
**Impact**：配置树、播放层、设置卡、文案与测试同步收窄；旧配置静默兼容。

### Goals

- 每事件只剩开关与上传，开启即播语音（1.1–1.3）
- 自定义音频仅收 mp3、每事件一份、可清除（3.1–3.6）
- 语音失败静默，不再有合成音与任何降级目标（1.6）
- 语音语言跟随宿主 locale，不新增配置项（4.1–4.4）
- 旧配置不阻断使用（5.1–5.3）

### Non-Goals

- 不新增运行期文字转语音，不复刻合成音
- 不改事件触发判定与去重时序
- 不改语音路由、语音资产与 IndexedDB 结构

## 边界承诺

### This Spec Owns

- 提示音值域：`EventKind` 之外不再有「音色」概念
- 每事件配置形状：`{ enabled: boolean }`
- 播放决策：`engine.dispatch` 只判 origin、`enabled` 与音量
- 自定义音频的格式判据与存量处置
- 设置卡提示音区的控件集合与文案

### Out of Boundary

- 事件何时触发、跨会话去重、settle 时序（`classifyEdge` / `shouldPlay` 语义不变）
- 宿主 locale 如何解析（沿用 `ctx.locale.getLocale().active === 'zh'`）
- 语音路由与资产（`src/routes/voice.ts`、`assets/voice/**` 不动）
- 设置卡框架与样式体系（属 `20261104-spec-settings-card-migration`）

### Allowed Dependencies

- 上游：`dsh-settings` 的 volatile 叶子投影、`uiSession` 世代、`session/event` 的 `reason.kind`
- 共享面：`@heavenzhen999/dsh-plugin-shared` 的 `Switch` / `SettingRow` / `SettingsCardShell`
- 运行时：浏览器 Web Audio、`fetch` + `decodeAudioData`、IndexedDB

### Revalidation Triggers

- `EventRow` 形状或 `CONFIG_DEFAULTS` 变化 → 设置卡与测试镜像要重验
- `EngineDeps.play` 签名变化 → `client/index.ts` 注入点与 `engine.spec.ts` 要重验
- 语音路由路径或 `lang` 取值域变化 → 需求 4 的验收要重验
- 配置命名空间或包根 schema 导出形态变化 → 设置表单投影要重验

## 架构

### 既有架构分析

提示音面分三层：值面（`shared/sound.ts` 零依赖叶子 + `shared/config.ts` 类型）、schema 面（`behaviors/config.ts`，禁入 client bundle）、运行时（`sounds.ts` 播放 + `engine.ts` 判据 + `client/index.ts` 注入）。分叉点是 `playSelected` 三路与 `eventDefaultSound`；engine 只透传 `sound`。三层各自减字段即可，不新增结构。

### 架构模式与边界地图

```mermaid
graph TB
    Schema[Config schema] --> Values[Config values]
    Values --> Engine[Engine dispatch]
    Engine -->|deps.play| Player[Player]
    Player -->|getCustomAudio| Store[Custom audio store]
    Player -->|loadVoiceBuffer| Cache[Voice cache]
    Cache -->|fetch| Route[Voice route]
    Route --> Assets[Asset mp3]
    Card[Settings card] -->|preview| Player
```

**Architecture Integration**

- 选定模式：单链播放器——一个播放入口、两条素材来源（上传优先，内置语音兜底）
- 领域边界：值面 / schema 面 / 运行时三层不变，每层各自减字段
- 保留的既有模式：volatile 叶子投影、`deps.play` 注入、零依赖叶子
- 新组件：无

### 技术栈

| 分层 | 选择 | 在本功能中的角色 |
|------|------|------------------|
| 客户端运行时 | 浏览器 Web Audio | 播放上传 mp3 与内置 mp3 |
| 客户端 UI | React + 共享 primitives | 设置卡开关、试听、上传 |
| 宿主 | cordis + dsh-settings | schema 投影表单、静态资产路由 |
| 存储 | settings.yaml + IndexedDB | 配置值与每事件上传文件 |

## 文件结构计划

### 目录结构

```
packages/dsh-session-notification/src/
├── shared/
│   ├── sound.ts        # 只留 eventKinds / EventKind
│   └── config.ts       # 值面收窄
├── behaviors/config.ts # schema 删 sound 叶子
├── client/
│   ├── behaviors/
│   │   ├── sounds.ts        # 单链播放
│   │   ├── custom-audio.ts  # mp3 判据
│   │   ├── voice-cache.ts   # 不变
│   │   └── engine.ts        # dispatch 收窄
│   ├── settings/
│   │   ├── notifications-section.tsx
│   │   └── notifications-section.module.css
│   ├── i18n/index.ts
│   └── index.ts
```

### 修改文件

| 文件 | 改动 | 需求 |
|------|------|------|
| `src/shared/sound.ts` | 删 `soundChoices` / `storedSoundChoices` / `eventDefaultSound` / `normalizeStoredSound` 与 `SoundChoice` | 1.1, 2.1 |
| `src/shared/config.ts` | `EventRow` 只剩 `enabled`；删除 `Stored*` 两型；`Host*` 同步收窄 | 1.1, 2.1 |
| `src/behaviors/config.ts` | `eventRow` 删 `sound` 叶子与 `storedSoundChoices` 导入 | 2.1 |
| `src/client/behaviors/sounds.ts` | 删合成音、三路分叉与全部降级；导出收窄为 `playKindSound` / `previewKindSound` | 1.1–1.6, 2.2 |
| `src/client/behaviors/custom-audio.ts` | `isSupportedAudio` → `isMp3Audio`；读取时丢弃非 mp3 | 3.1, 3.6 |
| `src/client/behaviors/engine.ts` | `dispatch` 删 `sound` 判定；`EngineDeps.play` 参数收窄 | 1.1, 1.2 |
| `src/client/components/settings/notifications-section.tsx` | 删 `SOUND_CHOICES` / `Select` / 选音试听；`accept` 改 mp3 | 2.1, 2.2, 3.1 |
| `src/client/components/settings/notifications-section.module.css` | 删下拉相关样式 | 2.1 |
| `src/client/i18n/index.ts` | 删 8 个 `sound*` 键；`invalidAudio` 改 mp3 口径 | 2.1, 3.1 |
| `src/client/index.ts` | `configOf` 增旧值归一；`play` 注入收窄 | 1.1, 5.1, 5.2 |
| `docs/limits/session-notification.md` | 语音契约与缺口更新 | 全部 |
| `README.md`、`src/version.ts`、`package.json` | 0.5.2 → 0.6.0 lockstep | 全部 |

## 系统流程

### 事件提示

```mermaid
sequenceDiagram
    participant E as Engine
    participant P as Player
    participant S as CustomStore
    participant C as VoiceCache
    participant R as VoiceRoute
    E->>P: play kind volume
    P->>S: getCustomAudio kind
    alt 有上传 mp3
        S-->>P: blob
        P->>P: decode 并播放
    else 无上传
        P->>C: loadVoiceBuffer kind locale
        C->>R: fetch mp3
        R-->>C: bytes
        C->>C: decode 并缓存
        C-->>P: AudioBuffer
        P->>P: 播放
    end
```

关键决策：上传优先；任一环节失败只吞掉异常（1.6），不回退到任何合成音。

### 上传校验

```mermaid
flowchart TD
    A[选择文件] --> B{size 不超过 2MB}
    B -->|否| X[拒绝并提示过大]
    B -->|是| C{type 命中别名或后缀为 mp3}
    C -->|否| Y[拒绝并提示仅 mp3]
    C -->|是| D[写入 IndexedDB key=kind]
    D --> E[标记已自定义]
```

## 需求可追溯性

| 需求 | 组件 | 流程 |
|------|------|------|
| 1.1 | Player、Engine dispatch | 事件提示 |
| 1.2 | Engine dispatch | 事件提示 |
| 1.3 | Player 上传优先 | 事件提示 |
| 1.4 | Engine 音量、`setMasterVolume` | 事件提示 |
| 1.5 | Player 单链 | 事件提示 |
| 1.6 | Player 静默吞错 | 事件提示 |
| 2.1 | 设置卡、schema 面 | 上传校验 |
| 2.2 | 设置卡试听、`previewKindSound` | 事件提示 |
| 2.3 | schema volatile 叶子 | — |
| 3.1 | `isMp3Audio` | 上传校验 |
| 3.2 | `MAX_CUSTOM_AUDIO_BYTES` | 上传校验 |
| 3.3 | 设置卡上传态 | 上传校验 |
| 3.4 | 设置卡清除、Player | — |
| 3.5 | IndexedDB key=kind | — |
| 3.6 | `getCustomAudio` 丢弃非 mp3 | — |
| 4.1 | `voice-cache`、locale 接线 | 事件提示 |
| 4.2 | `voice-cache`、locale 接线 | 事件提示 |
| 4.3 | `client/index.ts` locale 订阅 | 事件提示 |
| 4.4 | 设置卡无语言控件 | — |
| 5.1 | `configOf` 归一 | — |
| 5.2 | `configOf` 归一 | — |
| 5.3 | schema 非严格 | — |

## 组件与接口

### 汇总

| 组件 | 领域 | 意图 | 需求 | 契约 |
|------|------|------|------|------|
| 值面 | shared | 事件键与配置形状 | 1.1, 2.1 | State |
| schema 面 | behaviors | 表单投影与默认值 | 2.1, 2.3, 5.3 | State |
| Player | client/behaviors | 单链播放与试听 | 1.1–1.6, 2.2, 3.4 | Service |
| CustomStore | client/behaviors | mp3 校验与存取 | 3.1–3.6 | Service |
| VoiceCache | client/behaviors | 语音取字节与解码缓存 | 4.1, 4.2 | Service |
| Engine | client/behaviors | 事件判据与派发 | 1.1, 1.2, 1.4 | Event |
| Settings card | client/settings | 控件与上传交互 | 2.1–2.3, 3.1–3.5 | Service |

### 值面

`src/shared/sound.ts` 只留事件键；`src/shared/config.ts` 承载配置形状。

```ts
export const eventKinds = ['completed', 'failed', 'question', 'approval'] as const
export type EventKind = (typeof eventKinds)[number]

export interface EventRow { enabled: boolean }
export interface Config {
  volume?: number
  completed?: EventRow
  failed?: EventRow
  question?: EventRow
  approval?: EventRow
}
export interface ConfigValues {
  volume: number
  completed: EventRow
  failed: EventRow
  question: EventRow
  approval: EventRow
}
export const CONFIG_DEFAULTS = {
  volume: 80,
  completed: { enabled: true },
  failed: { enabled: true },
  question: { enabled: true },
  approval: { enabled: true },
} satisfies ConfigValues
```

- 前置：`Config` 顶层字段保持可选（`engine.spec.ts` 依赖零配置语义）
- 不变量：`CONFIG_DEFAULTS` 是默认值唯一真源，schema 与设置卡都从它取值
- 删除：`SoundChoice`、`StoredSoundChoice`、`StoredEventRow`、`StoredConfig`、`HostEventRowConfig.sound`

### schema 面

```ts
const eventRow = z.object({
  enabled: z.boolean().default(CONFIG_DEFAULTS.completed.enabled).volatile(),
})
export const Config = z.object({
  volume: z.number().min(0).max(100).default(CONFIG_DEFAULTS.volume).volatile(),
  completed: eventRow.default({ ...CONFIG_DEFAULTS.completed }),
  failed: eventRow.default({ ...CONFIG_DEFAULTS.failed }),
  question: eventRow.default({ ...CONFIG_DEFAULTS.question }),
  approval: eventRow.default({ ...CONFIG_DEFAULTS.approval }),
})
export const defaultConfig: ConfigShape = { volume: 80, completed: { enabled: true }, /* 四行同构 */ }
```

- 后置：旧 `settings.yaml` 的 `sound` 成为未声明键，按非严格路径浅合并、不报错、不被表单回写（5.3）
- 约束：`eventRow` 仍逐叶子 `.volatile()`；本文件不得被 `src/client/**` 引用

### Player

`src/client/behaviors/sounds.ts` 收窄为单链。

```ts
interface SoundConfig { volume: number }
function playKindSound(kind: EventKind, cfg: SoundConfig): void
function previewKindSound(kind: EventKind, cfg: SoundConfig): void
function setMasterVolume(volume: number): void
function setActiveLocale(locale: VoiceLocale): void
function unlockAudio(): Promise<void>
```

- 前置：`setActiveLocale` 已由 `client/index.ts` 接线注入当前语言
- 后置：有上传 mp3 播上传，否则播内置语音；任何失败静默，不抛、不降级
- 不变量：单次调用只启动一个播放源（1.5）
- 删除：`SOUND_IDS`、`BUILTIN_PATTERNS`、`playBuiltin`、`playSelected`、`previewSound`

### CustomStore

```ts
export const MAX_CUSTOM_AUDIO_BYTES = 2 * 1024 * 1024
export const MP3_TYPES: ReadonlySet<string>
export function isMp3Audio(file: { type?: string; size: number; name?: string }): boolean
export async function getCustomAudio(kind: EventKind): Promise<CustomAudioRecord | null>
export async function putCustomAudio(kind: EventKind, file: File): Promise<void>
export async function deleteCustomAudio(kind: EventKind): Promise<void>
```

- `MP3_TYPES`：`audio/mpeg`、`audio/mp3`、`audio/x-mp3`、`audio/mpeg3`、`audio/x-mpeg-3`、`audio/mpg`
- 判据：`size` 有限且不超过上限，且（type 去空白转小写后命中 `MP3_TYPES`，或 name 转小写以 `.mp3` 结尾）
- `getCustomAudio` 读到非 mp3 记录时 best-effort 删除并返回 `null`（3.6）
- 存储不变：DB `dsh-session-notification` v1 / store `custom-audio` / key = kind

### VoiceCache

`src/client/behaviors/voice-cache.ts` 不变：`voiceEndpoint(kind, locale)`、`loadVoiceBuffer(kind, locale, ctx)`，key = `kind:locale`，缓存 ≤ 8 条。

### Engine

```ts
interface EngineDeps {
  // 其余字段不变
  play(kind: EventKind, cfg: { volume: number }): void
}
```

`dispatch` 收窄后的判定顺序：

```ts
const cfg = deps.getConfig()
if (!shouldPlay(cfg, kind, origin)) return false
const row = cfg[kind]
if (!row || row.enabled === false) return false
const volume = typeof cfg.volume === 'number' && Number.isFinite(cfg.volume) ? cfg.volume : DEFAULT_VOLUME
deps.play(kind, { volume })
```

- 删除 `sound` 读取与 `none` 判定（1.2）
- `shouldPlay` 与 settle 时序不变

### Settings card

- 删除 `SOUND_CHOICES`、`soundOptions`、每行 `Select`、`KEY.sound`
- 保留：音量行、四行开关、试听按钮（调 `previewKindSound`）、上传段
- 试听语义：有上传播上传，否则播内置语音（2.2）
- `accept` 改 `".mp3,audio/mpeg"`；错误行沿用 `role="status"`
- props 不变：`{ scope?, t? }`

### 文案

删除 8 键：`sound`、`soundDefault`、`soundChime`、`soundFault`、`soundPop`、`soundAlert`、`soundVoice`、`soundNone`。
改写 `invalidAudio`：zh「仅支持 mp3 文件」/ en「Only mp3 files are supported」。
保留：`preview`、`upload`、`uploaded`、`clear`、`uploadError`、`uploadTooLarge`、`restoreError`、四行 label、`volume`。

## 数据模型

### 配置树

| 字段 | 收窄前 | 收窄后 |
|------|--------|--------|
| `volume` | number 0–100，默认 80 | 不变 |
| `<kind>.enabled` | boolean，默认 true | 不变 |
| `<kind>.sound` | 七值枚举，默认 `default` | 删除，孤儿键不读 |

### 存储

- 配置：宿主 profile `settings.yaml`，命名空间 `heavenzhen999-dsh-session-notification`，volatile 叶子投影
- 上传：IndexedDB record `{ blob, name, type, size, updatedAt }`，key = kind，结构不变

## 错误处理

| 场景 | 表现 |
|------|------|
| 上传大于 2 MB | 行内提示大小上限，不写入 |
| 上传非 mp3 | 行内提示仅 mp3，不写入 |
| 写入失败（配额） | 行内提示错误，回滚标记 |
| 内置语音 404 或解码失败 | 静默，无提示 |
| 上传文件解码失败 | 静默 |
| IndexedDB 不可用 | 静默，回退内置语音 |
| 旧配置脏值 | 归一，不弹错 |

## 测试策略

### 单元

- `isMp3Audio`：别名命中、后缀命中、空串 type 且后缀非 mp3 拒绝、超限拒绝（3.1, 3.2）
- `configOf` 归一：旧 `none` → `enabled:false`，旧 `chime` → `enabled` 原值（5.1, 5.2）
- `dispatch`：`enabled:false` 不派发、`sound` 缺失不影响派发（1.2）

### 集成

- Player：上传优先、无上传播语音、失败静默（1.1, 1.3, 1.6）
- 试听与实播同链（2.2）
- 语音请求参数 `kind` / `lang` / `v`，切 locale 后按语言分键缓存（4.1–4.3）

### UI

- 设置卡无音色下拉，每行只有开关、试听、上传（2.1）
- 上传非 mp3 与超大报错（3.1, 3.2）
- 清除后回内置语音（3.4）

### 既有套件

- `voice.spec.ts` 21 例不动
- `sounds.spec.ts` 5 条降级断言改静默（302/446/527/544/559）
- `config.spec.ts:151-154` 删 `sound` 断言
- `settings.spec.tsx` 删下拉相关断言（345/699），保留上传与试听用例

## 迁移策略

1. 值面收窄 → 2. schema 删叶子 → 3. Player 单链 → 4. Engine 收窄 → 5. 设置卡与文案 → 6. `configOf` 归一 → 7. 测试改造 → 8. 文档与版本
2. 每步保持 `tsc` 可编译：先改生产面再改测试面，避免中间态大面积红
3. 回滚：单次提交按文件回退；孤儿键留在 settings.yaml 不影响旧版本读取
