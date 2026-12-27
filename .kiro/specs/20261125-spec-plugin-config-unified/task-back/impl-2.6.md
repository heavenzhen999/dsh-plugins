READY_FOR_REVIEW — F 组四条（CFG-21 – CFG-24）已按五段式追加到标准文件末尾，A–E 逐字未动，自验六项读数符合预期（`check:standards` 只剩「未在标准索引登记」一条，属 3.1 票承接）。

## 落点

| 项 | 读数 |
| --- | --- |
| 目标文件 | `docs/standards/2-client-配置项形态.md` |
| 行数变化 | 274 → 332（+58 行，全部在文件末尾） |
| 编号区间 | 新增 `R-2-CL-CFG-21` – `R-2-CL-CFG-24`；全族 1–24 连续，末条未写到 CFG-25（G 组留给 2.7） |
| 组标题 | `### F 凭据、开关与运行期界面`（第 278 行；A/B/C/D/E/F 次序） |
| A–E 完整性 | `diff <(head -274 现文件) <(追加前副本)` → RC=0、零差异 |
| git 面 | `git diff --numstat` = `292 0`（含 2.2–2.5 未提交的 234 行基底，本票新增 58 行），删除行 0，单一 hunk `@@ -40,0 +41,292 @@` |

## 四条要点表

| 条款 | 标题 | 要点（判据摘要） | 判定手段 |
| --- | --- | --- | --- |
| R-2-CL-CFG-21 | 凭据类取值默认遮蔽并带显示切换 | 字段名/取值命中密钥模式即默认遮蔽并给显示隐藏切换；键值集合只列键名；原文编辑器不套遮蔽；日志面归 `R-1-HS-CFG-6` | spec（默认渲染 + 切换 + 草稿不被改写 + `textarea` 不被遮蔽）+ 静态（概览只列键名） |
| R-2-CL-CFG-22 | 「测试」用编辑区当前草稿值 | 测试入参取草稿、不取已保存；失败不写配置；无连接参数的插件测环境属合法例外（空请求体、零读写） | spec 四步（入参 = 草稿 / 前后配置相等且写入口 0 次 / 保存后再改草稿复测 / 例外体字段数 0）+ 静态 |
| R-2-CL-CFG-23 | 两层启用开关各自独立生效 | 插件行管进程、`enabled` 字段管工具注册；保存不改启用；行关 + 字段真 → 禁用 + 就地提示；启用字段平级、带说明、不混按钮行 | spec 三段（保存载荷、矛盾态、两面互不影响）+ 静态（渲染位置） |
| R-2-CL-CFG-24 | 运行期界面落宿主槽位、不带复位、命中区有下限 | 五类界面各落宿主槽、不塞配置页；不带「恢复默认」；图标按钮命中区 ≥ 24×24；状态说明与触发条件一致 | 静态段（槽名 + 渲染后 box）与人工核验段（核对步骤 + 期望值）分列，不混判 |

## 取证表

### 1. `R-1-HS-CFG-6` 是否存在

**存在，票面引用有效，不是悬空引用。**

- `docs/standards/1-host-配置与设置.md:64` → `## R-1-HS-CFG-6 · 凭据字段不得进日志、错误响应与明文落盘`；条款正文（:66）：「凭据类字段值不得进入任何日志（`ctx.logger` 各方法）、不得进入错误响应（含 `{ error: { detail } }` 信封）、不得以明文落盘」。
- `docs/standards/README.md:31` 索引行登记 `R-1-HS-CFG-1` – `R-1-HS-CFG-6`，区间末位即该条。
- 结论：CFG-21 正文按票面写「值不进日志归 `R-1-HS-CFG-6`」，指向真实条款、且该条确实覆盖「值不进日志」面。

### 2. 密钥键名集合的仓内使用面

| 模式 | 仓内落点（文件:行） | 形态 |
| --- | --- | --- |
| `apiKey` | `packages/dsh-cost-panel/src/shared/types.ts:354`（`apiKey?: string`）；`packages/dsh-cost-panel/src/behaviors/config.ts:114`（`apiKey: z.string().role('secret')`） | 配置字段名 + schema 凭据声明 |
| `token` | `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72`（`SENSITIVE_ENV_PATTERN = /KEY\|TOKEN\|SECRET\|PASSWORD\|PROXY/i`） | 敏感名正则词元 |
| `secret` | 同上 :72；另 `packages/dsh-cost-panel/src/shared/types.ts:349`「schema 声明 `role('secret')`」 | 正则词元 + schema role |
| `password` | 同上 :72 | 正则词元 |
| `bearer` | `packages/dsh-cost-panel/src/behaviors/balance/http.ts:58`（`` authorization: `Bearer ${apiKey}` ``） | 取值形态（请求头） |
| `-----BEGIN` | 仓内暂无使用面（`grep -rn -- '-----BEGIN' packages/*/src` → RC=1） | — |

