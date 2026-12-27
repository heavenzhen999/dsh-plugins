RC=0 ｜ 失败清单：无 ｜ 原始输出：`task-back/validate-full.log`（首行 RC + 末行退出码，故此处不复述）

# 11.1 全量套件与覆盖矩阵 — 特性级校验证据

- 特性：`20261114-cost-panel-config-providers`（spec 目录 = `.kiro/specs/20261114-cost-panel-config-providers/`）
- 被校验实现：1.1–1.3、2.1–2.2、3.1–3.4、4.1–4.3、5.1–5.6、6.1–6.3、7.1–7.3、8.1–8.3、9.1、10.1–10.4（共 32 张票，`tasks.md` 全勾）
- 未勾票：11.1（本票）、11.2、11.3（收尾）；原 7.4 折叠态已由 2026-11-17 裁决移出本 spec，见 §H
- 证据采集时刻：2026-11-17T16:47+08:00，worktree `auto-50d60526`，代码在证据产生后零改动

## 结论：MANUAL_VERIFY_REQUIRED

**理由（写清，不美化）**：

1. 七道门禁全绿（RC 全 0，1354 例全过），无阻塞缺陷；需求面 38 条**全部满足**（2.7 为已裁决不实现，按 §E 口径不计缺口）——不构成 `NO-GO`。
2. 唯一没取到证据的是**运行时存活（冒烟启动）**：本 worktree 无 `dsh` CLI（`command -v dsh` 空），`pnpm smoke`（`node scripts/smoke.mjs`，在临时 `DSH_HOME` 里真 boot 一次 web 服务）跑不起来；`docs/limits/cost-panel.md:43` 也把人工验收 `R-14` 登记为待人工执行。
3. 结论取 `MANUAL_VERIFY_REQUIRED` 而非 `GO`，依据是 `kiro-validate-impl` 的严格最终闸门与 D 条原文：「所有集成检查都通过才返回 GO」「若无法确定可信的冒烟命令，或所需运行时环境不可用 → MANUAL_VERIFY_REQUIRED」。冒烟此刻不是「通过」，而是「无法执行」，把未执行的检查记成通过就是拿空白冒充证据。**改判条件只有一条**：在带 `dsh` CLI 的环境跑一次 `pnpm smoke` 得 `RC=0`，本结论当场改判 `GO`——除此之外本 feature 已无任何缺口。
4. 需求 2.7 不判「未满足」——已裁决不实现，出处见下表（`docs/limits/cost-panel.md:30` + `tasks.md:112`）。

**阻塞项：0 条。** 未满足需求 ID：**无**。统计：满足 **37** / 部分满足 **0** / 未满足 **0** / 不实现（已裁决）**1**，共 **38** 条。

## A. 全量证据（一跑到底，不各跑一次）

七道门禁在**同一次** bash 调用里串行跑完，全文落盘 `task-back/validate-full.log`（首行 RC + 失败清单，末行退出码），此处只引关键读数：

| # | 命令 | RC | 关键读数 |
| --- | --- | --- | --- |
| 1 | `pnpm -C packages/dsh-cost-panel typecheck` | 0 | `tsc --noEmit` 无输出（零诊断） |
| 2 | `pnpm -C packages/dsh-cost-panel test` | 0 | `Test Files 57 passed (57)` / `Tests 1354 passed (1354)` |
| 3 | `pnpm -C packages/dsh-cost-panel build` | 0 | `tsc -p tsconfig.build.json && tsdown` 通过（日志 89–126 行） |
| 4 | `pnpm lint` | 0 | `oxlint --deny-warnings packages scripts` 无输出（零告警） |
| 5 | `pnpm fmt:check` | 0 | `All matched files use the correct format.`（614 files） |
| 6 | `pnpm check:repo` | 0 | `check:repo通过（扫描 18 段 / 9 包）` |
| 7 | `pnpm check:standards` | 0 | `check:standards通过（19 个族登记）` |

失败明细段为空（日志 149–150 行），门禁汇总 `typecheck=0 … check:standards=0`，末行 `退出码=0`。

