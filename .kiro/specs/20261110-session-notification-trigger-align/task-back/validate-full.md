---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 一、验证证据（读自 5.3，未重跑）

- 证据文件：`task-back/verify-full.md`（`RC: 0`）+ 原始日志 `/tmp/verify-full.log`（794 行）
- 九项门禁全绿：`lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build`
- **失败清单：无**（日志中 `FAIL|✗|error TS` 唯一命中为 `dsh-figma-mcp` 的一条用例**标题**，非失败）
- 本包：`Test Files 15 passed (15)` / `Tests 203 passed (203)`

## 二、覆盖矩阵（33 条需求）

| 需求 | 概要 | 实现位 | 测试位（文件 > 用例名） | 判定 |
|---|---|---|---|---|
| 1.1 | 停下响完成音 | `src/client/behaviors/engine.ts:125` | `tests/client/behaviors/engine.spec.ts > E3 完成边：running true→false 发一次` | ✓ |
| 1.2 | 同态重复不重发 | `src/client/behaviors/engine.ts:124` | `engine.spec.ts > E2 值不变不重发：重复同一帧零调用` | ✓ |
| 1.3 | 失败同「完成」音 | `src/shared/sound.ts:15`（值域无 failed）+ `engine.ts:125`（无失败分支） | `tests/behaviors/config.spec.ts > C3 eventKinds has exactly 3 entries` + `engine.spec.ts > E3` | ✓ |
| 1.4 | 首帧只基线 | `engine.ts:112,117-122,135` | `engine.spec.ts > E1 首帧只基线：running 与挂起都不发声` | ✓ |
| 1.5 | 子代理/未知来源静默 | `src/client/behaviors/status-frame.ts:53-61` + `engine.ts:69` | `engine.spec.ts > E10 子代理静默` / `E11 未知来源静默`；`status-frame.spec.ts > 命中子代理行 → subagent` | ✓ |
| 2.1 | 提问即响 | `engine.ts:127-129` | `tests/client/e2e-playback.spec.ts > E2a 提问边`；`engine.spec.ts > E6 挂起即时` | ✓ |
| 2.2 | 授权即响 | `status-frame.ts:48` | `e2e-playback.spec.ts > E2b 授权边`；`status-frame.spec.ts > approval 单列` | ✓ |
| 2.3 | plan-review 并入提问 | `status-frame.ts:47` | `status-frame.spec.ts > plan-review 并入提问`；`engine.spec.ts > E9` | ✓ |
| 2.4 | 同 key 不重发 | `engine.ts:127` | `engine.spec.ts > E6`、`E8 去重与标识更替矩阵` | ✓ |
| 2.5 | key 更新再响 | `engine.ts:127` | `engine.spec.ts > E6`、`E8` | ✓ |
| 2.6 | 消失后重现再响 | `engine.ts:117-121` | `engine.spec.ts > E7 消失后重现再发`、`E16b 淘汰后重现` | ✓ |
| 2.7 | 首帧挂起不补发 | `engine.ts:121`（`!firstFrame` 守卫） | `engine.spec.ts > E1`；`tests/client/alpha2-compat.spec.ts > A2（首快照只基线）` | ✓ |
| 3.1 | 某类关闭静默、其余不受影响 | `engine.ts:68-71`（`shouldPlay` 单点） | `engine.spec.ts > E12 开关关闭静默` | ✓ |
| 3.2 | 配置关闭/旧 `sound:none` 迁移静默 | `engine.ts:70` + `src/client/index.ts:337-344`（迁移） | `tests/client/client-inject.spec.ts > G7 旧静音值归一`；`tests/client/components/settings/settings.spec.tsx:657` | ✓ |
| 3.3 | 音量改后即时生效 | `engine.ts:74-77,105` + `src/client/behaviors/sounds.ts:194` | `tests/client/behaviors/sounds.spec.ts > S6 volume → master gain 映射`；`engine.spec.ts > E13 派发形状` | ✓ |
| 3.4 | 已上传音频优先 | `sounds.ts:193-204`（`playResolved` 唯一素材链） | `tests/client/e2e-resolution.spec.ts > P1 有上传音频`；`sounds.spec.ts > S5 已上传音频优先` | ✓ |
| 4.1 | 卡只列三类事件行 | `src/client/components/settings/notifications-section.tsx:73`（`EVENT_KINDS`） | `settings.spec.tsx > 默认渲染 — 三行事件 …` | ✓ |
| 4.2 | 无失败开关与上传槽 | `src/shared/sound.ts:15` + `notifications-section.tsx:73-78` | `settings.spec.tsx > 每行只有开关 / 试听 / 上传三段控件` + `默认渲染` | ✓ |
| 4.3 | 存量 failed 配置被忽略 | `src/behaviors/config.ts:64-78`（schema 无 failed 行） | `config.spec.ts > C5 带 failed 行的存量配置解析不报错` | ✓ |
| 4.4 | 可操作事件行三行 | `notifications-section.tsx:73` + `:78`（`KIND_KEY`） | `settings.spec.tsx > 默认渲染 — … 3 官方 Switch + 三个上传槽` | ✓ |
| 5.1 | 只暴露一个 HTTP 端点 | `src/index.ts:57-63` + `src/routes/index.ts:36-38` | `tests/behaviors/host-entry.spec.ts > apply 只注册语音路由` | ✓ |
| 5.2 | 无结束类型查询端点 | `src/index.ts`（无事件订阅/kind 注册）+ `routes/index.ts:5` | `host-entry.spec.ts > 路由面清单不再导出 kind 端点面` | ✓ |
| 5.3 | 三类资产返回字节+缓存头 | `src/routes/voice.ts:131-163`（`cache-control: … max-age=31536000, immutable` 在 :159） | `tests/routes/voice.spec.ts > V1 合法 kind+lang → 200 + 五个头` + 装配类 `6 组合全 200` | ✓ |
| 5.4 | 非三类返回 404 | `voice.ts:25`（`VALID_KINDS` 三值）+ `:131` | `voice.spec.ts > V3 未知 kind → 404`、`V3e failed 白名单拒绝` | ✓ |
| 5.5 | 每语言只有三个 mp3 | `assets/voice/{zh,en}/{completed,question,approval}.mp3`（实测 6 个，无 `failed.mp3`） | `tests/package-assets.spec.ts > 每语言三项、合计六项且都存在` | ✓ |
| 6.1 | 无状态面不启动判定 | `src/client/index.ts:361`（`statusSource` 缺失即 return） | `alpha2-compat.spec.ts > A3 fail-open`、`A4 旧世代只有 pendingInteractions` | ✓ |
| 6.2 | 无取值面不渲染卡且不影响判定 | `client/index.ts:312`（卡注册守卫）+ `:367`（`binder?.get` 可选链）+ `:196`（`configOf` 回落 `CONFIG_DEFAULTS`） | `client-inject.spec.ts > G1c fail-open（前半句）`；**后半句无专项用例** | ✓（覆盖缺口，见 §五） |
| 6.3 | 无路由能力跳过注册 | `voice.ts:187-189`（`register` 非函数即 return undefined） | `voice.spec.ts > V6 webServer 缺失 → 返回 undefined 且不抛`、`V6b` | ✓ |
| 6.4 | 列表行缺失视为未知来源 | `status-frame.ts:57-60`（`originOf`） | `status-frame.spec.ts > 列表行完全缺失 → unknown`；`client-inject.spec.ts > G5`；`e2e-playback.spec.ts > S2` | ✓ |
| 7.1 | 说明文档只讲三类+一条端点 | `packages/dsh-session-notification/README.md:62-64`（事件表）、`:101-105`（端点表） | 文档面，无自动化用例（本票人工读原文核对） | ✓（人工） |
| 7.2 | 限制文档登记两条限制 | `docs/limits/session-notification.md:13-14` | 同上（`check-repo` 仅校验存在性与版本抬头） | ✓（人工） |
| 7.3 | 版本号多处一致 | `package.json:3` / `src/version.ts:13` / `README.md:3,124` / `docs/limits/session-notification.md:3`（八处同值 `0.7.0`） | `tests/version.spec.ts:17` + `package-assets.spec.ts:25` + `check-repo` `R-2-CM-DEP-2` | ✓ |
| 7.4 | 升级说明覆盖失败事件移除 | `README.md:43`（`v0.6.0 → v0.7.0` 段） | 文档面，无自动化用例（人工核对） | ✓（人工） |

