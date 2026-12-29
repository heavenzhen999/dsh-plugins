RC=0 ｜ 失败清单：无（本轮 8 张配置卡全部逐张实开、open-in-editor 工作区菜单开关完成关→保存→重载→消失→恢复默认→保存→重载→复原闭环）。MANUAL_VERIFY_REQUIRED 5 项（均附实测依据或单测锚点）：需求 4.1 成功路径与 4.2 的三条不变量（真机只到 spawn 阶段失败）、需求 4.4 可选服务缺席的 fail-open（真机造缺席会带崩宿主自身 UI）、会话行/会话头菜单、通知完成事件、cost-panel 侧栏条数值态。
# 任务 6.3 在真实宿主 Web GUI 中逐面验证

边界：VerificationHarness / ProbeAdapter / EditorConfigReader；需求：2.2、4.1、4.2、4.3、4.4、5.5、5.6；依赖：6.2。
只做验证：未改仓库源码 / 测试 / 锁文件 / `package.json`，未创建提交（`git status --porcelain` 仅本文件未跟踪）。本文件已就地更新为**第 4 轮最终状态**；前三轮的缺陷史见 §5，历史证据路径见 §7。

## 1. 环境（第 4 轮）

| 项 | 值 |
|---|---|
| 基线提交 | `814ef69`（ui-plus 服务就绪门） |
| 宿主 CLI | `/tmp/dsh-cli-rc1/node_modules/.bin/dsh`，`dsh --version` = `0.3.0-rc.1` |
| Node | `v24.22.3` |
| 构建 | 第 3 轮已跑 `pnpm -r --workspace-concurrency=2 build` → RC=0；本轮直接使用同一产物 |
| 临时 `DSH_HOME` | `/tmp/dsh-gui-home-6-3d`（全新）；缺席实验另用副本 `/tmp/dsh-gui-home-6-3-nosettings` |
| profile | `gui`：8 个包写 `dsh.profile.bundles`（+ 宿主 2 条 = 10）、`dependencies` 8 条 `file:`、`node_modules/@heavenzhen999/` 软链 |
| 常驻启动 | 主宿主 `dsh --profile gui --port 0 --no-open` → `http://127.0.0.1:53446/?token=***`；缺席实验宿主 → `http://127.0.0.1:56791/?token=***` |
| 浏览器 | Playwright（`/tmp/pw-gui`）驱动本机 Chrome 159 headless，CDP 复用同一页面 |

启动日志仍只打印 URL（不打印 roster），故「零未激活」用两条等价判据：`pluginManager/listPlugins` 的 `fiberPhase`（主宿主 8/8 `active`，且 §3.1 全流程操作后复测仍 8/8）与控制台 `did not activate`/`failed to import` 文案（主宿主 0 条）。

## 2. 环境调整与操作记录（只动临时 home，未改仓）

1. profile `dependencies` 写 8 条 `file:` 条目：交付态（仅软链）下插件页不列用户包（`installed:false`），补齐后才有「已安装插件」区与 8 张卡；该步骤只影响「能否看见卡」，不影响加载与激活。
2. 需求 4.4 缺席实验用**主 home 的副本**（`/tmp/dsh-gui-home-6-3-nosettings`）追加 `- id: ui-settings` / `disabled: true` 到 `profiles/gui/cordis.patch.yml` 后另起宿主，主环境不受影响（见 §3.3）。

## 3. 逐面检查清单（第 4 轮，8 张卡逐张实开）

| # | 卡（包） | 配置节首行 | 恢复默认 | 保存行 | 原始字典键 | 证据（截图 / 文本） |
|---|---|---|---|---|---|---|
| 1 | 成本面板（dsh-cost-panel） | 刷新频率 | 1 处 | 有 | 无 | `shots/r4-02-cost.png` / `steps/r4-02-cost.txt` |
| 2 | Figma MCP | 启用 | 1 处 | 有 | 无 | `shots/r4-02-figma.png` / `steps/r4-02-figma.txt` |
| 3 | Git工作树（dsh-git-worktree） | worktree 徽章 | 5 处（5 个开关各一） | 有 | 无 | `shots/r4-02-worktree.png` / `steps/r4-02-worktree.txt` |
| 4 | Open Design MCP | 启用 | 1 处 | 有 | 无 | `shots/r4-02-od.png` / `steps/r4-02-od.txt` |
| 5 | 在编辑器中打开（dsh-open-in-editor） | 会话菜单打开方式 | 2 处（两开关各一） | 有 | 无 | `shots/r4-02-editor.png`、`r4-04-editor-card.png` / `steps/r4-02-editor.txt` |
| 6 | 提示词库（dsh-prompt-hub） | 「提示词」按钮 | 1 处 | 有 | 无 | `shots/r4-02-prompthub.png` / `steps/r4-02-prompthub.txt` |
| 7 | 声音提醒（dsh-session-notification） | 音量 | 4 处（音量 + 三段） | 有 | 无 | `shots/r4-02-notify.png` / `steps/r4-02-notify.txt` |
| 8 | 界面增强（dsh-ui-plus） | 启用侧栏样式修正 | 1 处 | 有 | 无 | `shots/r4-02-uiplus.png` / `steps/r4-02-uiplus.txt` |

