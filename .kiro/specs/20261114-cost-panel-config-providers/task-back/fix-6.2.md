---
STATUS: READY_FOR_REVIEW
TASK: 6.2 默认命名与 provider 只读约束（整改轮）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/fix-6.2.log
---

## 变更摘要

1. **Blocker-1 已修**：在 `tests/routes/instances.spec.ts` 的 PATCH 段新增 **L3**（PATCH 写入含首尾空格 / 制表符 / 全角字符的名称，落盘值与响应体均 `toBe` 于输入原文，附 `not.toBe(raw.trim())` 反向自证）与 **L4**（同 provider 下改名到已有名字，逐字保留、不自动加序号、同名并存）。变异 M1（`patch.label` 加 `.trim()`）与 M2（把去重加序号误接到 PATCH）分别只红对应那一条，均为 `AssertionError`。
2. **Blocker-2 已修（选 a：类型层负向断言）**：删掉 `Object.keys({...} satisfies ConfigProviderCardProps)` 那段恒真断言与 `/provider|source/` 键名匹配；改为两条编译期断言 `_NoUnknownCallback`（`ConfigProviderCardProps` 的**函数型键闭集**，用 `-?` + `NonNullable` 把可选回调也收进来）与 `_NoProviderCallback`（显式点名 `onProvider`）。关键验收达成：**给接口加可选 `onProvider?` → `tsc --noEmit` RC=2 / TS2344 ×2**（评审实测原状态是双绿）。第二半改成 **`data-head-part` 落点全集相等 + 按钮文本闭集相等**，不再用「文本里不许出现 provider 名」这种会误红合法回退展示名的判据；新增 **P3b** 把空名实例的回退展示形态钉为合法。
3. **Suggestion-1 已做（登记限制，不改行为）**：`docs/limits/cost-panel.md` 「已知功能缺口（不修的理由）」新增一条——「缺名称」判据只认 `label` 缺省 / `''`，全空白名在卡面渲染为空白且无「未命名」标记，并写明不修的理由（改展示层回退会与「不裁剪」形成第二名称口径，须需求层裁决）。
4. **Suggestion-2 已修**：`instance-label.spec.ts:78` 悬空的 `L6` 引用改为真实用例名（`L2 用户填写的名称原样落盘` / `L4 同 provider 下改名到已存在的名字不被去重改写`）。全仓 `grep -rn '\bL6\b'` 现只剩 `instance-label.spec.ts` 里真实存在的 L6 用例本身。
5. **Suggestion-3 未动**：`tasks.md` 本轮零改动（未改任何勾选状态）。
6. 未改算法（`defaultLabelFor` / `DEFAULT_LABEL_SEQ_START` / 占用按展示名算）、未动 `design.md`、未动 `HARNESS_TO_PANEL` / `isCompatiblePair`、未碰 legacy provider 字段写入面、未建 `styles/`。

## Blocker-1「原样保存」逐字断言（做了什么 / 为何非恒真）

| 用例 | 断什么 | 为何非恒真 |
|---|---|---|
| **L3** `instances.spec.ts:563` | 经 `PATCH /instances/:id` 写入 `'\t 改名　（旧） - 2 '`（首尾空格 + 制表符 + 全角括号 + 全角空格），断言**落盘值**与**响应体**都 `toBe(raw)` 逐字相同；末尾 `expect(raw.trim()).not.toBe(raw)` + `expect(落盘值).not.toBe(raw.trim())` 反向自证 | 用 `toBe` 逐字比对、不用折叠手段、不手写快照值；任何 `trim()` / 空白归一 / 去重都会红（M1 实测只红这条） |
| **L4** `instances.spec.ts:580` | 同 provider 下已有 `备用`，把目标实例改名为 `备用`：落盘目标值 `toBe('备用')`、旁观者仍 `'备用'`、整数组 `toEqual(['备用','备用','旁观者'])`、`not.toBe('备用 2')`、响应体亦 `'备用'` | 「去重加序号」会给目标加 ` 2`（M2 实测只红这条），且反向断言钉死「不得自动加序号」；同时验证序号算法**不**外溢到 PATCH 路径（不改 `defaultLabelFor` 的调用条件） |

选在 `instances.spec.ts` 而非纯函数文件：`patchFromBody` 是「用户填写的名称原样保存」在本实现里的**唯一可达路径**（弹窗不采集名称），断言必须走端点才能覆盖「读请求体 → 校验 → 落盘 → 回读投影」整链。

## Blocker-2 P3 契约断言（选了 (a)，理由）

