## 复核（第一轮）

**Verdict**: NEEDS_WORK

复核对象：`docs/standards/2-client-配置项形态.md` 的 F 组（`### F 凭据、开关与运行期界面`，:278 起；`R-2-CL-CFG-21` – `R-2-CL-CFG-24` 分别在 :280 / :294 / :308 / :322）与本票回执 `impl-2.6.md`。复核时刻 2026-11-27 约 19:00（Asia/Shanghai），worktree `auto-cc3168e4`；回执里的读数一律不采信，下列读数均为本轮重跑所得。

### 票面逐项对照

| 票面 / 需求 | 落点（行号 + 引文） | 判定 | 依据 |
| --- | --- | --- | --- |
| 票面 CFG-21「密钥模式…命中即默认遮蔽并给显示隐藏切换」 | :282「命中密钥模式时，默认遮蔽并给出显示与隐藏的切换节点」 | 对不上 | 命中规则与举例自相矛盾（必改 1）；引用名豁免取消字段名触发（必改 2） |
| 11.1「字段名或取值命中密钥模式…应当默认遮蔽…给出显示与隐藏的切换按钮」 | :282 / :284 | 对不上 | 同上；`apiKeyEnv` / `apiKeyName` 里填真密钥会明文呈现 |
| 11.2「键值集合…只列出键名，要看取值须经显示按钮逐条展开」 | :282「键值集合类配置…在概览里只列键名」/ :288 ③ | 对得上 | 判据「展开前只含键名节点，取值节点数为 0」可判 |
| 11.3「整段原文编辑器…不应当套用遮蔽」 | :282「整段原文编辑器不套用遮蔽…多行文本形态优先」/ :288 ② | 对得上 | 快照断言控件仍是 `textarea` |
| 票面 CFG-21「值不进日志归 `R-1-HS-CFG-6`」 | :282「值不进日志…归 `R-1-HS-CFG-6`」 | 对得上 | 该条真实存在且正文覆盖（取证 1） |
| 票面 CFG-22 / 12.1「测试用编辑区当前草稿值」 | :296 / :302 ① | 对得上 | 入参 = 草稿，且用「保存后再改草稿复测」排除只读一次快照 |
| 12.2「测试失败…已保存配置不应当被改动」 | :296 / :302 ② | 对得上 | 逐字段相等 + 写入口 spy 0 次，成功/失败各判一次 |
| 12.3「无连接参数…只探测环境，不产生也不改写配置值」 | :296 / :298 / :302 ④ | 对得上 | 空请求体（字段数 0）+ 配置逐字段相等，例外可机械指认 |
| 票面 CFG-23 / 13.1「两面各自独立生效」 | :310 / :316 ③ | 对得上（判据受必改 4 影响） | 条款分工写清；判定 ③ 的快照构造缺行状态注入路径 |
| 13.2「点击「保存」不应当修改启用字段的取值」 | :310 / :312 / :316 ① | 对不上 | 把「不改」读成「载荷键集合不含 `enabled`」，字段无落盘路径或合法保存被判红（必改 3） |
| 13.3「行关 + 字段真 → 禁用态 + 就地提示」 | :310 / :316 ② / :318 | 对不上 | 条款对；判定 ② 的「快照」没有数据来源（必改 4） |
| 13.4「启用字段平级、带说明文案、不混进按钮行」 | :312 / :316 ④ / :318 | 对得上 | 静态位置判据 + figma 正例、open-design 反例可指 |
| 票面 CFG-24 / 14.1「五类界面落宿主对应槽位、不塞配置页」 | :324 / :328 / :330 ① | 对得上 | 七条槽名逐条命中、弹窗无槽按宿主 `Modal` 门户处理成立（取证 4） |
| 14.2「运行期界面不带「恢复默认」」 | :324「运行期界面不带「恢复默认」（复位是配置字段的规则，见 `R-2-CL-CFG-4`）」 | 对得上 | 判面边界写清；`grep -rn '恢复默认' packages/*/src` → RC=1 |
| 14.3「图标按钮命中区不小于 24×24」 | :326 / :328 / :330 ② | 对不上 | 判据要「渲染后 bounding box」且禁止声明值替代；本仓 jsdom 无布局（必改 5） |
| 14.4「状态说明与触发条件一致」 | :324 / :330 ③④ | 对得上 | 人工段有核对步骤 + 期望值两句 |
| 可观察完成「四条各自四件齐备，逐条可指」 | 四条 | 对得上 | 每条 5 段（20 个段标记），编号 / 条款 / 判定方式 / 实测依据齐 |
| 可观察完成「CFG-24 静态段与人工核验段分列，人工段有核对步骤 + 期望值」 | :330 | 对不上 | 分列与人工两句成立；静态段的「尺寸」不可执行（必改 5） |
| `_Boundary: 条款族 CFG-21 – CFG-24_` | 全文件 | 对得上 | 编号 1–24 连续、无 CFG-25；`git status` 无 `packages/**` 改动 |
| `_Requirements: 11.1–14.4`（14 条） | 四条 | 对得上 | 14 条验收标准逐条有落点（见上表），无漏项 |

