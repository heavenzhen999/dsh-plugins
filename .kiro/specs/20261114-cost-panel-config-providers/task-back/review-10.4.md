---
- STATUS: CHANGES_REQUESTED
- VERDICT: CHANGES_REQUESTED
- TASK: 10.4 版本 lockstep 与已知限制登记
- RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0 STD=0
- EVIDENCE: task-back/review-10.4.log
---

- STATUS: CHANGES_REQUESTED
- VERDICT: CHANGES_REQUESTED

## 变更摘要（控制器必读）

1. **版本 lockstep 成立**：五处逐字同值 `0.8.0`，无第六处；残余 `0.7.0` 命中全属沿革刻度，判定保留正确。minor 幅度合理。
2. **必改①**：包 README 抬头段（5–13 行）被拆坏——首段止于「+ 一份凭据」，其后接一枚 `- ` 列表项从「一组三窗口阈值」续写，简介读不通（实现者回执第 56 行自述的整句并未落到文件里）。
3. **必改②**：`docs/limits/cost-panel.md` 5 条「（v0.7.0 起，据实登记 / 据实说明）」戳与发布版本不符——这 5 条全部由本 spec 引入（v0.7.0 发布提交 `e479298` 的该文件里零命中），应改 `v0.8.0`。
4. 其余（就地改写 5 条、4 条新增、README 口径、旧口径检索、引用真实性）实质成立，仅余 3 条 Suggestion（见「发现」S1–S3）。

## 必查清单逐条判定

