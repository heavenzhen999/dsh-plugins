# 内部契约：dsh-session-notification

> 定位：会话事件声音提醒插件 `dsh-session-notification` 的内部实现与契约细节——事件与发声机制内部表、`/host` 语音端点表、配置与历史迁移、客户端装配与播放链、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 事件与发声机制

- **事件与语种真源** `src/shared/sound.ts`：`eventKinds = ['completed', 'question', 'approval']`（schema、设置卡字段、语音路由 `kind` 白名单、已播记忆与事件表都从它投影，增删事件只改这一处）；`langs = ['zh', 'en']`（内置语音 `assets/voice/<lang>/` 目录名、
  i18n 字典与路由 `lang` 白名单的同源）。
- **事件表**：

| 事件        | 默认开关 | 触发场景                                 |
| ----------- | -------- | ---------------------------------------- |
| `completed` | 开       | 整棵会话树停稳（一次任务结束，不论成败） |
| `question`  | 开       | agent 提问，等待你回答                   |
| `approval`  | 开       | agent 请求授权                           |

- **单一状态来源**：只读宿主 `ctx.uiSession.sessionStatus` 的每会话一行（`running` / `pendingInteraction`），并以 `ctx.sessions.list` 的列表行补 `origin` 与 `parentId`；不订阅 `session/event`、不发网络请求、不读视图可见性。旧世代宿主（≤ 0.1.6-alpha.1，只有
  `pendingInteractions`）缺 `sessionStatus` 时不启动引擎，整包静默（见 [limits](../../limits/session-notification.md)）。
- **成帧** `src/client/behaviors/status-frame.ts` 的 `statusFrameOf(statuses, rowsById)`：每行 `{ sessionId, running, parentId?, pendingKind?, pendingKey?, origin }`；`running` 缺失按空闲；`origin` 三态
  `main | subagent | unknown`（列表行缺失或形状不符 → `unknown`）；`pendingInteraction.kind` 归一：`question` / `plan-review` → `question`，`approval` → `approval`，其余（含缺失 / 未知）→ 不发挂起（`kindOfPending`）；`pendingKey` 可选。

- **完成音（`completed`）**
  - 内部判据：根子树内任一会话 `running` 即整树忙；整树由忙转闲后启动稳定窗口，到期仍空闲才派发一声；窗口内重新变忙即取消；同一空闲段最多一声；`running` 缺失按空闲；根行本帧缺席时取消窗口并静默（fail-closed）
  - 关键常量 / 源码：`SETTLE_MS = 250`（无后代的根）、`TREE_SETTLE_MS = 1200`（有后代的根）；`src/client/behaviors/engine.ts`
- **提问 / 授权（`question` / `approval`）**
  - 内部判据：`pendingInteraction` 出现或类别 / 请求标识（`kind` + `key`）更替即即时派发；同一请求不重发，`key` 换新才再次发声；无稳定窗口
  - 关键常量 / 源码：`played` 键 `sessionId\|kind\|key`，容量 `MAX_PLAY_MEMORY = 10`，插入序淘汰、命中不续命；`dispatchPending`
- **基线不补发**
  - 内部判据：引擎启动 / 刷新后的首帧只登记基线；已在等待的挂起交互与已停下的会话都不补发
  - 关键常量 / 源码：`baselined` / `firstFrame`
- **来源判据**
  - 内部判据：仅 `origin === 'main'` 放行；子代理与未知来源静默（fail-closed），挂起与完成共用同一判据
  - 关键常量 / 源码：`shouldPlay(config, kind, origin)`
- **状态表**
  - 内部判据：每会话镜像 `{ running, pendingKind, pendingKey }`，父子映射按首见登记（之后不改写）；帧内缺席的会话按已停止处理、挂起清空，父子映射保留
  - 关键常量 / 源码：`MAX_SESSIONS = 2048`，超出按插入序淘汰最老条目，并连同父子映射、所属根与挂起计时一并清除
