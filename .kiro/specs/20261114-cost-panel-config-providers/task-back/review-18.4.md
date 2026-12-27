---
VERDICT: APPROVED
TASK: 18.4
RC: 0
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/review-18.4.md
---

## 复审结论

**APPROVED** — 首轮四条 FINDINGS 逐条销账：归一层已按投影契约逐字段重建且旧键不再透传（实测丢弃），
钉它的用例由「恒真空断言」换成「fixture 真塞旧键 + 键集全集断言」，判别力经变异测试实证（把实现改回
`...rest` 即红）；零消费导出已删、`keyResolver` 入参断言已补并可失败；越界面已由控制者在 `tasks.md`
登记且口径与实测一致（19.2/19.3 语义确未提前做）。整改未引入新的漏字段或过紧断言。三条门禁本轮
独立重跑全 0。

复核后仍有 3 条**非阻断**事项（见四）：其中 S1 是回执内部新旧表述并存，S2 是登记面未覆盖全部溢出文件
（不含发现 1 已裁决的实现面），均不影响代码正确性与门禁，不构成驳回理由。

---

## 一、机械检查（本轮独立重跑，未复用实现者日志）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 类型检查 | `pnpm -r typecheck`（`/tmp/review-18.4-tc.log`） | **RC=0**，`grep -c 'error TS'` = **0** |
| 单包测试 | `pnpm -C packages/dsh-cost-panel test`（`/tmp/review-18.4-test.log`） | **RC=0**，**61 文件 / 1440 例**全绿，无 skipped / todo |
| 格式 | `pnpm fmt:check`（`/tmp/review-18.4-fmt.log`） | **RC=0** |
| 占位标记 | 改动新增行 grep `TBD\|FIXME\|HACK\|XXX`（`src` 与 `tests` 分别计） | **CLEAN**（各 0 命中） |
| 硬编码密钥 | `src` 新增行 grep `sk-(proj\|live\|ant)-\|AKIA…\|-----BEGIN` | **CLEAN**（0 命中） |
| 放水式改写 | `tests` 新增行 grep `\.(skip\|only\|todo)\b` | **CLEAN**（0 命中） |
| RED 证据 | `/tmp/impl-18.4-tc-base.log` | **VERIFIED**（15025 B，70 条 `error TS`，命中 `credentials` / `balance-scheduler` / `index` / `instance-ops` / `state` + 10 份用例） |

实质改动面：`git status --porcelain -uall` = **48 tracked 改动 + 4 未跟踪回执**（16 `src` + 31 `tests` +
`tasks.md`），与实现者报告的 48 一致；工作区未见提交，`HEAD` 仍为 `1b12778`（18.3）。

---

## 二、四条 FINDINGS 逐条销账

### 发现 1（Critical）归一层透传旧凭据键 + 恒真空断言 —— **已销账**

- **实现面**：`src/client/behaviors/api.ts:287-310` 的 `normalizeInstanceRows` 已删除 `...rest`，
  改为逐字段重建 `id` / `label` / `sourceProviderId` / `kind` / `thresholds`（`{ ...entry.thresholds }` 浅拷贝）
  \+ 条件展开 `quota` / `broken`。与 `InstanceStateView`（`src/shared/protocol.ts:254-290`）的字段全集
  **逐项对齐，无遗漏**：该契约恰为五必填 + 两个可选，重建面恰好这七项，不多不少。
- **注释与实现一致**：`:205-214` 与 `:278-286` 均改为「旧 host 若仍下发，由重建式组装丢弃」的平实陈述，
  不再有与实测相反的「不校验、不透传」字样；也未引入补丁段落，属就地改写。
- **断言不再恒真**：`tests/client/behaviors/store.spec.ts:352-385` 的 fixture 第一条**真的带**
  `credentialRef: 'LEGACY_REF'`（`:362`）与 `credentialConfigured: true`（`:363`），断言三档：
  ① `Object.keys(...).sort()` **全集相等**（恰为六项）；② `JSON.stringify` 不匹配 `/credential/i`；
  ③ 序列化不含旧值 `LEGACY_REF`。
- **判别力实证（本轮独立复现）**：把实现临时改回 `const { broken, ...rest } = entry` + `...rest` 展开，
  仅跑 `tests/client/behaviors/store.spec.ts` → **RC=1，1 failed / 30 passed**，失败信息直接列出多出的
  `credentialConfigured` / `credentialRef` 两键；还原后文件 `md5` 与备份一致，工作区无残留。

### 发现 2（Important）越界面未登记 —— **已销账（按本轮口径只核登记与一致性）**

- `tasks.md:389` 已登记 `_Boundary override（18.4，已登记）`，列名 3 个 `src/client/settings` + 5 个
  `tests/client/settings` + 4 个 `tests/behaviors`，注明「只做 `InstanceStateView` 去字段的编译连带修正，
  不改语义（凭据入口与文案键的删除归 19.2 / 19.3）」。
- **口径与实测一致**：19.x 语义确未提前落地——`onCredential`（`config-provider-card.tsx:222,233`、
  `cost-panel-settings-card.tsx:425`）、`data-credential-missing`（`:442`）、`KEY.instanceCredentials` /
  `KEY.instanceCredentialMissing`（`:378,448`）全部仍在，卡片只是把标记来源由实例投影换成 provider 级 prop。
- 登记行覆盖的 12 个文件与首轮上报的溢出面逐项吻合。另有 5 个 `src` 文件既不在 `_Boundary_` 字面内、
  也不在登记行内，见四·S2；不阻断。

