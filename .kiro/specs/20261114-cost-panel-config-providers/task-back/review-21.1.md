---
STATUS: APPROVED
TASK: 21.1
RC: 0
EVIDENCE: /tmp/review-21.1-test.log
---

# 任务 21.1 · 全量套件与覆盖矩阵（证据票）— 独立评审

## 评审结论

- **VERDICT: APPROVED**
- 一句话总结：证据票五项可观察件全部成立，覆盖矩阵 44 行逐条可点到实现位与测试位，抽查 14 行（跨 7 个需求组）零落空；两处 LOW 属形式与残留标题，不构成证据缺陷。

### 机械项

| 项 | 结果 | 证据 |
| --- | --- | --- |
| Tests | PASS (`RC=0`) | 本评审独立复跑 `pnpm -C packages/dsh-cost-panel test` → `Test Files 61 passed (61)` / `Tests 1383 passed (1383)`，`/tmp/review-21.1-test.log` |
| 全量门禁 | PASS (9/9) | `task-back/validate-batch3.log:766-774` 九行 `ok`，末行 `check:all 通过（9 项）`；`scripts/check-all.mjs:65-68` 失败即 `exit 1`，故 "通过" 蕴含 `RC=0`（未重跑 check:all） |
| 用例计数 | PASS | 同上日志 `:452-453` = `61 passed` / `1383 passed`，与实现者回执逐字一致 |
| TBD/TODO grep | CLEAN (0) | `grep -cE 'TBD|TODO|FIXME|HACK|XXX'` 对 `validate-batch3.md` / `impl-21.1.md` 均 0 |
| Secrets grep | CLEAN (0) | 同一对文件，密钥模式 0 命中 |
| Static checks | PASS | typecheck / check:standards / check:gate / build 均在门禁九项内 `ok` |
| Boundary | WITHIN | `git status --porcelain -uall` 仅三个未跟踪文件，全在 `{spec}/task-back/`；`src/**`、`tests/**`、`tasks.md` 零改动，符合"本票只出证据" |
| Boundary audit | CLEAN | 无上游/下游越界，无隐藏耦合；未把集成行为推入本票 |
| RED phase | N/A | 证据票不改行为代码，无 RED 要求 |
| 运行时冒烟 | 缺件（环境） | 本评审独立复跑 `pnpm smoke` → `RC=1`，`未找到 dsh CLI（ENOENT）`，`/tmp/review-21.1-smoke.log`；与回执同因同果 |

### 五个关键点的裁定

**1. 覆盖矩阵是否真能点到 —— 成立。** 逐条打开 14 行的实现位与测试位（跨 7 个需求组，见"证据明细"），文件全部存在、符号全部命中、引用的用例 ID 全部在对应 spec 文件里真实存在，且用例标题与验收标准语义对得上。未发现"某文件全文""某一节"这类文档级指代。唯一形态差异：11/44 行的测试位含行为描述而非纯 `文件:用例名`——整行如此的 7 行（`4.3`、`6.1`–`6.4`、`7.4`、`7.5`），部分如此的 4 行（`1.3`、`1.4`、`2.1`、`5.7`）；抽查所见这些描述都能对上真实 `it()` 标题（例：`scheduler-instances.spec.ts:159`「损坏实例不进队列：一个损坏 + 两个正常…」、`readout-instance.spec.ts:60`「非 ok 的每一档都写破折号…」），故不判为不合格，只记形态不一致。

**2. 条数口径 —— 实现者的 "44" 成立。** 本评审自行枚举 `requirements.md` 七个 `### 需求 N` 段落的编号项：需求 1 = 12（:21–32）、2 = 7（:38–44）、3 = 3（:50–52）、4 = 6（:58–63）、5 = 7（:69–75）、6 = 4（:81–84）、7 = 5（:90–94），合计 **44**。任务卡与 `validate-batch2.md` 的 "43 条" 确为笔误，**不算缺陷**。另附一条方法学观察见发现 #2：票面给的两条计数命令都得不出 44（一条为 0，一条把"每需求一段"数成 7），口径争议会复现。

**3. 结论是否过度乐观 —— `MANUAL_VERIFY_REQUIRED` 恰当，不应判 `NO-GO`。** 理由：门禁覆盖静态 + 单测 + 构建，全绿；44/44 覆盖无缺口；唯一缺件是**环境**（worktree 无 `dsh` CLI，冒烟连装载都进不去），不是实现失败，判 `NO-GO` 会把环境缺件误记成代码缺陷。同时 `GO` 也不成立：`lib/index.js` 依赖宿主 `dsh web` 装载、`lib/client.js` 依赖浏览器，本环境无法证明运行时面。批一/批二同口径历史一致。**但必须承接**：21.2 的 `FEATURE_GO` 要件里含"运行时冒烟"，21.1 的 MVR 不等于该要件已满足，21.2 不得以"21.1 已出结论"为由跳过它——`validate-batch3.md` §5/§6 已把这条写成"待人工核对项（唯一）"，承接义务已落到纸面。

