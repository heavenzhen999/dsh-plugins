# 9.1 · 全量套件与覆盖矩阵

**RC=1（8/9 ok）**；失败项：`check:repo`（1 处，既有基线）。末行退出码：`1`（`pnpm check:all` 的 `[ELIFECYCLE] Command failed with exit code 1`）。
证据文件：`.kiro/specs/20261207-figma-two-level/task-back/logs/T10-check-all.log`（10 号票定稿代码上的全量输出，本文件所有读数取自这一份，未另跑）。

## 1 九项逐项

| 项                | 结果            | 证据                                                                                                      |
| ----------------- | --------------- | --------------------------------------------------------------------------------------------------------- |
| `lint`            | ok              | 无输出即无违规                                                                                            |
| `fmt:check`       | ok              | `All matched files use the correct format.`（715 files）                                                  |
| `check:repo`      | **FAIL · 1 处** | 见 §2                                                                                                     |
| `check:standards` | ok              | `19 个族登记、143 条条款、31 条规则登记 / 31 条启用`                                                      |
| `check:gate`      | ok              | `9 个步骤`                                                                                                |
| `check:git`       | ok              | `最近提交「test(20261207-figma-two-level): T08 真实宿主实测两级页落位」`                                  |
| `typecheck`       | ok              | 全仓 `tsc` 零错（T07 承接的 29 错已归零）                                                                 |
| `test`            | ok              | 见日志 `=== test ===` 段（各包 vitest 全过；其中 figma 包 18 文件 / 448 用例、shared 21 文件 / 259 用例） |
| `build`           | ok              | 全包 `Build complete` / `Done`                                                                            |

## 2 `check:repo` 的 1 处

| #   | 落点                                          | 违规                                                   | 判定                                                     |
| --- | --------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------- |
| 1   | `packages/dsh-figma-mcp/src/shared/config.ts` | `R-1-CM-RT-14`：版本常量只允许从 `src/version.ts` 导出 | **既有基线红点**（master `25cda692` 上同红），与本期无关 |

规则的 `config` 段按「模块根须有 `Config` 的值再导出」判（`R-1-HS-CFG-1`）。10 号票之前配置面被整体删掉，这条判据必红；作者裁定配置面保留为**空面**（空 schema + 模块根原样再导出）之后，该段归零，`check:repo` 只剩上面那条与本期无关的基线。`docs/todo/20261026-规范落地差距.md` §14 已按此结论关闭（条款与判据未动）。

## 3 需求覆盖矩阵（42/42）

