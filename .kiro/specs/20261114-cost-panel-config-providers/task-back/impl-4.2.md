---
STATUS: READY_FOR_REVIEW
TASK: 4.2 新增文案键（整改轮）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-4.2.log
---

## 变更摘要

- 本轮补齐 2 键，总数 24 → 26：`instanceRefreshing`「刷新中」（`states.html:107` 的 `.quota-when` 状态位，界面元素）、`instanceCount`「{count} 个实例」（`settings.html:111` 的 `.panel-head .count` 计数模板，en `{count} instances`）。
- `instanceNoProviders` **保留**：出处已核实为 `add-instance.html:96` 的 notes 区指定「说明行写「尚未在模型中配置任何 provider」」——设计台明确把该句指定为候选为空时说明行的内容，是界面落点的规格，不是随手引用；新增专门用例断言这条指代关系存在（而非断言文案随便出现过）。
- 测试新增 5 例（33 例全部）：模板键走 `TEMPLATE_CASES` 单独对账——先断言 `zh`/`en` 都含 `{count}`，再用既有 `fill()` 按设计台实参 `4` 插值，断言渲染结果「4 个实例」逐字出现在设计台；只断言模板串存在或只断言插值成功都不算通过。`instanceNoProviders` 出处用例读 `add-instance.html` 断言「说明行写「<该文案>」」。
- 沿用上轮成果：24 键 zh/en 逐字与设计台一致、`KEY.description` 换为设置卡描述原文、D1 键集合逐项相等、D2 `KEY` 与字典互覆；未触碰任何组件、`src/shared/**`、behaviors、routes、tools，未改 tasks.md，未提交。

## 证据明细

见同目录 `impl-4.2.log`：五条验收命令 RC 全 0（42 文件 / 1175 例）；RED 阶段本批新用例先红（4 failed / 29 passed）；三条变异实测——A `instanceCount` 改成「{count} 个实例卡」→ 插值用例红；B `instanceRefreshing` 改成「载入中」→ D3 用例红；C `instanceCount` 去掉占位符写死「4 个实例」→「不含占位符」用例红。三次变异后 `cmp` 校验文件已原样还原。

上轮已存证据仍有效：en 删键 TC=2（TS1360）、en 加 KEY 不存在的键 TC=2（TS2353）、zh 改字 D3 红。

D3 对账源：`readFileSync` 读设计台六屏 HTML（`settings` / `add-instance` / `credential` / `sidebar` / `states` / `detail`），剥 `<style>`/`<script>` 与标签后拼成 haystack；先断言 haystack >1000 字符、每屏 >50，防读错路径导致恒真。
