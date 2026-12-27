---
- STATUS: CHANGES_REQUESTED
- VERDICT: CHANGES_REQUESTED
---

# 评审 6.2 默认命名与 provider 只读约束

- TASK: 6.2 默认命名与 provider 只读约束（`_Requirements: 1.3, 1.5, 1.7_`）
- 评审对象：`git status --porcelain -uall` 实显 8 改 + 2 新；源码面 4 文件（`routes/instance-collection.ts`、`routes/shared/instance-ops.ts`、`client/settings/config-provider-card.tsx`、`client/settings/add-provider-dialog.tsx`），测试面 3 改 + 1 新
- 证据全文：`task-back/review-6.2.log`（六项门禁原始输出 + 9 条变异原始日志路径）

**STATUS: CHANGES_REQUESTED** ／ **VERDICT: CHANGES_REQUESTED**

一句话结论：默认命名的**落点、算法、缺名称口径**三条都成立且算法我用 8192 组对抗用例证到零违规；驳回原因是**两条实质缺口**——(1) 「用户填写的名称原样保存」在**唯一可达路径**（行内改名 → `PATCH` → `patchFromBody`）上零覆盖，把 `patch.label` 加 `.trim()` 后 1295 例全绿（回执 L68 声称「用纯函数 + 端点用例把它钉死」与事实不符）；(2) P3 的契约层断言**恒真**——它枚举的是测试自己写的对象字面量，不是接口真键集，新增**可选** `onProvider?: (id) => void` 后 vitest 全绿、tsc 也全绿；同一条用例的第二半还会对本票**合法**产物（空名实例回退显示 provider 名）误红。

---

## 必查清单逐条判定

