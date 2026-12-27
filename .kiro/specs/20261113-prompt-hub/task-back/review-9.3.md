---
STATUS: REVIEWED
TASK: 9.3
VERDICT: APPROVED
RC: 0
EVIDENCE: task-back/verify-full.md, task-back/verify-full.log, task-back/manual-verify.md, task-back/impl-9.3.md
---

# 9.3 评审记录：整包门禁与人工可验证项清单

票面（`tasks.md:296`–`299`）：跑一次整包门禁并落盘；列出宿主侧无法单测的人工项（同宽贴合 / 焦点循环 / 剪藏 / 润色替换 / 按钮挂摘 / 并存不重叠）；可观察完成 = 门禁 `RC=0` 且人工项清单写入 `task-back/`，每项标注需求 ID。需求 1.1 / 1.4 / 5.1 / 6.2 / 7.2 / 9.1。

## 机械检查（单项抽样，不重跑全量）

按本仓「同一验证命令一个 feature 只跑一次全量」的纪律，`check:all` 不重跑；抽三项单项复核：

| 命令 | RC | 读数 |
| --- | --- | --- |
| `pnpm -C packages/dsh-prompt-hub typecheck` | 0 | `tsc --noEmit` 无输出 |
| `pnpm lint` | 0 | `oxlint --deny-warnings` 无违规输出 |
| `pnpm fmt:check` | 0 | `Finished in 23ms on 637 files`（与证据的 637 一致） |

- TBD/TODO/FIXME/HACK/XXX：三份新产物 0 命中；本票未引入代码占位。
- 硬编码密钥：无（未改 `src/`）。
- RED 阶段证据：**N/A**——本票是门禁取证 + 人工清单，无行为变更。
- 证据新鲜度：`index.spec.ts` mtime `18:04:29` < `logs/fmt-check.log` 的 `# started: 2026-11-14T10:04:46.871Z`（=18:04:46 CST）→ 门禁跑在最后一次代码改动**之后**，对当前工作树（HEAD `4e0bfff` + 该未提交改动）成立。

## 一、`verify-full.md` 契约核对（逐条）

| 契约项 | 结果 | 依据 |
| --- | --- | --- |
| 首段 YAML 四行 `RC`/`SCOPE`/`COMMAND`/`TAIL` | 合规 | `:1`–`:6`，恰 4 行，键名逐字正确 |
| 正文首行给 `RC` 与失败清单 | 合规 | `:8` =「`RC=0`；失败清单：无。」（无失败已写「无」） |
| 末行为退出码 | 合规 | `:49` = `RC=0` |
| 逐项计数 | 合规 | `:12`–`:22` 九项各带计数；`:24`–`:38` test 分项 10 包表 + 合计 |

YAML 用 Python 解析通过（4 行、键值完整），`COMMAND` 值里的冒号是全角，不构成 YAML 值冲突。

## 二、`verify-full.log` 真实性与数字交叉核对

**结论：判真实。** 但它的真实性不是自证的（本身无时间戳），靠三条独立真源交叉印证：

1. `scripts/check-all.mjs:51-57` 会为每个步骤自写 `logs/<name>.log`（头部两行 `# command:`/`# started:` + 末行 `# exit:`），这九个文件就在仓库根 `logs/`（`git check-ignore` 命中 `info/exclude:11 logs/`）：
   - `logs/fmt-check.log` 的摘要段与 `verify-full.log:5`–`:9` **逐字一致**（`Finished in 23ms on 637 files using 12 threads.`）；
   - `# started` 依次 10:04:46.871Z（fmt）→ 10:04:47.842Z（typecheck）→ 10:04:52.539Z（test），是**同一次**串行 run 的时序，且全部晚于 `index.spec.ts` 的 18:04:29；
   - `logs/typecheck.log` 恰 10 个 `typecheck: Done` → 对应 md 的「10 包 Done」；
   - `logs/test.log:479` = `packages/dsh-prompt-hub test: Tests 709 passed (709)`。
