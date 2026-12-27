---
VERDICT: APPROVED
TASK: 19.2 实例卡与设置卡去凭据面
RC: 0
EVIDENCE: task-back/review-19.2.md（test/typecheck/fmt/lint 原始输出 /tmp/review-19.2-*.log；本轮变异复现 /tmp/rv19.2-2-{mC,mD,mF,mG,red-c4}.log；子集 /tmp/review-19.2-sub.log）
---

## 评审结论

**判定：APPROVED。** 上一轮唯一的 Important（`C4c` ③ 金额分支用 `toContain(css['dot'])` 恒真）已消除并经我独立变异复现确认；新增的 `C4d` 不是另一个恒真断言。首轮已核定的其余结论（语义正确性、五项卡面、设置卡去弹层开关、边界、requirements/design 对齐）本轮沿用、无变化。

### 上一轮 Important 的闭合核验

1. **`C4c` ③ 已改精确断言**：`config-provider-card.spec.tsx` 的 ③ 现为 `expect(dotClassOf()).toBe(css['dot'])`，并就地写明「idle 的类名是 `dot dotIdle`，也含基础类 `dot`」。我复跑上一轮的原始变异 `mD`（`src/client/components/settings/config-provider-card.tsx:259` 删掉金额分支 `usableAmountTextOf(...)`）→ 子集 RC=1、**恰好 1 例红 = C4c**（`/tmp/rv19.2-2-mD.log`）。同一变异在整改前是「全包 1446 例全绿」，判别力缺口已实打实闭合，不是改注释了事。
2. **`C4d` 非恒真**：该用例断言 `status:'ok'` 但无 `windows` / `remaining` / `currency` 时，状态点类名**精确等于** `${dot} ${dotIdle}`、`data-dot-state="idle"`、三格读数逐格 `—`。判别力实测三向：
   - `mC`（改成 `hasReadout = instance.quota?.status === 'ok'`，即漏掉两扇门的数值/金额校验）→ RC=1、**恰好 1 例红 = C4d**（`/tmp/rv19.2-2-mC.log`）。整改前同一变异是全绿。
   - `mG`（`hasReadout = true`）→ RC=1，C4 / C4c / C4d 三例齐红（`/tmp/rv19.2-2-mG.log`），说明它不靠恒真属性过关。
   - `mF`（去掉 `status !== 'ok'` 这道门，改为只看「有 windows 或金额+币种」）→ RC=1、C4c 红（`/tmp/rv19.2-2-mF.log`），即「loading 档带上次窗口」这一档由 C4c ② 守着，与 C4d 互补不重叠。
3. **两处注释已就地改写**：`cost-panel-settings-card.tsx:236` 改为「阈值不在同一次写里」、`:264` 改为「名称与阈值一律不在这里给（默认命名归 6.2，写面不采集任何密码类值见 `R-1-HS-CFG-6`）」——失真字段名已退场，新句子指向仍然成立的事实，未新造第二套说法。

### 本轮机械检查（全部我自己跑）

| 检查 | 结果 | 证据 |
| --- | --- | --- |
| 子集（设置卡面） | PASS | `npx vitest run tests/client/settings --maxWorkers=1` RC=0，8 文件 / **124 例**（= 上轮 123 + C4d 1 例）`/tmp/review-19.2-sub.log` |
| 全量回归 | PASS | `pnpm -C packages/dsh-cost-panel test` RC=0，61 文件 / **1447 例**（= 上轮 1446 + 1）`/tmp/review-19.2-test.log` |
| typecheck | PASS | `pnpm -r typecheck` RC=0，0 条 `error TS`（`/tmp/review-19.2-tc.log`） |
| fmt / lint | PASS | `pnpm fmt:check` RC=0；根 `pnpm lint` RC=0（`/tmp/review-19.2-fmt.log`、`/tmp/review-19.2-lint.log`） |
| 占位标记 / 密钥 | CLEAN | 新增行 0 命中 `TBD/TODO/FIXME/HACK/XXX` 与密钥模式 |
| 边界 | WITHIN | 仍为原 6 文件（`src/client/components/settings/` 三件 + `tests/client/components/settings/` 三件），`panels/**`、`behaviors/**` 无改动；`credential-dialog.tsx` 与 `KEY.instanceCredentials` / `KEY.instanceCredentialMissing` 仍未删（归 19.3） |
| 工作区洁净 | PASS | 我每次变异后 `cp` 还原并 md5 比对 `ab798a5e…` 一致；`git diff --stat` 与整改前同形（279→299 行 test 侧增量） |

### 新问题排查（本轮无阻断项）

- 我另跑了一次「HEAD 旧实现 + 新用例」的定向检查（只取 `-t C4`）：C4 与 C4c 红、**C4d 在旧实现下也通过**。原因是旧实现按 `credentialConfigured` 派生，spec 未传该 prop 时取 `undefined`（falsy）恰好落到 idle——属巧合对齐，不是缺陷：C4d 的职责是守「`ok` 但无数据」这一档，该档由 `mC` / `mG` 两条变异已证实可被抓住；「旧实现必须红」的职责由 C4c 的 `no-credentials` ⟷ 金额 `ok` 三向对照承担（`mB` 上轮已证）。记为 FYI，不要求改动。
- 上一轮的两条非阻断项：`CREDENTIAL_FACE_SELECTOR` / E1 在两份 spec 重复（`credential-dialog.spec.tsx` 将随 19.3 删除，届时该性质由「组件已不存在」结构保证）；此条维持 Suggestion，不阻断本票。

### 关键点复核（沿用上一轮结论）

1. **状态点语义**：`config-provider-card.tsx:259` 仍复用 `behaviors/instance-quota.ts` 的 `usableWindowsOf` / `usableAmountTextOf` 两扇门，无凭据时 `status:'no-credentials'` → idle，落到既有无数据态而非「凭据缺失」。本轮 `mD` / `mC` / `mF` / `mG` 四条变异各自被不同用例拦下，判据已确认为「按读数派生」而非「按凭据派生」。
2. **卡面五项**：`[data-head-part]` 序列 = `dot / provider / label / pencil / kind / delete`；次行 `<dl>` 内无 button；改名与阈值失焦各发一次回调（C16b）。
3. **设置卡不再持凭据面**：`credentialFor`、`CredentialDialog` 挂载、`credentialConfiguredOf` / `whoOf` / `credentialTarget`、两条 import 全部删除；props 与 `design.md:311` 的八项逐字一致，无悬空 props、无死代码。
4. **structure 断言判别力**：C14/C15/E1 的宽选择器 + 反向探针有效（上轮 `mB` 令 11 例红）；C13 精确集合；C19/C19b 精确可用操作集合。
5. **边界与 19.3 分工**：`credential-dialog.spec.tsx` 的改动确认为边界内必要连带（被删的两节必须传已删除的 `credentialConfigured` / `onCredential`），弹层自身 N1–N8 原样保留。
6. **requirements / design**：2.2 / 2.4 / 2.5 / 2.6 各有具体可观察行为承载；`design.md:310–311、382、384` 与实现一致。

### 剩余非阻断项（不要求本票处理）

- **[Suggestion]** `CREDENTIAL_FACE_SELECTOR` 常量与 E1 断言在两份 spec 逐字重复；19.3 删除 `credential-dialog.spec.tsx` 时随之消失，届时应确认设置卡级「不持弹层开关」由结构保证即可。
- **[FYI]** `C4d` 对旧（凭据派生）实现无判别力，其判别力体现在「`ok` 但无数据」这一档的新代码路径上；已由 `mC` / `mG` 证实。
