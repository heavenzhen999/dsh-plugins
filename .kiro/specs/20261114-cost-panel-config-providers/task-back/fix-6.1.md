---
STATUS: READY_FOR_REVIEW
TASK: 6.1 两级选择弹窗（整改轮）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/fix-6.1.log
---

## 变更摘要

整改来源 = `task-back/review-6.1.md`。本轮只动 B1（哨兵覆盖漏两处缺项说明）与 I1（`reload()` 复用轮询路径被去重守卫静默吞掉），外加三条已裁决项的落地（C2/C4 注释、limits 登记）与 I1 的真 store 用例。`design.md` 未改，`HARNESS_TO_PANEL` / `isCompatiblePair` / legacy provider 字段 / `createConfigProvidersWriter` / `configEditor.edit` 均未触碰，未建 `styles/`。

1. **B1**：新增 `C9`（`add-provider-dialog.spec.tsx`），在哨兵 `t`（`key => ⟦key⟧`）下分三档渲染缺项态，逐字断言两处说明块为 `⟦instanceNoProviders⟧` / `⟦instanceNoKinds⟧` 且互不相同；`D4`（`settings.spec.tsx`）由真字典 `zh[KEY.instanceNoProviders]` 改为哨兵断言（链路里同样能看出取值来源）。
2. **I1**：`store.ts` 的 `balanceInFlight` 由布尔改为「在飞那次读的 promise」，`reload()` 先 `await` 在飞的那次、再自己发一次读，从而保证返回时的快照不早于调用点；轮询侧的早退守卫改成返回同一 promise（语义不变，仍不叠加请求）。未引入队列类或新并发模型。
3. **裁决②**：第一级候选口径原样（`/state` 的 `providerCandidates`，组件层零过滤），`C4` 保留 `open-design` 以证明「不按能否读取过滤」。
4. **裁决③**：`C2`/`C4` 各加一行注释，说明 `(open-design, deepseek)` 仅验证 UI 层两级独立选择、不经 host 的 `isCompatiblePair`。
5. **Suggestion**：`docs/limits/cost-panel.md` 按既有条目格式（加粗标题 + 现象 + 成因 + 影响 + 出处）新增一条「弹窗二级下拉用共享 `Select` 胶囊外貌、与设计台 `radius-sm` 方框偏离」。

## 逐条回应

### B1（Blocker，必修）— 已修

- **做了什么**：`tests/client/components/settings/add-provider-dialog.spec.tsx` 新增 `C9 两处缺项说明也经 t() 取（哨兵替身）`，三档（`providers: []` / `kinds: []` / 两者皆空）分别 `toBe(⟦KEY.x⟧)`；第三档另断两串互不相同。同文件 `C8` 的哨兵键列表**未**扩（它扫的是「全弹窗 textContent 包含该哨兵串」，而缺项说明只在缺项态出现，塞进 C8 的键列表会让常态渲染下 `toContain` 恒红——故另开一条用例，按票面「纳入 C8 或另开一条均可」）。
- **为什么它非恒真**：哨兵 `t` 不返回中文，只要实现不走 `t()`，`textContent` 就不可能是 `⟦key⟧`；而 `C5` 的 `toBe(t(KEY.x))` 在真字典下与「写死一模一样的中文」等值（评审变异 MK 的实证），故必须换 `t`。
- **自证**：变异 M1（两处都写死中文）→ C5 / C9 / D4 三条转红；M2（只写死 provider 档）→ 同样三条；M3（只写死 kinds 档）→ **C9 单独转红**（C5 与 D4 抓不到 kinds 档，正说明新增用例补的正是这个洞）。

### I1（必修）— 已修

- **做了什么**（`packages/dsh-cost-panel/src/client/behaviors/store.ts`）：
  - `let balanceInFlight = false` → `let balanceInFlight: Promise<void> | undefined`（`:166`）；
  - `pollBalances()` 的守卫从「布尔早退」改为「有在飞读就返回同一 promise」（`:198`），并把守卫在**任何 await 之前**就位（用一个自建 promise 占位、`finally` 里 `settle()`），故 `setState` 同步通知订阅者造成的重入也不会发第二份读——轮询节奏仍不叠加请求；
  - `reload()`（`:276`）改为「拿到当前在飞 promise → 有就先 `await` → 再 `return pollBalances()`」，即**保证有它自己发起的那一次真实读**。
