# 2.6 整改回执 · F 组第一轮复核必改五条

- 复核单：`task-back/review-2.6.md`（Verdict NEEDS_WORK；必改 1–5、转收口 6 条）。
- 落地对象：`docs/standards/2-client-配置项形态.md` 的 F 段（`### F` 在 :278，`R-2-CL-CFG-21` – `R-2-CL-CFG-24` 仍在 :280 / :294 / :308 / :322）。
- 改动面：只改 F 段四条的句级内容；A–E 组（:1–:277）与 `CFG-25`（:338 至文件末）零改动（sha 见 §8）。
- 文件行数 346 → 346（段内句级替换，无行数增减；故 `:338-末` 的坐标比对仍可用，理由见 §8）。
- 结论：五条必改全部落地；第 3 条按证据**确权（唯一解）**、未走待决；第 4 条收窄到可判面并转收口；第 5 条改「声明几何」口径 + 补门户判定步骤。

---

## 1 必改 1｜CFG-21 命中规则自相矛盾（`tokenUsage` / `fontSizeToken` 误红）

**改前原句**（:284）：
> ① 字段名按 camelCase / 下划线 / 连字符切成词元，任一词元等于 `token` / `secret` / `password` / `bearer`；…不做子串匹配：`tokenizer`、`tokenUsage`、`fontSizeToken` 这类含同名子串但不是凭据的标识符不命中。

**改后原句**（:284）：
> ① 字段名按 camelCase / 下划线 / 连字符切成词元（比对时统一转小写），任一词元等于 `token` / `secret` / `password` / `bearer`；② 切分后出现相邻的 `api` 与 `key` 两词元（即 `apiKey` / `api_key` / `api-key`）；③ 取值的首段是 `Bearer `，或取值含 `-----BEGIN `。词元按整词比，不做子串匹配：`tokenizer` 这类整词不等于凭据词的名字不命中。刻度与计量语义的字段走一条显式出路，出路只认两张封闭限定词清单：凭据词元紧邻其后是计量限定词（`usage` / `count` / `size` / `length` / `limit` / `quota` / `budget` / `cost` / `price` / `rate` / `total`）的，该次出现不算命中（`tokenUsage`、`apiKeyCount`）；凭据词元是末词元、且紧邻其前是刻度限定词（`font` / `size` / `width` / `height` / `spacing` / `radius`）的，该次出现也不算命中（`fontSizeToken` / `fontToken`）。清单外的修饰词不构成出路：`maxToken` 仍命中；`secretName` 仍命中（`secret` 之后的 `name` 不在计量清单里）。

同条判定方式改为三份清单制（:288）：
> ① 静态：先按派生约束把页面字段切成三份清单——命中面（①②命中且不落引用名豁免，或 ③ 成立）、刻度与计量面（走两张限定词清单的出路）、引用名面…；…期望：…刻度与计量面被要求遮蔽 0 个（`fontSizeToken` / `tokenUsage` 这类字段不判红）…

- 依据（真实路径:行）：规则样例落点逐条核过——`apiKey` 的两个真实声明 `packages/dsh-cost-panel/src/shared/types.ts:354`、`packages/dsh-cost-panel/src/shared/config.ts:155`；`apiKeyEnv` 的语义原文 `packages/dsh-cost-panel/src/behaviors/harness-providers.ts:181-182`；计量语义的真实字段名是复数 token（`packages/dsh-cost-panel/src/shared/types.ts:213-218` 的 `inputTokens` / `outputTokens` / `totalTokens` / `cacheReadTokens`）；刻度语义的真实落点是字号刻度变量（`packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css:576` 起的 `--dcp-fs-10` 等）；`tokenUsage` 仓内只出现在注释里（`packages/dsh-cost-panel/src/behaviors/usage/usage-index.ts:239`），`fontSizeToken` / `maxToken` 是命名样例（`packages/*/src` 零声明）。
- **为何从不可判变为可判**：原句里「任一词元等于 token」与「`tokenUsage` / `fontSizeToken` 不命中」互推矛盾——按切词，`tokenUsage` = `[token, usage]`、`fontSizeToken` = `[font, size, token]`，`token` 都是完整词元，同一句既判命中又判不命中，命中集合（判定面）不确定，合规写法会被判红。改后把「排除」做成两条**可机械判定的邻近限定词规则**（各是一张封闭清单），`tokenUsage` / `fontSizeToken` 由规则的两次邻近判断直接推出「不命中」，不再依赖举例；判定方式也把三份清单写成观测对象，分母固定（命中面字段数），期望值「刻度与计量面被要求遮蔽 0 个」可机械核对。

