## Verdict

NEEDS_WORK

硬门全过（序号 1–10 连续、只有 A/B/C 三个组标题、禁词零命中、CFG-9 零 px/rem、门禁仍只剩 1 条、纯追加 88 行零删除）。判定面复核发现两处**会误红合规实现**的强制项，都在 CFG-9 同一条正文里，且判定方式没有对应项。

## 硬伤（必须改）

- `docs/standards/2-client-配置项形态.md:106`（配 `:112`）— **「字段间距等于 `.field` 的 `padding` 声明」对宿主自身不成立，且判定方式不判这一项。** 实测宿主 `fields.module.css:3-8` 的 `.field` 只有 `display: flex; flex-direction: column; gap: 6px; padding: 12px 0`，`SettingsForm.module.css:3-6` 的 `.form` 是 `display: flex; flex-direction: column`（**无 gap**）；相邻两字段的纵向间隙 = 上字段 padding 纵向 12 + 下字段 padding 纵向 12 + `.field + .field` 的 0.5px 分隔线，**不等于**「`.field` 的 `padding` 声明」这一个值。也就是说，照抄宿主的合规实现按字面判就是「间距≠padding 声明」→ 判红（误报）。同时 `:112` 判定方式的比对项只有 `.field` 的 `padding`/`flex-direction` 与控件项，**没有任何「间距」比对项**，属「条款写了一项、判定方式不判它」（与 2.2 硬伤 3 同类）。改法：删掉「与字段间距」，把间距来源写进分隔那一句——「字段的纵向内衬等于 `.field` 的 `padding` 声明；相邻字段之间的纵向间隙由两侧字段容器各自的 `.field` 纵向 padding 形成，分隔线等于 `.field + .field` 的 `border-top` 声明」。这样不改判定面（仍是对声明比对）、不写数值、也不再要求一个宿主没有的「间距声明」。
- `docs/standards/2-client-配置项形态.md:106`（配 `:112`）— **多行文本的「内衬等于 `.input` 的同名声明」会把每个合理的 `textarea` 判红。** 实测 `.input` 的声明是 `height: 34px; padding: 0 12px; line-height: 1.5`：单行输入纵向内衬为 0 是靠固定高度 + 行高居中，多行文本已经「不比对高度」，再要求纵向内衬也是 0，首行文字会贴住上边框；任何给 `textarea` 加上下内衬的合理实现都落在「上述任一事项与宿主同名声明不等即违规」里。这正是本票要防的误报方向（把合法实现判红），而 实测依据 `:114` 只写了「多行文本只比对其余四项」，没发现四项里的「内衬」纵向分量不可用。改法：把多行文本的内衬比对面收到横向分量——条款改成「多行文本的横向内衬等于 `.input` 的 `padding` 横向声明，纵向内衬不列入比对（单行 `.input` 的零纵向内衬靠 `height` 居中，多行没有这份高度声明）」，判定方式 `:112` 的「对多行文本取边框、圆角、字号、内衬」同步改成「横向内衬」。若认为这条该由设计定，则回 `design.md` CFG-9 的「职责与约束」补这半句，条款照抄。

## 偏差裁决

回执第四节 8 条逐条裁决（我把每条都放回仓内重放过）：