误红面（已写进条款边界）：`apiKeyEnv` 存 env 名、非 secret，原文见 `packages/dsh-cost-panel/src/behaviors/harness-providers.ts:181-182`「只读的 `apiKeyEnv` 是普通字符串字段（存 env 名，非 secret），照常保留」；按子串判会把它误红，故命中改为词元判 + 引用名限定词（`env`/`ref`/`path`/`name`）豁免。

### 3. 两层启用开关

| 面 | 位置（文件:行） | 字段名/语义 |
| --- | --- | --- |
| 插件行开关（宿主侧） | `packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx:230-247`（`RowSwitch`） | `row.enabled`，语义注释 `slot-contract.ts:39` "Whether the row's entry runs" |
| 整包开关（宿主侧） | 同文件 `:397-420`（`EnableSwitch`） | `pkg.enabled`，`slot-contract.ts:55` "Whether the bundle is switched on" |
| 配置页启用字段（仓内侧） | `packages/dsh-figma-mcp/src/shared/config.ts:29`（`enabled: Volatile<boolean>`），渲染 `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx:224-231`；`packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx:363-375` | `enabled` |

- **保存不改启用**：现值违约——`open-design-mcp-settings-card.tsx:201` `await commit({ rawConfig: draft, enabled: true })`。
- **「行关 + 字段真 → 禁用态 + 就地提示」分支：当前实现没有。** `grep -rn '先在插件列表启用' packages/*/src` → RC=1、零命中。数据面也缺：宿主按包配置槽给页面的 props 只有 `view` 与 `form`（宿主 `slot-contract.ts:26-31`），行开关取值只经详情页贡献的 `subject` 到达插件（`PluginsSubject` `:62-67`、`PluginRowRef.enabled` `:34-41`）。条款据此写成「须从该通道取行状态」，未凭印象假定页面能直接读到行状态。

### 4. 运行期界面的宿主槽位

槽名全部取自宿主槽声明 `packages/extensions/cordis-client-runner/src/client/slot-catalog.ts`（共 114 条），并附仓内消费方：

| 形态 | 槽名 | 宿主声明行 | 仓内消费方 |
| --- | --- | --- | --- |
| 侧栏条 | `sidebar.footer.action` | `:4267` | `packages/dsh-cost-panel/src/client/components/panels/register.ts:91-92` |
| 菜单 | `contextMenu.content` / `sidebar.workspaces.session.menu.item` | `:87` / `:5403` | 宿主持有；本仓菜单为槽内触发按钮 + 宿主 `Menu` 组件 |
| 浮层 | `shell.overlay` / `workspace.toast` | `:4009` / `:5730` |  |
| 徽章 | `conversation.session.header.actions` / `plugins.detail.badge` | `:2036` / `:2940` | `packages/dsh-git-worktree/src/client/index.ts:392-400` |
| 弹窗 | **宿主无对应槽**（114 条槽里以 `dialog`/`modal` 命名的为 0 条） | — | 按宿主 `Modal` 组件门户处理：宿主 `Modal.tsx:59`（`createPortal`）；仓内 `packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx:8`、`:34`；`packages/dsh-cost-panel/src/client/components/panels/sidebar-strip-panel.tsx:30`、`:156` |

