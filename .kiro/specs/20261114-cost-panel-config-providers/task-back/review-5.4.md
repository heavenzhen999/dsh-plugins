---
VERDICT: REJECTED
TASK: 5.4 损坏态渲染
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/review-5.4.log
---

## 结论摘要

1. 六条验证命令自跑全 RC=0（TC/TEST 1246/BUILD/LINT/FMT/REPO）；评审重点 1、2、4 的变异逐个转红，判定唯一依据、可用操作恰 1、读数不伪造这三条**成立**。
2. **F1（Important）**：「损坏态不落库」只由 `disabled` 属性位守门，写路径 `commitRename` 无 `locked` 守卫。探针实证：编辑态（输入框已出、已改字）→ 候选变化转损坏 → 输入框被禁用后 blur 仍触发改名写（`onRename('inst-dead','新名')` 1 次）。真实浏览器禁用获得焦点的元素会失焦并派发 blur，故这是可复现的损坏态写。
3. **F2（Important）**：首行仍渲染状态点与额度类型标签，且实例名未按设计稿 `.inst.is-broken .inst-name{color:var(--muted)}` 转淡；而本模块头注释明写「`is-broken` 卡没有状态点 / 额度类型」——注释即承诺，与实现自相矛盾。
4. **F3（Suggestion）**：次行整行（当前值 + 阈值三格 + 凭据入口）以禁用形态保留，设计稿坏卡无此行；任务文本「内部控件全部禁用」支持保留，但该形态差异须按 `AGENTS.md` §8 登记 `docs/todo`，并纠正「设计稿是禁用态样式」这一误判（设计稿坏卡根本没有这些控件，`disabled` 选择依据是任务文本，不是设计稿）。
5. 另有两条 FYI：`api.ts` 的 `normalizeStateView` 把候选键缺席折成 `[]`，使卡片「缺席 ≠ 坏」的三态在真实管道不可达（旧 host 会全量误判损坏，跨边界，不在本票范围）；`undefined` 分支无用例覆盖。
6. 三次自建变异（M1 候选为空即全坏 / M2 凭据入口不接 `locked` / M3 坏卡读数写 `0`）全部转红且非解析错误；另加 M4 单格解禁、M5 恒不坏亦转红。全部逐字节还原，`sha256` 与备份一致、`git status` 零残留。

## 证据明细

### 1. 判定唯一依据（评审重点 1）— 通过

`isInstanceBroken(instance, candidates)`（`config-provider-card.tsx:93-101`）只做 `!candidates.some(c => c.providerId === instance.sourceProviderId)`：

- 无第二来源：不读 `providers`、不读 `credentialConfigured`、不碰 `PROVIDER_LABELS`/`providerName`（后者只在 `:232` 取展示名，未参与判定）。
- `undefined → false`、`[] → true`、否则求交 —— 三态语义在注释与实现一致。
- C18 在**同一份候选**（`LIVE = [{deepseek}]`）下一好（`inst-ok`）一坏（`inst-dead`）同屏：好卡断言无徽标 + 类名不含 `css.instanceBroken`，坏卡断言徽标文案逐字 + `className === css.badgeBroken` + 根类含 `css.instanceBroken`，再 `cleanup()` 后仅换候选使同一实例脱离损坏态。退化实现无法同时过关：

| 变异 | 内容 | 结果 |
| --- | --- | --- |
| M1 | `return candidates.length === 0`（候选为空即全坏） | **RC=1，6 red / 20 passed**：C18、C18b、C19、C20、C22、C23 |
| M5（加做） | `return false`（恒不坏） | **RC=1，6 red / 20 passed**：C18、C18b、C19、C20、C22、C23 |

判别力来自 C18 的「好卡也断言」。注：类名取自 CSS module 真实哈希（探针 `_instanceBroken_f4346a`），不是组件自写的 `data-broken`，故「样式类丢了」也能被抓到。

### 2. 恰好一个可用操作（评审重点 2）— 通过

C19 先钉总量 `controls.length >= 5`（防空集恒真），再断言 `usable.map(textContent)` **深等于** `['删除']`，并真点一次验 `onDelete('inst-dead')` 恰 1 次。

