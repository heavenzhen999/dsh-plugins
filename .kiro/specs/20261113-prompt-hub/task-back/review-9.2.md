---
STATUS: REVIEWED
TASK: 9.2
VERDICT: APPROVED
RC: 0
EVIDENCE: task-back/impl-9.2.md, task-back/impl-9.2-probe.log
---

# 9.2 评审记录：与上游并存的行为核对

## 变更摘要

- 三条需求（9.1 不重叠不遮挡 / 9.2 不拦键盘 / 9.3 无侧边栏入口）**我全部独立复核通过**，无 Critical / Important。
- 上游 order 真值 **10 / 11 复核为真**（`lib/client.js:14685/14697` 逐字命中，且都挂在 `conversation.input.left`）；本包 **12 / 13 复核为真**（`prompt-hub-launcher.tsx:51`、`polish-action.tsx:67`），两处注册同经共享常量 `CONVERSATION_INPUT_LEFT_SLOT`。
- 并存用例**不是循环论证**：核心断言 `index.spec.ts:742` 是 `min(ours) > max(upstream)`，与任何排序实现无关；我把它从 12 突变为 10 后该例变红（`expected [ 10, 13 ] to deeply equal [ 12, 13 ]`，RC=1），随后 **md5 字节级还原**（`1c022aea6c6861ae7da26de14336865e` 前后一致，`git status` 无残留）。
- 706/709 测试自洽：我自己跑出 `23 files / 709 passed / RC=0`，与实现者自报逐字一致；`typecheck` 我复跑 `RC=0`。
- 全部 5 条 findings 为 Suggestion / FYI 级（证据可复核性有折扣但不影响结论，见 F-3）。

## 证据明细