| # | 条目 | 判定 | 实测判据（我自己跑出来的） |
|---|---|---|---|
| 1 | 默认命名落点（host 追加点 + `defaultLabelFor`） | **成立** | client 创建载荷确实只有两键（`cost-panel-settings-card.tsx:262` `createInstance({ sourceProviderId, kind })`），故 client 拿不到「现值」是事实不是选择；`draftFromBody` 仍是纯校验：`instance-label.spec.ts` S3 断 `draftFromBody({sourceProviderId,kind}).label === ''`，把兜底留在端点追加点（`instance-collection.ts:113`）是唯一串行点。**有没有更简做法**：无。「client 算名」遇多标签页并发即同名（TOCTOU）；「`draftFromBody` 兜底」拿不到 `current`，必然要在端点再算一次 → 两处拼名。TOCTOU 理由成立。 |
| 2 | 序号算法正确性 | **成立** | 自建穷举：对 `{2..12}` 的**任意**子集占用 × 加/不加基名 × 加/不加无关名 × 加他 provider 空名干扰 = **8192 组，violations=0**；每组同时验「结果不在 taken 中」与「结果是 ≤14 区间内最小空位」。散点用例：占 `{base,base 2,base 4}` → `DeepSeek 3`；占 `{base,base 2..base 21}`（21 个）→ `DeepSeek 22`；占 `{base 3..base 11}` → `DeepSeek`（base 空则取 base）；他 provider 占 `DeepSeek` → 本家仍 `DeepSeek`。**边界证明**：候选区间 `2..limit` 共 `limit-1 = taken.size+1` 个槽，最多 `taken.size` 个被占 → 必有空位，`return base ${limit+1}` 不可达（可达则需 `taken.size+2 > taken.size` 个互不相同的占用，矛盾）。无死循环（定界 for）。 |
| 3 | 「缺名称」口径 = 键缺省或 `''`，`'   '` 原样保存 | **成立但留可见后果** | S2（`instance-label.spec.ts:61`）断 `'   '` → `'   '` 且 `not.toBe('DeepSeek')`；`instances.spec.ts:320` 用 `'\t  DeepSeek　（团队） '` 断端点落盘逐字。与 1.5/不裁剪自洽：判空必须先 trim，与「不裁剪」直接冲突，实现选了不违反明文的一侧。**后果**：`config-provider-card.tsx:262 displayName = settledLabel === '' ? providerName : settledLabel` → 全空白名在卡面上是一格空白，无「未命名」护栏。见 Suggestion-1。 |
| 4 | 占用集合按**展示名**算（`label===''` 回退 base） | **必需，实测必需** | 变异 Ma（去掉回退，只收 `instance.label`）→ `Tests 1 failed`，正是 L5（`AssertionError: expected 'DeepSeek' to be 'DeepSeek 2'`）。去掉后迁移来的空名实例卡面显示 `DeepSeek`，新建缺名实例也拿 `DeepSeek` —— 两卡同名。 |
| 5 | 「原样保存」：`patchFromBody` 不 trim、不去重，断言 `toBe` 逐字 | **创建面成立，PATCH 面零覆盖** | 创建面：S1 用 `toBe` 且附反向自证 `not.toBe(raw.trim())`；S2/L2 亦然。**但**变异 Mc2（`instance-ops.ts:276 patch.label = label.value` → `.trim()`）→ `Tests 1295 passed (1295)`，RC=0。任务文本的「用户填写的名称原样保存」在创建面**不可达**（弹窗不采集名称，`add-provider-dialog.tsx` 零文本控件，实测 D5 集合为空），实际承载路径只有行内改名 `PATCH`；该路径现无任何逐字断言（`instances.spec.ts` PATCH 段 9 条用例的 label 全是 `'改名后'`／`'仅改名'`／`'不该落地'` 这类无空白串）。见 **Blocker-1**。 |
| 6 | provider 只读三层结构保证 | **① ② 控件层成立；契约层断言恒真** | ① `ProviderNameSegment`（`config-provider-card.tsx:196`）props 只有 `providerId`/`instanceId`，渲染结果不依赖 label——P2 三档（`''`/`团队`/`Open Code Go`）逐字恒等，变异 Mf（前缀段拼 `${providerName} · ${displayName}`）→ 5 failed（C2/C6/P2/R5/S1）。③ 弹窗零自由文本：D5 集合长度 0 + D10 反向自证；变异 M4-repro 注入 `<input>` → 2 failed（D5/D10）。② **不成立**：P3（`config-provider-card.spec.tsx:279`）枚举的是 `Object.keys({...} satisfies ConfigProviderCardProps)` —— 运行期值就是测试手写的那个字面量，`satisfies` 不改值，故断言恒真。实测新增**可选** `onProvider?: ((id: string) => void)` 后 vitest `1295 passed`、`tsc --noEmit` RC=0 零 error。见 **Blocker-2**。 |
| 7 | 不破既有（5.6 C6 / 5.4 locked / 6.1 D1–D4） | **成立且有判别力** | 抽查两条变异：Me（删 `commitRename` 的 `if (locked)` 守卫）→ `1 failed`，正是 C24「编辑态转损坏 → blur 零 `onRename`」（`AssertionError: to not be called at all, but actually been called 1 times`）；Mf（前缀段拼名）→ C6 红。6.1 的 D 系列：M5 复现（确认时改写 providerId）→ 我跑全包得 3 failed（回执单文件范围写 2，多出的 D2 在 `settings.spec.tsx`，非矛盾）。 |
| 8 | 边界与规范 | **成立** | 改动 4 源文件全在 6.2 边界（实例集合路由 / 共享 ops / 两 client 文件）+ 4 测试文件；`grep -rn 'as never'` 零命中（R-1-CM-TYPE-2）；`git diff -U0` 新增行零 `TBD/TODO/FIXME/HACK/XXX`；新增行零凭据模式（R-1-HS-CFG-6）；样式未新增类文件、无运行期注入（R-1-CL-I18N-4）；`src/client/` 未新增根文件或目录（R-2-CM-PKG-3，且 `pnpm check:repo` RC=0）。**越权**：`tasks.md:144` 被实现者勾成 `[x]`，非本票职责，控制器处理。 |
| 9 | 回执与事实一致性 | **两条不符** | (a) 回执 L68「故该口径由行内改名（`patchFromBody`）承载，本票用纯函数 + 端点用例把它钉死」—— 实测 Mc2 全绿，PATCH 面零判别力，**未钉死**。(b) 回执 L28「`design.md` 与 `design/cost-panel-sidebar/` 里查过，**无既有口径**」——`design.md:191` 明写「`label` 空时由 provider 名 + 额度类型组合生成」，与实现的「provider 名 + 序号」口径不同，属「查过却未发现」。回执其余可核部分属实：M1 我复现 → `Tests 6 failed`（与回执的 6 一致），M4 → 2 failed、M5 → 红在其中，均 `AssertionError`。 |

