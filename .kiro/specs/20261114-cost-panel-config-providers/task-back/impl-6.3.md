---
STATUS: READY_FOR_REVIEW
TASK: 6.3 新增链路测试
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/impl-6.3.log
---

## 变更摘要

本票是补测票：新增 1 个 spec 文件、2 条跨层链路用例；`src/` 零改动（`git status` 仅一条 `??`）。

四条覆盖点的判定：**1、2 核实为已覆盖**（给核对判据 + 变异实证），**3、4 新写**（跨层接缝此前无用例）。

新增文件 `packages/dsh-cost-panel/tests/client/components/settings/add-instance-chain.spec.tsx`（383 行）：

- **N1**（:302）确认后列表长度 `before + 1`、新卡在卡片序列末位、卡面名 = 落库名；
- **N2**（:348）空名连续两轮创建，`second.label === first.label + ' 2'`（可追溯关系）。

链路形状：真实 `makeRoutes`（四条路由）× 真实 `createConfigProvidersWriter`（写缝只把
`configEditor.edit` 的产物落进内存「磁盘」）× 真实 `createApiClient`（`fetch` 只是打进同一份
路由表的管道，路径拼装 / 信封解码 / 实例口径校验都走真实代码）× 真实 `createCostPanelStore`
× 真实 `CostPanelSettingsCard`。所有断言读的都是「反弹回来的 `/state`」，不是用例自己 `push` 的列表。

## 四条覆盖点逐条判定

### 1. 空候选禁用 —— **已覆盖，不新写**

核对判据（两道）：

- 弹窗层 `add-provider-dialog.spec.tsx` 的 C5 / C6（`providers: []` → `optionsOf('provider')` 为 0、
  缺项说明逐字等于 `instanceNoProviders`、确认 `disabled` 为真且点击零 `onConfirm`）；
  C9 用哨兵 `t()` 另钉「说明块经 `t()` 取」；
- 链路层 `settings.spec.tsx` 的 D4（真实设置卡 × store 无候选 → 弹窗内点名缺哪一项且保持关态）。

变异实证（M6：`add-provider-dialog.tsx:130-134` 的缺项说明块改成 `{null}`）：C5 / C9 / **D4** 共
3 条转红，全部为 `AssertionError`。说明「空候选」这一条在链路层确实被 D4 打得住，不需要重抄。

### 2. 类型未选禁用 —— **已覆盖，不新写**

核对判据（两道）：

- 弹窗层 C1 第 ①② 档（只选 provider、不选额度类型 → 关态 + 零交回）与 C3（选完 provider 后
  第二级仍占位、确认仍关态，且 ⑤ 反向自证「真选了就开态」）；
- 链路层 D1（真实设置卡里只选 provider → 确认关态、`createInstance` 零调用、弹窗不关）。

变异实证（M5：`add-provider-dialog.tsx:101` 的 `ready` 去掉 `kind` 项）：C1 / C3 / **D1** 共 3 条
转红，全部 `AssertionError`。M4（删掉 `disabled={!ready}`）另证关态面整体有效：C1 / C3 / C5 / C6 /
D1 / D4 共 6 条转红。故「类型未选」这一条不必新写。

### 3. 确认后列表新增一张卡 —— **新写（N1）**

为什么必须新写：既有 D2 断的是「顺序 + 列表序列」，但它的新列表由用例自己 `push` 进替身 store；
`routes` 侧的创建用例只看写缝载荷，不经 client；`instances-integration` 走真实装配但止于 `/state`
JSON，不渲染设置卡。**「真实端点落盘 → 反弹 `/state` → store → 设置卡卡片数」这条链没有用例。**

N1 的判别力：

- fixture **刻意先放两条实例**（`inst-a` / `inst-b`）：空列表里「插首位」与「插末位」渲染结果相同，
  那种 fixture 下「新卡在末尾」恒真；有两条时才能量出增量与位置；
- 断 `expect(after).toHaveLength(before + 1)`（`:318`），`before` 从 store 读，写死常量会在此转红；
- 断**条目绝对顺序** `[...after.map(id), '<add>']` 且 `order[len-2] === created.id`，不是「存在某个新 id」；
- 断既有两条 `[id, label]` 逐字不变（新增只追加，不改写旁人）；
- 断三段同源：写缝落盘值 = store 反弹值 = 卡面 `data-instance-label` 文本（client 不参与命名）。

变异实证：M2（`cost-panel-settings-card.tsx:263-266` 删掉 `reload()`）→ **N1** + N2 + D2 + D3 共 4 条红，
N1 的失败是 `expected [...] to have a length of 3 but got 2`（`AssertionError`）；M3
（`instance-collection.ts:114` 改为把新实例插到**数组首位**）→ **N1** 红
（`expected 'inst-b' to be 'inst-1'`，即「末位是 inst-b 而不是新卡」），同时 N2 / 端点 L1 / L2 /
集成用例一起红。

### 4. 重名自动加序号 —— **新写（N2）**