### 硬伤（必改）

**必改 1｜CFG-21 的命中规则与它自己的举例互相矛盾，判定面不确定、并会误红合规字段**
- 位置：:284「① 字段名按 camelCase / 下划线 / 连字符切成词元，任一词元等于 `token` / `secret` / `password` / `bearer`；…」与同段「不做子串匹配：`tokenizer`、`tokenUsage`、`fontSizeToken` 这类含同名子串但不是凭据的标识符不命中。」
- 为什么是硬伤：按 ① 的切词规则，`tokenUsage` 切成 `[token, Usage]`、`fontSizeToken` 切成 `[font, Size, Token]`，`token` 都是**完整词元**，两条都命中；同一段却宣布它们「不命中」。同一句判据给出相反结论，等于命中字段集合（判定面）不确定：读 ① 的人会把这两类字段默认遮蔽（`fontSizeToken` 是字号刻度、`tokenUsage` 是用量计数，遮蔽即误红），读举例的人不会。合规写法 `fontSizeToken` 会被本条判红，且实测依据里的「六模式使用面」没有把这类字段列进排除面。
- 建议改法：把 ① 收紧到能唯一判定的形态（例如「凭据词只作**末词元**时命中」，`tokenUsage` 即不命中；或改为「字段名整体等于 `token` / `accessToken` / `*Token` 后缀且后缀前不是 `Usage` / `Count` / `Size` 类限定词」），并让举例与规则逐条对齐；`tokenizer`（单词元，不命中）可留作正例，`tokenUsage` / `fontSizeToken` 必须按新规则可推。

**必改 2｜CFG-21 的引用名豁免把 11.1 的「字段名触发」整体取消且明确不看取值，真密钥可漏判**
- 位置：:284「引用名豁免：字段名最末词元是 `env` / `ref` / `path` / `name` 时，该字段存的是引用名…不套用遮蔽——`apiKeyEnv` 即此类；豁免只看字段名，不读注释、不看取值。」
- 为什么是硬伤：11.1 的触发是「字段名**或取值**」；这条豁免写的是「不套用遮蔽」（按文义对 ①②③ 三个触发一律生效），把字段名触发整体删掉，同时「不读…不看取值」封住了取值兜底；而 ③ 的取值形态判本身也只覆盖 `Bearer ` / `-----BEGIN `。于是 `apiKeyEnv` 里被误填成 `sk-…`、或名为 `apiKeyName` / `secretName` 的字段存的是真密钥时，页面明文呈现——本条要防的投屏 / 截图泄露被一条误填路径击穿。豁免本身有据（`harness-providers.ts:181-182` 的 `apiKeyEnv` 存 env 名），但把「有据的收窄」写成「不设兜底」超出了有据范围。
- 建议改法：豁免只作用于「字段名」触发，不作用于「取值形态」触发；或把豁免前提写死为「取值形态本身是引用名」（如匹配 `^[A-Za-z_][A-Za-z0-9_]*$` 且不以 `Bearer ` 开头、不含 `-----BEGIN `），不匹配则仍遮蔽。违规形态补一条反例：「引用名字段的值是密钥形态而未遮蔽」。

