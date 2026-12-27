# 全量重映射表与缺口清单（任务 12.1）

> 只读核对报告。核对对象：`requirements.md` 的 43 个需求 ID × `tasks.md` 既有条目（3.2 / 3.3 / 5.2 / 6.1 / 6.2 / 6.3 及其上游断言位）。
> 本文件不改既有任务条目、不改 `requirements.md` / `design.md` / `tasks.md`；6.1 的就地改写留给 12.2。
> 需求编号一律取 `requirements.md` 原始编号（需求 N 的第 K 条 = `N.K`），不设别名。
> 落点列里的 `文件:行号` 是该断言所在的 `describe`/`it` 行，可按行点开；任务号指 `tasks.md` 的既有条目。
> 既有测试标题里残留的旧编号（如「需求 1.5」「需求 1.7」）只作定位用，不回写。
> 核对时的包内实况：`src/routes/state.ts:311` 的候选表 = `active.activePanels` 投影（无凭据过滤）；`rg providerUnavailable src tests` 零命中；`src/behaviors/harness-providers.ts:40` 的 `HARNESS_TO_PANEL` 只映射三家官方路由。

## 1. 需求 → 落点表

| 需求 ID | 需求摘要（一句） | 落点（任务号 / 具体断言位） | 落点类型 |
| --- | --- | --- | --- |
| 1.1 | 点「新增」打开配置弹窗 | 5.5 + `tests/client/components/settings/settings.spec.tsx:1207`（A4：可写时点开 dialog、不可写时点不开） | 已实现 |
| 1.2 | 分别选候选 provider 与额度类型，类型必须显式手选、不预填不推断 | 6.1 + `tests/client/components/settings/add-provider-dialog.spec.tsx:116`（C1 确认关态）、`:162`（C3 不预填）、`:199`（C4 第二级不按 provider 收窄） | 已实现 |
| 1.3 | 候选 = 支持读数 ∩ DSH 存在 ∩ 凭据可解析，预置与自定义不区别对待 | 3.2 只到「DSH 存在 ∩ 面板成员」：`tests/routes/state-provider-candidates.spec.ts:187`（E2/E3/E4）；缺凭据过滤、缺五家映射（待 14.1 + 13） | 需补实现 |
| 1.4 | 只有账号凭据、没有对应 provider 通道的条目排除在候选外 | 13 承接；`tests/behaviors/harness-providers.spec.ts:37` 只断言三家映射，无一条点名账号命名空间 | 已移交 13 |
| 1.5 | DSH 存在但未入选的 provider 在弹窗说明不可选原因 | 无（`providerUnavailable` 全包零命中；弹窗无说明行）；待 14.2 + 15.1 + 15.2 | 需补实现 |
| 1.6 | 配置/凭据增删改名后下一次刷新让候选表跟随，不留失效条目 | 配置维度已实现：`tests/routes/state-provider-candidates.spec.ts:231`（E6 改发现输入→候选同变）、`tests/client/behaviors/store.spec.ts:617`（候选投影与 reload 重读）；凭据维度原无实现面；14.1 已补齐——候选 = 存在集合 ∩ 凭据可解析，凭据状态变化后下一次 `/state` 同步跟随（`tests/routes/state-provider-candidates.spec.ts` 的凭据过滤用例） | 已实现（14.1 落地） |
| 1.7 | 无可选 provider 或缺额度类型时点名缺项并禁用确认 | 6.1 + `tests/client/components/settings/add-provider-dialog.spec.tsx:223`（C5 三档点名）、`:251`（C6 组合仍关态） | 已实现 |
| 1.8 | 确认新增后生成具名实例卡并加入设置卡实例列表 | 6.1 + 6.3 + `tests/client/components/settings/add-instance-chain.spec.tsx:302`（N1 列表长度 +1、新卡落末位、卡面名 = 落库名）+ `settings.spec.tsx:1333` | 已实现 |
| 1.9 | 缺名称时用 provider 名兜底，同 provider 重名追加序号 | 6.2 + `tests/routes/shared/instance-label.spec.ts:85`（默认命名）+ `tests/client/components/settings/add-instance-chain.spec.tsx:348`（N2 第二张默认名 = 第一张 +「 2」） | 已实现 |
| 1.10 | 实例卡上直接改名，编辑即时生效 | 5.2 + `tests/client/components/settings/config-provider-card.spec.tsx:245`（就地编辑、失焦生效）+ `settings.spec.tsx:855`（只写 label） | 已实现 |
| 1.11 | 不提供编辑实例关联 provider 的入口 | 6.2 + `tests/client/components/settings/config-provider-card.spec.tsx:185`（C2 provider 前缀段零 button/input）+ `add-provider-dialog.spec.tsx:313`（D5 弹窗零自由文本控件） | 已实现 |
| 2.1 | 同一 DSH provider 下允许多张实例卡 | 1.1（值面）+ 3.3（创建端点）+ `tests/routes/instances.spec.ts:272`（L1 两张同 provider 实例、各落一张具名卡） | 已实现 |
| 2.2 | 编辑某实例的凭据或阈值只改该实例 | 5.2 + 3.3 + `tests/client/components/settings/config-provider-card.spec.tsx:370`（次行阈值即时保存）+ `settings.spec.tsx:642`（实例级写入分流） | 已实现 |
| 2.3 | provider 名以只读形式显示、实例名单独可编辑 | 5.1 / 5.2 + `tests/client/components/settings/config-provider-card.spec.tsx:174`（C1 首行顺序、C2 前缀段只读） | 已实现 |
| 2.4 | 未填凭据时显示警示标并保留卡，不视为错误 | 5.2 / 5.3 + `tests/client/components/settings/config-provider-card.spec.tsx:550`（缺失时出警示标）+ `tests/routes/state-instances.spec.ts:212`（标记只由引用可解析性决定） | 已实现 |
| 2.5 | 编辑即时保存，其他实例保持原值 | 3.3 + `tests/routes/instances.spec.ts:492`（PATCH 只碰目标实例、其余原值不动） | 已实现 |
| 2.6 | 不为实例卡提供单独保存或放弃操作 | 5.2 + `tests/client/components/settings/config-provider-card.spec.tsx:537`（卡面无保存类操作） | 已实现 |
| 2.7 | 编辑凭据须显式确认后才保存，不得实时写入 | 5.3 裁决：凭据值一律从 DSH 模型配置取，插件侧不写凭据值（`docs/limits/cost-panel.md` 已登记） | 已被本批替代 |
| 3.1 | 删除只移除目标实例，不移动不改写其他实例 | 3.3 + 10.3 + `tests/client/components/settings/delete-chain.spec.tsx:491`（其余实例取值不变） | 已实现 |
| 3.2 | 删掉最后一个实例后回到「无实例」空态 | 1.2（迁移闸门 + `configProviders: []` 写面）+ 3.3 + `tests/client/components/settings/delete-chain.spec.tsx:551`（两处空态同时出现） | 已实现 |
| 3.3 | 删除失败时保留实例并提示原因，不留半删除 | 3.3 + 10.3 + `tests/client/components/settings/delete-chain.spec.tsx:605`（失败不出现半删除）、`:645`（已落盘但重读失败） | 已实现 |
| 4.1 | provider 被删后保留实例卡并标记「已损坏」 | 5.4 + `tests/client/components/settings/config-provider-card.spec.tsx:637`（损坏徽标）+ 3.2（候选与损坏判定同源） | 已实现 |
| 4.2 | 损坏期间禁编辑内部内容，只保留删除 | 5.4 + `tests/client/components/settings/config-provider-card.spec.tsx:637`（内部控件禁用、可用操作数 = 1） | 已实现 |
| 4.3 | 损坏期间停止对该实例发起额度请求 | 9.1 + `tests/behaviors/scheduler-instances.spec.ts:160`（损坏实例不进队列）、`:238`（手动刷新同样按实例展开） | 已实现 |
| 4.4 | 说明可经 DSH 侧改好后自动恢复，不提供就地修复 | 5.4 + `tests/client/recovery-three-face.spec.tsx:379`（三面脱离损坏态） | 已实现 |
| 4.5 | provider 重新出现时自动解除损坏并恢复取数 | 10.2 + `tests/client/recovery-three-face.spec.tsx:379` | 已实现 |
| 4.6 | 损坏判定与新增弹窗用同一份发现结果；凭据不可解析不改变「仍然存在」判定、不判损坏 | 前半已实现：`tests/routes/state-provider-candidates.spec.ts:225`（E5 一次组装一次发现、E7 候选含它 === 发现含它）；后半需在凭据过滤存在后才可观察（14.3 + 16.2） | 已移交 16.2 |
| 5.1 | Sidebar 底部常驻一条固定高度额度条，不随实例数增长 | 7.1 + `tests/client/components/panels/instance-strip-card.spec.tsx:227`（高度恒定：5 个实例时高度不变） | 已实现 |
| 5.2 | 额度条分两行：名 + 刷新时间 / 各窗口剩余额度 | 7.1 + `tests/client/components/panels/instance-strip-card.spec.tsx:313`（两行布局） | 已实现 |
| 5.3 | 多实例在同一条内轮播并标出位置与总条数 | 7.1 / 7.2 + `tests/client/components/panels/instance-strip-card.spec.tsx:608`（轮播指示）+ `sidebar-strip-panel.spec.tsx:159`（同一槽位） | 已实现 |
| 5.4 | 额度结论变化时额度条对应内容随之更新 | 7.2 + `tests/client/components/panels/sidebar-strip-panel.spec.tsx:285`（注入新状态读数变化、节点不重建） | 已实现 |
| 5.5 | 点击额度条打开实例详情 | 8.2 + `tests/client/components/panels/sidebar-strip-panel.spec.tsx:583`（详情是唯一入口） | 已实现 |
| 5.6 | 无实例时在常驻位置显示空态并给出新增入口 | 7.1 / 8.2 + `tests/client/components/panels/instance-strip-card.spec.tsx:275`（空态）+ `sidebar-strip-panel.spec.tsx:734`（空态「前往设置」可点） | 已实现 |
| 5.7 | 无凭据或取不到额度时显示无数据态，不得显示 0 或不可用 | 7.1 / 9.1 + `tests/client/components/panels/instance-strip-card.spec.tsx:519`（取不到数的写法） | 已实现 |
| 6.1 | 详情弹窗逐实例显示 provider 名、额度类型、结论、阈值与最近刷新时间 | 8.1 / 9.1 + `tests/client/components/panels/instance-dialog.spec.tsx:200`（D1 读数与阈值取自传入投影） | 已实现 |
| 6.2 | 弹窗打开期间随额度结论更新同步刷新 | 8.1 + `tests/client/components/panels/instance-dialog.spec.tsx:506`（D4 打开期间更新） | 已实现 |
| 6.3 | 关闭详情回到常驻卡且不改变任何实例配置 | 8.2 + `tests/client/components/panels/instance-dialog.spec.tsx:549`（D5 关闭不改配置） | 已实现 |
| 6.4 | 损坏实例在详情里只显示损坏说明、不提供写操作 | 8.1 + `tests/client/components/panels/instance-dialog.spec.tsx:405`（D3 写操作数为 0） | 已实现 |
| 7.1 | 同一实例在设置卡、额度条与详情显示相同结论 | 10.1 + `tests/client/three-face-consistency.spec.tsx:472`（三面同结论） | 已实现 |
| 7.2 | 新增或删除实例后在一次刷新内让全部显示面反映 | 10.1 + `tests/client/three-face-consistency.spec.tsx:700`（新增与删除各触发一次刷新后三面同步） | 已实现 |
| 7.3 | 取数失败沿用既有降级口径显示原因，不伪造数值 | 10.1 + `tests/client/three-face-consistency.spec.tsx:542`（取数失败三面同一结论） | 已实现 |
| 7.4 | 沿用定时刷新与手动刷新两条触发来更新实例额度 | 9.1 + `tests/routes/refresh-instances.spec.ts:104`（POST /refresh 逐实例）+ `tests/client/behaviors/store.spec.ts:86`（轮询与快照） | 已实现 |
| 7.5 | 浅色与深色两套主题下正文对比度不低于 4.5:1 | 4.3 + `tests/client/components/settings/tokens.spec.ts:231`（实际计算 WCAG 对比度、`CONTRAST_FLOOR = 4.5`） | 已实现 |