1. **「三态布尔」未采用 —— 结论成立，回执的措辞不成立。** 实测 `grep -c '三态' tasks.md requirements.md design.md` → `0 / 0 / 0`，**票面根本没有这条提示**（票面只写「布尔」），回执写成「票面提示的」是把自行考虑过的事项记成了票面要求。条款写成「真、假两档」与 requirements 4.1、design CFG-7 一致，不臆造第三态是正确裁决，不需改条款；建议回执改措辞，不要给后续评审留「票面有提示却未落实」的假线索。
2. **布尔不套用「有限集合必用下拉」—— 属对两条的并集读法，成立。** 4.1 把布尔列为独立形态、4.2 又要求有限集合用下拉，只有「布尔按布尔形态、其余有限集合用下拉」这一种读法不自相矛盾；条款 `:82` 已写明「布尔的两值按布尔形态呈现，不套用下拉，其余有限集合不例外」。不足在 design：`design.md` CFG-7 的「职责与约束」只写「取值来自有限集合时必须用下拉」，没有布尔例外 → 建议回 design 补这一句，否则下一轮评审还会问同一问题（本轮不判硬伤：条款与 4.1 一致，且这是唯一自洽读法）。
3. **CFG-8 按标题逐条取门槛 —— 成立，且是 4.4 的唯一字面读法。** 4.4「只应当在**所辖**字段超过五个时使用」，「所辖」是标题级；「10 个字段拆两组各 5 不得加标题」是该读法的必然推论，属收严而非臆造，条款 `:94` 与判定方式 `:98` 两处都写成标题级，口径一致。
4. **CFG-9 两处范围收窄 —— 必要性成立，但理由写窄了一条，且收窄不彻底。** ① 布尔/勾选不判控件几何：不只是「宿主 `lib/Switch.module.css` 的 `.switch` 不在 `fields.module.css`」，更根本的是本条的「布尔」同时容纳 `role="switch"` 按钮与 `input[type=checkbox]` 两种节点（条款 `:80` 自己这么写的），两者几何本就不同，若强行要求跨页相等会与条款允许的两种节点形态冲突 → 建议把这条理由补进 实测依据，不改判定面。② 多行不比对高度：宿主确无多行控件的高度声明，成立。③ 但多行其余四项里的「内衬」没收干净，见硬伤 2。
5. **5.4「唯一来源是本条款文件」落成「条款只转指宿主声明」—— 成立，但需登记一处字面不一致。** requirements 5.4 字面是「唯一来源应当是本 spec 产出的条款文件」，design CFG-9 是「取值来源唯一：宿主 `fields.module.css` 的同名声明」，两者字面冲突；标准按 design 写（条款承担指向、不写数值）是对的，强制力靠 `:108`「包内与宿主不等即违规 + 找不到声明也即违规」保住，没有被架空。建议在收口票把 5.4 的措辞与 design 对齐（或在条款里加一句「本条即 5.4 所说的唯一来源文件，其取值由宿主声明给出」），否则读者按 requirements 字面读会以为 5.4 没落地。
6. **CFG-8 现行落点属待迁移 —— 成立。** 实测 `grep -rn 'groupTitle' packages/*/src` → 2 处（`cost-panel-settings-card.module.css:16` 的 `.groupTitle`、`cost-panel-settings-card.tsx:444` 的 `<h3 className={css.groupTitle}>`），与回执一致；该 h3 下辖可重复实例列表，零实例快照计数为 0，按条款确实违规，不拿它当判定样本是对的，且 实测依据 `:100` 已写明「待迁移现状」。
7. **「未写判不出来所以省略的条款」—— 成立。** requirements 4.1–4.4 / 5.1–5.4 / 6.1–6.4 / 7.3 逐条都能在 C 组指到落点，没有因不可判被删掉的强制项；7.3（「条款不另立一套取值」）正是由 CFG-9 的「只写等于哪一类声明」承接。
8. **无 NEEDS_CONTEXT —— 成立。** 票面、design、requirements 与宿主取证之间我未发现需要停手的冲突；`node_modules` 内宿主包就位，`test -f` 与 `grep` 均能重放。

## 建议（可不改，说明理由）

