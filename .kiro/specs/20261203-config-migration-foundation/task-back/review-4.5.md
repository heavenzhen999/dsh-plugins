---
STATUS: DONE
VERDICT: APPROVED
TASK: 4.5 五屏人工对照与差异登记
RC: 0
EVIDENCE: task-back/review-4.5.md
---

# 任务 4.5 评审回执 · 五屏人工对照与差异登记

评审对象：`tasks.md:248-257`（_Requirements: 7.5, 8.5, 8.6, 10.1, 10.2_；_UI: SC-02, SC-03, SC-07, SC-13, SC-14_）。
交付物：`docs/todo/20261203-配置页迁移差异.md`（119 行 / 32554 字节 / md5 `5c71244c82cd08972f52097912f54d1d`）。
实现回执：`task-back/impl-4.5.md`（只作线索，不作证据）。
证据来源：自读差异簿全文与五屏各节、逐条实读被引代码与宿主检出、抽查五条差异、`git status` / `git diff`、
`check-repo` / `lint` 自跑。

## 裁决

**APPROVED。** 首批十一项齐全且与 `tasks.md` 的列举顺序一一对应，五个字段（位置 / 标准值 / 现状 / 影响 /
建议）逐条有实质内容；五屏各有结论，两处与条款/稿面的不一致各自指向差异条目；待裁定项有落点与承担方，
已收口项的结论保留。抽查五条全部属实、零行号漂移；规则面与实现面文件一处未改；两道门禁 RC=0。

一条**提交前必修**的格式项（F1，一次转义即可）与三条非阻断项（F2–F4）列在 §6；它们不改变任何判断，
不影响本节结论。

## 1. 首批十一项：编号、顺序与字段完整性

逐项对照 `tasks.md:250` 的列举顺序（按出现次序），差异簿 `D-01`–`D-11` 与之**一一对应、顺序不串**：

| tasks.md 顺序 | 差异簿 | 同义核对 |
| --- | --- | --- |
| ① 停用态在实机不可达（7.5 只能组件级） | D-01 | ✓ |
| ② 宿主字段类无导出面 | D-02 | ✓ |
| ③ 成本面板新增实例弹窗无稿节点 | D-03 | ✓ |
| ④ `settings-field-row.module.css` 未落地 | D-04 | ✓ |
| ⑤ 布尔 / 有限集合 / 多行三种原生形态无宿主字段类 | D-05 | ✓ |
| ⑥ 字段行以 `spec.field` 作 DOM id | D-06 | ✓ |
| ⑦ `docs/limits` 注册点段落仍写聚合 Tab | D-07 | ✓ |
| ⑧ standards 三处立据引文失效 | D-08 | ✓ |
| ⑨ 根 `README.md:111` 仍写聚合 Tab | D-09 | ✓ |
| ⑩ 行关时启用字段禁用与就地提示实机不可达 | D-10 | ✓ |
| ⑪ 实例子项走即时写入而非草稿 | D-11 | ✓ |

**字段完整性**：逐行按 `|` 切分核对，13 条（含追加的 D-12 / D-13）每条都给出「位置 / 标准值 / 现状 /
影响 / 建议」五列且**无一空列**（最短的「影响」列也有 21 字，最长的「现状」列 646 字），不是空话：
每条都点到文件:行或条款号，以及对应用例名。`tasks.md:251` 要求「不删既有条目」，本文件是新建、
编号连续无缺号（`D-01`…`D-13`，`grep -c '^| D-'` = 13），无删除痕迹。

## 2. 五屏结论（逐屏实读）

| 屏 | 节 | 核对要点数 | 结论分布 | 差异指向 |
| --- | --- | --- | --- | --- |
| SC-02 · open-design-mcp · 配置页 | §2.1 | 8（①–⑧） | 7 符合 / 1 差异 | ① → **D-04**（右侧位依赖未落地的 CSS） |
| SC-03 · session-notification · 配置页 | §2.2 | 6（①–⑥） | 6 符合（④ 为抽核，理由写在格内） | 无 |
| SC-07 · cost-panel · 配置页 | §2.3 | 7（①–⑦） | 7 符合，其中 ③ 凭据字段 / ④ 键值集合为「无判面」并给了依据 | 无 |
| SC-13 · cost-panel · 运行期界面 | §2.4 | 5（①–⑤） | 3 符合 / 1 差异 / ② 之外 ④ 无判面（无徽章）、⑤ 无判面（无图标按钮） | ③ → **D-12**（旧窗口位顶掉原因） |
| SC-14 · cost-panel · 实例详情 | §2.5 | 5（①–⑤） | 5 符合 | 无 |

- **未覆盖的屏：无。** 五屏全部有结论，「未覆盖（承接：…）」这一取值在判定口径里声明过但**未使用**
  （`grep -n 未覆盖` 只命中 `:26` 的口径定义与 D-12 描述里「用例未覆盖该形态」的普通措辞），
  因此不存在悬空的未覆盖项需要指向差异条目。
- 每条「符合」都点到实现位与用例名（如 `settings-card.spec.tsx:209/218/232/239`、
  `plugin-config-page.spec.tsx:278/321-345`、`runtime-surface.spec.tsx:272/281`），不是「看着没问题」。
