---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.log（测试 133 passed / oxfmt / tsc 三门禁 RC=0）、impl-4.3-red.log、impl-4.3-mutation.log（M1–M4 各自 RC=1 + RESTORED_OK）
---

## 变更摘要

- 按 lead 裁决「取消不入错误通道」落定：`signal` 中止时 `polish()` 返 `{ ok: false }`（`error` 键缺省），不复用 `model-unavailable`、未新增错误码、未动 `shared/protocol.ts`。
- `src/behaviors/polish.ts`：在 4.2 的 `resolveModelAvailability()` 之上补 `polish()`——照 `spike-llm.md` §3 五步：窄面入参（不进 `inject`）→ 复用 4.2 判可用 → 组 `GenerateOptions`（含 `signal`）→ 一次 `for await` 取 `block-end` 聚合 → `{ ok: true, text }`。
- **第 1 轮整改**：新增 3 条用例把原先无用例执行到的两处分支钉死——取消来源②（宿主 `finish.kind === 'aborted'`，`polish.ts:264`）、`await` 中被中止（`polish.ts:227`）；另补乱序 `block-end` 排序一条。全文件 19 条。
- 补变异 **M4**（`finish.kind === 'aborted'` 改落 `unmapped()`）：仅新增的来源②用例转红（`1 failed | 18 passed`），`RESTORED_OK`。
- **第 1 轮整改（背书勘误）**：`impl-4.3.md` §6 的引用改为实测事实；`spike-llm.md` §5 表格行与 §9 第 3 条**就地改写**，并追加 §9 第 5 条勘误（原口径 → 实测），标注「4.4 勿沿用此句」。
- `@deepseek-ai/dsh-llm` 仍只 `import type`；未引入新依赖、未碰 `routes/**`、`shared/protocol.ts`、`shared/config`、client 半区、`tests/routes/prompts.spec.ts`、`design.md`；未建提交。

## 证据明细

### 1. 调用路径逐条对齐 spike（`task-back/spike-llm.md`）

| 步骤 | 落点 | 取证依据 |
|---|---|---|
| 1 拿 `ctx.llm` | 窄面由入参 `input.llm` 传入，`undefined` 即不可用；值面不 import、不进 `inject` | §3 步骤 1（先例 `dsh-cost-panel/src/index.ts:175-199`） |
| 2 判可用 | `await resolveModelAvailability({ llm, provider, model, signal })`，未重写判据 | §3 步骤 2；4.2 已落 |
| 3 组 `GenerateOptions` | `provider` / `model` / `messages`（一条 `role:'user'` 文本）/ `system` / `signal` / `temperature: 0.3` / `maxTokens: 4096` | §3 步骤 3；§6 第 1 条「唯一入口 `options.signal`」 |
| 4 聚合 | 单次 `for await`，`block-end` 里的文本块按 `index` 归位，末尾按序号升序拼接；`text-delta` 不作终值 | §3 步骤 4（`block-end` 为权威值） |
| 5 交付 | `reason.kind === 'stop'` 且 `text.trim() !== ''` → `{ ok: true, text }` | §3 步骤 5 |

**未做**（票面边界）：`prepareCall` / `resolveCallConfig` / `listModels` 一个都没引入（spike §8）；4.4 的错误映射没写——非 `stop` 非 `aborted` 的终止态只归 `unknown` 占位，`failure.message` 一律不读（`R-1-HS-CFG-6`）；4.5 的空草稿分支没写；未接路由、未碰 client。

**并发**：`polish()` 内无模块级变量（`texts` / `finish` 为局部量），`isAborted` / `cancelled` / `unmapped` 是纯函数；两请求并发各持一份。

### 2. RED 原文关键行（`impl-4.3-red.log`）

先落用例 + 只做装配骨架（`polish` 仅把可用性结论映射出去、恒回 `{ ok: true, text: '' }`）：

```
Tests  5 failed | 11 passed (16)          ← 当时 16 条；整改后又加 3 条，现 19 条
AssertionError: expected { ok: true, text: '' } to deeply equal { ok: true, text: '前半后半' }
AssertionError: expected { ok: true, text: '' } to deeply equal { ok: false }
  ❯ tests/behaviors/polish.spec.ts:311:20
```

失败落在**断言**上（非模块缺失、非装配失败）；当时唯一转绿的新用例是「不可用时一次都不调用 stream」（骨架已含该分支），说明 5 条红不是同一处代码连坐。

### 3. 四次变异自检（`impl-4.3-mutation.log`；每条各自带命令回显、`RC=1`、`RESTORED_OK`）

| 变异 | 结果 | 转红的用例 |
|---|---|---|
| **M1** 删 `GenerateOptions.signal` | `RC=1`，`1 failed \| 18 passed` | 「按 spike 组 GenerateOptions，且 signal 原样传导到解析与调用」——`expected undefined to be AbortSignal` |
| **M2** 聚合只取首个 `block-end` | `RC=1`，`2 failed \| 17 passed` | 「按 block-end 聚合出完整文本」（`'前半'` vs `'前半后半'`）+「乱序 block-end 按 index 升序拼接」（`'后段'` vs `'前段后段'`） |
| **M3** 取消错填成 `model-unavailable` | `RC=1`，`5 failed \| 14 passed` | 取消相关的 5 条全红，且只有这 5 条 |
| **M4**（本轮新增）`finish.kind === 'aborted'` 改落 `unmapped()` | `RC=1`，`1 failed \| 18 passed` | **仅**「宿主返回 aborted 终止分片而 signal 未中止时，同样按取消收敛」 |

