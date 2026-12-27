---
STATUS: READY_FOR_REVIEW
TASK: 18.1 补齐五家凭据发现目标
RC: 0
EVIDENCE: task-back/impl-18.1.md
---

## 变更摘要

- `src/behaviors/harness-providers.ts`：`PANEL_DISCOVERY_ROUTES` 补齐五家——`command-code` / `open-design` 指向 `llm-pi-ai.providers.<同名键>`，DeepSeek 两条目标（官方直连在前、`llm-deepseek` 根回落）保持按序；表注释就地改写，删掉「command-code / open-design 恒为空数组」旧口径。
- `tests/behaviors/harness-providers.spec.ts`：旧「路由表」三行断言就地换成逐家钉住（DeepSeek 两条按序、其余四家各一条、表键与 `PANEL_PROVIDERS` 逐一对应），新增 DeepSeek 按序短路、Command Code 移出/移回、Open Design 同名键三例。
- `tests/behaviors/config-providers-migration.spec.ts`：越界点（已获控制器裁决）——「无发现来源的两项为空数组」断言与失效注释就地改为五家一律有目标，用例标题同步。
- 评审整改（唯一 Important）：该用例首个循环上方的「按有没有 DSH 路由发现来源分两组」失效注释就地改写为平实陈述（第一个循环断言五家迁移引用名非空且合法、第二个循环断言五家发现目标表均非空、五家均有来源故不再分组）；断言与标题未动。
- 未新增发现来源（仍 settings 服务为主、配置文件回落），未动凭据解析链（18.3）、实例投影与路由（18.4）与 client。

## 证据明细

- `RC`：本轮整改后 `test` `RC=0`（`Test Files 63 passed`、`Tests 1428 passed`）、`typecheck` `RC=0`（`tsc --noEmit` 无输出）。
- 历史 `RC`：RED `RC=1`（`Tests 3 failed | 1425 passed`）；GREEN 首跑与终态复跑均 `RC=0`；开工前基线 `RC=0`（1425 全绿）。
- 失败条数：RED 3 条（逐家钉住、Command Code 移出/移回、Open Design），均由新契约未实现引起；GREEN、终态与本轮整改后均 0 条。
- 落盘日志：
  - `/tmp/impl-18.1-test.log` — 票面测试命令（本轮整改后）。
  - `/tmp/impl-18.1-tc.log` — 票面 typecheck 命令（本轮整改后）。
  - `/tmp/impl-18.1-red.log` — RED 失败输出（`expected null to be 'OPEN_DESIGN_API_KEY'` 等 3 例）。
  - `/tmp/impl-18.1-green.log` — GREEN 首跑。
  - `/tmp/impl-18.1-baseline.log` — 开工前基线，用于归因。
- 占位符扫描：三个改动文件中 `TBD` / `TODO` / `FIXME` 零命中。
- 「摘开关」口径：本票改动无数 feature flag 门控（表内容直接生效，无开关可摘），以「GREEN 后无代码改动复跑仍绿」充当该步。