- **测试**：`tests/client/behaviors/store.spec.ts` 新增 `轮询在飞时 reload() 仍会真的补读一次`，用**真 `createCostPanelStore`**（不用替身 `reload`）：`start()` 触发的首次 `getState` 挂在闸门上 → 调 `reload()` → 断言此时仍只读 1 次且未 resolve → 放行闸门 → `await reloaded` 后断言 `getState` **恰 2 次**、快照 `instances` 为 `['inst-a','inst-new']`（第二次读才返回新增实例）。
- **自证**：变异 M4（`reload()` 改回 `return pollBalances()`，即早退版本）→ 该用例红（`expected "vi.fn()" to be called 2 times, but got 1 times`）；M5（只 `await` 在飞读、不补读）→ 同一用例同样红。两条都是 `AssertionError`。

### 三条裁决

1. **`instanceNoKinds` 键保留**：未删键、未并档；`C9` 与 `C5` 都在两档里用不同键，`C9` 第三档还断两串互不相同，把「两档复用一句」也钉住。`design.md` **未改**（按裁决由控制器收尾时补）。
2. **第一级候选口径不变**：`add-provider-dialog.tsx` 的 `options={providers.map(...)}` 仍是零过滤；未改 `HARNESS_TO_PANEL` / `isCompatiblePair`，未给候选表加派生逻辑。`C4` 继续用「含 `open-design`」的候选表作为「组件层不过滤」的证据（票面措辞已由裁决限定为组件层，不再声称端到端可达）。
3. **C2/C4 保留 `(open-design, deepseek)` 组合并加注释**：两条用例各加一行注释，写明「仅验证 UI 层两级独立选择，不经 host 的 `isCompatiblePair` 校验（真实端点会判 400 `incompatible-kind`）」，并说明本用例纯渲染、不发请求。

### Suggestion — 已登记

`docs/limits/cost-panel.md` 在「已知功能缺口（不修的理由）」末条之后新增一条：位置（设计台 `add-instance.html:27-38` 的 `radius-sm` 方框）／现状（两级都用 shared `Select` 的胶囊 trigger + 浮层菜单）／成因（共享控件基础外貌由 `dsh-plugin-shared` 单点定义、消费包不得另造）／影响（仅视觉；宽度、顺序、文案与关态逻辑与稿一致）／出处（组件与 CSS 模块头注）。

## 改动文件清单

| 文件 | 改动 |
|---|---|
| `packages/dsh-cost-panel/src/client/behaviors/store.ts` | I1：`balanceInFlight` 改存 promise、守卫返同一 promise、`reload()` 先等再补读 |
| `packages/dsh-cost-panel/tests/client/behaviors/store.spec.ts` | +1 用例（真 store 的 reload 并发补读） |
| `packages/dsh-cost-panel/tests/client/components/settings/add-provider-dialog.spec.tsx` | +C9（哨兵下的两处缺项说明）；C2/C4 加注释 |
| `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` | D4 改用哨兵 `t` |
| `docs/limits/cost-panel.md` | +1 条偏离登记 |

其余 6 个 M 文件、`add-provider-dialog.spec.tsx` 本体与两份既有回执属上一轮实现的未提交改动，本轮沿用未回退。

## 新增 / 改动的测试用例

| 用例 | 一句话断什么 | 为何非恒真 |
|---|---|---|
| C9（新） | 哨兵 `t` 下两处缺项说明逐字为 `⟦instanceNoProviders⟧` / `⟦instanceNoKinds⟧`，且互不相同 | 哨兵不返回中文；硬编码中文拿不到 `⟦key⟧`，M1/M2/M3 三条变异分别转红 |
| D4（改） | 链路（经设置卡挂载）里 provider 缺项说明逐字为 `⟦instanceNoProviders⟧` | 原断言用真字典 `zh[...]`，与写死中文等值；改哨兵后 M1/M2 在链路层同样转红 |
| store「轮询在飞时 reload 补读」（新） | 轮询在飞 → `reload()` 不提前 resolve → 结束后 `getState` 恰 2 次且能读到新增实例 | 早退版 `reload()` 只读 1 次（M4），只等不补读也只读 1 次（M5） |

