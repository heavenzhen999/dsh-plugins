---
STATUS: READY_FOR_REVIEW
TASK: T13
RC: 0
EVIDENCE: task-back/impl-T13.log
---

# T13 · 模型候选的发现扩展（需求 1.3）

## 变更摘要

- `src/behaviors/harness-providers.ts`：新增 `HarnessDiscovery = HarnessActiveProviders + models: ModelCandidate[]`；`parseHarnessSettings` 与探针的返回改用它，`activeRoutes` / `activePanels` 的取值与语义一字未动。
- 新增三个读取面：`collectHarnessModels(settings)`（宿主服务面）、`toModelCandidates(pairs)`（别名映射 + 去重 + 面板固定顺序排序）、`groupModelsByProvider(models)`（按 provider 归组，未配置者给 `[]`）。
- 文件面解析扩到 `agent-default-model.model` 与 `subagent-model-selection.allowedModels[].model`：扫描器给列表项打 token（`YamlEntry.item`），同一项内的 `provider` / `model` 才配对，缺一半即丢弃。
- 候选出口只有 provider 键与模型名：面板外通道（如 `deepseek-modlens`）经 `HARNESS_TO_PANEL` 丢弃，不携带任何凭据引用或值。
- 测试：新增 8 个用例（两处来源、去重、面板外丢弃、空集而非 undefined、探针同源、形状不变、半对不成对、凭据红线）；6 处既有全对象断言补 `models` 字段，原两字段的取值断言原样保留。

## 证据明细

**RED（先失败，已落盘）**：`impl-T13.log:1-317`

```
pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/harness-providers.spec.ts --maxWorkers=1
→ Test Files 1 failed (1)
  Tests 13 failed | 33 passed (46)
  → `parseHarnessSettings(...).models` = undefined；`collectHarnessModels` / `toModelCandidates` / `groupModelsByProvider` 未导出
  RC=1（impl-T13.log:317）
```

**GREEN（终验，格式化后重跑）**：`impl-T13.log:503-590`

```
pnpm exec oxfmt --check <两文件>              → OXFMT_RC=0    (impl-T13.log:508)
pnpm -C packages/dsh-cost-panel typecheck     → TYPECHECK_RC=0 (impl-T13.log:512)
pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1
  → Test Files 62 passed (62) / Tests 1424 passed (1424)      RC=0 (impl-T13.log:590)
```

- 38 个既有用例（`parseHarnessSettings` / `probe` / 存在集合）全部保留并通过：`activeRoutes` 与 `activePanels` 的断言值逐字未改，只补了同层的 `models` 字段。

**实现要点（可对照代码）**

- `HarnessDiscovery` 用**子类型**而不是给 `HarnessActiveProviders` 加必填字段：后者的构造点在本模块之外（`src/behaviors/balance-scheduler.ts` 的缺省降级 `{ activeRoutes: [], activePanels: [] }`），加必填字段会把本票的「补一个读取面」变成「改别人的构造点」，越过 `behaviors/harness-providers_` 边界。子类型可赋给基类型，既有 route / panel 消费点类型与行为都不变；`parseHarnessSettings` / 探针的**返回值**仍带 `models`，与 `design.md` 的「发现结果补 `models`」同义。
- 服务面与文件面同源：探针在读到启用路由时，同一份 settings 快照里取候选（`collectHarnessModels(settings)`），避免「路由来自服务、模型来自文件」的错配；两路都不可读时 `models` 为 `[]`。
- 「空集而非未定义」的落点是 `groupModelsByProvider`：键集恒为 `PANEL_PROVIDERS` 全集（`Record<PanelProviderId, ModelCandidate[]>`，字面量初始化，缺一家即类型错误），未配置的 provider 得到空数组；用例 `对没有模型配置的 provider 返回空集而非未定义（分组读取面）` 与 `probe：发现结果同时给出候选；有 provider 无模型配置时该家为空集` 钉住这一差异（`Array.isArray` + 逐家 `toEqual([])`，另有 `collectHarnessModels(undefined)` 与「只有 provider 没有 model」两种空集来源）。
- 排序口径：`PANEL_PROVIDERS` 固定顺序 + 同家内模型名字典序，同一输入恒得同一输出（`toModelCandidates` 内 `sort`，去重键 `provider\0model`）。
- 凭据红线：候选对象只有 `{ provider, model }` 两个字符串；用例对文件面与服务面两种来源分别断言序列化结果不含 `sk-` / `SECRET` / `apiKey` / `apiKeyEnv` 值。

**边界核对**

- 改动文件仅 2 个：`packages/dsh-cost-panel/src/behaviors/harness-providers.ts`（+221/−18）与 `packages/dsh-cost-panel/tests/behaviors/harness-providers.spec.ts`（+141/−5）；`git status --porcelain` 无其它条目。
- 未改 `tasks.md`、未 `git add` / `git commit`；新增行无 `TBD|TODO|FIXME`，无 mock 占位（测试替身是既有风格的 `SettingsReader` 结构体，非 mock 库）。
