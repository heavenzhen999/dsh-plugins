# research-02 · 尾批债务点位核实（B5 / A9 / A10 / D5 / CFG-11 / CFG-19 / 版本 lockstep）

> 工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-16ebacb5`（HEAD `b84ecfff`，与 mid 合并点一致）。
> 方法：只读静态检索（`rg -F` 固定串 + `sed -n` 取片段），未改任何源码、未跑测试/构建。
> 口径说明：本文所有行号均为当前 HEAD 实测。**票面（requirements.md:14）的读数与当前树不一致，见 §1.1。**
> 路径均相对工作区根。

---

## 0. 复核结论速览

| # | 结论 | 关键证据 |
| --- | --- | --- |
| 1 | B5 实测为 **11px×14 / 15px×2 / 14px×3 / 6px×9 / 999px×4**，与票面 6/1/4/14/6 全不相等；且最大的一处超档藏在 cost-panel 的 `--dcp-*` 变量里（字面量 grep 完全看不到） | §1.1–§1.3 |
| 2 | 字号/圆角档位条款是 `R-2-CL-DESIGN-9` / `-10`（**不是** todo 写的 `R-2-CL-CFG-12/-13`，那两条现在是「八种字段形态」「分组标题门槛」，编号已重排） | §1.4 |
| 3 | A9 的两处 = `NS` 常量本体 + `LocaleNamespaceMap` 的 `declare module` 键字面量；违反 `R-1-HS-CFG-4`「全包以单一常量承载」 | §2 |
| 4 | A10 = `config ?? ConfigSchema(defaultConfig)` 写在 `apply` 内（cost-panel `index.ts:161`、figma-mcp `index.ts:113`）——是「组合入口套用 defaultConfig」这一被点名的违规形态；已迁六包无一这样写 | §3 |
| 5 | CFG-19 的「重拉」在 open-design-mcp 已全覆盖（挂载/保存/启用/清除各一次并有断言），**figma-mcp 只做到挂载 + 测试后各一次**（`calls.status === 2`） | §6 |
| 6 | 版本 lockstep 六包点位已列全；根 README 的版本展示位只有 `README.md:134`（cost-panel 举例） | §7 |

---

## 1. B5 · 字号 / 圆角超档

### 1.1 计数：票面 vs 实测（口径 A = `packages/*/src` 全量，固定串匹配）

| 声明 | 票面读数（requirements.md:14） | 实测 | 差 |
| --- | --- | --- | --- |
| `font-size: 11px` | 6 | **14** | −8 |
| `font-size: 15px` | 1 | **2** | −1 |
| `font-size: 14px` | 4 | **3** | +1 |
| `border-radius: 6px` | 14 | **9** | +5 |
| `border-radius: 999px` | 6 | **4** | +2 |

- 复现命令：`rg -c -F '<声明>' packages/*/src`（无空格变体 `font-size:11px` / `border-radius:6px` 全仓 0 处，故不必并入）。
- 结论：**票面四个数字在当前树都复现不出来**；`docs/todo/20261126-配置聚合待迁移.md:45` 的原始读数（字号 12×24 / 13×12 / 11×6 / 15×1 / 14×1；圆角 6×7 / 8×4 / 999×3 / 16×2 / 14×1 / 12×1）同样已过期——该读数只统计 `packages/*/src/client/components/settings/*.module.css`（9 个文件），而**当前 settings 面 `font-size: 11px` 已 0 处**（mid 批已收敛），`border-radius: 14px` 也由 todo 写的 `:86` 漂到 `:72`。B5 必须按本节实测重排，不能照票面计数派工。

### 1.2 按包清单（口径 A，逐条「文件:行 + 一句结论」）

`font-size: 11px`（14）

| 包 | 位置 | 结论 |
| --- | --- | --- |
| dsh-prompt-hub（10） | `src/client/components/panels/prompt-hub-panel.module.css:153,164,207,223` | 运行期浮层面板的次级文案/行内动作按钮，低于下限 12 |
| 同上 | `src/client/components/panels/entry-form.module.css:25,57,72,79,96,122` | 同一浮层的表单段次級文案 |
| dsh-git-worktree（2） | `src/client/components/panels/worktree-manager-modal.module.css:367`、`src/client/components/panels/worktree-panel.module.css:209` | 管理弹窗与侧栏条的次級文案 |
| dsh-ui-plus（1） | `src/client/components/badge/badge.module.css:36` | 运行期模型徽章的次級文案 |
| dsh-open-in-editor（1） | `src/client/components/menu/open-in-app-menu.module.css:27` | 运行期菜单项的次級文案 |

`font-size: 15px`（2）

| 包 | 位置 | 结论 |
| --- | --- | --- |
| dsh-plugin-shared | `src/client/components/settings/settings-card-shell.module.css:67`（`.headerTitle`） | 聚合卡壳标题 15px，不在六档；**该文件整份随聚合层删除**（需求 2），随删即消 |
| dsh-git-worktree | `src/client/components/panels/worktree-manager-modal.module.css:42` | 运行期弹窗标题 |

`font-size: 14px`（3）

| 包 | 位置 | 结论 |
| --- | --- | --- |
| dsh-plugin-shared | `src/client/components/base/setting-row.module.css:43`（`.title`，由 `setting-row.tsx:67` 承载**字段行 label**） | 14 属六档，但承担的是配置项标签 → 违 `R-2-CL-DESIGN-9`「正文档取 13」；影响所有用 `SettingRow` 的配置页 |
| dsh-open-design-mcp | `src/client/components/settings/open-design-mcp-settings-card.module.css:32`（`.title`） | 卡标题（插件名），非配置项标签，不落「正文档 13」 |
| dsh-git-worktree | `src/client/components/panels/worktree-panel.module.css:138` | 运行期菜单项，不在配置页判面 |

`border-radius: 6px`（9）

| 包 | 位置 | 结论 |
| --- | --- | --- |
| dsh-git-worktree（5） | `panels/worktree-manager-modal.module.css:99,160,171`、`panels/worktree-panel.module.css:86,109` | 运行期界面自建圆角，不在 4/8/12/16/20/28 档 |
| dsh-open-design-mcp（2） | `src/client/components/settings/open-design-mcp-settings-card.module.css:106,145` | 配置页样式面，**在判面内**、属违规 |
| dsh-prompt-hub（2） | `panels/prompt-hub-panel.module.css:162`、`panels/entry-form.module.css:94` | 运行期浮层 |

`border-radius: 999px`（4）

| 包 | 位置 | 结论 |
| --- | --- | --- |
| dsh-open-design-mcp | `src/client/components/settings/open-design-mcp-settings-card.module.css:213` | 配置页自建胶囊（应交给宿主 `Tag`/`Pill`/`Switch` 自带声明），判面内违规 |
| dsh-prompt-hub | `src/client/components/panels/prompt-hub-panel.module.css:136` | 运行期浮层 |
| dsh-git-worktree | `src/client/components/panels/worktree-panel.module.css:213` | 运行期侧栏条 |
| dsh-ui-plus | `src/client/components/badge/badge.module.css:40` | 运行期徽章 |

### 1.3 字面量 grep 漏掉的量：cost-panel 私有刻度（解析后才是真值）

- 声明块：`src/client/components/settings/cost-panel-settings-card.module.css:165` 是 `:root {`，私有刻度落在 **`:185-187`（`--dcp-radius: 10px` / `--dcp-radius-sm: 6px` / `--dcp-radius-pill: 999px`）** 与 **`:197-203`（`--dcp-fs-10/-11/-12/-13/-15/-20/-28`）**。
- 使用点（解析后超档）：`border-radius: var(--dcp-radius)` 5 处（`route-panel.module.css:209,230,273`；`cost-panel-settings-card.module.css:54,68`）→ 解析 10px；`var(--dcp-radius-sm)` 4 处（`route-panel.module.css:181,325,346,378`）→ 6px；`var(--dcp-radius-pill)` 1 处（`route-panel.module.css:138`）→ 999px。
- 字号侧：`--dcp-fs-10/-11/-15/-28` **有声明、无 `var()` 消费**（消费只有 `--dcp-fs-12` 25 处、`--dcp-fs-13` 4 处），属死刻度，但按 `R-2-CL-DESIGN-9` 派生约束「包内自定义刻度按解析后的 px 值判」，声明本身即档位外取值。
- 结论：**只统计字面量会漏掉 cost-panel 这 10 处（5+4+1）圆角与 4 档字号声明**；B5 收敛必须先删 `:root` 私有刻度再改使用点（todo:45 的「建议」已这样写）。

### 1.4 合法档位（条款原文位置）

| 条款 | 位置 | 要点 |
| --- | --- | --- |
| `R-2-CL-DESIGN-9 · 字号只落六档：正文档 13、下限 12` | `docs/standards/2-client-设计稿.md:102`（条款正文 `:104`，不收 11/12.5 的判据 `:106`，派生约束 `:108`，判定方式 `:110`） | 合法集合 **12 / 13 / 14 / 16 / 20 / 24**；配置项标签与取值控件内文本落 **13**；**小于 12 违规**；六档之外（含 10/11/12.5/15）违规；包内自定义刻度按解析 px 判；`inherit` / `1em` 不判 |
| `R-2-CL-DESIGN-10 · 圆角档位取宿主声明的全量集合` | `docs/standards/2-client-设计稿.md:116`（条款正文 `:118`，派生约束 `:120`，判定方式 `:122`） | 合法集合 **4 / 8 / 12 / 16 / 20 / 28**，另加 `0` 与 `inherit`；**`999px` 与 `50%` 不是档位**——胶囊/圆点须由宿主 `Tag`/`Pill`/`Switch`/`StateDot` 自带声明，配置页自行声明即档位外 |

- 判面边界（需裁决）：两条都写「配置页的…」，判定方式取的是配置页样式面；§1.2 里 prompt-hub / git-worktree / ui-plus / open-in-editor 的命中全在**运行期界面**，严格按条款不在判面内。B5 要覆盖它们，须在 design 里明确「按房规一并收敛」还是「只判配置页」。
- 条款编号漂移：`docs/todo/20261126-配置聚合待迁移.md:45-47` 引用的 `R-2-CL-CFG-12`（八种字段形态，`:146`）/`R-2-CL-CFG-13`（分组标题门槛，`:158`）已不是字号/圆角条款；**引用须改为 `R-2-CL-DESIGN-9/-10`**。

---

## 2. A9 · session-notification 同值命名空间字面量

| 位置 | 内容 | 结论 |
| --- | --- | --- |
| `packages/dsh-session-notification/src/client/i18n/index.ts:34` | `export const NS = 'heavenzhen999-dsh-session-notification'` | 单一常量本体 |
| `packages/dsh-session-notification/src/client/index.ts:62` | `interface LocaleNamespaceMap { 'heavenzhen999-dsh-session-notification': NotificationsKey }`（块 `:59-64`，注释 `:61`） | **第二处同值字面量**：`declare module` 的键不能写 `NS`，于是把同一个值又抄了一遍 |
| （非代码重复） | `i18n/index.ts:3`、`src/index.ts:11`、`src/behaviors/config.ts:17`、`cordis.patch.yml:6` | 三处文档注释 + 一处 patch 条目 id，注释抄写不参与判定，但同属「同一值多处书写」 |

- 违反什么：`docs/standards/1-host-配置与设置.md:46`（`R-1-HS-CFG-4 · 命名空间 = cordis.patch.yml 条目 id，全包单一常量`，条款正文 `:48`）——「全包以**单一常量**承载；client 侧 `configForms.get(ns)` 等引用同一字面量，不得在多个文件抄写不同值」。字面量抄第二份后：改 `NS` 而漏改 `:62` 时类型面与运行期命名空间分裂，且**判定器覆盖不到**——`checkNamespaceLiterals` / `checkNamespaceExpression` 只比对 `NS` 右值与 patch id（同条 `:50`），不比对 `declare module` 的键。
- 修法方向（待 design 定）：`client/index.ts:62` 改成由 `NS` 推导（如对 `typeof NS` 求值/键重映射），或用 `satisfies` + 显式 `LocaleNamespaceMap[typeof NS]` 收口；不要只保留两份同值字面量。

---

## 3. A10 · `defaultConfig` 写在 `apply` 里

| 位置 | 内容 | 结论 |
| --- | --- | --- |
| `packages/dsh-cost-panel/src/index.ts:161` | `const cfg: Config = config ?? ConfigSchema(defaultConfig)`（`apply` 起于 `:159`；`:156` 注释自述「未给时用组合入口默认值过一遍 schema」） | 组合入口套用 `defaultConfig` |
| `packages/dsh-figma-mcp/src/index.ts:113` | 同一行形态，`apply` 起于 `:112`；import 在 `:23` | 同上 |
| 常量定义（非 apply 内） | `dsh-cost-panel/src/behaviors/config.ts:298`（`export const defaultConfig: ConfigValues`）、`dsh-figma-mcp/src/behaviors/config.ts:41`（`export const defaultConfig: Required<ConfigValues>`） | 常量本体在 behaviors，**不是**字面量写在 apply 体里；「写在 apply 里」指的是上面两行的**套用** |

- 违反什么：`docs/standards/1-host-配置与设置.md:56`（`R-1-HS-CFG-5 · 默认值真源在 schema 的 default`，正文 `:58`）——「除 schema 外不得在任何第二处再写同一字段的默认值（含 **apply 兜底常量**、消费面回退字面量）。违规示例：**额外导出 `defaultConfig` 常量并在组合入口套用**」。
- 既有范式（已迁六包的写法，全仓只有这两包例外）：
  - `dsh-git-worktree/src/index.ts:113` `apply(ctx, config: Config)` — 必填，不兜底；
  - `dsh-open-in-editor/src/index.ts:75` 同上；
  - `dsh-open-design-mcp/src/index.ts:102` `apply(ctx, config?: VolatileConfig)` — 可选但不套 `defaultConfig`，交给 `assemblePlugin` 消费；
  - `dsh-session-notification/src/index.ts:57` `apply(ctx, _config?: HostConfig)` — 完全不用默认值；`src/client/index.ts:165` 注释明写「本文件**不持有任何默认值字面量**」；
  - `dsh-ui-plus/src/index.ts:41`、`dsh-prompt-hub/src/index.ts:94` 均不读默认值。
  - 对照：`grep 'ConfigSchema(defaultConfig)' packages/*/src/index.ts` 命中仅 `figma-mcp:113`、`cost-panel:161`。
- 结论：A10 的修法是「删组合入口的兜底与 `defaultConfig` 导出，默认值只留 schema `.default(...)`」，与 CFG-5 的判定口径对齐（`docs/todo/20261026-规范落地差距.md:229` 已记该差额与「要收口须另立项改三个包」的裁决）。

---

## 4. D5 · cost-panel `routes/state.ts` 的内联逐实例投影

| 事实 | 位置 | 结论 |
| --- | --- | --- |
| `buildInstanceViews` 定义 | `packages/dsh-cost-panel/src/routes/state.ts:159-171` | 逐实例 map，调 `buildInstanceState`；`active` 缺省时不下发 `broken` |
| 第二份等价实现（内联） | 同文件 `makeStateRoute` 内 `:324-326`：`instances.map((instance) => buildInstanceState(instance, deps.getInstanceQuota?.(instance.id), !isInstanceDiscovered(instance, active)))` | 与 `buildInstanceViews` 逻辑等价，但**绕过了它**，`/state` 与 `/refresh`（`routes/refresh.ts:52` 调 `buildInstanceViews`）成为两条独立组装路径 |
| JSDoc 与实现不符 | `state.ts:147-158`，尤以 `:150-151`「**状态视图与实例列表端点共用本函数**：两处下发的实例投影是**同一份**形状」 | 实际只有实例列表端点（`buildInstanceListResponse:187`）与刷新端点共用；`/state` 自己 map 了一遍 |
| 差异点（一句话） | `buildInstanceViews` 的 `broken` 是**可选**（`active` 未给 → 不下发该键），`/state` 恒传 `!isInstanceDiscovered(...)` 布尔；且 `/state` 的 `active` 恒存在，故当前行为等价、只是「单一数据来源」的声明失真 | 行为当前一致，**结构上双源**；修法是 `:324-326` 改调 `buildInstanceViews(instances, deps, active)` |

---

## 5. `R-2-CL-CFG-11` · 两道启用闸的文案要求

- 条款位置：`docs/standards/2-client-配置页形态.md:130`（`## R-2-CL-CFG-11 · 两道启用闸串联`），**条款正文 `:132`**（派生约束 `:134`，判定方式 `:136`，负例 `:138`）。
- 全文要点（`工具未注册` 相关）：
  1. 插件行开关管「是否加载运行」，启用字段管「工具是否注册给模型」，两面取值互不写入；保存不替用户改启用字段、切换启用字段不改插件行、不存在「保存即启用」。
  2. 启用字段与其它配置项**平级**：同形态、同层级、带标签与说明文案，不混进底部操作行（不出现覆盖徽章）。
  3. **启用字段为假时**，字段说明位须表达「**工具未注册给模型**」，并给出**恢复注册的可执行动作**：动作句须点名「**把启用字段打开并保存**」；只写「已关闭」「未启用」这类不含动作的状态词按缺动作判（违规形态末项同此）。
  4. 判定方式 `:136` ④ 新增判据读法：取 `enabled === false` 的组件快照，断言说明位渲染出该语义 + 动作句；再按字段的 `hintKey` 在 `packages/<包>/src/client/i18n/` 逐条读字典值，断言同含「未注册」语义与动作句。