| # | 检查项 | 判定 | 实测判据（自跑输出） |
|---|---|---|---|
| 1a | 五处版本点位 | 通过 | `grep -rn 0.8.0` 命中恰 5 处且同值：`package.json:3` / `src/version.ts:13` / `tests/version.spec.ts:27` / 包 `README.md:3` / `docs/limits/cost-panel.md:3` |
| 1b | 有无第六处漏改 | 通过（无第六处） | 无 `src/client/plugin-meta.ts`；`cost-panel-settings-card.tsx:493` 传 `metaVersion={PLUGIN_VERSION.version}`（无字面量，且 `grep -rn metaVersion tests` 零断言）；`cordis.patch.yml` 无 `version` 字段；根 `README.md` 仅 `:135` 出现 `v0.7.2`（他包卡头举例）；残余 `0.7.0` 命中 11 处：9 处测试标题（`scheduler.spec.ts:250,414`、`config.spec.ts:54,195,248,277,308,483`、`routes/index.spec.ts:160,277`）+ 包 `README.md:195` + limits 行内叙述，均属沿革刻度，保留正确 |
| 1c | minor 幅度 | 合理 | `configProviders[]` 替换 `providers.<id>`（含迁移闸门）+ 5 条端点属破坏性变更，0.7.0→0.8.0 走 minor 正确 |
| 2 | 「v0.7.0 起」戳 | **不通过** | 见下节：5 条该改（L47/51/53/55/56），1 条建议改（L30），4 条该留（L20/22/29/31） |
| 3 | 四条新增限制 | 通过 | 格式与既有条目一致（加粗标题 + 「（v0.8.0 起，据实登记）」+ 表现 + 出处 + 不修理由）；内容与代码相符：「实例读数只进内存」条写的是**无数据态**（`state.ts:107-110` 对 `undefined` 不下发 `quota`、`instance-quota.ts:176-177` 返 `undefined`、`instanceReadingOf:207-208` 同判），未误写成 loading；`executeInstances()`（`:668` 起）零 `commit(` 调用，落盘仅 `execute()`/`refreshProvider` 两处（`:540`/`:553`） |
| 4 | 就地改写 5 条 | 通过 | 重挂条目 ③「client 侧 store 是否自动重读」整句已删、无新旧并存；拆出的「自动重读 = 已证实」（D1/D2/D4 三轮证据齐）+「重挂载 = 仍未证实」两件各自成立；两处错行号已改对：`store.ts:88,292`（实测 `refreshProvider` 在 88/292）、`balance-scheduler.ts:168,752`（实测 168/752）；两条「9.1 落地前恒为无数据」已合并为单条收口（原两条不再出现） |
| 5 | README 口径 | **部分不通过** | 配置单位改实例、5 条端点（`state`/`refresh`/`instances POST` 为 `exact`，`instance-item` 一条 `prefix` 承 PATCH+DELETE）、`configProviders[]` 字段表与 `src/behaviors/config.ts:157-164` / `src/shared/config.ts:64,200-201` 逐项相符；两处失真要已改且路径存在（`src/shared/config.ts` ✓、`tests/behaviors/config.spec.ts` ✓，`src/host/config.ts`、`tests/host/config.spec.ts` 均不存在）；**但抬头段断句破损**（见发现 I1）；根 `README.md:12` 改后为「侧边栏 Config Provider 实例额度条 + 设置页实例卡」，准确，且 `grep '轮播\|余额卡\|配置卡\|逐家' README.md` 零命中，无别的旧口径 |
| 6 | 旧口径检索 | 通过 | 自跑 `grep -rnE '固定出卡\|provider 一张卡\|逐家阈值\|自动重读未证实\|单卡\|轮播五家\|按 provider 固定'`：两文档零命中；扩到 `packages/dsh-cost-panel/src/**` 与 `tests/**` 仅 5 处命中，全为「随 8.2 删除旧单卡 / 旧浮层」类否定陈述与沿革括注，非旧口径 |
| 7 | 文档引用真实性 | 通过（抽 12 项） | 命中：`harness-providers.ts:238`、`instance-kind.ts:40`、`instance-ops.ts:116`（`panelChannelOf`）/`:127`（`isCompatiblePair`）、`shared/types.ts:303`（`CONFIG_PROVIDER_KINDS=[...PANEL_PROVIDERS,'opencode']`）、`behaviors/config.ts:160`（`sourceProviderId` 枚举派生）、`balance-scheduler.ts:381,605-609,665-666,398-410`、`state.ts:91,109,241-249,270-273,321`、`config-provider-card.tsx:411`、`client/index.ts:178`、`cost-panel-settings-card.tsx:301-321`、`delete-chain.spec.tsx` D1/D2/D4、`recovery-three-face.spec.tsx` C1、`sidebar-strip-panel.spec.tsx` D5/D6/D7/D10、`config-provider-card.spec.tsx` C17/C17b、外部路径 `packages/boot/config-editor/src/index.ts:143-150`（`writeFileAtomic(path, before)` 在 145 行，命中；在 DSH checkout 内）。**一处失实**：`cost-panel-settings-card.tsx:383`（实际接线在 `:418`），见 S2 |

## 「v0.7.0」戳逐条判定（10 处）

基线：v0.7.0 发布提交 = `e479298 chore(cost-panel): v0.7.0 已知限制与五家通道口径收口`。`git show e479298:docs/limits/cost-panel.md` = 48 行 / 18 条，**下列 6 条在其内零命中**。

