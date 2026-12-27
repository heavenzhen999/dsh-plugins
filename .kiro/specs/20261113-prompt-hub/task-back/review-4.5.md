---
STATUS: DONE
TASK: 4.5
RC: 0
EVIDENCE: task-back/review-4.5.md（本文件）
---

## 评审回执（任务 4.5 空草稿与无模型分支）

### 0. 独立复核摘要

任务：`20261113-prompt-hub` 4.5「空草稿与无模型分支」（`_Boundary: behaviors/polish_`、`_Depends: 4.1, 4.2_`、`_Requirements: 6.3, 6.4`）。
改动面（`git diff --stat`）：`src/behaviors/polish.ts`（+51/−6）、`tests/behaviors/polish.spec.ts`（+101），共 2 文件。未碰 `routes/**`、client 半区、`shared/protocol.ts`、`shared/config`、三份 spec 文档。

独立复跑（定向、非全量）：

| 检查 | 命令 | 结果 |
|---|---|---|
| 单文件用例 | `vitest run tests/behaviors/polish.spec.ts --maxWorkers=1` | 46 passed，RC=0 |
| 格式 | `oxfmt --check`（两个改动文件） | RC=0 |
| lint | `oxlint --config .oxlintrc.json packages/dsh-prompt-hub` | 0 warnings / 0 errors，RC=0（24 文件 108 规则） |
| 类型 | `tsc -b packages/dsh-prompt-hub` | RC=0 |
| 变异 M1 独立复现 | 删 `if (text.trim() === '') return emptyDraft()` → 跑单文件 → 还原 | RC=1、4 failed（空草稿 3 档 + 优先级 1 条），还原后 `cmp RC=0` |

全量 160 passed 取自分落盘证据 `impl-4.5.log`（`Test Files 8 passed` / `Tests 160 passed` / `RC=0`）。**新鲜性成立**：该 log mtime 03:10:26 晚于最后一次源改动 `polish.spec.ts` 03:10:17。

### 1. 「不发起调用」是否真被证明 —— 成立

`makeCallSeam`（`polish.spec.ts:197-211`）同时记录两条通道：`calls`（`stream` 实参，`:206`）与 `resolved`（`resolveModelInfo` 入参，`:69`）。新用例逐条断言：

- 空草稿 3 档（`''` / `'   '` / `' \n\t '`）：`result` 深等 `{ code: 'empty-draft', retryable: false }` + `resolved === []` + `calls.length === 0`。
- 优先级 1 条（草稿空 + provider/model 均空）：同上三条，钉 `empty-draft` 优先。
- 未选模型 4 档（provider/model 空与纯空白）：`{ code: 'model-unavailable', retryable: true }` + `resolved === []` + `calls.length === 0`。
- 同出口对照：`noModel`（`resolved` 空、`retryable: true`）vs `badModel`（`resolved === [['deepseek','deepseek-nonexistent']]`、`retryable: false`），两者 `calls` 均为 0。

即票面「假运行时调用计数为 0」不是只断言返回码，`stream` 与解析面两条通道都钉了；「未选模型连解析面都不碰」也**有断言**（`resolved === []`），且 `badModel` 恰好「问过一次」形成正对照——这是本票最强的一组断言。

小缺口（Suggestion 级）：`listProviders` 未被轨迹化。该方法的**唯一**调用点在 `polish.ts:143`（`resolveModelAvailability` 内），而该函数只在 `polish.ts:346` 被调用（两道前置之后），所以「不碰解析面」对 `listProviders` 是**结构性**成立而非**断言级**成立。若要把这句话完全钉死，只需在 `makeSeam` 里补一条 `listed` 轨迹并在 4 档里加 `expect(listed).toEqual([])`。

### 2. 判定顺序 —— 与 design 一致，一处退化态语义可再收紧

实际次序（`polish.ts`）：`307` 取消 → `312` 空草稿 → `315` 未选模型 → `318` `llm === undefined` → `325` 截断 → `346` 可用性解析 → `await llm.stream`。

