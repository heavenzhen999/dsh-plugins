---
VERDICT: APPROVED
TASK: 5.5
RC: 0
EVIDENCE: task-back/review-5.5.log
---

## 结论摘要

1. 四条判别力点全部实证成立，且**由我自己动手变异验证**（非采信实现者回执）：新增行末尾（变异 1 → A1/A2 双红）、空态纯净（变异 3 → A1/A2 双红）、开关受控（变异 2 → 仅 A3 红）。三处变异失败均为 `AssertionError` 具体断言，无一处 `PARSE_ERROR` 假阳性。
2. 断言形态符合本票要求：A1/A2 断的是 `entryOrderOf` 的**绝对顺序数组**（0/1/3 三档 + `lastElementChild` 身份 + 文案逐字），A2 空态文案用 `toBe` 逐字比对（非 `toContain`）、实例卡 `toHaveLength(0)`。
3. 占位弹窗**不是空壳**：`role="dialog"` + `aria-label` 与 `<h2>` 均取 `KEY.instanceAddTitle`（A3 用带 `:title` 后缀的替身键区分 `instanceAdd` 与 `instanceAddTitle`，误取即红）+ `KEY.instanceCancel` 按钮，点后弹窗消失。
4. 无 6.x 越界：弹窗体无 provider 列表、无额度类型、无确认钮、无 `createInstance`（`grep -c` = 0）；体部仅留 `[data-add-dialog-body]` 空容器给 6.1。
5. 文案零中文硬编码（JSX 文本全走 `t(KEY.*)`，中文仅出现在注释）；样式全引 `--dcp-*`，所引 17 个 token 均已定义，`tokens.spec` 随 TEST_RC=0 通过。
6. 边界 WITHIN（只动 `src/client/components/settings/**` + `tests/client/components/settings/**`）；无占位标记、无密钥。
7. 两次变异后完全还原：`diff` 与备份 IDENTICAL，`git status --porcelain -uall` 与 `git diff --stat HEAD` 与评审前逐字一致。
8. 非阻塞 3 条（Suggestion / FYI）：弹窗 CSS 注释称「设计稿实测宽 360」，而 `add-instance.html` 的 `.sheet` 是 **480px**（360 是凭据弹层的宽度），同段引用的 `.sheet-foot` 在设计稿中亦不存在；`design.md` 的 `add-provider-dialog.tsx` props 写 `{providers, kinds, onConfirm, onCancel}`，与当前 `{t, onClose}` 不同（终态契约，6.1 落地须同步设置卡调用点）；新增行未接 `disabled`。

## 证据明细

### A. 机械检查（自行复跑，非采信回执）

| 项 | 命令 | 结果 |
|---|---|---|
| Typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | `TC_RC=0` |
| Test | `pnpm -C packages/dsh-cost-panel test` | `TEST_RC=0`，45 files / **1251 tests passed** |
| Build | `pnpm -C packages/dsh-cost-panel build` | `BUILD_RC=0` |
| Repo | `pnpm check:repo` | `REPO_RC=0` |
| 5.5 三用例实际执行 | `vitest run tests/client/components/settings/settings.spec.tsx --maxWorkers=1 --reporter=verbose` | 34 passed，A1/A2/A3 三行均 `✓`（verbose 第 39–41 行），非「文件绿但用例未跑」 |
| TODO/FIXME 扫描 | 5 个改动文件 | 0 命中 |
| 密钥扫描 | 同上 | 无 |
| 边界 | `git status --porcelain -uall` | 5 文件全在 `src/client/components/settings/**` 与 `tests/client/components/settings/**` |

### B. 变异验证（本次评审自己动手，改完即刻还原）

**变异 1（判别力 1，新增行末尾）**：把 `<button data-instance-add>` 整块从列表容器末尾移到容器首位（语法有效，纯 JSX 块搬移）。
- 结果 `M1_RC=1`，**A1、A2 双红**。
- A1 报 `AssertionError: expected [ '<add>', '<empty>' ] to deeply equal [ '<empty>', '<add>' ]`（`settings.spec.tsx:1089`）——失败在**顺序**断言而非存在性断言，正是本票要求的判别力。
- A2 同样报顺序不等。→ 「新增行恒在末尾」被真实证明。

