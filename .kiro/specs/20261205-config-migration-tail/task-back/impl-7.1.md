---
STATUS: DONE
TASK: 7.1
RC: 0
EVIDENCE: task-back/logs/impl-7.1-baseline.log, task-back/logs/impl-7.1-test.log, task-back/logs/impl-7.1-typecheck.log, task-back/logs/impl-7.1-grep.log, task-back/logs/impl-7.1-fmt.log, task-back/logs/impl-7.1-lint.log, task-back/logs/impl-7.1-negative-proof.log
---

# 回执：7.1 dsh-session-notification 命名空间单一常量

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-session-notification/src/client/index.ts` | `declare module` 的 `LocaleNamespaceMap` 键由字面量改为计算属性 `[NS]: NotificationsKey`（`NS` 已在该文件导入，无新增导入）；JSDoc 同步改写 |
| `packages/dsh-session-notification/tests/client/index.spec.ts` | 新增：编译期断言 `LocaleNamespaceMap` 在 `NS` 处的取值类型 = `NotificationsKey`，另 1 条运行时投影用例 |
| `packages/dsh-session-notification/src/client/i18n/index.ts` | 文件头注释去掉字面量重复（`NS = '…' = profile 条目 id` → `NS 恒等于 profile 条目 id`） |
| `packages/dsh-session-notification/src/index.ts` | host 半区注释去掉同值字面量，保留「命名空间 = profile 条目 id，见 cordis.patch.yml」语义 |
| `packages/dsh-session-notification/src/behaviors/config.ts` | 同上，逐处就地改写，不新增补丁式说明 |

未改字典注册与取词路径（`registerPluginLocale` / `configForms.get(NS)` 调用原样），`zh` / `en` 文案一字未动；未改 `tasks.md`，未 `git add` / `git commit`，未碰其它包。

## 采用的方案与理由

**采用票面首选方案：接口计算属性键。** `src/client/index.ts` 的声明增强改为：

```ts
declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** dsh-session-notification 字典命名空间（键取自 `i18n` 的 `NS`，不再抄写字面量）。 */
    [NS]: NotificationsKey
  }
}
```

可行性已实测，不是纸面推断：

1. TypeScript 允许接口的计算属性名引用「字面量类型」表达式；`NS` 是 `export const NS = '…'`（无类型注解），类型即字符串字面量，满足该约束。
2. `pnpm -C packages/dsh-session-notification typecheck` **RC=0**（`tsc --noEmit`）。
3. 声明产物面也实测过（这是 `declare module` 增强最容易被忽略的一层）：`npx tsc -p packages/dsh-session-notification/tsconfig.build.json --outDir /tmp/t71-types` **RC=0**，产出的 `client/index.d.ts` 保留
   `import { NS, type NotificationsKey } from './i18n/index.ts';` 与 `[NS]: NotificationsKey;`，与 `i18n/index.d.ts` 的 `export declare const NS = "heavenzhen999-dsh-session-notification";` 对齐，消费方解析同一字面量键。
   因此**未启用**票面的备选方案（字面量键 + `satisfies` 收窄 + 用例断言键等于 `NS`）；备选只在计算属性不可用时才需要。

**断言放在编译期而不是运行时。** 接口在运行期被擦除，能真正守住「类型面的键 = `NS`」的只有类型检查。`tests/client/index.spec.ts` 用

```ts
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Expect<T extends true> = T
export type NamespaceKeyIsSingleConstant = Expect<Equals<LocaleNamespaceMap[typeof NS], NotificationsKey>>
```

`LocaleNamespaceMap[typeof NS]` 在 `NS` 不是该映射的键时本身即类型错误；外层再要求键位上的值类型与 `NotificationsKey` 严格相等，覆盖「键对但值写错」。负向验证（把 `[NS]` 临时改成 `'wrong-namespace'`）让 `tsc` 报 **TS2339 + TS2322、RC=2**，随后逐字还原（`impl-7.1-negative-proof.log`），证明断言是活的、不是同义反复。运行时用例只复核 `NS` 可赋给 `keyof LocaleNamespaceMap`（接口擦除后唯一可执行的投影）。

**维护约束（留给后续改动）。** `NS` 必须保持「无类型注解的 `const`」形态；若给它加 `: string` 注解，类型会退化为 `string`，`[NS]` 将不再满足计算属性键的字面量要求而编译失败。这条约束是特性而非缺陷：它正好阻止命名空间被悄悄放宽成任意字符串。

## 逐处落点前后对照

1. `src/client/i18n/index.ts:3-4`（文件头）

```text
- * NS = 'heavenzhen999-dsh-session-notification' = profile 条目 id（dsh 0.1.7 起设置表单
- * 命名空间即 entry id，见 cordis.patch.yml；必须与 configForms.get(...) 的入参一致）。
+ * NS 恒等于 profile 条目 id（dsh 0.1.7 起设置表单命名空间即 entry id，见 cordis.patch.yml；
+ * 必须与 configForms.get(...) 的入参一致）。
```

2. `src/index.ts:10-12`

```text
- * 命名空间 = profile 条目 id（`heavenzhen999-dsh-session-notification`，见
- * `cordis.patch.yml`）。host 侧**不消费任何配置值**，故 `apply` 不注册任何设置面；
+ * 命名空间 = profile 条目 id（见 `cordis.patch.yml`）。host 侧**不消费任何配置值**，
+ * 故 `apply` 不注册任何设置面；
```

3. `src/behaviors/config.ts:16-18`

```text
- * 设置表单，表单命名空间 = profile 条目 id（`heavenzhen999-dsh-session-notification`，
- * 见 `cordis.patch.yml`），官方 `dsh-settings` 从其中的 `.volatile()` 字段投影表单项。
+ * 设置表单，表单命名空间 = profile 条目 id（见 `cordis.patch.yml`），官方 `dsh-settings`
+ * 从其中的 `.volatile()` 字段投影表单项。
```

4. `src/client/index.ts:58-63`（类型面本体）

```text
-    /** dsh-session-notification 字典命名空间。 */
-    'heavenzhen999-dsh-session-notification': NotificationsKey
+    /** dsh-session-notification 字典命名空间（键取自 `i18n` 的 `NS`，不再抄写字面量）。 */
+    [NS]: NotificationsKey
```

5. `tests/client/index.spec.ts`（新增，1 文件 / 1 用例）
   - 第 18-28 行：`Equals` / `Expect` / `NamespaceKeyIsSingleConstant` 编译期断言；
   - 第 30-36 行：`describe('命名空间类型面 · 键由 NS 单一常量承载')`，运行时把 `NS` 赋给 `keyof LocaleNamespaceMap` 再断言同值；
   - `import type {} from '../../src/client/index.ts'` 显式带上声明合并的依赖，避免将来 tsconfig 的 include 收窄后断言静默失效。

## 可观察完成核对

| 判据 | 读数 |
| --- | --- |
| 本包 `src` 内命名空间同值键/字面量（不含注释）只剩 `NS` 本体 | **1 处**：`src/client/i18n/index.ts:34`（`impl-7.1-grep.log`；三处注释落点除 NS 本体行外各 0 命中） |
| 三处同值注释已清 | `i18n/index.ts` / `src/index.ts` / `behaviors/config.ts` 除 NS 本体行外 0 命中 |
| 字典注册与取词路径未动 | `registerPluginLocale(ctx.locale, NS, …)`、`binder?.get<ConfigValues>(NS)` 原样 |
| `zh` / `en` 文案不变 | 本票未改字典内容；`copy-audit` 21 条用例仍绿 |

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-session-notification test`（改动前基线） | **RC=0**，`Test Files 17 passed (17)`、`Tests 260 passed (260)` | `task-back/logs/impl-7.1-baseline.log` |
| `pnpm -C packages/dsh-session-notification test`（终态） | **RC=0**，`Test Files 18 passed (18)`、`Tests 261 passed (261)`（新增 1 文件 / 1 用例，其余 260 条原样） | `task-back/logs/impl-7.1-test.log` |
| `pnpm -C packages/dsh-session-notification typecheck` | **RC=0**（`tsc --noEmit`） | `task-back/logs/impl-7.1-typecheck.log` |
| `grep -rn 'heavenzhen999-dsh-session-notification' packages/dsh-session-notification/src` | **1 命中**（仅 `NS` 本体） | `task-back/logs/impl-7.1-grep.log` |
| `npx oxfmt --check`（5 个改动文件） | **RC=0**，`All matched files use the correct format.` | `task-back/logs/impl-7.1-fmt.log` |
| `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings`（5 个改动文件） | **RC=0**，0 warning / 0 error | `task-back/logs/impl-7.1-lint.log` |
| 负向验证：`[NS]` 临时改 `'wrong-namespace'` 后 typecheck | **RC=2**（TS2339 + TS2322），已逐字还原 | `task-back/logs/impl-7.1-negative-proof.log` |
| 声明产物验证：`tsc -p tsconfig.build.json --outDir /tmp/t71-types` | **RC=0**，产物保留 `[NS]: NotificationsKey` 与 `import { NS, … }`（未落仓库） | 本节文字记录（temp 目录，不留日志） |