---

## 2 必改 2｜CFG-21 引用名豁免取消字段名触发、真密钥漏判

**改前原句**（:284）：
> 引用名豁免：字段名最末词元是 `env` / `ref` / `path` / `name` 时，该字段存的是引用名（环境变量名、钥匙环条目名、文件路径）而非凭据本体，不套用遮蔽——`apiKeyEnv` 即此类；豁免只看字段名，不读注释、不看取值。

**改后原句**（:284）：
> 引用名豁免只收窄字段名触发、不把它整体取消：字段名以 `env` / `ref` / `path` / `name` 收尾时（`apiKeyEnv` / `apiKeyName` / `secretName`），① ② 不单独构成遮蔽，须并看取值——取值匹配引用名形态（`^[A-Za-z_][A-Za-z0-9_]*$` 的标识符，或含 `/` 的路径）时才不遮蔽；取值含 `-`、`.`、空白，或含 `Bearer ` / `-----BEGIN ` 时不按引用名认，仍遮蔽（`apiKeyEnv` 误填成 `sk-…`、`secretName` 存了含连字符的密钥，都落回遮蔽）。③ 独立成立，不受豁免影响。取值为空串时无值可泄，不进遮蔽判定。

违规形态补两条（:286）：引用名字段的取值是凭据形态（含 `-` / `.` / 空白，或含 `Bearer ` / `-----BEGIN `）时仍以明文呈现；判定方式补反例快照（:288 ③）：引用名字段的取值换成 `sk-…`（含 `-`）时断言控件回到遮蔽态、明文不出现；期望补「引用名字段以凭据形态取值时明文 0 处」。

- 依据：豁免的仓内真实实例（`apiKeyEnv` 存 env 名、非 secret）在 `packages/dsh-cost-panel/src/behaviors/harness-providers.ts:181-182`；`apiKeyName` / `secretName` 在 `packages/*/src` 零声明，属命名样例；取值侧的真实密钥形态证据是 `packages/dsh-cost-panel/src/behaviors/balance/http.ts:58` 的 ``Bearer ${apiKey}`` 与 `-----BEGIN` 仓内零使用面（`grep -rn -- '-----BEGIN' packages/*/src` → RC=1）。
- **为何从不可判变为可判**：原句的「不套用遮蔽（按文义对 ①②③ 一律生效）+ 不看取值」把字段名触发整体删掉，又把取值兜底封死，导致「字段名命中但取值是密钥」的页面在判据上**没有任何一条能判红**（`apiKeyEnv` 填 `sk-…` 明文呈现属合规——判据空转）。改后豁免有了前置条件（取值须是引用名形态），并给出可机判的取值形态判定（标识符正则 / 含 `/`），于是「引用名 + 密钥形态取值」变成一条能落到快照断言上的违规形态，且 ③ 与豁免解耦（字段名收尾是 `name` 也不能让 `Bearer ` 开头的取值明文）。

---

## 3 字段名判定表（第 1、2 条的合并验收）

`遮` = 默认遮蔽；`按值` = 引用名豁免成立，取值是引用名形态则不遮、是凭据形态则遮。仓内情况一列标明该名是否真实存在于 `packages/*/src`。