- **与 design 前置条件次序一致**（design:409「`text.trim() !== ''`；`provider` / `model` 非空」）——先文本、后模型，照抄不另立次序。
- **取消先于空草稿**：与 design:411「取消不入错误通道」的无条件不变量一致；`signal` 已中止意味着接收方已断开，此时回 `empty-draft` 也没人收。用例 `取消优先于空草稿`（`text: ''`、`provider/model` 均空、`signal` 已中止）钉 `{ ok: false }` 且 `not.toHaveProperty('error')`。**判定：合理，不算把 empty-draft 说成取消。**
- **未选模型先于 `llm` 未挂载**：退化态组合（宿主未挂 `llm` **且** 未配模型）会回 `retryable: true`，而真实可达路径是「选好模型后仍 `model-unavailable`（`retryable: false`）」——即提示「可重试」但重试不可能成功。该组合**无用例钉住**：`polish()` 的 `llm === undefined` 分支（`:318`）在本票与 HEAD 版都**没有**任何穿过 `polish()` 的用例（`llm: undefined` 只出现在 `resolveModelAvailability` 的 4.2 用例里）；也就是说这次重排让一个本来就没覆盖的分支变成了顺序敏感分支。鉴于 requirements 6.3 / 6.4 各自的情形都已被正确满足、且没有断言与此冲突，判 **Suggestion（非阻塞）**：把 `llm === undefined` 提到空 provider/model 之前，或在注释与用例里把当前结论（「未配模型优先于宿主能力缺失」）写明并补一条复合用例。现在 `polish.ts:317` 的注释只解释了 `llm === undefined` 为何不可重试，没有解释它与第 3 条的先后。

### 3. 同一错误码两种 `retryable` —— 合理细化，且比「映射含糊」更安全

- **不与 design 冲突**：design 只给 `PolishResult.error.retryable` 这个字段（design:402），未规定「一个码只能一个值」；design §Error Handling 自己就写 `model-unavailable` 落 422 **或** 503（design:562），两支本就不同处置。判据在 `polish.ts:226-238` 的 `modelNotChosen()` 注释里写清了（用户去设置卡改配置后原地重试可成 → true；所选那一对此刻解析不出来 → false），`impl-4.5.md` §2 亦复述。
- **下游 3.3 的实际落点比担忧轻**：线上信封 `PromptHubErrorEnvelope` 只有 `{ code, detail }`（`protocol.ts:86-91`），**没有** `retryable`；`PROMPT_HUB_STATUS_BY_CODE` 把 `model-unavailable` 固定成 422（`protocol.ts:107`）。所以重试位不会漏到线上去制造两套映射——3.3 对两支给出同一个 422 即可，不存在「同一码两 status」的歧义。反过来说：若产品真要让两种情形在 UI 上不同（「去设置卡选」vs「换个模型再试」），需要新增 wire 字段，属动封闭 DTO，**本票不越界**，应另开票。
- 建议（Suggestion）：把上述「重试位只在进程内可见、3.3 不复制它」写进 3.3 的票面或注释，避免下一位实现者以为路由要按 `retryable` 分状态码。

### 4. 代理对截断 —— 结论正确，语义口径需在 design 侧落字

- `Array.from(text).slice(0, 12000).join('')`（`polish.ts:325-332`）：先以 `text.length > 12000` 做快路径，再按码点数，未超码元上限（含全部 BMP 文本）零额外分配 → BMP 三档的旧断言 `sentText(calls[0]) === draft.slice(0, 12_000)`（`polish.spec.ts:508`，11999 / 12000 / 12001）**保持绿**，与按码点实现逐字等价。
- 新用例 `'a' + '😀'.repeat(12_001)`（码元 24003、码点 12002）：钉 `sent === 'a' + '😀'.repeat(11_999)`、`toHaveLength(23_999)`、`/\p{Surrogate}/u` 不命中、`truncated: true`。
- **`/\p{Surrogate}/u` 这条断言有效**：`u` 模式下成对代理合成单个码点，`\\p{Surrogate}`（General_Category=Cs）只命中落单代理，正是要抓的东西；且同一用例还钉了精确字符串，属双保险（单一属性断言本身也不弱）。
- **语义确已改变（FYI）**：design:416 写的是「输入文本超 12000 字符时截断」，实现改为 12000 **码点**。对星平面文本，实际可发出去的 UTF-16 码元从 12000 变为最多 24000。这是把「字符」读作「用户可见字符」的合理读法，且 `POLISH_INPUT_MAX_CHARS` 的注释已同步为码点（`polish.ts:241`）；但缺一条反向边界用例——「恰好 12000 个码点的星平面文本**不**截断」（现只钉了 12002 码点要截断），且 design 侧没有落字。属 4.4 评审留下的非阻塞项顺手修，改动在 `_Boundary: behaviors/polish_` 内，**不构成越界**；建议在 design §Implementation Notes 或收尾票上把口径写成「码点」，免得后来者按码元回改。