### A.2 机械扫描（`kiro-validate-impl` 步骤 3 B/C/D）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| B. `TBD\|TODO\|FIXME\|HACK\|XXX` 残留 | **CLEAN**（0 命中） | `grep -rnE` 覆盖 `packages/dsh-cost-panel/src` + `tests` |
| C. 硬编码密钥 | **CLEAN** | 命中项全为「读既有字段」形态（如 `src/behaviors/balance-scheduler.ts:330` `const apiKey = typeof row?.apiKey === 'string' ? row.apiKey : ''`），无字面量密钥；凭据明文不进配置的口径见 `docs/limits/cost-panel.md:30` |
| D. 运行时冒烟 | **MANUAL_REQUIRED** | `command -v dsh` 为空，`pnpm smoke` 无法在本 worktree 执行（需带 `dsh` CLI 的环境） |

## B. 需求覆盖矩阵（38 条，逐条）

口径说明两条：① `requirements.md` 的验收标准实际是 **38 条**（1.1–1.7 七条、2.1–2.7 七条、3.1–3.3 三条、4.1–4.5 五条、5.1–5.7 七条、6.1–6.4 四条、7.1–7.5 五条），不是派单里写的 40 条——派单口径多算了 2 条，以 `requirements.md` 逐条清点为唯一真源。② 所有实现位均 `grep`/`read` 核实过行号，测试位均取自 spec 文件里的 `it()` 原文名。