- `grep '工具未注册'`：`packages/*/src` **0 命中**（`rg -c` 无输出；与 requirements.md:15 一致）。全仓亦无该词（仅标准与本调研引用）。
- ui-plus 启用字段为假时的**现有渲染分支：没有**。该行现在只渲染标签 + `Switch`，无 `desc`：
  - `packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx:106`（`<SettingRow label={enabledLabel} last status=… statusText=…>`，块 `:106-115`）
  - 说明位宿主能力：`packages/dsh-plugin-shared/src/client/components/base/setting-row.tsx:23` `desc?: string`，渲染在 `:68`（`<span className={css.desc}>{desc}</span>`）；共享 `.desc` 字号在 `setting-row.module.css`（`:43` 是 `.title`）。
  - 字典落点：`packages/dsh-ui-plus/src/client/i18n/index.ts:38`（`enabledLabel: 'settings.enabledLabel'`）、`:67`（zh 值「启用侧栏样式修正」）、`:82`（en）。新 hint 键须同时进 zh/en 并过 `R-1-CL-I18N-2` 等集校验。
  - 结论：需求 5 是**新增**说明位（假时出说明 + 动作句、真时不出或出常态说明），不是改现有分支；插入点就是 `:106` 这一行。

---

## 6. `R-2-CL-CFG-19` · 状态读数重拉