**4. 跨任务一致性五项 —— 自核两项，均无矛盾。**
- *实例五键*：`shared/config.ts:191-192` 的 `toPlainInstance` 解构 `{ id, label, sourceProviderId, kind, thresholds }`（`thresholds` 另行浅拷，不共享引用）；`shared/protocol.ts:254-264` 的 `InstanceStateView` 前五键同名同序，其后才是派生 `broken` / `quota`。doc `docs/limits/cost-panel.md:30` 与 design.md:202（"没有凭据字段"）同口径。三处一致。
- *`broken` 判定*：`routes/state.ts:190` 与 `:342` 唯一判据 = `!isInstanceDiscovered(instance, active)`，`harness-providers.ts:282` 为该谓词唯一定义；`balance-scheduler.ts:659` 用同一谓词 `continue`；client 侧 `isInstanceBroken` 只读 host 下发布尔。凭据面完全不参与（design.md:266 明文禁止），凭据失效只经 `buildProviderCandidates` 影响候选。三处一致。

**5. 设计对齐 —— 六节全有落点，未发现"设计里有、代码里无"。** `design.md` `## Components and Interfaces`（:197）下恰六节：:199 配置数据 / :208 凭据解析 / :253 provider 发现与候选面 / :308 设置卡 / :314 显示面 / :321 接口契约，逐节在 `src/` 找到落点。更强的反向核对也过了：design.md §Deleted Files 的 7 个路径全部缺席（`credential-dialog.tsx` / `.module.css` / 其 spec / `credentials-instance{,-own}.spec.ts` / `state-instance-credentials.spec.ts` / `design/cost-panel-sidebar/credential.html`），§New Files 的 10 个路径全部在位，`src/client/i18n/index.ts` 的 `instanceCredentialMissing` / `instanceCredentials` 命中 0。仅剩一处命名漂移（发现 #4）。

**6. 那个 LOW 观察 —— 属实，且确属"标题断言旧行为、正文断言新行为"，不是"描述已移除场景"。** `tests/client/components/settings/config-provider-card.spec.tsx:425` 的 describe 标题把"凭据入口"列为该段的**三项内容之一**并挂在「需求 2.2、2.5、2.6」名下，`:426` 的 C8 用例名写"右端凭据入口"；而正文 `:455-458` 断言 `foot.querySelectorAll('button')` 长度为 0、末子节点是 `DL`——即"右端**没有**凭据入口"。标题与断言相反，读者扫用例清单会得出"该行仍有凭据入口"的反向结论，与本仓"同一事实不得新旧并存"相违。定级 LOW（不影响门禁与覆盖有效性，且 21.1 的文件面不含 `tests/**`），列为后续小票整改项。

### 发现

1. **[FYI] 44/43 口径**：44 成立（本评审独立枚举），"43" 为笔误。不需回改 `validate-batch2.md` 历史，但后续引用一律以 44 为准。
2. **[Suggestion] 票面计数命令无法证成条数**：`grep -c '^[0-9]\+\. \*\*' requirements.md` = **0**（验收标准行是不加粗的 `N. `）；`grep -c '^#### 验收标准'` = **7**（每需求一段，不是每条一票）。本次实际成立靠按 `### 需求 N` 分段枚举。建议把票面命令改为分段计数形态，否则 43/44 之争在下一轮还会复现。
3. **[Suggestion] 11/44 行测试位含行为描述而非纯用例名**（整行 7 行：`4.3`、`6.1`–`6.4`、`7.4`、`7.5`；部分 4 行：`1.3`、`1.4`、`2.1`、`5.7`）。这些行没有 `文件:用例名` 的稳定锚，回溯需再读 spec 文件。已在本次抽查中逐条对上真实 `it()` 标题，故不阻断；建议在这些文件下一轮被动改动时补用例 ID 前缀。
4. **[Suggestion] 契约名 design↔code 未逐字对齐**：design.md:280 的 `ProviderCandidateView` 在代码里是 `ProviderCandidate`（`shared/protocol.ts:302`）；design.md:227/234 的两个 `interface` 在 `behaviors/credentials.ts:126/135` 落为 `type` 别名（注释已指回设计名，非静默替换）。矩阵 §4 记"落点齐全"在功能上成立，但名未对齐。
5. **[Suggestion] 原始日志未带退出码包装**：`validate-batch3.log` 首行是 `$ node scripts/check-all.mjs`、末行是 `check:all 通过（9 项）`，无 `RC=`／退出码；票面"首行 RC + 失败清单、末行退出码"由 `validate-batch3.md:1`（`RC=0 ｜ 失败清单：无`）与 `:116`（`exit_code=0`）承担，可以反推（`check-all.mjs:65-68` 成功分支不 `exit`、失败 `exit 1`）但证据链依赖手写摘要。建议下次把 `; echo RC=$?; tail -n N` 的尾巴一并落进 `.log`。
6. **[Suggestion] 标题残留（即回执的 LOW 观察）**：`config-provider-card.spec.tsx:425/426`，见上文第 6 点，建议独立小票改为"无凭据入口"口径。

