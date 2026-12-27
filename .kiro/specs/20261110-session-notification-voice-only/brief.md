# Brief: 20261110-session-notification-voice-only

## Problem

`dsh-session-notification` 的提示音面是「七选一音色 + 每事件默认映射」的形态：用户要的是「直接听到一句话」——默认就用内置语音，不再有普通提示声，也不再有「选哪种声音」这层切换。当前每行事件都要选音色、四个合成音与语音并存、语音失败还会退回合成音，配置面与真实意图不一致，测试也在为这套多值矩阵付成本。

## Current State

- 运行时：`engine.dispatch()` 只透传 `sound` 值（`src/client/behaviors/engine.ts:455-467`），真正分叉在 `sounds.playSelected`（`sounds.ts:339-349`）的 `voice` / `default→eventDefaultSound` / 内置 id 三路；四个内置音是 Web Audio 实时合成（`sounds.ts:60-105`、`178-200`），不是文件。
- 配置面：`shared/sound.ts:26` 的 7 值枚举、`:41` 每事件默认映射（completed→chime 等）、`shared/config.ts:98-104` 默认值、`behaviors/config.ts:49-55` 的 `.volatile()` 叶子；设置卡 `notifications-section.tsx:324-332` 的下拉是它的镜像。
- 语音：8 个预生成 mp3，`assets/voice/{zh,en}/{completed,failed,question,approval}.mp3`，宿主 `src/routes/voice.ts` 静态转发，client `voice-cache.ts` 按 `kind:locale` 缓存解码后的 AudioBuffer。
- 语言：跟随宿主 locale，`src/client/index.ts:284-293` 做 `active==='zh' ? 'zh' : 'en'` 的二值映射并订阅切换；无配置项。
- 自定义上传：已存在，`custom-audio.ts` 只校验 `audio/*` 与 2 MB，存 IndexedDB（key=kind）；上传文件优先于任何非 none 取值。
- 降级：语音失败→合成音（`sounds.ts:233-239`）、上传解码失败→所选音（`:316-335`）。

## Desired Outcome

- 每个事件行只剩「开 / 关」与「上传」，开启即播该事件的内置语音；上传了 mp3 就用上传的覆盖内置语音。
- 配置面不再存在「选哪种声音」：值域、默认映射、下拉、合成音与相应降级一并消失。
- 自定义上传仅接受 mp3（沿用 2 MB 上限与每事件一份的 IndexedDB 存储）。
- 语音语言仍跟随宿主 locale，不新增语言配置项。

## Approach

方案 A（已选）：配置面与运行时同步收窄。

- 删 `sound` 值域与 `eventDefaultSound` / `normalizeStoredSound`，事件行只留 `enabled`；`dispatch` 只判 `enabled` 与音量。
- 删 `playBuiltin` / `BUILTIN_PATTERNS` / `playSelected` 三路分叉与全部「降级到合成音」路径，只留 `playVoice(kind)` 与上传覆盖两条。
- 语音/解码失败一律静默（不再有可降级目标），错误仍经既有 `role=status` 行呈现上传类错误。
- `isSupportedAudio` 收窄为 mp3 判定；存量非 mp3 上传在读取时丢弃并清标记。
- 语言接线保持不变（宿主 locale → zh/en），仅去掉「按所选音色分流」的旁路。
- 存量配置静默归一：实测 schemastery 3.18.4 的 `Schema.resolve` 为 strict=false（`@deepseek-ai/schemastery` src/index.ts:515/812-821），未声明键被浅合并回结果、不报错、也不被表单回写或清除；因此删叶子无需 transform 或占位叶子。插件仍能从 resolved config 读到孤儿键 `sound`，据此在读取层做一次归一——`none` → `enabled=false`，其余一律按语音；settings.yaml 里的孤儿键不主动清洗（只有 namespace reset 才清）。