| 字段名 | 仓内情况 | 结论 | 命中路径（改后条款可推） | 关键句 |
| --- | --- | --- | --- | --- |
| `apiKey` | 真实（`shared/types.ts:354`、`shared/config.ts:155`） | **遮** | ② `api`+`key` 相邻；不以 `env/ref/path/name` 收尾 → 无豁免 | 「② 切分后出现相邻的 `api` 与 `key` 两词元」 |
| `apiKeyEnv` | 真实（`harness-providers.ts:181-182`） | **按值**：标识符 / 含 `/` → 不遮；含 `-`/`.`/空白/Bearer/BEGIN → 遮 | ② + 引用名豁免（`env` 收尾） | 「引用名豁免只收窄字段名触发…须并看取值」 |
| `apiKeyName` | 命名样例（零声明） | **按值**（同上） | ② + 豁免（`name` 收尾） | 同上 |
| `secretName` | 命名样例（零声明） | **按值**（同上） | ① `secret` 命中（后邻 `name` 不在计量清单）+ 豁免 | 「清单外的修饰词不构成出路：…`secretName` 仍命中」+ 豁免句 |
| `token` | 命名样例（零声明） | **遮** | ① 单词元等于 `token`，不以引用名后缀收尾 | 「任一词元等于 `token`…」 |
| `tokenUsage` | 仓内仅注释（`usage-index.ts:239`） | **不遮** | ① 命中被计量限定词 `usage` 取消 | 「凭据词元紧邻其后是计量限定词…该次出现不算命中（`tokenUsage`）」 |
| `fontSizeToken` | 命名样例（零声明） | **不遮** | ① 命中被刻度限定词 `size` 取消（`token` 是末词元） | 「凭据词元是末词元、且紧邻其前是刻度限定词…（`fontSizeToken`）」 |
| `password` | 命名样例（零声明） | **遮** | ① 单词元等于 `password` | 「任一词元等于…`password`…」 |
| `bearer` | 命名样例（零声明；取值侧真实见 `balance/http.ts:58`） | **遮** | ① 单词元等于 `bearer` | 同上 |

自验：九行的结论都能只由改后派生约束的两条限定词规则 + 豁免前置推出，无需引用任何举例之外的口径；表里没有「既命中又不命中」的行。

---

## 4 必改 3｜CFG-23「保存载荷不含 `enabled`」与 CFG-10 互斥 —— **确权，非待决**

### 改前原句

- 条款 :310：「两面的取值互不覆盖——点「保存」不改启用字段，切换启用字段不改插件行，也不存在「保存即启用」。」
- 派生约束 :312：「保存载荷的机械读数：写入口入参的键集合不含 `enabled`；…」
- 违规形态 :314：「保存顺带写启用字段（保存载荷含 `enabled`，或保存后启用取值被置真 / 置假）」
- 判定方式 :316：「① 点「保存」后断言写入口收到的键集合不含 `enabled`…期望：保存载荷含 `enabled` 0 次…」

### 改后原句

- 条款 :310：「两面的取值互不覆盖——保存不替用户改写启用字段（未编辑就不带进载荷，编辑过就只落草稿值、不写成固定常量），切换启用字段不改插件行，也不存在「保存即启用」。」
- 派生约束 :312：「保存的机械读数按用户是否编辑过启用字段分两轮：未编辑时，写入口入参的路径里 `enabled` 出现 0 次、保存前后取值相等；编辑过时，写入口入参里的 `enabled` 取值逐字等于草稿值、不得是写死的常量，保存后取值等于草稿。入参按宿主按包配置表单 `mutate` 收到的路径算…启用字段与其它配置项同一写入模型（`R-2-CL-CFG-10`）：拨动只改草稿，落盘只经「保存」，不得为它另设拨动即写的通道…」
- 违规形态 :314：「保存替用户改启用字段（未编辑时入参仍带 `enabled`，或入参里的 `enabled` 是与草稿无关的常量，或保存后取值不等于草稿）；为启用字段另设拨动即写的通道（未点「保存」就已落盘）；…」
- 判定方式 :316：两轮 spec（未编辑 / 编辑过）+ 两面互不覆盖 + 静态平级 + 矛盾态人工核验；期望改为「未编辑时入参 `enabled` 0 次、编辑后入参 `enabled` 等于草稿（常量 0 次）…」。

### 确权依据（证据链，逐条指到文件:行）

