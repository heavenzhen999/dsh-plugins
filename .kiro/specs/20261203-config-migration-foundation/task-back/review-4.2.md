---
STATUS: DONE
VERDICT: APPROVED
TASK: 4.2 open-design 配置页断言
RC: 0
EVIDENCE: task-back/review-4.2.md
---

# 任务 4.2 评审回执

评审对象：`tasks.md:220-230`（4.2 open-design 配置页断言，_Requirements: 2.3, 3.1, 4.1, 7.3, 9.3, 9.4, 9.6, 9.8_）。
实现回执：`task-back/impl-4.2.md`（控制器代写；实现本体在工作树里）。
证据来源：自读实现与测试文件、自跑四包测试与 `check-repo`、自做两处指定位变异；回执只作线索，不作证据。
变异纪律：`cp → 改 → 跑 → cp 回 → md5 比对`（实现文件本就带未提交改动，故不对其使用 `git checkout --`）。

## 裁决

**APPROVED。**

回执给出的 25 处行号**逐条核对全部命中**（无漂移），两类指定位变异都按预期变红：段序前移红 11 条（含
"按 `data-config-section` 渲染顺序真判"那条），`FIELDS` 删一项红 3 条（含"登记一项就有一行"那条）。
七条要求的判据全部咬在可观察面上，没有发现"变异下仍绿"的判据。

## 1. 逐条要求的证据

### 1.1 三段顺序、保存入参不含启用字段、测试入参等于草稿（需求 2.3 / 7.2 / 9.3）

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx:209` | 「恰有三段，顺序固定为参数 → 验证 → 状态」 | `sections().map(n => n.getAttribute('data-config-section'))` 全等 `['parameters','verify','status']`（DOM 顺序） |
| `…:218` | 「段序按 `data-config-section` 的渲染顺序真判：参数 → 验证 → 状态，两两成前序」 | 相邻两段各取节点后 `compareDocumentPosition & FOLLOWING`（逐对判文档位置，不数段数），失败消息点名是哪一对没有成前序 |
| `…:232` | 「段内不加段标题（三段里没有任何标题节点）」 | 每段 `querySelector('h1…h6')` 为 null |
| `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx:272` | 「只改原文时保存入参只有 `rawConfig`，未编辑的 `enabled` 不在入参里」 | 先断言 `ops[0].map(op => op.path[0])` 不含 `'enabled'`（失败消息直接点名需求 7.2），再全等 `[{op:'set', path:['rawConfig'], value: SAVED_DRAFT}]` |
| `…:292` | 「保存后启用字段取值不变（点击保存不改写 `enabled`）」 | 保存后 `read().rawConfig` 变、`read().enabled` 仍为 `true`、开关 `aria-checked` 仍 `'true'` |
| `settings-card.spec.tsx:390` | 「点测试把编辑区当前草稿（`state.field` 草稿文本）作为请求体发出去，不是已保存取值」 | 请求体 `body` 全等草稿 `draft`；夹具里已保存是 `'/tmp/saved-raw'`、草稿是另一段 JSON，两者不同源，**能区分草稿与已保存** |
| `…:405` | 「草稿为空时不发请求体（服务端据此回退已保存配置）」 | `init.body === undefined`（草稿空串时不发体） |

### 1.2 段序断言要能咬住调序（2.6 评审实测的假绿）

- 判据在 `:218`（文档位置逐对比）+ `:209`（属性顺序全等）两处，**不是只数段数**。
- 变异 A 实测两条都红（见 §2），2.6 评审登记的那个假绿形态已被真实堵住。

### 1.3 `FIELDS` 与渲染出的字段行数咬合（需求 2.3 / 4.1）

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `settings-card.spec.tsx:306` | 「登记一项就有一行：字段行逐行对得上 `FIELDS`（集合、顺序、形态）」 | ① `rows.map(fieldOfRow)` 全等 `FIELDS.map(s => s.field)`（`fieldOfRow` 从 DOM 反查字段名，反查不到返回「未登记（标签…）」——"登记了没渲"与"渲了没登记"两侧都红）；② 逐项按 `kind` 验控件形态（布尔→`[role="switch"]`、多行→`textarea[data-settings-textarea]`、其余→`input[id], select[id]`）；③ 每行恰一枚复位按钮；④ 标签数与复位按钮数都 `=== FIELDS.length`。身份清单只从 `FIELDS` 反查、不在用例里另写一份 |

### 1.4 行关且启用字段为真：禁用 + 就地提示（组件级桩，需求 7.3）

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx:328` | 「行关且启用草稿为真：启用字段禁用，说明位就地换成『先在插件列表里启用』」 | 开关 `disabled === true`；行内 `[data-settings-field-hint]` === `zh[KEY.hintPluginRowOff]`；行文本**不含**原说明；原文编辑区 `disabled === false`；`actions.edit` 零调用（禁用只是呈现面） |
| `…:345` | 「行关但启用草稿为假：不呈现行关形态」 | 开关 `disabled === false`；行文本无行关提示、含原说明 |
| `…:356` | 「行开（缺省）且启用为真：不呈现行关形态」 | 开关 `disabled === false`；行文本无行关提示（防串档） |