插件页整体：8 张卡齐、无「本页面的插件未能完成同步」横幅（`shots/r4-01-plugins.png`）。卡外其它面：cost-panel 侧栏条 `data-strip="empty"`（文案「尚无实例 / 前往设置」）；prompt-hub 输入区「提示词」按钮打开词库浮层（新建 → 落盘 → 插入链路见第 1 轮证据）；工作区右键菜单含编辑器行（见 §3.1）。

### 3.1 open-in-editor 开关判定闭环（需求 4.3，工作区侧）

第 3 轮遗留问题「只验证了默认开态」，本轮补齐关→开闭环，逐步截图：

| 步 | 操作 | 实测结果 | 证据 |
|---|---|---|---|
| 1 | 默认态右键工作区行 | 菜单含「在 访达 中打开 / 在 VS Code 中打开 / 在 GitHub Desktop 中打开 / 在 Ghostty 中打开 / 在 终端 中打开 / 复制目录」，另有宿主「重命名 / 在 Finder 中显示 / 归档所有会话 / 删除工作区」与 git-worktree「Worktree 管理」 | `shots/r4-03-ws-menu-on.png` |
| 2 | 打开「在编辑器中打开」卡 | 两开关（会话菜单打开方式 / 工作区菜单打开行）均开，各带「恢复默认」 | `shots/r4-04-editor-card.png` |
| 3 | 关「工作区菜单打开行」 | 开关进入关闭态、卡片转脏态 | `shots/r4-05-editor-off.png` / `steps/r4-05-editor-off.txt` |
| 4 | 点「保存」 | 保存行回到干净态 | `steps/r4-06-editor-off-saved.txt` |
| 5 | **整页重载后**右键工作区行 | 菜单只剩「重命名 / 在 Finder 中显示 / 归档所有会话 / 删除工作区 / Worktree 管理」——编辑器行与「复制目录」**整块消失** | `shots/r4-07-ws-menu-off.png` |
| 6 | 该行「恢复默认」+「保存」 | 行内复位按钮回禁用、保存回干净态 | `shots/r4-08-editor-reset.png` / `steps/r4-08-editor-reset.txt` |
| 7 | **整页重载后**右键工作区行 | 菜单恢复为 5 个编辑器行 + 「复制目录」 | `shots/r4-09-ws-menu-back.png` |

结论：`showWorkspaceMenu` 的读取、保存与「整块摘除/恢复」在真实宿主成立，且改动在重载后才反映为菜单增删，与设计一致。

### 3.2 会话侧菜单实测（需求 4.3 的会话侧 → MANUAL）

- 全页 `data-context-menu-trigger` 计数 = **1**（仅工作区行 `.YDXeBa_projectRow`）；会话行 `.YDXeBa_sessionRow` 内计数 = **0**。
- 对会话行做真实右键（坐标点击）：`[role="menu"] [role="menuitem"]` 数 = **0**，页面无任何菜单出现（截图 `shots/r4-14-session-rightclick.png`）。
- 无模型凭据 → 无法产生消息 → 无会话头「更多」菜单（`sessionHeader` 目标）可测。
- 故会话侧入口**无法在真机构造**，记 MANUAL（§6），不以「工作区侧通过」代替。

### 3.3 需求 4.4（可选服务缺席 fail-open）的真实宿主尝试

做法：复制主 home 为 `/tmp/dsh-gui-home-6-3-nosettings`，在 `profiles/gui/cordis.patch.yml` 追加 `- id: ui-settings` / `disabled: true`（`@deepseek-ai/dsh-client-ui-settings` 即 `configForms` 提供方；组合配置第 621–622 行），另起宿主（`http://127.0.0.1:56791`）。

实测结果（如实记录，不伪造）：

