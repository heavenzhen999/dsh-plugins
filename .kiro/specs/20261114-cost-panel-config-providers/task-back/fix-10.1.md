---
STATUS: READY_FOR_REVIEW
TASK: 10.1 三面一致性（整改轮）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/fix-10.1.log
---

## 变更摘要

四条整改全部落地：**Blocker-1**（C2 的两条 `not.toContain` 恒真）改成「设置卡自身模块类名集合逐字相等」+「取色函数 0 次调用」两条判据，并用评审点名的 **M6 逐字复现**——改前 7/7 全绿、改后 C2 红（`expected [ '_thrValue_f4346a', '_hot_f4346a' ] to deeply equal [ '_thrValue_f4346a' ]`）；**Blocker-2** 把 `impl-10.1.md` 与 `docs/limits/cost-panel.md` 里「已被 C2 钉住」改成如实的判据落点与抓不到的边界；**Suggestion-1** 余额路的 `ok` 门收敛成单点 `usableAmountTextOf`（设置卡 `balance` 列与 `stripReadingOf` 投影共用），并用 E1 证明这是等价收敛；**Suggestion-2** 补 C6（绝对金额类实例取数失败，旧金额不得冒充本轮读数）。七项门禁全绿（另加 `check:standards`=0），全包 54 文件 / 1334 例（+2）。

目录：`## Blocker-1 判别力` · `## Blocker-2 措辞` · `## Suggestion-1` · `## Suggestion-2` · `## 改动文件` · `## 变异实验` · `## 还原证明` · `## 未做事项`

## Blocker-1 判别力（原两条断言恒真）

**根因坐实**：探针取到设置卡格 `cell.className = "_thrValue_f4346a _hot_f4346a"`，而 `stripCss.hot = "_hot_8114e2"`、`stripCss.out = "_out_8114e2"`——两个 CSS module 的哈希不同域，跨模块 `not.toContain` 永不命中。M6（给该格挂 `hot` 类 + `.thrValue.hot{color:var(--dcp-warn)}`）在旧断言下 **7/7 全绿**（`Tests 7 passed`，RC=0），判别力为零。

**改法（两个判据都上）**，`tests/client/three-face-consistency.spec.tsx` 的 C2：

```ts
const cell = settingsCellOf('inst-a', 'rollingMinAvailablePercent')
expect([...cell.classList]).toEqual([settingsCss.thrValue])      // 设置卡自身模块，逐字相等
expect(cell.hasAttribute('data-window-tone')).toBe(false)        // 档位属性通道
expect(cell.getAttribute('style')).toBeNull()                    // 内联着色通道
expect(cardOf('inst-a').querySelectorAll('[data-window-tone]')).toHaveLength(0)  // 整张卡面无档位属性
expect(cell.className).not.toContain(stripCss.quotaValue)        // 复用条侧取色结果的通道
```

**加强判据（评审优先项）**，新增 C2b —— 不依赖任何类名的结构性判据：只渲染设置卡这一面时，档位取色函数 `toneClassOf` **调用 0 次**；随后挂上条并打开详情，同一个 spy **>0 次**（对照这半条是关键，否则「0 次」可能只是这个函数没人调）。`toneClassOf` 用 `vi.mock` + `importOriginal` 只包这一个导出，其余原样透出，三面渲染行为不变。

**自证（M6 对照，硬要求）**：改前全绿 → 改后 `RC=1`、`Tests 1 failed | 8 passed`、`AssertionError`，失败消息即上引那条。另加 M10（设置卡复用 `toneClassOf`）验证结构判据不是摆设：C2 + C2b 双红，`expected "vi.fn()" to be called +0 times, but got 3 times`。

## Blocker-2 措辞（回执与文档里的不实陈述）

两处就地改写，不新增段落、不留新旧并存：

