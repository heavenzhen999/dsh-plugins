---
STATUS: READY_FOR_REVIEW
TASK: 18.4 显式集成：投影、调用点与装配面收口
RC: 0（`pnpm -r typecheck` 0 错误 / `test` 61 文件 1440 例全绿 / `fmt:check` 全绿）
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-18.4.md（日志 /tmp/impl-18.4-{tc,test,fmt,lint}.log）
---

## 变更摘要

- `shared/protocol`：`InstanceStateView` 去掉 `credentialRef` / `credentialConfigured`；`CreateInstancePayload` 去 `credentialRef`（更新载荷随之只剩 `label` / `thresholds`），注释写明旧键按未知键剥离。
- `routes/state`：`buildInstanceState` 只剩「实例自身五字段 + 派生 `broken` / `quota`」；删 `resolveCredentialMarks` 与实例级凭据标记链（`isInstanceCredentialRef` 引用一并消失）。
- `routes/shared/instance-ops`：新增 `IGNORED_KEYS = ['credentialRef']`，创建/更新载荷里的旧键按未知键剥离语义忽略、不报错；`applyPatch` 不再写该键；只带旧键的更新 = 成功且零写盘。
- `routes/shared/route-face`：删实例级凭据缝 `getInstanceCredentialConfigured`（依赖面不再有实例凭据判据）。
- `behaviors/balance-scheduler`：取数入口只走注入的 `keyResolver`（按 `sourceProviderId` 选出的 spec 解析，实例不参与），删 `resolveInstanceKey` 缝与签名里的凭据项。
- `behaviors/credentials`：落地 design 208–251 终态契约——`ProviderCredentialResolver.resolve()` 返回 `{state:'configured',ref,source} | {state:'no-credentials'}`（**不含明文**），明文只经 `withSecret(providerId, cb)` 的回调参数出现；`ProviderCredentialSource` 复用发现目标类型。
- `behaviors/credential-state` + `balance/registry`：掩码生成与请求鉴权改走 `withSecret`，结论面单独走 `resolve`。
- `index`：删两条实例级注入（`resolveInstanceOwnCredential` / `resolveInstanceCredential`）与 `instanceSourceDeps`，构造点去 `config`。
- `client/behaviors`：归一层 `isInstanceStateView` 不再解码凭据字段（改校验 `broken`），`instance-kind` 的 `hasUsableReading` 已在整改轮删除（全仓零引用，读数语义归 19.2）。
- `client/settings`：卡与弹层的凭据结论改为**provider 级** prop（卡体按 `sourceProviderId` 从 `providers[].credential.configured` 取），实例投影不再承载它。
- 用例面 31 份随类型面同步：只改 fixture 与断言口径（凭据面退场处改为「键集不含凭据键」的全集断言，判据不参与处改用 `quota` 诱导项），用例意图不变。

## 三条评审上报的处置

### 1. 终态契约（design 208–251：解析返回值不携带明文）——**已接住**

- 依据：现状核对结论 = **不满足**（`resolve` 直接返回含 `value` 的 `CredentialResolution`，正是 design 244 后置条件禁止的形态），故本票补齐，不推给前票。
- 落地：`credentials.ts` 新增 `ProviderCredentialResolution`（`{state,ref,source}` / `no-credentials`）与 `ProviderCredentialResolver.resolve()`；明文出口只剩 `withSecret()` 的回调参数。四处消费点全部切换：`credential-state.ts`（掩码）、`balance/registry.ts`（请求鉴权 key）、`index.ts`（构造与注入）、`tests`（断言口径）。
- 证据：`tests/behaviors/credentials.spec.ts` 的「结论面与明文面分离」用例——断言 `resolve()` 键集恰为 `['ref','source','state']`、序列化不含明文，掩码只能从 `withSecret` 回调参里取（`sk-1***cdef`）。
- 未改 design 文档本身（spec 文档不属本票边界），实现与 design 逐条对齐。