1. **实测依据 `:88` 漏记三类现行「八形态之外」控件的读数。** 违规形态 `:84` 点名了「滑块、日期选择器、颜色选择器、文件选择、分段控件」，仓内真有三例：`packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx:248-249` 的音量 `<input type="range">`、`packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx:94` 的 `SegmentedControl<ModelBadgeMode>`（有限集合，双重违规：形态之外 + 有限集合用分段控件）、`notifications-section.tsx:335` 的隐藏 `<input type="file">`（上传音效）。实测依据只列了 Switch/select/textarea/aria-haspopup 四个**都在八形态内**的读数，把它们统称「现行分散实现……待迁移现状」，读起来像「形态都合规、只差收口」。迁移 spec 只读这份实测依据就会漏掉必须换控件形态的三处。理由：这是本条唯一的现行病例清单，A/B 组同类记录（CFG-4/5/6 记宿主分支不相容）都比它具体。建议补一句仍不随行号漂移的写法：「现行非八形态控件三处：音量用 range、ModelBadgeMode 用分段控件、音效上传用隐藏 file」。
2. **判定方式 `:112` 的取项清单建议按形态列全。** 现文对「单行文本、数字、下拉」只写「抽取**控件样式**里的同名属性声明」，只有「布尔与勾选」那半句写了「字段容器、标签与分隔」；条款 `:106` 却对**所有形态**都要求字段容器/标签/分隔三项。「只取……的声明」的反衬隐含主形态也要取这三项，但没明写，两个人会判出两个结果。建议写成一行：主形态取「控件五项 + 字段容器 padding/flex-direction + 标签 font-size + 分隔 border-top」，多行少取高度，布尔/勾选只取后三项。不判硬伤：反衬读法存在，且这条偏漏判方向。
3. **「配置字段区终点」建议锚到节点。** 条款 `:94` 只给了区域定义（「配置页里承载配置项节点的区域」），没给终点锚点；判定方式 `:98` 直接用「配置字段区终点」。改成「下一个分组标题节点或最后一个配置项节点之后的位置」即无歧义，不动判定面。
4. **`docs/standards/2-client-配置项形态.md:86`「字段声明为可写且不是只读展示项的」歧义。** 可读成「不是**声明**为只读展示的项」，也可读成「不是**渲染**成只读展示的项」；按后者，「可写字段被渲染成只读展示」正好逃出断言，而这项违规（派生约束 `:82`「只读展示只用于本身不承载可写取值的展示项」）**没有进违规形态清单** `:84`。建议改成「字段声明为可写的（不论其渲染成什么）断言渲染出可编辑控件节点」，并把「可写字段渲染成只读展示」补进违规形态。偏漏判方向，故只作建议。
5. **CFG-9 的提取面只覆盖 `.module.css`，会静默放行内联样式。** 共享 `packages/dsh-plugin-shared/src/client/components/base/select.tsx` 的 `TRIGGER_STYLE` 把高度/圆角/字号写成内联（注释自述「逐条镜像 `ui-chat/TranscriptViewRow.module.css` 的 `.selector`：36px 高 / 18px 胶囊 / 14px 字」），它不在 `client/settings/*.module.css`（`:114` 那条 232 处读数的范围），也没有「同名属性声明」可抽 → 按现判定方式判过。建议在判定方式里把「内联样式对象」列入抽取面，或至少在 实测依据 记下这条读数——它是五个包「下拉」形态的唯一共享实现，迁移面最大的单点。
6. **实测依据 `:114` 的读数口径可再稳一格。** 「`grep -nE '^\s*(height|border|border-radius|font-size|padding):' packages/*/src/client/components/settings/*.module.css` 命中 232 处」我复跑为 232（属实），但它只扫 `settings/` 一层目录、且把「命中处数」当成「自持值分散」的证据；建议改成「这些声明分布在 N 个设置卡样式文件、无一处引用宿主同名声明」这类不数条数的写法，与新口径一致。

## 我实测的证据