## 对抗用例结果（`defaultLabelFor`，自建，非回执用例）

| 构造 | 期望 | 实得 | 结论 |
|---|---|---|---|
| `[]` | `DeepSeek` | `DeepSeek` | ✓ |
| 占 `{base, base 2, base 4}` | `DeepSeek 3`（回填空位） | `DeepSeek 3` | ✓ |
| 占 `{base, base 2..base 21}`（21 个稠密） | `DeepSeek 22` | `DeepSeek 22` | ✓ |
| 占 `{base 3..base 11}`，base 空闲 | `DeepSeek` | `DeepSeek` | ✓ |
| 仅他 provider 下占 `DeepSeek` | `DeepSeek` | `DeepSeek` | ✓ |
| 两条 `label: ''` 空名实例 | `DeepSeek 2`（两者都占 base） | `DeepSeek 2` | ✓ |
| `label: ''` + 用户自起 `DeepSeek 2` | `DeepSeek 3` | `DeepSeek 3` | ✓ |
| 用户自起 `备用` | `DeepSeek`（不占基名） | `DeepSeek` | ✓ |
| 任意子集穷举 8192 组（含最小空位性） | 无重复、取最小空位 | violations = 0 | ✓ |

## 变异实验（9 条；每条 cp 备份 → 变异 → 全包 vitest → cp 还原 → cmp）

| # | 文件:行 | 原 → 改 | 失败数 | 红掉的用例 | 失败原因 | 还原 |
|---|---|---|---|---|---|---|
| Ma | `instance-ops.ts:194` | `taken.add(label === '' ? base : label)` → `taken.add(label)` | 1295→1 failed | L5 | AssertionError | cmp IDENTICAL |
| Mb | `instance-ops.ts:169` | `DEFAULT_LABEL_SEQ_START = 2` → `= 1` | 6 failed | L2 L3 L4 L5 L6 L1 | AssertionError | cmp IDENTICAL |
| Mc | `instance-ops.ts:165` | `{ ok: true, value }` → `{ ok: true, value: value.trim() }` | 3 failed | S1 S2 L2 | AssertionError | cmp IDENTICAL |
| **Mc2** | `instance-ops.ts:276` | `patch.label = label.value` → `.trim()` | **0 failed（1295 全绿）** | — | **无红 → 覆盖缺口** | cmp IDENTICAL |
| **Md** | `config-provider-card.tsx:222` | 接口加 `onProvider?: ((id: string) => void)` | **0 failed（1295 全绿）**；tsc RC=0 | — | **vitest 与 tsc 双绿 → P3 恒真** | cmp IDENTICAL |
| Md2 | 同上，改为**必需** `onProvider: (id) => void` | — | 0 failed；**tsc RC=2，8 error**（TS2741×6 / TS2322 / TS1360） | — | 类型层才红 | cmp IDENTICAL |
| Me | `config-provider-card.tsx:280` | 删 `commitRename` 的 `if (locked)` 守卫 | 1 failed | C24 | AssertionError | cmp IDENTICAL |
| Mf | `config-provider-card.tsx:318` | `ProviderNameSegment` → 前缀段拼 `· displayName` | 5 failed | C2 C6 P2 R5 S1 | AssertionError | cmp IDENTICAL |
| M4r | `add-provider-dialog.tsx:138` | 第二级前插 `<input type="text">` | 2 failed | D5 D10 | AssertionError | cmp IDENTICAL |
| P3b | `config-provider-card.tsx:318` | 前缀段改 `<button>` | 5 failed | P2 P3 C13 C19 C19b | AssertionError | cmp IDENTICAL |
| P3p | 测试面探针（改完即还原） | P3 的 `renderCard()` → `renderCard({instance: {label: ''}})`（框架**合法**产物） | **1 failed** | P3 | `AssertionError: expected true to be false` | 已还原，`git diff --stat` 仍 45 行 |