### 2. `instance-ops.patchFromBody` 旧键语义（design 约 431 行：未知键剥离、不报错）——**已接住**

- 依据：改前 `UPDATE_KEYS` 含 `credentialRef`（旧键被当合法字段读写），且创建面把未声明键一律 `invalid-field`，与 design「按 zod 未知键剥离语义忽略、不报错」相反。
- 落地：`IGNORED_KEYS` 白名单式排除（`firstUnexpectedKey` 跳过它），`patchFromBody` 不再读该键、`applyPatch` 不再写它；剥离后为空补丁返回「成功但无变化」，端点据此**不落一次无变化的写**（`instance-item.ts`）。
- 证据：`tests/routes/instances.spec.ts` 的「载荷只带旧键 `credentialRef` → 200 且不落一次无变化的写」与新加的「只改目标实例的两个字段…」用例（旧键被剥离、实例其余取值逐字不变、落盘对象无该键）；`tests/routes/instances-integration.spec.ts` 的真实装配用例同口径。

### 3. 失真注释（`behaviors/harness-providers.ts` 约 125 行「全程不接触 key 值」）——**已接住**

- 依据：18.3 起 `credentials.ts` 的 `readSectionRaw()` 以 `describe({ redactSecrets: false })` 主动读明文，旧红线表述与实现相反。
- 落地：就地改写为平实陈述——本函数（`readSettingsNamespace`）固定走脱敏读面、只服务「读出引用名」；需要明文的读面在 `credentials.ts` 的 `readSectionRaw`，明文只进本轮请求鉴权参数。不新增补丁段落。
- 同批顺手校正两处同源失真注释：`credential-dialog.tsx`（`credentialConfigured` 的来源改为 provider 级结论）、`index.ts` 模块头红线（明文只经 `withSecret` 回调出现一次）。

## 整改（评审第 1 轮）

评审结论 REJECTED，认可三门禁全绿、终态契约与旧键剥离语义。四条整改逐项如下。

### ① Critical｜归一层「不透传」与实测相反——**已修**

- 问题：`api.ts` 注释称旧凭据键「不校验、不透传」，但 `normalizeInstanceRows` 用 `...rest` 组装，实测会把 `credentialRef` / `credentialConfigured` 原样带出，与 `design.md:437` 相反。
- 改法：输出改为**按投影契约逐字段重建**（`id` / `label` / `sourceProviderId` / `kind` / `thresholds` + 可选 `quota` / `broken`），不再用 `...rest`。旧键的剔除由「不列它们」在实现里保证，不再靠注释声明；注释同步改写为平实陈述（`design.md` 的 `InstanceStateView` 契约 + Security 段为据）。未采用「遍历删所有 `*credential*` 键」的按名匹配写法。
- 证据：`tests/client/behaviors/store.spec.ts` 的归一化用例（见 ②）实测可判定——把实现临时改回 `...rest` 透传时该用例转红（1 failed / 30 passed），改回白名单重建后全绿。

### ② 恒真空断言——**已修**

- 问题：`store.spec.ts` 原 fixture 里根本没有这两个旧键，故「输出不含凭据键」恒真、无判别力。
- 改法：fixture 第一条**真的塞入** `credentialRef: 'LEGACY_REF'` 与 `credentialConfigured: true`（旧 host 形态），断言改为三档：① `Object.keys()` **全集相等**（恰为六项：五个投影字段 + 本行下发的 `broken`）；② 序列化结果不匹配 `/credential/i`；③ 不出现旧值 `LEGACY_REF`。
- 判别力自证：临时把 `normalizeInstanceRows` 改回 `...rest` 透传 → 该用例红（`Tests 1 failed | 30 passed`）；恢复后绿。

### ③ 零消费导出 `hasUsableReading`——**已删除**