- 硬门（结构）→ `grep -nE '^## R-2-CL-CFG-'` → 14/24/34/46/56/66/78/92/104/118，序号 1–10 连续；`grep -nE '^### '` → 仅 `12:### A 落点与注册`、`44:### B 复位与状态`、`76:### C 形态与写入`；`grep -c '^> '` → 6（抬头块未被追加触碰）。
- 禁词 → `grep -nE '\.kiro|tasks\.md|design\.md|需求 ?[0-9]|_Requirements|按设计|按 spec'` → RC=1、零输出。CFG-9 区段 → `awk '/R-2-CL-CFG-9 /,/R-2-CL-CFG-10 /' … | grep -cE '[0-9]+(px|rem)'` → `0`（RC=1）；扩到整个 C 组（76–128 行）同样零命中。
- 门禁 → `pnpm check:standards` RC=1，唯一失败项 `docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记`，`check:standards失败（1 处）`，与票面预期一致（归 3.1）。
- 纯追加 → `git diff --numstat` = `88 0`；`git diff -U0 | grep -c '^-[^-]'` = `0`；hunk 只有 `@@ -40,0 +41,88 @@`；`git status --porcelain` = 标准文件 ` M` + 4 份未跟踪 `task-back/*.md`（`fix-2.2` / `impl-2.2` / `impl-2.3` / `review-2.2`），无代码改动。
- 宿主字段声明（硬伤 1、2 的依据）→ `fields.module.css` 145 行；`.field { display: flex; flex-direction: column; gap: 6px; padding: 12px 0; }`；`.field + .field { border-top: 0.5px solid var(--dsw-alias-border-l2); }`；`.label { … font-size: 13px; … }`；`.input { height: 34px; padding: 0 12px; border: 0.5px solid …; border-radius: var(--dsw-radius-md); font-size: 13px; line-height: 1.5; … }`；`SettingsForm.module.css` 的 `.form { display: flex; flex-direction: column; }`（无 gap）→ 相邻字段间距是「12+12+0.5px」，不是 `.field` 的 padding 声明这一个值。
- 布尔两形态（CFG-7 `:80` 的指认）→ 宿主 `lib/index.js` 的 `function Switch` 渲染 `button` + `role: "switch"` + `aria-checked`；`function Checkbox` 渲染 `<label><input type="checkbox">`。仓内 `<Switch` 8 个 `src` 文件；`type="checkbox"` 1 处（`dsh-open-design-mcp/.../open-design-mcp-settings-card.tsx:365`）。
- 下拉指认 → 共享 `packages/dsh-plugin-shared/src/client/components/base/select.tsx:137` `aria-haspopup="menu"` + `Menu items={props.options…}`（展开即选项列表）；`TRIGGER_STYLE` 注释自述「逐条镜像 `ui-chat/TranscriptViewRow.module.css` 的 `.selector`：36px 高 / 18px 胶囊 / 14px 字」→ 与 `.input` 的 34px / md / 13px 不等，且为内联样式。
- CFG-9 实测依据复核 → `grep -rn 'settings-form/fields.module.css' packages/*/src` → RC=1、零命中（属实）；`grep -nE '^\s*(height|border|border-radius|font-size|padding):' packages/*/src/client/components/settings/*.module.css | wc -l` → `232`（属实）。
- CFG-8 → `grep -rn 'groupTitle' packages/*/src` → 2 处（`.module.css:16`、`.tsx:444`），与回执一致；宿主 `lib/types/settings-form/fields.d.ts` 只有 `SettingsValueField` / `SettingsSecretField` 两个字段函数，`form-model.d.ts` 无 select/textarea 字段（条款「宿主无同名字段组件」属实）。
- CFG-10 → `lib/types/index.d.ts:58` `export { SettingsForm } from './settings-form/SettingsForm.tsx'`（条款与判定方式写的 import 路径成立）；`SettingsForm` 渲染 `… , props.children, div.footer[ state.failed ? p.failed(role="status") : null, button.save ]`（`lib/index.js:6740-6753`，`.footer` 的 `jsxs("div"` 起于 `:6740`、`className: css$23.footer` 在 `:6741`）；`.footer { display: flex; align-items: center; gap: 8px; padding-top: 16px; }` 无 `flex-direction` → 计算值 `row`；注记 `discards on unmount and offers no discard control`（`lib/index.js:6709`）。仓内 `grep -rn 'SettingsForm' packages/*/src` 命中全是 `SettingsForms` 服务名注释；`grep -rn '放弃\|丢弃' packages/*/src --include=*.tsx` 命中全是注释/乐观值处理，无按钮节点 → CFG-10 判定 ④ 不会误红。
- 票面/回执前提 → `grep -c '三态'` → `tasks.md:0 requirements.md:0 design.md:0`（回执「票面提示」不实）；引用条款号只到 `R-2-CL-CFG-23`，其中 11/15/16/21/23 均能在 `design.md` 找到同名责任节（转指不悬空）。

---

## 复核（第二轮）

