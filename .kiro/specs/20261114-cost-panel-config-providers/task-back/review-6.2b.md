---
STATUS: APPROVED
VERDICT: APPROVED
TASK: 6.2 默认命名与 provider 只读约束（整改复评）
---

# 复评 6.2b · 整改项判定（评审者自跑证据）

对象：`task-back/review-6.2.md`（前轮两项 Blocker）、`task-back/fix-6.2.md`（整改回执）、
`task-back/impl-6.2.md`、`requirements.md` 1.3/1.5/1.7、`tasks.md` 6.2，以及工作区全部未提交改动。
所有命令在 worktree `auto-50d60526` 内执行；源码改动面**本轮未由实现者触碰**（见「整改项 3」与机械检查）。

## 一、整改项逐条判定

| # | 前轮要求 | 回执声称的落点 | 我的实测判据 | 判定 |
|---|---|---|---|---|
| 1 | Blocker-1：PATCH 路径补「原样保存」逐字断言 | `instances.spec.ts` L3（`:563`）、L4（`:580`） | 见下表 M1/M2/M7/M8；L3 用 `toBe(raw)` 比对**落盘值**（`store.writes[0][0].label`，真实写缝捕获）与**响应体**（`instancesOf(captured)`，真实 JSON 解析），`raw = '\t 改名　（旧） - 2 '` | **已修**（判别力实测成立） |
| 2 | Blocker-2：P3 契约断言恒真 + 误红合法产物 | `config-provider-card.spec.tsx` `:76-92` 类型层断言、P3 `:306`、P3b `:335` | 见 M3a/M4/M12/M13/M6；关键验收 **M3a：加可选 `onProvider?` → tsc RC=2，`error TS2344` 在 `:90` 与 `:92`**（前轮实测该变异双绿） | **已修**（判别力移到编译期并实测生效）；**新发现 1 条非阻塞误红（M13）** |
| 3 | Suggestion-2：`instance-label.spec.ts` 悬空 L6 引用 | 改指真实用例名 | `grep -rn '\bL6\b' tests` 只剩 `instance-label.spec.ts:131` 的真实 L6 用例本体；`:77-79` 现写「L2 用户填写的名称原样落盘」「L4 同 provider 下改名到已存在的名字不被去重改写」，两用例在 `instances.spec.ts` 逐字存在 | **已修** |
| 4 | Suggestion-1：全空白名无护栏 | `docs/limits/cost-panel.md:33` 登记为已知限制 | 条目落在「已知功能缺口（不修的理由）」节，含判据／表现／口径出处／不修理由，**未写成「已修」** | **已登记**，但**句内有一处事实错误**（见 Suggestion-1） |
| 5 | 巡查：`tasks.md` 本轮不应有改动 | 回执称零改动 | `stat` mtime `11-17 00:35:51`，早于 `review-6.2.md`（`01:06`）与 `fix-6.2.md`（`01:29`）；`git diff -- tasks.md` 仍只有一行 `- [ ] 6.2` → `+ [x] 6.2`（上一轮越权遗留） | **本轮确为零改动**（越权项仍待控制器处理） |

### 1.1 `(c)` L3 的 `toBe(raw)` 是否真逐字（不是快照折叠、不是先 trim 再比）

- 比对两端都是**运行期真实产物**：`store.writes` 来自 `makeStore().write` 的 `structuredClone(next)`（`instances.spec.ts:69-91`），响应体来自 `JSON.parse(captured.body)`；无 `toMatchSnapshot`、无 `toEqual` 宽松、无手写期望值。
- 不止「trim」有效：M7 把 `patch.label` 改成 `label.value.replace(/\s+/gu, ' ')`（内部空白归一，不动首尾）→ L3 仍红（`expected ' 改名 （旧） - 2 ' to be '\t 改名　（旧） - 2 '`）。即判据覆盖「首尾 + 内部 + 制表符 + 全角空格」的逐字性，不只是首尾。

### 1.2 `(d)` 反向自证是否有效

