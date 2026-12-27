# 实现计划

本 feature 把 `dsh-ui-plus` 与 `dsh-prompt-hub` 两包配置页从共享包的聚合入口迁到宿主整包配置槽，随即删除聚合层整套代码与样式；同批收敛全仓 client 样式面的字号与圆角超档、修掉 A9 / A10 / D5 三处实现债、补 `dsh-ui-plus` 启用字段为假时的说明位、补 `dsh-figma-mcp` 的状态读数重拉与桥档读数直接断言，并按包完成版本 lockstep 与文档口径收尾。

**编排**：基础读数 → 字段表 / 卡面 / 注册点（两包各自成链，链间 `(P)`）→ 共享包聚合面删除 → 末两包测试改写 → 三处实现债与 figma 两项 → 取值收敛 → 版本与文档 → 集成与静态收口 → 收尾三票。同包内为顺序依赖；跨包票之间不共享文件，标 `(P)`。

**路径归属切分**（同一判据不落在两张票上）：`src/**` 归字段表 / 卡面 / 注册点票；`tests/**` 归各包测试票与实现债票的用例面；包 `README.md` 与 `docs/limits/<包>.md` 归版本票；根 `README.md` 与 `docs/limits/plugin-shared.md` 归文档票。旧子槽名判定读数一律用 `grep -rn 'heaven\.plugins\.settings\.item'`（**含注释**）。

**验收命令形态**：一律 `<cmd> > task-back/logs/<票号>.log 2>&1; echo RC=$?; tail -n 30 <log>`；输出超过 40 行只报 `RC` 与失败条数。`task-back/` 由 1 号票建。全量套件（`pnpm check:all`）在本 feature 生命周期内只跑一次，落点在 12.1；其余票只跑受影响的最小集。

**中间态**：删共享包聚合面后，两包的旧测试与 `lib/**` 产物会短时红；按 `docs/规范维护.md` 6.4 节用 `--no-verify` 提交并写明承接票，不为让门禁变绿而越界改后续票的文件。本批收尾面小，尽量把 2–5 号票压在同一次提交内。

**UI 门**：本 spec 在册四屏 `SC-04` / `SC-08` / `SC-10` / `SC-15`；界面票带 `_UI:` 标注。需求 4、6–10、12 无屏可覆盖（聚合面、内部实现、端点、版本与文档）——`dsh-figma-mcp` 的卡不在在册四屏内，其票面不标 `_UI`。

- [x] 1. 基础：开工前置与改写前读数
  - 首次在本工作树开工先跑 `pnpm install --frozen-lockfile`；建 `.kiro/specs/20261205-config-migration-tail/task-back/`（含 `logs/`）作为本 feature 的证据落点
  - 核对设计与实装一致：`registerBundleConfigPage` 入参（包名 / 命名空间 / 字段表 / 卡）、`ConfigCardProps { state, actions, t }`、`SettingsFieldRow` 的 `spec` / `value` / `text` / `invalid` / `disabled` / `labels` / `t` / `onEdit` / `onReset`、`ConfigFieldSpec` 的 `select` 形态；签名有变即停并报 BLOCKER，不现场改共享包
  - 取 `dsh-git-worktree` 的同形写法（字段表 → `SettingsFieldRow` → `actions.edit` / `actions.reset`）与 `dsh-cost-panel` 的注册点写法作为本批两包的模板；`settingsResetDefault` / `settingsInvalidValue` 沿用既有键名，不另立
  - 落盘改写前读数：全仓 client 样式表字号 / 圆角逐值计数（`packages/*/src/client/**/*.module.css`，含 `--dcp-*` 解析后取值）、旧子槽名逐路径命中（`packages/**`、`docs/limits/**`、根 `README.md`，含注释）、九包版本现值与 lockstep 点位、`pnpm check:repo` 与两包测试的退出码
  - 把票面与实测的差异写进基线日志：B5 三组读数互不相等、条款号已重排（`R-2-CL-DESIGN-9/-10`）、A9 / A10 / D5 的真实出处；后续票一律按基线日志实测判，不照票面数字
  - 可观察完成：`task-back/baseline-T01.log` 内可读到安装 `RC=0`、字号 / 圆角逐值计数（含私有刻度）、旧子槽名逐路径清单、九包版本表、`check:repo` 与两包测试 `RC`；核对结论逐项写「一致」或「有变（已停）」
  - _Boundary: 仓库基线, shared 契约（只读）_
  - _Requirements: 1.1, 4.1, 5.1, 5.3, 12.1_

- [x] 2. 字段表与字典键
- [x] 2.1 (P) dsh-ui-plus 字段表与字典键
  - 新建字段表，两项：徽章档位（`select`，三值，默认取包内 `CONFIG_DEFAULTS.modelBadge`）与启用（`boolean`，默认取 `CONFIG_DEFAULTS.enabled`）；默认值从既有常量取，不写第二份
  - 规格只带取词键：两项各 `labelKey`，启用带常态 `hintKey`；下拉三项各带选项键；徽章档位的说明沿用既有键，不新造文案
  - 包字典 zh / en 各补两键：启用为假的说明键（表达「工具未注册给模型」并点名「把启用字段打开并保存」）、草稿非法文案 `settingsInvalidValue`；复位文案沿用宿主词典「恢复默认」，若包内已有同名键则复用
  - 可观察完成：字段表默认值表为 `{ modelBadge: 'always', enabled: true }`；三值选项与包内 `ConfigValues.modelBadge` 联合类型逐字一致；新键在 `KEY` 常量与 zh / en 两侧各存在
  - _Boundary: UIPLUS_FIELDS, ui-plus i18n_
  - _Requirements: 1.2, 1.5, 3.1, 3.3_
  - _UI: SC-04_