1. 写入模型只有保存：`R-2-CL-CFG-10`（:120）「配置页的改动先进草稿，只有用户点「保存」才写入配置；编辑字段、切换开关都不写盘」——**切换不写盘**已把「拨动即写」排除在标准之外。
2. 启用字段与其他配置项平级、同表单：`R-2-CL-CFG-23`（:310）自身与 `R-2-CL-CFG-3`（:36「除 `enabled` 字段外其余字段保持可编辑」）都以「`enabled` 是配置项」为前提。
3. `enabled` 是宿主的 volatile 配置字段：`packages/dsh-figma-mcp/src/behaviors/config.ts:36-38` 的 `z.boolean().default(CONFIG_DEFAULTS.enabled).volatile()`；宿主按 volatile 投影表单并按路径校验写面（宿主 `settings/src/schema.ts:74-78` 的 `isVolatilePath`、`settings/src/index.ts:387` 的 “has no volatile fields”）。
4. 宿主的保存只写「暂存过的字段」：`packages/client/ui-primitives/src/settings-form/form-model.ts:300-320` 的 `save` 只把 `plan()` 产出的路径合并成一次 `mutate`；`:331-352` 的 `plan` 逐条遍历 `staged`，未编辑的字段不在其中。→ 未编辑时载荷天然不含 `enabled`，无需再立一条「一律不含」的规则。
5. 布尔字段「先暂存、随保存落盘」有宿主先例：`packages/experimental/client-ui-forge/src/client/worktree-settings-form.ts:26-32`（`retainOnArchive` 的 `parse` 返回 `{ kind: 'set', value: true/false }`，由同一 `SettingsFormModel` 保存时写出）。
6. 反方向没有任何证据：宿主交给配置页的唯一写面是 `state` + `mutate`（`slot-contract.ts:26-31`、`:190-195`），没有「单字段即写」的补丁通道；本仓现值 `commit('enabled', next)`（`packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx:231-233`）属**无保存环节的旧壳**，正是 CFG-10 要废除的形态，不构成「两处都有先例」。

### 结论

唯一合法做法 = 复核建议 (a)：**拨动只改草稿；保存写入用户编辑过的值；未编辑不入载荷；不得写与草稿无关的常量**。复核建议 (b)（启用字段走独立即写通道 + 在 CFG-10 侧登记豁免）与需求 6.1 / CFG-10 的直接文义冲突，且需要改 A–E 区的 CFG-10（本票边界外），不成立。

残余口径（已在条款里写死，不再留二义）：13.2 的「点击保存不应当修改启用字段的取值」按「保存不替用户改写」落地——用户自己编辑过的值随保存落盘不算「保存改」，判据落在「入参是否等于草稿 / 是否常量」上。

---

## 5 必改 4｜CFG-23 矛盾态无数据面（收窄 + 转收口）

### 改前原句

- 判定方式 :316：「② 取「插件行关 + 启用字段真」快照：断言启用字段节点 `disabled` 为真、字段内存在提示节点、提示句含「先在插件列表启用」这一动作；」
- 实测依据 :318：「…故「行关 + 字段真 → 禁用 + 提示」须从该通道取行状态；」

### 改后原句

- 判定方式 :316：「④ 矛盾态（人工核验）：核对步骤——在插件列表把该插件行关掉，打开该插件的配置页，读启用字段的禁用态与字段说明位；期望——字段节点 `disabled` 为真、说明位存在提示句且含「先在插件列表启用」这一动作。矛盾态不写 spec 快照判据：配置槽的 owner props 只有 `view` 与 `form`（宿主契约 `PluginConfigViewProps`），行开关取值只在详情贡献的 `subject` 里（`PluginRowRef.enabled`），配置页拿不到行状态，人为造出的快照在生产上不可达。」
- 实测依据 :318：「…行开关取值只在详情页贡献的 `subject` 里（`PluginsSubject` :62-65，行取值在 `PluginRowRef.enabled` :34-41），配置页拿不到行状态，故该分支只能按人工核验段重放；」

