# T8.1 全量套件与需求覆盖矩阵

`RC=0` · 失败清单：无（9 项门禁全过） · 命令 `pnpm check:all`（feature 生命周期内唯一一次全量） · 证据 `task-back/logs/check-all.log`（972 行）

## 一、全量结果

| 门禁 | 结果 | 一线读数 |
| --- | --- | --- |
| `lint` | ok | log 第 3 段起无报错 |
| `fmt:check` | ok | 同上 |
| `check:repo` | ok | 仓库结构 / 引用面 |
| `check:standards` | ok | 条款判据 |
| `check:gate` | ok | 门禁判据 |
| `check:git` | ok | 最近提交消息（≤72 字符） |
| `typecheck` | ok | 全 workspace |
| `test` | ok | 9 包 · 271 文件 · **5733 例**全通过（shared 325 / figma 475 / open-in-editor 645 / git-worktree 913 / 其余批次包 3375） |
| `build` | ok | 全部包产出 `lib/` |

## 二、需求覆盖矩阵（12 条需求 · 53 条验收标准）

### 需求 1 · 配置落点改为按包槽

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 1.1 | 配置页在包描述之后、条目列表之前 | `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`（包装组件 + `plugins.bundle.config` 槽） | `task-back/verify-host.md` 1.1（实机 `compareDocumentPosition` 三包同序）+ `plugin-config-page.spec.tsx:436` | 通过 |
| 1.2 | 只在自己页出现一次 | 三包注册点 `src/client/components/settings/register*.ts`（槽 key = 包名） | `dsh-figma-mcp/tests/client/components/settings/register.spec.ts:221`、`dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx:283`、`dsh-open-in-editor/tests/client/client-index.spec.ts:306` | 通过 |
| 1.3 | 聚合 Tab 仍可打开，只列 UiPlus / PromptHub | `packages/dsh-plugin-shared/src/client/components/plugins-settings-tab.tsx`（席位模块本批不删） | `task-back/verify-host.md` 1.3（实机只剩两张卡）+ `plugins-settings-tab.spec.tsx:98` | 通过 |
| 1.4 | 保存后重开读到相同取值 | 宿主 `SettingsForm` + `projectConfigScope` 深路径投影 | `plugin-config-page.spec.tsx:832`（一次 mutate、深路径）+ `task-back/verify-host.md` 1.4（实机：保存后文件只多一条、重开同值） | 通过 |
| 1.5 | 行停用时页仍可打开、读到已保存取值，其余字段可编辑 | 宿主不下发行停用信号（D-01），卡侧只承接共享页的可读性与可编辑性 | `plugin-config-page.spec.tsx:300`（启用字段为假仍按已保存取值成页）、`:382`（不可用分支仍可编辑） | **未核过（实机）**：行停用后该包浏览器半区不加载、配置节消失，无可观察面；组件级证据见左列。承接 D-01 |

### 需求 2 · 注册只走宿主按包槽

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 2.1 | 只经整包配置槽，注册键 = 包名 | `dsh-figma-mcp/src/client/components/settings/register.ts`、`dsh-open-in-editor/src/client/components/settings/register.ts`、`dsh-git-worktree/src/client/components/settings/register-settings-card.ts` | `figma register.spec.ts:168`、`git settings-register.spec.tsx:235`、`oie client-index.spec.ts:306` | 通过 |
| 2.2 | 不带卡片标识、排序、Tab 归属 | 同上（注册项只有 `key` / `locale` / `view`） | 同上三条用例（标题逐字含「无 id / order / tab」） | 通过 |
| 2.3 | 源码 / 文档 / 契约无 `heaven.` 前缀子槽 | 三包无旧槽常量引用 | `grep -rn 'heaven\.' --include='*.ts' --include='*.tsx' --include='*.md' --include='*.json'` 三包命中 **0**（仅 `lib/*.js.map` 构建产物命中，非源）+ `check:repo` ok | 通过 |
| 2.4 | 仍只能拿旧注入面的包在注册点映射 | 三包均只拿宿主整包槽，无需映射；卡只消费 `{ state, actions, t }` | `oie register.ts` 头注（座位拼装无键名映射）+ `oie client-index.spec.ts:306` | 通过（前提不成立：无包仍拿旧面） |

