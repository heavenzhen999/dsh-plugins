---
STATUS: REVIEW_DONE
TASK: 7.4
VERDICT: APPROVED
RCS: prompt-hub test RC=0 / typecheck RC=0 / shared test RC=0 / 自做突变 RC=1（已还原）
EVIDENCE: task-back/review-7.4.md
---

## 机械检查结果

| 检查 | 结果 | 依据 |
| --- | --- | --- |
| 回归（prompt-hub） | PASS | 我自跑 `pnpm -C packages/dsh-prompt-hub test`：`Tests 633 passed (633)`，RC=0 |
| 回归（shared，被改包） | PASS | 我自跑 `pnpm -C packages/dsh-plugin-shared test`：`Tests 161 passed (161)`，RC=0 |
| typecheck | PASS | 我自跑 `pnpm -C packages/dsh-prompt-hub typecheck`：`tsc --noEmit` 无输出，RC=0 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN | 四个改动文件零命中 |
| 密钥模式 | CLEAN | `sk-` / `api_key` / `password` / `secret` / `Bearer ...` 零命中 |
| 中文字面量（`src/client/**`，i18n 除外） | CLEAN | `index.ts` / `settings/switches.ts` / `settings/register.ts` 零 CJK；测试标题中文属本仓既有形态 |
| 裸章节坐标（`R-1-CM-DOC-2`） | CLEAN | 四文件零 `§` / 零 `R-<n>-..-..` / 零 `design.md:<行>` 形态 |
| `any` / `@ts-` / `eslint-disable` | CLEAN | 零命中；三处收窄全为 `as unknown as <本地结构面>`，各带理由注释 |
| 边界（`_Boundary: client/index, client/settings`） | **溢出 2 文件** | 越界文件见 F-1；`client/` 内三个改动/新增文件全在边界内 |
| 边界审计 | 一处溢出，语义无损 | 见 F-1（含「为什么不算动设置区席位机制」的机械依据与无替代路径论证） |
| RED 证据 | VERIFIED | `impl-7.4-red.log`：`Test Files 1 failed`、`Tests 7 failed / 626 passed`、`RC=1`；7 例全为 `tests/client/index.spec.ts` 的**行为断言**失败（期望 `[prompt-hub, prompt-hub-polish]` 实得 `[]` 等），非模块解析失败 |
| 突变（我自己做，不只信回执） | PASS | 删 `sync` 里 `if (enabled === mounted) return` → `RC=1`、3 例变红（「不该注销却注销」「不该重挂却重挂」）；`cp` 还原后 `cmp` 字节一致，随后全量 633 例仍全绿 |

## 逐条独立核实（票面判据）

1. **「一次翻转恰一次注销/注册」真钉住了**。替身对每次 `register` 递增 `registered(name/id)`、每次 `dispose` 递增 `disposed(name/id)`，且注销按**条目身份**从存活集合里摘（不是按 id 模糊删）。用例断言：关掉 → `disposed=1` 且 `registered=1`；重开 → `registered=2` 且 `disposed=1`。我自做的去重行突变让 3 例变红，说明「各一次」不是只断言「关掉后没有」的空断言；若替身复用条目或双注册，`registered=2` / `disposed=2` 会直接把用例打红。
2. **槽位数量随之变化且两开关独立**：同一替身观测序列 `2 → 1`（关提示词）、`1 → 0`（再关润色）、`0 → 2`（重开两个），`inputLeftIds()` 按宿主 `order` 升序取存活集合；「只关润色」用例同时断言 `prompt-hub` 的 `disposed=0`，独立性有正面断言。
3. **两个都关仍可从设置卡恢复**：`tests/client/index.spec.ts:262-277` —— 全关后 `inputLeftIds() === []`，同时断言设置卡条目仍在存活集合、`registeredCard()===1`、`disposedCard()===0`（卡既未丢也未重挂），再 `push` 两个 `true` 两枚挂回。卡在**独立 effect** 注册、开关翻转从不触碰它，故「卡不依赖按钮存活」有结构保证 + 正面计数断言。
4. **接 7.1 的约束**：`client/index.ts` 由真实 `ctx` 取 `sessions` / `conversation` 组 `launcherCtx` 传给 `registerPromptHubButton`（`resolveReturnFocus` 在点击时才读 `ctx.sessions.scope()` / `ctx.conversation.input.for()`，与 decisions.md「7.4 接线同口径」一致）；三处收窄均为显式 `as unknown as <本地结构面>`，无 `any` 扩散。`{ slots } as unknown as PolishSlotContext` 在运行期是**充分**的：`PolishSlotContext` 只有 `slots` 一个成员，且 `registerPolishButton` 只经 `ctx.slots.inject/register`。另核实平台语义：`inject(key, cb)` 的 disposer 经 `ctx.effect(cb)` 递归回收内部 `register` 的 disposer（`ui-renderer/src/client/registry.ts:211-250`），与替身的递归注销一致，**替身没有虚构生产语义**。
5. **配置真源单一**：`settings/switches.ts` 的默认值只由 `CONFIG_DEFAULTS` 派生（`shared/config.ts:43-47`），与 `behaviors/config.ts:41-42` 的 schema `.default(...)` 同源；无本地 state 旁路、无缓存副本，每次 `sync` 现读 `getSnapshot()`。三个新文件零写入代码，「同值不发写」未被重复实现（写路径仍只有共享卡壳 `commit`）。另核实宿主真源：scope 的 `getSnapshot()` 确有 `status:'ready'|'loading'|'unavailable'` 与 `value`（`ui-settings/src/client/config-form.ts:76-105,183-205`），`subscribe` 存在且随镜像变更广播（同文件 `98`），故「实时挂摘」不是只靠替身成立的。
6. **规范**：零中文字面量 / 零裸坐标 / `RC=` 与计数自洽（633/161 与我实测一致；RED `7 failed + 626 passed = 633`；突变 `3 + 630 = 633`）。新增两个文件的最小性见 F-2：`settings/register.ts` 与 5 个兄弟包同构（ui-plus / cost-panel / think-zh-expand / figma-mcp 均有同名文件），属既定形态；`switches.ts` 偏薄但有独立职责与可单测面。
7. **RED 是行为断言**：7 例失败文本均为槽条目集合 / 计数期望不符，非模块解析错；唯一未红的「卸载组合根」在 RED 时无前后置断言，当前文件已补 `expect(inputLeftIds()).toEqual([两个 id])` 防空洞断言（自身也不是缺陷）。