- 依据：宿主 `slot-contract.ts:26-31`（`PluginConfigViewProps` 只有 `view` + `form`）、`:159` / `:167`（`plugins.bundle.config` / `plugins.row.config` 的 owner 都是它）、`:190-195`（`ConfigPageForm` 只有 `state` + `mutate`）、`:185`（`plugins.detail.section` 的 owner 是 `PluginDetailProps`）、`:34-41`（`PluginRowRef.enabled`）。本仓零分支：`grep -rn '先在插件列表启用' packages/*/src` → RC=1。
- **为何从不可判变为可判**：原判定要求「取一个『行关 + 字段真』快照」，但配置页拿不到行状态，快照只能人为构造，断言证明的是生产上不可达的分支（诚实判定 = 无法执行）。改后：可自动判的面（保存语义两轮、两面互不覆盖、平级位置、说明文案）仍留在 spec/静态段；唯一缺数据面的矛盾态降为**有重放步骤的人工核验**（在哪打开：插件列表关行 → 打开该插件配置页；测什么：字段 `disabled` 与字段说明位；期望：`disabled` 为真 + 提示句含「先在插件列表启用」），不再声称有 spec 快照判据。缺的 props 通道见 §7 转收口第 1 条。

---

## 6 必改 5｜CFG-24 的 24×24 判据不可执行 + 门户无判定步骤

### 改前原句

- 派生约束 :326：「命中区以渲染后的几何判，不按 CSS 声明值判：`width` / `height` 声明 12px 但经内衬补到 24×24 的按钮合本条，声明 24px 但被祖先裁切或缩放压到 20px 的不合；…图标本身（`svg` 与承载 `svg` 的图标容器）不是判定对象——行内图标按钮的命中区由行节点承担。」
- 判定方式 :330：「② 取每个图标按钮节点的渲染后 bounding box，断言宽 ≥ 24 且高 ≥ 24，不以 CSS 声明值代替 box，图标容器不参与判定。期望：…图标按钮命中区达标 100%。」

### 改后原句

- 派生约束 :326：「命中区按声明几何判：判定对象是承载点击的按钮节点（`button` 元素或 `role="button"` 的节点），图标本身…不是判定对象——命中区由按钮节点承担，图标尺寸只在按钮未声明宽高时作为内衬补足项参与计算。按钮节点自身声明了 `width` / `height`（或 `min-width` / `min-height`）时取该声明值；未声明宽高的，按「横向内衬之和 + 图标声明尺寸」与「纵向内衬之和 + 图标声明尺寸」两式计算；宽、高各不小于 24 即达标。两式都算不出…按不达标判，不得静默放行。声明几何的边界写明：它不覆盖祖先节点裁切与 `transform: scale()` 把实际命中区压到声明值以下的情形，也不覆盖伪元素或行节点把命中区实际放大的情形，这两种情形以及声明用相对单位（`em` / `%` / `auto`）无法换算成 px 的，落到人工核验段按渲染后 box 判。浮层要门户：…机械读数是浮层渲染处调用 `createPortal` 且挂载目标是 `document.body`（或 frame 根），或注册点是 `shell.overlay` / `workspace.toast` 槽。」
- 判定方式 :330：静态段 ①槽名 ②声明几何 ③门户（`createPortal` + 挂载目标 / 浮层槽），人工段 ④核对步骤（宿主 Web 界面里按界面类型打开 → DevTools 盒模型或 Console `getBoundingClientRect()` → 看祖先 `overflow` / `transform`；再逐条文案对渲染条件）⑤期望（渲染后宽高 ≥ 24；文案越界 0 条）。
- 违规形态 :328 补可判读数：命中区（声明几何算出的宽或高小于 24，或两式都算不出）；浮层门户（渲染处没有 `createPortal`，挂载目标不在 `document.body` / frame 根，也不是两个浮层槽）。

