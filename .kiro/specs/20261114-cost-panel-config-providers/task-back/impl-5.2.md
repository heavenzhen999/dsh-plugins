---
STATUS: READY_FOR_REVIEW
TASK: 5.2 实例卡展示与行内编辑
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-5.2.log
---

## 变更摘要

1. **F1 改名框可访问名**：`aria-label` 由误用的 `KEY.instanceThreshold`（阈值）改为新增的 `KEY.instanceName`（zh「实例名」/ en「Instance name」），两侧字典 + `instances-locales.spec.ts` 的 `INSTANCE_KEYS` 同步；C5 补断言（`getByLabelText` 能取到该框、`aria-label` 不含「阈值」）。变异改回阈值键 → **1 红（C5）**。
2. **F2 铅笔标记**：按 `settings.html:120/136/152` 在可编辑名之后补 10×10 铅笔 SVG（`data-head-part="pencil"`），编辑态隐去，hover 转 muted；颜色走既有 `--dcp-idle`（**未新增 token**，故 `tokens.css` 与设计台均未改）。C1 首行序列加入 `pencil`，新增 C4b。变异删掉整块 → **3 红（C1 / C4b / C15）**。
3. **F3-a 状态点**：C4 不再只断自证属性 `data-dot-state`，改为值 import css module 断言**真实类名**（已配 = `dot` 且不含 `dotIdle`；未配 = 同时含 `dot` + `dotIdle`）。变异删 `dotIdle` 类 → **1 红（C4）**。
4. **F3-b 唯一取值点**：`readoutText` 独立成模块 `src/client/components/settings/readout.ts`（同文件内 ESM 局部绑定无法被 spyOn 拦截，已用探针实测：同文件 0 次、跨模块 1 次）；新增 C17b 用 `vi.spyOn` 返回哨兵值，断言三格 DOM 文本 = 哨兵、调用恰好 3 次。变异渲染处内联破折号 → **1 红（C17b）**。
5. **F3-c pill 位置**：C15 补首行 `data-head-part` 的**绝对序列** `dot / provider / label / pencil / kind / credential-missing / delete` + 两条相邻关系。变异把 pill 挪到删除之后 → **1 红（C15）**。
6. 其余（两段名、阈值只作用本实例、无保存按钮、凭据入口、删除接线、损坏态归 5.4、裁决 B 的单点占位 + C17 钉值 + limits 条目）保持上一轮已认可状态，未改。
7. 六条验收：TC=0 / TEST=0（44 文件 **1216 例**，评审轮前 1208）/ BUILD=0 / LINT=0 / FMT=0 / REPO=0（18 段 / 9 包）。
8. 三次变异还原逐字节相同（`diff -q` 无差异），还原后 60 passed；未改 `tasks.md`，未提交。

## 证据明细

### 1. 三条 Important 的逐条落地

| 项 | 落点 | 变异转红 |
|---|---|---|
| F1 | `config-provider-card.tsx:229` `aria-label={\`${id} ${t(KEY.instanceName)}\`}`；`i18n/index.ts:131/229/325`；`instances-locales.spec.ts` 的 `INSTANCE_KEYS` | 改回 `instanceThreshold` → `MUT_F1_RC=1`，**1 failed（C5）** |
| F2 | `config-provider-card.tsx:255-272` 铅笔 `<span data-head-part="pencil">` + 同款 SVG；`module.css` 的 `.pencil` / `.instanceCard:hover .pencil` | 删掉整块 → `MUT_F2_RC=1`，**3 failed（C1 / C4b / C15）** |
| F3-a | `config-provider-card.tsx` 状态点 `className`；`config-provider-card.spec.tsx` C4 | 去掉 `dotIdle` 分支 → `MUT_A_RC=1`，**1 failed（C4）** |
| F3-b | 新模块 `src/client/components/settings/readout.ts`；C17b | 渲染处内联 `t(KEY.panelUnavailable)` → `MUT_B_RC=1`，**1 failed（C17b）** |
| F3-c | C15 绝对序列断言 | pill 移到删除之后 → `MUT_C_RC=1`，**1 failed（C15）** |

**F3-b 为什么必须独立模块**：先用探针实测过 —— 同文件内 `vi.spyOn(模组,'f')` 拦截不到组件内部的局部绑定调用（calls=0），跨模块命名空间调用才能拦（calls=1）。故把单点函数移到 `readout.ts`，`import { readoutText } from './readout.ts'`，C17b 才能把「绕过单点」拦下来。

**F2 为什么没动 tokens.css**：设计台的铅笔色（`#C8C8CC`）不在 token 表里，本轮按语义就近取既有 `--dcp-idle`，**未新增 token** —— 新增 token 才需要同步回写设计台；不新增则两侧同源由 `tokens.spec.ts` 原样保持绿。（首版曾在注释里写下该 hex，被 `tokens.spec.ts` 的字面量扫描（扫 `.tsx`）判红，已改为文字描述。）

### 2. 机械门（本回合实跑）

| 项 | 结果 |
|---|---|
| typecheck | RC=0 |
| test | RC=0，`Test Files 44 passed / Tests 1216 passed` |
| build | RC=0 |
| lint | RC=0 |
| fmt:check | RC=0 |
| check:repo | RC=0（18 段 / 9 包） |

### 3. 未改动的部分（上一轮已认可）

- 两段实例名分离（`data-instance-provider` / `data-instance-label`）、改名失焦提交且载荷只含 `label`；
- 阈值只作用本实例（W5 / W10 反向钉「改第二个实例时 id 必须是第二个」）；
- 卡面无保存类按钮（C13 按钮文本精确集合）；
- 凭据入口渲染 + 回调；删除接线到 `api.removeInstance`；
- 裁决 B 的单点占位 + C17 钉值 + `docs/limits/cost-panel.md` 条目；
- 损坏态归 5.4。

### 4. 边界与残留

改动面合计 10 项（6 改 + 4 新）：
`src/client/components/settings/{config-provider-card.tsx(新), readout.ts(新), cost-panel-settings-card.tsx, cost-panel-settings-card.module.css, provider-panel.tsx}`、
`src/client/i18n/index.ts`（仅补 `instanceName` 一键，zh/en 两侧）、
`tests/client/components/settings/{config-provider-card.spec.tsx(新), settings.spec.tsx}`、
`tests/client/i18n/instances-locales.spec.ts`、`docs/limits/cost-panel.md`（上一轮经许可的单条目）。

`panels/**`、`behaviors/**`、`routes/**`、`shared/**`、`tools/**` 零改动；`tasks.md` 的改动为控制器裁决文本（非本票）；未提交。
变异残留：`diff -q` 三份备份逐字节相同；还原后 60 passed。

### 5. 文案与 token

- 新增 `KEY.instanceName`（zh「实例名」/ en「Instance name」），其余文案仍全取 `KEY` 常量，零字面量。
- 色值零新增：铅笔用 `var(--dcp-idle)`，hover 用 `var(--dcp-muted)`；`tokens.spec.ts` 的字面量扫描与同源校验保持绿。