- 附注（登记为遗留）：仓内常量 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`（`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:42`，值 `sidebar.workspaces.row-menu`）注释称「官方 shell 声明」，但宿主源码中该槽名零命中（`grep -rn 'row-menu' packages apps` 只命中 `ui-workspace` 的注释文本，无槽声明）。该常量只作只读探针、不注册，故未采入条款槽名集合。

### 5. 24×24 命中区

- 条款判据写成可机械核对形态：「取图标按钮节点的**渲染后 bounding box**，断言宽 ≥ 24 且高 ≥ 24；不按 CSS 声明值判（内衬补足即算）；判定对象是承载点击的按钮节点，图标本身（`svg` 与承载 `svg` 的图标容器）不是判定对象」——这一边界是为避免把「行内 14px 图标」误红（`prompt-hub-launcher.module.css` 的 `.icon` 14×14、`open-in-editor` 的 `.rowIcon` 14×14 都在行按钮内）。
- 合规样例：`.iconBtn` `width: 26px; height: 26px; padding: 0`（`packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:90-96`），按钮节点 `packages/dsh-git-worktree/src/client/components/base/worktree-manager-modal.tsx:423-433`/`:434-443`，其内图标 14px——命中区 26×26。
- 不合规样例：`.badgeCopy`（`packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:229-241`）只有 `padding: 0`、无 `width`/`height`，按钮 `packages/dsh-git-worktree/src/client/components/badge/worktree-badge.tsx:196-208`，图标 `size={12}` → 按声明推算约 12×12，低于下限（未做渲染测量，条款已注明待断言落地后按 box 复验）。

## 自验原文

```
$ grep -nE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md   （sed 去标题，只留编号）
14:## R-2-CL-CFG-1
24:## R-2-CL-CFG-2
34:## R-2-CL-CFG-3
46:## R-2-CL-CFG-4
56:## R-2-CL-CFG-5
66:## R-2-CL-CFG-6
78:## R-2-CL-CFG-7
92:## R-2-CL-CFG-8
104:## R-2-CL-CFG-9
118:## R-2-CL-CFG-10
134:## R-2-CL-CFG-11
148:## R-2-CL-CFG-12
164:## R-2-CL-CFG-13
178:## R-2-CL-CFG-14
192:## R-2-CL-CFG-15
208:## R-2-CL-CFG-16
222:## R-2-CL-CFG-17
236:## R-2-CL-CFG-18
250:## R-2-CL-CFG-19
264:## R-2-CL-CFG-20
280:## R-2-CL-CFG-21
294:## R-2-CL-CFG-22
308:## R-2-CL-CFG-23
322:## R-2-CL-CFG-24

$ grep -oE '^## R-2-CL-CFG-[0-9]+' … | sed 's/.*CFG-//' | tr '\n' ' '
1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24
```

```
$ grep -nE '^### ' docs/standards/2-client-配置项形态.md
12:### A 落点与注册
44:### B 复位与状态
76:### C 形态与写入
132:### D 组件与样式
206:### E 文案、MCP 三段与状态
278:### F 凭据、开关与运行期界面
```

```
$ git diff --numstat
292	0	"docs/standards/2-client-\351\205\215\347\275\256\351\241\271\345\275\242\346\200\201.md"

$ git diff -U0 -- docs/standards/2-client-配置项形态.md | grep '^@@'
@@ -40,0 +41,292 @@
```

```
$ grep -nE '\.kiro|需求 ?[0-9]' docs/standards/2-client-配置项形态.md
RC=1
```

```
$ wc -l docs/standards/2-client-配置项形态.md
     332 docs/standards/2-client-配置项形态.md
