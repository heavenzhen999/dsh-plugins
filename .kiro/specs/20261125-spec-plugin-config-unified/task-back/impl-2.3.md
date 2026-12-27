# 票 2.3 实现回执（CFG-7 – CFG-10）

**票号**：2.3 追加 C 组：形态、几何与写入
**执行日期**：2026-11-27
**工作目录**：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-cc3168e4`
**落点文件**：`docs/standards/2-client-配置项形态.md`（只在末尾追加 C 组，抬头 / A 组 / B 组零改动）
**结果**：READY_FOR_REVIEW（未提交、未推远端）

## 一、逐条落点与可重放方式

| 条款 | 落点 | 覆盖的验收标准 | 判定方式的可重放方式 |
|---|---|---|---|
| R-2-CL-CFG-7 · 八种字段形态的封闭集 | `docs/standards/2-client-配置项形态.md:78` | 4.1、4.2、4.3 | 静态：按配置字段声明逐个定位控件节点，归入开关/勾选、下拉（`select` 或 `aria-haspopup` 触发器加选项列表）、单行 `input`、数字 `input`、`textarea`、无控件文本节点、标题节点、禁用控件（叠加态）；归不进去即违规。用例：枚举字段与非可编辑字段两个快照，断言下拉与取值域一致、不可编辑字段 `disabled` 为真且页面渲染非空原因文案。 |
| R-2-CL-CFG-8 · 分组标题的使用门槛 | `:92` | 4.4 | 静态：每个分组标题数其与下一个标题或配置字段区终点之间的配置项节点（一个配置字段的标签与控件所在节点），断言计数大于 5；字段总数不超过 5 的页面断言标题节点数为 0。用例：三字段+标题、五字段+标题、六字段+标题、六字段无标题四个快照。 |
| R-2-CL-CFG-9 · 字段几何与取值以宿主字段声明为唯一来源 | `:104` | 5.1、5.2、5.3、5.4、7.3 | 静态两段：① `test -f` 宿主 `lib/settings-form/fields.module.css` 后解析 `.input` / `.field` / `.field + .field` / `.label` 的同名声明；② 抽取配置页字段样式的同名声明逐项比对（单行/数字/下拉取五项，多行取边框/圆角/字号/内衬，布尔/勾选只取容器/标签/分隔）；标签位置取渲染树中文档顺序与 `.field` 的 `flex-direction` 声明；跨两页比对同一形态。文件缺失时非零退出码报错。 |
| R-2-CL-CFG-10 · 写入模型：草稿与单个保存 | `:118` | 6.1、6.2、6.3、6.4 | 用例五步：① 编辑后写入口 spy 计数 0，保存后被调用且写入值等于草稿；② 底部操作行按钮数 1、非保存中时文案逐字「保存」；③ 失败快照下失败文案与保存键同属底部行、文案在文档顺序中先于按钮、该行 `flex-direction` 计算值为 `row`；④ 页面内无文案含「放弃」或「丢弃」的按钮；⑤ 编辑后卸载页面写入口计数仍 0。静态：字段区与底部操作行由宿主 `SettingsForm` 渲染，包内无自建底部行与保存键。 |

## 二、自验证据（命令与结果原文）

### 1. 条款序号连续

```text
$ grep -nE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md
14:## R-2-CL-CFG-1 · 配置页一律落宿主按包配置槽
24:## R-2-CL-CFG-2 · 聚合配置页与自有配置子槽一律废除
34:## R-2-CL-CFG-3 · 停用态下配置页仍渲染且取到已保存取值
46:## R-2-CL-CFG-4 · 每项配置各带一个「恢复默认」文字按钮
56:## R-2-CL-CFG-5 · 复位只改草稿，点击后不写盘
66:## R-2-CL-CFG-6 · 配置页不出现状态徽章
78:## R-2-CL-CFG-7 · 八种字段形态的封闭集
92:## R-2-CL-CFG-8 · 分组标题的使用门槛
104:## R-2-CL-CFG-9 · 字段几何与取值以宿主字段声明为唯一来源
118:## R-2-CL-CFG-10 · 写入模型：草稿与单个保存
```

序号 1–10 连续；组标题只有 `12:### A 落点与注册`、`44:### B 复位与状态`、`76:### C 形态与写入`。

### 2. CFG-9 一节零 px / rem

```text
$ awk '/R-2-CL-CFG-9 /,/R-2-CL-CFG-10 /' docs/standards/2-client-配置项形态.md | grep -cE '[0-9]+(px|rem)'
0
```

`grep -c` 零命中，命令自身 RC=1（按计数为 0 断过）。

### 3. 禁词

```text
$ grep -nE '\.kiro|tasks\.md|design\.md|需求 ?[0-9]|_Requirements|按设计|按 spec' docs/standards/2-client-配置项形态.md
（无输出）
RC=1
```

零命中。

### 4. 规范自检门

```text
$ pnpm check:standards
RC=1
docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记
check:standards失败（1 处）
```

仍只失败 1 条，与票面预期一致（归票 3.1）；无新增失败项。

### 5. 纯追加与工作区