- **根聚合**
  - 内部判据：沿父子映射上溯取根（父行从未出现则当前行自成根；父链成环时整环收敛到环内最小标识）；根忙闲 = 子树成员的忙闲并集；根的来源只取根本帧
  - 关键常量 / 源码：`rootOf` / `busyByRoot` / `rootOfLast` / `originOf`
- **配置开关**
  - 内部判据：每行 `enabled !== false` 才响（缺行按默认开启）
  - 关键常量 / 源码：`shouldPlay`；音量缺省 `DEFAULT_VOLUME = 80`（引擎内不 clamp）
- **发声链**
  - 内部判据：per-note gain（固定 1）→ master gain（音量 0–1）→ `DynamicsCompressorNode` 软限幅 → destination；限幅节点创建失败直连 destination；不做实时合成
  - 关键常量 / 源码：`src/client/behaviors/sounds.ts`；`threshold = -1`、`knee = 6`、`ratio = 16`、`attack = 0.003`、`release = 0.25`
- **解析优先级**
  - 内部判据：关闭行开关 → 绝不出声；否则「已上传音频」优先于内置语音；已上传音频解码 / 播放失败静默跳过、不回退内置语音
  - 关键常量 / 源码：`playResolved(kind, cfg)`（实播与试听共用）；内置语音取字节与解码见 `voice-cache.ts`
- **autoplay 解锁**
  - 内部判据：首次发声前需一次用户手势：设置页点任一事件行的「试听」在用户手势链内调 `unlockAudio`（`suspended` 时 `resume`，失败吞掉），再走 `playResolved`
  - 关键常量 / 源码：`previewKindSound` / `unlockAudio`；被系统拦截时静默无音

- **播放链细节**（`src/client/behaviors/sounds.ts`）：`AudioContext` 懒建单例；构建失败静默返回 `false`，本次不发声。主音量 `normalizeVolume`：`volume / 100`，非有限值回落当前主音量，越界收敛到 `[0, 1]`；`masterVolume` 默认 `0.8`（= 配置默认 `80`）。
  `playKindSound` 与 `previewKindSound` 捕获全部异常，静默纪律：播放异常永不向上抛。
- **语音缓存**（`src/client/behaviors/voice-cache.ts`）：`voiceEndpoint(kind, locale)` 拼成 `${VOICE_ENDPOINT_PATH}?kind=${kind}&lang=${locale}&t=${Date.now()}`；`loadVoiceBuffer` 先查 Map 缓存（键
  `` `${kind}:${locale}` ``，缓存解码后的 `AudioBuffer`——`decodeAudioData` 会 detach 入参，不能缓存字节），命中不再请求；`fetch` 非 2xx 直接抛错；`fetch` 不可用抛错。任何失败由调用方静默吞掉本次播放。
- **自定义音频**（`src/client/behaviors/custom-audio.ts`）：IndexedDB 库 `dsh-session-notification`、store `custom-audio`、`DB_VERSION = 1`；键 = 事件名，每事件单槽。`MAX_CUSTOM_AUDIO_BYTES = 2 * 1024 * 1024`；`MP3_TYPES` =
  `audio/mpeg`、`audio/mp3`、`audio/x-mp3`、`audio/mpeg3`、`audio/x-mpeg-3`、`audio/mpg`；`isMp3Audio` 要求 `size ≤ 2MB` 且 MIME（去空白转小写）命中 `MP3_TYPES` 或文件名（小写）以 `.mp3` 结尾。`putCustomAudio` 先单独判体积（超限抛
  `uploadTooLarge`）再判 mp3（抛 `invalidAudio`），写记录 `{ blob, name, type, size, updatedAt }`（`updatedAt` 为 ISO 时间）；`getCustomAudio` 无记录回 `null`，存量非 mp3 记录 best-effort 删除并回 `null`；`deleteCustomAudio` 幂等（key
  不存在不抛）。`CustomAudioError` 携带 locale 键 `key`，设置卡按 `instanceof` 判定后经 `t()` 翻译。失败映射：`QuotaExceededError` → `audioErrorQuota`；`NotFoundError` / `InvalidStateError` → `audioErrorUnavailable`；其余事务错误 →
  `audioErrorSaveFailed`；打开阶段另映射 `audioErrorNoIndexedDb`（无 `indexedDB`）、`audioErrorOpenFailed`（open 抛错或请求失败）、`audioErrorBlocked`（`onblocked`）。

