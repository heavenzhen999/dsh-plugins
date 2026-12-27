# 调研与设计决策

## 概要

- **功能**：`20261215-config-page-form-revision`
- **调研范围**：扩展（既有插件配置页、共享 UI 基建与三包设置卡）；按 `design-discovery-light.md` 执行聚焦发现，不新增第三方依赖
- **关键发现**：
  - 共享 `PluginConfigPage` 持有宿主 `SettingsForm` 的 `onSave`；设置卡本身没有保存钩子。open-design 的「保存前重读最新配置」必须在共享包装层加一个可选的保存前准备钩子，否则只能改宿主 `SettingsForm`（越界）。
  - 共享 `ActionRow` 现在被 `dsh-cost-panel` 与两页 MCP 配置页共用；直接改它的默认布局会改变 07 页的刷新动作行，违反需求 5.1。应新增可选的 `split` 形态，默认形态保持不变。
  - open-design 已有 `POST /detect`（读安装信息并复算端点）与 `POST /test`（可直接接收格式化后的 `servers` 配置作为测试体），`formatPastedConfig` / `parsePastedConfig` 互逆。测试与保存都可通过「先 detect、再使用当次结果」实现，不必新增服务端路由；配置 schema 的 `rawConfig` 保留为不渲染的内部字段，作为保存写入口的载体。
  - 共享字段形态目前缺少滑块；`SettingsFieldRow` 的数字形态交宿主 `SettingsValueField`。新增滑块形态后，音量可在共享层得到 `input[type="range"]`、当前读数与 `min` / `max`，同时移除音量的说明句与独立「试听」动作行。
  - figma、open-design 两卡都还保留「参数 → 验证 → 状态」三段与状态徽章；要改到「参数 → 验证」两段、描述行单一状态点与状态句，并统一按钮「测试 / 测试中…」文案与禁用语义。

## 调研日志

### 共享配置页与保存入口

- **背景**：需求 3.4 要求保存时重读最新配置并写入；现有宿主 `SettingsForm` 只有底部保存按钮与 `actions.save()`，设置卡不能拦截该按钮。
- **参考来源**：`packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`、`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`、各包 `tests/stubs/ui-primitives.ts`
- **发现**：
  - `PluginConfigPage` 的 `onSave` 直接调用 `actions.save()`；`ConfigCardActions.save` 虽在类型里，但卡收不到底部按钮事件。
  - `SettingsForm` 的保存键由宿主按 `dirty / invalid / saving` 控制禁用；这是宿主行为，本 spec 不改。
  - 宿主表单模型按注册点传入的字段规格解析草稿并 `mutate`；因此隐藏的 `rawConfig` 仍须留在注册字段表中，才能被保存操作写入。
- **影响**：在 `BundleConfigPageOptions` / `PluginConfigPageProps` 增加可选 `prepareSave` 回调：保存前先调用它；它返回 `proceed: false` 时不调用宿主保存，返回 `edits` 时先把这些字段草稿写入模型再保存。无该回调的页面行为不变。

### open-design 自动读取测试与保存

- **背景**：需求 3.1–3.5 要求配置节只剩启用字段、连接测试操作行与保存按钮，测试与保存都先读取最新安装信息与配置，读取失败当场报错且不沿用旧值。
- **参考来源**：`packages/dsh-open-design-mcp/src/behaviors/autodetect.ts`、`src/routes/detect.ts`、`src/routes/test.ts`、`src/shared/paste.ts`、`src/client/components/settings/*`
- **发现**：
  - `/detect` 每次调用重新读安装信息并 `stat` 候选套接字，返回 `DetectOutcome`；成功支 `server` 可直接经 `formatPastedConfig` 变成 `/test` 的草稿体。
  - `/test` 有请求体时按请求体解析并探测，不读写配置；无请求体时才回退已保存配置。因此测试可用「`/detect` 最新结果格式化后作为 `/test` 请求体」实现，不落盘。
  - 现有卡片有「配置 JSON」编辑区、「同步」动作行、端点摘要、验证结果补充行与状态段，均为需求 3 要移除或替换的旧形态。
  - 现有 `Map` 配置字段表的 `rawConfig` 是保存内容；配置值已经由宿主 schema 管理，无需迁移。