### 1.5 四档归并与徽章 / 状态点的渲染色（需求 9.5–9.7 / 11.1）

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `settings-card.spec.tsx:656` | 「四档归并：渲染面只出现四档，同档在不同分支取同一组渲染色」 | 逐分支取 `data-tier` + `Tag` 的 `data-tone` + `StateDot` 的 `data-state`，落成 `tier → Set('tone/dot')`：档位集合全等 `['gray','green','red','yellow']`；每个 tier 的 Set 大小 `=== 1`（同档同色；不做第五档） |
| `…:341` | 「偏离态下字段行内不出现徽章 / Tag，禁用清单的文案零命中」 | 每行 `[data-tone]` 与 `[data-host-field-badge]` 计数为 0；参数段/验证段 `[data-tone]` 为 0；全页文本不含「已覆盖」「已更新」 |
| `packages/dsh-open-design-mcp/tests/client/components/settings/status-tone.spec.ts:180` | 「四档各指到宿主 `Tag` 的 tone 与 `StateDot` 的 state」 | 两张映射表**逐字全等**（gray→neutral/idle、green→success/done、yellow→warning/warning、red→danger/error） |
| `…:197` | 「每个渲染出的状态分支都归入四档之一，没有第五档、也没有无档可归的分支」 | 六分支逐条 `tier === candidate.tier`、tier 在四档内、两张表都有该档；`seen` 集合全等四档 |

### 1.6 保存 / 启用 / 清除后各重拉一次状态读数；测试结果不回填状态（需求 9.8）

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `register.spec.tsx:308` | 「保存落定后重拉一次状态读数」 | `statusCalls(calls) === before + 1`（桩计数，恰好一次） |
| `parameters-section.spec.tsx:278` | 「切换只交回布尔草稿、不写配置，随后重拉一次状态读数」 | `actions.edit('enabled', true)`；`statusCalls` 1 → 2；`commit` 零调用 |
| `…:305` | 「清除经写回通道落 `{rawConfig:'',enabled:false}`，清空编辑区并重拉一次状态读数」 | `commit` 载荷全等；编辑区清空；`statusCalls` 1 → 2 |
| `settings-card.spec.tsx:425` | 「测试失败只更新结果区：不写配置、不回填也不替换状态」 | 结果区 `data-state === 'fail'`；`commit` 零调用；状态段文本仍是服务端快照的命令 |
| `…:438` | 「状态读数不被测试结果替换：测试后状态段仍是服务端快照」 | 测试前后 `GET /status` 调用数相等（测试不重拉）；状态段文案仍是快照 |
| `…:454` | 「结果区显示字典文案：不含原始 URL、HTTP 状态码与阶段词」 | `result.textContent` 全等 `zh[KEY.testDraftInvalid]`，且不含 `HTTP` / 路由 / 阶段词 |

### 1.7 两个配置项各成一行、标签数 = 「恢复默认」按钮数、页面无覆盖徽章（需求 4.1 / 5.1）

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `settings-card.spec.tsx:261` | 「两个字段各成一行，各带一枚『恢复默认』，卡内没有自绘字段标签」 | 行数 `=== 2`；标签数 `=== 2`；复位按钮数 `=== 2`；**每行内**复位按钮恰 1 枚；页面上每个 `<label>` 都带 `data-settings-field-label`；`textarea` 1 个、`input` 0 个（控件全部由共享行产出） |
| `…:291` | 「默认态两枚『恢复默认』都禁用」 | 夹具 `{enabled:false, rawConfig:''}` 即两项默认值，两枚 `disabled === true` |
| `…:298` | 「取值偏离默认时对应那一枚可点（逐行判，不靠总数）」 | 两项都偏离，两枚 `disabled === false` |

## 2. 变异复核记录

### 变异 A：段序——把状态段前移到参数段之前

- 改了什么：`packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx`，把
  `data-config-section='status'` 的整个 `<section>` 块剪切到 `<div className={styles.sections}>` 之后、
  参数段之前（渲染顺序变成 status → parameters → verify）。
- 哪条红了：**11 条**，首要两条正是任务点名的判据——
  `settings-card.spec.tsx:209`「恰有三段，顺序固定为参数 → 验证 → 状态」与
  `:218`「段序按 `data-config-section` 的渲染顺序真判」。其余 9 条是同一次 DOM 关系变化连带命中的
  （`:239` 测试按钮/状态分行、`:282` 两个字段都在参数段内、`:540` 段的六分支渲染色、`:639` 徽章首个分句）。
  读数 `Test Files 1 failed | 23 passed (24)`、`Tests 11 failed | 291 passed (302)`。
