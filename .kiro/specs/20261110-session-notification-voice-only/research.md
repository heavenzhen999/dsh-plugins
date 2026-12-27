# 调研与设计决策

## 概要

- **功能**：`20261110-session-notification-voice-only`
- **调研范围**：扩展（既有插件内的提示音面收窄），采用轻量发现流程
- **关键发现**：
  - 值域真源在 `src/shared/sound.ts`（55 行，零依赖叶子）：`soundChoices` 七值、`storedSoundChoices` 加遗留 `'custom'`、`eventDefaultSound` 每事件映射、`normalizeStoredSound` 归一；schema 侧 `src/behaviors/config.ts:49-55` 用 `z.union([...storedSoundChoices])` 承载宽度。
  - 运行时分叉只有一处：`src/client/behaviors/sounds.ts:339-349` 的 `playSelected` 三路（`voice` / `default→eventDefaultSound` / 内置 id）；`engine.ts:455-467` 只透传 `sound`。四个内置音是 Web Audio 实时合成（`sounds.ts:60-105`、`178-200`），不是资产。
  - schemastery 3.18.4 对未声明键**非严格**：`Schema.resolve(..., strict=false)` 把未知键浅合并回结果（`src/index.ts:515/812-821`），loader → cordis `~standard.validate` 只在 `issues` 非空时报错。删 `<kind>.sound` 不会让旧 `settings.yaml` 加载失败。
  - 降级共三处：语音失败→合成音（`sounds.ts:233-239`）、上传解码失败→所选音（`:316-335`）、IndexedDB 不可用→内置音（`:327-331`）；对应 5 条断言在 `tests/client/behaviors/sounds.spec.ts:302/446/527/544/559`。
  - 上传能力已存在（`custom-audio.ts`，IndexedDB key=kind，2 MB 上限，仅校验 `audio/*`）；语言跟随宿主 locale（`client/index.ts:284-293`），非 zh 一律落 en。

## 调研日志

### 值域与配置面

- **背景**：需求要求「不再有选音色这层切换」，需要确认值域、默认值、schema、UI 镜像四处的耦合面。
- **发现**：值域四处派生——`shared/sound.ts`（真源）→ `shared/config.ts` 的类型面（`EventRow.sound` 四个接口）→ `behaviors/config.ts:49-55` 的 union → 设置卡 `notifications-section.tsx:94/270/324-332` 的下拉镜像。测试 `settings.spec.tsx:699` 钉住「下拉选项与真源逐字一致」。
- **影响**：删值域必须四处同改，且要删断言而不是放宽断言；`EventRow` 收窄后 `CONFIG_DEFAULTS` 与三个 `Host*` 类型同步收窄。

### 未知键行为（schemastery 3.18.4）

- **背景**：删掉 `<kind>.sound` 叶子后，旧 `settings.yaml` 里 `completed.sound: chime` 会不会让插件加载失败。
- **参考来源**：`@deepseek-ai/schemastery@3.18.4` 的 `src/index.ts:515`（`strict = false`）、`:812-823`（object 分支）、`:821`（`if (!strict) merge(result, data)`）；harness `vendor/cordis/src/fiber.ts:50-62` 与 `vendor/loader/src/config/entry.ts:169`。
- **发现**：未知键被浅合并回结果，不报错、不丢弃；`dsh-settings` 的表单写入走 path ops，不回写也不清除未声明键。
- **影响**：不需要 transform / 占位叶子 / 加载前清洗；但插件从 resolved config 仍能读到孤儿键，可据此做一次性归一。

### mp3 判定

- **背景**：上传从 `audio/*` 收窄为 mp3。
- **参考来源**：MDN `Blob.type`；Windows 注册表与 shared-mime-info 的 mp3 别名。
- **发现**：`File.type` 可能是 `audio/mpeg`、`audio/mp3`、`audio/x-mp3`、`application/octet-stream` 或空串。
- **影响**：判据取 `type ∪ 后缀`（任一命中即接受），真假由 `decodeAudioData` 兜底；`accept` 属性同时补 `.mp3`。

### 测试锚点