2. 抽 3 个数字对账，全部吻合：`verify-full.log` 头尾 9 条 `ok`+`RC=0`、fmt 637 文件、test 10 包合计 **4147**（161+455+484+739+709+86+203+55+316+939 = 4147，逐包相加自洽）、本包 **709**、typecheck 10 Done、build 9 Done（`grep -c 'build: Done'`=9）。
3. `verify-full.md` 的 9 项计数与 log 逐项对应，无一处只出现在 md 而没有 log 支撑。

风险与注记（均不改变结论）：log 首行 `$ node scripts/check-all.mjs` 与末行 `# lint RC=0 (rerun after describe titles rewritten)` 是人工追加的注记（md `:46` 已披露）；聚合日志本身不带时间戳，时间维度只能经 `logs/*.log` 佐证。

## 三、`manual-verify.md` 审查

四列结构「项目 / 为什么单测测不了 / 复核步骤 / 需求 ID」，8 行：

- 票面六项齐全：同宽贴合（1.1）、焦点循环（1.4）、剪藏（5.1）、润色替换（6.2）、按钮挂摘（7.2）、并存不重叠（9.1）；
- 两条已知人工项在内：真浏览器 `mousedown` 先折叠选区的浮标风险（5.1、8.1）、真机并存截图（9.1、9.2）；
- 每项都是**可执行**步骤（点哪里、按什么键、取哪个 `getBoundingClientRect()`、期望差值），不是结论式断言，每项还给了「为什么单测测不了」的理由（jsdom 无布局引擎 / 无 tab 序列 / 无 Selection-mousedown 时序 / stub fetch 测不到真实通道 / 宿主槽排序在替身里不存在）；
- 抽查步骤里引用的事实与真源一致：按钮名「提示词」（`i18n/index.ts:162`）/「润色」（`:199`）、三处置「替换草稿 / 复制结果 / 放弃」（`:201`–`:203`）、截断提示「已截断为前 8000 字符」（`:196`）、「请先选中文字」（`:195`）、`data-testid="prompt-hub-clip-action"`（`panels/clip-action.ts:76`、`CLIP_ACTION_TEST_ID`）。
- 需求 ID 覆盖了票面的 6 条，未虚标票面外需求为主 ID。

## 四、码点口径附注核对（抽验代码）

三处 `文件:行` 全部真实存在，且确为「按码点、闭区间不截」：

| 位置 | 核对结果 |
| --- | --- |
| `polish.ts:242` `POLISH_INPUT_MAX_CHARS = 12000` | 恒定；使用点 `:325`/`:328`/`:330` 逐行吻合：先 `text.length` 快路径，再 `Array.from` 数码点，`codePoints.length > 12000` 才截，`slice(0,N).join('')` |
| `clip-action-capture.ts:49` `CLIP_BODY_MAX_LENGTH = 8000` | 恒定；`clipBody` 在 `:131`–`:134` 与注记一致，`points.length <= 8000` 直接返回原文、`truncated=false` |
| `prompt-entry.ts:32` `PROMPT_DISPLAY_TITLE_LENGTH = 40` | 恒定；`truncateCodePoints` `:127`–`:129`、使用点 `:153` 与注记逐行一致 |

三者同为「先 `Array.from` 摊开 → `<=上限` 返回原文 → 超才 `slice(0,上限).join('')`」，代理对不会被切开；数值差异（12000/8000/40）确由需求分别规定，属需求差异不是口径差异。附注对 `polish.ts:325` 码元快路径的解释（码点数恒 ≤ 码元数，不会漏截/多截）成立。**未改实现**，与「本票不该动 src/」一致。

## 五、`describe` 标题改写核对

`git diff --numstat` = `2 2`、`grep -c '^@@'` = 2：只动两行文本，**断言零改动**（无 `it`/`expect` 行进出）。

- 新标题 `装配面 · 草稿读面：润色读到当前草稿而非恒空`、`装配面 · 剪藏、枚举、首屏与删除的接线` 都是行为口径，无章节/评审坐标；
- 但见 F-1：这是票面外改动，且清理不彻底。

## 六、边界与需求一致性