- 条款位置：`docs/standards/2-client-配置页形态.md:236`（`## R-2-CL-CFG-19 · MCP 类配置页固定「参数 → 验证 → 状态」三段`），**条款正文 `:238`**。
- 原文（同段末）：**「状态段取状态读数渲染，读数重新拉取（打开页面、保存、启用、清除等动作之后）即随之更新，不由测试结果回填或替换。」** 另：三段恰为三、不加段标题；「测试」按钮与状态段不属同一行容器；结果只在点过后出现。
- 现状（按包）：

| 包 | 实现（重拉点） | 覆盖度 |
| --- | --- | --- |
| dsh-open-design-mcp | 挂载 `settings/open-design-mcp-settings-card.tsx:161-163`；保存落定 `:166-169`（`wasSaving` 由真转假）；启用切换 `:224`（`editEnabled` 内）；清除 `:275-277`（`finally` 内） | **四动作已齐** |
| dsh-figma-mcp | 挂载 `settings/figma-mcp-settings-card.tsx:199-208`；测试后 `:228`（`runTest` 内，注释 `:211`、`:227`） | **只有挂载 + 测试后**；无 `saving` 监听、无启用的 `actions.edit` 后重拉、无清除动作（本卡无清除按钮，保存交给宿主 `SettingsForm`，见文件头 `:11`、`:20`） |