| 观测 | 结果 |
|---|---|
| 本仓 8 个条目 | 全部 `enabled=true`、`fiberPhase=active`（`listPlugins` 实测；含 open-in-editor） |
| 宿主自身 UI | **不可用**：整页只剩「HARNESS / Failed to load plugins」+ 宿主条目 pending 清单；`pageerror` = 0，但控制台 error 含 `web boot: 3 required entries did not activate` 及 `@deepseek-ai/dsh-client-locale: pending (waiting for service: configForms)`、`@deepseek-ai/dsh-client-ui-theme: pending (waiting for services: locale, configForms)`、`@deepseek-ai/dsh-client-ui-settings-account: pending (… configForms)` 等 |
| 副作用 | 侧栏、工作区行、插件页均不可达（`ctxMenu` 选不到 `.YDXeBa_projectRow`，右键菜单数 0；点「插件」无目标），因此**无法**在真机观察「插件仍加载、按默认值成页、不抛未处理异常」 |
| 证据 | `shots/r4-10-nosettings-home.png`、`r4-12-nosettings-view.png`、`r4-13-nosettings-ws-menu.png` / `steps/r4-10-nosettings-home.txt`、`steps/r4-12-nosettings-view.txt` / 宿主日志 `/tmp/dsh-gui-6-3/host6.log`、`boot-check6.txt`、`url6.txt` |

归因：崩的是宿主自身的依赖链（`locale` 与 `theme`/`account` 等宿主条目在等 `configForms`），不是本仓插件；但因此该需求的真机面不可验证，记 MANUAL 并指向单测（§6 第 2 项）。

## 4. 控制台汇总（第 4 轮，按宿主分列）

**主宿主（§3、§3.1、§3.2 全部操作）**

- `pageerror`：0 条；React 相关 error/warning：0 条；`did not activate`/`failed to import`：0 条。
- 唯一 error：`400 /api/dsh-git-worktree/worktrees`，响应体 `{"error":{"code":"not-a-git-repo","detail":{"cwd":"~/Documents/deepseek-harness/default-workspace"}}}` → 按设计的结构化错误，不计失败。

**缺席实验宿主（§3.3）**

- `pageerror`：0 条（说明本仓客户端代码没有抛未捕获异常的机会——页面根本没加载到那一层）。
- error：`web boot: 3 required entries did not activate` + 8 条 `pending (waiting for services: … configForms …)` → 属宿主侧连锁停摆，见 §3.3 归因，不计本仓失败。

## 5. 缺陷史（已在 `ddb4e81` / `814ef69` 修复并复验）

| 轮次 | 现象 | 复验结果 |
|---|---|---|
| 第 1 轮 | ui-plus 客户端条目未激活（`cannot get property "configForms" without inject`）→ 配置卡不渲染 + 插件页同步失败横幅 | 已修复：条目 active、横幅消失、卡挂载 |
| 第 2 轮 | 卡挂载但落在「命名空间不可用」回退分支（标签空、复位键显示 `settingsResetDefault`、无保存行） | 已修复：第 3 轮起卡为可用分支；本轮第 4 轮再次实开确认 |
| 第 3 轮 | 无新缺陷（但只实开 5 张卡、开关判定未闭环、4.4 未覆盖） | 本轮补齐：8 卡逐张实开（§3）、开关闭环（§3.1）、4.4 尝试与 MANUAL 锚点（§3.3、§6） |

非阻塞观察（供文案侧）：ui-plus 关闭态说明句「本插件的工具未注册给模型…」是其自有字典键 `enabledOffHint`，但该插件不注册任何模型工具，语义与实际能力不符；改文案不属本任务范围。

## 6. MANUAL_VERIFY_REQUIRED 汇总（5 项）

| # | 需求面 | 阻塞事实与替代证据 |
|---|---|---|
| 1 | 需求 4.1 成功路径（工具数/耗时/成功分级）与 4.2 的三条不变量（不注册工具、不影响已注册连接、日志不含 `env` 值） | 真机只观测到 `测试失败 · 启动阶段（spawn） · mcp-client(open-design): connect: SdkError: Connection closed`（无 Open Design 可连端点，探测必然失败，成功路径不可构造；三条不变量是副作用约束，页面不可观测）。单测锚点：`packages/dsh-open-design-mcp/tests/host/behaviors/probe.spec.ts:91`（成功路径：工具数/端点/耗时/默认 15000 ms 预算）、`:231`（探测不触碰已注册连接）、`:244`（一次探测只记一条日志且不含 `env` 值）、`:280`（服务缺席 → connect 阶段结构化失败不外抛）、`:292`（服务可用 → 以补齐新必填字段的配置调宿主 `probe`） |
| 2 | 需求 4.4 可选服务缺席时的 fail-open（按默认值成页、不抛未处理异常、不阻断其它功能） | 真机造缺席（禁用 `ui-settings`）会带崩宿主自身 UI（§3.3），无法观察本仓表现。单测锚点：`packages/dsh-open-in-editor/tests/client-index.spec.ts:895`（`describe('· fail-open')`）与 `:896`（无 configForms → 不抛错、服务出口仍在、设置卡仍注册、菜单接线整段不执行）、`:341`（S6b：无 configForms 也先 provide，设置卡仍在早退前注册）、`:392`（缺 configForms 时仍注册）、`:867`（服务缺失：apply 不抛错、不注册菜单贡献、设置卡与服务出口照常）；菜单侧 `tests/client/components/menu/service.spec.ts:137` 断言 `inject` 三必选、`configForms`/`sessions` 不进 inject |
| 3 | 会话行 / 会话头菜单（需求 4.3 会话侧） | 实测依据见 §3.2：会话行 context-menu 触发点 0 个、真实右键 0 条菜单；无模型凭据 → 无消息 → 无会话头「更多」菜单 |
| 4 | session-notification 完成事件实际触发（需求 5.5 通知面） | 无模型凭据无法制造会话完成事件；仅验证到设置卡字段（音量 80%、三段开关与试听/上传）与保存行（§3 第 7 行） |
| 5 | cost-panel 侧栏条数值态（需求 5.5 侧栏面） | 零实例空态（`data-strip="empty"`，「尚无实例 / 前往设置」）；建实例需真实 provider 凭据 |