## 三、design 九组件落点

| 组件 | 落点文件:行 | 佐证 |
|---|---|---|
| TriggerEngine | `src/client/behaviors/engine.ts:85`（`startEngine`）、`:68`（`shouldPlay`） | 单订阅行差分，无定时器/fetch/索引 |
| StatusFrameBuilder | `src/client/behaviors/status-frame.ts:70`（`statusFrameOf`）、`:46`（`kindOfPending`） | 纯函数，`OriginEvidence` 三态导出 |
| SoundPlayer | `src/client/behaviors/sounds.ts:184`（`playKindSound`）、`:193`（`playResolved`）+ `voice-cache.ts` + `custom-audio.ts:203` | 实播与试听共用同一素材链 |
| EventVocabulary | `src/shared/sound.ts:15` + `src/shared/config.ts:44,95` + `src/behaviors/config.ts:64-78` | 值面/client/进程面三处同源 |
| SettingsCard | `src/client/components/settings/notifications-section.tsx:73,78` | `EVENT_KINDS`/`KIND_KEY` 各三项 |
| EventCopy | `src/client/i18n/index.ts:37`（`KEY`）、`:75-80`（zh 文案） | 无 `failed` 键 |
| VoiceRoute | `src/routes/voice.ts:25`（白名单）、`:173`（`makeVoiceRoute`）、`:187`（`registerVoiceEndpoint`） | 单条 `exact` 路由 |
| HostEntry | `src/index.ts:42`（`inject = ['webServer']`）、`:57-63`（`apply`）+ `src/routes/index.ts:36` | 生命周期内只挂一条路由 |
| DocsAndVersion | `package.json:3` / `src/version.ts:13` / `README.md:3,43` / `docs/limits/session-notification.md:3` / 根 `README.md:10` | 八处 lockstep 同值 |