- 测试里的重拉断言（现有）：
  - figma-mcp：`packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx:550` `expect(api.calls.status).toBe(2)` + `:551` `probe === 1`，用例名 `:539`「点测试后状态段取重拉的桥档读数」——2 = 挂载 1 次 + 测试后 1 次。计数器来自 `makeApi` 的 `counts.status`（`:257-261`）。**全文件仅此一处断 status 次数**（`calls.probe` 另在 `:551`、`:598`）。
  - open-design-mcp：`tests/client/components/settings/parameters-section.spec.tsx:155`（`statusCalls` 计数助手）、`:175`（编辑后仍 1）、`:281→287`（启用切换 → 2）、`:308→315`（清除 → 2）；`tests/client/components/settings/register.spec.tsx:308-322`（保存落定 → `before + 1`）；`tests/client/components/settings/settings-card.spec.tsx:446`（断言「测试**不**重拉」，与 figma-mcp 相反——两包口径不同，figma 的测试后重拉是它自己的收窄口径）。
  - 涉及包/文件：`dsh-figma-mcp`（1 文件 1 断言）；`dsh-open-design-mcp`（3 文件 5 断言）。其余四包无 MCP 三段结构，不在本条判面。
- 结论：本批要补的是 **figma-mcp 的「保存 / 启用 / 清除后各重拉一次」**：实现上照 ODM 的 `wasSaving` 效应 + `editEnabled` 重拉；测试上把 `figma-mcp-settings-card.spec.tsx` 的 status 计数从恒 2 扩成「保存 +1 / 启用 +1 / 清除 +1」（清除若本卡无按钮，须在 design 里写明「本包无清除动作，判面豁免」）。