- **影响**：测试流程改为 `postDetect()` → 成功则以 `formatPastedConfig(outcome.server)` 调 `postTest(body)`；`postDetect` 失败，或安装信息无法识别时，直接落可读失败句，不发 `/test`、不落盘。保存流程由 `prepareSave` 调 `postDetect()`；成功时返回 `edits: { rawConfig: formatPastedConfig(outcome.server) }`，失败时不写并把失败句交给卡片状态显示。

### figma 与声音提醒现状

- **背景**：需求 1、2、4、5 分别要求 figma 顺序与操作行、音量滑块与去冗余说明。
- **参考来源**：`packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`、`packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx`、`packages/dsh-plugin-shared/src/client/components/settings/action-row.tsx`
- **发现**：
  - figma 当前顺序是参数段 → 使用前置 → 验证段 → 状态段；状态段含 `Tag` 徽章与第二份状态文案；验证按钮文案固定，不随测试态变化。
  - figma 的探测 API 与桥状态读取已有，卡片只需重排布局、移除状态段、把状态句与状态点并入操作行描述行。
  - 声音提醒音量当前是 `number` 字段，有 `hintVolume` 说明句和独立「试听」动作行；三个事件行已经是开关加「试听 / 上传」同排动作。
  - 共享 `ActionRow` 默认被 07 页刷新动作行使用，默认形态必须保持不变。
- **影响**：`ActionRow` 以 `variant` 区分 `inline`（默认）与 `split`（新增）；figma / open-design 使用 `split`，07 页不传 `variant` 保持原样。音量字段改为共享滑块形态，删除说明句与独立试听行，保留字段内「恢复默认」。

### 共享字段形态与滑块

- **背景**：`R-2-CL-CFG-12′` 将滑块列为第九种字段形态；当前 `ConfigFieldSpec` 只有七种。
- **参考来源**：`packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts`、`settings-field-row.tsx`、`docs/standards/2-client-配置页形态.md`
- **发现**：
  - 字段规格目前用 `number` 承载音量；共享行对数字交宿主 `SettingsValueField`。
  - 滑块需要 `input[type="range"]`、当前读数与 `min` / `max`；宿主没有滑块字段组件，需由共享行直接渲染，且取值控件与读数节点的类可用共享层样式（`R-2-CL-CFG-14′` 的滑块例外）。
  - 宿主字段容器 / 标签 / 说明仍走宿主字段类；复位行为沿用共享重置按钮。
- **影响**：`ConfigFieldSpec` 增加 `slider` 种类（带 `defaultValue`、`min`、`max` 与可选读数后缀）；`parseDraft` 按数字边界规则处理；`SettingsFieldRow` 增加原生滑块渲染分支与读数节点；`CONFIG_FIELDS.volume` 切换为滑块规格并去掉说明键。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 共享包装层增加可选保存前准备钩子 | 在 `PluginConfigPage` 的 `onSave` 前调用注册点提供的 `prepareSave`，再把结果草稿写入模型并保存 | 复用宿主保存按钮与写入通道；不碰宿主实现；无钩子页面零变化 | 钩子调用期间宿主按钮不会进入 `saving`，需页内防重入 | 采用；只服务本 spec 的自动读取保存需求 |
| 在插件内自建保存按钮并隐藏宿主保存 | 卡自己渲染保存按钮并直调路由写配置 | 完全可控 | 绕过宿主 `SettingsForm`，与需求 3.1「保存按钮」和 5.2 既有保存模型冲突 | 不采用 |
| 新增服务端 save 路由 | 服务端读安装信息并直接写配置文件 | 服务端一次完成 | 绕过宿主配置模型与范围校验；多一套写入口；不必要 | 不采用；`/detect` + 宿主保存足够 |
| 新建独立 split 操作行组件 | 另建 `ConnectionActionRow` | 不影响旧 `ActionRow` | 与 UI 契约的共享操作行映射重复，产生两个同角色组件 | 不采用；给 `ActionRow` 增加 `variant: 'split'` |
| 字段行内手写滑块控件 | 声音提醒卡自己渲染滑块 | 不碰共享层 | 字段标签 / 容器 / 复位须重复借用宿主字段类，违反共享字段行单一出处 | 不采用；共享 `ConfigFieldSpec` 增加滑块形态 |