## 2 `/host` 语音端点

`/host` = **宿主侧调用机制**（host realm），**不是**斜杠命令；命令面专指宿主 `ctx.commands.register` / 客户端 `ctx.commandUi.register`，本包两条都未用，也未向模型暴露任何工具。

host 半区 `src/host/index.ts`：`inject = ['webServer']`，从模块根原样再导出 `Config` schema 供 Host 派生设置表单；根代理 `src/index.ts` 只做 `export * from './host/index.ts'`；`apply(ctx)` 只装配语音路由（`ctx.effect` 内），`webServer` 缺失或 `register` 不是函数时静默跳过、不抛错；
disposer 逐条注销路由。路由面仅一条（`src/host/routes/index.ts` 的 `makeRoutes()` → `[makeVoiceRoute()]`）。

| 方法 / 路径                                                                                               | 出参                                                                               |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `GET\|HEAD /dsh-session-notification/voice?kind=<completed\|question\|approval>&lang=<zh\|en>&v=<版本段>` | `audio/mpeg` 字节流（`200`）；非法参数 / 缺失资产 → `404`，非 `GET`/`HEAD` → `405` |

- 路径常量 `VOICE_ENDPOINT_PATH` 唯一真源在 `src/shared/protocol.ts`；处理器工厂 `createVoiceHandler(opts)`（`src/host/routes/voice.ts`）的判定顺序：方法（非 `GET` / `HEAD` → `405` + `Allow: GET, HEAD`）→ 查询参数（`kind` / `lang`
  缺一或不在白名单 → `404`；白名单取自 `eventKinds` / `langs`）→ 路径穿越守卫（目标解析后不在 `assetRoot` 内 → `404`）→ 读资产 `assets/voice/<lang>/<kind>.mp3`（默认根 `lib/index.js` 同级 `assets/voice/`）→ 读失败 → `404`。
- 响应头：`content-type: audio/mpeg`、`content-length`、`cache-control: private, max-age=31536000, immutable`、`x-content-type-options: nosniff`、`content-disposition: inline`；`HEAD` 只回头（`200` 空体）；不做 `Range`
  / `ETag` 协商；`v` 段只服务浏览器缓存键轮换，host 不校验其取值。
- 端点只读、不返回任何会话内容；错误细节不回给浏览器（`404` 折叠）。`VoiceEndpointOptions` 允许注入 `assetRoot` / `readVoice`（测试用）。

## 3 配置内部契约与历史变更

- **schema 与默认值**：`src/host/behaviors/config.ts` 的 `Config` 为 `volume`（`z.number().min(0).max(100).default(80).volatile()`）加三条事件行（`z.object({ enabled: z.boolean().default(true).volatile() })`），事件行以
  `.default({ enabled })` 收口；字段与默认值全部取自 `src/shared/config.ts` 的 `CONFIG_FIELD_TABLE` / `CONFIG_DEFAULTS`，schema 文件不写字段键与数字字面量。`defaultConfig` 逐行拷贝事件行（不与 `CONFIG_DEFAULTS` 共享可变行对象）。`src/client/**`
  不得以任何形式引用 `src/host/behaviors/config.ts`（含 `import type`），否则校验库 `@deepseek-ai/schemastery` 被拖进 client bundle；client 只从 `src/shared/config.ts` 取值与类型。
- **共用面单表**（`src/shared/config.ts`）：`CONFIG_FIELD_TABLE` 顺序即设置卡渲染顺序（音量在首位，其后按 `eventKinds` 顺序为 `completed` / `question` / `approval`）；行形态 `slider`（`key: 'volume'`、`min: 0`、`max: 100`、`unit: '%'`、
  `labelKey: 'volume'`、默认 `80`）与 `boolean`（`key: kind`、`path: [kind, 'enabled']`、默认 `true`、`labelKey: kind`）；`configFieldOf(key)` 取表内行（缺行属内部错误，直接抛）；`CONFIG_DEFAULTS` 由表派生并 `satisfies ConfigValues`；值面
  `ConfigValues` 字段全部必填、`Config = Partial<ConfigValues>`；host 侧 `HostConfig` 每字段为 `Volatile` 引用（读取即 `.get()`）。