---

## 7. 版本 lockstep 点位（六包，实测行号）

| 包 | 现版本 | package.json | 版本声明源 | tests/version.spec.ts | README | docs/limits | 其它展示/断言位 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dsh-ui-plus | 0.5.0 | `:3` | `src/version.ts:14` | `:27`（`:19` 另断 = pkg.version） | `README.md:3`（`:98` 的 v0.4.0/v0.5.0 属沿革，**不改**） | `docs/limits/ui-plus.md:3` | 卡头 `metaVersion` 取常量（`ui-plus-settings-card.tsx:135`），无字面量断言 |
| dsh-prompt-hub | 0.1.0 | `:3` | `src/version.ts:18` | `:22` | `README.md:3`（`:36`「骨架期（v0.1.0）」属沿革） | `docs/limits/prompt-hub.md:3` | 卡头 `metaVersion`；无字面量断言 |
| dsh-plugin-shared | 0.3.1 | `:3` | 无版本常量（`src/version.ts` 只有 `definePluginVersion`/`assertVersionMatchesPackageJson`，`:17`/`:46`） | `:62`（self-assert `'0.3.1'`） | `README.md:3` | `docs/limits/plugin-shared.md:3` | 无 |
| dsh-cost-panel | 0.13.0 | `:3` | `src/version.ts:13` | `:27` | `README.md:3`（`:105` v0.4.0、`:134` v0.10.0 属沿革） | `docs/limits/cost-panel.md:3` | **根 `README.md:134`**：卡头举例 `费用面板（CostPanel）v0.13.0` |
| dsh-figma-mcp | 0.5.0 | `:3` | `src/version.ts:20`（`:19` 注释含 0.5.0，同改） | `:30` | `README.md:3`；`README.md:167` 配置片段首行 `# dsh-figma-mcp v0.5.0 · settings.yaml…` | `docs/limits/figma-mcp.md:3` | 卡头 `metaVersion` |
| dsh-session-notification | 0.8.0 | `:3` | `src/version.ts:13` | `:27` | `README.md:3`；`README.md:124` 配置片段首行 `# ~/.dsh/settings.yaml — dsh-session-notification v0.8.0` | `docs/limits/session-notification.md:3` | 卡无独立头；无字面量断言 |