| 行 | 戳的正文 | 引入提交 | 判定 |
|---|---|---|---|
| 20 | A6 零落盘口径内「v0.7.0 起已无禁用占位」「新鲜度口径（v0.7.0）」 | v0.7.0 时已存在 | **该留**（沿革刻度，述旧版变更非本条起点） |
| 22 | schemastery 透传内「v0.7.0 删除的 enabled/forceInCarousel…」 | v0.7.0 时已存在 | **该留** |
| 29 | settings 可达性内「（v0.7.0 起设置卡不再提供密钥/网关输入）」 | v0.7.0 时已存在 | **该留** |
| 30 | 凭据只读「（v0.7.0 收口 + 2026-11-16 裁决）」 | `6e737b8`（本 spec） | **建议改**：v0.7.0 当时该条题为「凭据在卡上没有任何写入面（v0.7.0 收口）」，而本条主体（需求 2.7 + 实例凭据弹层）是本 spec 的；口径含混，应写「v0.8.0 收口（凭据写面早在 v0.7.0 已关闭）」或改 0.8.0 |
| 31 | 连续失败不再有自动禁用兜底「（v0.7.0 语义变更）」 | v0.7.0 时已存在 | **该留** |
| 47 | 实例增删改会触发插件重挂「（v0.7.0 起，据实登记）」 | `4958f8f`（本 spec） | **该改 v0.8.0**：`/instances*` 端点在 v0.7.0 根本不存在 |
| 51 | 旧 provider 行三个字段「实例化后无卡面写入面（v0.7.0 起）」 | `a3cb078`（本 spec） | **该改 v0.8.0**：实例化本身是本 spec 的变更 |
| 53 | 侧栏折叠态不显示额度条「（v0.7.0 起）」 | `b4b63d6`（本 spec） | **该改 v0.8.0**：额度条是本 spec 任务 7.2 落地 |
| 55 | `document.hidden` 两处各自实现「（v0.7.0 起，据实说明）」 | `b2e11f0`（本 spec，引 review-7.2.md） | **该改 v0.8.0**：所涉 `sidebar-strip-panel.tsx` 是本 spec 文件 |
| 56 | 新增实例弹窗二级下拉偏离「（v0.7.0 起）」 | `f589958`（本 spec） | **该改 v0.8.0** |

**结论清单**：该改 = 47 / 51 / 53 / 55 / 56（5 条，一律 `v0.8.0`）；建议改 = 30（注明沿革）；该留 = 20 / 22 / 29 / 31。同文件内本 spec 条目已有一批写 `v0.8.0`（54/57–64），5 条写 `v0.7.0` 属**同 spec 内自相矛盾**，不能按沿革解释。

## 三条待裁决意见

1. **仓根 `README.md:12`**：改动准确（旧「provider 余额轮播 + 设置页配置卡」→「Config Provider 实例额度条 + 设置页实例卡」），且根 README 已无其它旧口径，**认可**。
2. **6 处 v0.7.0 戳**：不同意「沿革保留」。**5 条必须改 `v0.8.0`**（L47/51/53/55/56，理由见上表），L30 建议注明沿革。
3. **「无 adapter」收紧**：与代码一致，**认可**。`isCompatiblePair` = `panelChannelOf(kind) === sourceProviderId`（`instance-ops.ts:127-128`），`panelChannelOf` 只认面板五家（`:116`），`sourceProviderId` 枚举派生自 `PANEL_PROVIDERS`（`config.ts:160`）→ 创建面 `incompatible-kind` 加不进来；`spec === undefined` 分支 `status:'unsupported'` 零请求（`balance-scheduler.ts:605-609`）→ 若将来放开通道则恒无数据。条目把两条路径都写了，比票面原话更准；`tasks.md` 的收窄表述与之逐点对应。

## 门禁（全包，自跑）

| 门 | 命令 | RC | 关键输出 |
|---|---|---|---|
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | 0 | `tsc --noEmit` |
| test | `pnpm -C packages/dsh-cost-panel test` | 0 | `Test Files 57 passed (57)` / `Tests 1354 passed (1354)` |
| build | `pnpm -C packages/dsh-cost-panel build` | 0 | host + client 两次 Build complete |
| lint | `pnpm lint` | 0 | oxlint `--deny-warnings` 无输出 |
| fmt:check | `pnpm fmt:check` | 0 | `All matched files use the correct format.`（614 files） |
| check:repo | `pnpm check:repo` | 0 | 「check:repo通过（扫描 18 段 / 9 包）」 |
| check:standards | `pnpm check:standards` | 0 | 「check:standards通过（19 个族登记）」 |