- [x] 2.2 (P) dsh-prompt-hub 字段表与字典键
  - 新建字段表，一项布尔字段（`promptButtonEnabled`，默认取包内 `CONFIG_DEFAULTS`）
  - 规格只带 `labelKey` 与 `hintKey`；成品文案进包字典 zh / en
  - 可观察完成：字段表默认值表为 `{ promptButtonEnabled: true }`；字段名与包内配置键逐字一致；文案键在 zh / en 两侧各存在
  - _Boundary: PROMPT_HUB_FIELDS, prompt-hub i18n_
  - _Requirements: 2.2, 2.5_
  - _UI: SC-08_

- [x] 3. 卡面改写
- [x] 3.1 (P) dsh-ui-plus 卡面改吃共享卡面
  - 卡改为 `ConfigCardProps`（`state` / `actions` / `t`），按字段表逐行渲染共享字段行；删除座位包装的 props 面与卡头 / 版本行
  - 布尔行 `onEdit` 把 `'true' | 'false'` 还原成布尔；下拉行原样交字符串；复位交 `actions.reset`；`disabled = !state.writable || state.saving`
  - 启用说明位按该行**草稿文本**选键：`'false'` 用假态键，否则用常态键；不改共享字段行
  - 卡内不出现卡头、版本行、保存键、「已覆盖」「已更新」类文案与空徽章容器
  - 卡自有样式表去留：只服务旧卡壳则删除；有自有声明则只保留卡内布局类并按档位收敛，不新增字段类（需求 1.5 的自建字段类零处）
  - 可观察完成：以默认值渲染时两行齐出（一个下拉三选项 + 一个开关）、各带常驻「恢复默认」；启用草稿切到假时说明位换成假态句；卡内无保存键节点
  - _Boundary: UiPlusSettingsCard_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 3.1, 3.2, 3.4_
  - _UI: SC-04_

- [x] 3.2 (P) dsh-prompt-hub 卡面改吃共享卡面
  - 卡改为 `ConfigCardProps`，按字段表渲染单行共享字段行；删除座位包装与卡头 / 版本行
  - 开关 `onEdit` 交布尔；复位交 `actions.reset`；`disabled` 判据同上
  - 卡自有样式表去留同 3.1（删除或只留布局类，不新增字段类）
  - 可观察完成：渲染出一个开关行 + 常驻「恢复默认」，无卡头、无保存键、无覆盖徽章；文案全部可按键取到
  - _Boundary: PromptHubSettingsCard_
  - _Requirements: 2.1, 2.3, 2.4, 2.5_
  - _UI: SC-08_

- [x] 4. 注册点迁移
- [x] 4.1 (P) dsh-ui-plus 注册点改走按包配置槽
  - `settings/register.ts` 改调 `registerBundleConfigPage(ctx, { packageName: PLUGIN_NAME, namespace: NS, fields, card })`；删座位包装组件与旧聚合入口 / 旧 Tab 的 import
  - `src/client/index.ts` 的注册 effect 改调新入口；删 `scope === undefined` 早退与座位注入
  - 命名空间与包名分持：槽 key 取 npm 包名，取数 / 文案命名空间取 `NS`（`heavenzhen999-dsh-ui-plus`）
  - 可观察完成：注册项 `{ name: 'plugins.bundle.config', key: <包名>, locale: NS }`、不带 `order`；该包源码内聚合注册函数与 `heaven.` 前缀子槽命中为 0；迁移后已保存配置仍按 `NS` 读到
  - _Boundary: ui-plus register, ui-plus client index_
  - _Depends: 3.1_
  - _Requirements: 1.1, 1.7, 4.1, 4.2_
  - _UI: SC-04_

- [x] 4.2 (P) dsh-prompt-hub 注册点改走按包配置槽
  - `settings/register.ts` 改调 `registerBundleConfigPage`；删座位包装与旧入口 / 旧 Tab import
  - `src/client/index.ts` 同步；命名空间取 `heavenzhen999-dsh-prompt-hub`
  - 可观察完成：注册项形态同上、无 `order`；本包源码聚合面零命中；已保存取值仍可读
  - _Boundary: prompt-hub register, prompt-hub client index_
  - _Depends: 3.2_
  - _Requirements: 2.1, 2.6, 4.1, 4.2_
  - _UI: SC-08_

- [x] 5. 共享包聚合面删除
- [x] 5.1 删除聚合层源码与导出面
  - 删 `behaviors/plugins-settings-seat.ts`（聚合注册、聚合 Tab 席位、卡序表、聚合 Tab 字典）、`settings/settings-card-shell.tsx` 与其样式、`components/plugins-settings-tab.tsx` 与其样式
  - 删共享桶导出：聚合注册入口、聚合 Tab 容器、卡壳组件与全部卡壳类型
  - 删旧子槽常量 `PLUGINS_SETTINGS_ITEM_SLOT` 与聚合 Tab 槽常量；同步 `components/classes.ts` 的类导出与 `contracts/css-modules.d.ts` 的模块声明
  - 可观察完成：`packages/dsh-plugin-shared/src` 内 `registerPluginsSettingsCard` / `ensurePluginsSettingsTab` / `PLUGINS_SETTINGS_CARD_ORDER` / `SettingsCardShell` / `PluginsSettingsTab` 零引用；共享桶不再导出上述任何一项。五个已迁包的注释残留归 5.3，ui-plus `badge.module.css` 的注释残留归 9.3
  - _Boundary: shared 聚合面（源码与导出）_
  - _Depends: 4.1, 4.2_
  - _Requirements: 4.1, 4.2, 4.4_

