# fix-counts-common · client/common 五文件的「实测依据」段清账

口径：`task-back/count-rule.md`（依据 `docs/规范维护.md:286-288`、`:70`）。判断问法：**这句话换个时点（明天加一个包、删一个文件）还成立吗？** 成立 → 判据取值，留；不成立 → 现状计数，搬进本回执。

文件与清单完全一致，共 5 个文件、22 段「实测依据」：**改 6 段、无需改 16 段**。全部改动为段内定点替换，未增删行、未动条款 ID 行、未碰清单外文件。

## 一、逐段决定表

### 1. `docs/standards/2-client-设置卡与面板形态.md`（4 段，改 3）

| 段序号 | 条款 | 原行号＝改后行号 | 决定 | 删了什么 | 留了什么 |
| --- | --- | --- | --- | --- | --- |
| 1-1 | `R-2-CL-SURFACE-1` | 18 | 改 | 现状计数与构成拆解：`九个包`全经聚合注册点；`registerPluginsSettingsCard` 命中 `12 个文件`、「其中 `9 个`是各包的注册点」、`另 3 处`；九个包名清单 | 取面锚点（`grep -rln "registerPluginsSettingsCard" packages/*/src`）、重跑方法（「待断言落地后按负例（注册点改调聚合注册点，或另建配置子槽）复验并回填消息段」）、结论（`plugins.bundle.config`／`plugins.row.config` 现 `零命中`、各插件包仍全经聚合注册点注册）、形态样本（聚合注册点 `plugins-settings-seat.ts` 的 `registerPluginsSettingsCard` 先抢 `settings.plugins.tab` 再向 `heaven.plugins.settings.item` 投放；宿主两处槽为 keyed 槽，`slot-contract.ts:159`、`:167`） |
| 1-2 | `R-2-CL-SURFACE-2` | 28 | 改 | 现状计数：`7 个包`在注册点用 `CardSeat` 包装 | 原句改为「注册点有两种承担方式」：`CardSeat` 包装转 props（样本 `packages/dsh-figma-mcp/src/client/components/settings/register.ts:51-52`）／直交席位（样本 `dsh-ui-plus`）。其余全留：`PluginConfigViewProps` 的 `view`／`form` 两键（`slot-contract.ts:26`、`:190`）、本仓接面 `零命中` 结论、`inject: () => ({ scope })`（`plugins-settings-seat.ts:244`）、「卡组件本体均不读宿主键名」、重跑方法 |
| 1-3 | `R-2-CL-SURFACE-3` | 38 | 改 | 现状计数与构成拆解：卡序表「`表内 9 条`（`git-worktree` 10 至 `prompt-hub` 100）」、常量表引用「`27 行、12 个文件`」、`九个包`全部按表取值、`order` 字面量「`1 处`」 | 卡序表定义锚点（`plugins-settings-seat.ts:63`）、引用扫描命令、「`order` 字面量现值为零」结论与假阳性样本（`dsh-git-worktree` 的 `src/client/index.ts:428` 运行期探针，落会话头部 utilities 槽，不是设置卡）、宿主两处槽 keyed、重跑方法 |
| 1-4 | `R-2-CL-SURFACE-4` | 48 | **无需改** | — | 只有重跑方法＋存在性证据（`panels/`、`usage/` 为只读展示面，设置卡经 `configForms` 读写 scope，通道不交叉），无计数 |

### 2. `docs/standards/2-common-能力降级.md`（3 段，改 0）

| 段序号 | 条款 | 原行号 | 决定 | 删了什么 | 留了什么 |
| --- | --- | --- | --- | --- | --- |
| 2-1 | `R-2-CM-DEGRADE-1` | 18 | **无需改** | — | 重跑方法＋存在性证据（`ctx.slots` 缺失返回 `undefined`；`ctx.configForms` 缺失返回 `undefined` 不注册不抛），无计数 |
| 2-2 | `R-2-CM-DEGRADE-2` | 28 | **无需改** | — | 重跑方法＋两条具名 spec 锚点（`plugins-settings-seat.spec.ts`、`register.spec.ts`），「降级路径均有对应 spec」为存在性结论，无计数 |
| 2-3 | `R-2-CM-DEGRADE-3` | 38 | **无需改** | — | 重跑方法＋存在性结论（降级返回 `undefined` 而非默认卡配置），无计数 |

### 3. `docs/standards/2-common-包间依赖矩阵.md`（3 段，改 1）

