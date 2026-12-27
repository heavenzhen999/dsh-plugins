---
STATUS: DONE
TASK: 8.1
RC: 0
EVIDENCE: task-back/logs/impl-8.1-acceptance.log; task-back/logs/impl-8.1-lint.log
---

# 回执：8.1 状态读数三处重拉（dsh-figma-mcp）

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` | 抽出唯一读数通道 `refreshBridgeStatus`（L199–209）；挂载 effect 改用它（L211–219）；新增 `wasSaving` 保存落定重拉 effect（L221–229）；`runTest` 的重拉改走同一通道（L249，行为不变）；启用字段 `onEdit` 追加一次重拉（L278–283）；文件头「状态段只认读数」条目就地改写为三处重拉口径 |
| `packages/dsh-figma-mcp/src/client/components/settings/register.ts` | 只改一句 JSDoc：`useEffect([api])` 的表述同步为「读数通道 `refreshBridgeStatus` 的依赖只有 `api`」（原句在新实现下已不逐字成立），接线与参数面未动 |
| `packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx` | 新增 1 条计数用例（三处重拉 + 三次读数进状态段）、`rerenderCard` 辅助（同一 root 重渲染）；文件头补「三处重拉计数」条目；既有「编辑只动草稿」用例的点击改为异步 `act`（见疑点 3） |

未改 `tasks.md`、未 `git add` / `git commit`、未动 7.3 已改的 `src/behaviors/config.ts` / `src/index.ts` / `src/shared/config.ts`（三文件 mtime 停在 18:21–18:24，本票开工于 18:26），未碰其它包。

## 三处重拉的实现位置与判据

1. **唯一读数通道**（`figma-mcp-settings-card.tsx:206`）：
   `const refreshBridgeStatus = useCallback(async () => { const next = await api.readBridgeStatus(); if (liveRef.current) setBridgeStatus(next) }, [api])`。
   只写本地 `bridgeStatus`，不写设置、不碰测试结果；`liveRef` 门保证卸载后不 `setState`；取数失败由
   `card-api.ts` 的 catch 收成 `null`，状态段按 `bridgeStatusBranchOf` 落灰档「状态未知」，卡内无 `try` / 不抛错
   （fail-open 由既有取数面保证，本票未改 `card-api.ts`）。

2. **挂载一次**（`figma-mcp-settings-card.tsx:213–219`）：既有行为，抽出 helper 后语义不变；
   effect 依赖从 `[api]` 变为 `[refreshBridgeStatus]`（其依赖只有 `api`），stable `api` 下不会因重渲染反复触发
   —— 用例里「保存中（`saving=true`）重渲染」那步的计数断言停在 1，正是这条的判据。

3. **保存落定**（`figma-mcp-settings-card.tsx:221–229`）：
   `const wasSaving = useRef(state.saving)`；effect 内判据 `if (wasSaving.current && !state.saving) void refreshBridgeStatus()`，
   随后 `wasSaving.current = state.saving`。照 `dsh-open-design-mcp` 的 `wasSaving` 范式
   （`open-design-mcp-settings-card.tsx:166–169`）。保存入口由宿主表单底部操作行独占，卡内没有别的保存信号，
   故只观察 `state.saving` 这一位；`saving=true` 期间不重拉（只禁用编辑）。

4. **启用字段 `onEdit`**（`figma-mcp-settings-card.tsx:278–283`）：先 `actions.edit(field, next === 'true')` 交宿主草稿，
   再 `void refreshBridgeStatus()`。本包字段表只有 `enabled` 一个可编辑项，无需再加字段名判据。

5. **点测试之后的重拉是既有行为，保持**（`figma-mcp-settings-card.tsx:249`）：`runTest` 在探测落结果行之后
   `await refreshBridgeStatus()`，顺序（探测 → 结果行 → 重拉读数 → 复位 `testing`）未变。
   测试结果只进 `result` → 验证段结果行；状态段档位只由 `statusBranchOf(state.status, bridgeStatus, testing)`
   决定，两条通道互不回填。

## 计数用例断言原文

`packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx:550–590`：

```tsx
describe('· 状态读数三处重拉：挂载 / 保存落定 / 启用切换（`R-2-CL-CFG-19`）', () => {
  it('读数计数按「挂载 1 + 保存落定 1 + 启用切换 1」递增，三次读数都进状态段', async () => {
    const actions = makeActions()
    // 三次读数各给一支可分辨档位：首读绿 → 保存落定后黄 → 启用切换后红。
    const api = makeApi({
      statuses: [
        STATUS_READY,
        { ...STATUS_READY, state: 'plugin-disconnected', pluginVersion: null, fileCount: 0 },
        { ...STATUS_READY, state: 'dependency-missing', entryPath: null },
      ],
    })

    // 第 1 处：挂载读一次，读数进状态段（绿）。
    await renderCard(makeState({ saving: false }), actions.actions, T_ZH, api.api)
    expect(api.calls.status, '挂载读一次').toBe(1)
    expect(readStatus().badgeTier).toBe('green')

    // 保存中（`saving` 真）只禁用编辑、不重拉：计数停在 1。
    rerenderCard(cardProps(makeState({ saving: true }), actions.actions, T_ZH, api.api))
    await flush()
    expect(api.calls.status, '保存中不重拉').toBe(1)
    expect(switches()[0]!.disabled).toBe(true)

    // 第 2 处：保存落定（`saving` 由真转假）重拉一次，读数进状态段（黄）。
    rerenderCard(cardProps(makeState({ saving: false }), actions.actions, T_ZH, api.api))
    await flush()
    expect(api.calls.status, '保存落定后重拉一次').toBe(2)
    expect(readStatus().badgeTier).toBe('yellow')
    expect(readStatus().badgeText).toBe(zh[KEY.statusPluginDisconnected])

    // 第 3 处：启用字段 onEdit 重拉一次，读数进状态段（红）；同时只交宿主草稿。
    await act(async () => {
      switches()[0]!.click()
    })
    expect(actions.edit).toHaveBeenCalledWith('enabled', true)
    expect(actions.save).not.toHaveBeenCalled()
    expect(api.calls.status, '启用字段切换后重拉一次').toBe(3)
    expect(readStatus().badgeTier).toBe('red')
    expect(readStatus().badgeText).toBe(zh[KEY.statusDependencyMissing])
  })
})
```

判据要点：三次读数给三支可分辨档位（绿 / 黄 / 红），计数与档位同时断言 —— 计数证明「重拉了」，档位证明
「取回的读数进了状态段」（需求 9.5 的两个子句各有一条断言支撑）；`saving=true` 那一步把「重渲染不额外重拉」
钉住，避免把挂载 effect 的重复触发误读成保存落定重拉。

**负例复验（非验收项，用于证明用例不空转）**：临时删掉 `wasSaving` 分支里的 `refreshBridgeStatus()` 调用后
单文件复跑，计数用例报
`AssertionError: 保存落定后重拉一次: expected 1 to be 2 // Object.is equality`（`Tests 1 failed | 22 passed`，`RC=1`）；
随后立即还原并复跑全绿（终次读数见下）。该注入不留痕，代码面已复原。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-figma-mcp test` | **RC=0**，`Test Files 19 passed (19)`、`Tests 477 passed (477)`（基线 19 文件 / 476 用例，净 +1；新增用例后无 `act(...)` 告警） | `task-back/logs/impl-8.1-acceptance.log` |
| `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0**（`tsc --noEmit` 无输出） | 同上 |
| `pnpm -C packages/dsh-figma-mcp exec vitest run tests/client/components/settings/figma-mcp-settings-card.spec.tsx --reporter=verbose` | **RC=0**，`Tests 23 passed (23)`，`✓ … > · 状态读数三处重拉… > 读数计数按「挂载 1 + 保存落定 1 + 启用切换 1」递增，三次读数都进状态段` | 同上 |
| `oxfmt --check`（3 个改动文件） | **RC=0**，`All matched files use the correct format.` | `task-back/logs/impl-8.1-lint.log` |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings`（3 个改动文件） | **RC=0**，0 warning / 0 error | 同上 |

终次读数在 18:32:30 那次全绿复跑之后取，代码面此后再无改动（负例注入已还原，并由该次复跑覆盖）。

## 边界与疑点

1. **派发口径与票面/需求的冲突（需评审确认，本票按票面与需求落实）**：派发说明写「点「测试」不增加状态读数次数」，
   但票面 8.1 写的是「点测试不**改变状态读数来源**」，`requirements.md` 9.3 写「点「测试」时，状态读数的**既有行为
   保持不变**」，`design.md:211–225` 的时序图把 `runProbe` 之后的读数重拉与三处触发点并列，`R-2-CL-CFG-19` 派生约束
   只禁「状态段**只在**点过测试之后才更新」，且既有 5.1 用例
   （`figma-mcp-settings-card.spec.tsx:593–612`）断言「挂载 + 点测试 → `api.calls.status` 为 2」。四处一致指向
   「测试后的重拉保留」。故本票**保留**该行为，计数用例不把点测试计入 1/2/3，也不断言点测试后计数不变；
   「不回填状态段」由既有用例（探测成功但重拉得另一档，状态段取后者）承接。若确要删掉测试后重拉，需先改需求 9.3 与
   5.1 用例，超出本票边界。

2. **8.2 未做**：`readBridgeStatus` 的四条直接断言与「三处调用面成功 / 失败两类结果进状态段」按票面归 8.2
   （`tasks.md` N7：判据不重复）。本票只写计数与「读数进状态段」的档位断言；本票实现里失败路径无新代码
   （`card-api.ts` 未改），fail-open 无回归面。

3. **既有用例的 `act` 形态小改**：`onEdit` 现在会触发一次异步读数落定，既有「编辑只动草稿」用例的同步
   `act(() => switches()[0]!.click())` 会让 React 报 `not wrapped in act(...)`；改为 `await act(async () => …)`，
   断言逐条不变（`actions.edit` 次数与入参、`reset` / `save` 零次、`state.value` 逐字段相等）。这不是新增装配，
   只是让该点击收敛它自身引发的落定。

4. **`register.ts` 的一句 JSDoc**：原文用它来说明「`api` 是稳定单例，`useEffect([api])` 不会被反复触发」。本票把挂载
   effect 的依赖换成 `[refreshBridgeStatus]` 后该表述不再逐字成立，故就地改为「读数通道 `refreshBridgeStatus` 的依赖
   只有 `api`」。未改接线、未改参数面、未改行为。

5. **未新增清除按钮**：本包无清除动作，`R-2-CL-CFG-19` 的「清除后重拉」子句不适用，已在卡头 JSDoc 记为显式豁免
   （`ui-design.md:105`、`design.md:226` 同口径）。

6. **读数计数口径**：计数取自测试替身 `api.readBridgeStatus` 的调用次数（`tests/…/figma-mcp-settings-card.spec.tsx:259–281`
   的 `makeApi`），与需求 9.5 的「调用次数递增」同面；未用 `fetch` 替身计次（那只覆盖真实取数面，属 8.2）。
