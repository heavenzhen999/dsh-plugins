---
VERDICT: APPROVED
TASK: 2.4
RC: 0
EVIDENCE: task-back/review-2.4.md
ROUND: 2（第 1 轮整改复核；结论就地覆盖第 1 轮，不并存两套）
---

## 结论

**APPROVED**（kiro-review 口径）。第 1 轮 3 条阻断全部「已复核关闭」，S-1 / S-2 / S-7 / S-8 亦关闭，无新增阻断（F-4 未出现）。

本轮不读整改自述下结论：16 次注入全部自造、自跑，逐个 authored 注入 → 取真实退出码与条目数 → 用 `/tmp` 备份 `cp` 还原 → `cmp` 逐字节复核（**全程未用 `git checkout --`**，未触碰任何未提交改动）。第 1 轮的三条缺陷现在都表现为「注入即报、报的编号与落点对得上、还原后复绿」。

两处口径差异必须明说，仍判非阻断（详见非阻断项）：

1. 你本轮给的验收口径是「四次面注入各**恰好 1 条**」。实测 `{"rules":{}}`、非法 JSON、删静音账表头、删 `ignorePatterns` 表头都恰 1 条；但**删三张规则表之一表头**是 **7 条**。这不是 F-2 回归——卡面与文档把「三张规则表」定义为一个解析面（`registryOk`），单表丢失不等于该面归零，卡面第 3 句没有覆盖它。这是第 1 轮 S-3 的同一件事，仍是噪声而非假绿，故仍判非阻断；若你要求「单表丢失也只报 1 条」，它就得升级为阻断并改卡面口径。
2. 「反向差异完全不判」我独立确认为**可接受**：`R-1-CM-RS-3` 原文只写「未登记的静音视为违规」（单向），卡面第 2 句与文档第 66 行同样只写正向；`ignorePatterns` 也不属于 RS-2 的三组规则清单。反向既无条款也无卡面依据，删分支是对的。

另：本轮还原刷新了 `1-common-规则集承载.md` 的 mtime（cp 还原所致，内容 `cmp` 字节一致）。时间链以我注入前记录的 mtime 为准，见末节。

---

## 阻断项

### F-1 · `ignorePatterns` 反向挂 RS-2 —— 已复核关闭

- **实测**：删 `.oxlintrc.json` 的 `"**/lib/**"`（登记表仍有）→ **RC=0、0 条**（此前 RC=1、1 条伪造 RS-2）。同一命令 `node scripts/check-standards.mjs`，注入前 baseline RC=0/0 条，还原后 `cmp` 一致。
- **正向未连带丢失**：`ignorePatterns` 加 `"**/dist/**"` → **RC=1、1 条** `.oxlintrc.json:43: R-1-CM-RS-3: ignorePatterns 项 **/dist/** 未在静音账登记`。
- **第三处依赖：无悬空**。`grep -rn 'registeredPatterns\|readIgnorePatterns\|readSilenceLedger' scripts/` 只有 3 处使用点：`:348` 取值、`:370` 守卫 `patternsOk`、`:441` 正向循环。反向集合不存在残留引用；文档第 66 行对 RS-3 的表述也只写「`ignorePatterns` 逐项在静音账登记」，没有反向承诺，代码与文档口径一致。
- **条款核对**：`R-1-CM-RS-3` 原文「未登记的静音视为违规」——只定义正向；`R-1-CM-RS-2` 原文主体是「规则集按来源三组登记……组内规则名清单」，`ignorePatterns` 不在任何组内。反向差异无条款定义，交 6.3 先补条款再加判据，方向正确。

### F-2 · 配置面零行守卫被反向比对绕过 —— 已复核关闭

守卫改为四个面各自的 `registryOk` / `configOk` / `silenceOk` / `patternsOk`，依赖判定同时要求涉及的两面可用。逐个面注入实测：