**NEEDS_WORK。** 条款面（六处改动）全部通过：两条必误报已消、一处判据比条款窄已补齐、`:86` 的漏判口已堵，且没有引入新的误报。唯一硬伤是新补的三类实例里 **「`ModelBadgeMode` 五选一」是错的（实为三选一）**——`实测依据` 出现可被一条命令当场驳回的读数，按 `../规范维护.md` §6.7 必须改。

硬门本轮全部独立重跑：序号 1–10 连续（14/24/34/46/56/66/78/92/104/118）、`###` 仍只有 A/B/C 三处、禁词 RC=1、CFG-9 一节 `[0-9]+(px|rem)` = 0、`pnpm check:standards` RC=1 且唯一失败项仍是「主题文件未在 README §1 登记」、`git diff --numstat` 仍 `88 0`、`^-` 计 0、hunk 仍只有 `@@ -40,0 +41,88 @@`。文件仍 128 行（D 组尚未落盘），因此本轮没有「C 组 vs D 组」的切分问题；A 组（1–40 行）由纯追加 diff 保证未动，B 组（44–74 行）我逐行比对上轮读过的正文，一字未改。

### 六处改动逐条复核（都自己重跑，未采信描述）

1. **`:106` 间距项 —— 误报已消。** 现文是「字段容器的纵向内衬等于 `.field` 的 `padding` 声明，相邻字段之间的间隙由两侧字段容器各自的纵向内衬与分隔线共同形成、不另设间距取值」。实测宿主 `.field { gap: 6px; padding: 12px 0 }`、`.form { display: flex; flex-direction: column }`（无 gap）、`.field + .field { border-top: 0.5px }`——原文「间距 = padding 声明」对齐的是 12px，而宿主相邻字段的真实间隙是 12 + 12 + 0.5px，故原文照字面必误报；现文与宿主自洽 ✓。
2. **`:106` / `:112` 多行收到「横向内衬」—— 误报已消，条款与判定方式同步。** `.input` 是 `height: 34px; padding: 0 12px; line-height: 1.5`，纵向内衬 0 只对「固定高度 + 单行」成立；现文「控件高度与纵向内衬不列入比对（…`.input` 的纵向内衬是为单行固定高度居中服务的），其边框粗细、圆角、字号、横向内衬等于 `.input` 的同名声明」，判定方式 ② 同步成「取边框、圆角、字号、横向内衬（不取高度与纵向内衬）」✓。给 `textarea` 加纵向内衬的合理实现不再被判红。
3. **`:112`「（含控件节点上的内联样式）」—— 修掉的是漏判，不是新增误报。** 共享 `Select` 的 `TRIGGER_STYLE` 自述「逐条镜像 `ui-chat/TranscriptViewRow.module.css` 的 `.selector`：36px 高 / 18px 胶囊 / 14px 字」，与宿主 `.input` 的 34px / `var(--dsw-radius-md)` / 13px / `0 12px` 全不等，且写在内联样式对象里——原判据只扫 CSS 文件会静默放行。宿主 `SettingsForm` 的字段走宿主 `.input`、无内联，不会因此误红；内联只比条款列名项，其他内联属性不参与 ✓。
4. **`:86` 删「且不是只读展示项的」—— 不误红只读展示项，且补上一个漏判。** 断言的门是「字段声明为可写的」，而 `:82` 已定义「只读展示只用于本身不承载可写取值的展示项」，只读展示项不进门 → 不会误红 ✓；「可写字段被渲染成只读展示」原先正落在断言外，现被「也不是只读展示」堵住 ✓。
5. **`:88` 三类实例 —— 位置对、计数错（见硬伤）。** `type="range"` 在 `notifications-section.tsx:249` ✓；`type="file"` 在 `:339`、`hidden` 在 `:341` ✓；`SegmentedControl` 在 `ui-plus-settings-card.tsx:94`、`:22` 从 `@deepseek-ai/dsh-client-ui-primitives` 导入 ✓——但「五选一」错。
6. **`impl-2.3.md` 第四节第 1 条** 已去掉「票面提示」，改成「按 requirements 与 design 的口径」✓（与 `grep -c '三态'` → 0/0/0 一致）。

### 硬伤（必须改）

