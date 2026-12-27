# 需求文档

## 引言

本仓三层规范体系已落地（`docs/standards/` 19 份主题、门禁 `pnpm check:all` 8 步），但「跨包共用面」这个判定族上仍有三处标准与实作不符。三处都不靠人读发现——它们各自有已落地的判定器，实测读数如下（本 worktree 全量跑 `node scripts/check-repo.mjs slots locales imports`）：

| 判定段 | 条款 | 处数 | 分布 |
| --- | --- | --- | --- |
| `slots` | `R-1-CL-SLOT-1` | 3 | `dsh-git-worktree/src/client/index.ts`、`dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx`、`dsh-open-in-editor/src/client/components/menu/register.ts` |
| `locales` | `R-1-CL-I18N-1` | 2 | `dsh-git-worktree/src/client/locales.ts`（`NS='dsh-git-worktree'`）、`dsh-open-in-editor/src/client/locales.ts`（`NS='open-in-editor'`） |
| `imports` | `R-1-CM-TYPE-6` | 2（该段总读数 40） | `dsh-plugin-shared/src/client/settings-card-shell.tsx`（2 处） |

> `imports` 段的读数必须按**两个判定族**分开读：段读数 40 = `R-1-CM-TYPE-6` 3 处（本 feature 的判定面）+ `R-1-CM-TYPE-4` 37 处（`spec-standard-types` 的第七类判定面，本 feature 不认领）。因此本 feature 的 `imports` 读数一律写作「`R-1-CM-TYPE-6` 3 → 0」，不写作「`imports` 段 3 → 0」。

三处的共同点不是「写错了」，而是**真源缺位**：`R-1-CL-SLOT-1` 要求的槽名常量表只覆盖本仓自有的 3 个槽名，上游官方槽名没有任何登记处；`R-1-CL-I18N-1` 要求的「一个包一个命名空间」在两个包上被拆成两份常量（一份给 locale、一份给设置表单），靠着两份手工 lockstep 才让设置卡可用；`R-1-CM-TYPE-6` 要求的两半区隔离被三处相对 import 直接穿过，构建期纯度门只管 `@deepseek-ai/*` 值导入、管不到包内半区。

本 feature 的判定面是 `slots` 段、`locales` 段与 `imports` 段中 `R-1-CM-TYPE-6` 这一族的读数归零，付带两条边界承诺：共享包出口面不变（`R-2-CM-SHARE-3` 仍只有 `.` 与 `./client`），槽的语义与注册时机不变。

## 边界上下文

- **范围内**：`packages/dsh-plugin-shared/src/client/**` 的槽名常量表与其出口、十个插件包的 `NS` 取值与包内命名空间引用、`client`↔`host` 越界的消除（含越界所需的常量下沉）、上述三处改动的 `docs/limits/<pkg>.md` 后果登记、共享包的钉值 spec 与 README 使用方清单。
- **范围外**：槽的语义与注册时机（`kind` / `scope` / `id` / `order`、apply 内汇合、disposer 归属）；共享包的出口划分（不新增第三个出口）；`slot-contract.ts` 与 `css-modules.d.ts` 的多包镜像形态统一（`R-2-CM-SHARE-2` 已登记为豁免）；`scripts/check-*.mjs` 的判定逻辑与 `docs/standards/**` 的条款文本；`历史计划归档`（冻结历史）。
- **相邻期望**：上游 `spec-standard-types` 先落地——越界修复会产生新的 import 与 `typeof` 类型实参，类型写法需已统一到「加新类型不再触发逃逸」的状态；上游 `spec-standard-structure` 会 `git mv` 文件，本 feature 的全部改动落在其**终态路径**上。本 feature 是 roadmap 的末位 spec，下游无依赖方，但它是唯一改 `dsh-plugin-shared` 导出面的 spec——改动一旦落地，全部消费包都要重跑 `typecheck` 与 `test`。

## 需求

### 需求 1：槽名常量表成为唯一来源，官方槽与自有槽同等登记

**目标：** 作为写槽注册点的作者，我希望所有槽名（含上游官方槽）都从同一个共享常量表取值，以便槽改名时只改一处，且包内不再出现第二份槽名字面量或包内别名。

#### 验收标准

