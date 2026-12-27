# 4.4 注入验证记录

> 判定方式：在真实仓库写入最小改动（新建探针文件、或改一行注释、或删一个节）→ 跑该条款的单项门禁 → 抄消息段（不含工具行首前缀与位置列）→ 恢复 → 复跑零命中。
> 恢复一律用改前副本 `cp` 回写（本轮工作区已有未提交改动，`git checkout --` 会把本轮补的注释一并撤掉，实跑中出现过一次，已改用副本回写并复核），新建文件用 `rm`。
> 全部命令的原始输出见 `impl-4.4.log`（不入库）。

## 1 逐条注入表

| # | 条款 | 注入对象（真实路径） | 注入形态 | 观察到的消息段（逐字） | RC | 恢复后复跑 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `R-1-CM-DOC-1` | `packages/dsh-cost-panel/src/behaviors/config.ts` | 文件首行加 `// v0.3.0 已摘除：旧实现` | `dsh(no-change-history): 注释写了变更史，改为只描述当前形态（R-1-CM-DOC-1）` | 1 | RC=0 |
| 2 | `R-1-CM-DOC-2`（注释面） | 同上 | 文件首行加 `// 见（模块 01 §3.1）` | `dsh(no-plan-coordinate): 文本引用了计划期坐标，改为直接写清当前规则（R-1-CM-DOC-2）` | 1 | RC=0 |
| 3 | `R-1-CM-DOC-2`（测试标题面） | `packages/dsh-cost-panel/tests/shared/route.spec.ts` | 插入 `describe('x（00 §3.1）', () => {})` | 同 #2 消息（字符串字面量面） | 1 | RC=0 |
| 4 | `R-1-CM-DOC-2`（文档面） | `packages/dsh-cost-panel/README.md` | 末尾加 `见 00 §3.3。` | `R-1-CM-DOC-2: 计划期坐标：见 00 §3.3。` | 1 | RC=0 |
| 5 | `R-1-CM-DOC-3` | `packages/dsh-cost-panel/src/behaviors/doc3-probe.ts`（新建） | 只有 `export const probeValue = 1`，无首部注释 | `R-1-CM-DOC-3: 模块首部缺 JSDoc 块（文件顶部、任何代码之前）` | 1 | 删除探针后 RC=0 |
| 6 | `R-1-CM-DOC-4` | `packages/dsh-cost-panel/src/behaviors/usage/rollup.ts` | 删掉 `Rollup` 上方那行 TSDoc | `R-1-CM-DOC-4: 导出符号 Rollup 上方缺 TSDoc` | 1 | 副本回写后 RC=0 |
| 7 | `R-1-CM-DOC-5` | `packages/dsh-cost-panel/README.md` | 删掉 `## 其他` 整节 | `R-1-CM-DOC-5: 缺「## 其他」节` | 1 | RC=0 |
| 8 | `R-1-CM-DOC-6` | `packages/dsh-cost-panel/src/behaviors/config.ts` | 文件首行加 `// 样例见 ~/Workspaces/x.ts` | `R-1-CM-DOC-6: 注释引用了机器绝对路径：~/Workspaces/x.ts` | 1 | RC=0 |
| 9 | `R-1-CM-DOC-7` | `packages/dsh-cost-panel/src/behaviors/doc7-probe.ts`（新建） | 首行写 `// TODO: 优化` | `R-1-CM-DOC-7: TODO 未带归属短名`（同文件另报一条 DOC-3，首部缺失） | 1 | 删除探针后 RC=0 |
| 10 | `R-1-CM-DOC-8`（命令块面） | `packages/dsh-cost-panel/README.md` | 删掉某个 `sh` 块首行的 `# 仓库根` | `R-1-CM-DOC-8: sh 代码块首行未声明工作目录` | 1 | RC=0 |
| 11 | `R-1-CM-DOC-8`（裸路径面） | 同上 | 末尾加 `包内限制见 docs/limits/cost-panel.md。`（不在反引号、不是链接） | `R-1-CM-DOC-8: 裸路径引用：docs/limits/cost-panel.md` | 1 | RC=0 |
| 12 | `R-1-CM-DOC-8`（死链面） | 同上 | 末尾加 `[死链示例](docs/limits/not-exist.md)` | `R-1-CM-DOC-8: 死链：docs/limits/not-exist.md` | 1 | RC=0 |
| 13 | `R-1-CM-DOC-6`（存在性半边） | `packages/dsh-cost-panel/src/behaviors/credentials.ts` | 文件末尾加 `// 注入演练：见 src/behaviors/__nope__.ts` | `R-1-CM-DOC-6: 注释引用了不存在的路径：src/behaviors/__nope__.ts`（第 519 行） | 1 | 副本回写后 RC=0（`cmp` 与改前逐字节一致） |
| 14 | `R-1-CM-DOC-7`（空括号） | 同上 | 文件末尾加 `// TODO(): 空括号注入` | `R-1-CM-DOC-7: TODO 未带归属短名`（第 519 行） | 1 | 副本回写后 RC=0（`cmp` 逐字节一致） |
| 15 | `R-1-CM-DOC-6`（`/opt/` 族） | 同上 | 文件末尾加 `// 见 /opt/tool/bin/editor` | `R-1-CM-DOC-6: 注释引用了机器绝对路径：/opt/tool/bin/editor`（第 520 行） | 1 | 副本回写后 RC=0（`cmp` 逐字节一致） |