- **选 (a) 的理由**：真实 props 类型在**运行期不可见**——任何运行期拿得到的键集都只能来自「测试自己构造的对象」，这正是旧写法恒真的成因（`satisfies` 只做静态检查、不改值）。要「断言组件真实 props 引用」，唯一有判别力的载体就是编译期。故把判据移到类型层，门禁是 `pnpm typecheck`（`tsc --noEmit` 的 `include` 覆盖 `tests/**`，见 `packages/dsh-cost-panel/tsconfig.json`）。
- 实现（`config-provider-card.spec.tsx:76-92`）：
  - `CallbackKeyOf<P>` 用 `{ [K in keyof P]-?: NonNullable<P[K]> extends (...args: never[]) => unknown ? K : never }[keyof P]`——`-?` 与 `NonNullable` 把**可选**回调也收进键集（评审实测的「最自然错法就是加可选 `onProvider?`」被这一条挡住）。
  - `_NoUnknownCallback = Assert<Equal<Exclude<CallbackKeyOf<ConfigProviderCardProps>, AllowedCardCallbacks>, never>>`：白名单外出现任何函数型键即编译期报错（含未来任何写回调，不只 provider）。
  - `_NoProviderCallback = Assert<Equal<'onProvider' extends keyof ConfigProviderCardProps ? true : false, false>>`：对 provider 这一档显式点名。
- **第二半判据换了**：旧判据 `names.some(name => /Open Code Go/.test(name))` 会对合法产物误红——空名实例按需求 1.5 就在卡面回退显示 `Open Code Go`。新判据是两条**闭集相等**：`data-head-part` 落点全集 `['dot','provider','label','pencil','kind','delete']`（多出第六个落点即红），以及「去掉改名入口后，剩余按钮文本 `toEqual([删除, 凭据])`」。判据是「落点集合与文案集合恰好相等」，不是「卡面文本里不许出现某个字符串」，故不再与合法展示名冲突。
- **新增 P3b**（`config-provider-card.spec.tsx:335`）：以空名实例渲染，断言 `labelSegOf()` 与 `providerSegOf()` 都是 `Open Code Go`、且非改名入口的按钮仍只有删除与凭据——把「合法回退形态」显式钉为合法，防止日后有人再把旧判据加回来。
- **关键验收日志**：M3a 加可选 `onProvider?` → `typecheck RC=2`，`:90` 与 `:92` 各一条 `error TS2344: Type 'false' does not satisfy the constraint 'true'`（非 PARSE_ERROR）；同变异下 vitest RC=0，本回执明确声明：**该条的判别力由 `tsc` 承担，运行期不再冒充有判别力**。M5（合法空名实例喂给新 P3）RC=0 不误红；M6（把旧判据注回）RC=1，复现评审的误红发现。

## 新增用例

- `instances.spec.ts` PATCH 段：**L3**（PATCH 逐字原样保存）、**L4**（同 provider 重名不自动加序号）——见上表。
- `config-provider-card.spec.tsx`：**P3 改写**（契约层转类型层 + 控件层闭集判据）、**P3b**（空名实例的合法回退形态）。
- 测试总数 1295 → **1298**（+3：L3、L4、P3b）。

## 改动文件清单

- `packages/dsh-cost-panel/tests/routes/instances.spec.ts`（+2 用例 L3 / L4）
- `packages/dsh-cost-panel/tests/client/components/settings/config-provider-card.spec.tsx`（P3 重写 + 类型级断言块 + P3b）
- `packages/dsh-cost-panel/tests/routes/shared/instance-label.spec.ts`（S4 注释：删掉悬空 L6 引用，改指真实用例名）
- `docs/limits/cost-panel.md`（+1 条已知限制：全空白名在卡面无护栏）
- `.kiro/specs/…/task-back/fix-6.2.md`、`fix-6.2.log`（本轮回执与证据）
- 源码面**零改动**（`instance-ops.ts` / `instance-item.ts` / `config-provider-card.tsx` / `instance-collection.ts` / `add-provider-dialog.tsx` 本轮未被修改；仅作为变异实验对象被临时改写并逐字节还原）

## 变异实验表（6 条；每条 cp 备份 → 变异 → 门禁 → cp 还原 → cmp + sha256）