- 还原：`cp` 回备份，md5 回到 `9c9a9348041cc0b04e2a0fd6b12698f8`，open-design 复绿（302 passed）。

### 变异 B：`FIELDS` 与字段行数咬合——删掉 `FIELDS` 里的一项

- 改了什么：`packages/dsh-open-design-mcp/src/client/components/settings/fields.ts`，
  `FIELDS = [RAW_CONFIG_FIELD, ENABLED_FIELD]` 改为 `[RAW_CONFIG_FIELD]`（登记面少一项，卡仍渲染两行 →
  制造"渲了但没登记"）。
- 哪条红了：**3 条**，含目标判据 `settings-card.spec.tsx:306`「登记一项就有一行：字段行逐行对得上 `FIELDS`」；
  另两条为 `register.spec.tsx:242`「两个字段进宿主字段体系」与 `:292`「保存后启用字段取值不变」。
  读数 `Test Files 2 failed | 22 passed (24)`、`Tests 3 failed | 299 passed (302)`。
- 反向面（"登记了但没渲"）由同一用例的 `rows.map(fieldOfRow)` 全等断言覆盖：多渲染一行会得到
  「未登记（标签…）」而数组不等，无需另做变异。
- 还原：md5 回到 `f8922c690b6e8a89cc5e8c63a0d5d58f`，open-design 复绿（302 passed）。

## 3. 发现的问题

### F1（FYI）`tasks.md` 4.2 的「可观察完成」口径与实际列出的条目数不一致

- 位置：`tasks.md:228`「可观察完成：上述五组断言全绿」；而 `:221-227` 实际列了 **七条**要求。
- 证据：逐条清点为 ①三段/保存入参/测试入参 ②段序咬住调序 ③`FIELDS` 咬合 ④行关形态 ⑤四档归并 ⑥三动作后重拉 ⑦两配置项成行。
- 影响：不影响实现与断言（回执按七条全覆盖）；但"五组"会让后续 `kiro-validate-impl` 的覆盖口径对不上账。
- 建议：把该句就地改为"上述七组断言全绿"（tasks 文本面，属控制器可改，不需单独立项）。

### F2（Suggestion）两条段序用例语义重叠

- 位置：`settings-card.spec.tsx:209` 与 `:218`。
- 证据：`:209` 用属性序列全等，`:218` 用文档位置逐对比较；变异 A 下两条同时红。
- 影响：无（互为兜底，属可接受的冗余）；若日后要瘦身，保留 `:218`（它才是"咬住调序"的那条）。
- 建议：不必动；若要合并，删 `:209` 前先确认 `:218` 的失败消息仍点名段对。

### F3（FYI）「行关」形态的入参在页面层没有接点

- 位置：`parameters-section.spec.tsx:328/345/356` 的 `pluginRowEnabled` 入参。
- 证据：卡的 `pluginRowEnabled` 缺省按「真」处理，宿主按包槽只下发 `{view, entryKey}`，页面层从不传该值。
- 影响：实机不可达，已由 `tasks.md:250`（4.5 第 11 项）登记为待宿主补槽注入面；本票按桩做组件级断言是当前唯一可执行形态。
- 建议：无新增动作，4.5 落盘时与该条对齐即可。

### F4（FYI）「保存入参不含启用字段」判在注册点层而非卡组件层

- 位置：`register.spec.tsx:272/292`。
- 证据：组件级卡拿不到宿主写通道，`ops` 只能从注册点拿。
- 影响：无（分工正确，回执 CONCERNS 1 已说明）。
- 建议：无。

## 4. 读数（自跑，原始计数）

基线（变异前）与收口（全部还原后）各跑一遍，读数一致：

| 命令 | 读数 | RC |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | `Test Files 81 passed (81)` / `Tests 2040 passed (2040)` | 0 |
| `pnpm -C packages/dsh-open-design-mcp test` | `Test Files 24 passed (24)` / `Tests 302 passed (302)` | 0 |
| `pnpm -C packages/dsh-session-notification test` | `Test Files 16 passed (16)` / `Tests 239 passed (239)` | 0 |
| `pnpm -C packages/dsh-plugin-shared test` | `Test Files 23 passed (23)` / `Tests 323 passed (323)` | 0 |
| `node scripts/check-repo.mjs` | `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` | 0 |

还原核对（逐字节）：`open-design-mcp-settings-card.tsx`=9c9a9348…、`fields.ts`=f8922c69…，与改前一致。
本次评审只新增本文件，未改实现文件、未提交、未推送、未建分支。

## 5. 一句话

七条要求逐条有可执行判据、行号零漂移，两处指定位变异（段序、`FIELDS`）分别红 11 条与 3 条并各自命中目标用例，
还原后四包复绿——`APPROVED`。