- 无判面四处（SC-07 ③④、SC-13 ④⑤）都是**按对象缺席**判的，各自给了依据（`settings.spec.tsx:618`
  断言卡内无密钥输入框；`instance-strip-card.tsx:445-452` 只有 `StateDot`）。这与 `ui-design.md` 的
  屏清单不冲突。

## 3. 待裁定项与已收口项

- **`R-2-CL-CFG-16` 空值口径（待裁定）**：§4.1 三件齐备 —— 问题（两读法结论相反）、本 spec 的实作口径、
  **落点**（`docs/standards/2-client-配置页形态.md` 的 `R-2-CL-CFG-16` 条款文本）与**承担方**（规则面单独立项）。
  实读核对：条款正文（`docs/standards/2-client-配置页形态.md:196-204`）确实只写「取值为空串时无值可泄，
  不进遮蔽判定」，未区分「取值信号」与「字段名信号」，歧义成立；实作基线
  `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx:239-252`（`:242`
  `if (text !== '' && hasCredentialValueSignal(text)) return true`，字段名信号在其后独立判）与差异簿的
  表述**一致**，不是口头口径。
- **「字段行传草稿文本」（已收口）**：§4.2 保留了任务 1.7 的结论（`state.field(f).text` 为渲染与遮蔽判据，
  `state.value` 仍是已保存叶值），落点 `settings-field-row.tsx:66-75 / :424-427 / :436 / :500-506` 与用例
  `settings-card.spec.tsx:362 / :371 / :377` 抽查命中。结论没有被重开，也没有与实作矛盾。

## 4. 抽查五条差异（逐条实读，不采信回执）

| 条目 | 差异簿的声明 | 实读结果 | 判定 |
| --- | --- | --- | --- |
| **D-01** 停用态实机不可达 | 宿主 `PluginManagerPage.tsx:1817` 的 `configured={ledger.bundles.has(...)}`、`:819-823` 的渲染处、`config-ledger.ts:40-52` 的 `keysOf`；组件级面 `plugin-config-page.spec.tsx:300-317`、cost-panel `settings.spec.tsx:1238-1254` | 宿主检出 `~/Workspaces/deepseek-harness`：`:1817` 恰为 `configured={ledger.bundles.has(openPkg.name)}`，`:819-823` 确为 `configured ? <section data-plugin-config>{renderSlot('plugins.bundle.config', { view: 'page' }, { entryKey: pkg.name })}` 的开关渲染，`config-ledger.ts:41-42` 为 `keysOf`；两处组件级用例实读成立（共享页那条正是「启用字段为假仍按已保存值成页」，cost-panel 那条注释明写「插件行的启用态宿主不下发（见 4.5 第 11 项）」） | **属实，零漂移** |
| **D-04** `settings-field-row.module.css` 不存在 | `design.md:134` 把它列为「新」；实际目录的 CSS 只有 `settings-card-shell.module.css` | `design.md:134` 逐字命中该行；`ls packages/dsh-plugin-shared/src/client/components/settings/*.css` 只回 `settings-card-shell.module.css` | **属实，零漂移** |
| **D-06** `spec.field` 作 DOM id 的四处行号 | `settings-field-row.tsx:315`（`const controlId = spec.field`）、`:424`（`const fieldId = spec.field`）、`:447`（`id: fieldId`）、`:460`（`id: secret ? … : fieldId`） | 四行逐字命中，四处都在、语义与描述一致 | **属实，零漂移** |
| **D-07** 三包 `docs/limits` 注册点段落仍写聚合口径 | `docs/limits/cost-panel.md:11`、`session-notification.md:24`、`open-design-mcp.md:25`；三包源码已无聚合注册（只剩五包在用） | 三行逐字命中：cost-panel 写「本仓自有 list 子槽 `heaven.plugins.settings.item`…`order` = 70」；session-notification 写「自有 list 子槽 … 聚合 Tab 容器」；open-design 写「设置卡占本仓自有子槽，席位 order 取自 shared 的 ORDER 表」。`grep -rl 'registerPluginsSettingsCard(' packages/*/src` = figma-mcp / git-worktree / open-in-editor / prompt-hub / ui-plus 五包（+ shared 的函数定义），三包零命中 | **属实，零漂移** |
| **D-09** 根 `README.md:111` 仍写聚合 Tab | 「迁移后本仓各消费包的设置卡渲染在**本仓聚合 Tab 容器**（「Heaven 插件」页）内」 | `README.md:111` 逐字命中该句；`:17` 的 shared 包描述也确实仍带「聚合设置 Tab 容器」，与差异簿的补充一致 | **属实，零漂移** |

另作轻量交叉核对（不在指定抽查面内，顺手读的）：D-05 的宿主 `fields.tsx:49` / `:125` 两处导出、
D-10 的 `slot-contract.ts:26-31`（`PluginConfigViewProps` 只有 `view` + 可选 `form`）、D-12 的
`instance-strip-card.tsx:288`、D-13 的 `ui-design.md:31` 均与描述一致；D-03 的稿面四个 `<h2>` 行号
（`07-cost-panel.html:27/111/460/632`）实读命中。

