---
STATUS: APPROVED
TASK: 4.3
RC: 0
EVIDENCE: review-4.3.md
---

## 变更摘要

- 第 2 轮复评 **APPROVED**。两条 Important 均已闭环：① 取消来源②现在由一条**只走 `:264`** 的独立用例钉住（不传 `signal`、宿主直接给 `aborted` 终止分片），M4 变异下**仅该条**转红（1 failed / 18 passed），旧取消用例保持绿 → 两条路径互不兼判；② `as unknown as` 的背书改为实测行号，`spike-llm.md` 的 §5 表格行与 §9 第 3 条**就地改写**（旧口径已不存在），另加 §9 第 5 条勘误并在其中写明「4.4 勿沿用第 3 条旧句」。
- 本轮只动测试与文档：`polish.ts` 逐字未变（`+171/−15` 与第 1 轮相同），新增 3 条用例（16 → 19），`impl-4.3-mutation.log` 的 M1–M4 各自带命令回显、`RC=1`、独立 `RESTORED_OK`，失败集两两不相交。
- 三门禁 `RC=0`，`Start 02:39:49` 晚于末次源改动（`polish.ts` 02:38:28、`polish.spec.ts` 02:38:12）；评审独复核：`pnpm test` 133 passed `TEST_RC=0`、`oxfmt --check` 两文件 `FMT_RC=0`。
- 残留 1 条 Suggestion（`polish.ts:260` 的唯一场景未钉）、2 条 FYI（`design.md` +1 行归属待 lead 认领；新用例以变异代替 RED）。

## 证据明细

### 1. 第 1 轮两条 Important 的复核

**Important-1（取消来源②）→ 已闭环**

| 检查 | 证据 |
|---|---|
| 新用例是否真的不中止 signal | `tests/behaviors/polish.spec.ts:309-318`：`polish({ llm, text, provider, model })` **不传 `signal`**，`produce` 直接返 `[ABORTED]`；断言 `toEqual({ ok: false })`、`not.toHaveProperty('error')`、`calls` 长度 1 |
| 是否真的只经 `:264` | `polish.ts:260` 的 `isAborted(undefined)` 为 false → `:262` finish 已定义 → `:264` `finish.kind === 'aborted'` → `cancelled()`；该用例是唯一能到达此分支的路径 |
| 独立执行到（M4） | `impl-4.3-mutation.log` M4（`:264` 改落 `unmapped()`）：`RC=1`、`Tests 1 failed \| 18 passed (19)`，唯一红的就是该用例，`RESTORED_OK` |
| 旧用例不会掩盖 | M4 下旧取消用例（`polish.spec.ts:267-288`，先 `controller.abort()` 再产 `[ABORTED]`，被 `:260` 短路）保持绿 → 两条路径断言互不兼判，各自钉一个分支 |
| 反向（M3） | `cancelled()` 错填 `model-unavailable` → 5 红，含新用例 → 新用例同时钉「`error` 键缺省」，非只钉分支走向 |

**Important-2（`as unknown as` 取证）→ 已闭环**

- 回执 §6 改为实测行号，逐条与我的独立核对一致：rc.2 `lib/types/types.d.ts:343` 为 `messages: Message[]`；`lib/types/message.d.ts:120-129` 的 `Message` 要求 `readonly id: MessageId`（:122）与 `readonly source: MessageSource`（:128）；rc.2 `lib/types/**` 对 `RequestUserInput|RequestMessage` **零命中**（我复跑 `rg -c` 无输出）。
- 宿主侧：`packages/llm/llm/src/types.ts:531`（`RequestUserInput`，`id?: never`/`source?: never`）、`:539`（`RequestMessage = Message | RequestUserInput`）、`:576`（`messages: RequestMessage[]`，注释原文「a hand-built one-shot may include identity-free user inputs」——上游明确许可无身份输入，窄化不是逃逸）。
- 运行面：宿主 `index.ts:1042-1051` 的 `forAdapter` 只对 assistant 分支读 `source`；`llm-deepseek/src/serialize.ts:123-128` 的 user 分支只用 `role`/`content`；`stream` 前无消息校验 → 无身份 user 消息可跑。
- 落点仍最小（只包 `messages` 字段，`provider`/`model`/`signal`/`temperature`/`maxTokens` 仍受宿主类型守卫）。

### 2. `spike-llm.md` 勘误形态（用户明确要求「就地改写、新旧口径不并存」）

`git diff .kiro/specs/20261113-prompt-hub/task-back/spike-llm.md`（+4/−3）逐处核：

| 位置 | 形态 | 结论 |
|---|---|---|
| §3 步骤 3（`:86`） | 原句保留 + 追加「**注意**：这是宿主 checkout 的请求面；已安装 `0.1.1-rc.2` 的类型声明吃不下这种无身份形状（见 §9 第 5 条）」 | 就地补注，未留旧错口径 |
| §5 表格 `RequestMessage/RequestUserInput` 行 | 已安装包内路径列由「同名 `types.d.ts`」**整格改写**为「**不存在**：rc.2 … 零命中（实测），`messages` 直接声明为 `Message[]`（`types.d.ts:343`），元素要求 `id`/`source`（`message.d.ts:120-129`）」 | 就地改写，旧断言不承担判定力 |
| §9 第 3 条 | 原「`stream`/`listProviders`/`listModels`/`resolveModelInfo` 的面在两处一致」**整句改写**为「方法名与参数面两处一致，**但 `GenerateOptions.messages` 的类型面不一致**」+ 两处具体形状 + 指向第 5 条 | 就地改写，旧句已消失 |
| §9 第 5 条（新增） | 「**勘误（2026-11-14，4.3 实现期实测）**：§5 表格原口径…不成立；§9 第 3 条原口径…也不成立（两处已就地改写，此处只留差异记录）」+ 实测口径 + 运行面两处 + 「**4.4 取 `failure.code` 时勿沿用第 3 条旧句**，一律按本条目实测口径核对」 | 只作差异记录并显式否定旧句，不构成并存口径 |