```

```
$ pnpm check:standards > /tmp/s26.log 2>&1; echo RC=$?; tail -n 20 /tmp/s26.log
RC=1
$ node scripts/check-standards.mjs
docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记
check:standards失败（1 处）
[ELIFECYCLE] Command failed with exit code 1.
```

附：A–E 完整性另跑一次——`diff <(head -274 docs/standards/2-client-配置项形态.md) /tmp/cfg-before.md` → RC=0、零差异行。

## 偏差与遗留

1. **`R-1-HS-CFG-6` 引用（无偏差）**：票面写「值不进日志归 `R-1-HS-CFG-6`」；实际该条存在（`1-host-配置与设置.md:64`），我按票面原样引用，未改号。之所以单列一条，是因为票面要求先核这条，核完确认不是悬空引用。
2. **组名**：票面括注「凭据、测试、两层启用与运行期界面」；实际标题写 `### F 凭据、开关与运行期界面`。理由：与 `design.md` 的 F 组标题同名，且 CFG-22（测试）与其余三条同族，组名不另列「测试」以免读成四条并列主题。票面只约束「`### F <组名>`」的形态，未钉组名文字。
3. **CFG-21 命中面收窄**：票面/称为「字段名或取值命中密钥模式」；实际在派生约束里写成「词元判（不做子串）+ 引用名限定词豁免 + 取值形态判（`Bearer ` / `-----BEGIN `）」。理由：按子串判会误红仓内合规写法——`apiKeyEnv`（存 env 名、非 secret，`harness-providers.ts:181-182`）、`tokenUsage` / `fontSizeToken` 这类非凭据标识符。
4. **CFG-21 判定面限定**：票面按「字段名或取值」判；实际把判定面限定为「配置页以取值控件承载的字段」，schema 里声明为不进表单的透传字段不在面内。理由：cost-panel 的 `apiKey` 是「不进表单、只作透传」字段（`shared/config.ts:152-155`），没有渲染节点，按字面判会把一个本来就没有控件的页面判红。
5. **CFG-23 提示文案**：票面写「就地提示需先在插件列表启用」；实际把「先在插件列表启用」写成**提示句必须含的动作短语**（作判据），并注明文案取值来源归 `R-2-CL-CFG-16`。理由：条款不自编文案，动作短语可机械核对、文案本体由字典承载。
6. **CFG-23 数据面缺口（遗留，影响后续迁移票）**：票面要求「行关 + 字段真 → 禁用 + 就地提示」；实际宿主按包配置槽的 props 只有 `view` + `form`（`slot-contract.ts:26-31`），行开关取值只经 `plugins.detail.*` 的 `subject` 到达插件（`:62-67`）。条款据此写「须从该通道取行状态」，未假定页面能直读行状态；实现该分支要么由页面注册详情页贡献取 `subject`，要么由宿主把行状态补进配置 props——留给迁移票裁定。
7. **CFG-24 弹窗无对应槽**：票面写「运行期界面落宿主对应槽位」；实际宿主 114 条槽里没有 `dialog`/`modal` 类槽名（`grep -cE "^    key: '.*(dialog|modal)"` → 0）。按「该形态宿主无对应槽，按宿主 `Modal` 组件（门户到 frame 根）处理」写入条款，判据改为「弹层不在配置条目子树内」。
8. **CFG-24 判定面**：票面未区分宿主 chrome 与配置条目；实际写明「判定面是配置条目自身渲染的子树，宿主画在详情页上的页头、徽章、区块不算配置页」。理由：详情页徽章经 `plugins.detail.badge` 由宿主投放，不排除会把宿主自身画的东西判成插件违规。
9. **`sidebar.workspaces.row-menu` 不可核（遗留）**：仓内 `slot-names.ts:42` 的常量注释称「官方 shell 声明」，宿主源码里该槽名零命中。未采入条款槽名集合（该常量只作只读探针、不注册）。建议后续核实该常量是否已失效。
10. **`.badgeCopy` 的 12×12 未渲染实测（遗留）**：读数由 CSS 声明（`padding: 0`、无宽高）与图标 `size={12}` 推算，未做渲染测量；条款已注明「按渲染后的 box 复验并回填读数」。
11. **figma `enabledDesc` 一文案承担两面（遗留）**：说明原文同时写「启动本机桥进程」（应归插件行）与「把 5 个 Figma 工具注册给模型」（应归启用字段）。条款按「须写明管工具注册」判过，但该文案与两层分工不同向，已在实测依据里登记为待迁移。
12. **宿主 `SettingsSecretField` 无显示切换（遗留）**：宿主只有 `type="password"` 遮蔽（`fields.tsx:125`、`:142`），没有显示/隐藏按钮，CFG-21 的切换节点须页面自建或宿主补齐。
13. **`heaven.plugins.settings.item` 自编槽仍在用（遗留）**：不在宿主槽名单内，属 `R-2-CL-CFG-2` 已判废除的聚合子槽；本条未把它算作运行期界面槽，登记待 2.x 迁移清理。

## 未做

- 未改 `docs/standards/README.md` 索引（3.1 承接）——故 `check:standards` 仍报 1 处「未在标准索引登记」，这是本票预期状态，不是失败。
- 未改 `docs/门禁规范.md` 归属表（3.2 承接，CFG 行状态「待落地」由该票登记）。
- 未改 `docs/standards/2-client-设置卡与面板形态.md`（3.3 承接）。
- 未写任何断言本体 / 门禁脚本；条款的判定方式均为「待断言落地后按负例复验」口径。
- 未碰 `packages/**`、`scripts/**`、其它组条款；未提交 git、未推远端。
- 未做全仓图标按钮清点（只取样合规 / 不合规各一处），未对 `.badgeCopy` 做渲染测量。

model=deepseek-v4.1-flash
reasoning_effort=high
（lead 经 cost_route_pick 路由，条目 opencode-go-2）