### 需求 3 · 旧配置继续可读

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 3.1 | 键名、类型、默认值不变 | `figma-mcp-fields.ts`、`open-in-editor-fields.ts`、`shared/worktree-switches.ts`（默认值不另立常量，引包内 schema） | `figma-mcp-fields.spec.ts:37,47`、`oie open-in-editor-fields.spec.ts:52,64`、`git switches.spec.ts:23` | 通过 |
| 3.2 | 迁移前保存的值读到，不回退默认 | `projectConfigScope`（快照摊平为字段面） | `plugin-config-page.spec.tsx:278`（卡拿到注册期已保存取值）+ `verify-host.md` 1.4 | 通过 |
| 3.3 | 缺键按默认值补位，不整页失败 | `isAtDefault` / `switchesOf` 的 fail-open 判据 | `plugin-config-page.spec.tsx:370`（无 configForms 也按默认值成页）、`git switches.spec.ts:28`（缺键不算关闭） | 通过 |
| 3.4 | 已保存配置无法解析 → 回退默认值 + 可修提示 | **共享层承接**：`plugin-config-page.tsx` 的「命名空间不可用」分支（按字段默认值成页 + 一句范围说明） | `plugin-config-page.spec.tsx:347`、`:370`、`:382` | 通过（共享层承接，证据为共享包用例） |

### 需求 4 · 写入模型统一为草稿加保存

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 4.1 | 改动先入草稿，点保存才写入 | 三包卡只调 `actions.edit`；宿主 `SettingsForm` 持保存 | `figma …card.spec.tsx:340`、`oie settings-card.spec.tsx:194`、`git settings-register.spec.tsx:330`、`plugin-config-page.spec.tsx:807` | 通过 |
| 4.2 | 保存前拨动不写盘，已保存值不变 | 同上（卡不持写入通道） | 同上四条 + `verify-host.md` 1.4（实机 md5 全程不变） | 通过 |
| 4.3 | 底部只有「保存」，无「放弃修改」 | `plugin-config-page.tsx:320-330`（宿主底部操作行） | `plugin-config-page.spec.tsx:278`（全页一枚保存键）+ `verify-host.md` 4.3（实机底行只有一个按钮） | 通过 |
| 4.4 | 保存失败文案在底部左侧，已保存值不动 | 同上 | `plugin-config-page.spec.tsx:321` + `verify-host.md` 4.4（实机：文案 `left=328`、键 `left=1096`，文件 md5 逐位不变） | 通过 |
| 4.5 | 三包同一写入模型（无「拨动即写」残留） | figma 本批补草稿面（含 `figma-mcp-settings-card.tsx` 的 `state.field('enabled').text`） | 三包各自的「编辑只动草稿 / 复位只改草稿」用例（figma:340,357 / oie:194,210 / git:330,341） | 通过 |

### 需求 5 · 每项配置带「恢复默认」

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 5.1 | 每项各带文字按钮「恢复默认」，标签数 = 按钮数 | `settings-field-row.tsx`（复位常驻，`settings-reset-button.tsx` 渲染） | figma:321 / oie:173 / git:312 + `settings-field-row.spec.tsx:429` | 通过（卡侧计数为结构性恒真，护栏在 shared，见第五节边界） |
| 5.2 | 等于默认值禁用、偏离可点 | `settings-field-row.tsx` 的 `isDraftAtDefault` 判据 | figma:377、`plugin-config-page.spec.tsx:610`、`settings-field-row.spec.tsx:664,670` | 通过（同上边界） |
| 5.3 | 点击只改该字段草稿，保存前不写盘 | `onReset` 只调 `actions.reset` | figma:357 / oie:210 / git:341 / `plugin-config-page.spec.tsx:851` | 通过 |
| 5.4 | 按钮常驻，不随偏离出现或消失 | 复位按钮为行根常驻同级子节点 | `settings-field-row.spec.tsx:352`（默认态下常驻且禁用） | 通过 |
| 5.5 | 文案逐字「恢复默认」，不写「重置」 | 三包 `KEY.settingsResetDefault` | `figma-mcp-fields.spec.ts:99`、`oie open-in-editor-fields.spec.ts:141`（zh 逐字、全文无「重置」） | 通过 |