- [x] 5.2 删除聚合面测试并收敛共享样式守卫
  - 删 `plugins-settings-seat.spec.ts`、`settings-card-shell.spec.tsx`、`settings-card-shell-path.spec.tsx`、`plugins-settings-tab.spec.tsx`
  - `shell-css-consistency.spec.ts` 的 `SHARED_MODULES` 由三份改一份（只剩 `setting-row.module.css`），键集双向断言与 `classes.ts` 映射同步
  - `slot-names.spec.ts` 的槽名快照与断言同步到「无旧子槽常量」
  - 就地改写 `contracts/config-scope.ts` 四个类型与 `setting-row.tsx` 的 `rowStatusTextOf` 的 JSDoc：删去对已删符号（`normalizeTarget` / `pathKey` / `statusOf` / `PathWriterFace` / 壳 chrome）的引用，改为不依赖已删符号的表述
  - 可观察完成：共享包 `test` 与 `typecheck` `RC=0`；共享样式真源为一份且守卫通过；旧子槽名在共享包 tests 内 0 命中
  - _Boundary: shared tests, 共享样式守卫_
  - _Depends: 5.1_
  - _Requirements: 4.2, 4.5_

- [x] 5.3 已迁包对已删符号的引用清理
  - 清 `dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-figma-mcp`、`dsh-cost-panel`、`dsh-session-notification` 五包对 `PLUGINS_SETTINGS_ITEM_SLOT` / `registerPluginsSettingsCard` / `ensurePluginsSettingsTab` / `SettingsCardShell` 的 import、注释与断言（显式文件面：git-worktree `tests/client/client-index.spec.ts`、`tests/client/components/settings/settings-register.spec.tsx`；open-design-mcp `tests/client/components/settings/register.spec.tsx`；figma-mcp `tests/client/components/settings/register.spec.ts` 与 `src/shared/config.ts` 注释；cost-panel `tests/client/components/settings/settings.spec.tsx`；session-notification `tests/client/client-inject.spec.ts` 与 `src/client/index.ts`、`src/client/i18n/index.ts` 两处注释）
  - 「不含已删常量」的断言改成槽表白名单等式（注入面 / 注册面 `toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])`）：既有正向覆盖，也不写槽名字面量（`R-1-CL-SLOT-1` 正文同样管 tests）；不留恒真空断言
  - 不动这些包的界面结构与取值（需求 5 的票另管）
  - 可观察完成：五包 `test` 与 `typecheck` `RC=0`；本票列出的文件面逐条 0 命中，且五包 `src/**`、`tests/**` 内已删符号与旧子槽名（含注释）0 命中。`packages/**` 与包 `README.md` 的全量判据归 11.2（末两包 tests 归 6.1 / 6.2，包 README 归 10.1 / 10.4）
  - _Boundary: 已迁五包 src 注释与 tests_
  - _Depends: 5.1_
  - _Requirements: 4.1, 4.3, 4.5_

- [x] 6. 末两包测试改写
- [x] 6.1 (P) dsh-ui-plus 测试改写
  - 卡面测试改断言：两行齐出、下拉三选项、开关形态、启用假态说明句与动作句、草稿编辑写入口 0 次、复位按草稿判禁用、无覆盖徽章节点
  - 注册测试改断言：槽 key = 包名、`locale` = `NS`、无 `order`；删旧聚合子槽断言
  - `smoke.spec.ts` 的注入白名单去掉旧子槽；`locales.spec.ts` 覆盖新增键的 zh / en 等集
  - 以宿主表单模型的写入计划断言保存载荷：未编辑启用字段时路径里 `enabled` 0 次、保存前后取值相等；编辑后路径里的 `enabled` 等于草稿（需求 3.5）
  - 两面互不写入用例：切启用字段不改插件行开关取值，切插件行不改字段取值（需求 3.6）
  - 可观察完成：`pnpm -C packages/dsh-ui-plus test` `RC=0`；旧子槽名在本包 `tests/**` 0 命中
  - _Boundary: ui-plus tests_
  - _Depends: 4.1_
  - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 3.1, 3.3, 3.5, 3.6, 4.1_
  - _UI: SC-04_