| 需求 | 实现位（file:line / 函数） | 测试位（spec: `it()` 名或编号） | 判定 |
| --- | --- | --- | --- |
| 1.1 | `client/settings/cost-panel-settings-card.tsx:433`（新增行）、`:144`（`addOpen`）、`:458`（弹窗挂载） | `settings.spec.tsx` A4「可写时同一位置可点」、A3「弹窗开关由设置卡持有：开→关→再开→再关」 | 满足 |
| 1.2 | `client/settings/add-provider-dialog.tsx:92-106`（两级选择→`onConfirm`）、`:168` `disabled={!ready}` | `add-provider-dialog.spec.tsx` C1/C2/C3/C4/D5/D6 | 满足 |
| 1.3 | `cost-panel-settings-card.tsx:274-286`（`createInstance`→api→reload）、`routes/instance-collection.ts:59` | `add-instance-chain.spec.tsx` N1；`routes/instances-integration.spec.ts`「创建：响应回声新实例，随后 /state 出现同一实例」 | 满足 |
| 1.4 | `add-provider-dialog.tsx:132`（`instanceNoProviders`）、`:152`（`instanceNoKinds`）、`:168` | `add-provider-dialog.spec.tsx` C5「三档缺项各自点名」、C6 | 满足 |
| 1.5 | `routes/shared/instance-ops.ts:185` `defaultLabelFor`（基名=`PROVIDER_LABELS`；重名自 ` 2` 起取最小空位） | `instances.spec.ts` L1；`routes/shared/instance-label.spec.ts` L1/L2；`add-instance-chain.spec.tsx` N2 | 满足（附登记边界：全空白名不算缺名，`docs/limits/cost-panel.md:32`，与 1.3「原样保存」的冲突已裁决登记） |
| 1.6 | `config-provider-card.tsx:279`（失焦提交 `onRename`）、`:187` `ProviderNameSegment`（provider 段只读） | `config-provider-card.spec.tsx` C5「点击名字进入编辑态；失焦提交」、C6、C7 | 满足 |
| 1.7 | `config-provider-card.tsx:197-226`（props 无改写 provider 的通道）、`routes/instance-item.ts:22`（PATCH 只受理三字段） | `config-provider-card.spec.tsx` P3/P3b；`add-provider-dialog.spec.tsx` D5/D6；`instances.spec.ts`「运行期投 sourceProviderId → 400 immutable-field」 | 满足 |
| 2.1 | `behaviors/config.ts:157` `instanceSchema`、`:197` `configProviders: instanceArraySchema`（数组、无默认值）；`shared/config.ts:124,274` | `behaviors/config-providers-migration.spec.ts`、`config-providers-migration-matrix.spec.ts`；`instances.spec.ts`「成功：落盘新数组…」；`scheduler-instances.spec.ts:113`（同 provider 两实例） | 满足 |
| 2.2 | `routes/instance-item.ts:22`（PATCH 只改目标）、`routes/shared/instance-ops.ts:302` `applyPatch` | `instances.spec.ts:524`「只改目标实例的三个字段，其他实例字节级不变」；`config-provider-card.spec.tsx` C11 | 满足 |
| 2.3 | `config-provider-card.tsx:187` `ProviderNameSegment`（只读 provider 段）+ `:228` 卡体两段名 | `config-provider-card.spec.tsx` C1「首行元素顺序」、C2「provider 前缀段只读」、P2 | 满足 |
| 2.4 | `behaviors/credentials.ts:451/476`（`resolveInstanceOwnCredential`/`resolveInstanceCredential`）、`routes/state.ts:94`（`credentialConfigured`）、`config-provider-card.tsx:375` | `state-instance-credentials.spec.ts` R1/R2/R3；`credentials-instance-own.spec.ts` N1–N5；`config-provider-card.spec.tsx` C14/C15/C15b | 满足 |
| 2.5 | `routes/instance-item.ts:22`（每次 PATCH 即落盘）、`cost-panel-settings-card.tsx:262-295` | `instances.spec.ts:524/552`；`config-provider-card.spec.tsx` C11「阈值编辑只作用本实例」、C12 | 满足 |
| 2.6 | 卡内可访问控件只有改名/删除/凭据 — `config-provider-card.tsx:197-226` 的 props 闭集 | `config-provider-card.spec.tsx` C13「卡内可访问按钮集合恰好=改名/删除/凭据；不含保存或放弃」；`settings.spec.tsx` R1「无 Save / Discard」 | 满足 |
| 2.7 | 本 spec **不实现**：`client/settings/credential-dialog.tsx` 只做只读展示 + 指引（零可编辑控件） | `credential-dialog.spec.tsx` N1/N5/N8、F1（关闭后 `updateInstance` 计数 0） | **不实现（已裁决）** — 出处：`docs/limits/cost-panel.md:30`、`tasks.md:112`（2026-11-16 用户拍板） |
| 3.1 | `routes/instance-item.ts:22`（DELETE 只移除目标）、`instance-ops.ts:311` `indexOfInstance` | `delete-chain.spec.tsx` D1「两条删首条：剩余恰为 1，存活实例 quota 逐字不变」；`instances-integration.spec.ts`「删除：列表缩短，剩余实例逐字节不变」 | 满足 |
| 3.2 | `cost-panel-settings-card.tsx:385`（空态）；删空写 `[]`（非 `unset`）使迁移闸门不复开 — `instance-item.ts` + `shared/config.ts:274` | `delete-chain.spec.tsx` D2「2→1→0 每步断计数，终态两处空态同帧」；`instances-integration.spec.ts:432`「删除最后一个实例：/state 回到空态，且旧 providers 痕迹不被迁移复活」；`instance-strip-card.spec.tsx` E1 | 满足 |
| 3.3 | `routes/instance-item.ts:33/39`（`500 write-failed`，写缝「抛错=一字节未写」）；`cost-panel-settings-card.tsx:295-300`（先摘再读、重读失败不回滚） | `delete-chain.spec.tsx` D3「写缝失败：实例仍在原处、原因提示落列表区」、D4「重读失败不解回」 | 满足 |
| 4.1 | `client/behaviors/instance-kind.ts:40` `isInstanceBroken`（候选求交）；`config-provider-card.tsx:232,284` | `config-provider-card.spec.tsx` C18/C18b；`routes/state-provider-candidates.spec.ts`；`recovery-three-face.spec.tsx` C1 | 满足 |
| 4.2 | `config-provider-card.tsx:234`（`locked = disabled || broken`）、`:279-291`（损坏时零写面）、`:391` | `config-provider-card.spec.tsx` C19/C19b/C20/C22/C24 | 满足 |
| 4.3 | `behaviors/balance-scheduler.ts:663-678`（损坏实例不进队列；`status:'disabled'`、零请求） | `scheduler-instances.spec.ts:160`「损坏实例不进队列：一个损坏 + 两个正常」 | 满足 |
| 4.4 | `config-provider-card.tsx:451`（`instanceBrokenNote`）+ 无就地修复操作 | `config-provider-card.spec.tsx` C23「恢复说明逐字等于 KEY.instanceBrokenNote…且不提供就地修复」 | 满足 |
| 4.5 | `routes/state.ts:311`（每轮恒下发候选）+ `isInstanceBroken` 重算 + `balance-scheduler.ts:678` | `scheduler-recovery.spec.ts` R1/R2/R3；`recovery-three-face.spec.tsx` C1/C2/C3 | 满足 |
| 5.1 | `client/panels/instance-strip-card.tsx`（高度恒 `--dcp-card-h`）+ `sidebar-strip-panel.tsx:139`（折叠态 `return null`） | `instance-strip-card.spec.tsx` H1/H2（高度恒定）；`sidebar-strip-panel.spec.tsx` S1d（折叠态不残留节点） | 满足（**折叠态不属本 spec 需求面**，裁决出处：`docs/todo/20261117-cost-panel-strip-collapsed.md` 的「范围归属（2026-11-17 裁决）」段） |
| 5.2 | `instance-strip-card.tsx` 首行=状态点+实例名+刷新时间、次行=各窗口读数 | `instance-strip-card.spec.tsx` R1/R2/R3 | 满足 |
| 5.3 | `instance-strip-card.tsx:421`（`instancePager` 第 n/m）、`:430`（`pagerDot`/`pagerOn`）、左缘竖条 | `instance-strip-card.spec.tsx` C1–C5；`sidebar-strip-panel.spec.tsx` A1/A2 | 满足 |
| 5.4 | `sidebar-strip-panel.tsx:143`（不给 `key`，只改内容不重建）+ store 单源 | `instance-strip-card.spec.tsx` S2/S2b/S2c/S3b；`three-face-consistency.spec.tsx` C5 | 满足 |
| 5.5 | `instance-strip-card` 的 `onOpenDetail` → `panels/register.ts` 注册面接 `InstanceDialog` | `sidebar-strip-panel.spec.tsx` D1「点额度条打开详情：弹层出现，且逐条列出全部实例」；`instance-strip-card.spec.tsx` N1 | 满足 |
| 5.6 | `instance-strip-card.tsx` 空态（`instanceEmpty`+`instanceToSettings`）+ `openSettings` 注入 | `instance-strip-card.spec.tsx` E1/E2；`sidebar-strip-panel.spec.tsx` D6/D7/D10 | 满足 |
| 5.7 | `client/behaviors/instance-quota.ts:176` `stripReadingOf`（`undefined`→无读数）、`:202` `instanceReadingOf` | `instance-strip-card.spec.tsx` D4/D5/S4/S5；`client/settings/readout-instance.spec.ts`「非 ok 的每一档都写破折号」 | 满足 |
| 6.1 | `client/panels/instance-dialog.tsx:239/266`（逐实例段）、`:101` `thresholdTextOf` | `instance-dialog.spec.tsx`「provider 名、实例名与额度类型胶囊都取自投影」「阈值行文本由该实例自己的三窗口下限拼出」「绝对余额段只出 1 个数值且无阈值行」 | 满足 |
| 6.2 | `instance-dialog.tsx:240`（props 直读 store 快照，无本地缓存） | `instance-dialog.spec.tsx`「换一份投影后段内读数与阈值行逐字段跟着变」；`sidebar-strip-panel.spec.tsx` D11「打开期间更新走跨层路径」 | 满足 |
| 6.3 | `instance-dialog.tsx` 关闭/Esc 只调 `onClose`（零写） | `instance-dialog.spec.tsx`「打开后关闭：实例投影逐字段不变、无任何写请求」「Esc 同样只关闭」；`sidebar-strip-panel.spec.tsx` D2 | 满足 |
| 6.4 | `instance-dialog.tsx:183`（损坏段只出 `instanceBrokenNote`） | `instance-dialog.spec.tsx`「损坏段内控件数为 0，且读数/阈值/胶囊都不出现」「每个实例段的控件数都是 0」 | 满足 |
| 7.1 | `shared/protocol.ts:286` `quota?: InstanceQuotaView`（读数挂在实例上，三面同源：`settings/readout.ts:33`、`instance-quota.ts:176`、dialog `stripReadoutOf`） | `three-face-consistency.spec.tsx` C1/C2/C2b/C4a/C4b | 满足 |
| 7.2 | `client/behaviors/store.ts:225`（`/state` 整体落快照）、`:105` `dropInstance`、`:90` `reload` | `three-face-consistency.spec.tsx` C5「新增→一次刷新三面同加一条；删除→三面同减一条」；`store.spec.ts`「一次刷新内反映新增/删除」 | 满足 |
| 7.3 | `instance-quota.ts` 非 `ok` 一律不落地数值、原因走 code；`config-provider-card.tsx:411` 走 `readoutText` | `three-face-consistency.spec.tsx` C3/C6/C4a；`readout-instance.spec.ts:60/76`；`instance-strip-card.spec.tsx` S1 | 满足 |
| 7.4 | `behaviors/balance-scheduler.ts:113`（定时 tick 按实例）、`:238`（`refreshNow` 按实例） | `scheduler-instances.spec.ts:113/238/258`；`store.spec.ts`「refreshNow 立即落 state」 | 满足 |
| 7.5 | `client/settings/cost-panel-settings-card.module.css`（`:root` 浅色 + 深色块镜像 `--dcp-*`） | `tests/client/components/settings/tokens.spec.ts:312/316`（浅/深各 4 组组合实测 ≥ 4.5:1）、`:322`（组件零字面量色值） | 满足 |


