# 实现计划

> 本批不标 `(P)`：各票都要在同一 worktree 内重建 `packages/dsh-plugin-shared/lib` 并跑依赖它的单包 test，构建产物与 index 是共享可变资源，并发会在同一 checkout 内撞车，故全部顺序执行。

- [x] 1. 执行期前置与基线
  - `pnpm install --frozen-lockfile` 与 `pnpm -r build` 各 RC=0（worktree 初始 `lib/` 为空）
  - `DSH_HOME=~/.dsh-plugins-workspace node scripts/install-local.mjs --profile web` —— 目标是 3081 的 web 实例（该 home 下的 `profiles/web`）；`~/.dsh/profiles/web` 是 3080，本批不装它；装完重启该实例
  - 基线落盘 `task-back/pre-batch-status.txt`：首行 `git rev-parse HEAD`，其后 `git status --porcelain` 原样
  - 核 `plugins.bundle.config` 槽契约并落盘 `task-back/slot-contract.md`：`BundleConfigPageOptions` 四字段（`packageName` 槽 key = npm 包名、`namespace` = profile 条目 id 且与槽 key 不同名、`fields`、`card`）、注入 props 与保存通道、同 `packageName` 重复注册返回既有 disposer 不抛错、`inject` 必含 `slots`
  - 可观察完成：node_modules 就位、install 与 build 各 RC=0、install-local 退出码 0、快照首行是 40 位 SHA、槽契约五条结论各一行
  - 本票不跑全量门禁
  - _Requirements: 3.4_

- [x] 2. 共享字段行：布尔行自建头行与三盒同右缘
  - 范围限 `kind === 'boolean'`，两步改：(a) 把布尔行现有可见标签 `.field` 内的 `span[data-settings-field-label]` 挪进本组件在 `.row` 内的自有头行节点，复位键作它的流内末项（`margin-left: auto` 靠右）；(b) 新增修饰类 `.rowIsBoolean { padding-right: 0 }`，复位键改用流内定位类
  - `.row` 的 72px 右内衬与 `.reset` 的绝对定位保持原样，供 `text` / `number`（宿主 `SettingsValueField` 无条件渲染 `.field > .head > label`）与 `select` / `multiline`（`nativeFieldOf` 自渲染）继续使用
  - `data-settings-field-row` 根锚点与行内 `data-settings-field-*` 标记均不改名
  - 在既有 `tests/client/components/settings/settings-field-row.spec.tsx` 补断言：布尔行七项（头行自有且 flex、复位键流内末项、无 `padding-right: 72px`、复位键无 `position: absolute`、头行子节点恒 2、控件不在头行内、样式来自本组件 module）；非布尔行防回归两项（仍带 72px 内衬、复位键仍绝对定位）
  - 边框结论：`settings-field-row.module.css` 的 `[data-settings-field-row] + [data-settings-field-row]` 是字段行分隔线、不是分组边界，保留
  - 可观察完成：shared 单包 test 与 typecheck 全过；三个直调布尔字段的包（`dsh-ui-plus` / `dsh-session-notification` / `dsh-open-in-editor`）与两个经 `createBooleanOnlySettingsCard` 间接消费的包（`dsh-prompt-hub` / `dsh-git-worktree`）单包 test 全过
  - _Boundary: shared settings 与五个消费包的 test 面_
  - _Requirements: 1.1, 1.2, 1.3, 6.1, 6.2_

- [x] 3. 共享动作行与导出面
  - 新增 `settings/action-row.tsx` + `action-row.module.css` + `action-row.spec.tsx`
  - `client/index.ts` 补 barrel 导出（组件与其 props 类型）
  - `tests/client/shell-css-consistency.spec.ts` 的 `.css` 清单由两份改三份（同文件「当前两份」文档串同步）
  - 单测四项：一行一按钮、按钮内无状态节点、按钮在行内右侧、标题与描述在左侧同列
  - 可观察完成：shared test 与 typecheck 全过；能从 barrel import `ActionRow` 与其 props 类型；`data-action-row` 在 shared `src` 内恰一处产出
  - _Boundary: shared settings / shared barrel / shared css 守卫_
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 4. figma 配置面落成 `enabled` 真字段与服务端工具门控
  - `src/shared/config.ts`：`ConfigValues` 从 `Record<string, never>` 改为 `{ enabled: boolean }`，`CONFIG_DEFAULTS` 加 `{ enabled: true }`，文件头「配置值面是空面」的说明改写
  - `src/behaviors/config.ts`：`Config` 从 `z.object({})` 改为 `z.object({ enabled: z.boolean().default(true).volatile() })`，文件头注释同步
  - `src/index.ts`：工具注册按 `config.enabled` 门控（现状恒注册 5 个 `figma_*`），配置变化时重挂（false → dispose、true → 重注册），订阅既有 `ctx.on('loader/volatile-update')`（写法参考 `dsh-open-in-editor` 与 `dsh-open-design-mcp` 的 `src/index.ts`）；路由注册不门控
  - 测试四类：`enabled` 真时注册 5 个；假时 0 个且路由仍可答状态查询；schema 默认值导出 `{ enabled: true }`；注册后切换重挂（真→假 dispose 一次、假→真重注册 5 个、重复触发 dispose 幂等不重复注册不抛错）
  - 可观察完成：figma 单包 test 与 typecheck 全过；切换用例里工具数与状态查询两项断言同时成立
  - _Boundary: figma 配置面（shared / behaviors / index）_
  - _Requirements: 3.1, 4.5_