**全部变异后** `cmp` 逐条 IDENTICAL；`git status --porcelain -uall` 与变异前完全一致（8 改 + 2 新）。未使用 `git checkout --` / `git restore` / `git stash`。

## 门禁（自跑，两次：变异前基线 + 全部还原后）

| 门禁 | 基线 RC | 还原后 RC |
|---|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 0 |
| `pnpm -C packages/dsh-cost-panel test` | 0（1295 passed / 47 files） | 0（1295 passed / 47 files） |
| `pnpm -C packages/dsh-cost-panel build` | 0 | 0 |
| `pnpm lint` | 0 | 0 |
| `pnpm fmt:check` | 0 | 0 |
| `pnpm check:repo` | 0 | 0 |

## 机械检查

- 测试套件：**PASS**（1295/1295，47 文件，两次同结果）
- TBD/TODO/FIXME/HACK/XXX（新增行）：**CLEAN**
- 凭据/密钥（新增行）：**CLEAN**
- `as never`：**CLEAN**（R-1-CM-TYPE-2）
- 静态检查（typecheck / oxlint / check:repo）：**PASS**
- 边界：**WITHIN**（4 源 + 4 测试，均在 6.2 声明面内）
- RED 阶段：**N/A**（无行为新增的 RED 要求，实为口径落地）

## 严重级别发现

### Blocker-1 · 「原样保存」在唯一可达路径上零覆盖，且回执声称已钉死
- 定位：`packages/dsh-cost-panel/src/routes/shared/instance-ops.ts:276`（`patch.label = label.value`）；缺口在 `packages/dsh-cost-panel/tests/routes/` —— PATCH 段（`instances.spec.ts:492`起，9 条用例）无一条带首尾空白/制表符的 label。
- 证据：变异 Mc2 加 `.trim()` 后 `Tests 1295 passed (1295)`，RC=0。
- 为何是 Blocker 而非覆盖不足的小缺口：创建面**不采集名称**（弹窗零文本控件，D5 实测集合为空），任务文本「用户填写的名称原样保存，不做裁剪或去重改写」在当前实现里**只有**行内改名 → `PATCH` → `patchFromBody` 这一条可达路径。这条路径没有断言，等于该条款无任何机械证据；回执 L68 却写「本票用纯函数 + 端点用例把它钉死」——钉的是创建面的 `draftFromBody`，不是承载路径。
- 修法：在 `instances.spec.ts` 的 PATCH 段加一条，`body: { label: '\t 改名　（旧） ' }`，断言 `store.writes[0][0].label` 与响应体均为**逐字**同一串（`toBe`），并附 `not.toBe(raw.trim())` 反向自证；同时把同 provider 下已有一个 `DeepSeek` 作为旁证断「不去重改写」。改完重跑全包，并补一条变异自证（把 `276` 行加 `.trim()` 必须红）。

