---
STATUS: APPROVED
TASK: 5.3
REVIEWER: lead
---

# 评审：5.3 已迁包对已删符号的引用清理

## 结论

APPROVED（经一轮整改）。五包 `src` + `tests` 的旧子槽名与已删符号全部归零，五包 test / typecheck 全绿；整改额外收口的 16 处既有槽名字面量符合 `R-1-CL-SLOT-1` 正文，不属加戏。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 五包 typecheck | `pnpm -C packages/<pkg> typecheck` × 5 | 全部 **RC=0** |
| 五包 test | `pnpm -C packages/<pkg> test` × 5 | git-worktree 913 / open-design-mcp 323 / figma-mcp 475 / cost-panel 2065 / session-notification 260，**全绿** |
| 禁词零命中 | 8 组禁词 grep 五包 `src` + `tests` | 每包 `hits=0`、`grep_rc=1` |
| 整改后复跑 | git-worktree / session-notification test + typecheck | 913 / 260 全绿，TC=0 |
| 整改字面量 | `grep "'conversation.session.header.(utilities\|actions)'\|'settings.plugin.item'"` 两文件 | **0 行**（`grep_rc=1`） |
| 边界 | `git diff --stat` | 9 文件（6 tests + 3 处 src 注释），无第 10 个文件 |

## 裁决

**D1 · 票面「用字面量负向断言」与「0 命中」互斥（采白名单等式，票面就地改写）**

票面正文写的是「直接用字符串字面量断言槽表里没有该键」，但这与同一行的验收口径、需求 1.3、`R-1-CL-SLOT-1` 冲突——照写就必然让旧槽名字面量在 tests 里非零命中。实现者选了白名单等式（`toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])`），我采纳：
- 强度不低于负向断言——多注册**任何**槽都会红，而负向 `not.toContain(旧槽)` 只挡一个名字；
- 不引入任何旧槽名字面量，0 命中与条款同时满足。

`tasks.md` 5.3 的这一句已就地改写为白名单口径，不留两种说法并存。

**D2 · `cost-panel` / `session-notification` 各删一条负向断言（成立）**

两条都是紧邻白名单等式的重言（注册面 / 注入面已被 `toEqual([单槽])` 锁死），删掉不降低守护面；两条都在回执里逐条注明「由上条等式覆盖」，没有整段删空。

**D3 · `open-design` 的 `spec` 替身改恒 `undefined`（成立）**

原替身只在旧槽名上返回 `{kind:'list'}` 来模拟「旧槽已声明」。切槽后注册器不应读 `spec`，返回值不参与判据；判据是 `specReads === []`，替身恒返回 `undefined` 后任何探测都会被抓到——覆盖面没缩小。

**D4 · `R-1-CL-SLOT-1` 正文覆盖 tests（整改已落）**

条款正文：「注册点、镜像文件与**测试**一律 import 引用该常量，包内不得出现槽名字面量」；机械判据 `check-repo.mjs:3014` 只扫各包 `src/client/**`，所以 tests 的违规不会变红，只能靠人盯。本轮整改把新引入的 `'conversation.session.header.utilities'` 换成常量，并**顺带**把同文件 16 处既有字面量（`utilities` × 6 / `actions` × 10）一并换常量、把 session-notification 里既有的 `'settings.plugin.item'` 换成 `SETTINGS_PLUGIN_ITEM_SLOT`。值逐字相同、纯替换，行为等价——这是把「0 行」做实，不是扩大作业面。

## 遗留

- 五包 `src` 内 `'conversation.input.'` 前缀写法保留（`startsWith` 前缀匹配，不是完整槽名，条款判据不命中）。
- 全仓 `packages/**` 与包 README 的全量零命中判据归 11.2；ui-plus `badge.module.css` 注释归 9.3。
- 至此 5 组（5.1 / 5.2 / 5.3）全部收口，共享包与五包均为绿；ui-plus / prompt-hub tests 仍在 6.1 / 6.2 手里。
