---
STATUS: READY_FOR_REVIEW
TASK: 4.3（回执 T43）工具出参白名单与旧入口残留扫描 · 整改轮
RC: typecheck 0 / test 0（71 files, 1789 passed）/ oxlint 0 / oxfmt --check 0（635 files）/ 扫描脚本 0（75 文件，现行残留 0，已下线语境 3）
EVIDENCE: .kiro/specs/20261114-cost-panel-quota-router/task-back/impl-T43.log
---

## 变更摘要

- 整改 1（Critical）：扫描面纳入 spec 明列的本包文档 `docs/limits/cost-panel.md`（仓库级 `file`，包根上溯两级收集）；未改前该文件第 42 行确被扫成现行残留（RED + 注入复现双向证）。
- 整改 2：该文件第 42 行的现在时落点由 `src/tools/opencode-go-quota.ts`（已删）改为 `src/tools/cost-route-pick.ts`；只改这一处措辞。
- 整改 3：`RETIRED_MARKERS` 去掉 `不再` / `历史` 与裸 `下线`，收紧为 `已下线|下线说明|下线口径|下架|已删除|已移除|取代|retired|deprecated|removed`；新增 `isRetiredContext`＝「同句成立，跨行须 ±2 行内且中间不隔空行（同段）」，取代「±2 行内出现任意标记词即免责」。
- 整改 3 反向自证：`（无下线标记）`、`// 该分支不再使用`、`// 历史遗留注释` 三种旁白一律判现行残留；另加「隔空行的已下线措辞不放行相邻残留」。
- 整改 4：守护从 `retired.length > 0` 升级为逐文件钉规则 id——README 必须仍剩 `tool:opencode_go_quota` + `fn:evaluateOpencodeGoQuota` 两处，limits 必须仍剩 `tool:opencode_go_quota` 一处。
- 整改 5：三项门禁与扫描脚本重跑全绿；`## 观察项` 中「limits 属包外、另有归属任务」的旧口径已删除（不再两套口径并存）。
- 未动 `src`/`client`/`routes`/版本号/tasks.md；未提交。白名单侧（需求 6.4）本轮无改动，原注入自证结论仍成立。

## 证据明细

### 1. 整改 1 — 扫描面纳入 limits 文档（先红后绿）

| 步骤 | 做法 | 结果 |
| ---- | ---- | ---- |
| RED（用例） | 新增「本 feature 改动面里的 limits 文档也在扫描面内」与「docs/limits 里的现行语境旧名会被扫出（临时树 `packages/<pkg>/` + `docs/limits/`）」 | 未改引擎时 2 红（`collectTargets` 无该项）；日志 RED 段 |
| GREEN（引擎） | `collectTargets` 追加 `join(root, '..', '..', 'docs/limits/cost-panel.md')`，`file` 记仓库相对路径；临时树内不存在则自然跳过 | 该 2 例转绿，18/18 |
| 注入自证（真仓） | 把第 42 行暂改回 `src/tools/opencode-go-quota.ts` → 跑脚本 | `RC=1`、`[现行残留] docs/limits/cost-panel.md:42 (path:opencode-go-quota)`、`现行残留合计 1 条`；还原后 `RC=0` |

口径落点：`residual-scan.ts` 模块头「范围」一节改述为「`src/**` + 包根三处 + spec 明列进本 feature 改动面的 `docs/limits/cost-panel.md`」；排除项只剩「仓库其余部分（`.kiro/specs/**`、`历史计划归档`、其它包文档）」。

### 2. 整改 2 — 第 42 行现行时口径

- 原文：`工具面现落在 src/tools/session-usage.ts / src/tools/opencode-go-quota.ts / src/tools/index.ts`（该文件已删，句式为现在时）。
- 改为：`工具面现落在 src/tools/session-usage.ts / src/tools/cost-route-pick.ts / src/tools/index.ts`。
- 只动该句的三个文件名之一；同段「旧的单文件工具注册面已不存在」等沿革表述未改（新旧不并存）。逐行 diff 见 `impl-T43.log` 第三节。

### 3. 整改 3 — 已下线语境判据收窄（含反向自证）

| 项 | 原判据（被否） | 新判据 |
| ---- | ---- | ---- |
| 词表 | `已下线\|下线\|下架\|取代\|移出\|已删除\|不再\|历史\|retired\|deprecated\|removed` | `已下线\|下线说明\|下线口径\|下架\|已删除\|已移除\|取代\|retired\|deprecated\|removed`（去 `不再`/`历史`/裸 `下线`） |
| 位置 | 命中行 ±2 行内出现标记词即免责 | `isRetiredContext`：同句（同行）成立；跨行只在 ±2 行内**且中间不隔空行**（同段/同列表项）成立 |

反向自证用例（三条旁白 + 一条隔段）：

| 输入 | 断言 | 改前 | 改后 |
| ---- | ---- | ---- | ---- |
| `（无下线标记）` + 下一行 `registerQuotaTool` | 判现行残留 | retired（`下线` 子串命中） | current ✅ |
| `// 该分支不再使用` + 下一行旧名 | 判现行残留 | retired（`不再`） | current ✅ |
| `// 历史遗留注释` + 下一行旧名 | 判现行残留 | retired（`历史`） | current ✅ |
| `**已下线**：…` / 空行 / 旧名 | 判现行残留（隔段不放行） | retired（±2 行窗口命中） | current ✅ |
| `**已下线**：…` + 紧邻下一行旧名 | 判已下线语境（承接待保留） | retired | retired ✅ |