**变异 2（判别力 3，开关受控）**：加 `openedOnceRef`，`onClick` 改为 `if (!openedOnceRef.current) { ...; setAddOpen(true) }`，即「只在初次渲染为真」。
- 结果 `M2_RC=1`，**仅 A3 红**，A1/A2 仍绿。
- 失败形态 `TestingLibraryElementError: Unable to find an accessible element with the role "dialog"`，落在 A3 第 2 轮 `fireEvent.click` 之后——正是「再开一次仍能开」的位置。
- → 一次性开关变异被捕获；且 A1/A2 不受影响，证明三条用例职责不重叠、无互相掩盖。

**变异 3（判别力 2，空态纯净）**：在空态分支内插 `<div data-instance="ghost" />`。
- **第一次尝试失败于 `[PARSE_ERROR] Adjacent JSX elements must be wrapped in an enclosing tag`（M3_RC=1，0 tests）——按本票口径这不算转红，已废弃该次结果**，改用 `<></>` 包裹的合法写法重跑。
- 重跑 `M3_RC=1`：A2 报 `expected <div data-instance="ghost"></div> to have a length of +0 but got 1`（实例卡数量断言），A1 报 `expected [ 'ghost', '<empty>', '<add>' ]`；A3 仍绿。
- → 「空态下仍渲染一张卡必须转红」成立，且 A2 的第一条断言（实例卡数为 0）独立于文案断言生效。

### C. 还原证明（零残留）

- `cp /tmp/r55-card.bak <src>` 后 `diff -q` → **IDENTICAL**；`grep -c 'ghost|openedOnceRef'` → **0**。
- 还原后 `git status --porcelain -uall` 恰为评审前的 6 条（3 改 + 3 新增，其中 1 条为 `impl-5.5.md`），`git diff --stat HEAD -- packages/dsh-cost-panel/src` 与评审前逐字同一行：`cost-panel-settings-card.module.css | 30 +++` / `cost-panel-settings-card.tsx | 97 +++---`，`2 files changed, 96 insertions(+), 31 deletions(-)`。

### D. 规格一致性逐条

| 规格 | 实现 | 判定 |
|---|---|---|
| requirements 1.1「点击新增打开配置弹窗」 | `data-instance-add` 按钮 → `setAddOpen(true)` → `addOpen && <AddProviderDialog/>` | 满足 |
| requirements 3.2「删空回空态」 | `instances.length === 0` 分支渲染 `data-instance-empty`，无占位卡 | 满足 |
| design.md:161「渲染实例列表 + 新增按钮行，并承载弹窗开关」 | `css.instanceList` 容器收卡/空态/新增行；`addOpen` 为卡体 `useState` | 满足 |
| design.md:163「add-provider-dialog 无候选时禁用确认」 | 属 6.1 范围，5.5 不实现确认钮 → **不越界** | 满足（范围） |
| 各屏要点「实例设置」 | 新增行形态（40 高 / 虚线 / 居中 / 12 号）与 `settings.html:93` `.add-row` 一致 | 满足 |
| 任务边界「占位弹窗不许空壳」 | `role="dialog"` + 标题取 `instanceAddTitle` + 关闭钮 | 满足 |

### E. 非阻塞发现

- **Suggestion — CSS 注释引用失真**（`add-provider-dialog.module.css` 头注与 `.title` 段）：「尺寸取设计稿实测值：弹层宽 360」与真源不符——`design/cost-panel-sidebar/add-instance.html:13` 的 `.sheet` 是 `width:480px`，360 是**凭据弹层**的宽度（design.md:245）。同段引用 `.sheet-foot` 在该设计稿中不存在（实际为 `.sheet-head` / `.sheet-body`）。代码行为与门禁均不受影响，但会误导 6.1 按错误数值核对设计稿，建议改为 480 或改成「凭据弹层同款 360」。
- **FYI — props 面与 design 终态契约不同**：design.md:163 记 `add-provider-dialog.tsx` props 为 `{ providers, kinds, onConfirm, onCancel }`，当前为 `{ t, onClose }`。5.5 只到挂载面属预期，但 6.1 补体部时须同步修改卡体调用点（现仅传 `t` / `onClose`），届时建议在 6.1 的回执里显式列出该改动。
- **FYI — 新增行未接 `disabled`**：卡体其余交互（卡头、刷新钮、实例卡）均接 `disabled`，`addRow` 未接，加载/受限期间仍可开弹窗。6.1 需要决定确认钮是否共享受限；不影响 5.5 验收。
- **FYI — A1 的 `lastElementChild` 断言偏严**：若将来把新增行包一层 wrapper（语义仍是末尾），该断言会误红。当前实现无 wrapper，属可接受偏严方向，不阻塞。