| 注入 | RC | 条数 | 首条（节选） |
| --- | --- | --- | --- |
| `.oxlintrc.json` = `{"rules":{},"overrides":[]}` | 1 | **1** | `.oxlintrc.json: R-1-CM-RS-2: 配置启用面解析到 0 条规则…` |
| `.oxlintrc.json` = `{ "rules": { broken`（非法 JSON） | 1 | **1** | 同上 |
| 删「三张规则表」之一的表头（组一 4 列表头） | 1 | **7** | `docs/…: R-1-CM-RS-2: 规则 no-irregular-whitespace 已启用，但三张登记表未登记`（7 条均为该句） |
| 删静音账表头（`规则 / 静音形态 / 移除条件`） | 1 | **1** | `docs/…: R-1-CM-RS-3: 静音账解析到 0 行…` |
| 删 `ignorePatterns` 小表表头 | 1 | **1** | `docs/…: R-1-CM-RS-3: \`ignorePatterns\` 小表解析到 0 行…` |

- **「两面都坏相乘」不成立**：非法 JSON + 删静音账表头 → **RC=1、2 条**（两个面各 1，加性不加乘）。
- **「一面坏另一面非空就放行」不成立**：上表 4 个面各自归零时都吐 1 条，且该面依赖的判定整体跳过（不再出现「配置解析失败 → 5 条登记面缺项」那类噪声）。
- **对照第 1 轮**：同样两个配置注入在整改前是 6 条。
- 唯一不达「恰好 1 条」的是单表丢失的 7 条，原因与非阻断项 S-3 同源。

### F-3 · `overrideOnly` 自由文本启发式 fail-open —— 已复核关闭

三个子判据分开验，另加两个我上轮没试过的措辞：

| 用例 | 注入 | RC | 条数 | 输出 |
| --- | --- | --- | --- | --- |
| a 提到但认不出作用域 | 状态列改「`error`，**在** `overrides` 文件面」 | 1 | 1 | `:77: R-1-CM-RS-2: 规则 no-var 的状态列提到 overrides 但认不出作用域形态，作用域无法判定` |
| b 仅 override + 主 `rules` 也启用 | 状态列「**仅在** overrides」+ 主 `rules` 加 `no-var: error` | 1 | 1 | `:77: … 登记为仅 overrides 文件面启用，但主 rules 面也启用了`（整改前 RC=0 全绿） |
| c override 面级别认不出 | `"no-console": true` | 1 | 1 | `:76: … 登记状态 error 与配置 overrides 面的 无法识别的级别 不一致` |
| 新措辞 1「**只有** `overrides`」+ 主 `rules` 也启用 | 同上组合 | 1 | 1 | `:77: … 但主 rules 面也启用了` → 被认作 override-only，未静默当普通行 |
| 新措辞 2「`overrides` **专用**」 | 仅改状态列 | 1 | 1 | `:77: … 提到 overrides 但认不出作用域形态` → 落 fail-closed 分支 |
| 新措辞 3「**限于** overrides 面生效」 | 仅改状态列 | 0 | 0 | 被认作「仅 override」，语义正确，非静默放过 |

- 结论：提到 `overrides` 的写法只有两种出口——认作 override-only（随后必受「主 `rules` 面不得同键」交叉校验）或 fail-closed 报错；不再有「当普通行、作用域整体失明」的路径。
- 仍未判的（既定豁免，非本轮新增）：状态列里的 glob 与 `overrides[*].files` 是否一致。2.3 回执 CONCERNS 4 已定「glob 提成独立列才判」，本票未改列，属既定范围外。
- 新增阻断：无。

---

## 非阻断项