## FINDINGS

- **F-1（Important，归属 = 控制器规格裁决，非实现者整改）｜shared 越界**：`packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` 的 `PLUGINS_SETTINGS_CARD_ORDER` 补 `'prompt-hub': 100` 及其钉值 spec 各 1 行，越出 `_Boundary: client/index, client/settings`，也越出 `design.md:39`「除上述两条槽名常量外不改 `packages/dsh-plugin-shared`：不新增其它共享导出、不动壳组件与设置区席位」的**文字**。
  - **为什么在文字上算、在语义上不算**：该文件就是席位模块（头注自称「本模块是席位、卡 `order` 表…的唯一来源」），故「文件面」确实动到了席位；但 diff 只是既有常量对象里的一个数据行——**零新增导出、零签名变更、9 个既有键值逐字不变、壳组件与子槽/Tab 协商/共享 NS 文案零改动**，「设置区席位」所指的机制面（子槽名、`ensurePluginsSettingsTab`/`registerPluginsSettingsCard`、文案表）逐字未动。
  - **包内无替代路径（这是不判 REJECTED 的机械依据）**：`docs/standards/2-client-设置卡与面板形态.md:34` 明写「设置卡的 `order` 值一律取自 `PLUGINS_SETTINGS_CARD_ORDER`，包内**禁止出现卡序数值字面量**」，兄弟包测试（`dsh-ui-plus/tests/client/components/settings/register.spec.ts:127`）还把「源码必须出现该常量名、不得出现数值」做成了断言。9 个既有设置卡的包**全部**在此表加键，表即各消费包的登记册；若回退成包内 `order: 100` 字面量，等价于违反一条在册标准条款，比越界更糟。
  - **需控制器裁决（实现者不得自决，本票已自决并自报 CONCERNS 1）**：建议按 `design.md:33` 已有的「接管的共享例外」先例，在 `design.md:39` 增补第二条例外（卡 `order` 表补本包一行 + 钉值 spec 同步），与 requirements 7.7、`design.md:514-520`、`tasks.md:281`（9.1 设置卡注册）自洽；若控制器改判为「必须回退」，则须同批修订上述标准条款，二者不可并存。此裁决不影响本票代码结论，但**必须在 10.1 之前落地**，否则 design 与代码带账进入特性级校验。
- **F-2（Suggestion，实现者）｜`switches.ts` 重复声明了 shared 已有契约**：它自造 `SettingsSnapshotRead` 与行内快照类型，而 `@heavenzhen999/dsh-plugin-shared/client` 已导出 `SettingsScopeFace` / `SettingsScopeSnapshotFace`（同包 `index.ts` 正是 import 前者）。改用共享类型可省一份契约副本，并让「三态」判据跟随共享契约升级。
- **F-3（Suggestion，9.1/控制器）｜卡提前注册后的空 provider 面**：本票把设置卡注册提前到 7.4 后，`providers` 恒为空数组，卡的两段选择恒显「未选」占位（实现报告 CONCERNS 3 已登记），而 `tasks.md:281` 的 9.1 清单只写「字典 + 三处槽位 + 设置卡」，**未列 provider/model 枚举**。建议 9.1 票面补一句枚举来源，否则需求 7.5/7.6 的可用面在 9.1 前不可达。
- **F-4（FYI）｜design 484 的机制表述与实现不同构但行为等价**：cordis 的 `ctx.effect(execute, label?)` 无依赖数组（`vendor/cordis/src/fiber.ts:421`），「依赖开关值重跑」只能实现为「effect 内订阅 scope + 上挂值去重」。可观察行为（关闭即不注册、打开即挂回、无关写不重挂）逐条由用例钉住，故按实现方式放行；design 若便于后续维护，可顺手把 484 的措辞改为「按开关值重同步挂摘」。
- **FYI｜fail-open 的可见副作用**：快照未 ready 时按 `CONFIG_DEFAULTS` 挂上两个按钮，若宿主首帧快照为 `loading` 而后为 `false`，会出现「先挂后摘」一次（与 `dsh-ui-plus` apply 期读默认值的既有取舍同口径）。属已文档化的 fail-open，不判缺陷。
- **FYI｜7.1 遗留条件项未触发**：`registerPromptHubButton` 的 `meta` 仍未设 `label` thunk（review-7.1 F-N4 留的「若 7.4/宿主需要可读名再补」）；平台按 `locale: NS` 合成 `t`，本轮未证需要可读名，不判缺陷。

## 判定

实现真实、行为经独立突变验证、边界内（除 F-1 已登记并交控制器裁决的 shared 一行）、无占位与越界耦合、需求 7.2/7.3/7.4/7.7 的可观察面均有用例承载 → **APPROVED**，附 F-1 的规格修订要求（控制器裁决，10.1 之前落地）。