- **命名空间与身份**：settings 命名空间 = profile 条目 id `heavenzhen999-dsh-session-notification`（`cordis.patch.yml` 插入行 `id:`），也是 client 字典 `NS`（`src/client/i18n/index.ts`）与 `configForms.get(NS)` 的取数入参；bundle patch 行 `name` 为包名 `@heavenzhen999/dsh-session-notification`。按包配置槽 key 逐字取 `package.json` 的
  `name`（`@heavenzhen999/dsh-session-notification`），与设置命名空间不是同一个字符串。
- **配置页注册**：`src/client/index.ts` 在 `configForms` 可用时以
  `registerBundleConfigPage(ctx, { packageName: '@heavenzhen999/dsh-session-notification', namespace: NS, fields: CONFIG_FIELDS, card: SettingsCard })` 注册（共享注册器把卡注入宿主槽 `plugins.bundle.config`，
  槽 key = `packageName`，详见 [配置页整包配置槽契约](../配置页整包配置槽契约.md)）；`configForms` 缺席（宿主裁剪 `ui-settings`）时不注册、不抛错；注册项不带 `order`，卡序由宿主决定。
- **字段规格与设置卡**（`src/client/components/settings/settings-card.tsx`）：`CONFIG_FIELDS = [VOLUME_SPEC, ...eventKinds.map((kind) => EVENT_FIELDS[kind])]`；音量 `kind: 'slider'`，事件行 `kind: 'boolean'` 并带
  `path: [kind, 'enabled']`；四行均经共享 `SettingsFieldRow` 渲染（`rowLabels` 提供复位 / 非法值 / 凭据四句，凭据分支本包不可达）。草稿由共享页按字段投影（`state.field(field)`），卡只读 `state.field(...).text` / `.invalid`，保存唯一入口是宿主配置页底部操作行；
  卡内不持有第二份草稿。`configValuesOf(raw)` 把命名空间扁平值逐字段兜底回 `CONFIG_DEFAULTS`；运行主音量经 `useEffect` 跟随已保存的 `value.volume` 调 `setMasterVolume`，事件行试听取音量输入框草稿（`draftVolumeOf`：合法数字直接用，空或非法回落已保存值）。事件行结构为
  `SettingsFieldRow` 下方同级动作区（`role="group"` 带事件名）：「试听」调 `previewKindSound(kind, { volume })`；隐藏 `<input type="file" accept=".mp3,audio/mpeg">` 选中即进 `uploadFile`（一行独立 `uploading` 标记与 `uploadLocks` 锁，
  重入忽略）；成功记文件名（展示文案 `t(KEY.uploaded)`，文件名放 `title`）并出「清除」；失败经 `fmt(t(KEY.uploadError), { msg })` 写入行内常驻 `role="status"`；清除失败同样写 `role="status"`；挂载时串行读三类已上传标记（失败静默 → 无标记）。
- **读值与历史键归一**（`src/client/index.ts`）：设置值由 dsh 原生 settings 系统持久化并在标签页间同步；`configOf(raw)` 对缺字段逐类回落 `CONFIG_DEFAULTS`；`volume` 只在为数字且落在 `[0, 100]` 时采用，否则回默认 `80`；事件行
  `enabled = r?.enabled ?? fallback.enabled`，但读到存量旧键 `sound === 'none'` 时归一为 `enabled: false`（仅读取投影、不写回）；其余旧音色值按语音处理（走 `enabled`）。`startLegacyMuteMigration(scope)` 在每次加载（`configForms.get(NS)` 可用时）
  一次性迁移：快照 `ready` 且某事件行仍带旧 `sound: 'none'` 时，经同一 `scope.mutate`（缺席回落 `scope.set`）写入 `{ enabled: false }` 并 `unset` 旧 `sound` 键；幂等判据 = 该行仍带 `sound: 'none'`（不会把用户之后写入的 `enabled: true` 压回 `false`）；
  写失败静默，下次加载仍按读取侧归一；快照 `unavailable` 时结束迁移。