- 依据（硬事实）：本仓测试栈 `scripts/lib/vitest.base.ts:80` 固定 `environment: 'node'`；需要 DOM 的 spec 走 `// @vitest-environment jsdom`（如 `packages/dsh-git-worktree/tests/client/components/badge/badge.spec.tsx:1`）；jsdom 无布局的两处仓内注释 `packages/dsh-open-in-editor/tests/client/components/menu/open-in-app-menu.spec.tsx:11`、`packages/dsh-prompt-hub/tests/client/components/panels/clip-action.spec.ts:13`；根 `devDependencies` 与全仓检索无 playwright / puppeteer / `@vitest/browser`。样例读数：`.iconBtn` 声明 `width: 26px` / `height: 26px`（`packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css:90-96`，内图标 14px，`components/worktree-manager-modal.tsx:423-433`）；`.badgeCopy` 只有 `padding: 0`、无宽高（`packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css:229-241`），内图标 `size={12}`（`badge/worktree-badge.tsx:196-208`），两式算出 0+0+12 = 12 → 声明几何 12×12。门户样例：`packages/dsh-cost-panel/src/client/components/panels/sidebar-strip-panel.tsx:49` / `:156`、`packages/dsh-git-worktree/src/client/components/base/searchable-select.tsx:30` / `:277`、`packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:87` / `:608`；宿主 `Modal.tsx:59`（构建产物 `lib/index.js:4161`）。
- **为何从不可判变为可判**：原口径要求「渲染后 bounding box」且**禁止**用声明值替代，而本仓没有布局引擎、也没有浏览器测量设施 → 硬写断言全 0（误红）、不写则空转。改后把静态段落到「声明几何」：两个样例都变成可机械读出的数字（26×26 达标 / 12×12 不达标），并写明声明口径的边界（裁切、缩放、伪元素放大、相对单位四类漏判/误判方向）与兜底（落人工核验段）；门户从「有违规形态、无判据」补齐为一条静态判定步骤（`createPortal` + 挂载目标，或两个浮层槽），单测/静态扫描都能给出是/否。

---

## 7 六条转收口（只写回执，不写进标准文件）

1. **复核偏差 6（CFG-23 数据面缺口）**：缺的是宿主把行开关状态送进配置槽的能力——上游 `PluginConfigViewProps` 只有 `view` + `form`，行状态只在 `plugins.detail.*` 的 `subject`（`PluginRowRef.enabled`）。补上（新增 props 字段，或明确「详情贡献取 `subject` + 同页共享 store」的实现形态）之后：CFG-23 的矛盾态可从人工核验升为 spec 快照自动断言（注入行 `enabled:false` + 字段真 → 断言 `disabled` 与提示句），本次收窄的那一段可原样扩回自动判。
2. **复核偏差 9（`sidebar.workspaces.row-menu` 不可核）**：缺的是该常量在宿主侧的有效性核实——`row-menu` 只出现在 `ui-workspace` 的注释与类型文本里，无槽声明。补上之后：CFG-24 的菜单行槽候选可从「`contextMenu.content` / `sidebar.workspaces.session.menu.item`」扩到第三处（若已失效则清理注释并保持两条）。
3. **复核偏差 10（`.badgeCopy` 12×12 未渲染实测）**：缺的是浏览器渲染测量设施（本仓 vitest node + jsdom 无布局、无 playwright）。补上之后：CFG-24 的 24×24 可从声明几何升级为渲染后 box 断言，`.badgeCopy` 可回填实测读数，派生约束里「声明几何边界」整段可随之收掉。
4. **复核偏差 11（figma `enabledDesc` 一文承担两面）**：缺的是迁移时把一句说明拆成「插件行」与「启用字段」两句文案（现值原文见 `packages/dsh-figma-mcp/src/client/i18n/index.ts:82`）。补上之后：CFG-23「说明文案须写明该字段管的是工具注册」可机械核对到单义句，灰档 `statusUnmounted` 一类「未启用」文案的归属也不再与行开关语义混淆。
5. **复核偏差 12（`SettingsSecretField` 无显示切换）**：缺的是宿主凭据字段的显示/隐藏切换（`settings-form/fields.tsx:125` 只渲染 `type="password"`（:142），无 toggle）。补上之后：CFG-21 的「切换节点」可直接用宿主件满足，标准不必再留「按宿主字段类自建 + 宿主 `.button` 承载切换」这一允许形态的空位。
6. **复核偏差 13（`heaven.plugins.settings.item` 自编槽仍在用）**：缺的是 2.x 迁移把聚合子槽清掉（现值仍在注册点使用）。补上之后：CFG-24 的「自编槽名」违规面可无歧义——不会与 CFG-2 的「配置子槽」判定落在同一对象上（本次未在标准里加「归 CFG-2」的句子，按任务要求留在此节）。