| 需求 | 实现位                                                                                                       | 测试位                                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1  | 包页零节点：`packages/dsh-figma-mcp/src/client/components/settings/register.ts` 不注册 bundle 槽                        | `tests/client/components/settings/register.spec.ts`「整包槽 plugins.bundle.config 零条」；实测 manual-T08 #1/#3                                                              |
| 1.2  | 同上                                                                                                         | 同上；实测 #1（`[data-plugin-config]`=0）                                                                                                                         |
| 1.3  | 宿主 `PluginManagerPage`（只读消费）                                                                         | 实测 #3 → #4（组件行进入二级页）                                                                                                                                  |
| 1.4  | `figma-mcp-component-page.tsx` 不绘制页头                                                                    | `figma-mcp-settings-card.spec.tsx`「段序恰为 verify → status…」                                                                                                   |
| 1.5  | `src/client/index.ts` 的 `inject` 收为 `['locale','slots']`                                                  | `register.spec.ts`「行槽恰一条…」；实测 #4                                                                                                                        |
| 1.6  | 无 `enabled` 键：`i18n/index.ts` 删 `enabledLabel` / `enabledDesc`                                           | `tests/client/i18n/locales.spec.ts`                                                                                                                               |
| 2.1  | `figma-mcp-component-page.tsx` 三段序                                                                        | 「段序恰为 verify → status（文档序）」+「文档序：verify → status → 说明块」；实测 #6                                                                              |
| 2.2  | 同上（无字段行）                                                                                             | 「无字段行 / 无写盘键 / 无恢复默认 / 无草稿控件」；实测 #5/#7                                                                                                     |
| 2.3  | 验证段单按钮                                                                                                 | 「验证段只有一枚主按钮；未点过只有提示句…」                                                                                                                       |
| 2.4  | `disabled={testing}`                                                                                         | 「进行中：按钮禁用 +「测试中…」+ 旧结果清空 + 同一轮不重复探测」；实测 #8                                                                                         |
| 2.5  | 结果区单条                                                                                                   | 「完成（成功）：结果区恰 1 条…」/「完成（失败）：结果区恰 1 条…」；实测 #9/#10                                                                                    |
| 2.6  | 说明块渲染                                                                                                   | 「「使用前置」+ 三行前置 + 端口 3055 提示；无段标记、不计段数」                                                                                                   |
| 2.7  | 全键取值                                                                                                     | 「恒等 t 下页内文本全为键名（ASCII）：无硬编码中文」+ `locales.spec.ts` 等键                                                                                      |
| 3.1  | `packages/dsh-plugin-shared/src/client/behaviors/row-config-slot.ts` + `contracts/slot-names.ts`             | `packages/dsh-plugin-shared/tests/client/behaviors/row-config-slot.spec.tsx`「name 为行槽、key 为 `<包名>#<行 id>`、locale 为命名空间，且不带 order」             |
| 3.2  | `register.ts` 只调 `registerRowConfigPage`                                                                   | `register.spec.ts`「整包槽零条」；实测 #4（`[data-plugin-config]`=1）                                                                                             |
| 3.3  | 去重表 + disposer                                                                                            | 「同 ctx 同 key 两次调用返回同一外层函数…」「调用 disposer 后清掉注册项与去重键…」                                                                                |
| 3.4  | summary / page 两分支                                                                                        | 「summary 只渲染一行摘要」「page 渲染卡，卡只拿 t」                                                                                                               |
| 3.5  | 接收 `form` 不消费                                                                                           | 「宿主注入的 form 存在与缺席同形」                                                                                                                                |
| 3.6  | `ENTRY_ID` 与包名映射一处                                                                                    | 「key 为 `<包名>#<行 id>`」；`tests/client/components/settings/register.spec.ts`                                                                                             |
| 3.7  | 不依赖 `configForms`                                                                                         | 「ctx 只有 slots（无 configForms）时注册仍成功」                                                                                                                  |
| 4.1  | `src/shared/config.ts` 空值面 + `src/behaviors/config.ts` 空 schema `z.object({})` + 包根原样再导出 `Config` | `tests/behaviors/config.spec.ts`（解析 `{}` 得 `{}`）、`tests/tools/index.spec.ts`（包根空 schema）、`tests/shared/protocol.spec.ts`（`CONFIG_DEFAULTS` 为 `{}`） |
| 4.2  | `cordis.patch.yml` 只留 `id` / `name`                                                                        | `tests/bundle-entry-id.spec.ts`（子键 `['id','name']`，`insert.config` 0 命中）；实测 #14                                                                         |
| 4.3  | `src/shared/protocol.ts` 6 字段                                                                              | `tests/shared/protocol.spec.ts`（字段集恰 6、键序）+ `tests/routes/index.spec.ts`「键集恰为 6 个且键序与声明序一致」；实测 #12                                    |
| 4.4  | `src/routes/status.ts` 响应体 = `deps.mountStatus()`                                                         | 「status 逐请求现取挂载快照，不做任何字段覆盖」                                                                                                                   |
| 4.5  | `src/behaviors/mount.ts` 删 enabled 门与指纹                                                                 | `tests/tools/index.spec.ts`「加载即注册…未调用工具前不 spawn」；`grep 'config.enabled\|values.enabled'` 0 命中                                                    |
| 4.6  | 旧字段 0 残留                                                                                                | 三条符号 grep 0 命中（沿革注释除外）+ `protocol.spec.ts`                                                                                                          |
| 4.7  | `apply(ctx)` 单参                                                                                            | 「apply 只收 ctx 一个参数（无 config 入参）」                                                                                                                     |
| 5.1  | `src/index.ts` 恒注册 5 工具与技能                                                                           | 「加载即注册 5 个工具与审批钩子…」「技能注册不再以配置字段为门」                                                                                                  |
| 5.2  | `mount.status()` 只读、未挂载回 `unmounted`                                                                  | 「figma_status 只读：未挂载时回 unmounted 的 6 字段快照，零 spawn」；实测 #12                                                                                     |
| 5.3  | `ensureMounted()` 并发合并                                                                                   | 「首个需要桥的工具调用触发懒挂载，且只 spawn 一次」「并发两个需要桥的调用合并为一次挂载」                                                                         |
| 5.4  | `routes/test.ts` 走 mount 的 `probe`                                                                         | 「test 走挂载面的 probe（恰一次）」                                                                                                                               |
| 5.5  | 行关不加载                                                                                                   | 同 1.5（宿主生命周期，本包不模拟）                                                                                                                                |
| 5.6  | 挂载失败不抛、原因落状态面                                                                                   | `tests/behaviors/mount.spec.ts`（失败不抛 / 四态区分）+ `routes/index.spec.ts`「status 的 lastError 如实转发，且四态原样返回」                                    |
| 5.7  | `dispose` 释放客户端                                                                                         | 「effect 的 disposer 一次收拢三条清理：路由 + 工具 + 桥」+ `mount.spec.ts` dispose 段                                                                             |
| 6.1  | 点 + 徽章 + 说明句                                                                                           | 「四档各有渲染分支：行 / 点 / 徽章同档取色…」                                                                                                                     |
| 6.2  | `stateOf` + 四档表                                                                                           | 同上 +「灰档三支：读数缺失 / 闭集外 / 缺 state 都落「状态未知」，不造第五档」                                                                                     |
| 6.3  | 每档一键、徽章无标点、说明句含动作                                                                           | `i18n/index.ts` + `locales.spec.ts`（键面与 zh/en 等键）                                                                                                          |
| 6.4  | 徽章取「已连接 / 桥已启动 / 依赖未安装 / 状态未知」                                                          | 同上（四档逐字断言）；实测 #11（灰档实际渲染「状态未知」）                                                                                                        |
| 6.5  | 打开即拉一次，失败落灰不抛                                                                                   | 「挂载读 1 次…」+「重拉失败落灰档不抛错（fail-open）」；实测 #13                                                                                                  |
| 6.6  | 只由在飞与读数决定、结果不回填、完成后重拉                                                                   | 「测试在飞：状态段回落灰档「测试中」…」「测试结果不回填状态段」「挂载读 1 次，点测试后 +1（总 2 次）」；实测 #9/#11/#13                                           |
| 6.7  | 灰档两支说明句                                                                                               | `i18n/index.ts` 的 `statusNotMounted*` / `statusUnknown*` + `locales.spec.ts`                                                                                     |
| 6.8  | 黄档不由替身伪造                                                                                             | 替身下四档逐档断言（见 6.1/6.2）；真机黄档读数归 E-04/E-07，本 spec 未伪造（实测 #12 落 `unmounted`，非黄档）                                                     |