为什么必须新写：`instance-label.spec.ts` 是 `defaultLabelFor` 纯函数表驱动；`instances.spec.ts` 的 L1
虽然真走两轮端点，但只看写缝载荷，client 与卡面完全不在场。**「两轮完整创建（弹窗 → client →
路由 → 落盘 → `/state` 反弹 → 卡面）」的链路级用例此前没有。**

N2 的判别力：

- 两轮都经 `createOnce()`（新增行 → 两级选 DeepSeek → 确认 → 等弹窗关）走完整链路，
  第二轮断言 `secondRound.length === firstRound.length + 1`（不是「还是 1 张」）；
- 名字关系写成 **`second.label === first.label + ' 2'`**（`:373`）并另断 `startsWith(first.label)`，
  不是 `not.toBe`：后者对「恒返回基名 + 随机后缀」同样成立；
- 断落库顺序与两张卡显示名逐字对应 store 顺序。

变异实证（M1：`instance-ops.ts:196-202` 的占用判定与序号循环整段改成 `return base`）：
**N2** 红（`expected 'DeepSeek' not to be 'DeepSeek'`，`AssertionError`），同时纯函数 L1–L6 与端点 L1 一起红。
这条即任务要求的**反向自证**：把 `defaultLabelFor` 改成恒返回基名，N2 必然红，已实证。

## 改动文件清单

| 文件 | 类型 | 说明 |
|---|---|---|
| `packages/dsh-cost-panel/tests/client/components/settings/add-instance-chain.spec.tsx` | 新增（383 行） | N1 / N2 两条跨层链路用例 |
| `packages/dsh-cost-panel/src/**` | **零改动** | `git status --porcelain -uall` 只有上面一条 `??` |

`tests/client/components/settings/` 是既有目录（镜像 `src/client/components/settings/`），未新建二级目录、未建 `styles/`、
未用 `as never`（`grep 'as never'` 零命中，RC=1）。

## 变异实验表

每条都是语法有效改动，还原一律 `cp` 备份覆盖（**未用** `git checkout --` / `restore` / `stash`），
末尾逐文件 `cmp` 逐字节相同（见 `impl-6.3.log` §5）。

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 |
|---|---|---|---|---|
| M1 | `src/routes/shared/instance-ops.ts:196-202` | 占用判定 + 序号循环（`if (!taken.has(base)) return base` … `return \`${base} ${limit + 1}\``）→ `return base` | **N2**、L1、L2、L3、L4、L5、L6（`instance-label.spec`） | 7 失败 / 3 文件 |
| M2 | `src/client/components/settings/cost-panel-settings-card.tsx:263-266` | `.then(async () => { await getCostPanelStore()?.reload(); setAddOpen(false) })` → `.then(() => { setAddOpen(false) })` | **N1**、**N2**、D2、D3 | 4 失败 / 2 文件 |
| M3 | `src/routes/instance-collection.ts:114` | `[...current, { ...draft.value, label, id }]` → `[{ ...draft.value, label, id }, ...current]` | **N1**、**N2**、端点「成功：落盘新数组…」、L1、L2、集成「创建：响应回声新实例…」 | 6 失败 / 3 文件 |
| M4 | `src/client/components/settings/add-provider-dialog.tsx:168` | `disabled={!ready}` → 删除该行 | C1、C3、C5、C6、D1、D4 | 6 失败 / 2 文件 |
| M5 | `src/client/components/settings/add-provider-dialog.tsx:101` | `const ready = providerId !== '' && kind !== ''` → `const ready = providerId !== ''` | C1、C3、**D1** | 3 失败 / 2 文件 |
| M6 | `src/client/components/settings/add-provider-dialog.tsx:130-134` | 缺项说明块 `{providers.length === 0 && (<p …>{t(KEY.instanceNoProviders)}</p>)}` → `{null}` | C5、C9、**D4** | 3 失败 / 2 文件 |

所有红均为 `AssertionError`，且**每条变异里 AssertionError 行数恰等于失败用例数**
（M1 7/7、M2 4/4、M3 6/6、M4 6/6、M5 3/3、M6 3/3，逐条 `grep -c '^AssertionError'` 见日志），无 PARSE_ERROR、无 TypeError 冒充红——N1 / N2 在读取末位元素前
都先 `expect(...).toBeDefined()`，故「元素缺失」走断言而不是 `throw`。

## 未做与待决事项

- **未动 `tasks.md` 勾选状态**（控制器的动作）。
- **未 `git add` 任何 `.log`**：`impl-6.3.log` 保持未跟踪。
- **未提交**：本回执只落盘，未做 `git add` / `commit`，等控制器合并。
- 顺带观察（不在本票范围，未改）：N1 / N2 只能证明「创建后反弹的 `/state` 已含新卡」，
  证明不了宿主 `configEditor.edit` 内部的重挂与「重挂后 client 是否自动重读」——
  后者已登记在 `docs/limits/cost-panel.md`。
- 测试计数变化：撤掉本 spec 时 `1298 passed / 47 files`，在场时 `1300 passed / 48 files`（+2）。