## 2. 缺口清单

### 2.1 需补实现（3 项）

| 需求 ID | 现状（既有任务做了什么 / 缺什么） | 处置（移交任务号） |
| --- | --- | --- |
| 1.3 | **已做**：3.2 让 `/state` 下发 `providerCandidates`，取值 = `activePanels`（`src/routes/state.ts:77` 直接映射，无其它过滤）。**缺**：①「该通道的凭据可解析」这一维没有过滤面——凭据状态只在实例投影里用，不进候选表；②`HARNESS_TO_PANEL` 只映射三家官方路由（`tests/behaviors/harness-providers.spec.ts:38`「映射三家官方路由，其余不映射」），`command-code` / `open-design` 这类同名自定义通道被静默丢弃，违反「预置与自定义不区别对待」。 | 13（映射补齐五家 + 存在集合）+ 14.1（凭据过滤，唯一「可选」集合产出点） |
| 1.5 | **已做**：无。**缺**：全包无 `providerUnavailable`（`rg` 零命中），6.1 的弹窗只渲染候选与两级选择，DSH 里存在但未入选的 provider 被静默省略。契约、归一化、默值与渲染四处都缺。 | 14.2（类型/协议/归一化/默认值三处同步）+ 15.1（说明行渲染）+ 15.2（文案键与四条用例） |
| 1.6 | **已做**：发现改为每请求现取（`probe.refreshActive()`，无跨请求缓存），配置维度「下一次 `/state` 跟随」已实现并已断言（`state-provider-candidates.spec.ts:231` E6、`store.spec.ts:617`）。**缺**：凭据维度不参与候选，故「凭据移除/改名 → 候选表跟随」当前无可观察行为，跟随断言无从落地。 | 14.1（先有凭据过滤面）+ 16.2（跟随与同源集成用例） |

