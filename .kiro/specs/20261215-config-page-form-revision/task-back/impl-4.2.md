---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

- 基线 `task-back/baseline.sha` 为 `d1a98a81f7061491ad44e24a13e9a21cf9636bac`（与预期一致）；五份复用日志（2.4、3.1、3.2、3.3、4.1）均存在且对应 typecheck / test RC=0，未重跑。
- `dsh-cost-panel` 为未点名但复用共享动作行的包：`pnpm -C packages/dsh-cost-panel typecheck` RC=0、`pnpm -C packages/dsh-cost-panel test` RC=0（83 files / 1865 tests），原始输出落盘 `task-back/impl-4.2.log`。
- 未点名五包（`dsh-cost-panel`、`dsh-ui-plus`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-git-worktree`）相对 baseline 两条核对命令（`git diff --name-only` / `git status --porcelain`）输出均为空，源码与测试零改动；运行回归由 5.1 `pnpm check:all` 承接。
- SC-1 / SC-2 按 `ui-design.md` 逐项核对：用途、主行动、状态覆盖、不覆盖项、组件映射与核对要点均对上。
- SC-3 存在差异（未对上）：`ui-design.md` 状态覆盖「加载中（上传中）」与核对要点 5 要求上传中态，而当前实现与实现起点基线均为一步式上传，无独立上传中态、无「上传中…」文案、上传期间无禁用。
- 该差异属既有缺口而非本 spec 引入的回退：`requirements.md` 需求 4.5 只要求保留三行开关 +「试听 / 上传」同排且不补说明句，需求 5.2 只要求保持既有行为，`design.md` 对应段落（`:599`）只写保留既有上传态、错误提示与上传落库逻辑；需求 / design 与 UI 契约口径不一致，相对基线未回退。
- 交接：按 `tasks.md` UI 门规则由 5.1 登记到 `docs/todo/<YYYY-MM-DD>-<主题>.md`（写明差异、承接方与待裁决项：补实现上传中态，或修订 UI 契约 / 需求口径），5.1 结论为 `MANUAL_VERIFY_REQUIRED`；本任务不擅自改实现或契约。
- 三屏保存 / 草稿 / 恢复默认语义经宿主 `SettingsForm` 无回退（草稿只进字段面不写盘、保存才写、恢复默认只改草稿）；本任务未修改源码 / 测试 / `tasks.md`，未创建提交。

## 证据明细

### 1. 基线核对

- 命令：`cat task-back/baseline.sha`
- 输出：`d1a98a81f7061491ad44e24a13e9a21cf9636bac`（与任务预期一致，40 位 SHA）。

### 2. 复用证据（按规则不重跑）

| 任务 | 包 | 日志路径 | RC 记录 | 测试摘要 | 回执 |
| --- | --- | --- | --- | --- | --- |
| 2.4 | `dsh-plugin-shared` | `task-back/impl-2.4.log` | `TYPECHECK_RC=0`、`TEST_RC=0` | 23 files / 330 tests passed | `task-back/impl-2.4.md` |
| 3.1 | `dsh-figma-mcp` | `task-back/impl-3.1.log` | `TYPECHECK_RC=0`、`TEST_RC=0` | 20 files / 484 tests passed | `task-back/impl-3.1.md` |
| 3.2 | `dsh-open-design-mcp` | `task-back/impl-3.2.log` | `TYPECHECK_RC=0`、`TEST_RC=0` | 24 files / 274 tests passed | `task-back/impl-3.2.md` |
| 3.3 | `dsh-session-notification` | `task-back/impl-3.3.log` | `TYPECHECK_RC=0`、`TEST_RC=0` | 18 files / 266 tests passed | `task-back/impl-3.3.md` |
| 4.1 | `dsh-open-design-mcp` | `task-back/impl-4.1.log` | `TYPECHECK_RC=0`、`TEST_RC=0`（另 `LINT_RC=0`、`FMT_RC=0`） | 24 files / 291 tests passed | `task-back/impl-4.1.md` |

- 五份日志均存在，且各自包含 typecheck / test 的 `RC=0` 与全绿摘要；回执 `.md` 同号存在，STATUS 均为 `READY_FOR_REVIEW`。

### 3. 新增证据：`dsh-cost-panel` 全量测试与类型检查

- 命令（原始输出全文落盘 `task-back/impl-4.2.log`）：
  - `pnpm -C packages/dsh-cost-panel typecheck` → `TYPECHECK_RC=0`
  - `pnpm -C packages/dsh-cost-panel test` → `TEST_RC=0`，`Test Files 83 passed (83)`，`Tests 1865 passed (1865)`
- 未修改 `dsh-cost-panel` 内任何文件。

### 4. 未点名五包零改动核对

命令（在 worktree 根执行，`task-back/baseline.sha` 内容为 `d1a98a81f7061491ad44e24a13e9a21cf9636bac`）：

- `git diff --name-only "$(cat task-back/baseline.sha)" -- packages/dsh-cost-panel packages/dsh-ui-plus packages/dsh-open-in-editor packages/dsh-prompt-hub packages/dsh-git-worktree`
  - 输出：空（`DIFF_OUTPUT_BEGIN[]DIFF_OUTPUT_END`）。
- `git status --porcelain -- packages/dsh-cost-panel packages/dsh-ui-plus packages/dsh-open-in-editor packages/dsh-prompt-hub packages/dsh-git-worktree`
  - 输出：空（`STATUS_OUTPUT_BEGIN[]STATUS_OUTPUT_END`），确认无未跟踪新文件。
- 结论：五包源码与测试相对实现起点零改动；其运行回归由 5.1 `pnpm check:all` 全量门禁承接。
- 说明：`baseline.sha` 为 spec 目录下的本地未跟踪记录，不在上述五包路径内。

### 5. 三屏 UI 核对表（对照 `ui-design.md` SC-1 / SC-2 / SC-3）

#### SC-1 · Figma MCP · 包详情页配置节

- 用途 / 主行动：在包详情页内调整「启用」开关、查看连接状态并触发连接测试；测试入口为操作行「测试」按钮，保存走宿主页面底部「保存」。实现：`packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx:78-119`；测试：`tests/client/components/settings/integration-save.spec.tsx:405-539`、`figma-mcp-settings-card.spec.tsx:487-567`。结论：对上。
- 状态覆盖：默认（未测试说明 / 四档状态读数句）、加载中（测试中按钮禁用、文案「测试中…」、灰点）、错误（测试失败原因 + 下一步、红点）；成功（已连接读数、绿点）。测试：`figma-mcp-settings-card.spec.tsx:512-606`、`connection-view.spec.ts:39-181`。结论：对上。
- 不覆盖：空、无权限由宿主同步渲染与权限处理，无独立样张；实现未新增。结论：对上。
- 组件映射：宿主 `SettingsForm` / `Switch` / `Button`、共享 `SettingsFieldRow`、共享 `ActionRow`（`split`）、本包「使用前置」提示块；标准未覆盖的新组件：无。结论：对上。

| 核对要点 | 结论 | 证据（实现 / 测试） |
| --- | --- | --- |
| 1. 自上而下「启用」字段 →「连接测试」操作行 →「使用前置」提示块，无段落标题 | 通过 | `figma-mcp-settings-card.tsx:85-134`；`figma-mcp-settings-card.spec.tsx:337-380`（`['params','verify','guide']`、无 `h1..h6` / 段标题）；`integration-save.spec.tsx:405-423` |
| 2. 「启用」带「恢复默认」；无「已覆盖 / 已更新」徽章 | 通过 | `figma-mcp-settings-card.tsx:88-102`（`SettingsFieldRow` + `actions.reset('enabled')`、`buttonReset` 取宿主词典「恢复默认」）；`figma-mcp-settings-card.spec.tsx:399-486`；`:608-640`（无 `[data-tone]` / 状态徽章）；共享布尔行不渲染 overridden 徽章 |
| 3. 一条 split 操作行：左标题「连接测试」+ 描述行（状态点 + 状态句），右侧唯一「测试」按钮；按钮只含动作词 | 通过 | `figma-mcp-settings-card.tsx:105-119`；`action-row.tsx:91-113`；`figma-mcp-settings-card.spec.tsx:488-510`（行内按钮恰 1 枚、文案 `KEY.testButton`）；`action-row.spec.tsx:205-283` |
| 4. 状态仅出现在描述行一次；不另立状态段 / 徽章 / 行外第二份状态 | 通过 | `figma-mcp-settings-card.tsx:105-119`；`figma-mcp-settings-card.spec.tsx:609-639`（状态句出现 1 次、无 `data-status-row/badge/dot/summary/tone`、无 `role="status"`） |
| 5. 未测试说明；测试中「测试中…」禁用 + 进行中句；成功已连接读数；失败原因与下一步；状态点随档切换 | 通过 | `connection-view.ts:44-86`；`i18n/index.ts:69-81`（`testFail` 含原因与「按使用前置检查后再点一次测试」）；`figma-mcp-settings-card.spec.tsx:512-566`；`connection-view.spec.ts:39-181` |
| 6. 「使用前置」在连接测试之后、保存之前、配置表单最下面，内容与文案不变 | 通过 | `figma-mcp-settings-card.tsx:121-133`；`figma-mcp-settings-card.spec.tsx:364-398`（标题 / 三行前置 / Release 链接 / 端口提示）；`integration-save.spec.tsx:406`（文档顺序参数段、验证段、使用前置块、宿主保存键） |
| 7. 浅 / 深两态结构、状态句与组件形态一致；色值以稿面为准 | 结构通过（视觉观感归 5.1） | `figma-mcp-settings-card.module.css` 仅用宿主 alias token（`--dsw-*`，无硬编码色值）；共享组件两态共用；部署后逐屏看图由 5.1 承接 |

#### SC-2 · Open Design MCP · 包详情页配置节

- 用途 / 主行动：通过「启用」开关与连接测试操作行管理配置；测试先读取最新安装信息再测，保存前同样读取最新配置后写入。实现：`open-design-mcp-settings-card.tsx:96-143`、`card-model.ts:147-175`、`register.ts:33-50`；测试：`settings-card.spec.tsx:401-478`、`register.spec.tsx:316-467`。结论：对上。
- 状态覆盖：默认（状态读数句 / 未测试说明）、加载中（测试中、`saving` 期按钮禁用）、错误（测试失败 / 读取失败 / 保存读取失败在描述行显示原因与下一步）。测试：`settings-card.spec.tsx:479-631`、`register.spec.tsx:343-404`、`connection-view.spec.ts:92-221`。结论：对上。
- 不覆盖：空、无权限由宿主处理，仅启用开关与操作行，无独立样张。结论：对上。
- 组件映射：宿主 `SettingsForm` / `Switch` / `Button`、共享 `SettingsFieldRow`、共享 `ActionRow`（`split`）；无新组件；旧 `probe-result.tsx` 已删除（`connection-view.spec.ts:222-240`）。结论：对上。

| 核对要点 | 结论 | 证据（实现 / 测试） |
| --- | --- | --- |
| 1. 仅「启用」字段、「连接测试」操作行与「保存」按钮；无可编辑配置 / JSON / 粘贴说明 / 端点读数 | 通过 | `open-design-mcp-settings-card.tsx:112-144`；`settings-card.spec.tsx:255-316`（仅 1 行字段、无 textarea / input、无 `data-endpoint-summary`、无禁用词）；`register.spec.tsx:251-273` |
| 2. 无「同步」按钮 / 手动同步入口 | 通过 | `open-design-mcp-settings-card.tsx:112-144`；`settings-card.spec.tsx:256-278`（`queryByRole('button', { name: '同步' })` 为 null） |
| 3. 连接测试一条 split 操作行；状态仅在描述行一次，无徽章 / 第二份状态 | 通过 | `open-design-mcp-settings-card.tsx:130-143`；`action-row.tsx:91-113`；`settings-card.spec.tsx:318-338`、`:279-289`（无 Tag / tone / ProbeResult / 独立结果行） |
| 4. 描述行覆盖未测试、测试中（禁用「测试中…」）、已连接读数、失败原因与下一步四态；结果留到下次测试或重进 | 通过 | `connection-view.ts:67-99`；`card-model.ts:147-175`；`settings-card.spec.tsx:479-575`；`connection-view.spec.ts:92-185`；`card-model.spec.ts:169-185` |
| 5. 测试先读最新安装信息与配置再测、无需先保存；保存同样读最新配置写入 | 通过 | `card-model.ts:147-175`、`register.ts:33-50`；`settings-card.spec.tsx:402-478`；`register.spec.tsx:317-342`、`:448-467`（detect 1 次 → 写入 / 测试 1 次，请求体为最新配置格式化体） |
| 6. 读取失败 / 安装信息不可识别时在描述行当场显示失败原因与下一步，不沿用旧配置测试或写入 | 通过 | `connection-view.ts:30-45`、`save-gate.ts:28-58`、`register.ts:33-50`；`settings-card.spec.tsx:437-477`、`:576-631`；`register.spec.tsx:343-404`；`connection-view.spec.ts:186-221` |
| 7. 仅「启用」字段有「恢复默认」 | 通过 | `open-design-mcp-settings-card.tsx:116-127`；`settings-card.spec.tsx:290-302`（全页 1 枚复位；reset 只交 `enabled` 草稿、不触碰 `rawConfig`） |
| 8. 无独立段标题，按参数 → 验证两段呈现；浅 / 深两态结构一致 | 通过（视觉观感归 5.1） | `open-design-mcp-settings-card.tsx:113-144`；`settings-card.spec.tsx:224-254`（恰两段、无标题节点、根容器无卡壳）；`open-design-mcp-settings-card.module.css` 无硬编码色值 |

#### SC-3 · 声音提醒 · 包详情页配置节

- 用途 / 主行动：用滑块调音量并管理「完成」「提问」「授权」三行开关及行内「试听」「上传」小动作；保存走页面底部「保存」。实现：`notifications-section.tsx:185-283`、`shared/config.ts:42-50`；测试：`settings.spec.tsx:248-300`、`:310-436`。结论：对上。
- 状态覆盖：默认（三行布局与音量滑块）；错误（上传失败：行内 `role="status"` 提示、不落库）；加载中（上传中）——差异（未对上）：当前实现与实现起点基线均为一步式上传（选中即 `putCustomAudio`），无独立上传中态、无「上传中…」文案、上传期间「试听 / 上传」无禁用（`notifications-section.tsx:98,136-173,226-273`）；`ui-design.md:60` 要求覆盖「加载中（上传中）」，`:68` 核对要点 5 要求上传中与上传失败态保留既有对应按钮文案、禁用 / 可点形态与提示文字，03 稿面 `03-session-notification.html:116,225-237` 给出「上传中」样张（「试听」禁用 +「上传中…」按钮禁用）。`requirements.md` 需求 4.5（`:51`）只要求三行保持开关 +「试听 / 上传」同排且不补说明句，需求 5.2（`:58`）只要求保持既有保存 / 草稿 / 恢复默认行为，`design.md` 对应段落（`:599`）只写「上传态、错误提示与 … 逻辑不变」；需求 / design 与 UI 契约口径不一致，属既有缺口而非本 spec 引入的回退。结论：差异（未对上）。
- 不覆盖：空、无权限由宿主处理，字段固定，无独立样张。结论：对上。
- 组件映射：宿主 `SettingsForm` / `Switch` / `Button`、共享 `SettingsFieldRow`（原生 `input[type=range]` 与共享 `.slider` 样式）；无新组件。结论：对上。

| 核对要点 | 结论 | 证据（实现 / 测试） |
| --- | --- | --- |
| 1. 「音量」用 `input[type="range"]`，0–100，显示当前读数（如「80%」） | 通过 | `shared/config.ts:42-50`、`notifications-section.tsx:36-44`、`settings-field-row.tsx:237-259`；`settings.spec.tsx:249-269`（`type=range`、`min=0`、`max=100`、`value=80`、读数 `80%`）；`config.spec.ts:151-166` |
| 2. 音量不显示说明句（「0 – 100。」）；音量下无独立「试听」动作行 | 通过 | `VOLUME_SPEC` 无 `hintKey`、`i18n` 已删 `hintVolume`；`settings.spec.tsx:249-269`（无说明句、`preview` 按钮恰 3 枚且都在事件 `role="group"` 内）；`:385-400`；`:642-649`（zh / en 键集锁步且无旧说明句） |
| 3. 音量带「恢复默认」；拖动只更新读数与草稿，点「保存」前不写入 | 通过 | `notifications-section.tsx:187-201`；`settings.spec.tsx:270-300`（拖动 `mutateCalls=0`，保存后写 1 条 `set volume`）、`:472-495`（复位只改草稿、滑块与读数回默认、保存写 `unset`） |
| 4. 三事件行为开关加「试听」「上传」同排，不补说明句 | 通过 | `notifications-section.tsx:203-281`；`settings.spec.tsx:310-325`、`:373-410`（同父子节点、试听在前上传紧随、无 hint 文本） |
| 5. 上传中与上传失败态保留既有按钮文案 / 禁用形态 / 提示文字，三行布局不变 | 差异（未对上） | 当前实现与基线均为一步式上传，无独立上传中态、无「上传中…」文案、上传期间无禁用（`notifications-section.tsx:98,136-173,226-273`）；`settings.spec.tsx:411-436` 仅覆盖一步式上传与失败，无上传中用例；上传失败态（行内 `role="status"` 提示、不落库）相对基线未变；契约要求见 `ui-design.md:60,68`、稿面见 `03-session-notification.html:116,225-237`。相对基线未回退；详见下方 SC-3 差异说明与交接 |
| 6. 浅 / 深两态卡结构一致；色值以稿面为准 | 结构通过（视觉观感归 5.1） | `notifications-section.module.css` 仅用 `--dsw-*` token，无硬编码色值；共享滑块 / 字段行两态共用 |

#### SC-3 差异说明与交接（承接：5.1）

- 差异事实：`ui-design.md:60` 状态覆盖含「加载中（上传中）」，`:68` 核对要点 5 要求「上传中与上传失败态保留既有对应按钮文案、禁用 / 可点形态与提示文字，不改变三行布局」；03 稿面 `03-session-notification.html:116` 写明上传是「选中即上传」的一步式动作、四种状态在同一行内切换，`:225-237` 给出「上传中」样张（「试听」禁用 +「上传中…」按钮禁用）。
- 实现现状：当前实现与实现起点基线 `d1a98a81...` 均为一步式上传（`uploadFile` 直接校验并 `putCustomAudio`，`pickFile` 选中即上传），无独立上传中态、无「上传中…」文案、上传期间「试听 / 上传」无禁用；`notifications-section.tsx:98` 的 `disabled` 仅取 `!state.writable || state.saving`，`:136-173` 上传流程无进行中状态，`:226-273` 按钮只受该值控制；源码 / 测试无「上传中」/`uploading` 标识或文案（`settings.spec.tsx:411-436` 仅覆盖一步式上传与失败）。
- 契约口径：`requirements.md` 需求 4.5（`:51`）只要求三行保持开关 +「试听 / 上传」同排且不补说明句，需求 5.2（`:58`）只要求保持既有保存 / 草稿 / 恢复默认行为；`design.md` 对应段落（`:599`）只写「上传态、错误提示与 … 逻辑不变」。需求 / design 与 `ui-design.md` SC-3 的上传中态要求不一致，属既有缺口而非本 spec 引入的回退；相对基线未回退的既有行为包括三行开关 +「试听 / 上传」同排、行内 `role="status"` 错误提示与上传失败不落库。
- 交接：按 `tasks.md:129` 的 UI 门规则，由任务 5.1 在 `docs/todo/<YYYY-MM-DD>-<主题>.md` 登记本差异，写明差异、承接方与待裁决项（补实现上传中态，或修订 UI 契约 / 需求口径），并使 5.1 结论为 `MANUAL_VERIFY_REQUIRED`。本任务 4.2 不擅自改实现或契约，不修改源码 / 测试 / `tasks.md`，不创建提交。

### 6. 保存 / 草稿 / 恢复默认语义三屏核对

- 共享写路径：`PluginConfigPage` 仍是唯一保存入口（`packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`）；`plugin-config-page.spec.tsx:360-531` 覆盖 `prepareSave` 成功 / `proceed:false` / 抛错 / 无钩子回归，`:739-860` 覆盖逐字段草稿与复位不写盘；`action-row.spec.tsx:178-204` 断言默认 `inline` 形态保持，消费方默认形态不受影响。
- Figma：拨开关只改草稿（写通道零调用）、点保存才写一次 `set(enabled=true)`、恢复默认只改草稿回默认（写通道零调用）、页面上仅一枚保存键——`integration-save.spec.tsx:424-539`。无回退。
- Open Design：复位只交 `enabled` 草稿（不写、不动 `rawConfig`）——`settings-card.spec.tsx:290-302`；保存经 `prepareSave` 先 `detect` 成功才以最新 `rawConfig` 写一次，读取失败写 0 次且描述行显示失败句、可再次尝试——`register.spec.tsx:316-446`。无回退。
- 声音提醒：拖动 / 复位只改草稿、不触发 `mutate`，点保存才写入一次；复位保存写深路径 `unset`；默认值单一真源——`settings.spec.tsx:270-300`、`:437-513`、`:580-601`。无回退。
- 三屏均未新增保存入口或自定义保存按钮，保存态 / 失败态仍由宿主 `SettingsForm` 承载。结论：保存 / 草稿 / 恢复默认语义三屏无回退。

### 7. `_UI:` 标注与实现文件对应核对

- `tasks.md` 标注：2.1 `SC-1, SC-2`；2.2 `SC-3`；2.4 `SC-1, SC-2, SC-3`；3.1 `SC-1`；3.2 `SC-2`；3.3 `SC-3`；4.1 `SC-2`；4.2 `SC-1, SC-2, SC-3`；5.1 `SC-1, SC-2, SC-3`。
- 实现落点对应：SC-1 → `packages/dsh-figma-mcp/src/client/components/settings/{figma-mcp-settings-card.tsx,connection-view.ts,figma-mcp-settings-card.module.css,i18n/index.ts}`；SC-2 → `packages/dsh-open-design-mcp/src/client/components/settings/{open-design-mcp-settings-card.tsx,connection-view.ts,card-model.ts,fields.ts,register.ts,save-gate.ts,open-design-mcp-settings-card.module.css,i18n/index.ts}`（旧 `probe-result.tsx` 已删）；SC-3 → `packages/dsh-session-notification/src/{shared/config.ts,client/settings/notifications-section.tsx,client/settings/notifications-section.module.css,client/i18n/index.ts}`；共享层 → `packages/dsh-plugin-shared/src/client/components/settings/{action-row.tsx,settings-field-row.tsx,config-field-specs.ts,plugin-config-page.tsx}` 及对应 `index.ts`、`README.md`。
- 结论：`ui-design.md` 屏清单 / 覆盖矩阵与 `tasks.md` `_UI:` 标注、已改动实现文件三处映射一致；SC-3 状态覆盖「加载中（上传中）」无实现位 / 测试位，属既有差异（见 §5 的 SC-3 差异说明与交接），由 5.1 登记 `docs/todo/` 并将结论置为 `MANUAL_VERIFY_REQUIRED`（5.1 将输出三列对照表）。
