---
STATUS: APPROVED
TASK: T62
RC: test 0 / typecheck 0 / oxlint 0 / oxfmt(包内 4 文件) 0 / oxfmt(docs/limits) 1（HEAD 同 1，既有、不在 fmt:check 面）/ check:repo 1（31 处，0 条落本票 5 文件、0 条 R-2-CM-DEP-2）/ 票面范围 `0.12.0` 0 命中
EVIDENCE: .kiro/specs/20261203-config-migration-mid/task-back/logs/review-T62-{diff,grep-old-version,grep-new-version,doc-greps,history-greps,src-greps,readme-facts,test,typecheck,oxlint,oxfmt,oxfmt-docs-head,checkrepo}.log
---

# T62 评审 · dsh-open-in-editor 版本 lockstep 与文档口径

评审对象：`packages/dsh-open-in-editor/{package.json,src/version.ts,tests/version.spec.ts,README.md}`、`docs/limits/open-in-editor.md`（本票 5 文件）。基线 HEAD `75241d6d`，工作树未提交（`git status` 无 staged 行）。

## 机械读数表

### 1. 版本点位（`grep -rn '0\.13\.0' packages/dsh-open-in-editor docs/limits/open-in-editor.md` 全量 = 恰 6 行）

| 文件:行 | 逐字读数 | 判定 |
| --- | --- | --- |
| `packages/dsh-open-in-editor/package.json:3` | `"version": "0.13.0",` | lockstep |
| `packages/dsh-open-in-editor/src/version.ts:13` | `export const PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.13.0')` | lockstep |
| `packages/dsh-open-in-editor/tests/version.spec.ts:27` | `expect(PLUGIN_VERSION.version).toBe('0.13.0')` | lockstep（仍生效的字面量回归断言） |
| `packages/dsh-open-in-editor/README.md:3` | `> 当前版本：**v0.13.0**` | lockstep |
| `packages/dsh-open-in-editor/README.md:122` | `# dsh-open-in-editor v0.13.0 配置片段（$DSH_HOME/settings.yaml）` | lockstep |
| `docs/limits/open-in-editor.md:3` | `> 对应当前版本：**v0.13.0**` | lockstep |

5 文件 / 6 值，六值逐字相同，**无第 7 处**（票面范围全命中即上表 6 行）。根 `README.md:134` 另有 `费用面板（CostPanel）v0.13.0`，属 cost-panel 的卡头举例（cost-panel `package.json` 现为 `0.13.0`，同值属巧合），本票未改。

### 2. 旧版本归零

| 命令 | 读数 |
| --- | --- |
| `git grep -n '0\.12\.0' -- packages/dsh-open-in-editor docs/limits/open-in-editor.md README.md` | **0 命中**（RC=1） |
| `grep -rn --exclude-dir=lib '0\.12\.0' packages/dsh-open-in-editor docs/limits/open-in-editor.md README.md`（含未跟踪） | **0 命中**（RC=1） |
| `git grep -l '0\.12\.0'` 全仓 | 38 文件，**落在票面范围的 0 个**（其余为 `历史计划归档` 历史、`.kiro/**` 回执、git-worktree / cost-panel 各自沿革与示例） |
| 未跟踪构建产物 | `lib/client.js`、`lib/client.js.map` 各 1 处 `0.12.0`（`.gitignore` 排除的 `lib/`，非 lockstep 点位，见 S3） |

### 3. 旧子槽名与旧形态残留

| 检索词 | README | limits |
| --- | --- | --- |
| `heaven.plugins.settings.item` | 0 | 0 |
| `聚合` / `实时写入` / `无保存按钮` | 0 / 0 / 0 | 0 / 0 / 0 |
| `卡壳` / `PluginCard` / `dsh-plugin-shared-` | 1 / 1 / 1（均在 `README.md:135` 的**否定句**：`也不依赖官方 PluginCard 的卡壳几何与共享 dsh-plugin-shared-* chrome 类`） | 0 / 0 / 0 |
| `卡头` | 2（`:61` 卡不自渲染、`:135` 由宿主承担） | 1（`:46` 否定句） |
| `chrome` / `dsh-plugin-shared` | 1 / 1（`:135` 否定句） | 1 / 1（`:46` 归属句 / `:21` 菜单行 `menu-cell.ts` 借用） |
| `Tab` / `设置卡视觉契约` / `跨包设置卡契约` / 根 README 契约链接 | 0 | 0 |

根 `README.md`：`git status --porcelain README.md` 与 `git diff -- README.md` 均空——**未改动**。README 内唯一指向根 README 的链接是 `:36` 的安装/卸载说明，与已废的「设置卡视觉契约」节无关。