## 7. 证据路径（全部为实际存在路径）

截图目录为 `/tmp/gui-6-3/shots/`（**不是** `/tmp/dsh-gui-6-3/shots/`，早期稿的该路径已更正）；页面文本与每步 console/network 在 `/tmp/gui-6-3/steps/`。

- 第 4 轮（本轮）：`r4-01-plugins.png`、`r4-02-{cost,figma,worktree,od,editor,prompthub,notify,uiplus}.png`、`r4-03-ws-menu-on.png`、`r4-04-editor-card.png`、`r4-05-editor-off.png`、`r4-07-ws-menu-off.png`、`r4-08-editor-reset.png`、`r4-09-ws-menu-back.png`、`r4-14-session-rightclick.png`、`r4-10-nosettings-home.png`、`r4-12-nosettings-view.png`、`r4-13-nosettings-ws-menu.png`
- 第 4 轮文本/JSON：`/tmp/gui-6-3/steps/r4-*.txt`、`r4s*.json`、`console-aggregate4.json`
- 第 3 轮（保留）：`r3-02-plugins.png`、`r3-03-uiplus.png`、`r3-11-persisted.png`、`r3-12-reset-saved.png`、`r3-13-{cost,editor,notify}.png`、`r3-14-prompthub.png`、`r3-15-ws-menu.png`、`r3-16-od-test.png`、`/tmp/gui-6-3/steps/r3-*`、`console-aggregate3.json`
- 第 2 轮（保留）：`r2-02-plugins.png`、`r2-03-uiplus.png`、`r2-09-uiplus-card.png`、`r2-04-notify.png`、`r2-04-editor.png`、`r2-05-od-test.png`、`r2-07-prompthub.png`、`r2-08-ws-menu.png`、`console-aggregate2.json`
- 第 1 轮（保留）：`02-plugins.png`、`03-plugins-full.png`、`14-ws-context.png`、`16-prompt-hub.png`、`19-prompt-saved.png`、`48-od-test.png`、`60-final-plugins.png`、`61-uiplus.png`、`console-aggregate.json`
- 宿主日志与判据：`/tmp/dsh-gui-6-3/host5.log`、`boot-check5.txt`、`url5.txt`、`dump-config4.txt`（主宿主）；`host6.log`、`boot-check6.txt`、`url6.txt`（缺席实验宿主）
- 原始命令日志：`task-back/verify-gui.log`
- 临时 profile：`/tmp/dsh-gui-home-6-3d`（本轮主环境）、`/tmp/dsh-gui-home-6-3-nosettings`（4.4 缺席实验副本）、`/tmp/dsh-gui-home-6-3c` / `-6-3b` / `-6-3`（第 3/2/1 轮）
- 驱动脚本（仓外）：`/tmp/gui-6-3/setup.mjs`、`setup2.mjs`、`setup3.mjs`、`setup4.mjs`、`restart.mjs`、`restart6.mjs`、`ops.mjs`、`js/*.js`

## 8. 清理

本轮两个宿主进程组（`host5.pid`、`host6.pid`）均按 SIGTERM→SIGKILL 结束；Playwright 驱动的 Chrome（`--user-data-dir=/tmp/gui-6-3/chrome-profile4`）已停止，`pgrep` 复查无残留；临时 `DSH_HOME`、日志、截图按要求保留。全程未执行会改写锁文件的 `pnpm install`，未改仓内任何文件。

退出码 0