已删面与 design `File Structure Plan` 一致：`src/behaviors/host-events.ts`、`src/routes/kind.ts`、`assets/voice/{zh,en}/failed.mp3`、`tests/behaviors/host-events.spec.ts`、`tests/routes/kind.spec.ts` 均不存在。

## 四、跨任务一致性抽查（实现 / 测试 / 文档）

| 契约 | 实现 | 测试 | 文档 | 判定 |
|---|---|---|---|---|
| 事件行形状 `{ enabled }`（行内无音色键） | `src/shared/config.ts:44-45` | `config.spec.ts > 三行默认恰为 { enabled: true }`；`settings.spec.tsx:329`（`[kind,"enabled"]` 两段深路径） | `README.md:119-121` | 一致 |
| `play(kind, { volume })` 只带类别与音量 | `engine.ts:44,105` | `engine.spec.ts > E13`；`e2e-playback.spec.ts > E1（含类别与配置音量）` | `README.md` 未描述该内部签名（不构成矛盾） | 一致 |
| `StatusRow` 三态 `main / subagent / unknown` | `status-frame.ts:25` | `status-frame.spec.ts > 来源三态`；`client-inject.spec.ts > G5` | `README.md:85`、`docs/limits/session-notification.md:13` | 一致 |
| 端点只剩 voice | `src/index.ts:59` + `routes/index.ts:36-38` | `host-entry.spec.ts > apply 只注册语音路由` + `voice.spec.ts` 全组 | `README.md:101-105`、`docs/limits/session-notification.md:25` | 一致 |

## 五、结论

**GO** — 33/33 需求均有实现落点；32 条有自动化用例直证，需求 7.1 / 7.2 / 7.4 属文档面（`check-repo` 只校验结构，内容由本次人工读原文核对，无矛盾）。

**未满足需求：0 条。**

非阻断覆盖缺口 1 条（不改变 GO）：

- 需求 6.2 后半句「不影响声音判定」无专项用例。实现位可证（`src/client/index.ts:367` 的 `binder?.get` 可选链 + `:196` `configOf` 回落 `CONFIG_DEFAULTS`），且 design 的 Testing Strategy 未强制该用例；现有 `G1c` 只覆盖「不注册、不抛错」前半句。建议后续补一条「无 `configForms` + 有 `sessionStatus` → 仍按默认配置发声」的装配用例。