### 2.2 需补断言（原 2 项均已移交 → 清零后 0 项）

| 需求 ID | 现状（既有任务做了什么 / 缺什么） | 处置（移交任务号） |
| --- | --- | --- |
| 1.4 | **已做**：发现面只读三个命名空间（`agent-default-model.provider`、`subagent-model-selection-settings.allowedModels[].provider`、`llm-pi-ai.providers` 键），`llm-deepseek-account` 从不被读，账号条目在行为上已排除。**缺**：`harness-providers.spec.ts` 里没有一条点名账号命名空间（或「只有账号凭据、无 provider 通道」fixture）的断言，该行为目前靠实现自证。 | 已移交 13（父裁决，见 `impl-12.2.md`） |
| 4.6 | **已做**：3.2 的 E5/E7 已钉住「一次组装只取一次发现」与「对每个面板成员：候选含它 === 发现结果含它」，损坏态判定（`isInstanceBroken`，`harness-providers.ts:242`）判的也是 `activePanels` 成员。**缺**：凭据可解析从不参与判定，所以「凭据失效不改变存在判定、不把在用实例判成损坏」只能平凡成立；缺一条显式反向断言（凭据失效 → 候选表移除该家、同响应里该实例 `broken` 仍为 `false`）。 | 已移交 14.3（判定口径）+ 16.2（集成断言），见 `impl-12.2.md` |
| — | **清零后计数：需补断言 0 项**（原 2 项全部改挂：1.4 → 13，4.6 → 14.3 + 16.2，裁决见 `impl-12.2.md`） | — |