### 4. 删除 limits「官方设置卡样式模块」行后的自洽读数

`docs/limits/open-in-editor.md` 表数据行 = **11**（原 12 行删 1 行）；`PluginCard` 0 / `卡壳` 0 / `样式模块` 0；文末「上表末六行为**工作区行菜单注入**依赖的 DOM 契约」仍逐行对应——末六行 = `:16` 菜单根 → `:21` 注入行样式，恰为菜单注入 6 条。全仓无对已删行的悬空引用（`git grep '官方设置卡样式模块'` 只命中 cost-panel / session-notification / ui-plus 各自的同名行与 `历史计划归档` 历史，与本包无关）。

### 5. 工具读数

| 项 | 命令 | RC | 读数 |
| --- | --- | --- | --- |
| 测试 | `pnpm -C packages/dsh-open-in-editor test` | 0 | `Test Files 32 passed (32)`、`Tests 645 passed (645)`，Duration 2.60s（与 5.2 基线一致） |
| typecheck | `pnpm -C packages/dsh-open-in-editor typecheck` | 0 | `tsc --noEmit` 无输出 |
| oxlint | `npx oxlint --deny-warnings packages/dsh-open-in-editor` | 0 | `Found 0 warnings and 0 errors.`（72 files / 119 rules） |
| oxfmt（包内 4 文件） | `npx oxfmt --check package.json src/version.ts tests/version.spec.ts README.md` | 0 | `All matched files use the correct format.` |
| oxfmt（limits） | `npx oxfmt --check docs/limits/open-in-editor.md` | 1 | 既有失败：HEAD 同名文件同为 RC=1；格式化差异 26 行（HEAD 28 行）全是整表列宽 padding，文案与行数不变；根 `fmt:check` = `oxfmt --check packages scripts`，`docs/**` 不在门禁面 |
| 仓库门禁（附加） | `pnpm check:repo` | 1 | 31 处，**0 条 `R-2-CM-DEP-2`**（版本 lockstep 门禁通过）、**0 条命中本票 5 文件**；全部为 7.1 的 `packages/dsh-plugin-shared/README.md` 使用方清单与在途票的注释路径（`R-1-CM-DOC-6`） |

### 6. 边界实况

`git status --porcelain packages/dsh-open-in-editor docs/limits/open-in-editor.md`：本票自有改动恰 5 个文件（上表 5 文件），另有开工前既有改动 `src/client/index.ts`（T4.2）、`src/client/components/settings/open-in-editor-settings-card.tsx`（T3.3）、`tests/client/{client-index,i18n/locales,menu/service,settings/settings-card,stubs/ui-primitives}`（T5.2）与未跟踪 `?? src/client/components/settings/register.ts`（T4.2）——三份回执（impl-T33 / impl-T42 / impl-T52）逐文件认领，diff 内容与认领一致。`git diff --numstat` 本票 5 文件 = 12 插入 / 13 删除。未 `git add` / `commit` / `push`。

## 六条判定逐条结论

### 判定 1 · 版本 lockstep 是否真的齐 —— **成立**

- 回执称 5 文件 / 6 处，实测一致（见读数 1），六值逐字相同，无漏掉的第 7 处。
- 沿革项**未误改**：`docs/limits/open-in-editor.md:21` 的 `v0.9.1 起` 保留；`tests/shared/protocol.spec.ts:55,59` 的 `v0.10.0` 与 `:136` 的 `protocol v0.6.0` 保留（该文件 `git diff` 为空）；根 `README.md:134` 的 cost-panel `v0.13.0` 未动。
- 卡头版本展示断言**未回填**：`tests/client/components/settings/settings-card.spec.tsx` 的 diff 只含删除（`（OpenInEditor）` / `v0.12.0` 三行），当前该文件 0 处版本字面量；本包 `tests/**` 内仅剩 `version.spec.ts:27` 一处版本断言。

### 判定 2 · README 两处改写是否属实 —— **属实（四处子事实逐句对表通过）**