| 变异 | 内容 | 结果 |
| --- | --- | --- |
| M2 | 凭据入口回退为 `disabled={disabled}` | **RC=1，2 red**：C19 `expected [ '删除', '凭据' ] to deeply equal [ '删除' ]`；C22 `expected [0,0,1] to deeply equal [0,0,0]` |

删除按钮**故意**保持 `disabled={disabled}`（`:349`），与 `locked` 解耦 —— 这是「恰好一个可用操作」的正确落点。

### 3. 余额位不伪造（评审重点 4）— 通过

读数仍走单点 `readoutText(t)`（`:368`），损坏分支无数值旁路。C21 用 `vi.spyOn(readoutModule,'readoutText')` 返哨兵，断言三格全为哨兵且调用 3 次（证明未内联写死），还原后三格均为 `zh[KEY.panelUnavailable]`，并显式排除 `'0'` / 空串 / 数字开头 / `%` / `¥`。

| 变异 | 内容 | 结果 |
| --- | --- | --- |
| M3 | `{broken ? '0' : readoutText(t)}` | **RC=1，1 red**：C21 `expected [ '0', '0', '0' ] to deeply equal [ 'SENTINEL-BROKEN', …(2) ]` |

### 4. 内部控件全禁用 + `disabled` vs `readonly`（评审重点 3）— 通过（含设计稿纠偏）

C20 先钉 `data-thr-field` 序列 `[...QUOTA_FIELDS]`，再逐格断言 `disabled === true` 与 `matches(':disabled')`，并断言值仍为 `['20','10','10']`、点禁用改名按钮不入编辑态、`onRename`/`onThreshold` 零调用。

| 变异 | 内容 | 结果 |
| --- | --- | --- |
| M4（加做） | 每周格单独 `disabled={disabled}` | **RC=1，2 red**：C19 `[ '删除', '' ]`；C20 `[ true, false, true ]` |

**`disabled` 选择的判断**：任务文本「内部控件全部禁用」+ 卡内含按钮（改名 / 凭据）→ `disabled` 正确，`readonly` 对按钮无意义。但**审查票面「设计稿是禁用态样式」这一前提不成立**：`design/cost-panel-sidebar/settings.html:178-187` 的 `is-broken` 卡**只渲染**徽标 + 名称 + 删除 + 说明，次行控件与状态点、额度类型全部不渲染；设计台唯一的禁用态样式是 `add-instance.html:40` 的 `.btn[disabled]`，与坏卡无关。故依据只能是任务文本，不能说是「与设计稿一致」。

### 5. 不落库（评审重点 5）— **不通过（F1）**

C22 覆盖两个时点：渲染后 `[0,0,0]`、点掉全部 `button` 后仍 `[0,0,0]` 且 `onDelete` 恰 1。**缺第三个时点**：处于编辑态时转入损坏。

探针（临时 spec，跑完即删）：

```
PROBE1 editingInput=true          // 点名字进入编辑，输入框已渲染
PROBE2 stillEditing=true disabled=true   // 换候选 → broken，输入框被禁用但仍在渲染
PROBE3 brokenCard=true                   // 根类已含 instanceBroken
PROBE4 onRenameCalls=1 args=[["inst-dead","新名"]]   // blur 仍提交改名
```

根因：`commitRename`（`:245-250`）只比 `draft === instance.label`，无 `locked` 守卫；禁用位只挡「进入编辑」，挡不住「已在编辑中的收尾」。真实浏览器里禁用获得焦点的元素会失焦并派发 blur（jsdom 的 `fireEvent` 也能派发），故这构成需求 4.2「禁止编辑内部内容」与 5.4「损坏态不落库」的实际违反，而非 jsdom 仿真缺口（C22 注释里对 `input` 派发 change 的豁免理由不适用于此处——这条路径是 blur，浏览器同样会走）。

修复（一处）：`commitRename` 首行 `if (locked) { setEditing(false); setDraft(''); return }`（丢弃未提交草稿，不倒库），并补一条「编辑中转损坏 → blur 不写、退出编辑态」用例。