- **历史版本变更记录**（原 README 升级注意，按版本保留）：
  - v0.1.0：`settings.yaml` 中可能残留 `mainSessionOnly` 键；自 v0.2.0 起静默保留、不影响功能，插件不读、不写、不清理它；如需清除，手动编辑 `$DSH_HOME/settings.yaml`（默认 `~/.dsh/settings.yaml`）删除该键。
  - v0.2.0 → v0.3.0：设置项键名与取值不变（命名空间当前为 `heavenzhen999-dsh-session-notification`），无需迁移 `settings.yaml`；变化在设置界面——迁入插件配置区的「声音提醒」卡（暂存 + 保存，未保存时卡头有未保存标记）。
  - v0.3.0 → v0.4.0：键名与命名空间不变，`settings.yaml` 无需迁移；遗留 `sound: custom` 读取时自动归一为内置语音；语音资产 `assets/` 随包发布，无需额外操作。
  - v0.5.1 → v0.5.2：适配 dsh `0.1.6-alpha.2`（`ui-session` 以每会话一行 `sessionStatus.pendingInteraction` 取代独立的 `pendingInteractions` 快照）；该版本口径为装配层按宿主世代自动归一、旧版宿主（≤ 0.1.6-alpha.1）行为不变（此口径已被 v0.7.0 取代，见下条）；
    设置键与命名空间不变，无需迁移。
  - v0.5.2 → v0.6.0（**breaking**）：每行 `sound` 键删除，该行只剩 `enabled` 开关，开启即播该事件的包内语音，上传 mp3 覆盖内置语音；存量 `sound: none` 一次性归一为 `enabled: false` 并清掉该行旧键，其余旧音色值按语音处理；命名空间不变，无需手工迁移。
  - v0.6.0 → v0.7.0（**breaking**）：失败事件（`failed`）及语音资产 `assets/voice/{zh,en}/failed.mp3` 移除，事件只剩完成 / 提问 / 授权三类；判定改为只读宿主 `uiSession.sessionStatus` 的每会话一行（`running` / `pendingInteraction`）做相邻两帧行差分，不再订阅
    `session/event`，不再有 kind 校准端点与树级等待；旧世代宿主（≤ 0.1.6-alpha.1，只有 `pendingInteractions`）不再适配——引擎不启动、整包静默、不报错；存量 `settings.yaml` 的 `failed` 行被忽略而不报错（可手动删除），命名空间与其余键不变，无需迁移。

## 4 客户端装配与国际化

- **组装根** `src/client/index.ts`：`inject = ['slots', 'locale', 'sessions', 'configForms', 'uiSession']`；`apply(ctx)` 依次：
  1. 字典注册：`ctx.effect` 内 `registerPluginLocale(ctx.locale, NS, dictionaries)`（模块声明合并 `LocaleNamespaceMap[NS] = NotificationsKey`）。
  2. 配置页注册：`configForms` 可用时 `registerBundleConfigPage(...)`（见 §3）。
  3. 旧静音迁移：`configForms.get<ConfigValues>(NS)` 存在时 `startLegacyMuteMigration(scope)`。
  4. locale 接线：`setActiveLocale(ctx.locale.getLocale().active === 'zh' ? 'zh' : 'en')` 并订阅 `ctx.locale.subscribe(sync)`。
  5. 会话状态入口：`uiSession?.sessionStatus` 为 `undefined` 时直接返回（不启动引擎、不订阅、不发声、不抛错）；否则在 `ctx.effect` 内 `startEngine({ getConfig, statusSubscribe, play, schedule })`。`getConfig` 只在 settings scope 快照
     `status === 'ready'` 时取 `snap.value`，否则给 `undefined` 经 `configOf` 兜底；`statusSubscribe` 同时订阅 `statusSource` 与 `ctx.sessions.list` 两个快照（父行晚于子行出现时也要重成帧），并在同一原子单元内建立两订阅与首帧，任一步抛错先释放已建订阅再抛；`schedule` 用
     `setTimeout` 并返回取消函数；`play` 为 `playKindSound(kind, cfg)`。