- **(a) 三行走共享字段行 + 右侧常驻「恢复默认」+ 默认值禁用**：卡把 `OPEN_IN_EDITOR_FIELDS` 三项 `FIELDS.map` 交给共享 `SettingsFieldRow`（`open-in-editor-settings-card.tsx:122,128`）；共享字段行**无条件**渲染 `SettingsResetButton`（`settings-field-row.tsx:502`），禁用判据 = `isDraftAtDefault(spec, text) || disabled`（`:506`，实现见 `config-field-specs.ts:250`）。卡测试两种快照下各断言一次：默认态 `[false, true, true]`（偏离项可点、默认项禁用，`settings-card.spec.tsx:214`），复位后回到禁用（`:224`）；「标签在控件上方」与共享字段行的 DOM 顺序（label 先于 control，`settings-field-row.tsx` 的 `nativeFieldOf`）及需求 7.3 一致；本包测试只判「标签数 = 复位按钮数 = 3」（`:173-180`），几何归宿主字段面 / `R-2-CL-CFG-12`，本票未在运行实例复读。
- **(b) 编辑只改草稿、保存唯一入口是宿主底部操作行**：卡只在 `onEdit` → `actions.edit`、`onReset` → `actions.reset`（`open-in-editor-settings-card.tsx:139,143`），全文无 `actions.save`；保存行由宿主 `SettingsForm` 承载（`plugin-config-page.tsx:320-324` 的 `onSave → actions.save`）。测试断言卡内无「保存」按钮（`:191`）、两条编辑路径 `actions.save` 均 0 次（`:204,221`）。
- **(c) 卡不自渲染卡头 / 版本行 / 保存行**：卡返回 `<>…</>` 纯字段行（`:120-122`），无任何卡头 / 版本 / 保存节点；与 `design.md:257` 的口径一致。
- **(d) 第三行按第二行的草稿判定**：`menuOnOf` 先读 `state.field(...).text` 草稿（`''` 才回落已保存取值，再回落字段表默认值，`:73-78`）；`linked` 时第三行 `disabled` 且临时挂 `disabledReasonKey`（`:124-134`），原因文案用 `{field}` 模板注入第二行标签（`:88-92`）。测试「工作区菜单草稿为假 → 第三项禁用且原因可见；重开 → 恢复可编辑且草稿保留」通过。
- **措辞精度（不作为 finding，见 S1）**：README:61 与 limits:46 写「取值等于默认值时禁用」，实现的判据是**草稿**（`isDraftAtDefault`）；因控件渲染的正是草稿，读者可见语义不构成错误。

### 判定 3 · 「跨包设置卡契约」改写与根 README 边界 —— **成立**

- 旧文两项已删净：`卡头必须展示 名称（PluginName）v版本`、指向根 README「设置卡视觉契约」的链接（两文档 grep `跨包设置卡契约` / `设置卡视觉契约` / 契约链接均 0；README:135 标题改为「配置页形态」）。
- 新文按包槽口径，且与代码逐项可核：`registerBundleConfigPage`（`register.ts:54`）传入 `packageName` / `namespace` / 字段表 / 卡；shared 注册器把 `key: packageName` 注入 `plugins.bundle.config`、用 `namespace`（profile 条目 id）取数（`plugins-config-slot.ts:81-120`），注册项无 `order`；`PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'`（shared `slot-names.ts:21`）。
- 根 `README.md` **确实未被改动**（status / diff 双空）；本票在 limits 文末同步去掉了指向该节的指针，收口方向与 lead 的「避免删了一半」一致。

### 判定 4 · 不留新旧两版 —— **成立**

- 两文档 `聚合` / `实时写入` / `无保存按钮` 全 0；无「以前是 / 旧形态」式对照段。
- 唯一旧名出现于 `README.md:135` 的**否定句**（「也不依赖官方 `PluginCard` 的卡壳几何与共享 `dsh-plugin-shared-*` chrome 类」），陈述的是现状的不依赖关系，不构成与旧形态并存（处理建议见 S4）。

### 判定 5 · 删 limits「官方设置卡样式模块」行是否成立 —— **成立**

- 删除理由可复核：本包 `src/**` 内 `PluginCard` / `SettingsCardShell` / `pluginDisplayName` / `dsh-plugin-shared-` **0 命中**；卡由共享字段行 + 宿主字段组件渲染，不再镜像任何卡壳几何。
- 删后无悬空引用：文档内该依赖的其余出现为 0；`dsh-plugin-shared` 仅剩 `:21` 的 `menu-cell.ts`（菜单行借用，与卡壳无关），`chrome` / `卡头` 仅剩 `:46` 的归属句与否定句。
- 表结构未破：数据行 11，末六行仍逐行对应菜单注入契约（见读数 4）。

### 判定 6 · 是否越界 —— **未越界**

- 本票自有改动恰 5 文件（读数 6）；`version.ts` 之外无 `src/**` 改动、`version.spec.ts` 之外无 `tests/**` 改动（同包其余改动均由 T3.3 / T4.2 / T5.2 回执认领，且这些文件 diff 内除 5.2 已删的卡头断言外无版本字面量）。
- shared / figma-mcp / git-worktree 的改动来自并行票，与 T62 的 5 文件无交集；根 `README.md`、`历史计划归档`、票面、其他 limits 均未动。

## FINDINGS

### Important

（无。未发现事实错误、口径矛盾或边界越界。）

### Suggestion

