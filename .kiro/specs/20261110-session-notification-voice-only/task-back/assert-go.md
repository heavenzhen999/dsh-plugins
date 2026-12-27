# 完成断言

任务：`tasks.md` 任务 6.2「完成断言」。
执行工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-b0c61c94`（git worktree）。
边界：只读 `tasks.md` / `requirements.md` / `design.md` / `task-back/validate-full.md` / `task-back/smoke.md` + 只读核对代码与测试；未改任何代码、测试与 `tasks.md`，未创建提交。

## 结论

`MANUAL_VERIFY_REQUIRED`

五个要件中**四个成立**（全量套件、需求覆盖、跨任务集成、设计对齐）+ **新鲜性成立**，唯一缺项是**运行时冒烟**：`task-back/smoke.md` 的三项运行时结论仍全部为 `MANUAL_VERIFY_REQUIRED`。按票面「不得以『测试通过』代替其余要件」，本票不判 `GO`；补齐该要件后可由本票转判 `FEATURE_GO`。

## 要件逐条核对

### 要件 1 · 全量套件结果 — 成立

- 记录位：`validate-full.md:3`「RC=0 ｜ 失败清单=无 ｜ 退出码=0」；`:20` 205 个 spec 文件 / 3580 条用例；`:21` 本特性包 13 文件 / 213 用例。
- 一线复核（不采信记录，直读日志）：`/tmp/validate-full-test.log` 存在、478 行（与 `validate-full.md:22` 声明的 478 行一致），尾部为 `packages/dsh-git-worktree test: Tests  939 passed (939)`，无失败合计行。
- 日志起始 `Start at 20:23:58`，晚于 HEAD 提交 `20:23:02`，即日志产生于最后一次代码提交之后。
- `rg -c 'Tests\s+213 passed'` = 1，本包 213 口径与 `smoke.md:26` 独立记录一致（两处不同票各自跑到同一数字）。
- `rg -c 'FAIL|✗'` = 1 行，即 `validate-full.md:41-42` 已解释的 `dsh-figma-mcp` 设计负例用例名，非真实失败；`dsh-git-worktree` 的 `Error: Objects are not valid as a React child` 同属错误边界用例主动断言的 stderr。

### 要件 2 · 运行时冒烟 — **不成立（唯一缺项）**

- `smoke.md:52` 结论节为 `MANUAL_VERIFY_REQUIRED`；全文该标记出现 5 次，无一项转为 `GO`。
- 三项逐条（`smoke.md:37-39`）：设置卡渲染、一次事件能否听到语音、装载方式，均为「未执行」。
- 根因（`smoke.md:6-17` 已核）：worktree 未装载进运行中的 GUI，`~/.dsh` 下无本插件装载点，`install-local.mjs` 默认写隔离环境 `~/.dsh-plugins-workspace`；本轮按边界未执行 `pnpm install:local`。
- 该要件无法由任何门禁或单测替代：`smoke.md:38` 已明确「213 条单测只证明调度与调用链，不证明扬声器有声音」。

### 要件 3 · 需求覆盖 — 成立（行号细节有瑕疵，见复核节）

- `requirements.md` 共 5 个需求、22 条验收标准（1.1–1.6 / 2.1–2.3 / 3.1–3.6 / 4.1–4.4 / 5.1–5.3）。
- `validate-full.md:48-69` 为 22 行矩阵，与 22 条逐一对应；`:71` 记「未满足项：无（22/22 满足）」。
- 本票独立抽查 7 条（1.1 / 1.2 / 2.1 / 3.1 / 4.4 / 5.1 / 5.2，占 7/22）的实现位与测试位，全部真实存在：

| 需求 | 实现位实测 | 测试位实测 |
| --- | --- | --- |
| 1.1 | `sounds.ts:184` `export function playKindSound(...)`；`:120` `function playVoice(...)` | `sounds.spec.ts:283`「getCustomAudio → null → 播该 kind 内置语音」 |
| 1.2 | `engine.ts:461` `if (row.enabled === false) return false`；`:458` `shouldPlay` 闸门 | `engine.spec.ts`「E10 静音配置：enabled=false → play 零调用」（用例声明在 `:287`） |
| 2.1 | `notifications-section.tsx:273` 行内 `[kind,'enabled']` 写路径；`i18n/index.ts:37` `KEY` 无 sound 键；`config.ts:63` `Config` schema | `settings.spec.tsx:341`「每行只有开关 / 试听 / 上传三段控件，无音色下拉（需求 2.1）」，`config.spec.ts:82` |
| 3.1 | `custom-audio.ts:59` `isMp3Audio`；`:183` `putCustomAudio` | `custom-audio.spec.ts:138`「非 mp3（audio/wav）→ throw 且不落库」 |
| 4.4 | `config.ts:63-76` schema 仅 volume + 四行事件 | `config.spec.ts:71`「配置面零开关：defaultConfig 与 schema 解析均恰为 volume + 四行事件」 |
| 5.1 | `client/index.ts:211` `legacySoundOf` 孤儿键读取；`:238` `configOf`；`:245` `legacySound === 'none' ? false : ...` | `client-inject.spec.ts:621`「G8 旧音色值：存量 sound:'chime' → 正常派发」 |
| 5.2 | `client/index.ts:272` `unset [kind,'sound']`；`:288-330` 一次性迁移 | `client-inject.spec.ts:637`（G9 写）/`:658`（G10 幂等） |

### 要件 4 · 跨任务集成（2.5 与 2.8）— 成立

- 评审回执：`review-2.5.md` `VERDICT: APPROVED`、`review-2.8.md` `VERDICT: APPROVED`，两份均记「无 Critical/Important」，仅 Suggestion（2.5：零调用哨兵与过期 `@deprecated` 措辞由 2.9 清理；2.8：写失败孤儿键残留 / 读侧归一权衡、G10 直调 fake mutate）。
- 2.5「试听入口收敛」代码核实：`sounds.ts:219` 为唯一入口，`settings.spec.tsx:508` 断言「只传音量」；全仓 `previewSound` / `previewResolvedSound` / `isSupportedAudio` 在 `src` + `tests` **零命中**（`rg` 空输出），过渡别名已按 2.9 清净，与 `tasks.md:157` 记录一致。
- 2.8「旧值归一与播放注入接线」代码核实：`client/index.ts:211`（读侧归一）+ `:288-330`（一次性迁移）+ `:272`（清键）三处同时存在；`tasks.md:160` 记录的「票面从只读归一改为一次性迁移」在实现中是后者，G10 覆盖「用户 enabled=true 不被压回」。
- 2.8 的两条 Suggestion 属已批准权衡（`tasks.md:161` 留痕），不构成本票阻断。

### 要件 5 · 设计对齐 — 成立

`design.md` §组件与接口 的七个组件，逐项抽查代码落点（不采信 `validate-full.md:98-109` 表述）：

| design 组件 | 实测落点 | 判定 |
| --- | --- | --- |
| 值面 | `src/shared/sound.ts` 存在；`src/shared/config.ts:97` `export const CONFIG_DEFAULTS` | 对齐 |
| schema 面 | `src/behaviors/config.ts:63` `export const Config = z.object({` | 对齐 |
| Player | `sounds.ts:143` `unlockAudio`、`:184` `playKindSound`、`:219` 试听入口 | 对齐 |
| CustomStore | `custom-audio.ts:24` `MAX_CUSTOM_AUDIO_BYTES`、`:59` `isMp3Audio`、`:183` `putCustomAudio` | 对齐 |
| VoiceCache | `voice-cache.ts:19` `VoiceLocale = 'zh' \| 'en'`、`:28` `voiceEndpoint(kind, locale)`、`:36` `loadVoiceBuffer(kind, locale, ctx)` | 对齐 |
| Engine | `engine.ts:142` `play(kind: EventKind, cfg: { volume: number })`——签名已收窄为仅 volume | 对齐 |
| Settings card | `notifications-section.tsx:341` `accept=".mp3,audio/mpeg"` | 对齐 |

- 已删符号 `SOUND_CHOICES` / `soundOptions` / `SoundChoice` / `SOUND_IDS` 在 `src` **零命中**。
- 版本 lockstep：`package.json:3` `"version": "0.6.0"`、`docs/limits/session-notification.md:3` `v0.6.0`，两处咬合。
- 未发现 design 声明但代码缺落点的组件。

### 要件 6 · 新鲜性 — 成立

- `git log --oneline -3`：最新 `b69dd5a feat(...): 5 包内验收与冒烟记录`（提交时间 `20:23:02`），其上是 `aa9b989`（任务 4）、`4c3e030`（任务 3.2）。
- `git status --porcelain` 仅一行 `?? .kiro/specs/.../task-back/validate-full.md`——即除该未跟踪证据文件外，工作区无代码、无测试改动。
- 证据产生时点：`validate-full.md` mtime `20:27`、`smoke.md` mtime `20:23`、全量日志 `Start at 20:23:58`，全部晚于或等于最新提交，且之后无新提交。
- 判定：证据产生之后代码**零改动**，6.1 的门禁结果对当前工作树继续有效，本票不重跑全量（代码未变的重跑属纯浪费，且票面要求的是「有改动则重跑」）。

## 6.1 结论复核（不采信、逐条核）

复核方式：对 `validate-full.md` 的矩阵与两节结论做定点抽查（`rg` + `sed -n` 直读源码/测试原文），非转述。

1. **虚报检查**：抽查 7 条需求 ID 的实现位与测试位，**无一处指向不存在的文件或符号**，无虚报。22/22 的分子分母与 `requirements.md` 的 22 条验收标准数目一致。
2. **跨任务一致性节**：五点契约抽查第 4（试听入口唯一名 + 三别名零命中）、第 5（版本 0.6.0 lockstep）均成立；该节结论「一致，无矛盾」有证据支撑。
3. **设计对齐节**：七个组件抽查 8 个具体落点，全部存在且语义相符（含 `Engine.play` 签名确已只含 `volume`）。
4. **行号偏移 3 处**（不影响实质覆盖，属证据精度问题，建议 6.3 落盘时顺手校正）：
   - 1.2 测试位写 `engine.spec.ts:288`，实际 `it('E10 静音配置…')` 声明在 `:287`，`:288` 是 `const h = makeHarness(...)`（差 1 行）。
   - 4.1 测试位写 `sounds.spec.ts:478` 并描述为「`setActiveLocale('zh')` 后请求含 `lang=zh`」；实际 `:478` 是 `expect(f.calls[0]).toContain('lang=en')`（en 断言），真正的 `setActiveLocale('zh')` 在 `:458` 与 `:480`，`lang=zh` 断言在 `:464`、`:484`。需求 4.1 的覆盖实质成立，但指向行错配。
   - 4.2 测试位写 `:477`，实际该行是 `await flushAsync()`，en 断言在 `:478`（差 1 行）。
5. **判定**：6.1 的结论 `MANUAL_VERIFY_REQUIRED` 与本票复核**一致**，其两节「一致性 / 对齐」结论有证据支撑，可用；瑕疵限于行号级别。

## 缺项与补齐步骤

**唯一缺项：运行时冒烟（`MANUAL_VERIFY_REQUIRED`）。** 其余四要件与新鲜性均已成立。

补齐（需人工在具备音频输出的桌面环境执行，步骤取自 `smoke.md:41-48`）：

1. 在 worktree 内构建产物：`pnpm -C packages/dsh-session-notification build`（产出 `lib/`）。
2. 装到 GUI 实际使用的 profile：`DSH_HOME=<GUI 的 profile 路径> pnpm install:local`；注意默认 `DSH_HOME` 是隔离环境 `~/.dsh-plugins-workspace`，不是 GUI 用的 `~/.dsh`。
3. 重启 GUI，确认插件列表里该插件版本为 `0.6.0`。
4. 打开会话通知设置卡，确认控件只有开关、语音音量、mp3 上传（无音色选择、无试听音色），文案与 `src/client/i18n/index.ts` 的 `zh` 字典一致。
5. 触发一次会话完成事件，确认听到语音播报；再验一次「语音不可用」时静默不报错。
6. 把三项实测结果回填 `smoke.md`，替换对应 `MANUAL_VERIFY_REQUIRED` 标记后重跑本票 6.2 → `FEATURE_GO`；任一项实测失败则按 `NO-GO` 处理并登记缺陷。

补充（非阻断）：`validate-full.md` 当前为 git 未跟踪文件；按 `tasks.md:122`「证据文件统一由 6.3 落盘」，由任务 6.3 落库并把路径回写 `spec.json` 或 `tasks.md` 末尾。

## 三处轻微文档滞后（只记录，不修，留控制器裁决）

均已在 `validate-full.md:88-92` 记录，本票独立复现确认存在：

1. **limits 漏 `&v=`**：`docs/limits/session-notification.md:20` 把语音路由写作 `?kind=<kind>&lang=<zh|en>`，缺 `&v=<版本段>`；而实际请求含 `v`（`sounds.spec.ts:464` 断言 `...&lang=zh&v=`）。
2. **README / smoke 引用过期路径**：
   - `packages/dsh-session-notification/README.md:54` 写 `tests/client/engine.spec.ts`、`tests/client/sounds.spec.ts`，实际在 `tests/client/behaviors/` 下。
   - `task-back/smoke.md:46` 写 `src/client/locales.ts`，该文件不存在（`ls` 确认），实际为 `src/client/i18n/index.ts`。
3. **命名空间口径差**：`design.md:354` 写 `heavenzhen999-dsh-session-notification`，`docs/limits/session-notification.md:18` 写 `dsh-session-notification`；属既有口径差（后者为 profile 条目 id），不在本特性 diff 内。

## 附：本票未做的事

- 未重跑全量套件（可回答「这次和上次有何不同」= 无代码改动，见新鲜性节）。
- 未执行任何装载 / 冒烟操作（边界 + 无桌面音频环境）。
- 未修改 `tasks.md`、未改代码与测试、未创建提交。