- **国际化** `src/client/i18n/index.ts`：`NS`、`KEY`（键字面量只写一遍，`NotificationsKey = (typeof KEY)[keyof typeof KEY]`）、`zh` / `en` 字典均 `satisfies Record<NotificationsKey, string>`，`dictionaries` 再锁
  `Record<Lang, Record<NotificationsKey, string>>`；框架壳文案键取共享 `SHELL_KEY` / `SHELL_TEXT_ZH` / `SHELL_TEXT_EN`（复位按钮用宿主词典「恢复默认」）；`fmt` 从共享包再导出（`{name}` 插值，缺参原样保留）。
- **槽位座位与样式垫片**：`src/client/contracts/slot-contract.ts` 为官方 keyed 槽 `settings.plugin.item` 声明 `SlotMap` 座位（`kind: 'keyed'`、`scope: 'root'`、`owner: SettingsPluginItemOwnerProps`，四包逐字镜像文件）；
  `css-modules.d.ts` 提供 `*.module.css` / `*.css` 模块声明；卡片样式在 `src/client/components/settings/settings-card.module.css`。

## 5 源码与测试布局

- **入口与共用面**：`packages/dsh-session-notification/src/host/index.ts`（host 组合根，原样再导出 `Config`）、`src/index.ts`（根代理）、`src/client/index.ts`（browser 组装根）；`src/shared/config.ts`、`src/shared/protocol.ts`（`VOICE_ENDPOINT_PATH`）、`src/shared/sound.ts`。
- **host 行为与路由**：`src/host/behaviors/config.ts`（`Config` schema、`defaultConfig`）；`src/host/routes/index.ts`（`makeRoutes`）、`src/host/routes/voice.ts`（`createVoiceHandler`、`makeVoiceRoute`、
  `VOICE_ENDPOINT_PATH`、`VoiceEndpointOptions`、`VoiceWebRoute`、`VoiceEndpointBus`）。
- **client 行为**：`src/client/behaviors/status-frame.ts`（`statusFrameOf`、`kindOfPending`、`OriginEvidence`、`StatusRow`）、`engine.ts`（`startEngine`、`shouldPlay`、`MAX_SESSIONS`、`MAX_PLAY_MEMORY`、
  `SETTLE_MS`、`TREE_SETTLE_MS`）、`sounds.ts`（`playKindSound`、`previewKindSound`、`setMasterVolume`、`setActiveLocale`、`unlockAudio`）、`voice-cache.ts`（`voiceEndpoint`、`loadVoiceBuffer`）、
  `custom-audio.ts`（`MAX_CUSTOM_AUDIO_BYTES`、`MP3_TYPES`、`isMp3Audio`、`putCustomAudio`、`getCustomAudio`、`deleteCustomAudio`、`CustomAudioError`）。
- **client 设置与契约**：`src/client/components/settings/settings-card.tsx`（`SettingsCard`、`CONFIG_FIELDS`、`SettingsScopeLike`）与 `settings-card.module.css`
  `src/client/i18n/index.ts`；
  `src/client/contracts/slot-contract.ts`、`css-modules.d.ts`。