## C. 跨任务一致性核对（同一契约的实现 / 测试 / 文档三面）

### C.1 `InstanceStateView.quota` 的形状与三面消费点

- **类型面**：`shared/protocol.ts:227` `InstanceQuotaView`（`status` / `reason?` / `fetchedAt` / `windows?` / `remaining?` / `currency?`），`shared/protocol.ts:286` `quota?: InstanceQuotaView`（读数**挂在实例上**，不另立 id→读数表）。两档语义写成注释：`undefined` = 本面不下发 → 按无数据渲染；`status:'disabled'` = 本轮**未发起请求**（损坏实例）。
- **host 组装单点**：`routes/state.ts:157` `buildInstanceViews` → `behaviors/balance-scheduler.ts:284` `instanceQuotaOf`；`/state`（`state.ts:311`）、写端点回包（`state.ts:177` `buildInstanceListResponse`）与 `/refresh` 三条出口共用同一份组装（`protocol.ts:82` 注释逐字这么写）。
- **三面消费点**：设置卡 `config-provider-card.tsx:411` → `settings/readout.ts:33` `readoutText` → `instance-quota.ts` `readoutCellText`；额度条 `instance-strip-card.tsx:36` `usableWindowsOf` / `stripReadoutOf`（`quotaOf` 由 `client/index.ts:178` 注入）；详情 `instance-dialog.tsx:189` `stripReadoutOf`。
- **测试面**：`scheduler-instances.spec.ts:293`（投影纯函数：已用→剩余、金额、失败态）、`readout-instance.spec.ts:39-100`、`three-face-consistency.spec.tsx` C1/C6、`store.spec.ts:157`（`/refresh` 应答带 instances）。
- **文档面**：`docs/limits/cost-panel.md:52`（读数已接线、两个单点位置）、`:63`（只进内存不落盘 → 首帧无数据）、`:64`（`providers[].balance` 与 `dataAsOf` 不得当实例读数）。
- **判定：无矛盾。** 形状在类型/组装/三面消费/测试/文档五处指向同一对象，`undefined` 与 `disabled` 两档在注释与 `stripReadingOf` / `readoutText` 的非 `ok` 分支里一致表达。