**必改 3｜CFG-23 的「保存载荷键集合不含 `enabled`」与 CFG-10 的草稿模型互斥，启用字段没有合法落盘路径**
- 位置：:310「点「保存」不改启用字段」；:312「保存载荷的机械读数：写入口入参的键集合不含 `enabled`」；:316「期望：保存载荷含 `enabled` 0 次」。
- 为什么是硬伤：`enabled` 是配置项（13.4 要求与其他配置项平级；figma 的 schema 字段 `packages/dsh-figma-mcp/src/shared/config.ts:29` 的 `enabled: Volatile<boolean>`），而 :120 的 CFG-10 规定「配置页的改动先进草稿，只有用户点「保存」才写入配置；编辑字段、切换开关都不写盘」。若保存载荷一律不含 `enabled`，这个字段**没有任何写入路径**（切换不写、保存不写），开关永远不生效；若改由开关即时写，又直接违反 CFG-10。两种读法不能同时成立。同时，在 13.4 要求的「与其他配置项同表单」形态下，用户改了启用字段再点保存，载荷就会含 `enabled`，被「保存载荷含 `enabled` 0 次」判红——13.2 要治的是 open-design `commit({ rawConfig: draft, enabled: true })`（:201 已核）这种「保存顺带强制置真」，不是「保存携带用户编辑过的值」。
- 建议改法：二选一并写死——(a) 判据改为「未编辑启用字段时，保存前后启用取值相等；写入口入参里 `enabled` 不得是被写死的常量（如固定 `true`）」，即允许用户编辑值随保存落盘；(b) 若坚持 13.2 的字面「保存一律不碰启用」，则写明启用字段的独立写通道（例如拨动即经 `enabled` 单字段补丁写入），并在 CFG-10 侧登记该字段的豁免，跨组协调，转收口。

**必改 4｜CFG-23 的矛盾态分支没有数据面，判定方式也没写状态从哪里注入**
- 位置：:316「② 取「插件行关 + 启用字段真」快照：断言启用字段节点 `disabled` 为真、字段内存在提示节点…」；:318「…故「行关 + 字段真 → 禁用 + 提示」须从该通道取行状态」。
- 为什么是硬伤：按包配置槽的 owner props 只有 `view` + `form`（宿主 `slot-contract.ts:26-31`，`:159` / `:167` 的 owner 均为 `PluginConfigViewProps`；`ConfigPageForm` :190-195 只有 `state` + `mutate`）。行开关取值只在 `plugins.detail.*` 的 `subject` 里（`:185` 的 owner 是 `PluginDetailProps`；`PluginRowRef.enabled` :40）。配置页拿不到这个 props，回执的「须从该通道取行状态」也没说明该通道怎么到达配置页（详情贡献与配置条目是两个注册点，且行配置是独立页）。判定方式只写「取快照」，没写注入路径——单测只能人为造一个生产上不可达的快照，断言证明的是一个永远走不到的分支；按本条验收等于无法诚实执行。当前实现面也确认没有此分支：`grep -rn '先在插件列表启用' packages/*/src` → RC=1；figma 卡的 `disabled` 来自壳透传（`figma-mcp-settings-card.tsx:156/:165/:168`、`:231`），不是行状态。
- 建议改法：判定方式 ② 写明状态注入路径（props 字段名，或同页 detail 贡献经共享 store 供给的键名），并注明该路径当前不存在、需宿主把行状态补进配置 props，或明确「由页面注册详情贡献取 `subject` 后经模块内状态供给」这一实现形态；同时在偏差处把「实现该分支」转成显式收口待办（宿主 props 扩展），不要只留在迁移票的隐含前置里。