### 6. 恢复说明与徽标文案 / 危险色（评审重点 6）— 通过

- 徽标 `t(KEY.instanceBroken)`（`:262`）、说明 `t(KEY.instanceBrokenNote)`（`:408`），用例用 `toBe(zh[KEY...])` 逐字相等，非包含；字典值为设计稿原文（`i18n/index.ts:228-229`）。
- 颜色：`.instanceBroken{border-color: var(--dcp-danger)}`、`.badgeBroken{border/color: var(--dcp-danger)}`，新增段零字面量色值（`sed -n '361,392p' | grep -nE '#[0-9a-f]{3,8}|rgb\('` 无命中），`tokens.spec.ts` 随全包 1246 例仍绿。

### 7. 设计稿对照（F2 / F3）

| 设计稿 `settings.html` | 实现 | 判定 |
| --- | --- | --- |
| `:77` `.inst.is-broken{border-color:#F2C7C7}` | `.instanceBroken{border-color:var(--dcp-danger)}` | 可接受：浅红未进 token 表，按语义就近取 danger，注释已登记 |
| `:78` `.inst.is-broken .inst-name{color:var(--muted)}` | **缺失**，实例名保持常态色 | **F2**：`--dcp-muted` 已有 token，无阻碍，属漏做 |
| 坏卡首行无状态点、无额度类型标签 | `:266` 状态点、`:330` 额度类型标签**无条件渲染** | **F2**：与模块头注释「`is-broken` 卡没有状态点 / 额度类型」直接矛盾 |
| 坏卡无次行（无当前值 / 阈值 / 凭据入口） | 次行整行保留、控件全部禁用 | **F3**：任务文本支持，但须登记 `docs/todo` 差异 |
| `:79-84` `.badge-broken` 有浅红底 `#FDF2F4` | 无底色，仅描边 + 字色 | 可接受（同上 token 口径），已在 CSS 注释说明 |

### 8. 边界（评审重点 8）— 通过

`git diff --stat HEAD -- packages/dsh-cost-panel/src` 只 2 文件（`client/settings/config-provider-card.tsx` 76 行、`client/settings/cost-panel-settings-card.module.css` 22 行），测试改动 1 文件；未碰 `panels/**`、`behaviors/**`、`routes/**`、`shared/**`、`tools/**`；无 9.1 取数跳过代码（读数仍走 `readoutText` 单点）。与任务 `_Boundary: client/settings/config-provider-card_` 一致（CSS module 属同一卡面样式表，前置票已在该文件累积同类样式，属合理延伸）。

### 9. 变异与还原证明

- 五个变异均先 `cp` 备份原始源文件（`/tmp/mut54/card.orig.tsx`），改后用 `vitest run <单文件> --maxWorkers=1` 跑：M1 RC=1（6 red）、M2 RC=1（2 red）、M3 RC=1（1 red）、M4 RC=1（2 red）、**M5 RC=1（6 red）**，全部断言失败；`grep -cE 'PARSE|SyntaxError|Transform failed|Failed to parse'` 五个日志**均为 0**——无假阳性（JSX 插入位置都在完整表达式位，未破坏语法）。
- 还原：`shasum -a 256` 源文件与备份同为 `3eafb18d…ae79f9`；还原后单文件复跑 **26 passed / RC=0**。
- 残留：`git status --porcelain -uall` 仅本票三文件 + 实现者 `impl-5.4.md`（未跟踪，属回执），探针 spec 用后即 `rm`，无残留。

### 10. FYI（不阻断，跨边界或观察项）

1. `behaviors/api.ts:310` 的 `normalizeStateView` 把 `providerCandidates` 缺席折成 `[]`，于是卡片「缺席 = 未知 ≠ 坏」的三态在真实管道**不可达**：旧 host（不下发该键）会让所有实例全判损坏。归一语义与卡片语义应对齐（保留 `undefined`，或在该处注释登记该兼容缺口），属后续票范围。
2. 卡片 `undefined` 分支无用例覆盖；C18b 只测了 `[]` / 含 / 不含三态。
3. `data-broken` 属性（`:256`）当前无用例与样式消费，属可观测辅助位；保留可接受。