### C.2 `providerCandidates` 的语义（`[]` = 已知的空 vs 缺席 = 不知道）

- **类型面**：`protocol.ts:295/305-317` — 可选字段；注释「旧 host 不下发该键时 client 归一仍成立；host 组装点**恒**下发（空发现 = `[]`，不省略键）」。
- **判定面**：`instance-kind.ts:40-46` — `undefined` → **不损坏**（不知道 ≠ 坏）；`[]` → **损坏**（host 明确报告无任何发现）。
- **归一/兼容面**：`client/behaviors/api.ts:375-383` — 缺席 → `[]`，并就地写明与判定函数的分叉理由与「组合不可达」（host 与 client 同一次构建、版本唯一）。
- **host 面**：`routes/state.ts:72` `buildProviderCandidates`（空发现 → `[]`）。
- **测试面**：`store.spec.ts:399/636`（缺键 → `[]` 而不是 `undefined`）、`config-provider-card.spec.tsx` C18b（候选为空 = 损坏；他人 provider 不算）。
- **文档面**：`docs/limits/cost-panel.md:59`（缺席 fail-open 的历史缺口 + 10.2 补的接线行 `cost-panel-settings-card.tsx:418`）。
- **判定：无矛盾，但有一处已知取舍。** `undefined`（不知道）这一支在 client 归一后**不可达**：`api.ts` 恒把缺席折成 `[]`，于是「不知道」在实际装配下不存在。三处（类型注释、`api.ts` 归一注释、`docs/limits:59`）都把这个取舍写出来了且理由一致，故判「一致」；残留风险是 `docs/limits:59` 末句已登记的「`getActive` 生产接线无测试钉住」。

### C.3 失败原因的落点口径（额度条与详情逐字相同、设置卡写 `—`）

