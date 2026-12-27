---
VERDICT: APPROVED
TASK: 5.1
---

## 核查摘要

- 越界裁决（重点）：`add-provider-dialog.tsx` 只有 1 个 hunk，改的是 `reasonKeyOf` 里的死比较字面量与文案键（`'unsupported'`/旧键 → `'account-credential'`/新键）+ 两段注释；候选来源、两个下拉、显式选择、确认禁用一行未动，**属 5.1 最小面，不算侵入 5.2**。
- `protocol.ts` 证实**仅注释**：`-U0` 两处改动分别在第 233、235 行，均在 `/** … */` 块内，无判据改动。
- 旧文案彻底退役：全仓（排除 `.kiro` 历史与构建产物）无「本面板不支持读数」/`not supported by this panel`，`panelUnsupported`、`instanceUnavailableReasonUnsupported` 键均已删除，只剩新 spec 的反向断言。
- 四态互异且一一对应：`no-credentials`→「凭据不可解析」、`unauthorized`→「未授权」、`error`→「读取失败」、损坏态→`instanceBroken`「已损坏」；来源均为 i18n 字典，无硬编码文案旁路。
- 账号通道文案 `account-credential` 新增（zh 账号登录通道/非 API key；en 真翻译），与 `no-credentials` 不同值，两档映射仍穷举无默认分支。
- 新增 7 例有判别力（S1–S7）：S5 扫全量字典值+键、S2 `Set` 去重、S1 走生产投影 `stripReadingOf`、S6/S7 逐档成对；RED 证据 `impl-5.1.red.log` 7/7 红，断言指向旧实现的真实文案。
- 测试基线等价：`impl-4.2.log` 与 `impl-5.1.log` 的失败文件集与逐文件条数 `diff` 完全相同（12 文件 / 75 条），总数 1858→1865（=+7 新例），零消除零新增。
- typecheck 复跑一次（理由：验收口径「新增必须为 0」）：RC=2、32 条，全部是 `tc-baseline.log` 37 条的子集，消除的恰为 `add-provider-dialog.tsx(98)` 与 `add-provider-dialog.spec.tsx(460,478,500,549)`，**新增 0**；剩余每条都能点名承接（5.3 / 6.3）。

## 发现明细

### 1. 边界裁决：`src/client/components/settings/add-provider-dialog.tsx`（重点核项）

- 改动面（`git diff` 唯一 hunk，第 88–103 行邻域）：`reasonKeyOf` 的比较字面量 `'unsupported'` → `'account-credential'`，返回值由 `KEY.instanceUnavailableReasonUnsupported` → `KEY.instanceUnavailableReasonAccountCredential`，另加两段注释；函数体仍是「两档穷举、不写兜底」，结构未变。
- 未碰 5.2 工作面：候选来源（`providerCandidates`）、第一/第二下拉、两项必选、`canConfirm` / 确认禁用、不可选列表逐条渲染顺序——一行未改。
- 归属判定为 5.1 的理由（三条）：
  1. 5.1 删除 `KEY.instanceUnavailableReasonUnsupported`，该文件是它的**唯一消费点**，不随之改名即留下悬空引用（比改前更坏），属删键的强制连带；
  2. 5.1 任务原文明确「新增账号通道原因文案」，`_Requirements: 2.3` 即「说明它是账号登录通道、不是 API key 通道——文案由 `reasonKeyOf` 选择，不修这里则账号通道条目会落到「凭据不可解析」，两档合并，直接违反 2.3；
  3. `review-4.1.md` 把 `add-provider-dialog.tsx:98` 记在 5.2，是**文件级**归属；本次只做该文件里「原因码→文案」这一列，5.2 的验收项（两下拉语义、显式选择、候选为空禁用确认、逐条可见）仍全部空置，未被提前做掉。
- 结论：WITHIN，不驳回。建议 5.2 落地时保留该映射不变，把测试里的旧变量名一并收口（见发现 4）。

### 2. FYI：`unsupported` 状态位仍在类型面，但文案已彻底退役