- **发现**：`sounds.spec.ts` 观测面是 fake AudioContext 的 `oscLog` / `decodeCalls` / `startedSources`，不注入 `play` dep；改静默只让 5 条降级断言的 `oscLog` 期望失效，不触及其它零调用断言。`config.spec.ts:151-154` 直接断言 `parsed.completed.sound.get()`，删叶子后必须删改。
- **影响**：测试改造是可枚举的，不需要重写观测手段。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
|------|------|------|-------------|------|
| A. 配置面与运行时同步收窄 | 删值域、删合成音与降级、单链语音 + 上传覆盖 | 配置与行为一致，无死值；测试矩阵变小 | 动 schema、8 处测试、版本 0.6.0 | 选定 |
| B. UI 只显示语音、配置保留多值 | 只改设置卡与运行时分支 | diff 最小 | 伪收窄：存量 chime 仍生效，测试仍覆盖多值 | 否决 |
| C. 重写为单一 VoicePlayer 抽象 | 合并 sounds/custom-audio/voice-cache | 模块内聚 | 为一个只播 8 个 mp3 的模块加抽象层 | 否决 |

## 设计决策

### 决策：删除 `sound` 值域而非保留只读占位

- **背景**：需求 2.1 要求每行只有开关与上传；需求 5.1 要求旧值不阻断。
- **考虑过的备选**：① 保留 `sound` 叶子恒等于 `'voice'`（写回时归一）；② 直接删叶子。
- **选定的做法**：删 `soundChoices` / `storedSoundChoices` / `eventDefaultSound` / `normalizeStoredSound` 与 schema 叶子；`EventRow` 只留 `enabled`。
- **理由**：实测删键不触发校验错，保留占位叶子的唯一收益（防旧值报错）不存在，反而留下「配置里有、行为里没有」的死字段。
- **取舍**：settings.yaml 中的孤儿键永久留存（只有 namespace reset 才清）；接受，因为不回写、不影响行为。
- **后续事项**：实现时确认 `config.spec.ts` 与 `settings.spec.tsx` 的镜像断言同步删除而非放宽。

### 决策：语音失败一律静默，删除全部降级目标

- **背景**：需求 1.6 要求语音不可加载时静默跳过。
- **考虑过的备选**：① 保留合成音仅作失败兜底；② 失败重试一次后再静默。
- **选定的做法**：删除 `BUILTIN_PATTERNS` / `playBuiltin` 与三处降级，`playVoice` 失败直接吞掉。
- **理由**：需求明确「不再有普通提示声」，保底音与之一致性冲突；重试无收益（同一资源、同一网络）。
- **取舍**：语音资产缺失时用户听不到任何声音，只有不发声这一种表现；由 `docs/limits` 记录该缺口。
- **后续事项**：5 条降级断言改为「零 oscillator + 零 source + 不抛」。

### 决策：上传判据取 type ∪ 后缀，每事件独立

- **背景**：需求 3.1 只接受 mp3；需求 3.5 要求事件间互不影响。
- **选定的做法**：`isSupportedAudio` 改为 `isMp3Audio`：`type` 命中 mp3 别名集合，或 `name` 后缀为 `.mp3`；存储结构不变（key=kind）。
- **理由**：`File.type` 不可靠（空串与 octet-stream 常见），只判 type 会误拒真 mp3。
- **取舍**：后缀可伪造，真伪由解码兜底。
- **后续事项**：`accept` 补 `.mp3`。

### 决策：孤儿键归一放在配置读取层

- **背景**：需求 5.2 要求旧 `none` 归一为关闭，而旧值已不在 schema 内。
- **选定的做法**：在 client 组装 `Config` 的位置读原始 `sound` 字段（resolved config 仍带），仅当值为 `'none'` 时把该行 `enabled` 置 false；其余旧值忽略。
- **理由**：不加迁移脚本、不改 settings.yaml；归一逻辑单点、可测。
- **取舍**：孤儿键继续留在磁盘上，属可接受的脏值。
- **后续事项**：归一函数只读不写，避免与表单保存路径竞争。

## 风险与缓解

- **设置卡镜像断言会红**：`settings.spec.tsx:699` 的下拉一致性断言、`:345` 的「7 项下拉」断言同步删除，不改成弱断言。
- **`EventRow` 收窄击穿既有消费面**：`Config` 顶层字段保持可选（engine 的零配置语义），只收窄叶子。
- **静默降级后问题不可见**：`docs/limits/session-notification.md` 记录「语音不可用 = 无声」，不做 UI 提示。
- **版本 lockstep 漏点**：改版本前用 `grep -rn 'v0.5.2'` 复核包内与 `docs/limits`、根 README。

## 参考资料

- `packages/dsh-session-notification/src/shared/sound.ts`、`src/shared/config.ts`、`src/behaviors/config.ts`、`src/client/behaviors/sounds.ts`、`src/client/index.ts`
- `@deepseek-ai/schemastery@3.18.4` `src/index.ts:515/812-823`
- harness `vendor/cordis/src/fiber.ts:50-62`、`vendor/loader/src/config/entry.ts:169`
- MDN `Blob.type`