- [x] 6.2 (P) dsh-prompt-hub 测试改写
  - 卡面测试改断言：单行开关、复位、草稿语义、无卡头 / 无保存键 / 无覆盖徽章、文案可取
  - 注册测试改断言槽 key / `locale` / 无 `order`；`index.spec.ts` 与 `locales.spec.ts` 同步
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub test` `RC=0`；旧子槽名 0 命中
  - _Boundary: prompt-hub tests_
  - _Depends: 4.2_
  - _Requirements: 2.2, 2.3, 2.4, 2.5, 4.1_
  - _UI: SC-08_

- [x] 7. 实现债
- [x] 7.1 (P) dsh-session-notification 命名空间单一常量
  - 把 `declare module` 的键改由 `i18n/index.ts` 的 `NS` 推导（接口计算属性键）；若该形式在被增强的声明面不可用，改用「字面量键 + `satisfies` 收窄 + 用例断言键等于 `NS`」，并在回执写明采用哪条
  - 不改字典注册与取词路径；`zh` / `en` 文案不变
  - `tests/client/index.spec.ts`（或同包等价用例）补一条断言：类型面的键等于 `NS` 取值
  - 可观察完成：本包 `src` 内命名空间同值键与字面量（**不含注释**）只剩 `NS` 本体一处；三处同值注释（`i18n/index.ts` 文件头、`src/index.ts`、`src/behaviors/config.ts`）在本票一并清掉；`pnpm -C packages/dsh-session-notification test` `RC=0`
  - _Boundary: session-notification client i18n 类型面_
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 7.2 (P) dsh-cost-panel 组合入口去掉默认值兜底
  - `apply` 改 `ConfigSchema.parse(config ?? {})`，不再引用 `defaultConfig`；删 `behaviors/config.ts` 的 `defaultConfig` 导出与相关 import
  - `CONFIG_DEFAULTS` 保留为客户端字段默认值真源，schema 的 `.default(...)` 继续引用它，不另写第二份
  - 更新受影响用例：未传 config 时的行为断言（工具注册、读数、配置页默认取值）与源码扫描「`ConfigSchema(defaultConfig)` 零命中」
  - 可观察完成：`grep 'ConfigSchema(defaultConfig)' packages/dsh-cost-panel/src` 0 命中；本包 `test` 与 `typecheck` `RC=0`
  - _Boundary: cost-panel 组合入口与 defaultConfig_
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 7.3 (P) dsh-figma-mcp 组合入口去掉默认值兜底
  - 同 7.2 口径：`ConfigSchema.parse(config ?? {})`、删 `defaultConfig` 导出、默认值只留 schema；未传 config 时工具注册与读数行为不变
  - 可观察完成：本包 `ConfigSchema(defaultConfig)` 0 命中；`test` 与 `typecheck` `RC=0`
  - _Boundary: figma-mcp 组合入口与 defaultConfig_
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 7.4 dsh-cost-panel 逐实例投影单一来源
  - `/state` 的逐实例 map 改调 `buildInstanceViews(instances, deps, active)`；删内联等价实现
  - 该函数的 JSDoc 改为实际共用关系（哪些端点共用）
  - 新增用例：同一份实例数据分别经 `/state` 与 `/refresh` 组装，断言实例数组逐字段相等；`broken` 在 `active` 缺席时的下发条件与现状一致
  - 可观察完成：`routes/state.ts` 内逐实例组装只剩一处；新增等价性用例通过；本包 `test` `RC=0`
  - _Boundary: cost-panel routes/state_
  - _Depends: 7.2（同包套件恒跑全包，须待 7.2 落定）_
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 7.5 (P) 布尔单行卡收敛到共享包
  - `dsh-prompt-hub` 与 `dsh-git-worktree` 的两张配置卡函数体已逐字相同（`pnpm check:repo` 的 `R-2-CM-SHARE-1` 对两文件各报一处）；把「字段表 → 共享字段行（布尔形态、草稿编辑、复位、禁用态）」收进共享包一个单行卡工厂
  - 两包卡改为「字段表 + 工厂调用 + 各自的根标记属性」，保留包内导出名（`PromptHubSettingsCard` / `WorktreeSettingsCard`）与根 `data-*` 属性，注册点不动
  - 共享包 `README.md` 的「导出 → 使用方」清单登记新导出与实际导入方（`R-2-CM-SHARE-4` 不得因新增导出而红）
  - 可观察完成：`pnpm check:repo` 的 `R-2-CM-SHARE-1` 对这两文件 0 命中；两包 `test` 与 `typecheck` `RC=0`；两包卡的渲染结构（根标记、行数、禁用态、复位按钮、文案键）不变
  - _Boundary: shared 单行卡, prompt-hub 卡, git-worktree 卡_
  - _Depends: 4.2_
  - _Requirements: 2.4, 4.2_

- [x] 7.6 共享包按包槽注册器的幂等注销语义
  - 现状：`registerBundleConfigPage` 首调返回外层包装（删去重表 + dispose 模型 + `inject` 的 disposer），同包**再次调用**返回的却是记录里的内层 `inject` disposer——调用它不清去重表、不 dispose 模型，之后重新注册命中陈旧条目，页面不再注入
  - 改法：去重表存外层包装，重复调用返回同一个外层；调用返回的 disposer 之后再注册必须能重新注入（不新增去重键的第三套语义）
  - 补用例：同包两次调用返回**同一函数引用**；调用该 disposer 后再注册，注入面新增一条且组件可渲染
  - 可观察完成：两条用例通过；共享包 `test` 与 `typecheck` `RC=0`
  - _Boundary: shared behaviors/plugins-config-slot.ts_
  - _Depends: 4.1_
  - _Requirements: 4.2_

- [x] 8. dsh-figma-mcp 状态读数重拉与直接断言
- [x] 8.1 状态读数三处重拉
  - 卡内新增：挂载一次读数（既有）；`state.saving` 由真转假时重拉一次；启用字段 `onEdit` 后重拉一次（照 `dsh-open-design-mcp` 的 `wasSaving` 范式）
  - 读数失败按既有 fail-open 落「未知态」，不抛错；测试结果只更新测试结果区，不回填状态段
  - 清除子句不适用（本包无清除动作）：在 UI 契约已写明，本票不新造清除按钮
  - 可观察完成：以测试替身渲染时状态读数调用按「挂载 1 + 保存 1 + 启用 1」递增（计数断言只在本票）；点测试不改变状态读数来源
  - _Boundary: FigmaMcpSettingsCard_
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 8.2 桥档读数直接断言与计数用例
  - 新增 `card-api` 用例，直接断言 `readBridgeStatus`：成功返回快照、错误信封返回 `null`、网络异常返回 `null`、非 JSON 返回 `null`；不依赖真实桥进程，`fetch` 用替身
  - 结构异常（合法 JSON 但缺 `state`、字段类型不符、`state` 在四态闭集外）取数面不校验、原样下发；断言落在卡面渲染层：以替身 `api` 返回缺 `state` 的快照渲染卡，断言状态段落灰档且取 `settings.status.unknown` / `.unknownSummary` 双键（`bridgeStatusBranchOf` 默认分支），不为此扩导出面
  - 三处调用面（挂载 / 保存落定 / 启用切换）各断言读数成功与失败两类结果进入状态段；调用次数计数归 8.1，本票不重复
  - 可观察完成：`pnpm -C packages/dsh-figma-mcp test` `RC=0`，取数面四条路径（成功 / 错误信封 / 网络异常 / 非 JSON）+ 卡面结构异常分支 + 三处调用面各有断言
  - _Boundary: figma card-api tests, 卡面渲染用例_
  - _Depends: 8.1_
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [x] 9. 字号与圆角收敛
- [x] 9.1 (P) dsh-cost-panel 私有刻度与使用点收敛
  - 删 `:root` 私有刻度块（字号 / 圆角两族），使用点改宿主档位或宿主变量；不新增包内刻度
  - 可观察完成：本包 client 样式表字号 / 圆角解析后取值全部落档；私有刻度声明 0 处；本包 `test` `RC=0`
  - _Boundary: cost-panel client 样式_
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 9.2 (P) dsh-prompt-hub 样式收敛
  - 浮层与表单段（`prompt-hub-panel.module.css`、`entry-form.module.css`）字号 / 圆角按档位就近收敛，胶囊与圆点改由宿主组件自带
  - 可观察完成：本包 client 样式表档位外声明 0 处；本包 `test` `RC=0`
  - _Boundary: prompt-hub client 样式_
  - _Requirements: 5.1, 5.2, 5.4, 11.2, 11.4_
  - _UI: SC-15_

- [x] 9.3 (P) dsh-ui-plus 徽章样式收敛
  - `badge.module.css` 的字号与胶囊圆角收敛：字号落档、胶囊圆角交宿主 `Tag` 自带声明
  - 就地改写该文件头注释：删去对已删 `SettingsCardShell` 的引用（改用「宿主配置页 chrome」这类不依赖已删符号的表述）
  - 补一条徽章独立性用例：两枚徽章各自开关互不影响（关一个不影响另一个）、无模型信息时整组不显示
  - 可观察完成：本包 client 样式表档位外声明 0 处；徽章独立性用例通过；徽章落位与结构不变
  - _Boundary: ui-plus badge 样式_
  - _Requirements: 5.1, 5.2, 5.4, 11.1, 11.3, 11.4_
  - _UI: SC-10_

- [x] 9.4 (P) dsh-git-worktree 样式收敛
  - 管理弹窗与侧栏条的字号 / 圆角按档位收敛；不改区块划分与组件构成
  - 可观察完成：本包 client 样式表档位外声明 0 处；本包 `test` `RC=0`
  - _Boundary: git-worktree client 样式_
  - _Requirements: 5.1, 5.2, 5.5_

- [x] 9.5 (P) dsh-open-in-editor 与 dsh-open-design-mcp 样式收敛
  - 菜单项字号收敛；open-design 配置卡的 6px / 999px 声明收敛到档位，胶囊交宿主组件
  - 可观察完成：两包 client 样式表档位外声明 0 处；两包 `test` `RC=0`
  - _Boundary: open-in-editor 样式, open-design-mcp 样式_
  - _Requirements: 5.1, 5.2, 5.4_

- [x] 9.6 (P) dsh-session-notification 样式收敛
  - 通知区字号 / 圆角按档位收敛；不改组件结构
  - 可观察完成：本包 client 样式表档位外声明 0 处；本包 `test` `RC=0`
  - _Boundary: session-notification client 样式_
  - _Requirements: 5.1, 5.2, 5.4_

- [x] 9.7 全仓档位外零命中复核
  - 一条命令复算字号与圆角逐值计数（含自定义刻度解析后的取值），与 1 号票基线对比
  - 若仍有档位外声明，回填到对应包的收敛票，不在本票直接改
  - 可观察完成：`task-back/b5-after.log` 内档位外计数为 0，且列出收敛前后对照表
  - _Boundary: 全仓 client 样式_
  - _Depends: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.8_
  - _Requirements: 5.1, 5.2, 5.3, 5.5_

- [x] 9.8 配置页正文档位（13）复核与收敛
  - 需求 5.1 的后半句「配置项标签与取值控件内文本取正文档位 13」未落在任何 9.x 票面判据里（9.1–9.6 只判「档位外取值」）；本票补这一条
  - 逐包定位配置页字段行的标签节点与取值控件节点的类，回溯其 `font-size`：走宿主字段类的不判（按宿主 `.label` / `.input` 的声明值 13），自绘的落 13
  - 已知起点（开工前实测）：共享 `setting-row.module.css` 的 `.title` 为 14（`SettingRow` 即配置项标签行）、cost-panel 卡的自绘标签为 12/13、open-design 与 figma-mcp 卡的自绘标题为 14/12
  - 判定产物：一张「包 → 节点 → 类 → 声明 → 解析值」对照表（落 `task-back/logs/`），凡不等于 13 的逐条改到 13
  - 不改区块划分、控件形态与结构
  - 可观察完成：对照表内**有声明值的**配置项标签与取值控件解析值全部 = 13（走宿主字段类的两路：`.label` / `.input` = 13）；`boolean` / `select` / `multiline` 三形态在共享字段行自渲染、无类无字号，属 D-05 立项（`docs/todo/20261203-配置页迁移差异.md:16`）——本票按「无判据」如实记录，不就地补声明；九包 `test` 与 `typecheck` `RC=0`；档位扫描器仍全仓 0 处
  - _Boundary: 九包配置页样式, 共享 setting-row_
  - _Depends: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_
  - _Requirements: 5.1, 5.4, 5.5_

- [x] 10. 版本与文档 lockstep
- [x] 10.1 (P) dsh-ui-plus 与 dsh-prompt-hub 版本 lockstep
  - 两包各升版：ui-plus 0.5.0 → 0.6.0、prompt-hub 0.1.0 → 0.2.0；版本在 `package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、`docs/limits/<包>.md` 五处逐字相同
  - 两份包 README 与 limits 的聚合口径段就地改写为按包槽口径；旧子槽名归零
  - 改版前 `grep -rn '<旧版本>' packages/<包> docs/limits/<包>.md README.md`（含根 README）逐处判定 lockstep 位与沿革位
  - 可观察完成：两包各自五处版本逐字相同；两份文档旧子槽名 `grep -c` 各 0；两包 `test` `RC=0`
  - _Boundary: ui-plus 版本点位, prompt-hub 版本点位_
  - _Requirements: 12.1, 12.2, 12.4, 12.5_