## 变异实验（5 条，全部语法有效）

跑法：`pnpm -C packages/dsh-cost-panel test` 全包（1278 例），无 `-- <name>` 过滤。

| # | 变异点（文件:行） | 原片段 → 改后片段 | 红掉的用例 | 失败数 | 失败类型 |
|---|---|---|---|---|---|
| M1 | `add-provider-dialog.tsx:119` + `:139` | `{t(KEY.instanceNoProviders)}` / `{t(KEY.instanceNoKinds)}` → `{'尚未配置 provider'}` / `{'没有可选的额度类型'}` | C5 / C9 / D4 | 3 | AssertionError |
| M2 | `add-provider-dialog.tsx:119` | `{t(KEY.instanceNoProviders)}` → `{'尚未配置 provider'}` | C5 / C9 / D4 | 3 | AssertionError |
| M3 | `add-provider-dialog.tsx:139` | `{t(KEY.instanceNoKinds)}` → `{'没有可选的额度类型'}` | C9 | 1 | AssertionError |
| M4 | `store.ts:276-283` | `const inFlight = balanceInFlight; if (…) await inFlight; return pollBalances()` → `return pollBalances()` | store「轮询在飞时 reload() 仍会真的补读一次」 | 1 | AssertionError（`expected "vi.fn()" to be called 2 times, but got 1 times`） |
| M5 | `store.ts:281-283` | `if (…) await inFlight` → `if (…) return inFlight`（只等不补读） | 同上 | 1 | AssertionError（同上） |

失败原因核对：5 条全部落到 `AssertionError`（C5/D4 是文本不等，C9 是「中文 vs `⟦key⟧`」，M4/M5 是调用计数不足）；无 `SyntaxError` / `Transform failed` / TS 报错 / 作用域错误。原始输出见 `fix-6.1.log` 的 `[7]` 段。

## 还原证明

- 变异前 `cp` 备份到 `/tmp/mut-6-1/{dialog,store}.bak`，每条变异后 `cp` 覆盖还原；结束时 `cmp` 校验：`DIALOG_RESTORED` / `STORE_RESTORED`。
- 备份同时落盘 `git diff -- packages/dsh-cost-panel/src` → `/tmp/mut-6-1/src.diff`；全部还原后重取 diff 与它 `cmp`：`SRC_DIFF_IDENTICAL_TO_PRE_MUTATION`。
- 未使用 `git checkout --` / `git restore` / `stash`，未触碰主工作区。
- `git status --porcelain -uall` 末态 = 上一轮的 10 个 M 文件 + `add-provider-dialog.spec.tsx` + 两份既有回执 + 本轮新增的 `docs/limits/cost-panel.md` 与 `fix-6.1.md`（`.log` 不 `git add`）。

## 未做事项

1. `design.md` 的文案清单未动（裁决：控制器收尾时就地补）。
2. 评审 I2 / I3（`(open-design, deepseek)` 在真实端点必 400、`open-design` 候选在真实发现链不可达）未改实现——已由票面裁决排除（候选口径不变、不碰 `HARNESS_TO_PANEL` / `isCompatiblePair`），仅按裁决③在测试里加注释。
3. 评审 S1（`confirm()` 内部守卫无判别力）、S2/S3/S4/S6（词汇统一、`opencode` 回落、第一级占位文案、设计台补 `instanceNoKinds` 文案）本轮未处理：均属 Suggestion，票面只点名了 limits 登记这一条。
4. 失败提示面、`writable:false` 下传弹窗确认钮（上一轮「未做/待决」第 2、5 条）仍未做，归 6.3 / 10.x。