### 需求 6 · 不出现覆盖徽章

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 6.1 | 无「已覆盖 / 已更新」类徽章 | 字段行布尔走原生分支，不渲染 `Tag` | figma:382 / oie:300 / git:356 + `verify-host.md` SC-01②（实机命中 0） | 通过（护栏在 shared，见第五节） |
| 6.2 | 无空徽章节点 | 同上 | 同上三条用例（偏离态下零 `Tag`、零空容器） | 通过（同上） |
| 6.3 | 偏离只用复位按钮启用态表达 | 同上 | 同上 | 通过 |

### 需求 7 · 字段面与几何统一

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 7.1 | 字段数 = 配置项数；说明块 / 测试行 / 底部行不计 | 三包字段表 + 卡体 | figma:321、`figma-mcp-fields.spec.ts:32`、`oie …fields.spec.ts:47`、`git settings-register.spec.tsx:312`、`figma …card.spec.tsx:418`（指引不计字段） | 通过 |
| 7.2 | 只用八种形态 | `config-field-specs.ts:39`（形态枚举）+ `settings-field-row.tsx` 的形态分派 | `config-field-specs.spec.ts:87`、`settings-field-row.spec.tsx:582-637` | 通过 |
| 7.3 | 标签一律在字段上方 | **未落**：共享字段行缺 `settings-field-row.module.css`，行根只带 `data-settings-field-row`、零 CSS import，标签与控件同行（标签在左） | 实机：`task-back/ui-screens.md` SC-01 ① / SC-06 ③ / SC-09 ③ 三屏 8 行读数一致（`labelLeftOfSwitch=0`、`labelTopVsSwitchTop=3`） | **未通过**（承接 D-04，见第四节） |
| 7.4 | 同形态几何相同且等于宿主字段声明 | 八形态中五种可编辑形态全走宿主控件（`Switch` / `SettingsValueField` / 原生 `select` / `textarea`） | `settings-field-row.spec.tsx:582-630`（分派）+ `ui-screens.md` 实机读数（三屏开关均 36×20、标签高 18，无包间差异） | 通过 |
| 7.5 | 分组标题辖字段不足六个时不用 | 三包字段表均无 `group` 项（figma 1 / oie 3 / git 4 项平铺） | `figma-mcp-fields.spec.ts:41,56`、`oie …fields.spec.ts:60`、`config-field-specs.spec.ts:87` | 通过（前提：无分组标题） |
| 7.6 | 不可编辑项呈不可用态 + 原因说明 | `settings-field-row.tsx` 的 `data-disabled` + 原因占说明位 | `settings-field-row.spec.tsx:459,489`、`oie settings-card.spec.tsx:254`（联动禁用原因逐字） | 通过 |