- [x] 5. figma 一级页卡与注册迁移（显式集成票）
- [x] 5.1 字典与文案
  - `i18n/index.ts` 的 zh 与 en 逐键改（`testButton`、`testFail`、`statusNotMountedSummary`、`statusTestingSummary`，共 10 处）
  - 新增 `enabled` 的 label / hint 键；hint 在假态写「工具未注册给模型」并点名恢复动作（把该字段打开并保存）
  - 可观察完成：i18n 内「测试连接 / Test connection」零命中；`enabled` 的 label 与 hint 两键在 zh 与 en 各存在一份
  - _Requirements: 2.1, 2.2, 3.1_

- [x] 5.2 一级页卡本体与卡 spec
  - 新增 `figma-mcp-settings-card.tsx`，四部分自上而下：参数段（`enabled` 布尔行 + 说明位）→ 使用前置说明块 → 验证段（一条 `ActionRow`）→ 状态段
  - 改写 `card-api.ts` 头注释（原指向待删的组件页文件），取数行为保留
  - 重写 `figma-mcp-settings-card.spec.tsx`
  - 可观察完成：卡 spec 断言四部分按该顺序各渲染一处、参数段布尔行渲染为堆叠形态、状态段三态各渲染一次、DOM 内 `[data-action-row]` 恰 1 个、无 chevron /「查看」/ 面包屑三类二级入口
  - _Depends: 2, 3_
  - _Boundary: figma settings card / i18n 消费面_
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.4, 3.1, 3.3_

- [x] 5.3 注册点与包入口切换
  - `settings/register.ts` 撤 `registerRowConfigPage` 与 `plugins.row.config`，改调 `registerBundleConfigPage`，四必填项：`packageName` = 包名、`namespace` = `NS` / `ENTRY_ID`、`fields` = 只含 `enabled` 一项的字段表（`kind: 'boolean'`、默认 `true`）、`card` = 5.2 的新卡
  - `src/client/index.ts` 的 `inject` 改为 `['locale','slots','configForms']`（`slots` 保留），停调 `registerComponentPage`；同文件的行槽陈述整体改写七处（`:32`、`:9-19`、`:38`、`:40`、`:52`、`:62`、`:74-77`）
  - 删组件页两文件（`figma-mcp-component-page.tsx` 与其 `.module.css`）；`register.spec.ts` 的行槽断言改写为整包槽断言
  - 可观察完成：检索面限 `packages/dsh-figma-mcp/src/client` 时 `component-page`、`plugins.row.config`、`registerRowConfigPage` 各零命中；`registerBundleConfigPage` 调用点恰 1 处（不计注释）；`inject` 恰含三项；断言 `namespace` 等于 `ENTRY_ID` 且不等于 `PLUGIN_PACKAGE_NAME`；`fields` 恰一项且 `kind` 为 `boolean`
  - _Boundary: figma package entry / settings register / tests_
  - _Requirements: 3.2, 3.4_