## 设计决策

### 决策：保存前读取钩子放在共享配置页包装层

- **背景**：open-design 保存必须重读最新配置后再写入，而保存按钮在宿主 `SettingsForm` 内。
- **考虑过的备选**：
  1. 改宿主 `SettingsForm` 的 `onSave` 协议；
  2. 在插件内另起保存按钮与写入口；
  3. 在共享包装层增加可选 `prepareSave`，由注册点提供异步准备函数。
- **选定的做法**：`BundleConfigPageOptions` 新增可选 `prepareSave?: SavePreparer`；`PluginConfigPage` 在 `onSave` 前 `await prepareSave()`。返回 `{ proceed: true, edits?: Record<string, string> }` 时先把 `edits` 作为字段草稿写入宿主表单模型，再调用 `actions.save()`；返回 `{ proceed: false }` 时跳过保存。无 `prepareSave` 的包保持原逻辑。open-design 在注册期创建 `SaveGate` 与 `CardApi`，失败状态写入 gate 供卡片描述行订阅，成功时清 gate 并返回 `rawConfig` 的草稿文本。
- **理由**：保持宿主保存作为唯一写入口，复用既有范围与只读校验；共享层只加一个可选回调，其余包零改动。
- **取舍**：`prepareSave` 期间宿主按钮不会立即显示「保存中…」，用包装层在途标志阻止重复触发；这是可接受的局部限制。
- **后续事项**：共享层测试覆盖无钩子、成功准备、失败跳过；open-design 测试覆盖 detect 成功写最新 `rawConfig`、失败不写且描述行显示失败。

### 决策：`ActionRow` 以 `variant` 区分 split 形态，不另建组件

- **背景**：新操作行要求左标题 + 描述行（状态点 + 状态句）、右侧一枚按钮；旧操作行被 07 页使用，需求 5.1 要求 07 页不变。
- **考虑过的备选**：
  1. 直接改 `ActionRow` 默认布局并同步改 07 页；
  2. 新建第二个操作行组件；
  3. 保留默认 `inline`，新增 `variant: 'split'` 的可辨识联合 props。
- **选定的做法**：`ActionRowProps` 拆成 `inline`（现有字段与渲染）与 `split`（`title`、`description`、`statusTier`、`action`）两个分支；`variant` 缺省为 `inline`。`split` 渲染为一个最近公共祖先容器：标题行、描述行（状态点 + 状态句）、右侧按钮。CSS 增加 split 布局类，默认布局类不变。
- **理由**：07 页与既有测试无需改动；两页 MCP 配置复用同一共享操作行，UI 契约的组件映射成立。
- **取舍**：`ActionRowProps` 成为判别联合，旧调用方必须继续传 `inline` 兼容字段（现状不变）。
- **后续事项**：共享 `action-row.spec.tsx` 保留旧用例并增补 split 用例；07 页测试验证旧形态不变。

### 决策：滑块作为共享字段形态扩展

- **背景**：音量需滑块、当前读数与范围声明，同时不显示说明句、保留恢复默认。
- **考虑过的备选**：
  1. 声音提醒卡直接用原生 `<input type="range">`；
  2. 共享 `ConfigFieldSpec` 增加 `slider` 形态，`SettingsFieldRow` 统一渲染；
  3. 让宿主提供滑块字段组件（超边界）。