### 5. RED / 变异 / 门禁 / 边界

- **RED 为断言级且来自旧实现**：`impl-4.5-red.log` = `Tests 10 failed | 36 passed (46)`，失败全是 `AssertionError`（`grep` 无 `TypeError` / `Cannot find module` / `SyntaxError` / `ReferenceError`，计数 0），红项与新增 10 条一一对应（空草稿 3 + 优先级 1 + 未选模型 4 + 同出口 1 + 代理对 1）。「取消优先于空草稿」在旧实现下即绿，`impl-4.5.md` §1 已明说这是顺序钉住、不制造伪红——诚实。red log mtime 03:09:04 早于源文件 03:09:57。
- **两次变异各自独立、还原彻底**：`impl-4.5-mutation.log` 的 M1 = 4 failed（仅空草稿相关 4 条）、M2 = 5 failed（仅未选模型 4 条 + 同出口 1 条），两个失败集合**不相交**，说明两次变异分别被各自的用例抓住；两次 `RESTORE: RESTORED_OK`，末态 `cmp RC=0`。**我独立复跑了 M1**（改 → 跑 → 还原 → `cmp`），得同样 4 failed 与 `cmp RC=0`，工作区已回到评审前的干净态（`git status --porcelain` 仅剩预期的 2 修改 + 2 未跟踪）。
- **门禁**：四项 RC=0 已由 log 证实（见 §0），格式与 lint 我另跑一遍也是 RC=0。4.3 被拦过的「注释裸计划坐标」本票未复发：`polish.ts` 里的 `§数字` 全部是**既存行**对 `task-back/spike-llm.md` 的节号引用；新增注释用「需求 6.3 / 票 4.5」形态，`oxlint` 的 `dsh(no-plan-coordinate)` 0 命中。
- **边界**：`_Boundary: behaviors/polish_` —— 改动只在 `src/behaviors/polish.ts` 与其单测，未溢出。`shared/protocol.ts` 的封闭码集零改动（`empty-draft` / `model-unavailable` 本就在 `protocol.ts:62-75` 的既有集合里，本票只是用上），`PolishErrorCode`（`polish.ts:78` 起的局部别名）也没扩。
- **边界审计**：`polish.ts:313-315` 把「空 provider/model ⇒ `model-unavailable`」在服务层再判一次，而 design:409 把这条**指派给路由层**。这确实是一处「职责双出处」，但：(a) 结论码与路由层一致，不是自愿新增的行为；(b) 不新增跨边界依赖、不持有共享状态；(c) `impl-4.5.md` §2 明确把它写成「路由层漏拦时的防御」，并说明效果是「退化成一个可重试错误，而不是把空 id 打到宿主上」。判 **Suggestion 级**：3.3 开工时须让两条路径给出同一 `retryable`（或干脆让路由只做形状校验、把判定留在服务层），否则同一条件会有两个出处、两种重试位。
- **需求一致性**：6.3（空/仅空白草稿 → 不发起调用）由 `empty-draft` + `calls===0` 满足；6.4（未选/所选不可用 → 不静默失败、不伪造结果）由 `model-unavailable`（`retryable: true` / 解析失败 `false`）满足；「提示去设置卡」的文案面在 client 半区，不属本票。
- **无残留标记 / 无密钥**：`TBD|TODO|FIXME|HACK|XXX` 0 命中；`sk-*` 与 `api_key=` 模式 0 命中。

### 6. 结论

APPROVED。全部发现为 Suggestion / FYI，均不阻塞本票验收：

1. （Suggestion）`llm === undefined` 与空 provider/model 的先后无线索也无用例；退化态组合会给出 `retryable: true` 的误导性提示。
2. （Suggestion）`listProviders` 未轨迹化，「不碰解析面」对它是结构性而非断言级。
3. （Suggestion）服务层兜底了 design 指派给路由层的判定；3.3 落地时两处须给同一结论与同一 `retryable`，或收归一处。
4. （Suggestion）把「重试位只在进程内可见、3.3 不按它分状态码」写进 3.3 票面。
5. （FYI）截断口径从「字符」变为「码点」，需在 design 侧落字；并建议补一条「恰好 12000 码点星平面文本不截断」的反向用例。
6. （FYI）「取消先于空草稿」与 design:411 的不变量一致、用例已钉；「代理对断言有效」已核。