1. `task-back/impl-10.1.md:50`：原「用例 C2 / C3 把这条口径钉成断言（设置卡三格恒 `—` 且带 `hot`/`out` 类名即红…）」→ 改为如实陈述：**C3 判三格恒 `—` 与两面原因逐字相等；C2 判设置卡当前值格的类名集合逐字等于它自己模块的值样式类**，并写明整改前那两条拿的是额度条模块的哈希类名、两个模块不同域故恒真、M6 实测那版仍 7/7 全绿；**C2b** 是再加的不依赖类名的结构断言（取色函数 0 次调用 + 条/详情侧 >0 次对照）。
2. 同文件 C2 表格行（原 `:67`）：断言列改为「类名集合逐字等于设置卡自身模块的单个值样式类，且不带 `data-window-tone` / 内联样式 / 条侧取色类名」；判别力列改为「挂档位类 → C2 红（M6 实测，1 failed）；复用 `toneClassOf` → C2 + C2b 双红（M10 实测，2 failed）」。连带把 `:28` 的用例清单（9 例 / 756 行）与 `:90` 的「届时改写两条 `not.toContain`」一并改成现口径。
3. `docs/limits/cost-panel.md` 该条：写清「**由 C2 的两条结构断言与 C2b 的行为断言钉住**」、判据是什么、变异 M6 实测转红、M10 实测双红，并**如实写出抓不到的边界**——把设置卡模块里 `.thrValue` 自身那条规则的 `color` 改掉（不加类、不走取色函数、不写内联样式）不在 C2/C2b 判据面内（DOM 上无类与属性变化），属样式表内部改动。同时把「取值经一处判定（`usableWindowsOf`…）」补成两条判据各一处（`usableWindowsOf` / `usableAmountTextOf`）。

## Suggestion-1 余额路 `ok` 门收敛

**核实**：两处写法确为 `instance-quota.ts` 的 `balance` 支（`quota === undefined || quota.status !== 'ok' ? dash : amountTextOf(...)`）与 `instance-strip-card.tsx` 的 `if (quota.status === 'ok')` 分支。

**处置：收敛到单点，不并存**（改动面限定在 `src/client/behaviors/instance-quota.ts`）：

```ts
export function usableAmountTextOf(t: QuotaT, quota: InstanceQuotaView | undefined): string | undefined {
  if (quota === undefined || quota.status !== 'ok') return undefined
  return amountTextOf(t, quota)
}
```

- 设置卡 `readoutCellText` 的 `balance` 列 → `usableAmountTextOf(t, quota) ?? dash`（不再自己比 `status`）；
- 投影 `stripReadingOf` → `const amountText = usableAmountTextOf(t, quota)`，即「非 `ok` 的读数在投影里就不带金额」，条 / 详情那里 `quota.amountText !== undefined` 不再是金额门；
- 残留在 `stripReadoutOf` 的 `status === 'ok'` 只剩**形态分派**（读数行 / 原因行 + 窗口位去留），模块头注释已按这个口径改写，不再宣称「三个渲染点都不得写 `status === 'ok'`」这种与代码不符的话。

**等价性自证（E1）**：把投影那行退回 `amountTextOf(t, quota)`（等于旧两处写法）后 **9/9 全绿**——收敛不改变任何可见行为，只是把同一事实的两套写法并成一个判据。M9（摘下新判据的 `ok` 门）则让 C6 红（`expected { balance: '¥82.40' } to deeply equal { balance: '—' }`），证明这条单点门确实被断言咬住。

## Suggestion-2 缺金额类实例失败用例

新增 **C6**「绝对金额类实例取数失败：设置卡写 `—`，原因在条与详情逐字相同，三面同结论」。fixture 用 `kind: 'deepseek'` 的实例，host 读数刻意保留上一次成功的 `remaining: 82.4`（`status:'error'`），于是断言：

- 设置卡一列 `toEqual({ balance: DASH })`——不是 `¥0.00`，也不是旧的 `¥82.40`；
- `stripReason() === dialogNoteOf('inst-a') === FAILED`（字典 `panelError`，逐字相同、不是破折号兜底）；
- 条与详情都不出读数行（`[data-window]` 命中 0），三面文本无数字；
- 档位两面同为 `idle`（失败态不给危险色、也不给暖色）。

判别力由 M9 提供（上节）：金额门一摘，设置卡立刻显示旧金额，与条 / 详情结论相反。

## 改动文件

| 文件 | 改动 |
| --- | --- |
| `packages/dsh-cost-panel/tests/client/three-face-consistency.spec.tsx` | C2 两条恒真断言换成类名集合逐字相等 + 三条通道断言；新增 C2b（取色函数 0 次调用，含对照）、C6（金额类失败）；`mountFaces` 拆出 `mountSettingsCard` / `mountStrip`；加 `amountInstance` 工厂与 `toneClassOf` 的 spy 包装（仅此一个导出被替换） |
| `packages/dsh-cost-panel/src/client/behaviors/instance-quota.ts` | 新增 `usableAmountTextOf`（金额路唯一判据）；`stripReadingOf` 与 `readoutCellText` 的 `balance` 支改用它；模块头注释改成两条路各一个判据 + 残留 `status` 只在形态分派 |
| `docs/limits/cost-panel.md` | 该条改成如实的判据落点、变异对照与抓不到的边界 |
| `.kiro/specs/.../task-back/impl-10.1.md` | 两处不实陈述就地改写，连带用例清单与「届时改写」条款同步 |