| 段序号 | 条款 | 原行号 | 决定 | 删了什么 | 留了什么 |
| --- | --- | --- | --- | --- | --- |
| 3-1 | `R-2-CM-DEP-1` | 24 | **无需改** | — | 重跑方法＋存在性证据（「全部插件包」以 `workspace:*` 依赖共享包、互依扫描零命中、共享包只声明 react 系 peer/dev），无计数 |
| 3-2 | `R-2-CM-DEP-2` | 42 | 改 | 整句「注意：`dsh-open-in-editor` 缺 `src/version.ts` 与 `tests/version.spec.ts`，`五处点位缺两处`，是否须补齐待裁决」——计数（缺两处）＋已过时的现状陈述（见 §二，两文件今日均在） | 重跑方法、五处点位判据、存在性证据（各包 README 与 `docs/limits/` 均带版本 blockquote，五处形态存在且口径一致，样本 `dsh-cost-panel`） |
| 3-3 | `R-2-CM-DEP-3` | 52 | **无需改** | — | 重跑方法＋存在性结论（历史跨包改动走单 PR 交付，附 `R-1-CM-GIT-3` 交叉引用），无计数 |

### 4. `docs/standards/2-common-跨包共享与复制.md`（4 段，改 1）

| 段序号 | 条款 | 原行号 | 决定 | 删了什么 | 留了什么 |
| --- | --- | --- | --- | --- | --- |
| 4-1 | `R-2-CM-SHARE-1` | 20 | **无需改** | — | 重跑方法＋存在性证据（`css-modules.d.ts` 多包存在、内容有不同形态，属 `R-2-CM-SHARE-2` 登记豁免），「多个包」非计数 |
| 4-2 | `R-2-CM-SHARE-2` | 43 | 改 | 现状计数：「`（19–354 行不等）`」「`（3 种不同内容）`」 | 两个登记文件路径锚点、「行数与内容不一致」的形态结论、豁免归属结论（均属登记范围，不按 `SHARE-1` 判违规）、重跑方法 |
| 4-3 | `R-2-CM-SHARE-3` | 53 | **无需改** | — | 「`exports` 恰为 `{ ".", "./client" }` 两个出口」属条款判据取值（键集），非现状计数；附 Node 侧入口注释的存在性证据 |
| 4-4 | `R-2-CM-SHARE-4` | 63 | **无需改** | — | 重跑方法＋存在性证据（现有导出均带对应 spec，样本 `registerPluginsSettingsCard` 有使用方 import 与测试覆盖），无计数 |

### 5. `docs/standards/2-common-插件包骨架.md`（8 段，改 1）

| 段序号 | 条款 | 原行号 | 决定 | 删了什么 | 留了什么 |
| --- | --- | --- | --- | --- | --- |
| 5-1 | `R-2-CM-PKG-1` | 30 | **无需改** | — | 「五类判据各一条」属判据面定义；五条负例文案、`check-repo.mjs` 行锚点（`L533`、`L534`、`L587–591`）、不叠加说明、`撤销后零命中`，均非现状计数 |
| 5-2 | `R-2-CM-PKG-2` | 42 | **无需改** | — | 重跑方法＋豁免形态存在性证据（`dsh-plugin-shared` 无四项产物面） |
| 5-3 | `R-2-CM-PKG-3` | 73 | 改 | 整句「当前读数：`目录子项 0 条`；`根文件子项 72 条`，来自各包 `src/client/` 根尚未迁入 `i18n/` 与 `contracts/` 的 `locales.ts`、`slot-contract.ts`、`css-modules.d.ts` 与其余根级文件，迁移期差异登记见 `../todo/20261026-规范落地差距.md`」——现状读数＋迁移期构成拆解（今日两条子项均已归零，见 §二） | 目录／根文件两组负例及命中文案原文、共享库分支负例、`撤销后零命中` 结论 |
| 5-4 | `R-2-CM-PKG-4` | 83 | **无需改** | — | 重跑方法＋存在性结论（`docs/limits/` 与根 `README.md` 包清单短名一一对应），无计数 |
| 5-5 | `R-2-CM-PKG-5` | 93 | **无需改** | — | 重跑方法＋存在性证据（`dsh-ui-plus` 双入口俱在，并说明是「允许省略」而非「必须省略」） |
| 5-6 | `R-2-CM-PKG-6` | 103 | **无需改** | — | 仅重跑方法（负例两种：删节、只描述症状不给后果），无计数 |
| 5-7 | `R-2-CM-PKG-7` | 119 | **无需改** | — | 两条负例文案（含「出现 `2 个动作定义`」——属命中文案原文，不是现状计数）＋`撤销后零命中` |
| 5-8 | `R-2-CM-PKG-8` | 129 | **无需改** | — | 入档谓词锚点（`scripts/lib/repo.mjs` 的 `hasClientHalf`）、两条既有包复验形态、`dsh-plugin-shared` 反例、「`零命中`／归零」结论；「`两键`」属 `exports` 判据取值 |