`-- <name>` 过滤不生效的证明不需要额外跑：`packages/dsh-cost-panel/package.json` 的 `test` 脚本就是 `vitest run`（无参数透传口），多给的位置参数被忽略，故「全包 1354 例」即等价证据（与 `AGENTS.md` 的仓内既有事实一致）。

## 机械检查

- 占位标记：改动文件 `grep -n 'TBD\|TODO\|FIXME\|HACK\|XXX'` 零命中。
- 密钥：改动全为版本与文档，无新增密钥/凭据字面量。
- 边界：改动 = `docs/limits/cost-panel.md`、包 `README.md`、`package.json`、`src/version.ts`、`tests/version.spec.ts`（+ 控制器改的根 `README.md`、`tasks.md`），**零行为代码**，在 10.4 边界内；`tasks.md` 只被控制器改 1 行、与代码事实一致，不计越权。
- RED 证据：本任务为版本/文档类，无行为改动，RED 判 N/A（版本断言用例已随改动转绿，`tests/version.spec.ts:27` 断言 `0.8.0`）。

## 发现（按严重级别）

**I1（Important，必须修）README 抬头段被拆断**：`packages/dsh-cost-panel/README.md:5-13` 现文为「…+ 一种额度类型 + 一份凭据」空行后接 `- 一组三窗口阈值，同一个 provider 可以有多个实例。侧边栏 …槽常驻`。首段句子悬空、列表项从半句开始。实现者回执第 56 行自述要写的是「…+ 一份凭据 + 一组三窗口阈值，同一 provider 可有多个实例」的整句。整改：把「一组三窗口阈值，同一个 provider 可以有多个实例。」并入首段，删除误插的 `- ` 标记。

**I2（Important，必须修）5 条 v0.7.0 戳与发布版本不符**：见上表 L47/51/53/55/56，一律改 `v0.8.0`。

**S1（Suggestion）** `docs/limits/cost-panel.md:30` 的「（v0.7.0 收口 + 2026-11-16 裁决）」含混：本条主体（需求 2.7 / 实例凭据弹层）属本 spec，建议写成「（v0.8.0 收口；凭据写面早在 v0.7.0 已关闭）」。
**S2（Suggestion）** `docs/limits/cost-panel.md:59`（5.4/5.6 条）引 `cost-panel-settings-card.tsx:383` 作 10.2 的接线行，实测 383 行是别的用例注释，实际接线在 `:418`（`providerCandidates={state.providerCandidates}`）。本票做了错行号清扫（`store.ts` / `scheduler.ts` 两处已对），漏了这一处。
**S3（Suggestion）** ①`docs/limits/cost-panel.md:22` 引 `tests/shared/config.spec.ts` 已不存在（`627edf2` 已迁至 `tests/behaviors/config.spec.ts`，与包 README:199 口径不一致）；②`docs/limits/cost-panel.md:37` 与 `:52` 的「C1–C6」实为 C1/C2/C2b/C3/C3b/C4b/C5/C6（无 C4）；③「实例读数不落盘」条把 `commit()` 调用点写成 `:520-528`（那是 `commit` 定义处），实际调用在 `:540`（`execute`）与 `:553`（`refreshProvider`）——实质结论（`executeInstances` 不写盘）不受影响。
**FYI** 实现者回执第 13 行「`git status --porcelain` 恰 5 个文件」与当前 7 个 tracked 改动不符：差额正是控制器后加的两处（根 `README.md`、`tasks.md`），非实现者越权。

## 整改要求（放行前置）

1. 修 I1（README 抬头段合回整句，去掉误插列表标记）。
2. 修 I2（L47/L51/L53/L55/L56 五处戳改 `v0.8.0`）。
3. 建议同轮顺手处理 S1–S3（各一处，改动极小）。

SUMMARY：版本 lockstep 与文档主体成立、七门禁全绿，但 README 抬头被拆坏 + 5 条发布版本戳写错，须整改后复评。