| 编号 | 状态 | 实况与去向 |
| --- | --- | --- |
| S-1 | 已复核关闭 | 取行限定表格数据行后：`no-var` `:77`、`no-console` `:76`（见 F-3 表）。我另行全量核过 20 个登记键的首个表格行位置（74–80、86–87、95–105），无一指向前文举例；`no-control-regex` 等同时出现在静音账（113+）的行不影响取首个命中 |
| S-2 | 已复核关闭 | 删配置 `"dsh/no-any"` → `docs/standards/1-common-规则集承载.md:98: R-1-CM-RS-2: 规则 dsh/no-any 已登记，但配置启用面没有它`（整改前无行号） |
| S-3 | 仍在 | 删三张登记表之一表头 → 7 条「已启用，但三张登记表未登记」（组二 2 条 / 组三 11 条同理）。卡面第 3 句与文档第 66 行都按「解析面」计数，单表不是面归零，故不违约；属噪声放大，交 6.3 决定是否细化到单表 |
| S-4 | 仍在 | `docs/门禁规范.md:21` 仍写「人工巡检，判定器待落地」「RS-2/3 已登记、判定器待落地」，S6 落地后已过期；另卡面 `_Requirements: 8.4, 8.3_` 中 8.3 指归属表状态列，按 `tasks.md` 6.2 承接，建议控制器校正卡面归属。判据：需求 8.4＝「三张登记表与 `.oxlintrc.json` 实际启用逐条一致」由本票覆盖，8.3 属门禁规范状态面 |
| S-5 | 仍在 | 卡面 `_Boundary: C2, C5, C7_` 未含 C1，但 C1（`clauses.mjs`）是解析层，本票必须改它；改动正当，边界行待 `tasks.md` 校正 |
| S-6 | 仍在 | 本地表缺「N 条全部 `<状态>`」统一声明时 C1 抛异常、无条款行；design C1 允许异常上抛，属既有口径，交 6.3 |
| S-7 | 已复核关闭 | 文档第 66 行已改「四处」并点名第四个面（静音账），`+1/−1`、一个 hunk；四处与代码四个标志一一对应：三张规则表＝`registryOk`、`.oxlintrc.json` 启用面＝`configOk`、静音账＝`silenceOk`、`ignorePatterns` 小表＝`patternsOk`，编号分配（前二→RS-2、后二→RS-3）也与「按本组编号」一致。**卡面仍写「三处」**，未动 `tasks.md`，属卡面欠账 |
| S-8 | 已复核关闭 | `EVIDENCE` 17 项 ⇄ `{spec}/logs/` 17 个文件，双向零差集、无重复；仓库根 `logs/` 49 个文件里 `task-2-4` 同名副本 **0** 个 |
| S-9 | 新（非阻断） | 配置形状退化：`.oxlintrc.json` 写成 `{"rules":"x","overrides":[]}` 时，`Object.entries` 把字符串拆成键 `"0"` → **21 条**噪声（1 条「规则 0 已启用」+ 20 条「已登记但未启用」）。仍 RC=1、编号正确、无假绿，且 `pnpm lint` 先按 schema 拦；零行守卫只判条数不判形状，属 S-3 同族（噪声），交 6.3 |
| C-1 | 接受 | `clauses.mjs` 加 `readSilenceLedger()`、`RuleRegistryRow` 加 `overrideMention` / `overrideOnly`。design C1 列了 5 个导出（`readClauses` / `readOwnership` / `readRuleRegistry` / `readIgnorePatterns` / `readDegradeRegistry`），现为 6 个。理由成立：静音账是零行防护要求的独立解析面，只能由 C1 解析（否则 C2 重复解析）；且沿用 C1 的既有契约「解析器不报错、空数组即调用方要报的信号」。**design C1 的接口清单需同步**（文档面，非本票边界） |
| C-2 | 仍在 | `docs/todo/20261026-规范落地差距.md:60` 仍把 `R-1-CM-RS-2/3/4` 元断言记为「未落地」，已与实况不符，交 6.3 |
| C-3 | 接受 | 静音账「静音形态」列不参与判定，只判「是否在账上」；级别一致性由登记状态列 ⇄ 配置这条链覆盖，两处同源，票面只要求「有登记」 |
| 措辞 | Suggestion | 回执写「12 次注入 + 12 次恢复」，实际注入尝试 13 次（F-3a 首次锚点写错、未生效）、恢复复跑 13 行；自述里已解释，但两个小标题的计数与解释不自洽，建议改成「12 个用例 / 13 次尝试」。不影响结论 |

---

## 我独立跑过的命令与真实输出摘要

**注入（16 次 + baseline；`cp` 备份 → 注入 → 还原 → `cmp`，16 次全部 `restore-ok`，末尾再 `cmp` 两份原件均字节一致）**