---

## 8 四段 sha256 对照

| 段 | 整改前 | 整改后 | 判 |
| --- | --- | --- | --- |
| `:1-277`（A–E 组） | `4ab43af65aceb836d001c958f99dfc8f0743b86dc6af731bdc48d42a86f8ce5a` | `4ab43af65aceb836d001c958f99dfc8f0743b86dc6af731bdc48d42a86f8ce5a` | 逐字节相等 |
| `:338-末`（`CFG-25` 全条，9 行） | `493ae9bfbeafaa2cc127726c0cb485ed5b10d30ab69257f8e5a6a8e878f40cbe` | `493ae9bfbeafaa2cc127726c0cb485ed5b10d30ab69257f8e5a6a8e878f40cbe` | 逐字节相等 |

- 两段都是**内容级**比对（`awk` 取段后 `shasum -a 256`），不是行数级。
- 坐标说明：本次整改是 F 段**句级替换**，文件行数保持 346（`### F` 仍在 :278、`CFG-21` – `CFG-24` 仍在 :280 / :294 / :308 / :322、`### G` 仍在 :336、`CFG-25` 仍在 :338），所以 `:338-末` 的坐标在整改前后指向同一内容段，可直接比对。
- 备注：整改过程中 CFG-21 的派生约束曾一度按多段排版（文件一度为 352 行、`CFG-25` 后移到 :344），为使上表的坐标比对成立、并与本文件「一段一行」的排版一致，最终合回单段；合回后两条哈希回到上表值。

---

## 9 五条自验原文

```
$ git diff --numstat -- docs/standards/2-client-配置项形态.md
306	0	"docs/standards/2-client-\351\205\215\347\275\256\351\241\271\345\275\242\346\200\201.md"

$ awk 'NR<=277' docs/standards/2-client-配置项形态.md | shasum -a 256
4ab43af65aceb836d001c958f99dfc8f0743b86dc6af731bdc48d42a86f8ce5a  -

$ awk 'NR>=338' docs/standards/2-client-配置项形态.md | shasum -a 256
493ae9bfbeafaa2cc127726c0cb485ed5b10d30ab69257f8e5a6a8e878f40cbe  -

$ grep -nE '需求 ?[0-9]|待补|未查' docs/standards/2-client-配置项形态.md
RC=1

$ grep -c '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md
25
$ grep -oE '^## R-2-CL-CFG-[0-9]+' docs/standards/2-client-配置项形态.md | sed 's/.*CFG-//' | tr '\n' ' '
1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25

$ pnpm check:standards > logs/standards-2.6-fix.log 2>&1; echo RC=$?; tail -n 20 logs/standards-2.6-fix.log
RC=0
$ node scripts/check-standards.mjs
check:standards通过（20 个族登记）
```

- 第 1 条的 numstat 删除侧为 0：这是**相对 HEAD** 的读数（HEAD 版本只有 40 行，F 段整体属新增内容），段内改句无法在 numstat 里表现为删除；改句的证据是 §8 的两段 sha 与「文件行数不变、四条起始行不变」。
- 第 5 条与原预期不同：预期是「失败项只剩『本文件未在标准索引登记』一条」，实跑 **RC=0、全部通过**。原因是 3.1 / 3.2 票在并发中已落地 `docs/standards/README.md`（:40 已登记 `R-2-CL-CFG-1` – `R-2-CL-CFG-25`）与 `docs/门禁规范.md`；本票未碰这两个文件（见 §11）。
- 另跑的零命中复核（条款内证据）：`grep -rn -- '-----BEGIN' packages/*/src` → RC=1；`grep -rn 'type="password"' packages/*/src` → RC=1；`grep -rn '先在插件列表启用' packages/*/src` → RC=1。

---

## 10 宿主行号双读记录

任务要求宿主实现行号从 DSH checkout 的 `src/settings-form/` 与 `lib/settings-form/` 双读确认后再写。做法与读数：