- `docs/standards/2-client-配置项形态.md:88` — **「`ModelBadgeMode` 五选一」是错的，实为三选一。** 实测 `packages/dsh-ui-plus/src/shared/config.ts:29` `export type ModelBadgeMode = 'always' | 'mainOnly' | 'never'`（三值）；同卡 `ui-plus-settings-card.tsx:50-54` 的 `MODE_OPTIONS` 只有三项；仓内写「三选一」的地方共 9 行（`ui-plus-settings-card.tsx` 5 行、`i18n/index.ts` 3 行、`.module.css` 1 行），没有一处写五。`五选一` 是先**可被一条命令当场驳回的读数**（其后「取值域是有限集合、同时触及有限集合必用下拉」的结论三选一同样成立，不因改数而变），按 `../规范维护.md` §6.7 必须改。改法：`五选一` → `三选一`，一个字，不动其余。`task-back/fix-2.3.md:53` 的回执也写着「五选一」，由控制端自行订正，不在标准文内。

### 你点名的三个「有没有改出新问题」

1. **多行纵向内衬要不要再补一句 —— 不必补强制值，但要知道让掉了什么。** 现在「高度与纵向内衬不列入比对」是显式排除、并列写出、理由括注在后，不会被读成遗漏，这一点成立。代价是 requirements 5.1 的「同一形态在任意两个插件页上取值相同」在**多行纵向内衬**上也一并让掉了（宿主没有可指向的声明，但两页之间仍可互相比）。我不要求本票改；若收口想保住这一面，可加一句只判跨页的：「多行文本的纵向内衬不取宿主声明，但同一形态在两个插件页上仍须相等」。不补也成立，只要收口票登记「5.1 在多行纵向内衬处收窄」。
2. **「间隙由两侧内衬与分隔线共同形成」没有把间距变成不可判 —— 它把间距从判定项里拿掉了，这是对的修法。** 但同一句尾巴「不另设间距取值」是一句**没有判定方式的禁止项**：`:112` 的比对项里没有 `gap` / `margin`，而「另设 gap」并不落在「与宿主同名声明不等」里（gap 不是本条任何事项）。方向是漏判不是误判，故不判硬伤；建议二选一——给它一条可重放违规项（「字段列表容器用非零 `gap` 或字段 `margin` 形成额外间距」），或删掉这半句只留描述。别让它悬着。
3. **`:86` 不会把「本身就声明为只读」的展示项判红。** 门在「字段声明为可写的」上，只读展示项按 `:82` 不承载可写取值，不进门。残留一处读法风险：「可编辑控件节点」的「可编辑」可被读成「enabled」，而本条第 80 行自己就有「当前不可编辑 → 不可用态 + 原因」的分支（声明可写但被锁定的字段应当渲染**禁用**控件）——按「enabled」读会把这种合法实现判红。建议改一个词：`可编辑控件节点` → `该字段的编辑控件`，或写「渲染出控件节点（不是纯文本取值，也不是只读展示）」。

### 转入收口的几条：我的裁决

- **取项按形态列全（`:112`）**：同意转，不阻塞。方向是漏判（主形态的容器 / 标签 / 分隔可能漏比），不产生误报；但收口时别丢，它是「条款写了、判定方式只判一半」的那类。
- **`配置字段区终点` 锚节点（`:94` / `:98`）**：同意转，不阻塞。现存两种读法但都不改变计数结果（说明块 / 空态不计数），只影响定位。
- **`:114` 读数口径（「多行文本只比对其余四项」）**：同意转，且现在更该转——本条已把内衬收成横向，`:114` 仍是旧措辞（「四项」数值上还成立，但没写「内衬只取横向」）。收口时与条款正文同步、改成不数条数的写法。
- **requirements 5.4 与 design CFG-9 的字面冲突**：**这条不能只靠标准兜。** 标准按 design 写（条款只转指、不写数值）是唯一可行解，但 requirements 5.4 的字面（「唯一来源是本 spec 产出的条款文件」）与 design（「取值来源唯一：宿主 `fields.module.css`」）仍然对不上；只在本条加一句无法让 5.4 自洽。建议在收口票按 requirements 修订处理（或让 design 明确「5.4 的『条款文件』指本条，其取值由宿主声明给出」），这一条我会在收口轮继续盯。
- **另加一条（本票可顺手补，也可转）**：`:84` 的违规形态清单还缺「可写字段被渲染成只读展示」——它现在只出现在 `:82` 派生约束和 `:86` 判定方式里，不在「出现下列任一即违规」的清单上。判定方式能判，不阻塞；但清单是该文件的枚举习惯，补一句成本一行，我建议本票补。

