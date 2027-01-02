---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/verify-4.1.md
---

## 变更摘要

- 只产出验证证据，未改源码 / 测试 / 文档 / `tasks.md`，未重复安装依赖，未 git commit。
- 前提：CSS（2.1）、测试（2.2）、文档（3.1 / 3.2）已提交，相对 1.1 基线有代码改动，本票新鲜重跑两条包级命令（测试 → 类型检查，串行），完整输出落 `/tmp`，只取退出码、失败清单与读数。
- 结论：`RC` 均为 0，失败清单为空；测试 9 文件 / 106 用例全过（基线 105，+1 由 2.2 新增反向断言解释），类型检查无诊断。
- 新增文件：`task-back/verify-4.1.md`（本票证据）、`task-back/impl-4.1.md`（本回执）。

## 证据明细

| 项 | 值 |
| --- | --- |
| test 命令 | `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` |
| test RC | 0 |
| 测试失败条数 | 0（`Test Files 9 passed (9)`、`Tests 106 passed (106)`） |
| typecheck 命令 | `pnpm -C packages/dsh-ui-plus typecheck` |
| typecheck RC | 0（无诊断输出） |
| 与 1.1 基线比对 | 两条 RC 仍为 0；文件数 9 不变；用例 105 → 106（+1，2.2 反向断言）；失败清单为空 |
| 日志路径 | `/tmp/verify-4.1-test.log`、`/tmp/verify-4.1-typecheck.log`（系统临时目录，不入仓） |
| 证据落盘 | `task-back/verify-4.1.md`（首行 RC 与失败清单，末行总退出码） |

## 需求与设计对照

- Requirements 1.7（关闭态回到上游值、不残留）：`styles.spec.ts` 的关闭态 / 卸载用例全通过——`关闭态：enabled: false 不挂激活类名`、`开启 → 关闭：类名被摘掉`、`关闭态：命令式移除与 disposer 叠用幂等（不抛错、不复活）`、`每条规则都以激活类名为作用域（关掉 = 整体失效，不是带开关的裸规则）`。
- Requirements 3.3（上游改名不抛错、不阻断装载）：`smoke.spec.ts` 的入口装载与零注入 / 零注册用例（15 条）全通过；样式表命中失败只使该修正静默失效，不影响装载。
- Design · Testing Strategy：门禁项 `test` 与 `typecheck` 均执行且通过；`pnpm check:all` 按设计「本轮不实施」，未跑。
- Design · Migration Strategy：迁移已按单步完成（2.1–3.2 提交），本票只做门禁复核，不触发回滚动作。

## 边界与偏差

- 票面 `-- --maxWorkers=1` 被 vitest 4.1.12 丢弃（`--` 之后的参数不参与解析，探针见 verify 正文），故票面命令并未真正限制并发；补跑 `pnpm -C packages/dsh-ui-plus exec vitest run --maxWorkers=1` 得同形读数（RC=0、9 文件 / 106 用例），不影响本票结论。后续票如需强制单 CPU，应直接去掉 `--`。
- 未处置日志里的 vitest 提示（`vite-tsconfig-paths` 插件冗余，同基线）：非失败项，不在本任务范围。