`InstanceQuotaStatus`（`protocol.ts:199`）与 `api.ts` 的 `QUOTA_STATUSES` 白名单仍含 `'unsupported'`；`REASON_KEY` 保留该行并**复用** `KEY.panelError`（`instance-quota.ts:117`）。这不是「新旧文案并存」：独立文案键与「本面板不支持读数」已全量消失，只剩一条与失败态同值的兜底映射，且 `design.md:170` 明写「移除 `unsupported` 的读数态文案**或改为失败态复用**」，本实现取了后者（合规选项）。

退役该状态位本身要动 `types.ts:ChannelCode`、`adapter.ts:AdapterFailureStatus`、`api.ts` 白名单与若干测试，属 host 枚举面（`review-3.1.md` 发现 2 已列为跨任务遗面），不在 5.1 的 `InstanceCard` 边界内，故不要求本任务承担。

### 3. FYI：「额度类型」→「读数方案」标签未做（5.1 未覆盖，交 5.2）

`design.md:170` 对同一文件另列了这一项。实现者未做并给了理由：`instances-locales.spec.ts` D3 对设计台 `design/cost-panel-sidebar/add-instance.html` 逐字对账，改名须与 5.2 的弹窗改造 + 设计台快照同批落地。核实：该 spec 当前为绿，强行改名会新增失败，且 5.1 任务原文未含此项（5.2 的「第二下拉列读数方案」才是落点）。判定为正当延后，已在 `impl-5.1.md` 的「范围裁定记录」留痕。

### 4. FYI：测试内残留旧变量名

`tests/client/components/settings/add-provider-dialog.spec.tsx` 的 U4 用例里，变量仍叫 `unsupportedEntry`（值已改为 `reason: 'account-credential'`）。断言逻辑正确，但命名与 5.2 之后接手的人认知相反，建议 5.2 顺手改名。

### 5. Suggestion：en 侧判别力弱于 zh 侧

S2/S3 的四态互异与语义锚点只对 `zh` 做；`en` 仅由 S7 断言两条新键「非空、非中文原文」。若 en 侧把 `unauthorized` 与 `error` 写成同一句，现有用例不会红。补一条 en 四态 `Set` 去重成本极低，可在 5.2 或收尾时加。

### 6. FYI：`disabled` 的用户可见文案与 design 表措辞不同（既有实装）

`design.md:428` 的「用户可见」列写「关联通道已消失」，实装为徽标「已损坏」（`KEY.instanceBroken`）+ 说明句 `instanceBrokenNote`「关联的 provider 已从 DSH 移除…」——「消失」语义由说明句承载。该形态先于本任务存在，5.1 未改动，且任务原文把第四态称作「已损坏」，与实装一致，故不构成缺口。

### 机械检查记录（可复核）

| 项 | 结果 |
| --- | --- |
| 测试 | 未复跑全量（`session-hygiene` §2 与 `kiro-heaven-custom`「验收命令」）。以 `impl-4.2.log`（基线 `1fd1e27f`）与 `impl-5.1.log` 的 `❯ tests/… (N tests \| M failed)` 行比对：12 文件 / 逐文件条数 `diff` 为空；总数 1858→1865，+7 全绿 |
| RED | `impl-5.1.red.log`：`Tests 7 failed (7)`，逐条断言指向旧实现（如 `expected '无公开余额接口' to be '余额获取失败'`、字典含「本面板不支持读数」） |
| typecheck | 本评审复跑一次：`RC=2`、32 条；与 `tc-baseline.log`（37 条）比对为真子集，消除 5 条、新增 0 |
| TBD/TODO/FIXME/HACK/XXX | 改动文件 0 命中 |
| `any` | 改动源码与新 spec 0 命中（仅测试辅助里的 `as keyof typeof zh` 字典查表） |
| 密钥 | 改动 diff 无任何密钥/凭据模式 |
| 边界文件面 | `src/client/{i18n/index.ts, behaviors/instance-quota.ts, settings/add-provider-dialog.tsx}`、`src/shared/protocol.ts`（仅注释）+ 5 个既有测试文件 + 1 个新 spec；无 host 面、无 5.3 展示名文件（`config-provider-card.tsx` 等一行未动） |
| `tasks.md` / 提交 | `tasks.md` 未改；无新提交（工作区改动保留） |