- [x] 5.4 集成验收与零命中总核对
  - 草稿与保存四项：拨开关不触发写盘、点保存才写入一次、保存中同一键文案变「保存中…」且无第二个按钮、失败文案在保存键左侧同一行且卡内无第二处提示
  - 卡源码未写 localStorage / sessionStorage / 模块级可变状态，无「放弃 / 丢弃 / 撤销修改」按钮
  - 验证动作：点「测试」→ 描述行状态更新三态各一次、按钮文案不随状态变，含失败分支
  - 保存后重挂：`enabled` 假→真并保存后 5 个工具重新注册（与票 4 的服务端门控同链）
  - 零命中汇总：`component-page`、`plugins.row.config`、`registerRowConfigPage`、「测试连接 / Test connection」、三类二级入口逐项为零
  - 可观察完成：figma 单包 test 与 typecheck 全过
  - _Depends: 2, 3, 4_
  - _Requirements: 1.1, 1.2, 1.3, 2.4, 3.2, 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 6. open-design 页显示重设计（显式集成票：删一个类型及其全部消费方）
  - 参数段收敛为一行端点摘要；动作只留「同步」「测试」并复用 `ActionRow`
  - 删「清除配置」按钮与其旁状态展示；连带删 `CommitChannel` 及其引用：`src/client/index.ts`（`PATCH_FIELDS` / `createCommitChannel` / `registerConfigPage`）、`register.ts`、`open-design-mcp-settings-card.tsx`、四个测试文件（`draft-harness.tsx`、`register.spec.tsx`、`probe-result.spec.tsx`、`parse-preview.spec.tsx`）
  - `open-design-mcp-settings-card.module.css` 的 `.kvRow` 与 `border-top` 同删；`parse-preview.tsx`、`settings-card.spec.tsx`、`locales.spec.ts`、`parameters-section.spec.tsx` 同步
  - 同步经 `actions.edit` 回填；字典 zh 与 en 同步
  - `card-model.ts` 与 `fields.ts` 只读消费不改
  - 承接布尔行 open-design 侧回归（`fields.ts` 的 `ENABLED_FIELD` 是 `kind: 'boolean'`）
  - 边框结论：`.spinner` 的 `border-top-color` 是加载圆点着色、不是边界，保留
  - 可观察完成：无键值表、动作按钮恰 2 个、状态只一处、点同步后摘要更新、`buttonClear` 键已删、`.kvRow` 零命中、DOM 内 `[data-action-row]` 恰 2 个、布尔行渲染为堆叠、单包 test 与 typecheck 全过
  - _Depends: 2, 3_
  - _Boundary: open-design settings / i18n / package entry / tests_
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2_

- [x] 7. cost-panel 动作行、字典与区块边界
  - 运行期动作行改为复用 `ActionRow`；新增「额度刷新」字典键、`settingsRefreshNow` → 「刷新」，zh 与 en 同步
  - `src/client/**` 内 11 处「立即刷新」逐处改（`i18n/index.ts` 字典值；`cost-panel-settings-card.tsx` 5 处、`register.ts` 2 处、`behaviors/api.ts`、`client/index.ts`、`cost-panel-settings-card.module.css` 注释）
  - `tests/client/components/settings/settings.spec.tsx` 五处随词同步
  - 边框逐处：`cost-panel-settings-card.module.css` 的分组边框撤除；`route-panel.module.css` 判为分组边界即撤、其余给保留依据
  - 承接非布尔行 cost-panel 侧回归（`config-provider-card.tsx` / `cost-panel-settings-card.tsx` 直调 `SettingsFieldRow`，字段全是 number / select / text）
  - 可观察完成：无双行同名按钮、字典命中新词、两文件内「立即刷新」零命中、5 条边框逐处有结论、DOM 内 `[data-action-row]` 恰 1 个、三类非布尔行布局未变、单包 test 与 typecheck 全过
  - _Depends: 2, 3_
  - _Boundary: cost-panel settings / i18n / tests_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 6.1, 6.2_