1. 当本 feature 完成后运行 `pnpm check:repo` 的 `slots` 段时，`R-1-CL-SLOT-1` 应当零命中（改造前 3 处 / 3 个文件）。
2. 共享包应当导出一张覆盖本仓全部注册点的槽名常量表，**本仓自持常量的 3 条**（`settings.plugin.item` / `heaven.plugins.settings.item` / `settings.plugins.tab`，其中前两条与第三条的槽**声明者**是上游官方包、字面量真源仍收在本仓常量表里）与上游官方另有 6 条（`conversation.session.header.utilities` / `conversation.session.header.actions` / `conversation.view` / `conversation.chat.node` / `sidebar.footer.action` / `sidebar.workspaces.row-menu`）同等登记，每条都是具名常量且值为槽名原文。
3. 当某个包需要用到某槽名时，该包 `src/**` 应当只经共享常量引用它，不得自持字面量，也不得为它另起包内别名常量。
4. 在槽名出现在类型位置（如渲染 props 的类型实参）的情况下，该处应当以「引用共享常量所得的字面量类型」表达同一槽名，不得回写字面量。
5. 当共享包新增槽名常量时，应当同批提供逐条断言常量值的钉值 spec，任一条取值被改动即失败。
6. 在 `declare module` 的模块合并键的位置上，系统应当保留字面量（该座位由 `R-1-CL-SLOT-6` 管辖），不得改造成常量表达式，该处的字面量也不计入需求 1.1 的判定。
7. 当本 feature 完成后，`node scripts/check-repo.mjs slots` 应当零命中，且该段的判定逻辑一字未改。

### 需求 2：每个包的 `NS` 等于其 profile 条目 id

**目标：** 作为配设置卡与文案的作者，我希望一个包只有一个命名空间常量，以便 `configForms.get()`、`locale.register()` 与槽的 `locale` 座位不可能各拿一个键。

#### 验收标准

1. 当本 feature 完成后运行 `pnpm check:repo` 的 `locales` 段时，`R-1-CL-I18N-1` 应当零命中（改造前 2 处）。
2. 全部十个插件包的 `src/client/locales.ts` 的 `NS` 取值形态应当统一为 `heavenzhen999-dsh-<短名>`，且与该包 `cordis.patch.yml` 的条目 `id` 逐字相同。
3. 当某包**在同一半区内**另持一份「条目 id」常量供设置表单取值时，该常量应当被删除，取用点改为同一个 `NS`。
   **唯一的跨半区豁免**是 `host` 半区那一份：`client` 与 `host` 按 `R-1-CM-TYPE-6` 不得互相 import，故 `host` 侧的设置命名空间只能与 `client` 侧的 `NS` 各持一份**同值**常量，本条只要求其取值逐字相同，由 `R-1-CL-I18N-1` 的判定器兜住。`client` 半区内部出现的第二份同值常量**不属于**该豁免（同一半区可以直接复用 `NS`），必须删除。
4. 当 `NS` 取值改变时，该包内所有以命名空间原文为键的类型级座位（如文案命名空间的声明合并键）应当同批改成新值，不得出现「运行期读新键、类型面留旧键」的错配。
5. 当本 feature 完成后，任一插件包 `cordis.patch.yml` 的条目 `id` 应当一字不变。
6. 在某个包以本地字面量镜像另一个包的命名空间的情况下，系统应当保持镜像值与对方的 `NS` 同值，并把注释里的真源指针指向对方承载 `NS` 的文件。
7. 当某个包删掉**同半区内**的第二份命名空间常量后，该包的 `src/client/**` 对命名空间的引用应当只剩 `NS` 一处定义（含槽注册 meta 的 `locale` 座位与文案命名空间的声明合并键）；跨半区的同值镜像按第 3 条的豁免处理，不在本条的判定面内。

### 需求 3：命名空间与共享面改动的后果可追溯

**目标：** 作为运维者与升级用户，我希望每一处「改了会静默坏掉」的接缝都在限制文档里写明后果取值，以便故障发生时能直接从文档定位原因。

#### 验收标准

1. 当 `NS` 取值发生改变时，对应包的 `docs/limits/<pkg>.md` 应当登记一条「命名空间与条目 id 必须同值」的限制，后果取值为**静默失效**：两值分离时设置表单取不到 scope，设置卡按 fail-open 早退而**不报错**。
2. 如果用户从仍使用旧自定命名空间的更早版本直接升级，那么该条限制应当写明旧命名空间下的配置不再被读取、回落 schema 默认值（后果**静默失效**），并明确它不是本次改动引入的新后果。
3. 当共享包的槽名常量表新增条目时，`docs/limits/plugin-shared.md` 应当登记「上游槽改名或删槽 → 全部消费包对应入口静默消失」这一后果。
4. 当本 feature 完成后，被改动文档里的后果表述应当与实现的真实行为一致，不得出现「文档写静默失效、实现却在该路径抛错」的冲突。