未改：host 侧 `src/behaviors/`、`src/routes/`、`src/shared/`（`git diff --stat` 空输出，RC=0）；`tasks.md`（控制器就地收窄的那份原样）；未 commit；`.log` 未 `git add`。

## 变异实验

每条：语法有效（`grep -c 'PARSE_ERROR|SyntaxError|TypeError'` 均为 0）→ 失败原因为 `AssertionError` → `cp` 还原 → `cmp` 逐字节核验。未用 `git checkout|restore|stash|reset`。

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 / 失败原因 |
| --- | --- | --- | --- | --- |
| **M6 改前**（对照：旧断言下全绿） | `settings/config-provider-card.tsx:410` + `cost-panel-settings-card.module.css` 追加 `.thrValue.hot{color:var(--dcp-warn)}` | `<dd className={css.thrValue} data-thr-value>` → ``<dd className={`${css.thrValue} ${css.hot}`} data-thr-value>`` | **无** | **0 failed / RC=0，7/7 全绿 → 判别力为零** |
| **M6 改后** | 同上 | 同上 | **C2** | **1 failed（8 passed）/ `AssertionError: expected [ '_thrValue_f4346a', '_hot_f4346a' ] to deeply equal [ '_thrValue_f4346a' ]`** |
| M9（金额路摘下 `ok` 门） | `behaviors/instance-quota.ts:161-162` | `if (quota === undefined \|\| quota.status !== 'ok') return undefined; return amountTextOf(t, quota)` → `return quota === undefined ? undefined : amountTextOf(t, quota)` | C6 | 1 failed / `AssertionError: expected { balance: '¥82.40' } to deeply equal { balance: '—' }` |
| M10（设置卡复用条侧取色函数） | `settings/config-provider-card.tsx:66 / :410` | 加 `import { toneClassOf } from '../panels/instance-strip-card.tsx'`；``className={css.thrValue}`` → ``className={`${css.thrValue} ${toneClassOf('hot')}`}`` | C2 + C2b | 2 failed / 两条 `AssertionError`（`expected [ '_thrValue_f4346a', …(2) ] to deeply equal [ '_thrValue_f4346a' ]`；`expected "vi.fn()" to be called +0 times, but got 3 times`） |
| E1（等价性对照，非变异） | `behaviors/instance-quota.ts:178` | `usableAmountTextOf(t, quota)` → `amountTextOf(t, quota)` | 无 | 0 failed / 9 passed → 收敛为等价变换，不改可见行为 |

## 还原证明

```
SPEC_PROBE_RESTORE_CMP_OK  M6_RESTORE_CMP_OK  M9_RESTORE_CMP_OK
M10_RESTORE_CMP_OK         E1_RESTORE_CMP_OK
```
还原后 `git status --porcelain -uall` 与整改前同一批文件（5 改 + 2 回执 + 1 新测试文件；`tasks.md` 仍只有控制器那一处收窄）。

## 门禁

| 门禁 | RC |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 |
| `pnpm -C packages/dsh-cost-panel test`（54 文件 / 1334 例） | 0 |
| `pnpm -C packages/dsh-cost-panel build` | 0 |
| `pnpm lint` | 0 |
| `pnpm fmt:check` | 0 |
| `pnpm check:repo` | 0 |
| `pnpm check:standards` | 0 |

机械项：无 `as never`；未新增样式文件、未新增 `src/client` 二级目录（`behaviors contracts i18n panels settings` 五个目录不变，src 下无新增文件）；diff 内无字面色值（hex/rgb 零命中）；无新增 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`；用例文案全取字典。

## 未做事项

1. **没让设置卡显示失败原因**：按控制器已收窄的票面口径（`tasks.md:221-222`）验收——原因只写在额度条与详情两处并逐字相同，设置卡按设计稿写 `—`、以同结论表达同一事实。
2. **`stripReadoutOf` 里残留的 `status === 'ok'` 未消除**：它是「读数行 / 原因行」的形态分派（含窗口位去留），不是数值门；消除它要动 `instance-strip-card.tsx`，不在本票允许的改动面内。模块头注释已如实写明这一点，不再宣称「三面都不写 `status === 'ok'`」。
3. **C2/C2b 抓不到的边界**：改设置卡模块 `.thrValue` 规则自身的 `color`（不加类、不调取色函数、不写内联样式）不在这组判据面内，已写进 `docs/limits/cost-panel.md`。
4. **未 commit、未动 `tasks.md`**（按票面要求）。
