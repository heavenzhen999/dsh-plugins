---
STATUS: DONE
TASK: 2.5
RC: 0
EVIDENCE: task-back/review-2.5.md
---

## 结论

**APPROVED**（附 2 项需就地改数的非阻断项）

判据：任务卡四类可观察要求逐条成立——三条负例复验为 `已复核——2026-11-29：<消息段>` 单行、消息段可在真实输出里逐字对上、恢复后零命中/RC=0、`1-common-规则集承载.md` 内 `未复核` 计数为 0；九个静音项（`ignorePatterns` 五项 + `off`/`warn` 四项）逐项反查的**命中数全部复现**（0/1/0/0/10/1 与 0,6,1,0 与 30 与 0,1），逐条定性成立；四条「原文与事实不符」的纠正全部独立复现，无一条探错；边界面与 HEAD 逐字节相同，工作区只有 1 个 `M` 且未偷改真违规文件。

S-1 / S-2 是理由列里的两处**数字偏差**（`.kiro/**` 写 19 实为 18；合并探针写 10 命中实为 11），不影响任何结论、不影响门禁、不改变任一条的定性，故不阻断；建议本波次收口前顺手改掉（各 1 处文本）。

## 阻断项

无。

四条「原文与事实不符」的纠正我逐条独立复现，全部成立（证据见 §证据 E-1～E-4），故未触发「复现不出来即阻断」的判据。

## 非阻断项

**S-1（数字偏差 · 应改）** `.kiro/**` 的 U+3000 行数
- 症状：理由列写「同字面量在 `.md` 与 `.css` 里另有 24 行（`.kiro/**` 19、`历史计划归档` 1、包 `README.md` 3、`badge.module.css` 1）」。实测总数 24 正确，但 `.kiro/**` 是 **18** 行；差的那 1 行是本文档自身第 75 行（新写入的 `provider · model　effort` 示例里的全角空格）。
- 来源：反查时把自身文档那一行并入了 `.kiro/**` 计数。
- 后果：后续按此数复核 `.kiro/**` 会数出 18，与文档差 1；结论（不在 oxlint 判定面、本规则不判）不受影响。
- 补救：把「`.kiro/**` 19」改为「`.kiro/**` 18、本文件 1」（或把 24 行写成不拆分的总数）。建议承接：本波次收口前就地改（2.5 自身面），不需要新票。

**S-2（数字偏差 · 应改）** 合并探针的命中数
- 症状：`**/*.d.ts` 一行写「同时移除 `**/lib/**` 与 `**/*.d.ts` 的合并探针仍只有 10 命中，无一条落在 `lib/` 下」。实测合并态是 **11** 条：10 条手写垫片 + 1 条 `scripts/lib/plan-coordinate.mjs:10`（`R-1-CM-DOC-2`）；「无一条落在 `lib/` 下」成立（`grep -c '/lib/'` = 0）。
- 来源：实现者自己的日志第 124 行写「共 14 行」，14 行 = 11 条诊断 + 空行 + `11 problems` + `ELIFECYCLE`，与「10 条」自相矛盾；该错数被抄进了文档。
- 后果：复核者按文档重跑会得到 11，怀疑文档；不影响「产物侧 `.d.ts` 一条不增、被 `.gitignore` 挡住」这一结论（该项 10 命中数与 `:8:3`/`:12:3` 分布都对）。
- 补救：改为「合并探针 11 命中 = 10 条手写垫片 + 1 条 `scripts/lib`，无一条落在 `lib/` 下」。建议承接：同 S-1。

**S-3（回执行号偏一）** 回执第 13 行写 `badge/contracts.ts:92` 的 `EFFORT_PREFIX`；实际 `EFFORT_PREFIX = '\u3000'` 在第 **93** 行（第 92 行是它上方的注释）。文档正文未引用该行号，故只是回执瑕疵。建议：无需返工，改回执时顺手更正。

