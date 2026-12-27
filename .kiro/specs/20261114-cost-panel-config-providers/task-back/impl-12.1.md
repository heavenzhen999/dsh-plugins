---
STATUS: READY_FOR_REVIEW
TASK: 12.1
RC: 0
EVIDENCE: task-back/remap-batch2.md
---

## 变更摘要

- 交付 `task-back/remap-batch2.md`：43 个需求 ID 逐条落点表 + 三档缺口清单 + 给 12.2 的待办输入。
- 落点性质：37 项已实现 / 3 项需补实现（1.3、1.5、1.6）/ 2 项需补断言（1.4、4.6）/ 1 项已被本批替代（2.7，5.3 凭据只读裁决）；合计 43。
- 1.1–1.11 与 4.6 的落点全部点名到任务行 + 测试文件行号（3.2 / 3.3 / 5.2 / 6.1 / 6.2 / 6.3 及其断言位）；无一项写「无」以外的模糊指代。
- 只读核对：未改 `requirements.md` / `design.md` / `tasks.md`，未改既有任务条目；6.1 的改写留给 12.2。
- 给 12.2 的核心输入：6.1 条目文本替换 + `add-provider-dialog.spec.tsx:199`（C4）措辞同步。
- **需父控制器裁决**：两条「需补断言」均落在 `tests/behaviors/` 与 `tests/routes/`，在 12.2 的 `_Boundary`（`client/settings`）之外 —— 本报告建议改挂 13 / 16.2，而非扩边界。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 12.1
- TASK_BRIEF: `task-back/remap-batch2.md` 存在，43 个需求 ID 逐条有落点或缺口归类，缺口按「需补实现 / 需补断言 / 已被本批替代」三档归类，且只读核对不改既有任务条目。
- FILES_CHANGED: `task-back/remap-batch2.md`（新建）、`task-back/impl-12.1.md`（本回执）
- REQUIREMENTS_CHECKED: `requirements.md` 全文（需求 1–7 全部 43 条：1.1–1.11、2.1–2.7、3.1–3.3、4.1–4.6、5.1–5.7、6.1–6.4、7.1–7.5）
- DESIGN_CHECKED: `design.md` §System Flows（114–143：新增实例 / 损坏态判定 / 刷新一致性）、§Requirements Traceability（145–155）、§Components（157–183：配置数据、凭据解析、provider 发现与候选面 known/selectable 两层）
- RED_PHASE_OUTPUT: 不适用：非行为类任务
- TESTS_RUN: 自检命令（见证据明细）`RC=0`；requirements ID = 43、表内行 = 43、缺失 0、多余 0、重复 0
- CONCERNS: 两条「需补断言」在 12.2 boundary 外（见变更摘要末条与报告 §3.3）；2.7 无承接票，需裁决是否在需求侧标注替代
- BLOCKER: 无
- MISSING: 无
- EVIDENCE: task-back/remap-batch2.md

## 证据明细

### 自检：43 个 ID 全覆盖（可复跑）

工作目录：`{spec}`（`.kiro/specs/20261114-cost-panel-config-providers`）。命令从 `requirements.md` 的 `### 需求 N：` 标题 + 有序列表项重建 ID 集合，与报告 §1 表首列（`| N.K |`，仅第一节范围内）比对：

```bash
cd .kiro/specs/20261114-cost-panel-config-providers && python3 - <<'PY'
import re
req = open('requirements.md').read().splitlines()
ids, cur, n = [], None, 0
for ln in req:
    m = re.match(r'^### 需求 (\d+)：', ln)
    if m:
        cur, n = int(m.group(1)), 0; continue
    if cur and re.match(r'^\d+\. ', ln):
        n += 1; ids.append(f'{cur}.{n}')
rep = open('task-back/remap-batch2.md').read().splitlines()
s, e = rep.index('## 1. 需求 → 落点表'), rep.index('## 2. 缺口清单')
seen = [m.group(1) for ln in rep[s:e] if (m := re.match(r'^\| (\d+\.\d+) \|', ln))]
dup = sorted({i for i in seen if seen.count(i) > 1})
missing = [i for i in ids if i not in seen]
extra = [i for i in seen if i not in ids]
ok = len(ids) == 43 and len(seen) == 43 and not missing and not extra and not dup
print(f'requirements IDs = {len(ids)} | 表内行 = {len(seen)} | 缺失 = {len(missing)} | 多余 = {len(extra)} | 重复 = {len(dup)}')
print('缺失清单:', missing or '无')
print('多余清单:', extra or '无')
print('重复清单:', dup or '无')
raise SystemExit(0 if ok else 1)
PY
echo "RC=$?"
```

实测输出：

```
requirements IDs = 43 | 表内行 = 43 | 缺失 = 0 | 多余 = 0 | 重复 = 0
缺失清单: 无
多余清单: 无
重复清单: 无
RC=0
```

### 核对所用的包内实况（只读取证，未改源码）

- `rg -n 'providerCandidates' src tests` → 唯一产出点 `src/routes/state.ts:311`（`buildProviderCandidates(active)`），`:77` 直接 `active.activePanels.map(...)`，**无凭据过滤** → 1.3 的「凭据可解析」维需实现（14.1）。
- `rg -c 'providerUnavailable' src tests` → **零命中** → 1.5 完全未实现（14.2 / 15.1 / 15.2）。
- `tests/behaviors/harness-providers.spec.ts:38`「映射三家官方路由，其余不映射」→ 五家映射缺失（13）。
- `src/behaviors/harness-providers.ts:242` `isInstanceBroken` 只判 `activePanels` 成员；`:448` 求交只做映射与去重 → 4.6 前半已同源（3.2 的 E5/E7 已断言），后半无凭据过滤面故无显式断言（14.3 / 16.2）。
- `tests/behaviors/scheduler-instances.spec.ts:160`（损坏实例不进队列）→ 4.3 落点确认。
- `tests/client/components/settings/tokens.spec.ts:137` `CONTRAST_FLOOR = 4.5`、`:127` WCAG 公式 → 7.5 为实测断言而非声明式。