### 需求 8 · figma-mcp 的三段、测试与状态

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 8.1 | 三段固定为参数 → 验证 → 状态，段数恰三，无段标题 | `figma-mcp-settings-card.tsx`（三个 `section`：字段 + 指引 / 测试 / 状态） | `figma …card.spec.tsx:309` + `ui-screens.md` SC-01 ③（实机三段 `top` 递增、无标题节点） | 通过 |
| 8.2 | 测试行与状态行分两行，不共容器；结果点后才出现 | 同上（`.verifyRow` 与 `.statusRow` 分属两段） | `figma …card.spec.tsx:396,404` + SC-01 ④（实机两段相差 82px） | 通过 |
| 8.3 | 测试用编辑区当前草稿值 | `card-api.ts`（`runProbe` 空体）——本包测试不消费任何配置取值，故草稿值无可传面 | `figma …card.spec.tsx:539`（状态段取重拉读数）+ `:603`（空体 POST） | 通过（空体例外下成立，见 8.5） |
| 8.4 | 测试失败不改已保存配置 | 探测结果只进结果行 | `figma …card.spec.tsx:561`（前后逐字段相等、`actions.save` 零次） | 通过 |
| 8.5 | 空请求体属合法例外；测试前后配置逐字段相等 | `card-api.ts` + `shared/protocol.ts`（`FIGMA_MCP_ROUTES.test`） | `figma …card.spec.tsx:603,619,633`（成功 / 错误信封 / 网络层失败三形态）+ `:561` | 通过 |
| 8.6 | 四档归位，无第五档、无无档分支 | `card-model.ts:109-127`（五名 → 四档）+ `shared/settings/status-tier.ts:24-43` | `figma …card.spec.tsx:460`（逐档同档）、`:485`（未就绪 → 灰）、`:499`（读数缺失 → 灰）+ `status-tier.spec.ts` | 通过（组件级四档全覆盖）/ **实机未核过**：绿（`ready`）与黄（`plugin-disconnected`）两档需真实桥，见第四节 |
| 8.7 | 徽章取状态句首分句，说明句给下一步动作 | `card-model.ts` 的 `badgeOf` / `summaryOf`（双键分支，不切分） | `figma …card.spec.tsx:460`（徽章与说明逐字）+ `ui-screens.md` SC-01 ⑥（实机「桥未启动」对「…重新启用本插件后再回到本卡查看。」） | 通过 |
| 8.8 | 依赖未安装与桥未启动各自可见 | `card-model.ts:109-127`（`dependency-missing` 与 `unmounted` 两支） | `figma …card.spec.tsx:508`（两支红各渲染一次、文案可分辨） | 通过（组件级）/ **实机未核过**：现环境只有「桥未启动」一支可达，见第四节 |
| 8.9 | 保留使用前置指引，作说明块、不计字段数 | `figma-mcp-settings-card.tsx` 的 `.guide` 块 | `figma …card.spec.tsx:418`（唯一 Release 链接、不计字段）+ SC-01 ③（实机 `990..1082` 在参数段内） | 通过 |

### 需求 9 · 联动禁用面

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 9.1 | `showWorkspaceMenu` 为假 → 第三项不可用 + 原因 | `open-in-editor-settings-card.tsx`（联动只在卡里判） | `oie settings-card.spec.tsx:227,254` + `ui-screens.md` SC-06 ④（实机原因句逐字） | 通过 |
| 9.2 | 重开后恢复可编辑，草稿不被重置 | 同上（草稿在宿主模型，不随禁用清空） | `oie settings-card.spec.tsx:254` + SC-06 ④（实机 `aria-checked` 保持 `false`） | 通过 |

### 需求 10 · 两层启用开关

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 10.1 | 插件行开关与启用字段各自独立生效 | `figma-mcp-settings-card.tsx`（行开关决定进程与状态档；`enabled` 只走配置） | `figma …card.spec.tsx:485,499`（状态面由行 / 桥决定，与 `enabled` 取值分开）+ `:508`（`unmounted` 与 `enabled` 两支并立） | 通过 |
| 10.2 | 行关闭时启用字段不可用 + 就地提示 | **未落地**：宿主按包槽不下发行停用信号（D-01），卡内无该不可用态 | — | **未满足**（承接 D-01，见第四节） |
| 10.3 | 行停用时启用字段按已保存取值展示 | 共享页按快照 / 默认值成页，不清空、不改写 | `plugin-config-page.spec.tsx:300,584` | 通过（组件级；实机无观察面，同 1.5） |
| 10.4 | 启用字段与其他项平级、带说明、不混进操作行 | 字段表把 `enabled` 当普通布尔字段（同形态、同说明位） | `figma-mcp-fields.spec.ts:41,66` + `figma …card.spec.tsx:321`（行序与字段表逐位）+ SC-01 ①（实机在 S1 参数段内） | 通过 |

### 需求 11 · 文案取自字典

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 11.1 | 每条可见文案都能在包字典查到 | 三包 `src/client/i18n/index.ts` + 字段表只带取词键 | `oie settings-card.spec.tsx:286`、`git settings-register.spec.tsx:389`、`figma …card.spec.tsx:460`、`figma-mcp-fields.spec.ts:66` | 通过 |
| 11.2 | 未覆盖文案只限「范围说明 / 状态说明」两类且以「。」收尾 | `shared/settings/shell-text.ts` + `plugin-config-page.tsx` 的范围说明 | `shell-text.spec.ts:16,27`、`plugin-config-page.spec.tsx:347,419` | 通过 |
| 11.3 | 不把两段字典文案或字典与运行时文本拼成一句 | `card-model.ts` 双键分支（徽章 / 说明各取一键，不做切分拼接） | `figma …card.spec.tsx:460`（徽章不含分隔符）+ `shell-text.spec.ts:27` | 通过 |

