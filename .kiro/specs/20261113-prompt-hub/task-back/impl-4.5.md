---
STATUS: READY_FOR_REVIEW
TASK: 4.5
RC: 0
EVIDENCE: task-back/impl-4.5.log（package test 160 passed / oxfmt / tsc / oxlint 四项 RC=0）、impl-4.5-red.log（10 条断言级红）、impl-4.5-mutation.log（M1/M2 各 RC=1 + RESTORED_OK + 末态 cmp RC=0）
---

## 变更摘要

- `src/behaviors/polish.ts`：`polish()` 开头加两道**本地前置**——`text.trim() === ''` ⇒ `empty-draft`（不可重试）、`provider`/`model` 任一为空白 ⇒ `model-unavailable`（**可重试**）；两者都在解析面之前判掉，`stream` 与 `resolveModelInfo` 一次都不发生。
- 新增私有结论函数 `emptyDraft()` / `modelNotChosen()`；`PolishErrorCode` 未改，「未选模型」复用既有的 `model-unavailable`，`shared/protocol.ts` 未动。
- 「未选模型」与 4.2 的「解析判不可用」共用错误码但**不共用重试位**：前者 = 用户去设置卡选好模型原地重试即可（`true`），后者 = 所选那一对此刻解析不出来（`false`）。
- 截断守卫改为**按码点**：`Array.from(text)` 取前 12000 个码点后 `join`，不再用 `slice` 切出孤立代理；先以 `text.length > 上限` 做快路径，未超码元上限的输入零额外分配。
- 顺序：取消 > 空草稿 > 未选模型 > `llm` 未挂载 > 输入截断 > 可用性解析 > 调用（理由见证据明细第 2 节）。
- `tests/behaviors/polish.spec.ts` 35 → 46 条（新增 11 条实例）；包内总 160 条。未碰 `routes/**`、client 半区、`shared/config`；未改 `tasks.md` / `design.md` / `requirements.md`；未建提交。

## 证据明细

### 1. RED（断言级，先于实现）

`impl-4.5-red.log`：`Tests  10 failed | 36 passed (46)`，全部 `AssertionError`，无模块缺失/导入错误：

- 空草稿 3 档（`''` / `'   '` / `' \n\t '`）红：`AssertionError: expected { ok: true, text: '不该出现' } to deeply equal { ok: false, error: { …(2) } }`——旧实现把空文本直接发给模型并返回成功。
- 「草稿空 + provider/model 也空」红：旧实现先撞到解析失败，回 `model-unavailable` 而非 `empty-draft`。
- `provider`/`model` 为空或纯空白 4 档红：`AssertionError: expected { ok: false, error: { …(2) } } to deeply equal { ok: false, error: { …(2) } }`——旧实现经 4.2 收敛成 `retryable: false`。
- 代理对截断用例红：`AssertionError: expected 'a😀😀…' to be 'a😀😀…' // Object.is equality`——旧 `slice(0, 12000)` 在 `'a' + 12001×😀` 上把第 6000 个 emoji 切成孤立高位代理。
- 「取消优先于空草稿」在旧实现下即绿：取消分支本就存在，这条是**顺序钉住**而非新行为，不制造伪红。

### 2. 两条前置的判定顺序与理由

`polish()` 内的次序（每条都在 `stream` 之前）：

1. `isAborted(signal)` ⇒ `{ ok: false }`（取消不入错误通道，需求 6.6；既有不变量，排在最前）。
2. `text.trim() === ''` ⇒ `empty-draft`，`retryable: false`。
3. `provider.trim() === '' || model.trim() === ''` ⇒ `model-unavailable`，`retryable: true`。
4. `llm === undefined`（宿主能力缺失）⇒ `model-unavailable`，`retryable: false`（改配置修不好，与第 3 条刻意不同）。
5. 输入截断 → 4.2 可用性解析 → 4.3 调用。

选「先文本、后模型」的理由：design 的 `PolishService` 前置条件就按这个次序写（`text.trim() !== ''` 在前，`provider`/`model` 非空在后），本票照抄不另立次序。语义上也成立——草稿是用户此刻正在写的东西，空草稿时先让他把字敲出来，不该反过来先跟用户要模型。两条同时不成立时 `empty-draft` 优先，用例 `草稿为空且 provider / model 也为空时，empty-draft 优先于 model-unavailable` 钉住。

第 3 条的越界边界：design 把「空 provider/model ⇒ `model-unavailable`」指派给路由层。本票**不写路由**，服务层仍守同一结论作防御——效果是「路由层漏拦」退化成可重试错误，而不是把空 id 打到宿主上；同时该分支不碰解析面（`unset.resolved` 为空），与第 4 条的解释路径可区分。

### 3. 调用计数与「同出口」断言

- 空草稿 3 档 + 优先级 1 条：`expect(calls).toHaveLength(0)` **且** `expect(resolved).toEqual([])`（票面的「假运行时调用计数为 0」按两条通道分别钉：不发调用，也不惊动解析）。
- `provider`/`model` 空 4 档：同上，`calls` 与 `resolved` 双零。
- 同出口对照用例：`noModel` = `{ code: 'model-unavailable', retryable: true }`（`resolved` 为空），`badModel` = `{ code: 'model-unavailable', retryable: false }`（`resolved` = 恰好问过一次 `['deepseek','deepseek-nonexistent']`）；两者 `calls` 均为 0——错误码同、重试位不同、都不发起调用。

### 4. 变异敏感自检（`impl-4.5-mutation.log`）

- **M1 去掉空草稿前置**（删 `if (text.trim() === '') return emptyDraft()`，空文本真的走调用）：`RC=1`，`Tests 4 failed | 42 passed (46)`，红的是空草稿 3 档 + 优先级 1 条；`RESTORE: RESTORED_OK`。
- **M2 未选模型的 `retryable` 置 `false`**（与解析失败不再可区分）：`RC=1`，`Tests 5 failed | 41 passed (46)`，红的是空 provider/model 4 档 + 同出口对照 1 条；`RESTORE: RESTORED_OK`。
- 末态复核：`cmp` 源码与备份逐字一致，`cmp RC=0`。

### 5. 代理对截断用例

用例 `超上限且边界落在代理对中间时按码点截断，不把半个 emoji 发给模型`：草稿 `'a' + '😀'.repeat(12_001)`（码元 24003、码点 12002）。码元边界 12000 恰好落在第 6000 个 emoji 的高位代理上，旧实现必切出孤立代理。断言三条：`sent === 'a' + '😀'.repeat(11_999)`、`sent.toHaveLength(23_999)`、`sent` 不匹配 `/\p{Surrogate}/u`（该模式在 `u` 模式下只命中落单代理，成对代理是单个码点），外加 `truncated: true`。原 11999 / 12000 / 12001 三档 BMP 用例保持绿。

### 6. 门禁

`impl-4.5.log`（四条命令各带回显，`RC` 行写进 log 本身；log mtime 03:10:26 晚于末次源改动 03:10:17）：

- `pnpm -C packages/dsh-prompt-hub test` → `Test Files 8 passed`、`Tests 160 passed`，`RC=0`
- `pnpm exec oxfmt --check packages scripts` → `RC=0`
- `pnpm exec tsc -b packages/dsh-prompt-hub` → `RC=0`
- `node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-prompt-hub` → `0 warnings and 0 errors`，`RC=0`（`dsh(no-plan-coordinate)` 在该插件规则集内，新注释与用例标题均无计划期坐标形态）