- **选定的做法**：`ConfigFieldKind` 增加 `'slider'`；规格含 `defaultValue`、`min`、`max` 与可选 `unit`；`parseDraft` 复用数字形态的取值范围校验；`SettingsFieldRow` 的 native 分支渲染 `input[type="range"]`（`min` / `max`、当前草稿值、禁用态）与读数节点（草稿值 + `unit`，无效草稿回落已保存值）；容器、标签与说明仍取宿主字段类，滑块控件和读数用共享层样式。`CONFIG_FIELDS.volume` 改为滑块规格并删去音量说明键，音量卡移除独立试听动作行。
- **理由**：符合九形态与滑块例外的标准口径；字段行单一出处；后续其他百分比 / 数值滑块可直接复用。
- **取舍**：`ConfigFieldSpec` 与共享行测试面增加一个形态；宿主按现有 `format` / `parse` 转换仍能保存数字值。
- **后续事项**：共享 `config-field-specs.spec.ts`、`settings-field-row.spec.tsx` 增加滑块用例；声音提醒测试断言无说明句、无独立试听行、滑块读数随草稿更新。

### 决策：open-design 复用 detect 与 test 路由，不新增保存或探测路由

- **背景**：测试与保存都要重读最新安装信息；需求 3.3–3.5 要求读取失败不沿用旧值和旧配置。
- **考虑过的备选**：
  1. 新增 `/latest` / `/save` 路由；
  2. 复用 `/detect` 读最新结果，测试时把结果格式化后传入 `/test`，保存时把结果作为 `rawConfig` 草稿交给宿主保存。
- **选定的做法**：复用 `/detect` 与 `/test`；`/test` 仍接受草稿请求体；保存通过共享 `prepareSave` 写入最新 `rawConfig` 草稿后走宿主 `actions.save()`。测试与保存的读取失败都映射到卡片描述行的失败句；`DetectFailure` 四支复用既有可读文案映射。
- **理由**：最少新增服务端面；`/test` 已有不写盘契约；宿主仍是唯一保存写入口。
- **取舍**：测试一次动作发两次请求（detect → test）；保存一次动作发一次 detect + 宿主保存；失败路径不产生写。
- **后续事项**：`card-api.spec.ts` 覆盖 detect/test 请求体；`settings-card.spec.tsx`、`register.spec.tsx` 覆盖测试与保存的失败与成功路径。

## 风险与缓解

- **风险：保存钩子与宿主保存竞态或重复点击** — 包装层用页内 `preparingSave` 标志阻止并发 `prepareSave`；单次保存只执行一次准备与一次宿主保存。
- **风险：`rawConfig` 被当作呈现字段** — 注册字段表保留 `rawConfig` 仅用于宿主保存，卡不渲染、不计配置项、不提供其复位按钮；测试断言配置节无配置 JSON / 端点读数 / 同步入口。
- **风险：共享 `ActionRow` 改动影响 07 页** — 默认 `inline` 形态代码路径不改；共享与 07 页既有测试保持通过，新增 split 用例只覆盖新增分支。
- **风险：figma 状态读数刷新覆盖测试结果** — 描述句解析集中在纯函数，按测试进行中 > 测试结果 > 状态读数的优先次序；状态刷新不重算测试结果分支。
- **风险：读取失败后旧配置仍被测试或写入** — 测试流程 detect 失败即返回、不发 test；保存流程 `proceed:false` 跳过宿主保存；两者均有测试断言写入口调用次数为 0。
- **风险：字典键与稿面文案漂移** — 三包各自维护 `zh` / `en` 锁步字典，删除不再渲染的旧键，卡片测试与 i18n 测试按键断言；文案从已批准稿面取值。

## 参考资料

- `docs/standards/2-client-设计稿.md`
- `docs/standards/2-client-配置页形态.md`
- `docs/projects/设计稿.md`
- `.kiro/specs/20261215-config-page-form-revision/requirements.md`
- `.kiro/specs/20261215-config-page-form-revision/ui-design.md`
- `.kiro/specs/20261215-config-page-form-revision/brief.md`
- Open Design 项目 `dsh-plugins`：`~/Workspaces/open-design-workspace/dsh-plugins/`（`00-base.html`、`01-figma-mcp.html`、`02-open-design-mcp.html`、`03-session-notification.html`）