### 需求 4：`client` 半区零 `host` 越界

**目标：** 作为在浏览器半区工作的人，我希望 `client` 只经共享包入口或 `src/shared/**` 取共用逻辑，以便「恰好同进程」不再是正确性的前提。

#### 验收标准

1. 当本 feature 完成后运行 `pnpm check:repo` 的 `imports` 段时，`R-1-CM-TYPE-6` 应当零命中（改造前 3 处 / 2 个文件）。该段由本 feature 与 `spec-standard-types` 共同归零：它归 `TYPE-4`（37 → 1）、本 feature 归 `TYPE-6`（3 → 0），段读数因此从 40 降到 1——那 1 处是 `spec-standard-types` 需求 8.4 登记的 `.mjs` 构建脚本导入例外，不属本 feature。
2. 当 `client` 半区确实需要 `host` 半区已有的**纯函数**时，系统应当让 `client` 经共享包**入口**取值；不得把纯函数搬进 `src/shared/**`（该目录按 `R-2-CM-PKG-1` 只放两侧共用的类型与常量）。
3. 当 `client` 与 `host` 都需要同一个**常量**时，系统应当把该常量下沉到本包 `src/shared/**`，并让两侧都从该文件取值，不得任一侧继续持有副本。
4. 当常量完成下沉后，原承载文件应当不再定义该常量（改为取值），且该包的对外导出面不因此改变。
5. 当本 feature 完成后，全仓 `src/client/**` 对 `../host/` 的相对 import 计数应当为 0，`src/host/**` 对 `../client/` 的相对 import 计数应当为 0。
6. 当某处越界无法用第 2、3 条的两条路径消除时，该处应当停下并报告，不得为此改写 `R-2-CM-PKG-1` 的语义或新增共享包出口。

### 需求 5：出口面与门禁判据不走样

**目标：** 作为评审者，我希望这次清理不让任何契约面变宽或变窄，以便下游按旧契约写的代码与文档继续成立。

#### 验收标准

1. 当本 feature 完成后，`dsh-plugin-shared` 的 `exports` 键集合应当仍恰为 `{ ".", "./client" }`；host 面不得出现 `react` 与 `@deepseek-ai/*` 值导入，也不得 re-export `./client/**`。
2. 当共享包新增一个导出时，同一批改动应当同时给出使用方清单与对应 spec，且清单与导入扫描结果一致。
3. 系统不得修改 `scripts/check-*.mjs` 的任何判定逻辑，不得改动 `docs/standards/**` 的条款文本，也不得为本 feature 登记新的豁免。
4. 当本 feature 完成后运行 `node scripts/check-repo.mjs slots locales imports` 时，`slots` 与 `locales` 两段应当零命中，`imports` 段的 `R-1-CM-TYPE-6` 应当零命中；`imports` 段整体不要求零（那 1 处 `R-1-CM-TYPE-4` 例外归 `spec-standard-types`）。`check:repo` 其余段的读数不得因本 feature 上升。
5. 在某个槽名常量同时被类型位置与注册点引用的情况下，系统应当保持两侧引用同一个常量（不得为类型位置再造一个同值常量）。

### 需求 6：不改变槽语义、注册时机与用户可见行为

**目标：** 作为插件使用者，我希望这次清理不改变任何可见行为，以便升级后卡片、入口与文案与升级前完全一致。

#### 验收标准

1. 系统不得改变任何槽的 `kind` / `scope` / `id` / `order`，也不得改变注册时机（仍由 apply 汇合调用、disposer 由 `ctx.effect` 持有并返回）。
2. 当本 feature 完成后，各包设置卡的注册位置、卡片顺序与聚合 Tab 的席位协商判据应当与改造前一致，设置卡面在视觉与交互上无差异。
3. 如果某处改动会使某个包出现新的运行时分支或新的降级路径，那么该处应当回滚，不得夹带。
4. 当本 feature 完成后，每个被改动包的 `pnpm -C packages/<pkg> test` 应当退出码 0，且用例数与基线相比不减少。
5. 系统不得为达成读数归零而删除既有断言、跳过用例或放宽断言内容；钉值断言的期望值随常量取值同步更新属于允许的同步，不属于放宽。
6. 本 feature 会改写若干模块头注（共享包常量表的头注、消费点注释），故收尾应当核一次注释面非回归：`pnpm lint` 的 `dsh(no-plan-coordinate)` 与 `dsh(no-change-history)` 计数应当与本 spec 开工值相同（不上升）；这两族的归零由上游 `spec-standard-comments` 负责，本 spec 只保证不把它们改坏。