**S-4（形态口径）** RS-3 的负例复验单行里给了**两段**消息（`no-var` 的 overrides 面 + `no-control-regex` 的 rules 面，用 `；` 连接）。任务卡要求「单行」——满足；需求 3.1 的形态是 `已复核——<日期>：<消息段>`（单段）。两段都是实测原文、判别力更强，但严格讲超出单段形态。建议承接：6.5 收口（负例复验行首判据落地）时二选一——保留单段，或把「多段用 `；` 分隔」写进 `docs/规范维护.md` §1.4 口径，再让判据认这种形态。现状可接受。

**S-5（条款面错位 · 转 6.x）** 实现者 C-1 复核成立：RS-4 条款正文第 44 行含两半（「登记进 RS-2 对应组」与「条款编号写进消息」），但 S6 报出的编号是 `R-1-CM-RS-2`，S5 只判后半。原文档的负例配方（「新增一条规则而不挂条款」）实测确实报 RS-2，改写为规则源码注入是正确的就地修正。条款正文与判据编号的错位属 6.x 条款面，本卡只读是对的。建议承接：6.x 条款面收口（或单开票）决定是否给 RS-4 补一句只判后半。

**S-6（记录项 · C5 只读正确）** `**/node_modules/**`、`**/lib/**`、`**/coverage/**` 三项静音与 `.gitignore` 当前重叠、单独移除任一项 0 新增命中（`**/lib/**` 的 1 处属 `scripts/lib/` 手写侧）。我复现了这三项（0/1/0）与 216 个符号链接、0 个实体 `.js`/`.ts`。收窄需改 `.oxlintrc.json` 持久内容，超出 C5 只读，本卡只记录正确。建议承接：另开「静音面收窄」票。

**S-7（本文件其余条款面 · 未越界）** RS-1～RS-4 的 `**判定方式**` 仍无首句、句尾仍有「期望零违规」（5 处）。实现者 C-2 判断属「各条加首句任务 + 6.5 的面」而本卡只回填负例复验行——边界处置正确。建议承接：spec 内加首句任务（S3 覆盖半边 6.1 落地时同批补），并确认 6.5 的豁免面是否已覆盖此处。

**S-8（证据缺口 · C-3）** RS-1（第 18 行）与 RS-5（第 58 行）的已复核行在 `logs/` 下无对应命令输出（只有 `task-2-4-*` 与本次 `task-2-5-*`）。本卡只对三条负责、未重跑这两条，处置正确；但 `未复核` 计数为 0 这件可观察完成里有 2 条不是本卡自证的。建议承接：特性级验证（`kiro-validate-impl`）时补一次 RS-1 / RS-5 的注入复核。

**S-9（任务卡口径）** 2.5 的 `_Boundary: C2, C4, C5_` 不含 C7 / 规则集承载，而卡面「可观察完成」要求的落点正是 `docs/standards/1-common-规则集承载.md`（设计里该文件在 C7 登记面与 C6 条款面）。实现者按卡面动该文件、且改动落在 tasks.md 第 335 行豁免的「三表 / 静音账」面内，不构成越界。属任务卡自身口径不完整，建议在 spec 收口记录里补一句说明，不必改任务卡。

## 我独立跑过的命令与真实输出摘要

全部注入/反查均 `cp` 备份到 `/tmp` → 改 → 还原 → `cmp` 逐字节复核；未使用 `git checkout --`。评审结束时工作区仍是 1 个 `M` + 1 个 `??`（`git status --porcelain`：`docs/standards/1-common-规则集承载.md` 与 `impl-2.5.md`）。