### Blocker-2 · P3 的契约层断言恒真，且第二半对合法产物误红
- 定位：`packages/dsh-cost-panel/tests/client/components/settings/config-provider-card.spec.tsx:282-293`（`Object.keys({...} satisfies ConfigProviderCardProps)` 后 `.filter(key => /provider|source/i.test(key))`）与 `:296-299`（`names.some(name => /Open Code Go/.test(name))`）。
- 证据一（恒真）：新增 `onProvider?: ((id: string) => void)` 到接口后，vitest `1295 passed`、`tsc --noEmit` RC=0 零 error。原因：`satisfies` 只做静态检查、不改变运行期值，`Object.keys` 拿到的是测试手写的 9 个键，接口新增多少键都看不见。回执 L30「② 契约层——键集里没有匹配项，新增入口会编译期与用例双红（P3）」与实测相反：**可选的**入口（最自然的写法）双绿，只有**必需**的才被 tsc 抓到（Md2 的 8 error），且抓它的是 `cost-panel-settings-card.tsx:356` 等调用点的 TS2741，不是 P3。
- 证据二（误红合法形态）：把 P3 的 `renderCard()` 换成 `renderCard({ instance: makeInstance({ label: '' }) })`——这是本票合法的产物（缺名实例卡面回退显示 `Open Code Go`，正是任务 6.2「默认命名」的产出形态）——P3 立即红：`AssertionError: expected true to be false`。即该断言把「provider 名出现在按钮文本里」当成缺陷，而合法数据形态就会撞上。
- 修法（任一，推荐 a）：a) 把契约层断言改为**真实键集**——用 `keyof ConfigProviderCardProps` 在类型层收窄（例如 `type Forbidden = Extract<keyof ConfigProviderCardProps, \`on\${string}Provider\${string}\` | \`onSource\${string}\`>; const none: Forbidden extends never ? true : false = true` 这类编译期断言），或直接删掉这条恒真断言、只保留 tsc 门禁并说明「可选入口由类型层不可见、需靠 code review」；b) 第二半改为断言「段内 `childElementCount === 0` 且 `tagName === 'SPAN'`」（P2 已覆盖）而不是扫按钮文本里的 `Open Code Go`，避免与合法回退展示名冲突。

### Suggestion-1 · 全空白名在卡面上是一片空白，无护栏
- 定位：`packages/dsh-cost-panel/src/routes/shared/instance-ops.ts:17-19`（口径）与 `packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx:262`（`displayName` 只在 `=== ''` 时回退）。
- 实测后果：`label: '   '` 落库后经 `displayName` 原样渲染 → 卡面名称位与 5 条额度条首行均为空白，用户无法认出这是哪张卡，也没有「未命名」标记。
- 判定：不阻塞。需求 1.5（缺名称→provider 名）与「不裁剪」两条在本输入上直接冲突，实现选了不违反明文的一侧，且回执 L71 已把它登记为待裁决。建议由控制器裁决后，或（i）在展示层对「仅空白」回退到 provider 名并附「未命名」标记（不动落库值，仍满足不裁剪），或（ii）在 `docs/limits/cost-panel.md` 登记该边界。

### Suggestion-2 · `design.md:191` 与 tasks 6.2 口径不一致，回执声称「无既有口径」
- 定位：`.kiro/specs/20261114-cost-panel-config-providers/design.md:191`「`label` 空时由 provider 名 **+ 额度类型** 组合生成」；实现与 tasks 6.2 是「provider 名 + 同 provider 下序号」。
- 判定：不阻塞（tasks 为已批准的更具体契约，实现从 tasks 正确），但 design 的 Data Model 表注仍是旧口径，回执 L28 的「查过，无既有口径」与文件内容不符。建议在收口时把 `design.md:191` 就地改写为「空时由 provider 名生成，同 provider 下重名追加序号；非空原样保存」。

### FYI-1 · 注释里悬空的用例引用
- `packages/dsh-cost-panel/tests/routes/shared/instance-label.spec.ts:78` 写「端点用例在 `instances.spec.ts` 的 **L6** 钉住整链」，但 `instances.spec.ts` 的创建段只有 L1、L2（`grep -c L6` = 0）。同理 `:45` 的 L6 描述在纯函数文件里存在、端点侧不存在。属注释与事实不符，不影响行为。

### FYI-2 · `tasks.md:144` 勾选越权
- 实现者把 6.2 勾成 `[x]`，任务状态归控制器。仅指出，不评审。

## 必需整改（放行条件）

1. 补 PATCH 路径的「原样保存」逐字断言（Blocker-1 修法），并附一条 `.trim()` 变异自证（须红）。
2. 修掉 P3 的恒真契约断言与误红断言（Blocker-2 修法 a 或 b，二者择一但须给自证变异：新增可选 `onProvider` 后必须红，或明确声明该断言退场而由 tsc 承担）。
3. （非阻塞，随整改一并处理更省）`instance-label.spec.ts:78` 的悬空 L6 引用改指真实用例名。

整改后请重派本评审者复核，我不重复做全量门禁以外的读取。
