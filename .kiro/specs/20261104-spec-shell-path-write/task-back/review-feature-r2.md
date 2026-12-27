---
VERDICT: APPROVED
TASK: feature 级复评（20261104-spec-shell-path-write · B1 整改核实）
RANGE: 开工点 627edf2 → HEAD f8a674b；前历史 backup/pre-rebase-shell-path = f35c82f
---

## 结论

**APPROVED。B1（提交边界被开工前未提交草稿污染）已闭合。**

整改按方案 A 隔离了提交边界：本 spec 的 `packages/**` 文件面回落到 3 个文件，开工前草稿以 carry-in 快照单独成提交（15 个文件），代码树与整改前逐字等价（排除 `.kiro` / `logs` 后 diff 为空）。需求 5.3 / 5.7 的文件面判定因此重新可以成立。

上一轮遗留的 S1（门禁空转）/ N2（同步 throw 未消化）/ N3（五处验收标准缺承载）**不在本次整改范围，状态不变，仍为未闭合非阻塞项**（详见末节）。

## 逐项取证

### 1. 最终代码树与整改前等价 — PASS

`git diff --quiet backup/pre-rebase-shell-path HEAD -- . ':(exclude).kiro' ':(exclude)logs'` → **EQUIV_RC=0**，空 diff。

全树（含 `.kiro`）只有 1 处差异：`.kiro/specs/20261104-spec-shell-path-write/task-back/review-feature.md` **+22 行**，内容即 `f8a674b` 追加的「B1 整改结论」一节。无任何源码 / 测试 / 配置在重排中丢失或被改写。

提交历史（3 个提交，均基于 627edf2）：`7878f4b` chore carry-in → `af33146` feat spec → `f8a674b` docs B1 结论。

### 2. 本 spec 提交的文件面只剩 3 个 — PASS

`git show --numstat --format='' af33146 | grep packages/`（计数 = 3）：

| 文件 | +/- |
|---|---|
| `packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx` | 174 / 32 |
| `packages/dsh-plugin-shared/src/client/index.ts` | 18 / 2 |
| `packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell-path.spec.tsx` | 698 / 0 |

三类越界项均无：CSS / `classes.ts`（`grep -cE 'classes\.ts|module\.css'` = **0**）、6 个消费包（`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-session-notification`）一律 0 文件、既有 `settings-card-shell.spec.tsx`（`grep -c 'settings-card-shell.spec.tsx$'` = **0**）。该提交其余文件全部为 `.kiro/specs/20261104-spec-shell-path-write/**` 下的 spec 产物与 task-back 回执。

### 3. carry-in 边界合理，且为草稿态 — PASS

`git show --numstat --format='' 7878f4b | grep packages/` 计数 = **15**（`dsh-plugin-shared` 7 + `dsh-ui-plus` 8），其中**不含** `settings-card-shell-path.spec.tsx`（`grep -c` = 0），即本 spec 的实现未混入 carry-in。

`git show 7878f4b:.../settings-card-shell.tsx | grep -nE 'pickWriter|commitPath|commitOps|SettingsPathTarget|accepted (===|!==) (true|false)'` 唯一命中：

```
191:          settle(accepted !== false)
```

**旧判据 `accepted !== false` + 零命中 pickWriter / commitPath / commitOps / SettingsPathTarget = 草稿态成立。** 对照 HEAD 同文件，这些符号全部存在（`:37` `SettingsPathTarget`、`:84` `commitPath`、`:90` `commitOps`、`:188` `pickWriter`、`:306` `settleAll(accepted === true)`），说明实现确实落在 `af33146` 而非 carry-in。两条提交的文件面互不重叠（carry-in 未碰 `dsh-plugin-shared/src/client/index.ts`）。

### 4. 需求 5.3 / 5.7 — 均成立

- **5.7（文件面不得出现消费包路径）**：`git diff --numstat 627edf2 af33146 -- <8 个消费包>` 返回 **0 行**。spec 提交与整个 range 都未触碰任何消费包，改动只在 `packages/dsh-plugin-shared` 自身（`index.ts` 为其允许触碰的导出面）。
- **5.3（CSS 类名集与 `classes.ts` 导出面不变）**：`af33146` 对 `classes.ts` 与 `*.module.css` 的触碰数为 **0**；承载点 `tests/client/shell-css-consistency.spec.ts` 实测 **9 tests 全绿**（导出键集 ↔ module 键集双向一致、导出名与所取 module 键同名两条判据均未被打断）。
  - 取证明细：`627edf2..af33146` 的 packages 部分为 17 个文件，其中 `components/classes.ts`（6/14）与 `settings/settings-card-shell.module.css`（0/75）的差异**全部归属 carry-in 草稿**（第 3 项已证 carry-in 为草稿态，`af33146` 触碰数为 0）。整改后的归因是唯一的：这两处差异不再落在本 spec 的文件面内，5.3 不再被误判为回归。

### 5. 回归 — PASS

- `pnpm -C packages/dsh-plugin-shared test` → **RC=0**，`Test Files 15 passed (15)`、`Tests 157 passed (157)`；其中 `settings-card-shell.spec.tsx` 17 条、`settings-card-shell-path.spec.tsx` 25 条、`shell-css-consistency.spec.ts` 9 条全绿。
- `pnpm -r --no-bail typecheck` → `grep -c 'error TS'` = **31**，与基线读数相同，本 spec 未新增类型报错。
- 改动文件占位标记扫描（TBD/TODO/FIXME/HACK/XXX）：**0 命中**；密钥模式扫描：**0 命中**。

## 非阻断发现

1. **FYI** — `task-back/review-feature.md` 新增节写「原来的 8 个提交被重建为 2 个」并只列 2 行表格，实际历史为 **3 个提交**（第三行 `f8a674b` 正是追加该节的 docs 提交本身）。表述瑕疵，与代码树无关，不影响判定。
2. **FYI（承上轮，状态不变）** — S1 门禁空转、N2 同步 throw 未消化、N3 五处验收标准缺承载仍存在，属后续整改范围，不构成本轮阻塞。

## 复核处置

B1 闭合，feature 级判定回到「仅剩上轮非阻塞项」。无新增阻塞项，无须再整改提交边界。