- [x] 8. 版本与文档收口
- [x] 8.1 九包版本 lockstep
  - 八个可装包各五处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md` blockquote、`docs/limits/<短名>.md` blockquote 取 `pkg.short`）统一到 `0.16.0`；`dsh-plugin-shared` 四处（无自身版本字面量）
  - `docs/limits/` 用短名（`figma-mcp.md` / `plugin-shared.md`），不是包目录名
  - 可观察完成：`check-repo` 的 `R-2-CM-DEP-2` 零命中；红项只剩 `R-2-CM-SHARE-4`（由 8.2 清），8.2 收口后退出码才为 0；版本去重只有一行
  - _Requirements: 7.1_

- [x] 8.2 文档形态收口
  - 逐份点名：`packages/dsh-figma-mcp/README.md` 三处行槽陈述、`packages/dsh-open-design-mcp/README.md`「清除配置」段、`packages/dsh-cost-panel/README.md` 给结论、`docs/limits/figma-mcp.md`（另把「空 Config schema / 无字段」改为「只有 `enabled` 一项」）、`docs/limits/open-design-mcp.md`、`packages/dsh-plugin-shared/README.md` 六处 + 新增 `ActionRow` 一行、根 `README.md` 四处行槽陈述、`docs/todo/20261126-配置聚合待迁移.md` 两处
  - `packages/dsh-figma-mcp/README.md` 与 8.1 同批改同一文件：先版本 blockquote、后正文三处陈述
  - 其余五包逐包给「改写 / 无需改」结论
  - 可观察完成：`check-repo` 的 `R-2-CM-SHARE-4` 零命中且退出码 0；三类陈述（行槽、组件页、空 schema）零命中；其余五包逐包有结论
  - _Requirements: 7.2_

- [x] 9. 收尾：特性级校验
- [x] 9.1 全量套件与覆盖矩阵
  - 读票 1 的基线；唯一一次全量运行（`pnpm check:all` + `pnpm smoke`），落盘 `task-back/validate-full.md`（首行 RC 与失败清单、末行为退出码）
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：含需求 2.4 的三处消费同一 `ActionRow`
  - 分组边界复核：清单覆盖 shared 1 行、open-design 2 行、cost-panel 5 行，共 4 文件 8 行，逐行给结论，同类边界不得一处撤一处留，结论写进 `task-back/validate-full.md` 的「分组边界」一节
  - 设计端到端对齐核对：base SHA + `git add -N .` + `git diff --stat` 逐行对回 design，豁免 `task-back/**` 与本批测试文件
  - 可观察完成：证据文件存在、结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一、点名全部未满足需求 ID、分组边界 8 行逐行有结论
  - _Requirements: 2.4, 6.1, 6.2, 7.3_

- [x] 9.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 9.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 9.1、9.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- `packages/dsh-plugin-shared` 没有 `build` 脚本（`exports` 直指 `src/**`）：票面写「重建 shared 的 lib」的那一步在单包测试里不适用，消费包 test 直接解析共享源码。只有 `pnpm -r build`（tsdown）才把新 shared 打进各包 `lib/client.js`，所以装进 profile 之前必须整体重建一次。
- `.rowHead` 的 12px 上衬与字段壳自身 12px 叠加，布尔行「标签 → 开关」的间距比票面文字多 12px。票面与 design 都没定这个取值，视觉口径以稿为准，不在实现里另加豁免。
- `hintEnabled` 是一个键、真假两态共用。票 5.2 必须自己按 `state.value.enabled` 决定是否渲染这句：为真时该句不出现（`ui-design` SC-22 核对要点 9），别把「只在假态显示」推给字典层。
- 票 5.1 的负例断言把旧词字面量写进了测试（4 处）。票 5.4 的「零命中」检索面必须限 `packages/dsh-figma-mcp/src`，否则会被测试自身命中；en 侧断言用 `turn this switch on`，不要用 `turn`（`return` 会误命中）。
- 消费包（figma / open-design / cost-panel）的 `lib/client.js` 由 tsdown 打包上游 shared 源码；改 shared 后不整体 `pnpm -r build`，装进 profile 的产物仍是旧行为。收尾装 profile 之前必须重建一次。
- 提交 `758186dc`（票 4）在 `packages/dsh-figma-mcp/tests/tools/index.spec.ts` 引入一处 oxfmt 漂移，不在票 5.3 改动面内。票 5.4 开工第一步先 `pnpm fmt` 收掉它：`fmt:check` 是 9 项门禁之一，不修则票 9.1 的 `check:all` 无法 GO。
- 票 5.4 留下四条非阻断建议（明细见 `task-back/review-5.4.md`）：替身 `save()` 未复刻「保存开始清失败位」、`integration-save.spec.tsx:534` 的「同一枚键」断言恒真、负例日志早于 spec 末次编辑、`zero-hit.spec.ts` 硬编码 28 文件计数。若后续票增删 figma `src` 文件，必须同步那个计数，否则零命中用例会假红。
- 票 7 留下一处过期注释（`packages/dsh-cost-panel/src/behaviors/balance-scheduler.ts:825,827` 等 4 处仍写「立即刷新」），评审判定不单独立票，随下次触碰或 8.2 一并收口。

## 证据

- 唯一全量证据：`task-back/validate-full.md`（首行 `RC=0`、失败清单=无、结论 `GO`）与同名日志 `task-back/validate-full.log`（1148 行，九项 `ok`，末行「check:all 通过（9 项）」）。
- 运行时冒烟证据：`task-back/validate-smoke.log`（`RC=0`，8 个插件真 boot、零未激活条目、HTTP 303）。
- 特性级断言：`task-back/verify-feature-go.md`（`FEATURE_GO`，`STATUS: VERIFIED`；含「同一证据源」一节）。
- 复跑口径：在仓根执行 `pnpm check:all > .kiro/specs/20261211-config-page-basics/task-back/validate-full.log 2>&1; echo RC=$?`，应得到相同退出码 0。