- 复核命令：`rg -n 'v?<旧版本>' packages/<pkg> docs/limits/<pkg>.md README.md`（**必含根 README**——`README.md:134` 是唯一展示位）。
- 注意：`tests/version.spec.ts` 里「双保险」行（`expect(PLUGIN_VERSION.version).toBe(pkg.version)`）不需改；只有显式字面量行要改（ui-plus `:27`、prompt-hub `:22`、cost-panel `:27`、figma-mcp `:30`、session-notification `:27`、plugin-shared `:62`）。

---

## 8. 未核实 / 待裁决

- 未核实：票面 6/1/4/14/6 的来源文档（`docs/todo/20261026-规范落地差距.md` 未见这组数字，仅 `:193` 定性描述）；无法反推出该口径。
- 未核实：B5 是否要求把**运行期界面**（prompt-hub / git-worktree / ui-plus / open-in-editor 的 12 处 11px 等）一并收敛——`R-2-CL-DESIGN-9/-10` 的判面写的是「配置页样式面」。
- 待裁决：`setting-row.module.css:43` 的 14px（字段行 label）算不算「正文档 13」违规——它是共享组件，改一处影响所有已迁包的配置页。
- 待裁决：figma-mcp 无清除按钮，CFG-19 的「清除后重拉」对本包是豁免还是要求补按钮。
- 未核实：`docs/limits/*.md` 内除 `:3` 外是否还有版本引用（本次只按行扫了版本字面量，未见其它命中即零）。