- **实现面**：原因文案由 `instance-quota.ts` 的 `stripReadoutOf` 单点产出（条与详情共用）；设置卡走 `readoutText` → `readoutCellText`，非 `ok` 一律 `—`（不写 0、不写空串）。
- **测试面**：`three-face-consistency.spec.tsx` C3「条与详情的原因文案逐字相同；设置卡三格写设计稿的无数据口径，不写 0」、C2/C2b（设置卡不染色，条与详情同 `toneClassOf`）、C6（金额类失败同结论）。
- **文档面**：`docs/limits/cost-panel.md:35`（四句：三面同结论 / 原因只在两处逐字 / 设置卡 `—` 的设计理由 / 档位色只在两处）。
- **任务面**：`tasks.md:221`（10.1 票面同一口径）。
- **判定：无矛盾。** 实现单点、测试三面互比、文档与票面四处表述可逐句对齐。

### C.4 版本锁步（0.8.0 五处）

| # | 点位 | 实测值 |
| --- | --- | --- |
| 1 | `packages/dsh-cost-panel/package.json:3` | `"version": "0.8.0"` |
| 2 | `src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.8.0')` |
| 3 | `tests/version.spec.ts:27` | 断言 `PLUGIN_VERSION.version === '0.8.0'` |
| 4 | `packages/dsh-cost-panel/README.md:3` | `> 当前版本：**v0.8.0**` |
| 5 | `docs/limits/cost-panel.md:3` | `> 对应当前版本：**v0.8.0**` |

**判定：五处逐字同值**，`tests/version.spec.ts` 三条用例（常量与 `package.json` 一致 / 短名 / 字面量回归）在 1354 例内全绿。

### C.5 折叠态：一处已消解的口径冲突（2026-11-17 裁决后）

- 原冲突：tasks.md 7.4 要求折叠列必须有可见额度位，而 `docs/limits/cost-panel.md:53` 把「折叠态不显示额度条」登记为已知限制；实现在 `sidebar-strip-panel.tsx:139` 返回 `null`，`sidebar-strip-panel.spec.tsx` S1d 把该形态钉成期望。
- 现状：7.4 已从 `tasks.md` 删除（`grep -n '7\.4' tasks.md` 只剩 `_Requirements: 4.3, 6.1, 7.4_` 这类需求 ID 引用，无任务行），折叠形态转为独立后续票（输入见 `docs/todo/20261117-cost-panel-strip-collapsed.md` 的范围归属段）。实现、测试、docs 三者本就一致，冲突来自一件未派票的规划件，现在只剩一本账。
- 判定：**无矛盾。** `design.md:107/171` 把折叠态列为挂载面的承接项（无形态规定、无验收标准），显式 `return null` + 限制登记即该承接项的落地。

## D. 设计端到端对齐核对（`design.md` 的组件与契约 → 代码落点）