- 事实：去掉 L3 末尾两条反向自证（`expect(raw.trim()).not.toBe(raw)` 与 `expect(落盘值).not.toBe(raw.trim())`）后，在 `.trim()` 变异下 **L3 依然红**（M8：1 failed，`AssertionError` 仍来自 `toBe`）。结论：**判别力承重在 `toBe` 本体，反向自证不是承重件**，删掉不影响判别。
- 其中 `expect(raw.trim()).not.toBe(raw)` 由 `raw` 字面量自身决定（样本含首尾空白 → 恒真），属「样本守卫」性质（防止日后有人把样本改成无空白）；`expect(落盘值).not.toBe(raw.trim())` 在 trim 变异下会独立红一次，与 `toBe` 同向冗余。二者无害、非恒真冒充判别力，但也不应被当作 L3 的判别力来源。

## 二、变异实验（14 条，全部我自跑；每条形如 `cp 备份 → 变异 → 全包/tsc → cp 还原 → cmp`）

失败原因列只出现 `AssertionError` 与 `TS2344` / `TS2741` / `TS2322` 类型错误，**无 PARSE_ERROR / Transform failed / 作用域错误**。

| # | 文件:行 | 原片段 → 改后片段 | 工具 | RC | 失败数 | 红掉的用例 | 失败原因 |
|---|---|---|---|---|---|---|---|
| **M1** | `src/routes/shared/instance-ops.ts:276` | `patch.label = label.value` → `label.value.trim()` | vitest | 1 | 1 failed / 1297 passed | **L3 行内改名「原样保存」** | `AssertionError: expected '改名　（旧） - 2' to be '\t 改名　（旧） - 2 '` |
| **M2** | `src/routes/instance-item.ts:85` 后注入 | `persist` 前把「同 provider 同名 → 追加 ` 2`」接到 PATCH | vitest | 1 | 1 failed / 1297 passed | **L4 同 provider 下改名到已存在的名字不被去重改写** | `AssertionError: expected '备用 2' to be '备用'`（M2 变异本身 tsc RC=0，语法有效） |
| **M3a** | `src/client/components/settings/config-provider-card.tsx` 接口 `onCredential` 行后（约 `:222`） | 加 **可选** `onProvider?: ((id: string) => void) \| undefined` | **tsc** | **2** | 2 error | `_NoUnknownCallback`(spec `:90`) + `_NoProviderCallback`(spec `:92`) | `error TS2344: Type 'false' does not satisfy the constraint 'true'`（同变异下 vitest RC=0 / 1298 passed，符合回执声明的「判别力在编译期」口径） |
| **M4** | 同上位置 | 加 **必需** `onProviderSwap: (id: string) => void` | tsc | 2 | **8 error** | `:90` TS2344；调用点 `cost-panel-settings-card.tsx:356` TS2741；spec `:135` TS2322、`:429`/`:440`/`:830`/`:859`、`credential-dialog.spec.tsx:282` 各 TS2741 | 类型错误（`Property 'onProviderSwap' is missing`），无解析错误 |
| **M5** | `config-provider-card.tsx:243` | `const locked = disabled \|\| broken` → `= disabled` | vitest | 1 | 5 failed / 1293 passed | **5.4 巡查**：C19、C19b、C20、C22、C24 | `AssertionError`（如 `expected 'BUTTON' to be 'SPAN'` 一类的可写面断言失败） |
| **M6** | `config-provider-card.spec.tsx` 探针 | 注回旧判据「全按钮文本不含 `Open Code Go`」+ 喂空名实例 | vitest | 1 | 1 failed / 1298 passed | 探针用例（复现前轮 P3 误红） | `AssertionError: expected true to be false` |
| **M7** | `instance-ops.ts:276` | `label.value` → `label.value.replace(/\s+/gu, ' ')` | vitest | 1 | 1 failed / 1297 passed | **L3** | `AssertionError: expected ' 改名 （旧） - 2 ' to be '\t 改名　（旧） - 2 '` |
| **M8** | `instance-ops.ts:276` + 删 L3 两条反向自证 | `.trim()` 且删 `not.toBe(raw.trim())` 两行 | vitest | 1 | 1 failed / 1297 passed | **L3**（删反向自证后仍红 → 判别力在 `toBe`） | `AssertionError: expected '改名　（旧） - 2' to be '\t 改名　（旧） - 2 '` |
| M10 | `instance-ops.ts:169` | `const DEFAULT_LABEL_SEQ_START = 2` → `= 1` | vitest | 1 | 6 failed / 1292 passed | L1（端点）+ `instance-label` L2/L3/L4/L5/L6 | `AssertionError: expected 'DeepSeek 1' to be 'DeepSeek 2'` |
| M11 | `config-provider-card.tsx:197` | ProviderNameSegment 输出掺入 `instanceId` 条件文本 | vitest | 1 | 6 failed / 1292 passed | **5.6 C6**、P2、P3b、C2、R5、S1 | `AssertionError`（前缀段文本/两段式断言失败） |
| M12 | 接口 `onCredential` 行后 | 加可选**非函数**写面 `writableProviderId?: PanelProviderId \| undefined` | tsc | **0** | 0 | —（闭集只覆盖函数型键；见 FYI-2） | — |
| **M13** | `config-provider-card.spec.tsx` P3 | `renderCard()` → `renderCard({instance: makeInstance({credentialConfigured: false})})`（合法形态：需求 2.4「未配置凭据保留卡 + 警示 pill」） | vitest | 1 | 1 failed / 1297 passed | **P3**（新判据误红，见 Suggestion-2） | `AssertionError: expected [ 'dot','provider','label', …(4) ] to deeply equal [ 'dot','provider','label', …(3) ]` |
| M14 | `add-provider-dialog.tsx:101` | `const ready = providerId !== '' && kind !== ''` → `= true` | vitest | 1 | 6 failed / 1292 passed | **6.1 D1–D4 巡查**：C1、C3、C5、C6 等 | `AssertionError`（确认钮 `disabled` / 缺项点名断言失败） |