| # | 命令（摘要） | 真实输出 |
|---|---|---|
| E-1 | `git check-ignore -v packages/dsh-cost-panel/lib/client.js` | `packages/dsh-cost-panel/.gitignore:2:lib/` |
| E-1 | `git check-ignore -v scripts/lib/clauses.mjs` | 未被忽略（root `!scripts/lib/` 生效） |
| E-1 | `npx oxlint --config .oxlintrc.json packages/dsh-cost-panel/lib` | `No files found to lint.` |
| E-1 | 同一产物文件复制到 `packages/dsh-cost-panel/tmp-probe-r25/` 后作目录目标 | **34** 条（23 `no-unused-expressions` + 10 `dsh(no-snake-case-identifier)` + 1 `dsh(no-underscore-identifier)`） |
| E-1 | 临时删 `ignorePatterns` 的 `**/lib/**` 后再以 `packages/dsh-cost-panel/lib` 为**目录**目标 | 仍 `No files found to lint.` ⇒ 跳过原因确实是 `.gitignore`，不是 `.oxlintrc` 那一项 |
| E-1 | 同一状态下以 `lib/client.js` 为**显式文件**目标 | **34** 条，分布同上（显式目标绕过 gitignore） |
| E-1 | 删 `**/lib/**` 后 `pnpm lint` 全仓 | 1 条：`scripts/lib/plan-coordinate.mjs:10`（`R-1-CM-DOC-2`，RC=1） |
| E-2 | `git ls-files \| grep -i media-url`；`find . -name 'media-url*'` | 均无结果 ⇒ 该文件确不在 HEAD |
| E-3 | python 扫描 `packages`/`scripts` 代码面 U+3000 | **7** 行：`contracts.spec.ts` 3、`instances.spec.ts` 2、`instance-label.spec.ts` 1（均为普通字符串）、`badge/contracts.ts:111` 1（注释） |
| E-3 | `contracts.ts` 的 `EFFORT_PREFIX` | 第 **93** 行 `'\u3000'` 转义写法，不构成命中（回执写 :92，S-3） |
| E-3 | 三探针：升 error 保选项 / 只关 `skipStrings` / 只关 `skipComments` / 只关 `skipTemplates` | **0 / 6 / 1 / 0**，与文档一致 |
| E-4 | `unicorn/no-useless-spread` 升 `error` 后 `pnpm lint` | **30** 条（`src` 6 / `tests` 24） |
| E-4 | 按源码行逐条分类 30 条 | 27 条 `for (... of [...`)（其中 4 条 `querySelectorAll`）、3 条非 for-of：`route-panel.spec.tsx:699`（`Set`）、`route.spec.ts:148`（`readonly` + `.sort()`）、`settings-register.spec.tsx:365`（`[...Object.values(KEY)].sort()`，真违规） |
| E-4 | 抽查 3 处 for-of 源码 | `store.ts:199` / `panel-state.ts:108` 均为 `for (const listener of [...listeners]) listener()`；`engine.ts:329` 为 `[...roots.keys()]` 且循环内 `cancelRoot` ⇒ 快照语义成立 |
| E-5 | RS-2 注入 `"no-empty": "error"` | `R-1-CM-RS-2: 规则 no-empty 已启用，但三张登记表未登记`，RC=1 |
| E-5 | RS-3(A) overrides 把 `no-var` 改 `off` | `R-1-CM-RS-3: 规则 no-var 的静音（overrides 面 off）未在静音账登记` + 1 条 RS-2 状态不一致，RC=1 |
| E-5 | RS-3(B) 只删静音账 `no-control-regex` 行 | **仅 1 条**：`R-1-CM-RS-3: 规则 no-control-regex 的静音（rules 面 off）未在静音账登记`，RC=1（文档第二段逐字对上） |
| E-5 | RS-4 去掉 `index.mjs:137` 的 `（R-1-CM-TYPE-1）` | `scripts/oxlint-plugin-dsh/index.mjs:137: R-1-CM-RS-4: 本地规则「dsh/no-any」的消息未带条款编号`，RC=1 |
| E-5 | 每次还原后 `node scripts/check-standards.mjs` | RC=0、零命中；`cmp` 逐字节一致；`.oxlintrc.json` md5 `57ebf432…`、`index.mjs` md5 `f82eeef5…` 与探针前相同 |
| E-6 | `**/node_modules/**` / `**/lib/**` / `**/coverage/**` / `docs/**` / `**/*.d.ts` 逐项移除后 `pnpm lint` | 0 / 1 / 0 / 0 / 10（`.d.ts` 为 8 条 `:8:3` + 2 条 `:12:3`，两处 `:12:3` 正是 `dsh-plugin-shared` 与 `dsh-prompt-hub`） |
| E-6 | 同上四项的 `pnpm check:repo` | 均 0 命中、RC=0 |
| E-6 | `no-control-regex` 升 error | 1 条 `manager.ts:91`（`isValidRefName` 的 `[\u0000-\u0020~^:?*[\]]`），RC=1 |
| E-6 | `no-this-alias` 升 error 保白名单 / 去掉白名单 | 0 / **1**（`sounds.spec.ts:69`） |
| E-6 | 事实核对 | `packages/*/lib` 文件 319（292 `.d.ts` + 18 `.js` + 9 `.map`）；216 个符号链接；`packages/*/node_modules` 下实体 `.js`/`.ts` 各 0；`scripts/lib` 手写 8 个；`docs` 下代码文件 0；`.d.ts` 全仓 302（手写 10 + 产物 292） |
| E-7 | 边界 md5（工作区 vs `git show HEAD:`） | `.oxlintrc.json` `57ebf432…`、`scripts/oxlint-plugin-dsh/index.mjs` `f82eeef5…`、`scripts/check-standards.mjs` `ca66ce3b…`、`tasks.md` `4dc70962…` 全部 **SAME**，四条 `git diff --quiet` 均干净；两份 `2-client-*.md` SAME |
| E-7 | `git diff --name-only` | 只有 `docs/standards/1-common-规则集承载.md`；`--stat` = 1 file changed, **14 insertions(+), 14 deletions(-)** |
| E-8 | 回执口径 | `CMP_OK`：`task-2-5.log` 4 次 + `task-2-5-rev.log` 9 次 = **13**，成立；`check:all` 两次（15:13:36、15:15:28）均 `check:all 通过（9 项）`、`FINAL_RC=0` / `FINAL2_RC=0` |
| E-9 | 文档形态 | `未复核` 计数 **0**；三条负例复验均单行、无「期望」、无「注入」；`TBD/TODO/FIXME/HACK/XXX` 0 处；diff 只触 RS 条款区与两处登记表，未碰 6.x 面 |
| E-9 | 收口门禁（我自己跑，配置已还原） | `pnpm lint` RC=0、`pnpm fmt:check` RC=0、`pnpm check:standards` RC=0、`pnpm check:repo` RC=0 |