未选：方案 B（UI 只显示语音、配置保留七值枚举）——伪收窄，存量 chime 仍生效、测试仍要覆盖多值；方案 C（重写成单一 VoicePlayer 抽象）——为一个只播 8 个 mp3 的模块加抽象层，与最小实现偏好冲突。

## Scope

- **In**：`shared/sound.ts`、`shared/config.ts`、`behaviors/config.ts`、`client/behaviors/{sounds,custom-audio,voice-cache,engine}.ts`、`client/settings/notifications-section.tsx` 与 `.module.css`、`client/i18n/index.ts`、`client/index.ts`（仅 locale 接线处收口）、`tests/` 下受影响的 7 个 spec、`docs/limits/session-notification.md`、包 `README.md`、版本 lockstep 点位（0.5.2 → 0.6.0）。
- **Out**：不新增语言配置项；不做运行期 TTS；不保留合成音作为降级或彩蛋；不改事件触发链（`classifyEdge` / settle 时序）；不改 IndexedDB 存储结构（key 仍是 kind）；不做系统通知或 toast。

## Boundary Candidates

- 配置值域：`sound` 枚举的生死与存量值迁移路径。
- 声音实现：合成音与语音二选一后的模块边界（`sounds.ts` 还剩下什么）。
- 上传校验：格式判据（type / 后缀 / 两者组合）与存量非 mp3 文件的处置。
- 每事件行 UI：删掉下拉后一行里还剩哪些控件、试听按钮的语义（试听当前生效声音：自定义优先，否则内置语音）。

## Out of Boundary

- 宿主 locale → 语音语言的映射规则本身（保持现状，非 zh 落 en）。
- IndexedDB schema 与 2 MB 上限。
- 通知触发条件、去重与 settle 时序。
- 设置卡整体框架（属 `20261104-spec-settings-card-migration` 的既有形态）。

## Upstream / Downstream

- **Upstream**：`dsh-settings` 的 volatile 叶子投影（`configForms.get(NS)`）、`uiSession` 世代双面、`session/event` 的 `reason.kind`、`webServer.register` 的 voice 路由。
- **Downstream**：未来若要做「每事件音量」「全局总开关」「多语言音色扩展」，都以本次收窄后的单链为基座。

## Existing Spec Touchpoints

- **Extends**：无（既有 10 份 spec 全是规范体系与六面布局类，与提示音面零重叠）。
- **Adjacent**：`20261104-spec-settings-card-migration`——设置卡的框架与样式模块形态已定，本次只在其内删控件，不重排结构。

## Constraints

- **存量配置不阻断**（已实测）：旧 `settings.yaml` 的 `completed.sound: chime` 加载通过、静默保留为孤儿键，不报 ValidationError；删键不引入兼容层。设计阶段要定的是孤儿键的归一落点（读取层一次性归一 vs 不处理），不是「能不能加载」。
- **测试既有锚点**：`sounds.spec.ts` 有 5 条「失败降级到合成音」用例（:302/:446/:527/:544/:559），改静默只影响其 `oscLog` 期望，不涉及 `deps.play` 零调用类断言；`config.spec.ts:151-154` 直接断言 `parsed.completed.sound.get()`，删叶子后必须同步删改。
- **mp3 判据**：`File.type` 可能为 `audio/mpeg`、别名或空串，判据须 type ∪ 后缀（`custom-audio.ts:47/50`）；`accept` 也要补 `.mp3`，否则部分系统的文件选择器会把 mp3 灰掉。
- **资产断言**：`tests/package-assets.spec.ts` 钉住 8 个 mp3 存在且非空；语言仍两套，资产不删。
- **测试成本**：`pnpm -C packages/<pkg> test` 恒跑全包；`settings.spec.tsx` 的「下拉镜像与真源逐字一致」是强约束，删下拉必须同步删断言而不是放宽。
- **版本**：配置面收窄属 breaking 变更，走 0.6.0，lockstep 点位以 `docs/limits/session-notification.md` 与实际 grep 为准。
- **提交**：PR 一律 merge commit。