## 二、阶段性读数（2026-11-27）

搬出文档的数字（原值）与今日复测值并列。**判据值不在此列**（如「五处点位」「两个出口」「九个包」出现在条款判据里的那几处一并未动）。

| 来源段 | 搬出的数字（原文档值） | 今日复测（2026-11-27） |
| --- | --- | --- |
| `R-2-CL-SURFACE-1` | 九个包全经聚合注册点；`12 个文件` = `9 个`注册点 + `3 处`非注册点；九个包名单 | `12` 个文件不变；注册点 `9` 个（cost-panel / figma-mcp / git-worktree / open-design-mcp / open-in-editor / prompt-hub / session-notification / ui-plus）；非注册点 `3` 处（共享席位模块定义、`plugin-shared/src/client/index.ts` 导出面、`dsh-ui-plus/src/client/index.ts` 注释） |
| `R-2-CL-SURFACE-2` | `7 个包`用 `CardSeat` 包装＋`2 个包`直交席位 | `CardSeat` 命中 `7` 包（上列除 ui-plus）；直交席位 `2` 包；合计 `9` 包＝注册点总数。原值仍成立 |
| `R-2-CL-SURFACE-3` | 卡序表 `9 条`（`git-worktree` 10 至 `prompt-hub` 100）；常量表引用 `27 行、12 个文件、9 包`；`order` 字面量 `1 处` | 表 `9` 条、10→100 不变（表头注释仍写「10 张卡」，属另一处陈述，不在本票范围）；引用 `27` 行 / `12` 文件不变；`order` 字面量 `1` 处不变（`dsh-git-worktree/src/client/index.ts:428`） |
| `R-2-CM-DEP-2` | `dsh-open-in-editor` **缺 2 处**：`src/version.ts`、`tests/version.spec.ts`；「是否须补齐待裁决」 | **该读数已过时**：两文件均在（765 B / 1175 B，checkout 自带）。故整句按现状陈述删除，不搬为现行读数；「待裁决」前提消失 |
| `R-2-CM-SHARE-2` | `slot-contract.ts` `19–354 行`；`css-modules.d.ts` `3 种不同内容` | 行数现为 `16 / 35 / 35 / 35 / 35 / 61`（6 个包，共 217 行）；`css-modules.d.ts` 现 `10` 个文件、`10` 个不同 md5。两处数字均已不成立，形态结论（内容不一致、属登记豁免）不变 |
| `R-2-CM-PKG-3` | `目录子项 0 条`；`根文件子项 72 条`（迁移期未迁入 `locales.ts`、`slot-contract.ts`、`css-modules.d.ts` 与其余根级文件） | 今日各包 `src/client/` 根均只余 `index.ts` → 目录子项 `0`、根文件子项 `0`。原 `72` 条与 `../todo/20261026-规范落地差距.md` 的指代均已不成立，整句删除；`check:repo` 该段通过可作旁证 |

未搬出、原样保留的判据数字（抽样核对，逐条属「删了判定就不成立」）：`插件包七个必备文件`／`六个一级目录`／`五处版本点位`／`两个出口`／`三个动作面`／`五类判据`等条款判据，以及负例命中文案里的 `2 个动作定义`、`order: 70`、`/server`、`misc`、`.hidden`。

## 三、自验（实跑，末行原文）

```
cd ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-cc3168e4
pnpm check:standards        → RC=0
pnpm check:repo             → RC=0
```

末行原文：

```
check:standards通过（20 个族登记）
check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））
```

`wc -l`（改前＝改后，全部改动均为段内替换、未增删行）：

```
      47 docs/standards/2-client-设置卡与面板形态.md
      37 docs/standards/2-common-能力降级.md
     129 docs/standards/2-common-插件包骨架.md
      62 docs/standards/2-common-跨包共享与复制.md
      51 docs/standards/2-common-包间依赖矩阵.md
     326 total
```

`grep -c '实测依据'`（段数不变，只删内容不删段）：

```
docs/standards/2-client-设置卡与面板形态.md 4
docs/standards/2-common-能力降级.md 3
docs/standards/2-common-插件包骨架.md 8
docs/standards/2-common-跨包共享与复制.md 4
docs/standards/2-common-包间依赖矩阵.md 3
```

## 四、边界声明

- 改动只发生在上述 5 个文件的 6 个「实测依据」段内，均为 `edit` 定点替换；未用 `write` 改任何既有文件；未碰 `packages/`、未碰清单外文件、未执行任何 `git` 写操作。
- 条款 ID 行（`## R-2-…-n · 标题`）逐字未动。
- 6 处改动都只删「现状计数 / 构成拆解 / 已过时的现状陈述」，没有改写判据、没有新造口径；16 处合规段一字未动。