- [x] 10.2 (P) dsh-plugin-shared 版本 lockstep
  - 升版 0.3.1 → 0.4.0；本包无版本声明文件（`src/version.ts` 只有版本校验工具），lockstep 面是三处字面量：`package.json`、`README.md`、`docs/limits/plugin-shared.md`，另由 `tests/version.spec.ts` 经 `assertVersionMatchesPackageJson` 断言包版本一致
  - `docs/limits/plugin-shared.md` 与包 `README.md` 的聚合面描述就地改写，删除面不再出现在能力表；`README.md:41`（能力表行）、`:84`（组件映射表）、`:119`（「三份共享组件」句）与 `docs/limits/plugin-shared.md` 内已删符号（`SettingsCardShell` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_ITEM_SLOT` / `registerPluginsSettingsCard` / `ensurePluginsSettingsTab`）就地删除，不留「已移除」式沿革句
  - `README.md` 的「导出 → 使用方」清单按实际导入重算到 `R-2-CM-SHARE-4` 0 处；清单里随本次删除消失的聚合符号（`HEAVEN_PLUGINS_TAB_ID` / `HEAVEN_PLUGINS_TAB_ORDER` / `PLUGINS_SETTINGS_CARD_ORDER` / `PLUGINS_SETTINGS_TAB_NS` / `PLUGINS_SETTINGS_TAB_TITLE_KEY` / `PLUGINS_SETTINGS_TAB_EMPTY_KEY` / `PLUGINS_SETTINGS_TAB_TEXT` 等）连行删除
  - 可观察完成：三处字面量逐字相同、`tests/version.spec.ts` `RC=0`；本包 `README.md` 与 `docs/limits/plugin-shared.md` 内已删符号 `grep -c` 各 0；共享包 `test` `RC=0`
  - _Boundary: shared 版本点位_
  - _Requirements: 12.1, 12.2, 12.4, 12.5_

- [x] 10.3 (P) dsh-cost-panel 与 dsh-figma-mcp 版本 lockstep
  - cost-panel 0.13.0 → 0.14.0、figma-mcp 0.5.0 → 0.6.0；五处逐字相同；包 README / limits 段落与实现口径一致
  - `dsh-figma-mcp` 的 `src/behaviors/bridge-client.ts` 里运行期上报的 `CLIENT_INFO.version` 随包版本升到 0.6.0（保留旧值会与 11.2 的旧版本字面量零残留矛盾）
  - 两包 `README.md` 与 `docs/limits/<包>.md` 的旧子槽名 `rg -c` 各 0
  - 根 `README.md` 的费用面板卡头举例（展示位）按新版同步
  - 可观察完成：两包五处版本逐字相同、运行期版本与包版本一致、根 README 展示位同步；两包 `tests/version.spec.ts` `RC=0`
  - _Boundary: cost-panel 版本点位, figma-mcp 版本点位, 根 README 展示位_
  - _Requirements: 12.1, 12.2, 12.4, 12.5_

- [x] 10.4 (P) 四个取值包版本 lockstep
  - session-notification 0.8.0 → 0.9.0；git-worktree 0.15.0 → 0.15.1；open-in-editor 0.13.0 → 0.13.1；open-design-mcp 0.2.0 → 0.2.1
  - 四包各自五处逐字相同；`dsh-session-notification/tests/package-assets.spec.ts` 的硬断言版本同步更新
  - 四包 `README.md` 与 `docs/limits/<包>.md` 的旧子槽名 `rg -c` 各 0；已删符号（`SettingsCardShell` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_ITEM_SLOT` / `registerPluginsSettingsCard` / `ensurePluginsSettingsTab`）就地删除，`dsh-session-notification/README.md:141` 的卡壳描述句一并改口径
  - 可观察完成：四包五处版本逐字相同、`package-assets.spec.ts` 通过；四包 `README.md` 与 `docs/limits/<包>.md` 内已删符号 `grep -c` 各 0；四包全量 `test` `RC=0`
  - _Boundary: 四包版本点位_
  - _Requirements: 12.1, 12.4, 12.5_