### 我实测的证据（第二轮，独立重跑）

- 硬门：`grep -nE '^## R-2-CL-CFG-'` → 14/24/34/46/56/66/78/92/104/118（1–10 连续）；`grep -nE '^### '` → 12/44/76（仅 A/B/C）；`grep -c '^> '` = 6；禁词 RC=1 零命中；`awk '/R-2-CL-CFG-9 /,/R-2-CL-CFG-10 /' … | grep -cE '[0-9]+(px|rem)'` = 0（RC=1）。
- 门禁：`pnpm check:standards` RC=1，唯一失败项 `docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记`，`check:standards失败（1 处）`。
- 纯追加：`git diff --numstat` = `88 0`；`git diff -U0 | grep -c '^-[^-]'` = 0；hunk 仅 `@@ -40,0 +41,88 @@`；`wc -l` = 128（D 组未落盘）；B 组 44–74 行逐行比对上轮正文，一字未改。
- 宿主读数（复跑，判两条硬伤是否已消）：`fields.module.css` 145 行；`.field { display: flex; flex-direction: column; gap: 6px; padding: 12px 0 }`；`.field + .field { border-top: 0.5px solid var(--dsw-alias-border-l2) }`；`.input { height: 34px; padding: 0 12px; border: 0.5px solid …; border-radius: var(--dsw-radius-md); font-size: 13px; line-height: 1.5 }`；`SettingsForm.module.css` 的 `.form { display: flex; flex-direction: column }`（无 gap）。
- 五选一证伪：`grep -nA6 'const MODE_OPTIONS' packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx` → `always` / `mainOnly` / `never` 三项；`packages/dsh-ui-plus/src/shared/config.ts:29` `export type ModelBadgeMode = 'always' | 'mainOnly' | 'never'`；`grep -rn '三选一' packages/dsh-ui-plus/src` → 9 行（settings-card 5 / i18n 3 / css 1）。
- 三类实例位置：`grep -n 'type="range"'` → `notifications-section.tsx:249`；`grep -n 'type="file"'` → `:339`，`hidden` 在 `:341`；`SegmentedControl` 在 `ui-plus-settings-card.tsx:94`、导入在 `:22`（`@deepseek-ai/dsh-client-ui-primitives`）。
- 共享 Select 内联：`select.tsx` 的 `TRIGGER_STYLE` 注释自述 36px / 18px / 14px（镜像 `ui-chat/TranscriptViewRow.module.css` 的 `.selector`），与 `.input` 的 34px / md / 13px / `0 12px` 不等 → 加「内联样式」后这条转成可判（属真违规，不是误报）。
- `三态`：`grep -c '三态'` → `tasks.md:0 requirements.md:0 design.md:0`；`impl-2.3.md:99` 已改为「按 requirements 与 design 的口径」。

---

## 复核（第三轮）

**ACCEPT。** 四处改动逐项成立，没有引入新误报；C 组仍只占 76–128 行、与上轮内容除这四处外逐行一致；D 组（`### D 组件与样式` `:132` 起、CFG-11–15）不在本票判定面内，我只确认它没有碰 C 组。

### 四处改动短核