```text
$ git diff --numstat
88	0	"docs/standards/2-client-配置项形态.md"

$ git diff -U0 -- docs/standards/2-client-配置项形态.md | grep '^-' | grep -v '^---' | wc -l
0

$ git status --porcelain
 M "docs/standards/2-client-配置项形态.md"
?? .kiro/specs/20261125-spec-plugin-config-unified/task-back/fix-2.2.md
?? .kiro/specs/20261125-spec-plugin-config-unified/task-back/impl-2.2.md
?? .kiro/specs/20261125-spec-plugin-config-unified/task-back/review-2.2.md
```

零删除行；diff hunk 为 `@@ -40,0 +41,88 @@`（HEAD 侧 40 行是抬头 + A 组，B 组与本次 C 组同处一个纯新增 hunk，B 组属票 2.2 未提交内容）。工作区里三份 `task-back/*.md` 为票 2.2 既有未跟踪文件，不是本票产出；本回执是第四份未跟踪文件。

### 6. requirements 覆盖对照

见第一节表格的「覆盖的验收标准」列：4.1 / 4.2 / 4.3 → CFG-7；4.4 → CFG-8；5.1 / 5.2 / 5.3 / 5.4 / 7.3 → CFG-9；6.1 / 6.2 / 6.3 / 6.4 → CFG-10。13 条验收标准全部有对应约束落点。

## 三、实测依据的取证命令（写进条款的真实读数）

- CFG-7：宿主 `lib/types/settings-form/` 只有 `SettingsValueField`、`SettingsSecretField` 两个字段函数，另含 `SettingsForm` 与表单模型；仓内 `grep -rl '<Switch' packages/*/src --include=*.tsx` → 8 个文件，`<select>` → `cost-panel/src/client/components/settings/route-panel.tsx`，`<textarea>` → open-design 原文编辑器与 prompt-hub 条目表单，`aria-haspopup` → 共享 `Select` 触发器。
- CFG-8：`grep -rn 'groupTitle' packages/*/src` → 仅 cost-panel 的 `.groupTitle` 与 `<h3 className={css.groupTitle}>` 两处；宿主 `settings-form/` 无分组标题类与组件。
- CFG-9：`test -f` 宿主 `lib/settings-form/fields.module.css` → RC=0（145 行）；`.field` / `.field + .field` / `.label` / `.input` 逐项有声明；`grep -rn 'settings-form/fields.module.css' packages/*/src` → RC=1、零命中；`grep -nE '^\s*(height|border|border-radius|font-size|padding):' packages/*/src/client/components/settings/*.module.css` → 232 处，均为包内自持取值。
- CFG-10：宿主 `SettingsForm` 的 `.footer` 依次渲染 `p.failed`（`role="status"`）与 `button.save`（`lib/index.js:6741–6752`），注记 `offers no discard control`（`:6709`）；仓内 `grep -rn 'SettingsForm' packages/*/src` 仅命中宿主 `SettingsForms` 服务名注释，`grep -rn '放弃修改' packages/*/src` → RC=1、零命中。

## 四、偏差与遗留

1. **「三态布尔」未采用**：requirements 4.1 与 design 的 CFG-7 都只写「布尔」，宿主 `Switch` 是 `aria-checked` 两态；requirements 与 design 内 `三态` 零命中（`grep -n '三态' requirements.md design.md` → RC=1）。按 requirements 与 design 的口径写成「真、假两档」的开关/勾选节点，不臆造第三态。若确有「未设置」第三态需求，需先回设计补条文。
2. **布尔不套用「有限集合必用下拉」**：4.1 把布尔列为独立形态，4.2 又要求有限集合用下拉；两条只在「布尔按布尔形态、其余有限集合用下拉」下相容。条款已按此写明，属对两条的并集读法，不是放宽。
3. **CFG-8 按标题逐条取门槛**：4.4 的字面是「所辖字段超过五个」，因此 10 个字段拆成两组各 5 的页面按本条不得加标题。未自行放宽为「全页字段数」；判定对象与违规形态都按标题级写。
4. **CFG-9 的两处范围收窄（均已在条款内写明）**：① 布尔/勾选控件的几何在宿主 `lib/Switch.module.css` 的 `.switch`，不在 `fields.module.css`，故该形态只判字段容器、标签与分隔，不把开关控件高度套成 `.input` 高度（否则会误判宿主开关本身）；② 宿主 `fields.module.css` 没有多行控件的类与高度声明，故多行文本不比控件高度，只比边框/圆角/字号/内衬。两条都是为避免把宿主现成控件判红，不改变「条款只写等于哪一类声明、不写数值」的口径。
5. **5.4 的「唯一来源是本条款文件」按设计落成「条款只转指宿主声明」**：条款正文不写数值、不另立取值，宿主声明是取值真源，本条只承担指向；单个页面不得自行指定的约束已写进违规形态与判定方式。
6. **CFG-8 的现行落点属待迁移**：cost-panel 的 `<h3 className={css.groupTitle}>` 下辖实例列表（可重复条目），零实例快照所辖字段为 0、实例增多后可越线，该页在不同快照下判定结果不同；已按「待迁移现状」记入实测依据，不把该页当作本条的判定样本。
7. **未写「判不出来所以省略」的条款约束**：本轮没有因不可判而删掉的条款；「失败文案在左」用文档顺序 + 横向排列落成可重放判据（不依赖像素坐标），「同一形态跨页同几何」用两侧声明逐项比对落成静态判据。
8. **无 NEEDS_CONTEXT**：票面、design、requirements 与宿主取证之间未发现需要停手的冲突；上述偏差均为口径收窄或并集读法，已在条款内显式写明。