变异备份目录：`/tmp/mut-6-2c/`（`instance-ops.ts.bak`、`instance-item.ts.bak`、
`config-provider-card.tsx.bak`、`config-provider-card.spec.tsx.bak`、`instances.spec.ts.bak`、
`add-provider-dialog.tsx.bak`）。全程**未**使用 `git checkout --` / `git restore` / `git stash`。

## 三、还原证明（`cmp` 逐字节）

每条变异后都以 `cp <bak> <file>` 覆盖还原并立即 `cmp`，输出均为 `IDENTICAL`：

```
M1  cmp instance-ops.ts.bak            → IDENTICAL
M2  cmp instance-item.ts.bak           → IDENTICAL
M3a cmp config-provider-card.tsx.bak   → IDENTICAL
M4  cmp config-provider-card.tsx.bak   → IDENTICAL
M5  cmp config-provider-card.tsx.bak   → IDENTICAL
M6  cmp config-provider-card.spec.tsx.bak → IDENTICAL
M7  cmp instance-ops.ts.bak            → IDENTICAL
M8  cmp instance-ops.ts.bak + instances.spec.ts.bak → IDENTICAL（双文件）
M10 cmp instance-ops.ts.bak2 + instance-ops.ts.bak  → IDENTICAL
M11 cmp config-provider-card.tsx.bak   → IDENTICAL
M12 cmp config-provider-card.tsx.bak   → IDENTICAL
M13 cmp config-provider-card.spec.tsx.bak → IDENTICAL
M14 cmp add-provider-dialog.tsx.bak    → IDENTICAL
```

开工备份的 sha256（与回执 `fix-6.2.md:71-75` 记录的值逐字相同）：
`config-provider-card.tsx=9f1387a7f4e171e9…`、`instance-ops.ts=fe1bf50b59a8f767…`、
`instance-item.ts=a732a70e17eac8c2…`、`config-provider-card.spec.tsx=3a4016686c0ab846…`。
开工与收工的 `git status --porcelain -uall` 均为 14 行、条目逐行相同（仅新增本文件与
`review-6.2b.log`，`.log` 未 `git add`）。