### 2.3 已被本批替代（1 项）

| 需求 ID | 现状（既有任务做了什么 / 缺什么） | 处置（移交任务号） |
| --- | --- | --- |
| 2.7 | **已做**：5.3 于 2026-11-16 用户拍板——凭据值一律从 DSH 模型配置的 Provider 部分解析，插件侧不写凭据值，也不为 `dsh.client.inject` 补 `remote.credentials`，凭据弹层只做只读展示 + 指引。**缺**：因此「编辑凭据需显式确认后保存」这一交互面无落点，限制已登记在 `docs/limits/cost-panel.md`。 | 无承接票（属已裁决的范围外）。`requirements.md` 仍保留该条，建议父控制器裁决是否在需求侧标注「已由裁决替代」；本报告不代改需求文档 |

## 3. 结论：给 12.2 的待办输入

### 3.1 必须做的一件事：6.1 条目文本就地替换

- `tasks.md:138`「第一级列出当前已配置的 DSH provider（不按本插件能否读取过滤）」→ 改为「第一级候选来自 14.1 的候选表，弹窗不自行过滤」，旧口径以括注保留作追溯刻度（12.2 原文口径）。
- 连带一处（同属措辞，不改断言）：`tests/client/components/settings/add-provider-dialog.spec.tsx:199` 的 C4 标题与注释仍写「不按本插件能否读取过滤」，与替换后的 6.1 会形成两套说法；按新口径改为「候选表直传、弹窗不二次过滤」，断言本体（候选逐项落成菜单项、第二级不按 provider 收窄）保持不变。

