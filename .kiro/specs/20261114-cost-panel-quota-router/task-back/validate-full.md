# 特性级校验：20261114-cost-panel-quota-router

RC=0 ｜ 失败清单=无 ｜ 末行退出码=0

## 一、机械结果

| 检查 | 结果 | 证据 |
| --- | --- | --- |
| 全量门禁 `pnpm check:all` | **PASS**（9 项全绿：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build） | `task-back/verify-full-r5.log`（末次；r1–r4 为整改中间证据） |
| 包级 test | **PASS**，71 文件 / 1806 例 | 同上 |
| TBD/TODO/FIXME | CLEAN | 各任务评审 grep + `check:standards` |
| 硬编码密钥 | CLEAN（仅测试负例夹具） | 各任务评审 grep |
| 运行时冒烟 `pnpm smoke` | **MANUAL_REQUIRED**：RC=1，`未找到 dsh CLI（ENOENT）` | `task-back/smoke.log` |

冒烟失败原因是本机未安装 dsh CLI（本仓插件要求 `dsh >=0.1.5-rc.1`），不是本包构建或加载缺陷。

## 二、需求覆盖

**40/40 完全覆盖**（需求 1.1–8.4 逐条有实现位与测试位）。

- 矩阵：`task-back/validate-dimensions.md`（首轮）与 `validate-dimensions-r2.md`（5.3 转覆盖）
- 首轮唯一缺口需求 5.3（界面侧无刷新重读）已修：`route-panel.tsx` 订阅 store 快照作为重读节拍、卡壳「立即刷新」后提升 `routeEpoch`；用例 R10 / F3 断言重读次数与行状态更新。

## 三、跨任务集成

六条共享契约逐项对齐：

| 契约 | 结论 |
| --- | --- |
| route-config 五写入口 ↔ 端点调用 | OK |
| route-store 投影 ↔ 工具出参 ↔ `GET /route` | OK（同一白名单真源） |
| evaluateRoute 四字段 ↔ 界面六值文案 | OK（六值逐字对应） |
| `onRound` ↔ 结论重算 | OK（定时与手动刷新汇入 `tick`） |
| client route-api ↔ 端点路径/信封/请求体 | OK（含 `tier` 三值白名单） |
| 全局档位口径 | OK（`flat` 与 `/state` 同口径，已按裁定统一） |

## 四、设计对齐

- 9 组组件在代码中均有落点。
- 曾漂移的 4 处已同步：`File Structure Plan`、`onRound` 外溢触点、实例卡画法（卡壳承接 / 卡纯 props）、失败时配置口径。
- 判定表已补 `disabled` 与 `flat × 时段声明` 两处口径。
- 依赖方向无新增违规（唯一向上 import 经 blame 为既有）。

## 五、边界审计

**WITHIN**。唯一外溢 `src/behaviors/balance-scheduler.ts`（`onRound` 接线，+18 行）已在 `design.md` 登记为唯一外溢触点（可选回调、缺省 no-op、抛错吞掉）。

## 六、用户裁定的规格口径（2026-11-19）

| 项 | 裁定 |
| --- | --- |
| T-02 全局档位 | 对齐 `/state`，无法判定峰谷时落 `flat` |
| T-04 失败语义 | 收窄为：400 / 409 / 落盘失败保持原值；判定或覆盖阶段抛错不回滚，按已写入值返回 500 |
| T-05 不可用档 | 按 design：`no-credentials` / `unsupported` / `error` / `disabled` 一律判「额度状态缺失」；需求 3.3 收紧为「明确报告可用」 |
| T-09 行内编辑 | 需求 4.3 改行为层措辞，界面不设编辑入口 |
| T-13 枚举 | design 补 `disabled`（含判定表行） |
| T-16 阈值措辞 | 需求 3.2 改「剩余额度低于其下限」 |
| B3 flat 时段 | `flat` 时忽略时段声明，条目照常参与路由 |

## 七、剩余非阻塞项

- **T-11**：需求 5.4 只覆盖「顺序不变」场景，跨刷新重排无用例（`key=index` 变异在该场景不可观测）。
- **T-12**：`tests/client/i18n/route-locales.spec.ts` 内嵌 design 文案清单快照，与 design 同文本构成双真源（当前两侧 25 键逐条相等，无漂移）。
- **T-15**：设置卡挂载期两次 `GET /route`，F3 用例写死调用次数，读取面一改即连带红。

## 八、完成断言（任务 5.2）

- 用例：`FEATURE_GO`（本 feature 可交付）
- 新鲜证据：本文件对应的末次门禁为 `verify-full-r5.log`，产生于全部代码改动的最后一次提交之前；改动清单与 `git status` 一致，无未验证增量。
- 要件逐项：全量套件 **满足**；运行时冒烟 **缺失**（dsh CLI 未安装）；需求覆盖 **满足**；跨任务集成 **满足**；设计对齐 **满足**。
- **结论：`MANUAL_VERIFY_REQUIRED`** —— 唯一缺件是运行时启动冒烟。装上 `dsh >=0.1.5-rc.1` 后重跑 `pnpm smoke`，通过即可转 `GO`。不得以「测试通过」代替该要件。

## 九、DECISION

**`MANUAL_VERIFY_REQUIRED`**

- 代码、测试、文档、类型、构建五项全绿，需求 40/40 覆盖，边界与设计对齐无阻断项。
- 阻断转 GO 的唯一要件：运行时启动冒烟（环境缺 dsh CLI）。
- 缺件补齐方式：在装有 dsh CLI 的环境执行 `pnpm smoke`，RC=0 即转 GO。