### 需求 12 · 随包交付的一致性

| ID | 判据（摘要） | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- | --- |
| 12.1 | 各包 lockstep 点位逐字相同 | `package.json` / `src/version.ts` / `README.md` / `docs/limits/*.md`（figma v0.5.0、oie v0.13.0、git v0.15.0） | 三包 `tests/version.spec.ts`、`tests/client/components/settings/*.spec.tsx` 的版本文案断言；`check:repo` ok | 通过 |
| 12.2 | 三包各自独立升版 | 同上（0.5.0 / 0.13.0 / 0.15.0 不同号） | `node -p` 逐包读数 + 三包 `version.spec.ts` | 通过 |
| 12.3 | 沿革性表述不被一并改写（「vX 起」「vX 实测」） | 仅改当前版行 | 各批 `task-back/review-T*.md` 的记录 + `git diff` 逐行（README 只动当前版行） | 通过 |

## 三、未满足清单

| # | 条目 | 档位 | 事实 | 承接 |
| --- | --- | --- | --- | --- |
| 1 | 7.3 标签在字段上方 | **未通过（实机）** | 共享字段行缺 `settings-field-row.module.css`，行内布局整体缺席：标签与控件同行、标签在左。三屏 8 行读数一致（`ui-screens.md` SC-01 ① / SC-06 ③ / SC-09 ③） | `docs/todo/20261203-配置页迁移差异.md` **D-04**，另立规则面 spec（第四份 CSS + `SHARED_MODULES` / `classes.ts` / `limits` 的「三份」表述同批）。本批不补设计。该簿 SC-02 ① 行里「标签在上方已成立」的错误表述已按实机就地更正 |
| 2 | 10.2 行关闭时启用字段不可用 + 就地提示 | **未满足** | 宿主按包槽不下发插件行启用态，卡内无该不可用态（`figma-mcp-settings-card.tsx:23` 明写「行停用信号缺席（D-01）」） | `docs/todo/20261203-配置页迁移差异.md` **D-01**：留待宿主侧提供停用态可测面，或后续批改经聚合子槽取行态 |
| 3 | 1.5 行停用时页可打开、读到已保存取值、其余字段可编辑 | **未核过（实机）** | 行停用后该包浏览器半区不加载、配置节整节消失，真机无观察面；组件级有 `plugin-config-page.spec.tsx:300,382` 的断言 | 与 #2 同源，随 **D-01** 承接 |
| 4 | 8.8 「依赖未安装」与绿 / 黄档实机可见性 | **未核过（实机）** | 组件级两支红各渲染一次（`figma …card.spec.tsx:508`）；实机只到「桥未启动」（红）。「依赖未安装」需摘装 `@figwright/mcp`，绿 / 黄需真实 Figma 桥 | `docs/todo/20261203-配置页迁移差异.md` 第 2 节 SC-01 ⑦ 行追加实机缺口，由真实 Figma 环境或摘装环境的后续批补核；重放命令见 `ui-screens.md` 第 64 行 |
| 5 | 8.6 绿（`ready`）/ 黄（`plugin-disconnected`）两档实机取色 | **未核过（实机）** | 实机只读到红、灰两档：徽章字色 `rgb(249,250,251)`（中性 ink）、点填色 `rgb(242,90,90)`，填色档不兼职文字；绿 / 黄需真实桥 | 同 #4 |

### 固定点名项（不因上面五条之外而增加）