未满足项：**0**。

## 4 UI 覆盖矩阵核对

| 屏      | 状态                 | 需求覆盖 | 实现落点                                | 实测                                      |
| ------- | -------------------- | -------- | --------------------------------------- | ----------------------------------------- |
| `SC-01` | 默认                 | 1、3     | 宿主绘制（本包零节点）                  | manual-T08 #1（`[data-plugin-config]`=0） |
| `SC-20` | 默认                 | 2、3、6  | `figma-mcp-component-page.tsx` 三档渲染 | #4/#5/#6/#11                              |
| `SC-20` | 加载中（测试进行中） | 2、6     | `disabled={testing}` + 灰档「测试中」   | #8                                        |
| `SC-20` | 错误（测试失败）     | 2        | 结果行失败态                            | #10                                       |

- 需求 1 / 2 / 3 / 6 均有矩阵行覆盖，无缺口。
- 矩阵内 ID 全在 `ui-design.md` 的屏清单（`SC-01` / `SC-20`）内，无清单外 ID。
- `ui-design.md` 声明的「不覆盖」项（像素比对、加载中/空/无权限的包页态）本 spec 未越界断言。

## 5 跨任务一致性核对

| 同一契约                                                                                  | 实现                                                                                                   | 测试                                                                                      | 文档                                                                                    | 一致                    |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------- |
| 行槽 key = `<包名>#<行 id>`（`@heavenzhen999/dsh-figma-mcp#heavenzhen999-dsh-figma-mcp`） | `shared/row-config-slot.ts` 拼 `packageName#rowId`；`figma/register.ts` 传 `PACKAGE_NAME` + `ENTRY_ID` | shared「key 为 `<包名>#<行 id>`」、figma 的 `register.spec.ts`「key = <包名>#<行 id>」    | `design.md` 行槽段、`tasks.md` Implementation Notes（`rowId` 须与 patch `id` 逐字一致） | 是                      |
| 快照 6 字段与键序                                                                         | `src/shared/protocol.ts`                                                                               | `protocol.spec.ts`、`routes/index.spec.ts`、`mount.spec.ts`、`tool-registry.spec.ts` 四处 | `design.md` Data Models 段                                                              | 是（实测 #12 逐键一致） |
| 状态四档                                                                                  | `stateOf` + 组件页四档表                                                                               | 「四档各有渲染分支」「灰档三支」                                                          | `design.md` 四档表、`ui-design.md` SC-20                                                | 是                      |
| 「测试结果不回填状态段」                                                                  | 组件页只写 `bridgeStatus`                                                                              | `figma-mcp-settings-card.spec.tsx` 两条                                                   | `requirements.md` 6.6                                                                   | 是                      |