1. **CSS 双读（行号可直接比）**：`packages/client/ui-primitives/src/settings-form/fields.module.css` 与 `lib/settings-form/fields.module.css` 各 153 行、`diff` 逐字节相同；`SettingsForm.module.css` 各 53 行、`diff` 逐字节相同。→ 两处行号一致，可任取其一。
2. **组件行号（构建产物无 TSX 行号，按「同名函数/同一声明」做事实级双读）**：
   - `SettingsSecretField`：源码 `src/settings-form/fields.tsx:125` ↔ 构建 `lib/index.js:6304`（同函数名）；`type="password"` 源码 :142 ↔ 构建 :6325。
   - `SettingsForm`：源码 `src/settings-form/SettingsForm.tsx:61-70`（`.footer` / `.failed` / `.save`）↔ 构建 `lib/index.js:6170` 起（footer :6193、failed :6194）。
   - `SettingsFormModel.save` / `plan`：源码 `src/settings-form/form-model.ts:300` / `:331` ↔ 构建类型 `lib/types/settings-form/form-model.d.ts:195`（`save()`）/ `:204`（`private plan`）——行号不同（声明文件压缩了注释），成员存在性一致。
   - `Modal`：源码 `src/Modal.tsx:59` ↔ 构建 `lib/index.js:4161`（`createPortal`）。
3. **引用到条款里的宿主行号**：`settings-form/fields.tsx:125` / `:142`（同一句里给了构建产物 `lib/index.js:6304` / `:6325`）；`settings/src/schema.ts:23` / `:74-78`；`settings/src/index.ts:387`；`slot-contract.ts:26-31` / `:34-41` / `:39` / `:55` / `:62-65` / `:159` / `:167` / `:185` / `:190-195`；`PluginManagerPage.tsx:230-247` / `:397-420`；`Modal.tsx:59`。以上均在 DSH checkout `~/Workspaces/deepseek-harness` 内逐条打开核过。

---

## 11 偏差清单

1. **check:standards 结果与预期不同**：预期 RC=1 且剩一条「未登记」，实跑 RC=0（理由见 §9）。属并发落地（3.1 / 3.2 的 `docs/standards/README.md`、`docs/门禁规范.md`），不属本票改动。
2. **numstat 删除侧为 0**：相对 HEAD 整段新增所致，不能表达段内改句（见 §9 第一条说明）。
3. **CFG-21 派生约束保持单段一行**：为了让 `:338-末` 的坐标比对可用，未按多段排版（最终文件仍 346 行）。
4. **CFG-23 矛盾态自动化程度下降**：由「spec 快照」降为「人工核验 + 重放步骤」，这是「不编不存在的 props」的直接代价；补偿路径在 §7 第 1 条。
5. **CFG-24 的 24×24 选择「声明几何」而非「立浏览器设施」**：声明口径的漏判/误判边界（裁切、缩放、伪元素放大、相对单位）已写进派生约束并落到人工段，没有绕过 vitest node + jsdom 无布局这一硬事实。
6. **命名样例的真实性边界**：`apiKey`、`apiKeyEnv` 是仓内真实字段；`tokenUsage` 只在注释里出现；`fontSizeToken`、`apiKeyName`、`secretName`、`token`、`password`、`bearer` 在 `packages/*/src` 零声明，属按条款规则判的样例——已在条款实测依据里如实写明，没有把它们说成真实字段。
7. **引用名豁免的残余边界**：取值本身是「纯字母数字的密钥」（如 `skprojABC`，无 `-`/`.`）时会落进标识符形态、按引用名不遮蔽。这是复核建议的取值形态判定自带的边界；收紧到「识别密钥前缀」会把规则变成开放清单，本票不擅自扩面，边界记录在此。
8. **未改上级文件**：未触碰 `task-back/closeout.md`。
9. **并发观察**：`docs/standards/2-client-设置卡与面板形态.md` 在本次会话期间仍为 M（另一实现者的整改面），不属本票；本票改动面为 `docs/standards/2-client-配置项形态.md` 的 F 段与这份回执。

---

model=deepseek-v4.1-flash
reasoning_effort=high