## 边界与疑点

1. **测试文件数与基线不同**：新增 `tests/client/index.spec.ts` 后是 18 文件 / 261 用例（基线 17 / 260）。新增用例不计入「既有 260 条」；若评审要求保持文件数不变，可把这 1 条断言并入 `tests/client/i18n/config-page-keys.spec.ts`，但票面允许「`tests/client/index.spec.ts` 或同包等价用例」，故按新文件落点。
2. **`tests` 里仍有字面量，且是有意保留的**：`tests/client/client-inject.spec.ts:25` 的 `LOCAL_NS` 与 `:465` 的 `expect(page.locale).toBe('heavenzhen999-dsh-session-notification')` 是既有用例，注释明确写着「引用同一个 NS 常量断言等于自证（常量漂移测不出来）」——它守的是「`NS` 的值必须逐字等于 profile 条目 id」这条真实契约。本票的可观察完成只判 `src`（不含注释），故不动它；若后续要求 `tests` 也收敛，需要另立判据（否则会把漂移守卫一并删掉）。
3. **工作区已有未提交改动**：`git diff` 里 `src/client/i18n/index.ts` 的 `zh` 段注释、`tests/client/client-inject.spec.ts` 的槽常量与注释属于并行任务/前序任务留下的既有改动，不是本票所为；本票只改「变更摘要」列出的 5 个文件面。
4. **`declare module` 计算属性键的可读性**：类型面报错会指向 `tests/client/index.spec.ts` 的断言行（负向验证即如此），定位成本低；但若未来有工具做纯文本扫描（不理解 TS），`[NS]` 会被误读成「键不是字面量」。本票的可观察完成正因如此按「`src` 字面量 1 处」判定，与工具链一致。
5. 工作树未执行 `pnpm check:repo` / `pnpm check:all`（票面验收只要求单包 test/typecheck 与改动文件 fmt/lint；全量门禁由收尾任务承担）。