- 未提交改动全量 = `packages/dsh-prompt-hub/tests/client/index.spec.ts` 一个文件（`git diff --name-only HEAD`）；**`src/`、`package.json`、`tasks.md`、`design.md` 均未动**，与 impl-9.3 自报一致。
- `src/client` 最新 mtime 17:24 < 门禁 18:04，佐证实现面在本票内无改动。
- 需求承载：验收入口只在人工清单（1.1 / 1.4 / 5.1 / 6.2 / 7.2 / 9.1 各有一行），本票不新造行为，符合 design.md:593 把「并存不重叠」交 E2E/人工的分工。

## Findings

1. **F-1｜Suggestion｜`describe` 标题改写属票面外改动，且清理不成体系**：票面只要求「跑门禁 + 写人工项清单」，未授权改测试；该 2 行改了 `index.spec.ts:476`、`:566`。副作用可控（纯文本、无断言、709 仍全绿），但要指出两点：① 同包仍有 7 处同形态标题带历史坐标（`settings/prompt-hub-settings-card.spec.tsx:306`、`panels/polish-action.spec.tsx:331`、`panels/clip-action.spec.ts:362`、`panels/clip-action.spec.tsx:413`、`behaviors/api.spec.ts:343`、`:401`、`routes/polish.spec.ts:338`），`index.spec.ts:341` 的注释也还留着「（9.1 整改轮）」；② 我核对了 `scripts/lib/plan-coordinate.mjs` 的 `PLAN_PATTERNS` 与 `ITEM_PAREN`，「（9.1 评审 C1）」这类写法**不命中** `dsh(no-plan-coordinate)`，所以这次改动既不是门禁要求也不是合规修复，属自选卫生动作。建议回退这 2 行，或另开一张清理票把同包 7 处一并处理（否则半清状态反而更容易误读「为什么只有这两条被改」）。
2. **F-2｜Suggestion｜附注行号偏一行**：`manual-verify.md:26` 把 `codePointsOf` 标在 `clip-action-capture.ts:127`，实际函数声明在 `:126`（`:127` 是 `return Array.from(text)`）。另三处（`clipBody` `:131`–`:134`、`polish.ts`、`prompt-entry.ts`）逐行核对无误。建议改成 `:126`–`:127`。
3. **F-3｜FYI｜聚合日志不自带时间戳**：`verify-full.log` 的「何时跑」只能由 `logs/*.log` 的 `# started` 头与 mtime 序推出（本评审已做，结论为真）；首末两行为人工注记（md 已披露）。若后续要让证据自带时序，可在聚合日志首行加一次 `date` 输出，成本一行。
4. **F-4｜FYI｜执行口径叙述与落盘时刻有出入**：md `:44`–`:45` 叙述「先单跑 `pnpm lint` 再跑 `check:all`」，而 `logs/lint.log` 的 `# started` 头（18:04:46）属 `check:all` 那次，独立 lint 的 RC 行是 18:08:59 追加的。实质无影响：`check:all` 内 lint 已在改后状态跑过，我这次抽样 `pnpm lint` 也 RC=0。
5. **F-5｜FYI｜9.2 评审 F-3 未被本票承接**：9.2 建议「probe log 不可一键复跑」可在 9.3 收口时顺手补命令行。本票票面未要求，且本票证据的可复跑性由 `pnpm check:all` + `logs/*.log` 头尾形态支撑，可留给 10.x 或另票，不阻塞。

## 结论

**APPROVED。** 两条可观察完成条件都成立且可独立复核：门禁 `RC=0`（md/log/`logs/*.log` 三方对齐，数字抽验全部吻合）与人工项清单落盘 `task-back/manual-verify.md`（8 项、每项可执行步骤 + 需求 ID，票面六项与两条已知项齐全）。未改动 `src/`，未夹带实现改动（唯一票面外改动是 2 行测试标题文本，F-1 Suggestion）。码点口径三处 `文件:行` 真实且口径一致（F-2 为行号偏一行的注记瑕疵）。无 Critical / Important finding。

提交时请注意（供控制器）：随本任务一起暂存的应是 `impl-9.3.md`、`manual-verify.md`、`verify-full.md` 与 `index.spec.ts`；`verify-full.log` 命中 `*.log` 忽略规则，按纪律不入库（不要 `git add -f`）。