**未核验（并说明原因）**

- `pnpm check:all` 的 typecheck / test / build 三项未自己重跑：代码面与 HEAD 逐字节相同（E-7），`task-2-5.log` 第 102–133 行的 9 项全绿覆盖同一代码状态；本卡只改文档，不触这三项。
- 「check:all 晚于最后一次改动」无法用 mtime 证明：我的探针按纪律用 `cp` 还原，刷新了 `1-common-规则集承载.md`、`.oxlintrc.json`、`index.mjs` 的 mtime。内容 md5 自评审起点（`82d888830a39075c14e97897de6b22bf`）未变，故只能以日志自述时间（15:15:28 > 15:13:36，且日志第 119 行明说该次跑在最后一次措辞修正之后）+ 无相反证据佐证，不判为已核验。
- RS-1 / RS-5 的注入未重跑（非本卡，见 S-8）。
- `check:repo` 不读 `.oxlintrc.json` 的内部实现只抽查到 `scripts/lib/repo.mjs:67`（遍历跳过 `node_modules` / `lib` / `coverage`），未逐段读完全部 18 段。

## 回执元信息

- 评审对象：HEAD `d04efcfc` + 工作区 1 个未提交改动（`docs/standards/1-common-规则集承载.md`，+14/−14）+ 新回执 `impl-2.5.md`。
- 评审依据：任务卡 `tasks.md` 2.5 逐字原文；需求 8.4 / 8.5 / 3.1 / 3.3（另参照 3.2、3.3、3.5 与 5.2）；设计 C2 / C4 / C5 边界行与 `tasks.md` 第 335 行豁免面。
- 探针纪律：全部先 `cp` 到 `/tmp` 备份，改后 `cmp` 还原；文档类探针两次备份（`/tmp/r25-doc.bak`、`.bak2`），删除行为仅作用于副本态，还原后 md5 与备份一致。
- 未改动任何交付文件；本回执是本次唯一写入。
- 评审者：review-2-5；技能链 `kiro-heaven-custom` → `kiro-review`（+ `session-hygiene`）。
