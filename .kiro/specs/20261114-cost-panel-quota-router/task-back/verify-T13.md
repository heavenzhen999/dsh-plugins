---
STATUS: DONE
SCOPE: T13
RC: 0
EVIDENCE: task-back/impl-T13.log
---

## 变更摘要
- 任务 1.3 通过。`src/behaviors/harness-providers.ts` 补 `(provider, model)` 候选：来源为 `agent-default-model.{provider,model}` 与 `subagent-model-selection.allowedModels[].{provider,model}` 两处，按 provider 归组、去重键 `provider\0model`，输出只含 `{provider, model}` 两个字符串。
- 既有 route / panel 字段语义不变，只增 `models`；有 `Object.keys(...) = ['activePanels','activeRoutes','models']` 用例把「只增一个字段」钉死。
- 「空集而非 undefined」由三处来源各自钉住（无分组输入、`undefined` 输入、有 provider 无模型），并用 `PANEL_PROVIDERS` 固定序保证确定性。
- typecheck RC=0；全量 62 文件 / 1424 通过（独立评审者自跑，代码此后未改，复用）。
- 评审 APPROVED。`models` 落子类型 `HarnessDiscovery` 的取舍经评审裁决为**合理且必要**（改基类型会强制改动 15+ 个边界外文件）。
- spec 纠偏：`design.md` 的 `### Modified Files` 补一句「`models` 落子类型，基类型不动」；`tasks.md` 追加 `## Implementation Notes`。

## 证据明细
- typecheck：`pnpm -C packages/dsh-cost-panel typecheck` → RC=0。
- 全量套件：`pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → RC=0，62 files / 1424 passed。
- RED：`impl-T13.log` 报 `13 failed | 33 passed (46)`，`models` 为 undefined、三个新函数未导出。
- 凭据红线：对文件面与服务面序列化后断言不含 `sk-` / `SECRET` / `apiKey` / `OPENCODE_GO_API_KEY`。
- 遗留（非阻塞，已记入 `tasks.md` 的 Implementation Notes）：五家字面量与 `PANEL_PROVIDERS` 双真源；缺跨 provider 同名不合并用例；注释来源名与常量实值混用。