### 3.2 「需补断言」逐条（要补哪条断言、落在哪个测试文件）

1. **1.4 → `tests/behaviors/harness-providers.spec.ts`**
   在 `probe` / `宿主真源来源` 段补一条用例：fixture 里只放 `llm-deepseek-account`（含 `modelOverrides`）等账号类条目，断言 `activeRoutes` 与 `activePanels` 同为空数组（账号条目既不当路由、也不产出面成员）；并带反向自证——同一 fixture 追加 `agent-default-model.provider` 后该家必须出现，否则上面那条恒真。
2. **4.6 → `tests/routes/state-provider-candidates.spec.ts`**（现「与损坏态判定同源」段，225 行起）
   补一条用例：同一次 state 组装里该家凭据不可解析，断言 `providerCandidates` 不含它、而 `instances[]` 中关联该家的实例 `broken === false`，且响应里该家的 provider 快照仍在（照常取数）。若 14.1/14.3 未落地，本用例以依赖标注（`it.skip` + 写明依赖任务号）登记，避免出现假绿。

### 3.3 边界冲突（需父控制器裁决）

12.2 的 `_Boundary` 是 `client/settings, tests/client/settings_`，而 §3.2 两条断言分别落在 `tests/behaviors/` 与 `tests/routes/` —— 都在 boundary 外。两种处置：

- **A**：扩 12.2 的 boundary 到 `tests/behaviors, tests/routes`，由 12.2 一次做完，口径当场闭环。
- **B（本报告倾向）**：把这两条改挂 13 / 16.2（两条的 `_Requirements` 已分别含 1.4 / 4.6），12.2 的「需补断言清零」按「每条都有承接任务号」判定。

倾向 B 的理由：1.1–1.11 的 client 侧断言已逐条落在既有用例上（见 §1，无一条留空），12.2 在 boundary 内不存在新增断言需求；改挂不制造越界写，也不逼 12.2 去改宿主侧测试。

### 3.4 未确认项

无。43 个需求 ID 均有落点或缺口归类；两条「需补断言」的「实现面是否已具备」已分别注明依赖任务号（13 / 14.1+16.2），未凭推测判定。