```
[baseline] RC=0 n=0
[F1a  删 "**/lib/**"]        RC=0 n=0
[F1b  加 "**/dist/**"]       RC=1 n=1  .oxlintrc.json:43: R-1-CM-RS-3: ignorePatterns 项 **/dist/** 未在静音账登记
[F2a  空 rules]              RC=1 n=1  .oxlintrc.json: R-1-CM-RS-2: 配置启用面解析到 0 条规则…
[F2b  非法 JSON]             RC=1 n=1  同上
[F2c  删组一表头]            RC=1 n=7  docs/…: R-1-CM-RS-2: 规则 no-irregular-whitespace 已启用，但三张登记表未登记（×7）
[F2d  删静音账表头]          RC=1 n=1  docs/…: R-1-CM-RS-3: 静音账解析到 0 行…
[F2e  删 ignore 表头]        RC=1 n=1  docs/…: R-1-CM-RS-3: `ignorePatterns` 小表解析到 0 行…
[F2f  非法 JSON+删静音表头]  RC=1 n=2  （两面各 1 条）
[F2g  rules 为字符串]        RC=1 n=21 规则 0 已启用 + 20 条已登记未启用
[F3a  「在 overrides」]      RC=1 n=1  :77 提到 overrides 但认不出作用域形态
[F3b  「仅在 overrides」+主rules] RC=1 n=1  :77 登记为仅 overrides…但主 rules 面也启用了
[F3c  override 值 true]      RC=1 n=1  :76 …与配置 overrides 面的 无法识别的级别 不一致
[N1   「只有 overrides」+主rules] RC=1 n=1  :77 但主 rules 面也启用了
[N2   「overrides 专用」]    RC=1 n=1  :77 提到 overrides 但认不出作用域形态
[N3   「限于 overrides 面生效」] RC=0 n=0
[S2   删配置 dsh/no-any]     RC=1 n=1  :98 规则 dsh/no-any 已登记，但配置启用面没有它
```

**回归面**

- `git diff -U0 scripts/check-standards.mjs` 仍 4 个 hunk：`@@ -4 @@`（头注五组→六组）、`@@ -14,0 +15,3 @@`（import）、`@@ -25 @@`（import 合并）、`@@ -268 +271,184 @@`（原 `process.exit(report(...))` 一行被移到 S6 之后并扩写摘要）。S1–S5 判定逻辑无 hunk。
- `.oxlintrc.json` 与 HEAD 同 md5 `57ebf4320e76080067a361f38d685953`。
- 文档 `docs/standards/1-common-规则集承载.md`：`+1/−1`、单 hunk、只改第 66 行。
- `check:all`：`{spec}/logs/task-2-4.log` 含 9 行 `ok` + 末行 `check:all 通过（9 项）`；`scripts/check-all.mjs` 只在 9 项全 exit 0 时打印该行并 `exit 0`，故日志本身即 RC=0 的充分证据。未重跑全量：按本仓「同一验证命令一个 feature 只跑一次全量、三环节读同一份落盘证据」的口径，且证据新鲜（见下）。
- 新鲜度：最后一次代码改动 `check-standards.mjs` 14:44:59 / `clauses.mjs` 14:44:58；文档 14:45:47（注入前实测）；门禁日志 **14:46:47**；其后只有 `s2.log` 与 `restore.log`（14:47:10，配置面注入 + 还原，配置现与 HEAD 同 md5，文档未参与）→ 门禁覆盖当前树内容。
- `EVIDENCE` 17 ⇄ 17、无差集、无重名；根 `logs/` 无 `task-2-4` 副本。
- 需求/设计对照：8.4（三张登记表与 `.oxlintrc.json` 实际启用逐条一致）由 RS-2 双向等集 + 状态一致覆盖；RS-3 覆盖 `off` / `warn` 与 `ignorePatterns` 登记。design C2 的「任一组解析到零行须用该组编号报错」在四个面上均成立。

**过程披露**：本轮还原一律 `cp` + `cmp`，未用 `git checkout --`；副作用是 cp 还原刷新了文档 mtime 到 14:51:15（内容字节一致，`cmp` 复核），故时间链取注入前记录的 14:45:47。工作区收尾 `git status --porcelain` = 3 `M`（文档 + 两个脚本）+ 2 `??`（两份回执），无临时文件残留。