## 5. 边界与门禁

- **规则面 / 实现面未被改动**：`git status --porcelain` 只有 6 个未跟踪文件（`impl-4.4.md`、`impl-4.5.md`、
  本差异簿、三份 4.4 的 `copy-audit.spec.ts`），**没有任何 `M`/`A`/`D` 条目**；`git diff --stat` 为空。
  逐项确认：`docs/standards/**`、`docs/limits/**`、`scripts/**`、各包 `src/**`、`tasks.md`、`ui-design.md`
  均未改；`tasks.md` 的 4.4 / 4.5 仍是未勾选状态（`:240`、`:248` 的 `- [ ]`）。未提交、未推送、未建分支。
- **门禁**：`node scripts/check-repo.mjs` → `RC=0`，末行
  `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））`；`pnpm lint` → `RC=0`，输出只有
  命令行 `$ oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts`
  （`--format=unix` 下零诊断不打印条目，与回执的说明一致）。

## 6. 问题清单

**F1（Important，提交前必修）D-08 一行的表格被裸管道符截断**
- 位置：`docs/todo/20261203-配置页迁移差异.md:19`（D-08 行）。
- 证据：该行「现状」格里写了 `` `grep -nE '^\.(badge|dot)'` ``，管道符**未转义**（该行 `\|` 计数为 0，而
  同行结构的 `|` 有 8 个 = 7 个分隔符 + 1 个内容管道）。按 `|` 切分后该行得到 **7** 个单元，其余 12 行都是 6 个；
  渲染时「现状」会被劈成两格，「影响」「建议」整体右移一列。对照：D-10（`:21`）里同类写法
  （`grep -rn 'pluginManager\|listBundles'`）是**转义过**的，说明这是漏改而不是口径。
- 影响：登记簿的 D-08 一行在 Markdown 渲染下字段错位，人工复核会把它读成「影响」缺失；原文（raw）内容完整，
  信息未丢。
- 建议：就地改为 `` `grep -nE '^\.(badge\|dot)'` ``（一个反斜杠），并顺手通读 §1 / §3 两张表，
  确认没有其它未转义的 `|`（本次只发现这一处）。

**F2（Suggestion）D-02 的 `design.md` 行号漂移 2 行**
- 位置：`docs/todo/20261203-配置页迁移差异.md:13`（D-02「现状」）写 `design.md:50` 明列为「不得依赖」。
- 证据：`design.md:50` 实为 `### Revalidation Triggers`；那句「不得依赖：跨包 value import 宿主的 CSS Module
  （打包门禁会拒）」在 `design.md:48`。
- 影响：小 —— 读者按 `:50` 找不到引文，会误以为该约束已随结构改动消失。
- 建议：改为 `design.md:48`（同类引文一并复核 `design.md:180` —— 该处实读命中，无需改）。

**F3（FYI）回执的文件读数与最终文件差 35 字节**
- 位置：`impl-4.5.md:11`「119 行，32519 字节」、`:57` 同读数。
- 证据：实测 `wc -l` = 119（一致）、`stat -f %z` = **32554** 字节、md5 `5c71244c82cd08972f52097912f54d1d`。
- 影响：无功能影响；但回执的「文件存在性」读数与实际交付物不是同一版，审计链上留了一个小口径差。
- 建议：回执按实测回写字节数，或在提交说明里注明读数取自哪一版。

**F4（FYI）`design.md:180` 仍写「登记三项差异」**
- 位置：`design.md:180` 的交付物说明；`docs/todo/20261203-配置页迁移差异.md` 实为 13 项（D-01–D-13）。
- 证据：`design.md:180` 原文「登记三项差异：停用态在实机不可达…、宿主字段类无导出面、成本面板新增实例弹窗
  无稿节点」；差异簿 §1 + §3 共 13 条。
- 影响：`design.md` 属 spec 内文档面，与本任务硬约束无关；若 5.1 的「设计端到端对齐核对」读到这一行，
  会把已扩到十一项的清单读成三项。
- 建议：交 5.1 就地收口（与回执 CONCERNS 2 的 `ui-design.md:31` 同批处理）。

## 7. 原始读数（自跑）

| 项 | 读数 |
| --- | --- |
| 差异簿 | 119 行 / 32554 字节 / md5 `5c71244c82cd08972f52097912f54d1d` |
| 条目 | `grep -c '^| D-'` = 13（D-01…D-13，编号连续、无重复） |
| 逐屏节 | `### 2.` 五节（SC-02 / SC-03 / SC-07 / SC-13 / SC-14），要点数 8 / 6 / 7 / 5 / 5 |
| 字段完整 | 13 行 × 5 列全部非空；唯 D-08 行含 1 个未转义 `|`（F1） |
| `node scripts/check-repo.mjs` | RC=0 · `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `pnpm lint` | RC=0（oxlint `--deny-warnings` 零诊断） |
| `git status --porcelain` | 6 个未跟踪文件，0 个已跟踪改动；`git diff --stat` 为空 |