| # | 文件:行 | 原片段 → 改后片段 | 工具 | RC | 失败数 | 红掉的用例 | 失败原因 | 还原 |
|---|---|---|---|---|---|---|---|---|
| M1 | `instance-ops.ts:276` | `patch.label = label.value` → `.trim()` | vitest | 1 | 1 failed / 1297 passed | **L3 行内改名「原样保存」…** | `AssertionError: expected '改名　（旧） - 2' to be '\t 改名　（旧） - 2 '` | cmp=0，sha256 复原 |
| M2 | `instance-item.ts:85` 前 | 注入「同 provider 重名自动加序号」块 | vitest | 1 | 1 failed / 1297 passed | **L4 同 provider 下改名到已存在的名字不被去重改写…** | `AssertionError: expected '备用 2' to be '备用'` | cmp=0，sha256 复原 |
| **M3a** | `config-provider-card.tsx:222` 后 | 加**可选** `onProvider?: ((id: string) => void) \| undefined` | tsc | **2** | 2 error | `_NoUnknownCallback`(:90) + `_NoProviderCallback`(:92) | `error TS2344: Type 'false' does not satisfy the constraint 'true'` | cmp=0，sha256 复原 |
| M3b | 同上 | 同上 | vitest | 0 | 0 failed | —（判别力在编译期，运行期本不该红） | — | cmp=0，sha256 复原 |
| M4 | `config-provider-card.tsx:199` | provider 段 `<span>` → `<button type="button">` | vitest | 1 | 6 failed / 1292 passed | P2、P3、P3b、C13、C19、C19b | `AssertionError: expected 'BUTTON' to be 'SPAN'` 等 | cmp=0，sha256 复原 |
| M5 | 测试面探针 `config-provider-card.spec.tsx` | P3 的 `renderCard()` → `renderCard({instance:{label:''}})`（合法产物） | vitest | 0 | 0 failed | —（**不误红**，旧判据下此处为 1 failed） | — | cmp=0，sha256 复原 |
| M6 | 测试面探针 | 注回旧判据「全按钮文本不含 `Open Code Go`」+ 合法空名实例 | vitest | 1 | 1 failed / 1297 passed | P3 | `AssertionError: expected true to be false` | cmp=0，sha256 复原 |

六条变异的失败原因除 M3a（类型约束失败 TS2344，这是该条**唯一正确的红法**，非解析错误）外全部为 `AssertionError`；无 PARSE_ERROR。

## 还原证明

变异只在 4 个文件上发生（`instance-ops.ts` / `instance-item.ts` / `config-provider-card.tsx` / `config-provider-card.spec.tsx`），每条改前 `cp` 到 `/tmp/mut-6-2b/<name>.bak`、改后 `cp` 覆盖还原，随后 `cmp` 与**文件 sha256** 双重核对：

```
config-provider-card.tsx        9f1387a7f4e171e9…   cmp vs 备份 = 0
instance-ops.ts                 fe1bf50b59a8f767…   cmp vs 备份 = 0
instance-item.ts                a732a70e17eac8c2…   cmp vs 备份 = 0
config-provider-card.spec.tsx   3a4016686c0ab846…   cmp vs 备份 = 0
```

全程未使用 `git checkout --` / `git restore` / `git stash`。开工与收工的 `git status --porcelain -uall` 差异**只有本轮应增的部分**：新增 `docs/limits/cost-panel.md` 的 1 条修改与未跟踪的 `task-back/fix-6.2.md`（`.log` 命中 `.gitignore` 的 `*.log`，按规范保持未跟踪）。`.kiro/specs/…/tasks.md` 与 `design.md` 的 `M` 状态是**上一轮遗留**，本轮零改动（可用 `git diff -- tasks.md` 复核：仍只有一条 `[x] 6.2` 的勾选，属控制器待办）。

## 门禁（最终代码，变异全部还原后自跑）

| 门禁 | RC |
|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 |
| `pnpm -C packages/dsh-cost-panel test` | 0（1298 passed / 47 files） |
| `pnpm -C packages/dsh-cost-panel build` | 0 |
| `pnpm lint` | 0 |
| `pnpm fmt:check` | 0 |
| `pnpm check:repo` | 0（18 段 / 9 包） |

格式化用 `pnpm fmt`；未用 `git add` 添加任何 `.log`。

## 未做事项

1. **Suggestion-1 的行为未改**（控制器裁决）：全空白名在卡面仍是空白，只登记为已知限制。要加「未命名」标记属需求层裁决（会与「不裁剪」形成落库值 / 展示值两个口径）。
2. **Suggestion-3 未动**：`tasks.md` 本轮零改动，6.2 的勾选状态仍留给控制器处理。
3. **`design.md` 未动**（控制器已就地改写）。
4. 并发创建的跨进程唯一性仍未覆盖（上轮回执已登记，属跨票改动，本轮不涉及）。
5. 契约层断言（`_NoUnknownCallback` / `_NoProviderCallback`）是纯编译期符号，vitest 运行期不再对它有断言——这是刻意选择（运行期可见的键集只能来自测试自己写的对象）。若控制器要求运行期也有锚，需要另立机制（如构建期 AST 扫描），本轮不做。
