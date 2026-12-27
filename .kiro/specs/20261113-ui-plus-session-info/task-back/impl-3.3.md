---
STATUS: DONE
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log
---

## 变更摘要

- 新建 `src/client/components/badge/session-id-badge.tsx`：导出 `SessionIdBadge` 与纯函数 `truncateSessionId`（≤16 原样；更长 = 前 8 + `…` + 末 4）。
- 只吃 `sessionId` 与 `t`；不读设置、不取远端、无持久状态。
- 根节点 `<span className={css.badge} data-dsh-plugin="ui-plus">` → 文字位 `badgeText`（`title` / `aria-label` 放完整 id）+ 复制按钮 `badgeCopy`（容器的直接子节点，满足 `> .badgeCopy` 规则）；播报位 `badgeLive` 为裸局部类，渲染在容器之外，`role="status"` + `aria-live="polite"`。
- 状态机 `copyState: 'idle' | 'copied' | 'failed'`；`timerRef` 存 1500ms 回 idle 的定时器，`inFlightRef` 拦重复点击，`sessionRef` 复核落地会话。
- 成功：切 `IconCheckOutlineRegular` + 播报 `badgeCopyDone`；失败（`ok=false` 与 reject 同路）：只播报 `badgeCopyFailed`，图标不动。
- 会话切换 effect（依赖 `sessionId`）：清定时器 + `copyState` 回 idle + `inFlightRef` 复位；卸载 effect 清定时器。
- 用例 11 条（整改后由 9 条增至 11 条）：`truncateSessionId` 三边界（16 / 17 / 空串）、点击写全值（且非截断值）、成功+假定时器回默认、失败 ok=false、失败 reject、连点只写一次（pending impl）、换会话回默认态并展示新截断值。
- 整改新增两条守护定时器清理：跨会话用例断言「切走后挂起定时器归零 → B 的对勾不被 A 的旧定时器在 500ms 处提前打回 → B 自己 1500ms 后照常回默认」；卸载用例断言「unmount 后 `getTimerCount()===0`、再推进 1500ms 不抛错」。
- 原「旧定时器已被清掉」那句注释改为如实表述：该断言只证明切换后是新会话的默认态，分辨不出定时器清理（同值 idle 渲染无变化），清理职责由上述两条用例承担。

## 证据明细

- RED：`pnpm -C packages/dsh-ui-plus test` → `RC=1`，`Test Files 1 failed | 11 passed (12)`、`Tests 104 passed (104)`；失败点为实现模块不存在（`Failed to resolve import .../session-id-badge.tsx`）。
- GREEN：`pnpm -C packages/dsh-ui-plus test` → `RC=0`，`Test Files 12 passed (12)`、`Tests 115 passed (115)`（基线 104 + 本票 11）。
- 反向自检一（`REVERSE_CLEAR`）：删掉会话切换 effect 里的 `clearTimer()` → `REVERSE_CLEAR_RC=1`，`Tests 1 failed | 114 passed (115)`，失败点 `session-id-badge.spec.tsx:274`（`expected 1 to be +0`，切会话后仍有挂起定时器）；还原后复绿。首轮只有 DOM 断言的版本 `RC=0`，作为无分辨力证据保留在 `[3a]` 段。
- 反向自检二（`REVERSE_UNMOUNT`）：删掉卸载清理 effect → `REVERSE_UNMOUNT_RC=1`，`Tests 1 failed | 114 passed (115)`，失败点卸载用例的 `getTimerCount()` 断言（`expected 1 to be +0`）；还原后复绿。
- 终态复跑（`[5] FINAL`）：`RC=0`，`Tests 115 passed (115)`。
- typecheck：`pnpm typecheck` → `TC_RC=2`，`9` 条 `error TS`，与基线同源（`ui-plus-settings-card.spec.tsx` 8 条 + `smoke.spec.ts` 1 条），本票零新增。
- oxlint / oxfmt（两个本票文件）：0 error、格式已对齐。
- 原始输出：`task-back/impl-3.3.log`（`[1] RED` / `[2] GREEN` / `[3a]` `[3] REVERSE_CLEAR` / `[4] REVERSE_UNMOUNT` / `[5] FINAL`）。