1. **`:88` 五选一 → 三选一 —— 对上了。** `packages/dsh-ui-plus/src/shared/config.ts:29` `export type ModelBadgeMode = 'always' | 'mainOnly' | 'never'`（三值）；`ui-plus-settings-card.tsx:50-54` 的 `MODE_OPTIONS` 三项；`fix-2.3.md:53` 同处也已改成「三选一」。标准文内 `五选一` 零命中。
2. **`:106` 删「不另设间距取值」—— 清干净了，且 CFG-9 已无无判定项的禁止项。** 现文该句止于「…共同形成；」，`不另设` 在 CFG-9 内零命中。逐条过剩下三处禁止语：`不得以包内自定值补位` / `不得把读不到文件当作零命中而判过` / `单个页面不得自行指定这些取值`，前两者分别由判定方式 ②「在 ① 中找不到对应声明即违规」与 ①「`test -f` 非零退出码」承接；第三句是冒号句，后接「不等即违规」即它的判据，不悬空。选「删」而非「加判据」的理由我也认：给 `gap`/`margin` 开一条「必须无声明」会与 CFG-11「字段样式自持」撞车，删掉只损失一个漏判方向，比新增误报面稳。
3. **`:86` 改「该字段的编辑控件」—— 两向都对。** 不会误红本来就声明为只读的展示项（门在「字段声明为可写的」上，`:82` 已定义只读展示不承载可写取值，这类项不进门）；仍堵住「可写字段被渲染成只读展示」（括注「也不是只读展示」）；「可编辑」这个会和 enabled 混淆的形容词已去掉，「声明可写但当前被锁定 → 渲染禁用控件」的合法实现不再有被读红的读法。
4. **`:84` 补第四项 —— 与 `:86` 同口径，不与第一项重复计价。** 两边都锚在「声明为可写的 + 只读展示（文本节点、无编辑入口）」，措辞可逐字对齐；只读展示本身在八种之内，故第四项与第一项（八种之外）不相交，不重复计价。

### 前提核对（有一处口径差）

- `git diff --numstat` = `162 0` ✓；`git diff -U0 | grep -c '^-[^-]'` = 0 ✓；hunk 仍只有一个 `@@ -40,0 +41,162 @@`（纯追加，A/B/C 都在新增块内）✓。
- C 组位置未变：`### C 形态与写入` `:76`，CFG-7/8/9/10 在 78/92/104/118，CFG-10 实测依据止于 `:128`，`:130` 是分隔线，D 组 `:132` 起 ✓。
- 禁词只扫 C 组段落（`sed -n '76,129p'`）→ RC=1、零命中 ✓；CFG-9 一节 `[0-9]+(px|rem)` = 0 ✓。
- **口径差**：`wc -l` = **202**，不是 162——162 是 `numstat` 的新增行数（88 的 C 组 + 74 的 D 组），文件总行数 = 40（HEAD）+ 162。结论不受影响，记一笔免后续对不上账。

### 建议（可不改）

1. **`:108`「单个页面不得自行指定这些取值」的字面宽于它的判据**（冒号后半句是「不等即违规」，等值自持会判过；而 CFG-11 又允许字段样式自持）。不是本轮改动引入、也不阻塞（冒号句已把判据绑定），若收口时顺手，可写成「不得自行指定与宿主声明不同的取值」。
2. **`:84` 第三项与第四项在「声明可写 + 当前不可编辑 + 渲染成只读展示」上会同时命中**。两项都是违规、重复命中不改变结论，只是 §5.2 的豁免按条登记时可能要注意两条都登记。
3. 上轮转收口的四条（取项按形态列全、`配置字段区终点` 锚节点、`:114` 读数口径、requirements 5.4 与 design 的措辞冲突）我仍盯着，转入收口票不改变我的裁决；其中 5.4 那条要在 requirements/design 侧解决，标准文内加句不能替代。

### 我实测的证据（第三轮）

- `wc -l` = 202；`git diff --numstat` = `162 0`；删除行 = 0；hunk = `@@ -40,0 +41,162 @@`（唯一）。
- 标题：`###` 现为 12/44/76/132（A/B/C/D），C 组内 `## R-2-CL-CFG-` 仍 78/92/104/118；CFG-10 实测依据止于 `:128`；`sed -n '84,130p'` 逐行比对上轮，除 `:84` `:86` `:88` `:106` 四处外一致。
- `三选一`：标准 `:88` 命中，`五选一` 在标准内零命中；`config.ts:29` 三值、`ui-plus-settings-card.tsx:50-54` 三项。
- `不另设`：CFG-9 段内零命中；`:106` 该句止于「共同形成；」。
- C 组段（76–129）禁词 RC=1；CFG-9 段 px/rem = 0。