| design.md 契约 | 代码落点 | 结论 |
| --- | --- | --- |
| `ConfigProviderKind` 六项（`:151`） | `shared/types.ts:303` `[...PANEL_PROVIDERS, 'opencode']` | 有落点 |
| `ConfigProviderInstance{id,label,sourceProviderId,kind,credentialRef,thresholds}`（`:152`） | `shared/types.ts` 接口 + `behaviors/config.ts:157` `instanceSchema` | 有落点（六字段齐） |
| schema `configProviders` **不带默认值**（`:153-155`） | `behaviors/config.ts:197`；默认值 `:216` 刻意不预填 | 有落点 |
| `resolveInstanceCredential(instance, ctx)`（`:159`） | `behaviors/credentials.ts:476`（另 `:451` own-ref 判定） | 有落点 |
| 设置卡「实例列表 + 新增行 + 弹窗开关」（`:163`） | `cost-panel-settings-card.tsx:385/433/144/458` | 有落点 |
| `config-provider-card.tsx` props `{instance, broken, onRename, onEdit, onDelete, onCredential}`（`:164`） | 实际 `{instance, thresholds, t, disabled, statusOf, onThreshold, onRename, onDelete, onCredential?, providerCandidates?}`；`broken` **不外部传入、按候选内部派生**（`:232`） | **漂移（非阻塞）**：与 `:184`「`broken` 是派生状态」一致，与 `:164` 的 props 清单不一致——design 自身两句互斥，实现选了链路正确的一侧（卡内派生，避免调用方各算一次） |
| `add-provider-dialog.tsx` props `{providers, kinds, onConfirm, onCancel}`（`:165`） | 同上 + 平台注入的 `t` | 有落点 |
| `instance-strip-card.tsx`（`:169`） | 高度恒定 / 单实例 / 轮播 / 空态齐 | 有落点 |
| `instance-dialog.tsx`（`:170`） | 只读逐段投影，损坏段只出说明 | 有落点 |
| `sidebar-strip-panel.tsx` 承接 hidden / 折叠 / 可访问名（`:171`） | 同文件 `:102/139/143` | 有落点（折叠分支返回 `null`，与设计无折叠稿一致；折叠形态已移出本 spec，见 §C.5） |
| `hover-group.tsx` 浮层改为打开 `instance-dialog`（`:108/172`） | **文件不存在**：8.2 把旧浮层整体删除（`tasks.md:194-200`），`panels/` 现只剩 instance-dialog / instance-strip-card / sidebar-strip-panel / register / view | **过期表述（非阻塞）**：design 同一文档里「Modified Files」与 8.2「移除」两种说法并存，实现按 8.2。须就地改写该行（不得另加补丁段落） |
| `balance-footer-card.tsx` 于 8.2 移除（`:171`） | 不存在（已删） | 有落点 |
| `PATH_INSTANCES` + POST/PATCH/DELETE 语义（`:176-178`） | `protocol.ts:40`；`routes/instance-collection.ts:59`；`routes/instance-item.ts:22`；不可权字段由 `instances.spec.ts:602/609` 钉住 `400 immutable-field` | 有落点 |
| 错误信封 `{error:{code,detail?}}`（`:178`） | `routes/shared/route-face.ts:110-111` | 有落点 |
| label 默认命名「基名 ` 2` 起取最小空位」（`:191`） | `instance-ops.ts:185` `defaultLabelFor` | 有落点 |
| 设计 token 真源镜像（`:216-231`） | `settings/cost-panel-settings-card.module.css` 的 `:root` + 深色块（`--dcp-*`），`tokens.spec.ts:239/256/312/316` | 有落点 |
| 文案键清单 19 条（`:266`） | `client/i18n/index.ts:101-140`（`KEY`）+ `zh:227+`；`instances-locales.spec.ts` 两侧键集相等且逐字对齐设计台 | 有落点 |
| 目录不新增，沿用五面（`:78`） | `src/` 仍为 shared / behaviors / routes / tools / client | 有落点 |
| New Files：5 源 + 5 测试（`:84-92`） | `ls` 逐一核实，10 个文件全部存在 | 有落点 |

**D 小结**：19 项契约中 17 项逐项有落点；2 项属 design 文本自身过期/自相矛盾（`hover-group.tsx`、card props 的 `broken`/`onEdit`），实现侧均有据可依（8.2 票面 + `design.md:184` 的派生口径）。**没有找不到落点的组件**，也没有反向的孤儿组件（旧 `hover-group` / `balance-footer-card` / `balance-row` 已随 8.2 删除，`provider-panel.tsx` 仍被 `cost-panel-settings-card.tsx:55` 复用，非孤儿）。

另：design 的 Modified Files 表未列「随 8.2 删除」的 `panels/balance-row.*`、`panels/anchor.ts` 与 4.3 引入的 `panels/tokens.ts`，属同一类过期表述，一并记在 §E 的非阻塞缺口里（不改文件，本票只出证据）。

## E. 未满足项清单（未满足 / 不实现 / 校验要件缺口）

| # | 需求 ID / 票号 | 差什么 | 阻塞与否 | 建议承接方式 |
| --- | --- | --- | --- | --- |
| E1 | **需求 2.7（不实现，已裁决）** | 凭据值写入面整条不做（弹层只读 + 指引） | 否（已裁决） | 不为它派票。裁决出处：`docs/limits/cost-panel.md:30`、`tasks.md:112`（2026-11-16 用户拍板）；若将来要做，须先改需求并重划 `R-1-HS-CFG-6` 边界 |
| E2 | 校验要件（非需求条目）：运行时冒烟 | 本 worktree 无 `dsh` CLI，`pnpm smoke` 无法执行（`command -v dsh` 空） | 否（只缺证据，不缺实现） | 在带 `dsh` CLI 的环境人工跑一次 `pnpm smoke` 并回填 RC；与 `docs/limits/cost-panel.md:43` 登记的 `R-14` 人工验收同源。这也是本结论取 `MANUAL_VERIFY_REQUIRED` 的唯一原因 |
| E3 | 收尾票 11.2 / 11.3 | 未勾（本票只出证据，不代勾） | 否 | 由控制器按本证据判 `FEATURE_GO` 后勾 |