## 6 设计端到端对齐（`design.md` → 代码）

| design 组件 / 契约        | 落点                                                                                                                                     | 存在 |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 行槽注册器 + 槽名常量     | `packages/dsh-plugin-shared/src/client/behaviors/row-config-slot.ts`、`contracts/slot-names.ts`                                          | 是   |
| 组件页（三段 + 四档）     | `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-component-page.tsx`                                                                | 是   |
| 取数面（唯一 `fetch` 点） | `src/client/components/settings/card-api.ts`                                                                                                        | 是   |
| 懒挂载 / 探测 / 状态      | `src/behaviors/mount.ts`（`ensureMounted` / `probe` / `status` / `dispose`）                                                             | 是   |
| 路由面                    | `src/routes/status.ts`、`src/routes/test.ts`、`src/routes/shared/route-face.ts`                                                          | 是   |
| 组合根                    | `src/index.ts`（`apply(ctx)` 无 config）                                                                                                 | 是   |
| 配置面清空（空面保留）    | `src/shared/config.ts`（空值面）、`src/behaviors/config.ts`（空 schema）、`src/index.ts`（原样再导出）、`cordis.patch.yml`（只 id/name） | 是   |
| 工具面只读短路            | `src/tools/shared/tool-runtime.ts` 的 `statusResult` 纯读 `deps.status()`                                                                | 是   |

## 7 未核过项

`task-back/manual-T08.md` 无「未核过」条目：14 条读数全部取得（两条硬读数：包页 0 / 组件页 1），且在 10 号票恢复空配置面之后的复跑里同值——空 schema 未让宿主在一级包详情页派生出任何节点。宿主环境偏离（隔离 `DSH_HOME` + 端口 3082）已在 manual-T08.md 记录并说明等价性。

## 8 结论

**GO**（`FEATURE_GO` 判定的依据见 9.2）。`check:repo` 的唯一红点是既有基线 `R-1-CM-RT-14`，与本期无关；原先由「配置面整体删除」触发的 `R-1-HS-CFG-1` 已随 10 号票恢复空面而归零，`docs/todo/20261026-规范落地差距.md` §14 关闭，无范围外待办留到发布批次。