- 取舍：评审倾向删除，本票不做 19.2 语义，故删而非补用例。删除后全仓零引用、无遗孤（`grep -rn hasUsableReading packages/` 零命中），`instance-kind.ts` 的模块注释与 `isInstanceBroken` 段未受影响。
- 依据：它判的是「卡面有无可用读数」，属实例卡/额度条渲染口径（19.2 / 20.2）；本票只负责让实例投影去凭据面，不引入新渲染判据。

### ④ `keyResolver` 替身补入参断言——**已补**

- 改法：`tests/behaviors/scheduler-instances.spec.ts` 的「损坏实例不进队列」用例（一损坏 + 两正常）改为——`keyResolver` 由 spec 派生返回值（`sk-` + provider 键）、取数替身外包一层，记录调度层实际交给 adapter 的 `spec.providerId` 与它透传的解析结果；断言该集合恰为 `[{deepseek, sk-deepseek}, {opencode-go, sk-opencode-go}]`：两个正常实例各解析一次、解析键与各自 `sourceProviderId` 一一对应、损坏实例的 `command-code` 一次都没有。
- 判别力自证：临时把取数入口改成「始终喂 deepseek 的 spec」→ 该文件 5 例红；恢复后 7 例全绿。这同时钉住了「取数入口按实例关联的 provider 解析」这条本票口径。

### 边界登记（评审上报 12 文件溢出）

由 lead 写在 `tasks.md` 18.4 条目的 `_Boundary override_` 行，本票未改该文件；溢出文件的语义未动（仅类型连带修正）。

## 证据明细

| 命令 | RC | 失败条数 | 日志 |
| --- | --- | --- | --- |
| `pnpm -r typecheck` | **0** | 0（`grep -c 'error TS'` = 0） | `/tmp/impl-18.4-tc.log` |
| `pnpm -C packages/dsh-cost-panel test` | **0** | 0（61 文件 / 1440 例全绿） | `/tmp/impl-18.4-test.log` |
| `pnpm fmt:check` | **0** | 全绿（618 文件） | `/tmp/impl-18.4-fmt.log` |
| `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-cost-panel`（附加） | **0** | 0 | `/tmp/impl-18.4-lint.log` |

- **基线对照**：本票开工时 worktree 为 **typecheck 70 条 / test 61 例红（13 文件）**（`/tmp/impl-18.4-tc-base.log`），收口后两条归零。
- **可观察完成逐条**：① `pnpm -r typecheck` RC=0；② 状态响应实例字段集合不含任何凭据键（`tests/routes/state-instances.spec.ts` E3–E5：单条键集恒等于 `['broken','id','kind','label','sourceProviderId','thresholds']`、两家 provider 键集一致、实例数变化不改键集）；③ 带旧字段的更新请求成功且该实例其余取值不变（`tests/routes/instances.spec.ts` + `instances-integration.spec.ts`）。
- **RED → GREEN 轨迹**：类型面收口后先得「61 文件 / 1 例红（E9 断言范围过宽）」→ 收到实例投影后全绿；终态契约改造期一度「3 文件 / 15 例红」（旧断言仍按含明文的形状比对）→ 断言口径切换后全绿。两次中间态均只改断言口径，未放宽判据。
- **改动面**：48 文件改动（16 src + 31 tests + `tasks.md` 的 `_Boundary override_` 行，后者由 lead 写、本票未动）+ 4 份未跟踪文档（`impl-18.4.md` 本回执、`impl-18.4-progress.md` 进度留痕、`review-18.4.md` 评审回执、`handoff-pause.md` 前序既有文件）。未建 git 提交、未越界；改动文件中无 `TBD` / `TODO` / `FIXME` 残留（`grep` 零命中）。
- **整改后复跑**：三条验收命令仍全 0（`typecheck` 0 条 / `test` 61 文件 1440 例 / `fmt:check` 全绿），附加 `oxlint` 0；整改只动 `api.ts`（归一层重建）、`instance-kind.ts`（删零消费导出）、两份用例（fixture 与入参断言），未改任何用例意图与既有判据。
- **模型**：`open-design/deepseek-v4.1-flash` / reasoning effort `high`（派发指定）。
