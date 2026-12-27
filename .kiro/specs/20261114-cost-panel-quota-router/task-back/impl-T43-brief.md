# Task Brief — 4.3（回执 T43）

**类型**：验证类（不新增产品行为，只新增断言与可重复运行的扫描机制）。

## 目标
1. 白名单用例：`cost_route_pick` 出参**顶层字段集合恰等于**设计四字段（`tier` / `entriesEmpty` / `recommended?` / `skipped`），且不含余额视图原始对象、凭据、请求头、完整响应体；判定用「集合相等」而非「包含」。
2. 残留扫描：包内源码与文档里旧工具名零命中（已下线说明除外）+ 单 provider 专属阈值组的渲染分支零残留；做成随全量 suite 跑的用例 + 可单独跑的脚本，命中须能区分「已下线语境」与「现行残留」。

## 输入
- design.md 402-418（`#### cost_route_pick` 四字段与「不多不少 / 不含 BalanceView、凭据、请求头、完整响应体」）、179-184（Removed Files 两条）。
- requirements.md 66-75（6.4 白名单）、76-85（7.1 旧工具下线、7.5 旧名须标注已下线）。
- 现状：3.4 已删旧工具与两个导出，`TOOL_UNITS` 恰 `session_usage` + `cost_route_pick`；`tests/tools/cost-route-pick.spec.ts` 已有四字段与污染夹具断言，缺独立残留扫描机制。

## 交付面（文件）
- 新增 `packages/dsh-cost-panel/tests/tools/residual-scan.ts`：扫描引擎 + CLI 报告。
- 新增 `packages/dsh-cost-panel/tests/tools/residual-scan.spec.ts`：扫描用例（含分类器自证与注入自证）。
- 改 `packages/dsh-cost-panel/tests/tools/cost-route-pick.spec.ts`：白名单改为差异式集合相等（设计字面量 + 真源常量双对位）+ 禁用键递归扫描 + 判据自证。

## 边界与不做
- 只动 `tests/tools/**`；若需，仅可改**包内文档**的已下线说明表述。不碰 src 行为、client/、routes/、版本号、tasks.md；不提交。
- 扫描发现现行语境残留时不静默改实现，回执照实录。

## 扫描口径（排除规则须写清）
范围 = 包内 `src/**` + 包根 `README.md` / `cordis.patch.yml` / `package.json`。
排除 = `node_modules/` `lib/`（构建产物）/ `dist/` / `tests/`（用例里的旧名是反向断言，纳入会自相污染）；
包外 `docs/limits/**`、`.kiro/specs/**`、`历史计划归档` 不属本包（沿革材料另有归属）。
分类 = 命中行上下各 2 行内出现下线标记（已下线/下线/取代/移出/已删除/不再/历史/retired/deprecated/removed）→ 已下线语境；否则现行残留（必须为零）。

## 验收命令
- `pnpm -C packages/dsh-cost-panel typecheck`
- `pnpm -C packages/dsh-cost-panel test`（全包；`-- <name>` 过滤不生效）
- `node packages/dsh-cost-panel/tests/tools/residual-scan.ts`（扫描报告，退出码 = 现行残留数）