### 整改

不适用（VERDICT 为 APPROVED）。发现 #2–#6 非阻塞，其中 #6 建议在 21.2/21.3 之前或同批以独立小票收口（本票文件面不含 `tests/**`，不在本票扩围）。

## 证据明细

### 覆盖矩阵抽查（14 行 / 7 组，逐条打开）

| 需求 | 实现位核实 | 测试位核实 |
| --- | --- | --- |
| 1.1 | `client/settings/cost-panel-settings-card.tsx` 含 `data-instance-add` | `tests/client/components/settings/settings.spec.tsx` 含 `'A4 ` |
| 1.5 | `routes/state.ts:111` `buildProviderUnavailable`（:335-336 组装） | `tests/routes/state-provider-unavailable.spec.ts` 含 `U1` |
| 1.6 | `index.ts` 含 `getActive`；`routes/state.ts:32` 导入发现谓词 | `tests/routes/state-provider-candidates.spec.ts` 含 `E6` |
| 1.9 | `routes/shared/instance-ops.ts` 含 `defaultLabelFor` | `tests/routes/shared/instance-label.spec.ts` 在位且实跑 10 例 |
| 2.2 | `routes/instance-item.ts` 含 `PATCH` | `settings.spec.tsx` 含 `'W3 ` |
| 2.4 | `client/behaviors/store.ts` 含 `updateInstance` | `config-provider-card.spec.tsx` 含 `'C16b ` |
| 2.7 | `behaviors/credentials.ts:126/135/238` 三契约齐 | `tests/behaviors/provider-credential-source.spec.ts` 在位 |
| 3.3 | `client/behaviors/store.ts` 含错误码保留 | `tests/client/components/settings/delete-chain.spec.tsx` 含 `'D3 ` |
| 4.1 | `routes/state.ts:190,342` + `harness-providers.ts:282` + `behaviors/instance-kind.ts` `isInstanceBroken` | `config-provider-card.spec.tsx:736` `C18`、`:761` `C18b` |
| 4.3 | `behaviors/balance-scheduler.ts:659` `continue` | `scheduler-instances.spec.ts:159`「损坏实例不进队列…」 |
| 4.5 | 同一判据无状态机（`routes/state.ts:190`） | `tests/client/recovery-three-face.spec.tsx:409` `C1`、`:466` `C2` |
| 4.6 | `harness-providers.ts:282` `isInstanceDiscovered` 不读凭据 | `tests/behaviors/discovery-convergence.spec.ts` 在位；`state-followup-integration.spec.ts` 含 `I2` |
| 5.1 | `client/panels/instance-strip-card.tsx` 含 `data-strip="quota"` | `tests/client/components/panels/instance-strip-card.spec.tsx` 含 `'H1 ` |
| 5.7 | `client/behaviors/instance-quota.ts` 含 `panelNoCredentials` | `tests/client/components/settings/readout-instance.spec.ts:60`「非 ok 的每一档都写破折号…」 |
| 6.1 | `client/panels/instance-dialog.tsx` 含 `data-dialog-provider` | `instance-dialog.spec.tsx:193/221/243` 三标题对应投影/类型胶囊/逐段刷新时间 |
| 7.5 | `cost-panel-settings-card.module.css` 含 `ds-dark-theme` | `tokens.spec.ts:232-297` 六例（含深色语义键与归一化自检） |

补充形态抽查（描述式测试位）：`harness-providers.spec.ts:43/60/398/474`（五家齐全 / 固定顺序去重）、`:437`（账号条目不产出集合成员）、`scheduler-instances.spec.ts:112`（两张同 provider 一轮取数两次）——描述与标题逐条对得上。

### 矩阵完整性

- 表格行 `grep -c '^| [0-9]\+\.[0-9]\+ |'` = **44**；`满足 |$` = **44**。
- 矩阵 ID 集合 = {1.1–1.12, 2.1–2.7, 3.1–3.3, 4.1–4.6, 5.1–5.7, 6.1–6.4, 7.1–7.5}，与 `requirements.md` 七段编号集合逐项相等，无缺无多。
- 缺口清单（§2）写"无"，与 §6"未满足需求 ID：无"一致；结论三选一已取 `MANUAL_VERIFY_REQUIRED`（:109），首行 `RC=0 ｜ 失败清单：无`（:1），末行 `exit_code=0`（:116）。

### 未做/不做的核验

- 未重跑 `pnpm check:all`：按票面"本 feature 生命周期只跑一次全量"，改读 `task-back/validate-batch3.log` 并以 `scripts/check-all.mjs` 的退出语义反推 `RC=0`。
- 证据"新鲜"判据成立：`validate-batch3.log` 生成于今日 05:58；此后 `git status` 显示仅有 `task-back/*.md` 三个未跟踪产物，`src/**`、`tests/**` 无改动，故证据晚于最后一次代码改动。
- 未逐一重跑 44 行对应的每个用例（本票抽查 14 行 + 全包 1383 例整体绿灯已覆盖同一测试面）。
