# impl-5.3 回执 · 成本面板测试断言核对

- 任务：5.3（成本面板测试）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 边界遵守：只改 `packages/dsh-cost-panel` 下测试文件（`settings.spec.tsx`、`delete-chain.spec.tsx`）；未改生产代码、未改 `tasks.md`、未建提交。

## 逐项核对表

| 需求 | 既有断言（行为核对） | 本票补齐 | 结论 |
| --- | --- | --- | --- |
| 10.1 草稿期只改界面、不写入实例名 / 限制模式 / 阈值 | `settings.spec.tsx:1975` D1（名称 / 阈值无 `updateInstance`、无宿主 mutate/set）、`:2014` D2b（限制模式切换不 POST） | —（三类字段均已覆盖） | 已有，齐备 |
| 10.2 点击保存一次写入全部草稿改动 | `settings.spec.tsx:1993` D2（名称 + 阈值聚合一次 `updateInstance`）、`:2014` D2b/F1（限制模式保存才 POST） | 新增 `:2036` D2c：名称 + 阈值 + 限制模式同一次保存，`updateInstance` 合并载荷一次、POST limit-mode 一次；保存前零写 | 本票补齐 |
| 10.3 恢复默认只改该字段草稿、不写入 | `settings.spec.tsx:2063` D3（阈值复位只改草稿、保存才写；无写调用）、`config-provider-card.spec.tsx` C7/C12b（卡片复位回调） | 新增 `:2089` D3b：实例名与限制模式复位各只改自身草稿、互不影响，无 `updateInstance`/POST，保存才写默认值 | 本票补齐 |
| 10.4 越界 / 空草稿保留已保存值、提示、不写入 | `settings.spec.tsx:2124` D4（101 / 空串标识非法、保存禁用且点击零写、恢复默认可点）、W4 | 新增 `:2158` D4b：非法草稿保存被拒后卸载重挂仍显示已保存阈值 33，零写 | 本票补齐 |
| 10.5 离开页面未保存草稿失效、重进显示已保存值 | `settings.spec.tsx:2184` D5（卸载重挂恢复名称与阈值） | 扩展 D5：补限制模式草稿同样失效、重进回到已保存档位且零 POST | 本票补齐 |
| 10.6 写入失败保留草稿并显示失败原因 | `settings.spec.tsx:2209` D6（阈值失败保留草稿 + `role=alert` 原因码 + 可重试）、S3（改名失败）、F2（限制模式失败不取新结论） | —（三类写入均覆盖） | 已有，齐备 |
| 11.1 提示行在实例列表之后、新增按钮之前，含原因码与关闭 | `delete-chain.spec.tsx:572` D7（卡片后 / 新增按钮前、`role=alert`、关闭钮）、D3（`write-failed` 原因码）、D5（「关闭」文案与点击） | 强化 D7：断言提示行父节点即实例列表、列表直接子节点顺序恰为 `[两张实例卡, 提示行, 新增按钮]` | 本票补齐 |
| 11.2 提示显示期间不自动消失、点关闭才消失 | `delete-chain.spec.tsx:598` D5（推进 60s 仍为 1、点关闭归 0） | — | 已有，齐备 |
| 11.3 随后删除成功时不显示该提示 | `delete-chain.spec.tsx` D1 / D2 / D6（成功删除时提示行零渲染） | 新增 `:643` D8：失败提示出现后再删同实例成功，提示行归零、条目与落盘同步移除 | 本票补齐 |

## RED → GREEN

- RED：not-applicable。本票为测试核对补齐，需求 10 / 11 的行为已由 5.1 / 5.2 实现且既有断言通过；边界禁止改生产代码，未制造缺失行为，新增断言直接 GREEN。
- GREEN：聚焦两文件 `79 passed`（`tests/client/components/settings/settings.spec.tsx` 71、`delete-chain.spec.tsx` 8）；全包 `83 files / 1865 tests passed`。

## 改动

| 文件 | 改动 |
| --- | --- |
| `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` | 新增 D2c / D3b / D4b；扩展 D5 覆盖限制模式离开失效 |
| `packages/dsh-cost-panel/tests/client/components/settings/delete-chain.spec.tsx` | D7 增补列表父节点与直接子节点顺序断言；新增 11.3 D8 |

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel exec vitest run tests/client/components/settings/settings.spec.tsx tests/client/components/settings/delete-chain.spec.tsx --maxWorkers=1` | 0 | 2 files / 79 tests passed | 聚焦输出见下 |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 83 files / 1865 tests passed | `task-back/test-5.3.log` |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 通过 | `task-back/typecheck-5.3.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | 通过（731 文件） | `task-back/oxfmt-check-5.3.log` |
| `node scripts/check-repo.mjs` | 0 | check:repo 通过（扫描 25 段 / 9 包） | `task-back/gate-5.3.log` |

## 需求与设计核对

- 需求 10.1–10.6：草稿期零写、保存聚合、三类字段复位、非法草稿保留已保存值与提示、离开失效、失败保留草稿与原因码均有行为断言。
- 需求 11.1–11.3：提示行精确 DOM 位次、原因码与关闭钮、无 TTL 手动关闭、失败后删除成功清除提示均有行为断言。
- 设计核对：`design.md` 的 `Requirements Traceability`（10.1–10.6、11.1–11.3）、`System Flows`（实例草稿保存流）、`Components and Interfaces → 包内`（成本面板实例卡）、`Error Handling`（草稿越界 / 保存失败）、`Testing Strategy → 包级单测`。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 5.3
- TASK_BRIEF: 核对并补齐成本面板需求 10.1–10.6 与 11.1–11.3 的行为断言（未改生产代码）
- FILES_CHANGED: packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx, packages/dsh-cost-panel/tests/client/components/settings/delete-chain.spec.tsx, .kiro/specs/20261214-config-page-design-alignment/task-back/impl-5.3.md
- REQUIREMENTS_CHECKED: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 11.1, 11.2, 11.3
- DESIGN_CHECKED: Requirements Traceability 10.1–11.3 / System Flows 实例草稿保存流 / Components and Interfaces 包内成本面板实例卡 / Error Handling / Testing Strategy 包级单测
- RED_PHASE_OUTPUT: not-applicable（5.1/5.2 已实现，本票仅补核对断言，边界禁止改生产代码无法制造失败；新增断言直接 GREEN）
- TESTS_RUN: focused 2 files/79 passed；pnpm -C packages/dsh-cost-panel test 83 files/1865 passed；typecheck RC=0；oxfmt --check RC=0；check-repo RC=0
- CONCERNS:
- BLOCKER:
- BLOCKER_REMEDIATION:
- MISSING:
- EVIDENCE: .kiro/specs/20261214-config-page-design-alignment/task-back/impl-5.3.md, test-5.3.log, typecheck-5.3.log, oxfmt-check-5.3.log, gate-5.3.log
