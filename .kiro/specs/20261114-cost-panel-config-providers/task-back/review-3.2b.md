---
VERDICT: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2b.log
---

## 结论摘要

- 三项核实全部成立，上一轮唯一驳因（`label` 回退分支无判别力）已消除。
- 回退确已删除：`src/routes/state.ts:70-79` 中 `label` 直接取 `labels[providerId]`（:77），函数体内无任何 `??`；注释 :71-73 已改为「无缺失分支」，不再声称回落。
- **变异一复现成功**：`label` 改常量串 `'FALLBACK-MUTANT'` → 单文件 RC=1，`2 failed | 6 passed`，红在 E2、E3（与实现者所述一致）。
- **收敛可接受**：删掉 `'command-code'` 的 label → `tests/shared/types.spec.ts` RC=1（`2 failed | 13 passed`），键集断言 :64 与硬断言 :53-54 双重兜住，故 `as` 断言非裸奔，(b) 的 Important 不成立。
- 测试期望已读真源：`expectedCandidates()`（spec :76-81）直接查 `PROVIDER_LABELS[providerId]` 并前置 `toBeDefined` 守卫，不再复制实现的 `labels` 收敛表达式。
- 机械门自跑全绿：TC/TEST(38 files / 953 tests)/BUILD/LINT(0/0)/FMT 均 RC=0。
- 零残留：两文件 md5 与开工前逐字节一致；`git diff --stat HEAD -- packages/dsh-cost-panel/src` = 4 文件 +84/−5，`git status --porcelain -uall` 与开工前逐行相同。
- 唯余一条 Suggestion（不阻塞）：`as Record<...>` 在类型层不设防，防线只在 `tests/shared/types.spec.ts:64`；新增 provider 时须先登记 label 再进 `PANEL_PROVIDERS`。

## 证据明细

### 核查 1 · 回退分支已删除且无残留

- `packages/dsh-cost-panel/src/routes/state.ts:74` 收敛：`const labels: Record<PanelProviderId, string> = PROVIDER_LABELS as Record<PanelProviderId, string>`。
- `:75-78` 映射体只有 `{ providerId, label: labels[providerId] }`，无 `??`、无三元、无 `||`。全文件 `?? ` 命中 5 处，全在 :180/:193/:195/:249/:257，均与 label 无关。
- 注释 :70-73 现文：「收敛为完备类型后 label **无缺失分支**——不可达的回退分支不写（写了只会让变异测试失去判别力）」。全文 `回落/回退/缺失` 命中仅 :73（负向表述）与 :256（实例凭据，无关）。
- `src/shared/protocol.ts:211` 契约同步为「键集完备，恒无回落」。

### 核查 2 · 变异能转红（核心）

| 步骤 | 动作 | 结果 |
| --- | --- | --- |
| 基线 | 未改动源码 | RC=0，`8 passed (8)` |
| 变异一 | `state.ts:77` `label: labels[providerId]` → `label: 'FALLBACK-MUTANT'` | **RC=1**，`2 failed \| 6 passed` |
| 还原 | 字节回写 | md5 `d02cb7d6…1eae7`（= 开工前），RC=0，`8 passed` |

变异一失败清单（渲染成 provider 侧证据，非恒真断言）：

```
× E2 发现有一个 → 长度 1，且逐项等于真源产出
× E3 发现有两个 → 顺序与内容逐项等于真源产出
Tests  2 failed | 6 passed (8)
```

与实现者回执「整改后该变异使 E2/E3 失败（2 failed）」完全一致，独立复现通过。

### 核查 3 · `as Record<PanelProviderId, string>` 是否被真源断言兜住

(a) 实测：注入「删除 `'command-code': 'Command Code'` 一行」后：

| 测试文件 | 结果 |
| --- | --- |
| `tests/shared/types.spec.ts` | **RC=1**，`2 failed \| 13 passed` |
| `tests/routes/state-provider-candidates.spec.ts` | RC=0，`8 passed`（该 fixture 只含 deepseek/opencode-go/openrouter） |

红的两条正是兜底断言：`PROVIDER_LABELS · 品牌显示名 > 两家品牌名照原文登记（不翻译）`（spec :52-55 硬断言 `'command-code'`）与 `每个成员都有显示名，且无多余键`（spec :64 `Object.keys(PROVIDER_LABELS).sort()` 与 `[...PANEL_PROVIDERS].sort()` 逐字相等）。五家 provider 的 label 全部被硬断言钉住（:53-54 两家 + :58-60 三家），键集再钉一次，故「漏登记某家」必然先于运行期被测试门拦下。

结论：兜住。(b) 的 Important 不成立。

同一改动下候选 spec 仍绿不构成缺陷——其 fixture 域不含 `command-code`，兜底责任本就在 `types.spec.ts`，两文件职责不重叠。

**Suggestion（不阻塞）**：`Partial<T> as Record<T, string>` 在类型层不看键集，唯一防线是上述 spec。若将来新增 provider，顺序必须「先补 label、再进 `PANEL_PROVIDERS`」，否则 `pnpm test` 红而 typecheck 不红。可考虑把收敛改成带运行期守卫的取值（当前数据域无缺失，属可选加固）。

### 核查 4 · 测试期望值已改读真源

`tests/routes/state-provider-candidates.spec.ts:76-82`：

```ts
function expectedCandidates(active: HarnessActiveProviders): ProviderCandidate[] {
  return active.activePanels.map((providerId) => {
    const label = PROVIDER_LABELS[providerId]
    expect(label, `PROVIDER_LABELS 缺 ${providerId}`).toBeDefined()
    return { providerId, label: label as string }
  })
}
```

- 期望值来源是 `PROVIDER_LABELS` 这张真源表本身，没有复制实现的 `labels` 收敛变量、没有 `??`、没有硬编码字面记录。
- `expect(...).toBeDefined()` 是对真源完备性的前置守卫，不是对实现的自我确认；配合核查 3 的删键实测，表明该守卫在缺键时不是空转。
- E2/E3（spec :203、:210）都用它，且已在核查 2 中证明对 label 取值有判别力。

### 机械检查（本评审自跑，非采信回执）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| 全量测试 | `pnpm -C packages/dsh-cost-panel test` | RC=0，38 files / 953 tests |
| build | `pnpm -C packages/dsh-cost-panel build` | RC=0 |
| oxlint | `oxlint --config .oxlintrc.json src tests` | RC=0，0 warnings / 0 errors（93 files） |
| oxfmt | `oxfmt --check src tests` | RC=0（98 files） |
| 占位标记 | grep `TBD/TODO/FIXME/HACK/XXX`（三文件） | CLEAN（RC=1 无命中） |

### 落盘与还原证明

- 变异一 md5：`state.ts` 还原后 `d02cb7d630dd4ac04973bfa139b1eae7`，与开工前同。
- 变异二 md5：`types.ts` 还原后 `08d02f666a202356cb35f65962feb078`，与开工前同。
- `git diff --stat HEAD -- packages/dsh-cost-panel/src`：4 文件 +84/−5（`client/behaviors/api.ts` +16、`routes/state.ts` +40、`shared/protocol.ts` +24、`shared/types.ts` +9），与开工前逐字相同。
- `git status --porcelain -uall`：与开工前逐行相同，无新增/遗漏。
- 命令原始输出见 `task-back/review-3.2b.log`。