### 0. 机械检查（我自己跑的，非引述）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 测试 | `pnpm -C packages/dsh-prompt-hub test` | `RC=0`，`23 passed / 709 passed` |
| 类型检查 | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=0` |
| 占位符 | 新增区（`index.spec.ts:715-759`）`TODO\|FIXME\|TBD\|HACK\|XXX\|.only\|.skip` | 0 命中（`rc=1`） |
| 密钥 | 同上区间人工过读 + diff 全文 | 无凭据、无 URL、无 token |
| 章节坐标 | `rg 'R-[0-9]-[A-Z]{2}-[A-Z]+-[0-9]' index.spec.ts` | 0 命中；新增 `describe`/`it` 标题为中文叙述，无裸坐标 |
| 边界 | `git status --porcelain` / `git diff --stat` | 仅 `tests/client/index.spec.ts`（+61/−3），未溢出到 `src/**` 或其它包，`WITHIN` |
| RED 阶段 | 见 §4 突变复核 | `VERIFIED` |

字面量规范：本任务未改 `src/client/**`（diff 仅测试文件），故「除 `i18n/` 外零中文」不受影响。

### 1. 上游 order 真值（复核项 1）—— 实现者声称成立，我复现为真

```
$ sed -n '14680,14702p' .../@sunjuntao/dsh-prompt-library/lib/client.js
14684:  id: "prompt-library",          14685:  order: 10,     ← 挂在 "conversation.input.left"(14680)
14696:  id: "prompt-library-ai-polish", 14697:  order: 11,   ← 挂在 "conversation.input.left"(14691)
```

- 文件存在：`~/.dsh-plugins-workspace/profiles/web/node_modules/@sunjuntao/dsh-prompt-library`，`package.json` 版本 **0.17.3**（与声称一致）。
- 两行确实是 `order:` 行本人，且两个 `ctx.slots.inject("conversation.input.left", …)` 块内，与票面「上游 10/11」逐字吻合。
- **额外发现**：同产物 `14708-14709` 还有 `id: "prompt-library-recommend", order: 10`，但它挂在 **`conversation.input.dock`**（`14704`），不在 `conversation.input.left`——所以「同槽只有两项 10/11」的结论正确。见 F-3 对 log 表述的批评。

### 2. 本包 order 真值（复核项 2）—— 一致

| 项 | 常量定义 | 注册元数据 | 注册调用点 | 槽名来源 |
| --- | --- | --- | --- | --- |
| `prompt-hub` | `prompt-hub-launcher.tsx:48`（id）/`:51`（`= 12 as const`） | `:330-332` | `:348` | `CONVERSATION_INPUT_LEFT_SLOT`（`:37` 共享包导入） |
| `prompt-hub-polish` | `polish-action.tsx:64`（id）/`:67`（`= 13 as const`） | `:631-633` | `:649` | `CONVERSATION_INPUT_LEFT_SLOT`（`:54`） |

`rg "slots\.(register|inject)\(" src/client` 全包仅此两处命中，均走共享常量，无第三处注册面。与实现者表格一致（其元数据行号写 `:331-332`/`:632-633`，实为 `:330-332`/`:631-633`，偏 1 行，属抄录误差）。

### 3. 并存用例的鉴别力（复核项 3）—— 合格，非循环论证

- 被测真源：`index.spec.ts:731` 的 `start(harness)` 走真实 `apply`，本包两项 order 来自模型常量；`UPSTREAM_INPUT_LEFT`（`:718-721`）是 10/11 字面量替身（无法运行时读上游产物，包非依赖）。
- **关键断言与排序无关**：`:742` `Math.min(...oursResolved) > Math.max(...upstream.map(o=>o.order))` → `12 > 11`。这条一旦破就红，且不依赖任何 comparator。
- **序列断言则依赖测试自写 sort**：`inputLeftIds()` 在 `:214` 自行 `.sort((l,r)=>(l.order??0)-(r.order??0))` 后映射；`:745-752` 的 `[10,11,12,13]` 因此是「按升序 comparator 排出来的」，属自证一半。判为**不构成循环论证**的理由：需求 9.1 的实质是「取值不重叠」，由 `:742` 无排序证明；而宿主确实按升序投影，我已从宿主源码独立确认——
  ```
  lib/index.js:122  next.sort(spec.kind === "list"
      ? (a,b) => (a.options.priority??0)-(b.options.priority??0) || (a.options.order??0)-(b.options.order??0)
      : …)
  ```
  即 list 槽按 `(priority, order)` 升序；上游注册元数据与本包均未设 `priority`（`rg priority src/client` 0 命中），故降维为纯 `order` 升序。**等价真源成立**，故合格不 REJECTED（仍给 F-1 建议）。
- 突变复核（我自己做的，并非引述）：`PROMPT_HUB_BUTTON_ORDER = 12 → 10` 后 `pnpm test` → `RC=1`，两个用例红：本并存例报 `expected [ 10, 13 ] to deeply equal [ 12, 13 ]`（`:739` 先炸），`prompt-hub-launcher.spec.tsx` 报 `expected 10 to be 12`。还原后 `md5` 与变更前一致（`1c022aea…`），`git status --porcelain` 中 `prompt-hub-launcher.tsx` 无记录——**字节级还原确认，无残留**。

### 4. probe 可复核性（复核项 4）—— 结论可复核，log 本身不可直接复跑

- `impl-9.2-probe.log`（53 行，`.gitignore:15 *.log` 命中，不入库）：有头部时间戳 `2026-11-14 17:52:32`，§1/§3/§4 有 `$ rg …` 命令（§1 带 `<upstream>` 占位），**§2 只有一行输出、无命令无退出码**；§1 的 sourcemap 读数写成 `node -e '<读 lib/client.js.map 的 sourcesContent[…]>'` 属伪命令，照抄不可执行。→ 它像**人工整理过的读数记录**，不是命令原始转录；判「真实运行过的记录」可信（内容与我复跑逐字吻合、时间序与 `impl-9.2.log` 17:54 自洽），但**不可一键复跑**（F-3）。
- 证据强度够不够：**够**，因为结论都不靠这份 log 独撑——10/11、12/13 我能直接读真源；排序规则我能读宿主 `lib/index.js:122`；`#`/侧边栏 0 命中我自己复跑一致。若只靠这份 `.log`（不入库、可手改）则不足以支撑，故 F-3 提出把命令行补全。

### 5. `#` 拦截与侧边栏入口（复核项 5）—— 复跑一致

我自己在 `packages/dsh-prompt-hub` 复跑（先做作用域 sanity：`rg --files src | wc -l` = 37，`rg -c order src` 有非零命中，排除「命令写错导致空结果」）：

```
rg -n "'#'|\"#\"" src                                  → RC=1（0 命中）
rg -n 'beforeinput|keypress|compositionstart' src       → RC=1（0 命中）
rg -n 'keydown|onKeyDown' src                           → 4 行：polish-action.tsx:390/395/397、prompt-hub-panel.tsx:510
rg -n "event\.key" src                                  → 3 行：polish-action.tsx:391（仅 Escape 放行）、prompt-hub-panel.tsx:463（Escape）/468（Tab）
rg -n 'sidebar|side-bar|Sidebar' src                    → RC=1（0 命中）
rg -n 'menu|Menu' src                                   → RC=1（0 命中）
```

逐条归类与该报告一致：唯一的 `document` 级 keydown 只消费 Escape 且在 `state.phase !== 'idle'` 期间挂载；面板 `onKeyDown` 挂在 portal 出去的 dialog 上。插入走 `inputActions.insertText`（`prompt-hub-panel.tsx:433,437`），不模拟按键。注册面清点我复核无误：`slots.register/inject` 仅两处（均 input.left），设置卡走 `settings/register.ts:127` 的 `registerPluginsSettingsCard`，剪藏是 `selectionchange` 驱动的 DOM 徽章。**需求 9.2 / 9.3 成立。**

### 6. 遮挡（需求 9.1 后半）—— 静态论证，报告已如实标注为静态

- CSS 复核：`prompt-hub-launcher.module.css:8-9`（`.launcher{display:inline-flex}`）、`polish-action.module.css:10-11`（`.button{display:inline-flex}`），两文件的 `position` 只有 `polish-action.module.css:66`（`.panel`）一处 `fixed`，作用于润色结果浮层而非按钮。静态结论成立。
- 未做 `getBoundingClientRect` 级重叠检测，报告 §④.4 明说未取证——**没有把静态论证包装成实测**。宿主侧真实同屏核验由 tasks.md 9.3 的人工项「并存不重叠」承接，本票按票面允许的「DOM 断言记录」路径交付，可接受。

### 7. 诚实性（复核项 6）—— 成立，附一处引用不精确

- §① 明写「未做真机并存截图」并给原因；我核对原因**为真**：`~/.dsh/profiles/web/package.json` 与 `~/.dsh-plugins-workspace/profiles/web/package.json` 的 `dsh.profile.bundles` 都**不含** `@heavenzhen999/dsh-prompt-hub`，依赖项里也没有。
- §④ 逐条列 4 项未取证（真机截图 / bsk 3080 不可代表本包 / 单测不直连宿主导出 / 像素级遮挡），每条给原因，无夸大。
- 引用瑕疵见 F-4（两个 profile 混写）。

---

## FINDINGS

1. **F-1｜Suggestion｜序列断言依赖测试自写 comparator**：`packages/dsh-prompt-hub/tests/client/index.spec.ts:214` 的 harness 自写 `.sort()`，`:745-752` 的 `[10,11,12,13]` 是「按我们的 comparator 排出来」。不判 REJECTED 是因为实质断言 `:742`（`min>max`）与排序无关，且宿主升序规则由 `lib/index.js:122` 独立确认。建议在用例注释里点明这一层依赖（或把宿主排序真源的行号写进注释），或干脆只保留 `:742` + id 唯一两条、去掉序列断言。
2. **F-2｜Suggestion｜上游「各注册一次」断言对替身恒真**：`:757` 的 `harness.registered(id)` 对上游两 id 由 `:117` 的 `bump()` 构造保证，永远为 1，无鉴别力；只有本包两 id 是真实计数。建议把该循环限制在 `ours` 上，或改为断言「本包不得与上游 id 冲突」（`rg`/集合差），才有咬合。
3. **F-3｜Suggestion｜probe log 不可直接复跑 + 一处易误读**：`impl-9.2-probe.log` §1 命令含 `<upstream>` 占位与 `node -e '<读 …>'` 伪命令，§2 只有输出、无命令与退出码；`:9-10` 把 `prompt-library-recommend(order 10)` 与前两项并排列出却**未标它在 `conversation.input.dock`**，读者会误以为同槽出现 3 项、且两个 item 共用 order 10。建议 log 补齐真实命令行与槽名，或把这第三项挪到单独小节。证据强度本身够（结论均可从真源复核），故不阻塞。
4. **F-4｜Suggestion｜profile 引用混写**：`impl-9.2.md` §① 称查的是 `~/.dsh/profiles/web/package.json`，而上游产物取自 `~/.dsh-plugins-workspace/profiles/web`——这是两个不同 profile，前者根本没有上游插件。结论（本包未装载，起不来同屏）对两者都成立，但引用应分开写清，否则「并存环境不存在」的理由链看着是断的。
5. **F-5｜FYI｜上游 10/11 是快照字面量**：上游升版若改 `order`，测试仍绿（替身是硬编码）。报告 §④.5 已自陈此风险，建议在 9.3 人工项或 `docs/limits/` 里留一条「上游 0.17.3 基线」备注，避免日后误读为永久成立。
6. **F-6｜FYI｜收口状态**：`tasks.md:290` 的 9.2 仍为 `[ ]`；`tests/client/index.spec.ts` 为 `M`、`impl-9.2.md` 为 `??`——按 kiro-impl 步骤 e 待与 `review-9.2.md` 一并提交（`.log` 按仓内约定不入库，正确）。

## 证据可复核性结论（单独一条）

**合格（有折扣）**：结论层三条需求全部可由**独立真源**复核，我已逐条复现（上游产物行号 / 本包常量 / 宿主 `lib/index.js:122` 排序规则 / 两条 rg 0 命中 / 变异致红 + 字节级还原 / 709 与 RC 自洽）。折扣层在**载体**：唯一的「宿主真实排序」读数只存在于不入库、部分命令为占位的 `impl-9.2-probe.log`，不能一键复跑。因结论不依赖该 log 独撑，judged 合格；F-3 的整改可在 9.3 收口时顺手完成。

## 与 spec 一致性

- requirements.md §9 验收 1/2/3：`1` 由 order 取值不重叠 + 宿主升序 + 行内流式静态论证覆盖（遮挡像素核验转 9.3 人工项）；`2`/`3` 由 rg 0 命中 + 监听归类 + 注册面清点覆盖。验收 4（双语）不属本票。
- design.md:487 规定本包 `12/13`、上游 `10/11`，实现与之一致；design.md:593 把「与上游并存不重叠」列为 E2E 人工项，本票未做真机、由 9.3 承接，符合设计的分工。