- [x] 10.5 根 README 与共享包文档口径
  - 根 `README.md` 的包清单描述与「设置卡视觉契约」节改写为按包槽口径，不再出现聚合 Tab 容器叙述；`docs/limits/plugin-shared.md` 的共享样式份数表述与实际**一份**（`components/setting-row.module.css`）一致
  - 沿革性表述（「vX.Y.Z 起」「vX.Y.Z 实测」）保持原样
  - 可观察完成：根 README 与 limits 内聚合口径句 0 处、旧子槽名 0 命中；文档内版本与 10.1–10.4 的取值一致
  - _Boundary: 根 README, docs/limits/plugin-shared.md_
  - _Depends: 10.1, 10.2, 10.3, 10.4_
  - _Requirements: 12.2, 12.3, 12.4_

- [ ] 11. 集成与静态收口
- [x] 11.1 注册面集成用例
  - 以宿主注入面快照渲染两包注册点组件，只判渲染层级：`view: 'page'` 时字段行齐出、`view: 'summary'` 时只出摘要行；注册项 meta（槽 key / `locale` / 无 `order`）归 6.x，本票不重复
  - 断言设置弹窗面不产出聚合页条目、两包不产出第二处配置入口
  - 可观察完成：两包集成用例通过；注入面键（`view` / `form`）在卡组件内 0 命中
  - _Boundary: 两包注册点集成_
  - _Depends: 6.1, 6.2_
  - _Requirements: 1.1, 2.1, 4.4_