## 四、门禁（还原后自跑，最终代码）

| 门禁 | RC | 读数 |
|---|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | **0** | `tsc --noEmit`，无输出 |
| `pnpm -C packages/dsh-cost-panel test` | **0** | `Test Files 47 passed (47)` / `Tests 1298 passed (1298)` |
| `pnpm -C packages/dsh-cost-panel build` | **0** | — |
| `pnpm lint` | **0** | oxlint（`--deny-warnings`） |
| `pnpm fmt:check` | **0** | oxfmt |
| `pnpm check:repo` | **0** | 「扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1）」 |

变异前基线同样六项全 0（`TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0`）。完整输出见
`task-back/review-6.2b.log`（逻辑见 `/tmp/f-*.log`）。

## 五、机械检查

| 检查 | 结果 |
|---|---|
| 新增 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` | **0**（对全部 10 个改动文件逐文件 grep） |
| `R-1-CM-TYPE-2`（无 `as never`） | **通过**：`grep -rn 'as never' src tests` 零命中；`pnpm lint` RC=0（含 `dsh/no-as-never`） |
| `R-1-HS-CFG-6`（凭据不进日志/错误响应/明文落盘） | **通过**：本轮改动面不含凭据写入；新增 `limits` 条目仅为文档陈述，无明文凭据 |
| `R-1-CL-I18N-4`（样式一律 `*.module.css`、不运行期注入） | **通过**：本轮未新增任何样式文件/`styles/` 目录；P3/P3b 的文案经 `t(KEY.*)` 取字典 |
| `R-2-CM-PKG-3`（`src/client` 落点表与根文件白名单） | **通过**：未新增 `src/client` 二级目录，`provider` 段封装落在既有 `settings/` |
| 明文凭据 | **0**（仅命中既有 `tests/behaviors/credentials.spec.ts` 的 `sk-1234567890abcdef` 假串，HEAD 已存在、非本轮改动） |
| 边界溢出 | **无**：改动全部落在 `packages/dsh-cost-panel` + `docs/limits/cost-panel.md` + 本 spec `task-back/` |
| `tasks.md` 本轮改动 | **0**（mtime 与 diff 双向核对，见判定表第 5 行） |
| `design.md:191` 口径 | **已就地改写**为「空时由 provider 展示名生成，同 provider 下重名追加序号（`基名 2` 起，取最小空位）」；`grep '额度类型组合'` 零命中，**无新旧两套说法** |

## 六、严重级别发现

### Suggestion-1 · `docs/limits/cost-panel.md:33` 有一处事实不符：「额度条首行」不渲染实例名
- 原文：「卡面名称位与额度条首行**渲染为一片空白**」。
- 实测：实例卡额度条（`config-provider-card.tsx:401-420`）的 `dt` 取
  `t(percent ? column.shortKey : KEY.panelBalance)`、`dd` 取 `readoutText(t)`——**两者都与 `instance.label` 无关**。全仓 `instance.label` 的渲染点只有三处：卡面 `displayName`（`:262`/`:350`）、凭据弹层身份串 `whoOf`（`cost-panel-settings-card.tsx:301`，全空白名会渲染成 `provider ·    `）、改名输入框草稿。
- 判定：非阻塞，但文档是要进版本库的对外陈述，且这句是我前轮 `review-6.2.md:101` 推断失准后被照抄进 limits 的。建议就地改为「卡面名称位（以及凭据弹层的身份串）出现空白」，不要提额度条。

### Suggestion-2 · P3 的 `data-head-part` 全集相等判据对本票**另一个**合法形态误红（与上轮 Blocker-2 证据二同机制）
- 事实：M13 —— 用 `makeInstance({ credentialConfigured: false })`（需求 2.4 的常态：未配凭据仍保留卡并出警示 pill）渲染，P3 立即红：
  `expected [ 'dot','provider','label', …(4) ] to deeply equal [ 'dot','provider','label', …(3) ]`。原因：`credential-missing` 也是一个 `data-head-part` 落点（`config-provider-card.tsx:383`），只在未配凭据时出现；P3 的 `toEqual` 把「6 个落点的特定渲染模式」写成了契约。
- 与上轮的区别：上轮判据「按钮文本不含 `Open Code Go`」误红的是**文案**，本轮误红的是**条件落点**；机制相同（拿某一渲染形态的快照当结构约束），且前轮整改把误红点从「空名回退名」搬到了「未配凭据」。`P3` 注释里「故不再与合法展示名冲突」这句只对展示名成立，对其它合法条件落点不成立。
- 判定：**非阻塞**（P3 在当前覆盖形态内有效、不恒真、产品行为无缺陷），但建议收口前顺手收窄：改为 `headParts.filter(part => part !== 'credential-missing')` 再比，或直接断言「`provider` 落点恰 1 个 + 段内可编辑控件为 0 + 非改名入口按钮文本闭集」（后两条 P3 已有）。

### FYI-1 · 全包存在一条与我变异无关的偶发失败（`settings.spec.tsx` S3）
- 我在 M5b（把 P3 的 `renderCard()` 换成空名实例，属合法形态）**首跑**时观测到 1 failed，红的是
  `settings.spec.tsx > 需求 1.6/1.7 > S3 改名失败 → 卡面名字回滚为 store 原值`：
  `AssertionError: expected '改坏了' to be '个人'`（`:909`）。
- 但同一变异**重跑 2 次 RC=0**（1298 passed），未变异的全包我也跑了 9 次（`/tmp/full-*.log`、`/tmp/fl-*.log`）**全绿**；单跑 `settings.spec.tsx` 3 次全绿（40 passed）。故这是**偶发**，不是 P3 误红，也不是回执声明的门禁可复现失败。
- 该文件本轮未被改动（`git status` 无它），机制上像 `findByText` 与乐观态回滚之间的时序竞争。不影响本轮判定，登记备查。

### FYI-2 · 契约闭集的边界：只覆盖「函数型键」，可选非函数写面不拦
- M12：给接口加可选 `writableProviderId?: PanelProviderId | undefined`，`typecheck` **RC=0 不红**。
- 这是 `_NoUnknownCallback` 定义的自然结果（`CallbackKeyOf` 只收 `(...args) => unknown`），也与用例标题自称的「函数型键闭集」一致。实际风险低：provider 前缀段是纯文本 `span`（`ProviderNameSegment` 的 props 只有 `providerId` / `instanceId`），光有值没有回调与控件仍改不动；且 `_NoProviderCallback` 对本票点名的 `onProvider` 字面键显式兜底。登记为已知边界，不必改。

### 对 `(c)` 口径「运行期无契约断言、判别力全靠 `tsc`」的裁决：**可接受**
- 它不是「没人跑的检查」：`scripts/lib/gates.mjs:23` 的 `STEPS` 含 `{ name: 'typecheck', command: 'pnpm -r typecheck' }`，而 `check:all`（`package.json:15`）与 `.githooks/pre-commit`、`.githooks/pre-push` 都 `exec node scripts/check-all.mjs`，即提交与推送两级钩子都跑它。
- 绕过口子实测为零：`config-provider-card.tsx` 内无 `Record<string, unknown>` props 索引、无 `{...props}` / `{...rest}` 透传、无 `as unknown`；仅有的 `as const` / `as PanelProviderId` 是常量表与既有 kind 收窄，均不涉及 props 键集。
- 结论：可选回调这一档确实只有编译期能看见（`satisfies` 不改运行期值），把判据移到类型层是唯一有判别力的载体，且门禁覆盖到位。

## 七、结论

前轮两项 Blocker 均已**实质修复**，且修复的判别力由我自跑的变异支撑（M1/M2/M7/M8 针对 Blocker-1；
M3a/M4/M6 针对 Blocker-2）。六项门禁全 0、1298 例全绿、还原逐字节相同、无占位标记、无明文凭据、
`tasks.md` 本轮零改动、`design.md:191` 已就地收口。放行；Suggestion-1（文档事实）与
Suggestion-2（P3 落点全集过约束）建议在收口提交前顺手处理，不构成放行条件。