- 「4.4 勿沿用」落在 `spike-llm.md` §9（该文件是 4.4 的技术事实来源，§8 已把 4.4 的映射输入标在 §7 表），且 §5 行与 §9.3 都反向指到 §9.5，4.4 实现者从任一入口都能读到 → 可读性成立。
- 未把勘误塞进 requirements/design/tasks 三份 spec 文档；`design.md` 仍是第 1 轮那 1 行（未新增）。

### 3. 时序与变异独立性

| 产物 | mtime / 日志内时间 |
|---|---|
| `polish.spec.ts`（末次源改动） | 02:38:12 |
| `polish.ts`（M4 还原写回，内容与第 1 轮逐字相同） | 02:38:28 |
| `impl-4.3-mutation.log`（M1–M4，末行「末态复核：源码与备份逐字一致」） | 02:38:28 |
| `impl-4.3.log`（三门禁，vitest `Start at 02:39:49`） | 02:39:52 |
| `spike-llm.md`（文档，不影响测试） | 02:39:49 |

- 门禁晚于末次**源**改动 81 秒，第 1 轮的时序缺口（FYI-1）已闭合；`spike-llm.md` 与门禁同分钟属文档写入，不参与测试判定。
- 变异独立性：M1 1 failed（signal 传导）、M2 2 failed（顺序聚合 + 乱序聚合）、M3 5 failed（取消五条）、M4 1 failed（来源②）——失败集两两不相交，每条各带 `$ npx vitest run …` 回显、`RC=1` 与独立 `RESTORE: RESTORED_OK`，不再是单点收尾；末态逐字复核（FYI-2 已闭合）。
- 本轮新增的第 3 条用例（乱序 `block-end`）在 M2 下同时转红，Suggestion-1（排序分支无用例）已闭环。

### 4. 机械检查（第 2 轮）

| 检查 | 结果 |
|---|---|
| 测试（落盘） | PASS — 8 files / 133 passed `RC=0`（`polish.spec.ts` 19 tests） |
| 测试（评审独复核） | PASS — `pnpm -C packages/dsh-prompt-hub test`：133 passed `TEST_RC=0` |
| `oxfmt --check`（独复核） | PASS — 两个改动文件 `FMT_RC=0`（落盘为 599 files `RC=0`） |
| `tsc -b` | PASS — 落盘 `RC=0`（源文件本轮未变，不重跑） |
| TBD/TODO/密钥 | CLEAN（含新增用例行） |
| 边界 | WITHIN — 源码面仍只有 `behaviors/polish.ts`（未变）与 `tests/behaviors/polish.spec.ts`（+226/−4）；`routes/**`、`shared/protocol.ts`、`shared/config`、client、`tests/routes/prompts.spec.ts`、`package.json` 零改动（13 码全等断言随 30 tests 绿） |
| 边界审计 | CLEAN — 无新依赖、无跨边界耦合；文档改动限于 `task-back/`（本票证据面） |
| RED 阶段 | VERIFIED（原 `impl-4.3-red.log` 未变）；新增 3 条用例以 M2/M4 变异作为反向证据 |

### 5. 残留项（不阻塞）

- **Suggestion-1（新观察到，非本轮整改项）**：`polish.ts:260`（signal 已中止、但宿主归一成正常 `stop` 终止分片）是唯一「删掉也不会有用例转红」的取消分支——旧取消用例在 `:260` 之前中止 signal，删掉 `:260` 后会落到 `:264` 仍返 `{ ok: false }`。该场景（用户在模型刚结束时取消）若失去守卫会退化成「取消后仍回文本」，违反需求 6.6「取消后丢弃结果」。建议在 4.4/4.5 补一条 6 行用例：`produce` 内 `controller.abort()` 后返 `[textBlock(0,'不该返回'), STOP]`，断言 `toEqual({ ok: false })`、`not.toHaveProperty('error')`。
- **FYI-1**：`design.md` 仍带 +1 行未提交改动（取消不变量，02:21:38，早于实现者首个产物）；回执称「lead 本轮新增」，本票自述边界为「未碰三份 spec 文档」——请 lead 确认归属并在提交时认领。
- **FYI-2**：新增 3 条用例没有独立 RED 阶段（实现先于用例存在），其反向证据由 M2/M4 承担，属可接受形态。
- **FYI-3（沿用第 1 轮，对 4.4 有约束）**：`polish()` 把任何 `aborted` 都收敛为 `{ ok: false }`（含 adapter 内部 `ABORTED`）；4.4 若要把自带 timeout 映射成 `timeout`，只能靠调用方自己记「谁先 aborted」（spike §6 第 6 条），不能依赖本函数返回值。

### 6. 结论

实现真、完整、在边界内，与 requirements 6.1/6.6 与 design §Host / Model / PolishService（含本轮裁决的「取消不入错误通道」不变量）一致；两条 Important 的整改可独立复现、证据形态比第 1 轮更强。**APPROVED**，残留 Suggestion 转入 4.4/4.5 的待办即可。