M4 是第 1 轮驳回点一的直接回应：整改前删掉 `:264` 无任何用例转红，现在它单独由一条用例钉住。

### 4. abort 语义的最终处置

- 按裁决（`design.md` §Host / Model / PolishService，lead 新增那条）执行：`signal` 中止 → `{ ok: false }` 且 `error` 缺省。
- 三条来源都认，且都不把异常泼给调用方：① 进入即 `signal.aborted` → `{ ok: false }`，连解析都不发起（用例「进入时 signal 已中止…连解析都不发起」）；② 宿主归一的 `finish.kind === 'aborted'` → `{ ok: false }`（用例「宿主返回 aborted 终止分片而 signal 未中止时…」，**本条不走 signal 短路**，M4 专钉）；③ 宿主未归一、`stream` 直接抛 → `catch` 里看 `signal.aborted` 再判取消（用例「宿主没有归一中止、直接抛出时…」）；非中止异常才 rethrow，交路由守卫落 `internal`。
- 4.2 FYI 的那处修复（解析阶段被中止不再落 `model-unavailable`）现在也有用例：「解析阶段被中止（宿主 reject）时改判为取消…」断言 `{ ok: false }`、无 `error`、`calls` 为 0。
- 错误码集零改动：`PolishErrorCode` 仍是设计那 7 个，`PromptHubErrorCode` / `PROMPT_HUB_STATUS_BY_CODE` 一字未动（`tests/routes/prompts.spec.ts` 13 项全等断言原样绿）。

### 5. 测试计数与门禁（`impl-4.3.log`，每条命令回显 + `RC=` 均在同一文件内）

```
$ pnpm -C packages/dsh-prompt-hub test        → Test Files 8 passed (8) / Tests 133 passed (133)  RC=0
$ pnpm exec oxfmt --check packages scripts    → All matched files use the correct format. (599 files) RC=0
$ pnpm exec tsc -b packages/dsh-prompt-hub    → RC=0
```

`tests/behaviors/polish.spec.ts`：16 个 `it`/`it.each` 块（含 1 个 4 行 `it.each`）展开为 **19 条用例**（4.2 的 10 条 + 本票 6 条 + 整改 3 条）。证据新鲜度：日志 `Start at 02:39:49`、log 落盘 `02:39:52`，均晚于末次源文件改动（`polish.ts` 02:38:28、`polish.spec.ts` 02:38:12）。

### 6. `as unknown as` 的实测依据（第 1 轮驳回点二的整改）

上一版引 `spike-llm.md` §9 第 3 条与 §5 表格作背书，**背书不成立**（该条只记 `prepareCall` 参数个数漂移，并笼统断言方法面「两面一致」；§5 又说已安装包内有 `RequestMessage`/`RequestUserInput`）。实测事实（本次逐条核过）：

| 事实 | 位置 | 内容 |
|---|---|---|
| 已安装 rc.2 的 `messages` 类型 | `node_modules/.pnpm/@deepseek-ai+dsh-llm@0.1.1-rc.2_*/lib/types/types.d.ts:343` | `messages: Message[]` |
| rc.2 的 `Message` 要求身份与来源 | 同包 `lib/types/message.d.ts:120-129` | `readonly id: MessageId`、`readonly source: MessageSource` 均为必需 |
| rc.2 无无身份形状 | 同包 `lib/types/*.d.ts` | `grep -c 'RequestUserInput\|RequestMessage'` → **全包零命中** |
| 宿主 checkout 收无身份形状 | `packages/llm/llm/src/types.ts:531`、`:539`、`:576` | `RequestUserInput`（`id?: never`、`source?: never`）/ `RequestMessage = Message \| RequestUserInput` / `messages: RequestMessage[]`（注释：「a hand-built one-shot may include identity-free user inputs」） |
| 运行面不读 user 消息 `id` | 宿主 `packages/llm/llm/src/index.ts:1042-1051` | `forAdapter()`：`if (message.role !== 'assistant') return message`——只对 assistant 分支读 `source` |
| 同上 | 宿主 `packages/llm/llm-deepseek/src/serialize.ts:123-128` | user 分支只用 `role` / `content` 组装 wire 消息 |

结论：窄化本身有据且落点最小（只在 `messages` 这一处，为一版过期声明不伪造 `id`/`source`，也不 import 宿主的 `createUserMessage` 值）；`spike-llm.md` 的错陈述已就地勘误（§5 行、§9 第 3 条改写 + §9 第 5 条），4.4 取 `failure.code` 时按勘误后的实测口径核对。

### 7. 未加用例的分支：空输出（`polish.ts:273` → `unknown`）

不加用例，理由：该分支的结论码是**占位**，归属票 4.4——spike §7 已把「空响应」记成 `EMPTY_RESPONSE → unknown`，4.4 落映射时会连同 `failure.code` 一并重排；现在钉一条会把这个待定映射冻结成契约，等于替 4.4 拍板。分支本身在此有静态可读性（`polished.trim() === ''` 且 `finish.kind === 'stop'` 才可达），且与本票票面三件事（聚合、取消、传导）无关。若 4.4 需要，加用例的成本是 6 行。
