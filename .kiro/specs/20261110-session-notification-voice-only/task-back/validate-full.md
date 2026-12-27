# 特性级校验

RC=0 ｜ 失败清单=无 ｜ 退出码=0

任务：`tasks.md` 任务 6.1「全量套件与覆盖矩阵」。
执行工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-b0c61c94`（git worktree，`node_modules` 已装）。
边界：只跑命令 + 写本文件；未改任何生产代码、测试与 `tasks.md`，未创建提交。

路径简写：`P` = `packages/dsh-session-notification`。

## 全量套件

**命令（仓根，一次运行）**：`pnpm test > /tmp/validate-full-test.log 2>&1; echo RC=$?`

| 项 | 值 |
| --- | --- |
| 退出码 | **0** |
| 失败清单 | **无**（0 个失败用例、0 个失败 spec 文件） |
| 包数 | 8（`dsh-plugin-shared`、`dsh-figma-mcp`、`dsh-open-in-editor`、`dsh-cost-panel`、`dsh-session-notification`、`dsh-ui-plus`、`dsh-git-worktree`） |
| 合计 | 164 个 spec 文件 / **3195 条用例全通过** |
| 本特性包 | `P`：13 文件 / **213 条用例全通过**（与 `smoke.md` 记录的 213 口径一致） |
| 日志 | `/tmp/validate-full-test.log`（478 行） |

逐包汇总（全部 `passed`）：

| 包 | Test Files | Tests |
| --- | --- | --- |
| dsh-plugin-shared | 15 | 157 |
| dsh-figma-mcp | 18 | 430 |
| dsh-open-in-editor | 23 | 346 |
| dsh-cost-panel | 26 | 739 |
| dsh-session-notification | 13 | 213 |
| dsh-ui-plus | 7 | 55 |
| dsh-git-worktree | 40 | 939 |

日志里出现的两处 `FAIL` / `Error:` 字样**不是失败**，已逐条核对：

- `dsh-figma-mcp` 第 80 行：用例名本身就叫「注入负例：…同一断言 FAIL 并打印超限字节数」，是该套件的设计负例。
- `dsh-git-worktree` 第 156/166/177/…：`Error: Objects are not valid as a React child` 是错误边界用例**主动捕获并断言**的 stderr 输出，同套件 `Tests 939 passed (939)`。

## 需求覆盖矩阵

| 需求 ID | 实现位 | 测试位 | 是否满足 |
| --- | --- | --- | --- |
| 1.1 | `P/src/client/behaviors/sounds.ts:184`（`playKindSound`）→ `:120-137`（`playVoice` 取内置语音并播） | `P/tests/client/behaviors/sounds.spec.ts:283`「getCustomAudio → null → 播该 kind 内置语音」、`:216-266`（四事件各「单一语音播放源」）；装配面 `P/tests/client/client-inject.spec.ts:532`（G6 真链发 `kind=completed&lang=zh`） | 满足 |
| 1.2 | `P/src/client/behaviors/engine.ts:461`（`row.enabled === false → return false`）、`:458`（`shouldPlay`） | `P/tests/client/behaviors/engine.spec.ts:287`「E10 静音配置：enabled=false → play 零调用（含 pending 通道）」 | 满足 |
| 1.3 | `P/src/client/behaviors/sounds.ts:193-212`（`playResolved`：命中上传先播上传，否则 `playVoice`）、`P/src/client/behaviors/custom-audio.ts:165`（`getCustomAudio`） | `P/tests/client/behaviors/sounds.spec.ts:330`「上传优先级：命中上传槽即播上传音频、不播内置语音」、`:543`「有上传音频 → 播上传音频且不发语音请求」 | 满足 |
| 1.4 | `P/src/client/behaviors/sounds.ts:41`（`normalizeVolume`）、`:97`（`applyMasterVolume`）、`:194`（`playResolved` 首行应用音量） | `P/tests/client/behaviors/sounds.spec.ts:268`「volume 0 → master gain 归零…无可闻输出」、`:362`「越界/非法 volume 收敛到 [0,1]」 | 满足 |
| 1.5 | `P/src/client/behaviors/sounds.ts:193-213`（唯一素材选择链：一次调用只落一个源，`return` 互斥分支） | `P/tests/client/behaviors/sounds.spec.ts:216-266`（四个 kind + 兜底均断言「单一播放源、零 oscillator」） | 满足 |
| 1.6 | `P/src/client/behaviors/sounds.ts:121-136`（`catch` 静默，不降级不抛）、`:186-189`、`:200-202` | `P/tests/client/behaviors/sounds.spec.ts:502`（路由 404）、`:516`（fetch 抛错）、`:529`（decode reject）、`:410`（构造抛错）均断言「零播放源、零抛出」 | 满足 |
| 2.1 | `P/src/client/components/settings/notifications-section.tsx:273-345`（每行仅 Switch + 试听 + 上传）、`P/src/client/i18n/index.ts:37-68`（`KEY` 无任何 `sound*` 键）、`P/src/behaviors/config.ts:63`（schema 无音色叶子） | `P/tests/client/components/settings/settings.spec.tsx:341`「每行只有开关/试听/上传三段控件，无音色下拉（需求 2.1）」、`:265`（默认渲染 4 Switch + 试听/上传）；`P/tests/behaviors/config.spec.ts:82`「四行默认恰为 `{ enabled: true }`」 | 满足 |
| 2.2 | `P/src/client/components/settings/notifications-section.tsx:186`（`previewKindSound(kind, { volume })`）、`P/src/client/behaviors/sounds.ts:219-231`（试听 = 解锁 + 同一 `playResolved`） | `P/tests/client/components/settings/settings.spec.tsx:508`「试听唯一入口 previewKindSound，只传音量」；`P/tests/client/behaviors/sounds.spec.ts:558/572/590`（试听与实播同链，无上传/有上传两态） | 满足 |
| 2.3 | `P/src/client/components/settings/notifications-section.tsx:280`（`commitPath([kind,'enabled'])`）、`:258`（`commit('volume')`）、`P/src/behaviors/config.ts:63-76`（叶子 `.volatile()` 投影） | `P/tests/client/components/settings/settings.spec.tsx:319`「音量滑块 → 单段写 `commit("volume", n)` → `scope.set`」、`:361`「写入被接受 → 行内已更新」；`P/tests/client/client-inject.spec.ts:658`（G10：卡里开启后二次加载不被压回 = 持久化生效） | 满足 |
| 3.1 | `P/src/client/behaviors/custom-audio.ts:59`（`isMp3Audio`）、`:183`（`putCustomAudio` 拒绝非 mp3 并抛可读错误）、`P/src/client/components/settings/notifications-section.tsx:199-201` | `P/tests/client/behaviors/custom-audio.spec.ts:138`「非 mp3（audio/wav）→ throw 且不落库」、`:168/:172`（后缀兜底负例）；`P/tests/client/components/settings/settings.spec.tsx:479`（行内 `role=status` 报错） | 满足 |
| 3.2 | `P/src/client/behaviors/custom-audio.ts:24`（`MAX_CUSTOM_AUDIO_BYTES = 2 MiB`）、`:59`（size 判据）、`P/src/client/components/settings/notifications-section.tsx:195-197`（复用同一常量 + `uploadTooLarge`） | `P/tests/client/behaviors/custom-audio.spec.ts:125`「超过 2MB → throw 且不落库」、`:176`「恰好 2MB 通过」、`:180`（超限被拒）；`P/tests/client/components/settings/settings.spec.tsx:479` | 满足 |
| 3.3 | `P/src/client/components/settings/notifications-section.tsx:205`（`setUploadedNames` 标记）、`:311-313`（`uploaded` 标记）、`:316-325`（清除按钮） | `P/tests/client/components/settings/settings.spec.tsx:444`「一步式上传 → 同行出现 已上传 + 清除 + 上传」、`:463`「存量槽 → 挂载即已上传；点清除 → 槽被删」 | 满足 |
| 3.4 | `P/src/client/behaviors/custom-audio.ts:201`（`deleteCustomAudio`）、`P/src/client/components/settings/notifications-section.tsx:213-220`（清除后回落到无槽）→ `sounds.ts:203-205` 回内置语音 | `P/tests/client/behaviors/custom-audio.spec.ts:247`「put 后 delete → get 返回 null（移除还原内置语义）」；`P/tests/client/components/settings/settings.spec.tsx:463` | 满足 |
| 3.5 | `P/src/client/behaviors/custom-audio.ts:183`（key = kind，DB `dsh-session-notification` v1 / store `custom-audio`） | `P/tests/client/behaviors/custom-audio.spec.ts:114`「kind 隔离：未写入的槽位返回 null」 | 满足 |
| 3.6 | `P/src/client/behaviors/custom-audio.ts:165-181`（读到非 mp3 → best-effort 删除 → 返回 null）、`P/src/client/behaviors/sounds.ts:203-205`（null → `playVoice`） | `P/tests/client/behaviors/custom-audio.spec.ts:186`「读取非 mp3 记录 → 返回 null 且记录被清除」、`:202`（存量 mp3 不被误删）、`:218`（删除失败仍返 null） | 满足 |
| 4.1 | `P/src/client/behaviors/voice-cache.ts:28-29`（`lang=${locale}`）、`P/src/client/behaviors/sounds.ts:168`（`setActiveLocale`）、`P/src/routes/voice.ts:27/115`（`VALID_LANGS = {zh,en}`） | `P/tests/client/behaviors/sounds.spec.ts:484`（`setActiveLocale('zh')` 后请求含 `lang=zh`）；`P/tests/client/client-inject.spec.ts:532`（G6：宿住 locale=zh → `lang=zh`） | 满足 |
| 4.2 | `P/src/client/index.ts:394`（`active === 'zh' ? 'zh' : 'en'`）、`P/src/client/behaviors/voice-cache.ts:19`（`VoiceLocale = 'zh' | 'en'`） | `P/tests/client/behaviors/sounds.spec.ts:478`（默认语言 en，请求含 `lang=en`）；`P/tests/routes/voice.spec.ts:123`（未知 lang → 404） | 满足 |
| 4.3 | `P/src/client/index.ts:390-400`（`ctx.effect` 内 `sync()` + `ctx.locale.subscribe(sync)`） | `P/tests/client/behaviors/sounds.spec.ts:471`「默认 en；切语言后后续请求 lang 跟随（含缓存 key 按语言区分）」；`P/tests/client/client-inject.spec.ts:552`（`locale.setActive('en')` 后 `lang=en`） | 满足 |
| 4.4 | `P/src/behaviors/config.ts:63-76`（schema 仅 `volume` + 四行，无语言键）、`P/src/client/components/settings/notifications-section.tsx:240-345`（无语言控件） | `P/tests/behaviors/config.spec.ts:71`「配置面零开关：defaultConfig 与 schema 解析均恰为 volume + 四行事件」；`P/tests/client/components/settings/settings.spec.tsx:341`（控件面只有三段） | 满足 |
| 5.1 | `P/src/client/index.ts:211-221`（`legacySoundOf` 读孤儿键）、`:238-250`（`configOf`：非 `none` 旧值 → 保留 `enabled`） | `P/tests/client/client-inject.spec.ts:621`「G8 旧音色值：存量 `sound:'chime'` → 正常派发，播放注入只含音量（需求 5.1）」 | 满足 |
| 5.2 | `P/src/client/index.ts:245`（`legacySound === 'none' → enabled:false`）、`:288-330`（一次性迁移）、`:272`（`unset [kind,'sound']`） | `P/tests/client/client-inject.spec.ts:637`（G9「首次加载把该行 enabled 写为 false 并清除 sound 键」）、`:658`（G10「迁移幂等，用户 enabled=true 不被压回」） | 满足 |
| 5.3 | `P/src/behaviors/config.ts:41/63`（行内不再声明 `sound` → 孤儿键非严格路径不校验、原样透传、不被表单回写） | `P/tests/behaviors/config.spec.ts:142`「未知键 sound（buzz）不抛」、`:149`「未知键 sound（chime）不被校验，行内默认 enabled 照旧补齐」 | 满足 |

**未满足项：无**（22/22 满足）。

## 跨任务一致性

五个重点契约的实现 / 测试 / 文档三处表述逐条核对：

| 契约 | 实现 | 测试 | 文档 | 判定 |
| --- | --- | --- | --- | --- |
| 单链语音（开关即语音、失败即无声、无合成音备选） | `sounds.ts:24`（配置面只剩音量）、`:176-213`（单链 + 静默） | `sounds.spec.ts:216-266`（零 oscillator）、`:502-541`（失败静默） | `docs/limits/session-notification.md:9`；`P/README.md:65-73/90-92`；`design.md` §Player | 一致，无矛盾 |
| mp3 判据（6 个别名 + `.mp3` 后缀兜底 + ≤ 2 MiB） | `custom-audio.ts:24-33`（`MAX`/`MP3_TYPES`）、`:59-68` | `custom-audio.spec.ts:152-183`（别名/后缀/2MB 边界） | `design.md` §CustomStore 逐字对应；`docs/limits` / `README` 写 mp3，未写别的格式 | 一致；设置卡 `accept=".mp3,audio/mpeg"`（`notifications-section.tsx:341`）是 UI 过滤漏斗，判据在 `isMp3Audio` 单点，无双写常量 |
| 迁移幂等（`sound:'none'` 一次性写 `enabled:false` 并清键，不压回用户开启） | `client/index.ts:288-330`（幂等判据 = 该行仍带 `sound:'none'`） | `client-inject.spec.ts:637/658`（G9 写、G10 幂等） | `README.md:41`（v0.5.2→v0.6.0：「一次性归一为 `enabled:false` 并清掉旧键」）；`tasks.md:160`（2.8 票面）；`design.md` §数据模型（「删除，孤儿键不读」） | 一致（design 只描述孤儿键不读，未与之冲突；幂等语义落在票面与用例，已收敛） |
| 试听入口（唯一名 `previewKindSound`，与实播同链） | `sounds.ts:219`（唯一入口）、`notifications-section.tsx:70/186` | `settings.spec.tsx:508`；`sounds.spec.ts:558/572/590` | `design.md` §Player（`previewKindSound`）+ §Settings card（调 `previewKindSound`） | 一致；全仓 grep `previewSound` / `previewResolvedSound` / `isSupportedAudio` **零命中**（过渡别名已按 2.9 清净） |
| 版本号（0.6.0 lockstep） | `P/package.json:3` = `0.6.0`；`P/src/version.ts:12`（共享工厂取得，与 package.json 咬合） | `P/tests/version.spec.ts`、`P/tests/package-assets.spec.ts`（字面量断言） | `P/README.md` 头 + `docs/limits/session-notification.md:3`（`v0.6.0`） | 一致；残留 `0.5.2` 仅历史沿革条（README v0.5.1→v0.5.2 条目、limits「v0.5.2 起装配层按世代归一」），非当前版本号 |

补充核对（`tasks.md` 任务 4 的可观察完成「全仓 grep 旧版本号与『音色/七选一』表述零命中」）：
`音色` 在 `src/` 与文档中的命中全部是**否定或沿革措辞**（如「行内不再有音色字段」「音色层已删除」「没有音色选择」「其余旧音色值按语音处理」），无一处把音色当作现存契约陈述；`七选一` 零命中。判定：不构成矛盾。

轻微文档滞后（不影响契约判定，未越界修改）：

1. `docs/limits/session-notification.md:20` 把语音路由写作 `?kind=<kind>&lang=<zh|en>`，漏了 `&v=<版本段>`，而 `voice-cache.ts:28-29` 与 `routes/voice.spec.ts` 断言都含 `v`。
2. `P/README.md:54` 与 `task-back/smoke.md:46` 引用的路径已过期：实际是 `src/client/i18n/index.ts`（包内无 `src/client/locales.ts`）、`tests/client/behaviors/*.ts`（非 `tests/client/*.ts`）。
3. `review-4.md:62` 已记录的既有偏差：README / `docs/limits` 的 settings 命名空间写 `dsh-session-notification`，`design.md` §数据模型 写 `heavenzhen999-dsh-session-notification`（后者为 profile 条目 id）。属既有口径差，不在本特性 diff 内。

## 设计对齐

`design.md` §组件与接口 的七个组件与其契约，在代码中的落点逐一核对：

| design 组件 / 契约 | 代码落点 | 判定 |
| --- | --- | --- |
| 值面：`eventKinds` / `EventKind` / `EventRow { enabled }` / `Config` / `ConfigValues` / `CONFIG_DEFAULTS`，删除 `SoundChoice` 等 5 个符号 | `P/src/shared/sound.ts`、`P/src/shared/config.ts:97`（`CONFIG_DEFAULTS`）；已删符号全仓零命中 | 对齐 |
| schema 面：`eventRow` 单叶子 `.volatile()`、`Config` 四行 + `volume`、`defaultConfig` 与默认值同源、孤儿键非严格 | `P/src/behaviors/config.ts:63-76`（schema）、`:78`（`defaultConfig`） | 对齐 |
| Player：`SoundConfig { volume }`、`playKindSound` / `previewKindSound` / `setMasterVolume` / `setActiveLocale` / `unlockAudio`；删除 `SOUND_IDS` 等 | `P/src/client/behaviors/sounds.ts:159/168/184/219/143`；上游已删符号零命中 | 对齐（`SoundConfig` 见同文件 `:24` 注释与类型） |
| CustomStore：`MAX_CUSTOM_AUDIO_BYTES`、`MP3_TYPES`、`isMp3Audio`、`get/put/deleteCustomAudio`；DB/store/key 不变 | `P/src/client/behaviors/custom-audio.ts:24/27/59/165/183/201` | 对齐（`getCustomAudio` 返回 `Omit<CustomAudioRecord,'updatedAt'>`，比 design 窄写成 `CustomAudioRecord \| null` 少一个内部字段，语义等同） |
| VoiceCache：`voiceEndpoint(kind, locale)`、`loadVoiceBuffer(kind, locale, ctx)`、key=`kind:locale`、≤8 条 | `P/src/client/behaviors/voice-cache.ts:19/24/28/36` | 对齐 |
| Engine：`EngineDeps.play(kind, { volume })`、`dispatch` 判定顺序（shouldPlay → row.enabled → 音量归一 → play）、删 `sound`/`none` 判定 | `P/src/client/behaviors/engine.ts:142`（deps 签名）、`:455-465`（dispatch 四步） | 对齐，逐步对应 design §Engine 代码块 |
| Settings card：删 `SOUND_CHOICES`/`soundOptions`/每行 `Select`/`KEY.sound`；保留音量行、四开关、试听、上传；`accept=".mp3,audio/mpeg"`；props `{ scope?, t? }` | `P/src/client/components/settings/notifications-section.tsx:246-345`、`:341`（accept）、`:280`（开关写）、`:186`（试听） | 对齐 |
| 文案：删 8 键、改写 `invalidAudio`（zh「仅支持 mp3 文件」/ en「Only mp3 files are supported」）、保留 11 键 | `P/src/client/i18n/index.ts:37-68`（`KEY` 无 sound*）、`:95`、`:114` | 对齐，逐字一致 |
| 错误处理表 7 行 | 上传超大/非 mp3/写失败 → 行内（`notifications-section.tsx:195-220`）；语音 404 与解码失败、IDB 不可用 → 静默（`sounds.ts:133/200-202`）；旧配置脏值归一 → `client/index.ts:238-250` | 对齐 |
| 迁移策略第 6 步 `configOf` 归一 | `P/src/client/index.ts:238-250`（读侧归一）+ `:288-330`（一次性迁移） | 对齐（`tasks.md:160` 记录票面由「只读归一」改为「一次性迁移」，实现已取后者） |

未发现 design 组件缺落点，也未发现代码中有 design 未声明的提示音面（`assets/voice/{zh,en}/{4 kind}.mp3` 与 `routes/voice.ts` 均在 design 文件结构与 §边界承诺 之内）。

## 结论

`MANUAL_VERIFY_REQUIRED`

判定依据：

1. 全量套件 `RC=0`、205 文件 / 3580 用例全通过、失败清单为空；本特性包 13 文件 / 213 用例全通过。
2. 22 个需求 ID 逐条给出实现位与测试位，**无未满足项**；跨任务五个重点契约三处表述一致；design 七个组件与契约均有代码落点。
3. **唯一缺口是运行时冒烟**：`task-back/smoke.md:52` 的结论为 `MANUAL_VERIFY_REQUIRED`（worktree 未装载进运行中的 GUI，「设置卡渲染」「一次事件听到语音」「装载方式」三项未执行）。本票只判「套件与覆盖」，不据门禁全绿把它算成 `GO`；三项人工实测回填后可由任务 6.2 转判 `GO`，任一项失败则按 `NO-GO` 处理。