### 发现 3（Important）零消费导出 `hasUsableReading` —— **已销账**

- 全仓 `rg -n 'hasUsableReading'`（`src` / `tests` 及整仓扫描）**零命中**，导出已彻底删除，无遗孤引用。
- `src/client/behaviors/instance-kind.ts` 的模块注释与 `isInstanceBroken` 段未被波及；同文件另一处
  红线注释已就地改写为「不看取数结果」（原「不看凭据面」），与该文件现口径一致。
- 未以「补一条三态用例」的方式保留该 API，与 19.2 的归属划分相符。

### 发现 4（Suggestion）`keyResolver` 替身不校验入参 —— **已销账**

- `tests/behaviors/scheduler-instances.spec.ts:159-210` 改为：`keyResolver: (spec) => \`sk-${spec.providerId}\``
  （`:179`），取数替身外包一层记录交给 adapter 的 `spec.providerId` 与解析结果（`:174-178`），
  断言集合恰为 `[{deepseek, sk-deepseek}, {opencode-go, sk-opencode-go}]`（`:205-208`）。
- **判别力实证（本轮独立复现）**：把 `keyResolver` 改回固定 `() => 'sk-instance'` → 该文件
  **RC=1，1 failed / 6 passed**，失败输出多出两条 `"key": "sk-instance"`；还原后 `md5` 与备份一致。

---

## 三、整改是否引入新问题 —— 逐项核查

1. **逐字段重建是否漏掉本该保留的可选字段** —— 否。`quota`（经 `normalizeQuota`，非法形状归 `error` 而非丢键）
   与 `broken`（只认布尔）都按契约保留；`thresholds` 走浅拷贝，与 host 侧 `buildInstanceState`
   （`src/routes/state.ts:156-167`）的组装形态逐字段同形，两侧无漂移。
2. **被删导出是否真零引用** —— 是，整仓零命中（见 发现 3）。
3. **新断言是否过度依赖实现细节** —— 否。`Object.keys().sort()` 全集相等钉的是 `design.md:437` 的投影契约
   （「实例投影不再携带任何凭据字段」），不是某个内部函数的实现细节；反向的 `/credential/i` 与 `LEGACY_REF`
   两档给的是失败时的可读证据，不构成对实现写法的绑定。
4. **新行为是否越界** —— `src/routes/instance-item.ts:85-90` 的空补丁守卫（只带旧键 → 200 + 当前列表，
   不落一次无变化的写）是本票新增的端点语义，与 `patchFromBody`（`instance-ops.ts:297-302`）的「剥离后为空
   且确有被剥离键 → 成功」配套，空载荷仍为 400（用例 `tests/routes/instances.spec.ts:659` 钉住）。
   行为本身符合 design 的旧键剥离口径；归属登记问题见 S2，不判越界。

---

## 四、非阻断事项（不构成驳回）

### S1（Suggestion）回执内部新旧表述并存

`impl-18.4.md:18` 的变更摘要仍写「`instance-kind` 新增 `hasUsableReading`（按 `quota.status` 判读数）」，
而同一文件 `:59-62` 的整改段已记「**已删除**」。两处对同一事实给出相反表述，与「就地改写、同一事实不得
新旧并存」的纪律不符。建议把 `:18` 就地改写为「`instance-kind` 不新增读数判据（`hasUsableReading`
曾落、已按评审删除）」，不要以整改段落兜底。

### S2（Suggestion）`_Boundary override` 的登记面小于实际溢出面

本票 `src` 实际改动 16 文件：`_Boundary_` 字面覆盖 8 个（`shared/protocol`、`routes/state`、
`routes/shared/route-face`、`routes/shared/instance-ops`、`behaviors/balance-scheduler`、`index`、
`client/behaviors/api`、`client/behaviors/instance-kind`），登记行覆盖 3 个 `client/settings`，
余下 **5 个**未见于任一处：`src/behaviors/{credentials,credential-state,balance/registry,harness-providers}.ts`
与 `src/routes/instance-item.ts`（`client/behaviors/store.ts` 在边界字面内但本票未改，不计）。前四个属首轮已裁决的实现面（design 208–251 终态契约与其消费点、注释校正），
`instance-item.ts` 是端点行为新增。建议在 `tasks.md:389` 的登记行补一句「另含
`behaviors/credentials` / `behaviors/credential-state` / `behaviors/balance/registry` /
`behaviors/harness-providers`（终态契约与其连带，首轮已裁）/ `routes/instance-item`（旧键剥离后的空补丁
回包）」，使后续票不必再从 diff 反推归属。

### S3（FYI）`normalizeInstanceRows` 内 `row` 与 `entry` 混用

`:294-307` 先 `const row = asObject(entry)`（`row` 仅用于取 `broken` 与 `quota`），随后字段又从 `entry` 取。
二者指向同一对象、类型收窄也成立，不构成缺陷；收敛为单一来源可读性更好。

---

## 五、总结

首轮唯一的阻塞项（归一层宣称与实测相反 + 钉它的断言恒真）已由「按投影契约逐字段重建 + fixture 真塞旧键」
彻底消除，且判别力可红可绿经本轮变异测试独立复现；另两条整改（删零消费导出、补 `keyResolver` 入参断言）
同样落地并实证。三条门禁独立重跑 RC 全 0（typecheck 0 错误 / 61 文件 1440 例 / fmt 全绿），越界面已登记、
19.x 语义未提前做。准予通过。