- [x] 11.2 静态零命中与构建产物核对
  - 复算：旧子槽名在 `packages/**`、`docs/limits/**`、根 `README.md` 0 命中；聚合面标识（注册函数、卡壳、Tab、卡序表）0 命中；档位外字号 / 圆角 0 命中；九包旧版本字面量在 lockstep 点位 0 残留
  - `pnpm -r build` 后复核 `lib/**` 不含旧槽名、旧导出与旧版本快照（构建产物是 gitignored，安装前必须重建）
  - 命中非零一律回填到对应票（5.3 / 9.x / 10.x）并在本票记「未归零 + 票号」，不得当场跨票改文件
  - `pnpm check:repo` 除 `R-1-CM-RT-14` 的 1 处假阳性（`BRIDGE_VERSION` 与包版本撞数，属判据待收窄，票号见 `task-back/review-10.3.md`）外全绿（含 `R-2-CM-SHARE-1` 与 `R-2-CM-SHARE-4`）；其余仍红逐条记票号
  - 可观察完成：`task-back/static-after.log` 内四组计数全 0，且列出每组命令与命中清单；非零项逐条带票号
  - _Boundary: 全仓静态面, 构建产物_
  - _Depends: 5.2, 5.3, 9.7, 10.5_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 12.1_

- [x] 11.3 实机核对四屏
  - 前置（缺一即记未核过，不得跳步）：`pnpm -r build` 全绿 → 按根 `README.md` 的本地安装流程（`dsh plugin --profile web add <包路径>`，九包重装）→ 重启宿主（profile `web`）；三条命令与实例写进日志
  - 打开两包详情页，按 SC-04 / SC-08 核对要点逐条判（位置、字段数、控件形态、复位禁用、保存行唯一、失败文案位、假态说明句）
  - 观察两屏运行期界面（SC-10 徽章、SC-15 浮层）的落位、同宽、空态、两枚徽章互不影响、两屏不带「恢复默认」、图标命中区满足 `R-2-CL-CFG-23`，以及取值收敛
  - 无法安装或宿主未重启时，记「未核过 + 重放命令 + 差距」，写入 `task-back/manual-T31.md`，不得记为通过；该文件有未核过项时 12.1 结论不得为 `GO`
  - 可观察完成：四屏逐条判结论落盘；未核过项逐条列出重放命令
  - _Boundary: 实机四屏_
  - _Depends: 11.2_
  - _Requirements: 1.1, 1.7, 2.1, 2.6, 11.1, 11.2, 11.3, 11.4_

- [x] 12. 收尾
- [x] 12.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - `task-back/manual-T31.md` 存在未核过项时，结论不得为 `GO`，落 `MANUAL_VERIFY_REQUIRED` 并列出缺件
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.3, 7.4, 8.1, 8.2, 8.3, 8.4, 8.5, 9.1, 9.2, 9.3, 9.4, 9.5, 10.1, 10.2, 10.3, 10.4, 11.1, 11.2, 11.3, 11.4, 12.1, 12.2, 12.3, 12.4, 12.5_

- [x] 12.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 12.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 12.1、12.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## 评审记录

**任务计划评审门（自评，1 轮）**

- 覆盖评审：12 条需求逐条有承载票，验收标准 ID 并集与 `requirements.md` 的 60 条一致（逐票 `_Requirements` 并集，不含 12.1 的通栏列举；缺 0 多 0）。
- 可执行性评审：逐票 1–3 小时；每票至少一条可观察完成；`(P)` 票之间不共享文件（各自包的 `settings/`、`tests/`、包文档、样式表）；同包两张票（7.2 / 7.4）不并行，用 `_Depends:` 串起。
- 收尾三票：12.1 / 12.2 / 12.3 顺序固定，均未标 `(P)`、未标 `- [ ]*`、未并入其它任务；12.1 出结论、12.2 判能否说成 GO、12.3 核证据复用。
- 结论：自评判三项通过。

**独立合理性评审（模式 `independent`，第 1 轮 `NEEDS_FIXES`；评审者亲读 `requirements.md` / `design.md` / 本草案 / 任务生成规则，报告见 `notes/tasks-review-r1.md`）**

第 1 轮 11 项全部采纳：

| 项 | 问题 | 处置 |
| --- | --- | --- |
| N1 | 3.5 / 3.6 / 9.5 只靠 12.1 通栏掩盖 | 9.5 并入 8.1；3.5 / 3.6 由 6.1 的写入计划与两面互不写入用例承接 |
| N2 | 删旧子槽常量会打红已迁四包 5 个测试文件 | 新增 5.3「已迁包对已删符号的引用清理」，5.2 / 11.2 依赖它 |
| N3 | 旧子槽名与已删符号在已迁包 src/tests 与两份 limits 有残留 | 5.3 清 src/tests（含注释）；10.3 / 10.4 各补 limits 零命中；11.2 增「非零回填票号」规则 |
| N4 | 10.2 的共享包没有版本声明文件，「五处」不可执行 | 改为三处字面量 + `tests/version.spec.ts` 的包版本断言 |
| N5 | 10.3 / 10.4 漏两处硬断言版本 | 补 `bridge-client.ts` 的 `CLIENT_INFO.version` 与 `package-assets.spec.ts` |
| N6 | 7.2 与 7.4 同包却都标 `(P)` | 7.4 去 `(P)` 并加 `_Depends: 7.2` |
| N7 | 8.1 / 8.2、6.x / 11.1 判据重复 | 计数只留 8.1；11.1 只判注入面渲染层级与聚合面缺席，meta 断言归 6.x |
| N8 | 8.1 标了不在册的 `_UI: SC-01` | 删该标注；编排说明同步改为「需求 4、6–10、12 无屏」 |
| N9 | 两卡自有样式表无人承接 | 3.1 / 3.2 各加去留判据（删或只留布局类） |
| N10 | 11.3 把重装 / 重启前置藏进步骤，且「未核过」可收尾 | 11.3 显式写三条命令；未核过项接进 12.1 的结论判定 |
| N11 | 7.1 判据含注释导致恒假 | 判据改为「键与字面量不含注释」，三处同值注释归本票清理 |

