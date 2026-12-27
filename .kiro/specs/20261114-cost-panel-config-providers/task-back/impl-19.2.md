---
STATUS: READY_FOR_REVIEW
TASK: 19.2 实例卡与设置卡去凭据面
RC: 0 / 0 / 0
EVIDENCE: /tmp/impl-19.2-sub.log（设置卡子集 8 文件 124 例全绿）、/tmp/impl-19.2-test.log（61 文件 1447 例全绿）、/tmp/impl-19.2-tc.log（0 条 error TS）、/tmp/impl-19.2-fmt.log（格式全通过）
---

## 变更摘要

- `config-provider-card.tsx`：删凭据入口按钮（`data-credential-missing` + `credButton`）、删「未配置凭据」警示 pill（`data-head-part="credential-missing"`）、props 去掉 `credentialConfigured` 与 `onCredential`。
- 状态点改按「有无可用读数」派生：`hasReadout = usableWindowsOf(quota).length > 0 || usableAmountTextOf(t, quota) !== undefined`，复用 `behaviors/instance-quota.ts` 的两扇门（与当前值列、额度条、详情同一判据），不再由凭据派生。
- `cost-panel-settings-card.tsx`：删 `credentialFor` 状态、`CredentialDialog` 挂载、`credentialConfiguredOf` / `whoOf` / `credentialTarget`，卡体不再持凭据弹层开关，也不再给实例卡下发凭据入参。
- 样式表删 `.credButton`（含 `[data-credential-missing='true']` / `:disabled`）与 `.badgeWarn`，`.dot` 与 `.instanceFoot` 注释同步改成「按读数 / 无凭据入口」口径。
- `config-provider-card.spec.tsx`：C4 改按读数断状态点，新增 C4c（`no-credentials` / `loading` → idle，金额类 ok → 可用点）；原「实例卡凭据面」整节改写为「卡面无凭据面」结构断言（C14 / C15 / C15b / C16 / C16b），查不到凭据按钮、弹层触发点与凭据状态标记，且改名与改阈值仍即时保存。
- `credential-dialog.spec.tsx`：删除「入口强调色」与「点入口开层」两节（入口已不存在），改为设置卡级「卡面无凭据面」两例（E1 结构断言 + 反向探针、E2 无弹层可开且零写）。
- `settings.spec.tsx`：一行注释同步；凭据弹层组件与其文案键未动（归 19.3），`panels/**` 与 `behaviors/**` 未动。

## 证据明细

| 命令 | RC | 失败条数 | 日志 |
| --- | --- | --- | --- |
| `npx vitest run tests/client/settings --maxWorkers=1`（包内） | 0 | 0（8 文件 / 124 例） | `/tmp/impl-19.2-sub.log` |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 0（61 文件 / 1447 例） | `/tmp/impl-19.2-test.log` |
| `pnpm -r typecheck` | 0 | 0 条 `error TS` | `/tmp/impl-19.2-tc.log` |
| `pnpm fmt:check` | 0 | — | `/tmp/impl-19.2-fmt.log` |

RED 相位：改完用例、未改实现时 `pnpm -C packages/dsh-cost-panel test` 为 RC=1，2 文件 / 14 例失败。GREEN 相位：实现改造后全绿。附加：`pnpm lint` RC=0（`/tmp/impl-19.2-lint.log`）；改动文件内无 `TBD`/`TODO`/`FIXME`。

## 整改（评审第 1 轮）

评审阻塞点：C4c 金额分支的 `expect(dotClassOf()).toContain(css['dot'])` 恒真——idle 的类名是 `${dot} ${dotIdle}`，也含基础类，故「金额分支被删、恒走 idle」的回归能静默通过。三项改法：

1. **改恒真断言为精确相等**：`config-provider-card.spec.tsx` 的 C4c ③ 改成 `expect(dotClassOf()).toBe(css['dot'])`，并就地写明为什么不能用包含式断言。
2. **追加 C4d**：`{ status: 'ok', fetchedAt }` 但既无 `windows` 也无 `remaining`/`currency` → 状态点类名精确等于 `dot dotIdle`、`data-dot-state="idle"`、三格读数位逐格破折号。
3. **去掉失真注释**：`cost-panel-settings-card.tsx` 两处「凭据引用」就地改写（改名载荷只点出阈值；创建载荷点出名称与阈值，密码类不采集的约束改成不指名已退场字段的表述），不留新旧并存。

**变异自证（各跑完即还原源码，还原后 `git diff --stat` 与本轮改动一致）**：

- 变异 ①：把 `hasReadout` 删掉金额分支（只剩 `usableWindowsOf`）→ `tests/client/settings` 子集 RC=1，1 例失败且失败点恰是 **C4c**（`/tmp/impl-19.2-mut.log`）。
- 变异 ②：把 `hasReadout` 改成只看 `status === 'ok'`（漏掉两扇门的数值/金额校验）→ 子集 RC=1，1 例失败且失败点恰是 **C4d**（`/tmp/impl-19.2-mut2.log`）。

即：两条变异各被一条用例独立拦下，金额路径与「ok 但无读数」路径不再共用同一份恒真断言。

评审指出「`CREDENTIAL_FACE_SELECTOR` / E1 在两份 spec 重复、19.3 删文件后设置卡级守卫消失」留到 19.3，本票未扩面。