15 次注入全部「注入即红、恢复即零命中」，`node scripts/check-repo.mjs docs` 的退出码在恢复后均为 0（#13 另以全量 `pnpm check:repo` 复跑，恢复后同样 RC=0）。

## 2 新增判据的判别力自证（逐条「注入 → 报本条编号 → 恢复 → 零命中」）

| 条款 | 判据分支 | 成对负例 | 结论 |
| --- | --- | --- | --- |
| `R-1-CM-DOC-3` | 首部块缺失 / 缺「一句定位」/ 缺 `@module` / `@module` 取值不符 | #5 报首部缺失；`status-frame.ts` 补 `@module` 前报「缺 @module 标签」 | 有判别力 |
| `R-1-CM-DOC-4` | 导出声明上方无 TSDoc / TSDoc 只有标签 | #6 报缺 TSDoc；`settings-model.ts` 的 `numberField` 原为 `@param` / `@returns` 独占，报「TSDoc 没有说明句」。面宽另以探针实证：`export let probeLet` 不报、同位置改 `export const probeConst` 报（判据已收窄到条款列举的五形态） | 有判别力（两分支各有实测） |
| `R-1-CM-DOC-6` | 注释内机器绝对路径 / 锚点起头的仓内路径存在性 | #8 报出绝对路径原文；#13 报出不存在路径与行号；#15 报出 `/opt/` 族。跳过面同批实证：`UP packages/x/y.ts`（宿主仓引用）、`src/.../x.ts`（省略写法）、`shared/config.ts`（无锚点相对写法）三种在注入同一条注释里均不报 | 两面各有实测 |
| `R-1-CM-DOC-7` | 注释内裸 `TODO` | #9 报出；#14 报 `TODO()` 空括号；带归属的 `TODO(<短名>):` 不报（判据按 `TODO` 后是否紧跟**非空**括号组判） | 有判别力（三种形态各有实测） |
| `R-1-CM-DOC-8` | 命令块首行 / 裸路径 / 死链 | #10 / #11 / #12 三形态各报一次 | 三集合各有实测 |

## 3 未能落地 / 残余不可判的判定面（实测与理由）

| 条款 | 原句 | 为什么判不了 | 实测存量面 |
| --- | --- | --- | --- |
| `R-1-CM-DOC-6` | 「注释里引用的仓内路径必须真实存在」「引用不存在的文件…均视为违规」 | 判据只覆盖**锚点起头 token**（`src/` / `tests/` / `packages/` / `docs/` / `scripts/` / `.kiro/` 起头），裸文件名（不带任何锚点）与无锚点相对写法不在判定面。残余四条：① 跨包短名标记（`NOTIF src/behaviors/x.ts` 一类）仍按**当前包根**解析；② `<pkg>/src/...` 模板写法无法解析；③ 行号不判（`:132-134` 类改错不报）；④ 只判注释面、只判「文件存在」，不判「指向的是不是语义上那个文件」。条款正文宽于判据面的差距只登记、待裁决 | HEAD 基线：注释内路径 token 584 处 / 落锚点 241 处 / 不可解析 50 处、20 个不同路径（其中 `tests/*.spec.ts(x)` 一族 7 处 / 5 个路径）；整改后工作区 553 / 207 / 0（复现命令见 `impl-4.4.md` §3） |
| `R-1-CM-DOC-3` | 「面取 `client` / `tools` / `commands` / `routes` / `behaviors` / `shared`」「两处例外」 | 未含「直接位于 `src/` 下的根文件」：10 个包的 `src/version.ts` 写 `@module <包名>/version`（无面段），判据按同一派生式判，条款只给了 `src/index.ts` 一处例外。差异已登记、待裁决（`inventory.md` DOC-3 行） | 10 个包 × 1 处（判据与实作一致，条款未列） |
| `R-1-CM-DOC-8` | 「文档之间的引用一律写成 markdown 链接，禁止裸路径文本」 | `docs/**` 的负例复验段会逐字引述门禁消息（如 `版本常量只允许从 src/version.ts 导出`），消息里的路径与「裸路径引用」同形，机械不可分 | 包 README 面：0 处（判据落在这里）；`docs/**` 面：实际命中 4 处全是引述消息的段落，判据不接入该面 |

按「>100 处先停下报数量与分布」的口径，上表 DOC-8 一处未在本任务内整改，只登记缺口；DOC-6 的**锚点起头 token** 存量已清掉（HEAD 50 处 / 20 个路径 → 工作区 0），表内保留的是它的残余不可判面与条款面差距；DOC-3 的差异已登记、待裁决。