**必改 5｜CFG-24 的静态段要求「渲染后 bounding box」，在本仓测试栈不可执行；且门户判据没有对应判定步骤**
- 位置：:330「② 取每个图标按钮节点的渲染后 bounding box，断言宽 ≥ 24 且高 ≥ 24，不以 CSS 声明值代替 box」；:326「命中区以渲染后的几何判，不按 CSS 声明值判」；:328「浮层就地渲染在会被裁切的祖先里而不门户」。
- 为什么是硬伤：本仓测试栈是 vitest + jsdom——`scripts/lib/vitest.base.ts:80` 固定 `environment: 'node'`，需要 DOM 的 spec 用 `// @vitest-environment jsdom`（如 `figma-mcp-settings-card.spec.tsx:1`）；jsdom 没有布局引擎，`getBoundingClientRect()` 恒为 0，仓内两处注释直接写明这件事（`packages/dsh-open-in-editor/tests/client/components/menu/open-in-app-menu.spec.tsx:11`「jsdom 无布局 → flip 用 mock `getBoundingClientRect` + `innerHeight` 触发」；`packages/dsh-prompt-hub/tests/client/components/panels/clip-action.spec.ts:13`「jsdom 的 `Range` 没有矩形能力（无 `getBoundingClientRect`）」）；dsh-plugins 无 playwright / puppeteer / `@vitest/browser`（根 `devDependencies` 与全仓 grep 均零命中）。条款同时禁止用声明值替代 box，于是这条静态判据既不能用声明值算、也量不到渲染值：硬写断言会把所有图标按钮判成 0×0 全红（误红），不写则判据空转。另，派生约束与违规形态都要求浮层门户，但判定方式只有「槽名 + 不在配置条目子树」与「尺寸」两步，**门户这一项没有任何判定步骤**，属有违规形态、无判据。
- 建议改法：静态段改判「声明几何」——按钮节点显式 `width`/`height` ≥ 24，或 `padding` 双向 + 图标尺寸 ≥ 24（内衬补足即算），无声明几何按图标尺寸计；把「祖先裁切 / 缩放后实测」放进人工核验段（核对步骤：DevTools 取 box；期望：宽高均 ≥ 24×24）。若坚持渲染测量，须先立浏览器测量设施，转收口。门户补一步到静态段：断言浮层节点的挂载父链到 frame 根（或 `document.body` 门户），不落在配置条目子树或裁切祖先内；弹窗不参与槽名核对、按门户位置判，也要在判定方式里写明。

### 建议（不阻塞）

1. CFG-24 :326「不判：宿主组件的自带尺寸与宿主投放的徽章」边界含糊：插件子树内**复用**宿主图标按钮（尺寸小于 24）算不算豁免没写清。建议改成「宿主自己投放、不在插件注册子树内的界面不判；插件注册子树内的节点一律判」。
2. CFG-24 :324「判定面是配置条目自身渲染的子树」一句读起来覆盖全条，但本条还判运行期界面自身的槽名、尺寸与文案。建议改成「『不塞进配置页』一项的判定面是配置条目子树；其余各项的判定面是该运行期界面本身」。
3. CFG-24 :328「自编槽名（槽名在宿主槽声明里查不到）」未限定运行期界面，`heaven.plugins.settings.item` 按字面也会命中（它归 CFG-2 判）。建议加一句「配置子槽归 `R-2-CL-CFG-2`，不按本条判」，避免同一条对象两处判。
4. CFG-22 :298「测试请求体里承载连接参数的那几项」没有可指认的标记定义。建议改成「测试请求体逐字段等于草稿（插件若声明连接参数集合，以该集合为准）」，让 spec 不必猜哪几项算连接参数。
5. CFG-24 运行期界面内若内嵌可编辑的配置字段，`R-2-CL-CFG-4` 的常驻复位、`R-2-CL-CFG-7` 的形态归属没在排除项里点名。建议补一句「界面外壳按本条判，内嵌配置字段面按 CFG-4 / CFG-7 / CFG-16 判」。
6. 文件头注 :7「判定方式口径：静态扫描…为主 + 各包 `*.spec.ts`…」未含人工核验，而 CFG-24（以及 E 组 CFG-18 / CFG-20）已有「人工核验 + 核对步骤 + 期望值」的判定段。建议留给 2.7 收口时统一头注，不在本票改。

### 五项取证核验

**1. `R-1-HS-CFG-6` 是否存在、正文、README 登记——成立**
- `docs/standards/1-host-配置与设置.md:64` → `## R-1-HS-CFG-6 · 凭据字段不得进日志、错误响应与明文落盘`；:66 正文「凭据类字段值不得进入任何日志（`ctx.logger` 各方法）、不得进入错误响应（含 `{ error: { detail } }` 信封）、不得以明文落盘…」。
- `docs/standards/README.md:31` 索引行：`| `R-1-HS-CFG-` | `1-host-配置与设置.md` | … | `R-1-HS-CFG-1` – `R-1-HS-CFG-6` | … |`，区间末位即该条。
- 结论：票面引用有效，回执的 :64 / README:31 两处读数与原文一致。