**S1（本票句内，低价值，一词精度）**：`README.md:61` 与 `docs/limits/open-in-editor.md:46` 的「取值等于默认值时该按钮禁用」宜写成「**草稿**等于默认值时禁用」——实现判据是 `isDraftAtDefault`（`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:506`、`config-field-specs.ts:250`），且卡始终传 `text`。因控件渲染的取值即草稿，现状对读者不算错；若要逐字对齐实现可改词。

**S2（边界外，既有偏差，不阻塞）**：`packages/dsh-open-in-editor/README.md:76`（「国际化」段）仍写 `NS = open-in-editor`、`ctx.locale.register(NS, { zh, en })`，与新写的 `README.md:135`（「配置按本包 profile 条目 id 取数」）和 `docs/limits/open-in-editor.md:13`（`NS` = `heavenzhen999-dsh-open-in-editor`、路径 `src/client/i18n/index.ts`）冲突。实际 `src/client/i18n/index.ts:265` 的 `NS = 'heavenzhen999-dsh-open-in-editor'`，注册走 `registerPluginLocale`。该行在 HEAD 即如此，本票边界（两条配置页口径 bullet）未含 i18n 段，故不判违规；建议与根 README 的记账同批收口。

**S3（非仓库内容）**：`packages/dsh-open-in-editor/lib/client.js` 与 `lib/client.js.map`（`.gitignore` 的 `lib/`，未跟踪）各残留 1 处 `0.12.0`。7.1 的 `pnpm -r build` 必须重建后再交 7.2 安装，否则本地装包后运行期版本身份仍显 `0.12.0`。不属 lockstep 点位，也不影响本票判定。

**S4（口径对称性，可选）**：`README.md:135` 末句仍点名 `PluginCard` / `dsh-plugin-shared-*` 两个已不存在的旧名（虽是否定句），与 limits 对同一依赖「整行删除」的处理不对称；若要求彻底不留旧名，可收为「不依赖宿主设置卡样式模块」。不影响事实判定。

### 非 finding 的备注

- **docs 的 oxfmt RC=1 属既有**：HEAD 同名文件同 RC=1，且两者格式化差异都只是整表列宽 padding（26 行 vs 28 行）；`fmt:check` 扫描面为 `packages scripts`。回执不整表重排（避免几十行纯 padding diff 与并行票冲突）与先例一致，本评审不要求整改。
- **`check:repo` RC=1 / 31 处**：全部落在 7.1（shared README 使用方清单）与在途票的注释路径（`R-1-CM-DOC-6`），0 条 `R-2-CM-DEP-2`（版本门禁通过）、0 条命中本票 5 文件。作为附加证据，不据此判 T62。
- **回执「改前命中恰 6 处」是工作树基线**：HEAD 实为 8 处（多出的 2 处正是 5.2 已删的卡头断言 `settings-card.spec.tsx:298,300`）。该表述不算错（改前工作树即 6 处），但建议回执写明基线以免被读成 HEAD；不影响结论。

## REMEDIATION

无阻塞整改项。可选（按价值排序，均不改变 APPROVED）：

1. **S1**：`README.md:61`、`limits:46` 的「取值」→「草稿」（一至两处改词）。
2. **S2 / S4**：与根 `README.md` 的跨包契约节记账同批收口（不属 T62 边界）。
3. **S3**：由 7.1 的 `pnpm -r build` 重建覆盖，无需手工处理。

## SUMMARY

**APPROVED。** 本票 5 文件 / 6 处版本字面量全部落 `0.13.0` 且逐字相同，票面范围 `0.12.0` 零命中，沿革项（limits 的 `v0.9.1 起`、protocol.spec 的 `v0.10.0` / `v0.6.0`、根 README 的 cost-panel 示例）与根 `README.md` 均未动，5.2 删除的卡头版本断言未回填。README 两处改写经代码逐句对表属实：三行经共享字段行、复位按钮常驻且按默认态禁用、编辑只改草稿、保存唯一入口在宿主底部操作行、卡不自渲染卡头 / 版本行 / 保存行、第三行按第二行**草稿**联动禁用并给原因；「跨包设置卡契约」已改为按包槽口径且不再引用根 README。limits 删「官方设置卡样式模块」行有依据、无悬空引用、表结构与「末六行」句仍成立。本票自有改动恰 5 文件，未越界。`test` 32 文件 / 645 例、`typecheck`、`oxlint` 全 RC=0；`docs/limits` 的 oxfmt 失败为 HEAD 既有且不在门禁面。无 Important；四条 Suggestion 中三条属边界外或非仓库内容，最接近「需要改」的是 S1 的一词精度——因可见取值即草稿，文档语义不构成错误，故不据此驳回。