**独立合理性评审第 2 轮（模式 `independent`，`NEEDS_FIXES`；报告见 `notes/tasks-review-r2.md`）**

| 项 | 问题 | 处置 |
| --- | --- | --- |
| R1 | 5.3 的可观察完成按 `packages/**` 判，执行时必假（本票只清五包 src/tests） | 改为「本票文件面逐条 0 命中 + 五包 `src/**`、`tests/**` 0 命中」；`packages/**` 与包 README 的全量判据归 11.2，末两包 tests 归 6.1 / 6.2、包 README 归 10.1 / 10.4 |
| R2 | 已删符号在包 README 的命中无票承接 | 10.2 补 `README.md:41/84/119` 与 `docs/limits/plugin-shared.md` 的就地改写与零命中；10.4 补四包 README / limits 的已删符号零命中（含 `dsh-session-notification/README.md:141`） |
| R3 | 需求 10.1 的「结构异常」在设计中无落点 | design.md 补判据：取数面不校验、原样下发，卡面 `bridgeStatusBranchOf` 默认分支落灰档；8.2 增该分支的卡面用例（不扩导出面、不新增校验代码） |

**独立合理性评审第 3 轮（模式 `independent`，`PASS`；报告见 `notes/tasks-review-r3.md`）**

三项核查均闭环：5.3 的收窄面与实测命中一致且被 11.2 覆盖；10.2 / 10.4 的零命中项确实落在票面文件面内；结构异常用例可经卡面渲染达成。剔除 12.1 通栏后 60 条 ID 并集 missing=[]/extra=[]；21 张 `(P)` 组内文件面不重叠；收尾三票形态未变。

**设计覆盖对照**

| design 项 | 承载票 |
| --- | --- |
| `UIPLUS_FIELDS` / `PROMPT_HUB_FIELDS` | 2.1 / 2.2 |
| `UiPlusSettingsCard` / `PromptHubSettingsCard` | 3.1 / 3.2、6.1 / 6.2、11.1 |
| 两包注册点（`BundleConfigPageOptions` 入参面） | 4.1 / 4.2、6.1 / 6.2 |
| 共享包删除面（注册器以外的聚合面 + 桶导出 + 类导出 + CSS 守卫） | 5.1 / 5.2 / 5.3 |
| `SettingsFieldRow` / `ConfigFieldSpec` / `ConfigCardProps`（只读消费） | 1（核对）、2.x、3.x |
| `LocaleNamespaceMap` 键推导 | 7.1 |
| 组合入口默认值面（cost-panel / figma-mcp） | 7.2 / 7.3 |
| `buildInstanceViews` 单一来源 | 7.4 |
| figma 重拉三触发点与 `readBridgeStatus` | 8.1 / 8.2 |
| 取值收敛（私有刻度、各包样式） | 1（基线）、9.1–9.7 |
| 版本与文档面（九包 + 根 README + limits） | 10.1–10.5 |
| 集成点：`plugins.bundle.config` 槽、宿主 `SettingsForm` 底部行 | 4.x、11.1、11.3 |
| 运行时前置：安装、构建、重装、重启 | 1、11.2、11.3 |
| 错误处理：命名空间不可用 / 保存失败 / 草稿非法 / 读数失败 | 3.x、8.1、11.3 |
| 验证关注点：单元 / 集成 / 静态扫描 / 实机 | 6.x、8.2、11.1–11.3、12.x |

## Implementation Notes

- B5 判据用「解析后取值」：`--dcp-*` 一类自定义刻度必须展开后再判，字面量 grep 会漏掉 cost-panel 的 10 处圆角与 4 档字号声明。
- 版本 lockstep 改版前先 `grep -rn '<旧版本>'` 复核，**必含根 `README.md`**；沿革性表述不改。
- 旧子槽名判定读数用单 token `heaven.plugins.settings.item`（含注释）；门禁 `R-1-CL-SLOT-1` 剥离注释后判、只作辅证。
- `lib/**` 是 gitignored 的旧产物：安装宿主前必须 `pnpm -r build`，否则 11.2 / 11.3 读的是旧快照。


## 证据索引（12.3）

- 结论：`FEATURE_GO = GO`（判定全文见 `task-back/validate-full.md`，要件逐项见 `task-back/impl-12.2.md`）。
- 门禁整读：`task-back/logs/final-check-all.log`（9 项，8 绿；唯一红的 `check:repo` 命中 `R-1-CM-RT-14` 的既有假阳性）。
- 全量套件：同上日志的 test 段——**275 文件 / 5730 用例，RC=0**。
- 超时探针：`task-back/logs/final-timeout-probe.log`（6.2s 用例不写显式超时→通过）、`task-back/logs/final-timeout-probe-5s.log`（同一条 `--testTimeout=5000`→红）。
- 实机四屏：`task-back/manual-T31.md`（实例 3081，四屏全核过）。
- 复跑：`pnpm check:all`（或 `pnpm -r test` 只跑套件）；日志落根 `logs/`。