- **3.4** 记**通过**，实现与证据都在共享层：`plugin-config-page.tsx` 的「命名空间不可用」分支按字段默认值成页并给一句范围说明，用例 `plugin-config-page.spec.tsx:347,370,382`。本批未改共享包，只承接。
- **5.1 / 5.2 的证明力边界**：卡侧「无覆盖徽章 / 空徽章节点」断言结构性恒真——figma `kind` 只有 `boolean`，open-in-editor 三字段同为 `boolean`，共享字段行把 `boolean` 归原生分支（`settings-field-row.tsx:477` 的 `isNativeFieldSpec(spec)` 分派、`:325` 的 `nativeFieldOf`），该分支既不渲染 `Tag` 也不消费 `overridden`（`overridden: false` 那处 `:486` 属 `SettingsValueField` 分支，与布尔行无关，其注释亦写明徽章分支恒关）。故卡侧这几条**不作独立证据**，真实护栏在 shared 的布尔原生分支无徽章：`packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx:351-357`。
- **`R-2-CL-CFG-19` 的「保存 / 启用 / 清除后重拉」子句**：**未满足**。卡内没有保存信号（宿主持有），宿主与共享面均未提供该通道；本 feature 只做到「挂载与测试结束各重拉一次」（`figma-mcp-settings-card.tsx` 的挂载重拉 + `card-api.ts`）。承接：后续票（宿主侧 `SettingsForm` 暴露保存完成信号，或经 `R-2-CL-CFG-19` 的规则面改判）。
- **figma `readBridgeStatus` 的零断言**：**未覆盖**。该函数的 status 请求 URL、错误信封 → `null`、抛错 → `null` 三处，在 `packages/dsh-figma-mcp/tests/**` 已无守卫（基线承担其中两条的状态用例已重写为 api 桩用例）；`runProbe` 有间接覆盖，`readBridgeStatus` 没有。本批 5.1 票面限「不新增用例」，故不记「已覆盖」，承接：后续票补 `card-api` 的直接用例。

## 四、跨任务一致性核对

| 契约 | 实现 | 测试 | 文档 | 一致 |
| --- | --- | --- | --- | --- |
| 注册项形状（`key` = 包名、`locale` = 命名空间、无 `id` / `order` / `tab`） | 三包 `register*.ts` | 三包注册用例（figma:168 / git:235 / oie:306） | 三包 README 的配置段 + `design.md` 注册点小节 | 一致（三处逐字同形） |
| 卡 props 面（`{ state, actions, t }`） | 三包卡组件入参 | `tests/stubs/ui-primitives.ts` + 各卡用例的替身 | `design.md`「卡 props 面」 | 一致（无包自建注入面） |
| 字段表键序（= 渲染顺序） | figma 1 / oie 3 / git 4 项 | `figma …fields.spec.ts:37`、`oie …fields.spec.ts:52,56`、`git settings-register.spec.tsx:320` | 各包 README 配置表 | 一致 |

## 五、设计端到端对齐

| design.md 面 | 落点 | 判定 |
| --- | --- | --- |
| 组件：`SettingsFieldRow` / 三卡 / 三段 / `card-api` | `settings-field-row.tsx`、三包 `*-settings-card.tsx`、`card-api.ts` | 均有落点 |
| 契约：`plugins.bundle.config` 槽、`ConfigCardProps`、`ConfigFieldSpec` | 三包注册点 + `config-field-specs.ts` | 一致（`check:standards` ok） |
| 集成点：三包 `src/client/index.ts` 早退之前接线 | 三处 `ctx.effect` 内注册 | 一致（oie `client-index.spec.ts:278` 断言早退前 provide + 注册） |
| 运行时前置：`DSH_HOME` profile、`cordis.patch.yml` 挂载、装包版本 | 实机读数 `verify-host.md` 环境段 | 一致（三包版本与页头逐字相同） |
| Revalidation Triggers 四条（共享包签名 / 宿主注册项与底部行职责 / `R-2-CL-CFG-8·10·15·17·19` / 包配置键） | 本批未触发任何一条：共享包与宿主实现未改，条款未改判，包配置键与默认值未变 | 无需重跑，`check:all` 为新鲜证据 |

## 六、结论

**`MANUAL_VERIFY_REQUIRED`** —— 全量套件通过（`RC=0`，5733 例），但未满足清单非空，按票面不得记 `GO`：

- 未满足：7.3（D-04）、10.2（D-01）、`R-2-CL-CFG-19` 的重拉子句。
- 未核过（实机）：1.5（D-01）、8.6 的绿 / 黄档、8.8 的「依赖未安装」。
- 未覆盖：figma `readBridgeStatus` 的直接断言（后续票承接）。

承接出处均已在上表点名（`docs/todo/20261203-配置页迁移差异.md` 的 D-01 / D-04、SC-01 ⑦ 行，及后续票）。

退出码：0