**未满足（阻塞性）需求 ID：无。** 需求面 38 条中「部分满足」为 0 条（5.1 经 2026-11-17 裁决改判满足，见 §H）。

## F. 边界审计与阻塞任务

- **This Spec Owns**（design `:22-29`）逐条有落点：`shared/config.ts`（`:124,274`）、`behaviors/config.ts`（`:157,197`）、`behaviors/credentials.ts`（`:451,476`）、`shared/protocol.ts`（`:40,253,286,333`）、`routes/*`（`instance-collection.ts:59`、`instance-item.ts:22`、`state.ts:72/94/157/311`）、`client/settings|panels|i18n`、`docs/limits/cost-panel.md`、README、版本五处。
- **Out of Boundary 未被侵入**（`git log 41a8890~1..HEAD -- packages/dsh-cost-panel/src/tools packages/dsh-cost-panel/src/behaviors/balance` → **0 条提交**）：工具面 `session_usage` / `opencode_go_quota` 未动；adapter 与 registry 未动；`20261113-cost-panel-usage-channels` 的 Command Code / Open Design 通道未动（其提交 `db01769` 早于本 spec 起点 `41a8890`）。
- **依赖方向**：`panels/` 未反向依赖 `settings/` 组件（`instance-dialog.tsx:26-27` 明确取中立判定模块 `behaviors/instance-kind.ts`），判定函数与格式化点都在 `client/behaviors/` 这一层，无向上导入。
- **阻塞任务**：`tasks.md` 中 `_Blocked:_` 命中 **0** 条；**没有 `## Implementation Notes` 节**（文件在 11.3 后结束），故无横切结论待处置。
- **重校验触发器**：实例 schema 字段变（本 spec 内未变）→ 迁移用例与载荷已同步；`harness-providers.ts` 发现来源在本 spec 内**有改动**（`isInstanceDiscovered` 落在 `:238`），损坏态判定已由 `config-provider-card.spec.tsx` C18b + `recovery-three-face.spec.tsx` C1 重核；`design tokens.css` 取值已由 `tokens.spec.ts` 双向比对。

## G. 折叠态（原 tasks.md 7.4）的处置：已移出本 spec

- 裁决（2026-11-17）：折叠形态不在需求面内，**已从 `tasks.md` 删除**，改为独立后续票；`docs/todo/20261117-cost-panel-strip-collapsed.md` 已就地补「范围归属（2026-11-17 裁决）」段（补稿后另立一票、只改挂载面的折叠分支）。
- 本 spec 侧不再有待承接动作：`docs/limits/cost-panel.md:53` 的折叠态条目按**已知限制**交付，`sidebar-strip-panel.tsx:139` 与 `sidebar-strip-panel.spec.tsx` S1d 保持现状。
- 后续票落地时的预期红：形态一改，S1d 必红（它现在把「零渲染」钉成期望），须与 `docs/limits:53` 在同一次提交里就地改写。

## H. 重判记录（2026-11-17 控制器裁决，就地写入）

- 触发：控制器裁决「7.4 折叠态移出本 spec」，要求重判需求 5.1 并重算统计。本次**不重跑门禁**，证据仍是同一次落盘（`task-back/validate-full.log`，代码在证据产生后零改动，与「新鲜」判据一致）。
- 改判内容：需求 5.1 由「部分满足」改判「**满足**」；统计由「满足 36 / 部分 1 / 未满足 0 / 不实现 1」改为「满足 37 / 部分 0 / 未满足 0 / 不实现 1」；§E 撤销原 E1（5.1 折叠态）与原 E2（tasks.md 7.4）两条；结论由「因折叠态缺口 + 冒烟缺证」改为「仅因冒烟缺证」，判定值不变（`MANUAL_VERIFY_REQUIRED`）。
- 依据：`requirements.md` 对折叠形态零命中（`grep -c '折叠\|collapsed\|wide=false' requirements.md` → `0`），5.1 只在需求面上判。
- **与裁决表述的出入（如实记录，不替它辩护）**：`design.md` 并非零命中——`:107` 与 `:171` 各有一处把折叠态列为挂载面承接项。两处都只写「承接」，无形态规定、无验收标准，故不改变 5.1 判定，也不构成实现缺口（显式 `return null` + `docs/limits:53` 登记即该承接项的落地）。
- 裁决出处：`docs/todo/20261117-cost-panel-strip-collapsed.md` 的「范围归属（2026-11-17 裁决）」段；`tasks.md` 已无 7.4 任务行（只剩需求 ID 引用）。
退出码=0