| 目录 / 文件             | 职责                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| `src/host/index.ts`      | host 组合根：`inject = ['webServer']`，只注册语音路由                                                           |
| `src/index.ts`          | 根代理：只做 `export * from './host/index.ts'`                                                                  |
| `src/host/behaviors/`        | `config.ts`（schema 与 `defaultConfig`）                                                                        |
| `src/host/routes/`           | `index.ts`（单路由面清单）、`voice.ts`（语音字节转发处理器与工厂）                                              |
| `src/shared/`           | `config.ts`（单表与值面）、`protocol.ts`（路径常量）、`sound.ts`（事件与语种真源）                              |
| `src/client/behaviors/` | `status-frame.ts`、`engine.ts`、`sounds.ts`、`voice-cache.ts`、`custom-audio.ts`                                |
| `src/client/components/settings/`  | `settings-card.tsx` 与 `settings-card.module.css`                                               |
| `src/client/i18n/`      | `index.ts`（`NS` / `KEY` / `zh` / `en` / `dictionaries`）                                                       |
| `src/client/contracts/` | `slot-contract.ts`（keyed 槽座位）、`css-modules.d.ts`                                                          |
| `assets/voice/{zh,en}/` | 每语种 `completed.mp3` / `question.mp3` / `approval.mp3` 各一份（共 6 个，`tests/package-assets.spec.ts` 守护） |

包根另有 `cordis.patch.yml`（web profile 插入行，`id: heavenzhen999-dsh-session-notification`、`name: '@heavenzhen999/dsh-session-notification'`）、`locale/zh.json` 与 `locale/en.json`（locale 元数据标题「声音提醒」/「Sound
notifications」与描述，由 `tests/locale-meta.spec.ts` 守护）、`tsconfig.json`、`tsconfig.build.json`、`tsdown.config.ts`、`vitest.config.ts`。

### 测试布局

- **测试基座**：`packages/dsh-session-notification/vitest.config.ts`；测试命令 `pnpm -C packages/dsh-session-notification test` 恒跑全包（`-- <name>` 过滤不生效）；需要 DOM 的 spec 用文件头 `// @vitest-environment jsdom` 切换；替身在
  `tests/stubs/`（`dsh-host-webserver.ts`、`fake-indexeddb.ts`、`session-notification-assembly.ts`、`ui-primitives.ts`）。
- **host 侧**：`tests/host/routes/host-entry.spec.ts`（宿主组合根、语音单路由注册与静默跳过）、`tests/host/routes/voice.spec.ts`（`createVoiceHandler` 方法 / 参数 / 路径穿越 / 读失败 / 响应头与 `HEAD`，以及真实 `apply(ctx)` 装配）。
- **共用面与元数据**：`tests/host/behaviors/config.spec.ts`（schema、单表行与越界访问）、`tests/host/behaviors/scaffold.spec.ts`、`tests/package-assets.spec.ts`（`files` 含 `assets` 与 6
  个语音资产存在非空）、`tests/locale-meta.spec.ts`。
- **client 引擎与状态帧**：`tests/client/behaviors/status-frame.spec.ts`（帧承载全部会话行、运行标志、挂起类别归一、`kindOfPending` 矩阵）、`tests/client/behaviors/engine.spec.ts`（行差分、整树聚合、可注入延时稳定窗口、挂起通道、`shouldPlay` 矩阵）、
  `tests/client/behaviors/e2e-playback.spec.ts`（真实装配 + 引擎 + 帧构建的发声、五条静默路径与整树空闲回归）、`tests/client/behaviors/e2e-resolution.spec.ts`（已上传音频 > 内置语音 > 静默）、`tests/client/behaviors/sounds.spec.ts`（播放链、音量与语言）、
  `tests/client/behaviors/custom-audio.spec.ts`（IndexedDB 单槽读写与校验）。
- **client 设置与装配**：`tests/client/components/settings/settings.spec.tsx`（按包配置槽注册、音量滑块草稿、事件行与上传中态、字段行与常驻复位、只读部署、默认值单一真源、值域镜像与字典）、`tests/index.spec.ts`（命名空间类型面）
  `tests/client/behaviors/alpha2-compat.spec.ts`（宿主世代兼容：只有
  `sessionStatus` 激活、旧世代不激活、两面皆缺 fail-open、订阅建立原子性）、`tests/client-inject.spec.ts`（inject 契约与守卫）、`tests/client/i18n/config-page-keys.spec.ts`（框架文案键面与取词）、
  `tests/client/i18n/copy-audit.spec.ts`（文案字典命中率、自拟整句与无拼句）。
