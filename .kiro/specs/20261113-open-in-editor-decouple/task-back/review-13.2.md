---
STATUS: DONE
TASK: 13.2
RC: 0
EVIDENCE: task-back/verify-completion.md
---

## 评审摘要

- 第 2 轮复评：上轮两项 Important 均已就地闭环，且经独立复核（不采信自报）逐条命中。
- ① 三处同源用例按实际分布重挂：`open-in-app-menu.spec.tsx:777` / `service-face.spec.tsx:631` / `workspace-menu.spec.tsx:1446`，三个行号均正对各自的 `it(` 行与用例名；原「service-face 两条」表述已删，无残留。
- ② `- GAPS:` 现为三项，`②` 合并 `design.md:773` 真机 34 项与 `:774` 真图标（5 核 3），`③` 为需求 3.6 跨会话——与正文清单 ①②③④ 覆盖一致，无漏项。
- ③ 行号校正核实：`tests/routes/index.spec.ts:156` = `it('组合本面三条动作路由，顺序即注册顺序')`；`src/routes/index.ts:32` = `makeRoutes` 声明、`:35` `makeEditorsRoute` / `:36` 注释 / `:37` `makeIconsRoute` / `:38` `makeOpenEditorRoute`，与文中「`:36` 为注释行」自洽。
- ④ `design.md:775` 豁免有实据：`design.md:60-68` 的 Revalidation Triggers 第 68 行已含「图标提取的平台覆盖变化 → limits 的已知功能缺口…同步改写」，`docs/limits/open-in-editor.md:35` 有缺口条目，`validate-full.md:75-78`「已闭环记录」记录了 18:10:52 补入——豁免成立，不构成缺件。
- 结论未漂移：仍 `MANUAL_VERIFY_REQUIRED`，五要件判定与首轮一致（套件/需求覆盖/跨任务集成 PASS，冒烟缺件，设计对齐部分）。
- 新鲜度仍成立且未重跑合理：`git status --porcelain -uall` 仅 `M verify-completion.md` + `?? impl-13.2.md` / `?? review-13.2.md`，代码零改动，`git diff --stat` 只有该文档；按「无代码改动不重跑」正确。
- 残留下 2 项 FYI（不阻断）：第 31 行「工作区空」仍是写文件前的自指状态；第 40 行「全文即」仍少列 smoke 日志 2 行。

## 证据明细

### 1. 要点 4 一线证据（上轮 Important ①）
- `packages/dsh-open-in-editor/tests/client/components/menu/open-in-app-menu.spec.tsx:777` — `it('行集合、默认态与图标地址 == 共用计算点（工作区行与服务面读同一份输出）')` ✔
- `packages/dsh-open-in-editor/tests/client/components/menu/service-face.spec.tsx:631` — `it('会话头菜单与服务面：行集合、默认态与图标面与共用计算逐项相同（12.7 跨面一致性）')` ✔
- `packages/dsh-open-in-editor/tests/client/components/menu/workspace-menu.spec.tsx:1446` — `it('编辑器行 id / 默认态 / 图标地址 == 共用计算点（会话头与服务面读同一份输出）')` ✔
- 三处行号 = 三份 `953fd207` 新增 diff 的三条 `it(`，与第 42 行「新增三条、每面一条」逐字相符；`rg '共用计算点'` 在 service-face 仅命中注释 `:578`，已不再被误引。

### 2. GAPS 行与正文一致性（上轮 Important ②）
- 第 19 行 GAPS：① 冒烟 ENOENT（RC=1）；② `design.md:773` 真机 34 项 + `:774` 真图标（5 核 3）；③ 需求 3.6 跨会话（平台 `ctx.config`，包内只验 round-trip）。
- 正文「未满足 / 待核清单」第 58-61 行 ①②③④：冒烟 / 773 / 774 / 3.6 —— 四项与 GAPS 三项一一映射（GAPS ② 合并两条），无「正文有、GAPS 无」的缺口。

### 3. 行号校正核实（上轮 Suggestion ③）
- `tests/routes/index.spec.ts:156` 实为 `it(` 行（原写 157）。
- `src/routes/index.ts` 逐行：32 `export function makeRoutes`、33 `return {`、34 `routes: [`、35 `makeEditorsRoute(...)`、36 `// 图标服务缺省由路由自建...`（注释）、37 `makeIconsRoute(...)`、38 `makeOpenEditorRoute(...)` —— 与文中「`:35 / :37 / :38` 注册 3 条、`:32` 声明行、`:36` 注释行」完全相符。

### 4. design.md:775 豁免依据（上轮 REMEDIATION ④）
- `design.md:60` `### Revalidation Triggers`，`:68` = 「图标提取的平台覆盖变化（日后补 Windows / Linux 实装）→ limits 的「已知功能缺口」与 client 兜底口径需同步改写」。
- `docs/limits/open-in-editor.md:35` = 「图标提取只在 macOS 实现…本期不实现这两端的提取（已知缺口…）」。
- `validate-full.md:75-78`「已闭环记录」：初版 18:10:19 缺该条，控制器 18:10:52 补入——与第 76 行表述一致。

### 5. 新鲜度与范围
- `git status --porcelain -uall`：`M verify-completion.md`、`?? impl-13.2.md`、`?? review-13.2.md`；`git diff --stat` 仅 `verify-completion.md | 79 +++--`。代码 / 测试 / `src` 零改动 → 未重跑符合 `kiro-heaven-custom`「新鲜」判据。
- 第 11 行追溯说明仍在，正文无与首轮结论并存的段落；结论字段与末行 RC=0 未变。

### 6. 未采信的自报项
- 自报「`design.md:775` 补豁免说明」「`GAPS` 补第三项」「三处重挂」均以上述实测复核取代自报；未发现新引入的错误引用或结论漂移。