真实命中的同段性复核：README:134 标记词在本行；README:136 是本段软换行续行（与 134 之间无空行）；limits:25 标记词在本行——三处均未被新判据误伤（见第 6 节）。

### 4. 整改 4 —「零命中非靠删说明换来」守护强化

`residual-scan.spec.ts`「零命中不是靠删说明换来的：README 两处 + limits 一处的已下线说明都还在」逐文件钉规则 id：

| 文件 | 期望 `retired` 规则序列 | 含义 |
| ---- | ---- | ---- |
| `README.md` | `['tool:opencode_go_quota', 'fn:evaluateOpencodeGoQuota']` | 「已下线」段里的工具名与具名判定各一处 |
| `docs/limits/cost-panel.md` | `['tool:opencode_go_quota']` | 该文件的已下线条目 |

删掉上述任一处说明（或把标记词换成「不再/历史」等宽词）即红——两条正断言分别封住 README 与 limits 两个文档面。

### 5. 白名单侧（需求 6.4）复核

本轮未改 `cost-route-pick.spec.ts`（白名单断言保持上一轮形态：`DESIGN_VERDICT_FIELDS` 字面量与 `ROUTE_VERDICT_FIELDS` 真源常量双对位、`fieldSetDiff` 报 `missing`/`extra`、`collectKeys` 递归覆盖 `recommended` 子对象、禁用键集含 `headers`/`credential`/`balance` 等）。上一轮两次独立注入（嵌套加 `headers` → 18 例红；`projectRouteVerdict` 加 `balance` → 5 例红）的结论不受本轮改动影响；本轮全量 suite 仍为 0 红。

### 6. 当前命中与语境（`node packages/dsh-cost-panel/tests/tools/residual-scan.ts`，RC=0）

```
扫描文件 75 个（src/** + README.md / cordis.patch.yml / package.json + docs/limits/cost-panel.md；排除 node_modules/lib/dist/tests）
旧工具名命中：现行残留 0 / 已下线语境 3
  [已下线语境] docs/limits/cost-panel.md:25 (tool:opencode_go_quota) …（已下线口径，v0.10.0 起不修）
  [已下线语境] README.md:134 (tool:opencode_go_quota) **已下线**：… 现由 `cost_route_pick` 取代 …
  [已下线语境] README.md:136 (fn:evaluateOpencodeGoQuota) `evaluateOpencodeGoQuota` 与其专属用例均已删除
旧工具名文件：0 条 / provider 字面量等值分支：0 条 / 阈值区 provider 字面量耦合：0 条 / 现行残留合计 0 条
```

三条命中逐条落在明确的下线措辞上：limits:25 本行即「（已下线口径，v0.10.0 起不修）」+「由 `cost_route_pick` 取代并…删除」；README:134 本行以 `**已下线**` 开头；README:136 与其上 134 同段（软换行续行），段首即 `**已下线**`。无一条靠旁白免责。

### 7. 门禁（本轮实测）

| 命令 | RC | 结果 |
| ---- | ---- | ---- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | `tsc --noEmit` 无输出 |
| `pnpm -C packages/dsh-cost-panel test` | 0 | `Test Files 71 passed (71)` / `Tests 1789 passed (1789)`（较上轮 1784 +5 = 本轮新增 5 例） |
| `node packages/dsh-cost-panel/tests/tools/residual-scan.ts` | 0 | 75 文件 / 现行残留 0 / 已下线语境 3 |
| `pnpm exec oxlint packages/dsh-cost-panel/tests/tools/` | 0 | 0 warnings / 0 errors |
| `pnpm exec oxfmt --check packages scripts` | 0 | 635 文件格式一致 |

### 8. 观察项（不在本任务判定面，未改动）

| 位置 | 内容 | 判定 |
| ---- | ---- | ---- |
| `src/behaviors/credentials.ts:479` | `if (providerId === 'open-design') return amrOnly(deps)` | 凭据面按家的合法特例，非「单 provider 专属阈值设置组」（需求 7.2 指界面），已在扫描面外并用例钉住；无需处置 |
| 扫描形状（沿用上轮建议，未扩） | `switch (provider) { case 'opencode-go': }`、`list.includes('opencode-go')` 两种写死形状不在等值正则内 | 当前全 `src/**` 手检无此形状（非现行缺口）；若后续出现需扩正则 |
| `pnpm exec oxfmt --check docs/limits/cost-panel.md` | 该文件表格对齐在 HEAD 上已不合 oxfmt（`fmt:check` 脚本只跑 `packages scripts`，不含 `docs/`） | 属仓库既有状态，非本票引入；为避免无关格式 diff 未重排 |

### 9. 边界声明

改动仅 `packages/dsh-cost-panel/tests/tools/**`（`residual-scan.ts`、`residual-scan.spec.ts` 新增；`cost-route-pick.spec.ts` 为上一轮改动，本轮未动）与 `docs/limits/cost-panel.md`（本 feature 文档面，仅第 42 行一处措辞），外加本回执与日志。`src/**`、`client/`、`routes/`、版本号、`tasks.md` 零改动，未执行 git 提交。