**2. 六个密钥模式的使用面、`apiKeyEnv` 豁免——数据面成立，豁免有漏判**
- `apiKey`：`packages/dsh-cost-panel/src/shared/types.ts:354`（`apiKey?: string`）、`packages/dsh-cost-panel/src/behaviors/config.ts:114`（`apiKey: z.string().role('secret')`）——均已核。
- `token` / `secret` / `password`：同现在 `packages/dsh-figma-mcp/src/behaviors/bridge-client.ts:72` 的 `SENSITIVE_ENV_PATTERN = /KEY|TOKEN|SECRET|PASSWORD|PROXY/i`——已核。
- `bearer`：`packages/dsh-cost-panel/src/behaviors/balance/http.ts:58` 的 ``authorization: `Bearer ${apiKey}``——已核。
- `-----BEGIN`：`grep -rn -- '-----BEGIN' packages/*/src` → RC=1，仓内零使用面——成立。
- `apiKeyEnv`：`packages/dsh-cost-panel/src/behaviors/harness-providers.ts:181-182` 原文「只读的 `apiKeyEnv` 是普通字符串字段（存 env 名，非 secret），照常保留」——成立；但「豁免只看字段名，不读…不看取值」会让真密钥漏判（必改 2）。另 `grep -rn 'type="password"' packages/*/src` → RC=1，配置页当前零凭据输入控件，该结论成立。

**3. 两层启用——行开关、字段、分支不存在均成立；但行状态到不了配置页 props**
- 行开关：宿主 `packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx:230-247` 的 `RowSwitch` 用 `checked={row.enabled}`；`slot-contract.ts:39` 语义原文 `/** Whether the row's entry runs. */`、:40 `readonly enabled: boolean`——已核。整包开关 `EnableSwitch` 在 :397 起、`pkg.enabled` 语义 :55——已核。
- 配置页字段：`packages/dsh-figma-mcp/src/shared/config.ts:29` 的 `enabled: Volatile<boolean>`——已核。
- 分支不存在：`grep -rn '先在插件列表启用' packages/*/src` → RC=1；figma 卡的 `disabled` 是壳透传（`figma-mcp-settings-card.tsx:156/:165/:168`、`:231`），不含行状态判断——成立。
- 但「须从该通道取行状态」不构成可执行路径：配置槽 owner props 只有 `view` + `form`（`slot-contract.ts:26-31`、`:159`、`:167`），`subject` 只在 `plugins.detail.*`（`:185`）。配置页无法从 props 取行状态，判定方式也没写注入方式（必改 4）。

**4. 五类界面槽名与「弹窗无槽」——全部成立**
- 槽总条数：`grep -cE "^[[:space:]]+key: '" packages/extensions/cordis-client-runner/src/client/slot-catalog.ts` → 114。
- 逐行命中：`sidebar.footer.action` :4267、`contextMenu.content` :87、`sidebar.workspaces.session.menu.item` :5403、`shell.overlay` :4009、`workspace.toast` :5730、`conversation.session.header.actions` :2036、`plugins.detail.badge` :2940——行号与原文逐条一致；:2039 的说明原文含「overflow is clipped and faded before the utilities, so overlays must portal」。
- 弹窗：`grep -cE "^    key: '.*(dialog|modal)"` → 0；宿主 `packages/client/ui-primitives/src/Modal.tsx:59` → `return createPortal((`——成立。
- 仓内消费方抽查：cost-panel `registerSidebarPanel`（`src/client/components/panels/register.ts:91-92`）、git-worktree `worktree-badge`（`src/client/index.ts:392-400`）——均一致。

**5. 24×24 判据与两个样例——样例成立，判据不可机械核对**
- 合规样例：`.iconBtn` 的 `width: 26px; height: 26px; padding: 0`（`packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:90-96`）——已核，按钮节点 26×26、内图标 14px。
- 不合规样例：`.badgeCopy` 只有 `padding: 0`、无 `width` / `height`（`panels/worktree-panel.module.css:229-241`），按钮在 `badge/worktree-badge.tsx:196-208`、图标 `size={12}`——已核；「约 12×12」是声明推算，未渲染测量。
- 判据：条款要求渲染后 box 且禁止声明值替代，但本仓 jsdom 无布局、无浏览器设施（见必改 5），判据不可执行；`.badgeCopy` 的「不合规」结论也无法用条款自己的判据自证。

### 偏差逐条判

1. **`R-1-HS-CFG-6` 引用**：合理。核实存在、正文覆盖、README 登记（取证 1）；不构成偏差。
2. **组名「凭据、开关与运行期界面」**：合理。`design.md` 的 F 组同名，票面只约束 `### F <组名>` 形态；少了「测试」二字与 design 一致，不算违规。
3. **CFG-21 命中面收窄**：部分合理，登记掩盖了硬伤——词元判本身有据（避免 `tokenizer` 误红），但规则与 `tokenUsage` / `fontSizeToken` 的举例矛盾（必改 1）；引用名豁免扩到取消字段名触发（必改 2）。
4. **CFG-21 判定面限「以控件承载的字段」**：合理。cost-panel 的 `apiKey` 是不进表单、只作透传的非 volatile 字段（`types.ts:349-355`、`config.ts:152-155`），没有渲染节点；不这么限定会判一个本来没有控件的页面。
5. **CFG-23 提示写成「须含『先在插件列表启用』动作短语」**：合理。可机械核对，文案本体归 CFG-16，不自编文案。
6. **CFG-23 数据面缺口**：部分合理，但判定方式没给路径——props 只有 `view` + `form` 已核，`subject` 只在 `plugins.detail.*` 已核；判定 ② 无注入路径（必改 4）。该转收口：宿主把行状态补进配置 props，或明确「详情贡献取 `subject` + 同页共享 store」的实现形态。
7. **CFG-24 弹窗无对应槽**：合理。114 槽、`dialog`/`modal` 0 条、`Modal.tsx:59` 门户均已核。但门户判据没进判定方式（并入必改 5）。
8. **CFG-24 判定面限配置条目子树**：合理（避免把宿主页头、版本徽标判成插件违规）。但「宿主组件的自带尺寸 / 宿主投放的徽章不判」需收紧（建议 1、2、3）。
9. **`sidebar.workspaces.row-menu` 不可核**：合理登记。宿主的 `row-menu` 只出现在 `ui-workspace` 的注释与类型文本里，无槽声明；该常量只作只读探针、未采入条款。转收口：核实该常量是否已失效并清理注释。
10. **`.badgeCopy` 12×12 未渲染实测**：披露充分（明说按声明推算），但条款自我禁止声明值替代 box，该样例在必改 5 修好前不能自证。转收口：断言落地时补渲染测量并回填读数。
11. **figma `enabledDesc` 一文承担两面**：合理登记。原文同时写「启动本机桥进程」（应归插件行）与「把 5 个 Figma 工具注册给模型」（应归启用字段），与两层分工不同向，属待迁移。转收口：迁移时拆文案。
12. **`SettingsSecretField` 无显示切换**：合理登记，宿主缺口真实（`fields.tsx:125` 只渲染 `type="password"`，:142；无 toggle）。判定方式可落地（断言切换节点存在），实现路径只能是「按宿主字段类（`.field` / `.label` / `.input` / `.hint`）自建字段 + 宿主 `.button` 承载切换」——CFG-11 把字段面排除在结构元素判定外、CFG-15 允许取宿主字段类，这条组合不违反；但须在条款里写清这个允许形态。转收口：宿主补齐 `SettingsSecretField` 的显示切换，或标准明确上述组合。
13. **`heaven.plugins.settings.item` 自编槽仍在用**：与 CFG-2 不重复、不冲突——CFG-2 判「配置子槽存不存在」，CFG-24 判「运行期界面落哪、带不带复位、命中区、文案与触发」，实测依据已说明它不属运行期界面。但 CFG-24 违规形态「自编槽名」按字面也会命中它，建议 3 加一句归 CFG-2，避免同一对象两处判。转收口：2.x 迁移清理该子槽。

### 前提核对（读数原文）

本轮重跑（worktree `auto-cc3168e4`，2026-11-27 约 19:00）：

```
$ wc -l docs/standards/2-client-配置项形态.md
     332 docs/standards/2-client-配置项形态.md

$ grep -oE '^## R-2-CL-CFG-[0-9]+' … | sed 's/.*CFG-//' | tr '\n' ' '
1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24
（去重后重复编号 0；`grep -cE '^## R-2-CL-CFG-'` = 24）

$ grep -nE '^### ' docs/standards/2-client-配置项形态.md
12:### A 落点与注册
44:### B 复位与状态
76:### C 形态与写入
132:### D 组件与样式
206:### E 文案、MCP 三段与状态
278:### F 凭据、开关与运行期界面
（F 四条标题在 280 / 294 / 308 / 322）

$ git diff --numstat
292	0	"docs/standards/2-client-配置项形态.md"
$ git diff -U0 -- docs/standards/2-client-配置项形态.md | grep -E '^@@'
@@ -40,0 +41,292 @@
（HEAD 版 40 行；删除行 0，整段为纯插入）

$ grep -nE '\.kiro|需求 ?[0-9]' docs/standards/2-client-配置项形态.md
RC=1（零命中）

$ pnpm check:standards > /tmp/r26-standards.log 2>&1; echo RC=$?; tail -n 20 …
RC=1
docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记
check:standards失败（1 处）
（唯一一条，属 3.1 承接，非本票失败）

$ awk 'NR>=278' docs/standards/2-client-配置项形态.md | wc -l
      55
$ awk 'NR>=278' … | shasum -a 256
478b0a7f9ed14ec1abd0758027cdbe99798d672e411de4ee50e7c0675af7f3c4
（F 段 55 行；复查时 F 起点、行数与 sha 均未变，E 段仍在 :206–:274、B 段在 :44–:74，diff 仍为单一纯插入 hunk——并发整改尚未落盘）

$ awk 'NR>=278' … | grep -cE '^\*\*(条款|派生约束|违规形态|判定方式|实测依据)\*\*：'
20（四条 × 5 段，无缺段）
```

并发事实对读数的影响：另一名实现者正在改 E 组（:206–:274）与 B 组 CFG-6；本轮采样时 diff 仍是 `292 0` 的单一纯插入 hunk、无删除行，F 段内容与回执所述一致（:278 起、四条 5 段、55 行）。因此「F 组没被碰」的判据是 F 段自身的 55 行内容与 hunk 边界，不是总行数；E 段的整改属预期，不计本票违规。

并发面补充（复查时新增）：`git diff --stat` 另显示 `docs/standards/2-client-设置卡与面板形态.md` 被另一名实现者改动（`11 insertions(+), 11 deletions(-)`）。该文件不在本票边界（3.3 承接）、不是 2.6 的改动，本票不判；本票只看 `2-client-配置项形态.md` 的 F 段。

### 本票未判范围

- A–E 组条款内容（只验证未被 F 碰：单一纯插入 hunk、删除行 0；E/B 并发整改在采样时刻未落盘，属预期）。
- CFG-12 / CFG-13 / CFG-14 的宿主字号、圆角、语义色 token 与 `task-back/host-decl.md`（F 组不涉及）。
- 3.1 / 3.2 / 3.3（README 索引、门禁规范归属表、`2-client-设置卡与面板形态.md` 改写）——本票未做且票面未要求；其中设置卡标准在复查时已被另一名实现者改动（11/11），不属本票。
- 宿主源码中除条款引用行以外的部分（只核了引用处的行号与原文）。
- 24×24 的渲染后实测与 `.badgeCopy` 的实际 box（本仓无浏览器测量设施）；该项的修法与收口见必改 5。
- 13 条偏差中属于迁移票 / 宿主侧的整改（未实施，本票只判登记是否充分，不判整改对错）。
- 需求 15.5「本 spec 不应当改动任何插件代码」：`git status` 无 `packages/**` 改动（改动面为两份标准文件与 `.kiro` 回执；设置卡标准那份属并发实现者，不属本票），符合。

model=deepseek-v4.1-flash
reasoning_effort=high
（lead 经 cost_route_pick 路由，条目 opencode-go-2）
