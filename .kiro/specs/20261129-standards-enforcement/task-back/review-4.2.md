---
STATUS: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: task-back/review-4.2.md
---

# 评审回执 · 任务 4.2（工程基线族 15 条文案与注入复核）

> 评审基准：`50017e04`（HEAD）+ 工作区改动（`docs/standards/1-common-工程基线.md` 30 行、`inventory.md` 6 行）。
> 结论全部来自本人自跑：改真实文件 → 跑段 / `pnpm fmt:check` → 比对该条「负例复验」的消息段 → `git checkout --` 恢复 → 复跑零命中。
> 实现者的 `impl-4.2.md` / `verify-4.2.md` 只作上下文，未作为正确性证据引用。

## 结论

**APPROVED。**

15 条条款的负例我全部重做（不是抽查 4 条），17 个消息段全部在注入输出里逐字命中；注入期 RC=1、恢复后 RC=0 且零残留；三条文案面的改动与「删首句后逐字节等于原文」成立；边界内无越界（判据实现零改动、`tasks.md` 零改动）。

## 机械读数（本人自跑）

| 检查 | 结果 |
| --- | --- |
| `node scripts/check-repo.mjs package-json / config / root / scripts / halves / artifacts` | 6 段全 RC=0，零命中（每段「扫描 1 段 / 10 包」） |
| `pnpm check:standards` | RC=0，`19 个族登记、143 条条款、20 条规则登记` |
| `pnpm lint` | RC=0，`oxlint … --deny-warnings packages scripts` 零告警 |
| `pnpm check:all` | RC=0，`check:all 通过（9 项）`，`check:repo` 19 段、`check:gate` 9 步、`check:git` 取 `50017e04` |
| `grep -c '未复核' docs/standards/1-common-工程基线.md` | `0` |
| `grep -c '立据核查'`（同文件） | `0`（本族机械判据本无该段，删 0 处成立） |
| `grep -c '人工注入'`（同文件） | `0`，无旧形态残留 |
| 占位标记（diff 的 `+` 行 `TBD/TODO/FIXME/HACK/XXX`） | 0 处 |
| 密钥模式（改动文件） | 0 处（纯文档） |
| 边界 | WITHIN：仅 `docs/standards/1-common-工程基线.md` + `inventory.md`，外加两份 task-back 回执；`scripts/check-repo.mjs`、`tasks.md` 零改动 |
| RED 证据 | VERIFIED（见下节，15/15 由本人重放） |

## 逐条注入重放（本人 15/15，非抽查）

注入对象一律真实文件（`packages/dsh-open-in-editor` 的 `package.json` / `tsconfig.json` / `tsconfig.build.json` / `tsdown.config.ts` / `vitest.config.ts` / `src/index.ts`、仓库根 `notes.txt`、`scripts/MyScript.mjs`、`src/behaviors/tmp-version-probe.ts`）；恢复一律 `git checkout --` 与 `rm`。逐例读数：

| 条款 | 注入 | 报出编号 | 注入 RC | 恢复后 RC / 残留 |
| --- | --- | --- | --- | --- |
| RT-1 | `engines.node → ^20.0.0` | `R-1-CM-RT-1` | 1 | 0 / 0 |
| RT-2 | `exports` 增 `./extra` | `R-1-CM-RT-2` | 1 | 0 / 0 |
| RT-3 | `extends → ../../tsconfig.other.json` | `R-1-CM-RT-3` | 1 | 0 / 0 |
| RT-4 | `tsdown.config.ts` 自写 config | `R-1-CM-RT-4` | 1 | 0 / 0 |
| RT-5 | `vitest.config.ts` 自写 `defineConfig` | `R-1-CM-RT-5` | 1 | 0 / 0 |
| RT-6 | 包内 `verbatimModuleSyntax` | `R-1-CM-RT-6` | 1 | 0 / 0 |
| RT-7 | `version → 0.12.1` | `R-2-CM-DEP-2` ×3 | 1 | 0 / 0 |
| RT-8 | `dsh.engines.dsh → >=0.2.0` | `R-1-CM-RT-8` | 1 | 0 / 0 |
| RT-9 | `dependencies` 增平台包 | `R-1-CM-RT-9` | 1 | 0 / 0 |
| RT-10 | `files` 增 `src` | `R-1-CM-RT-10` | 1 | 0 / 0 |
| RT-11 | 根建 `notes.txt` | `R-1-CM-RT-11` | 1 | 0 / 0 |
| RT-12 | `outDir → dist/types` | `R-1-CM-RT-12` | 1 | 0 / 0 |
| RT-13 | 建 `scripts/MyScript.mjs` | `R-1-CM-RT-13` | 1 | 0 / 0 |
| RT-14 | `behaviors/` 下导出版本常量 | `R-1-CM-RT-14` | 1 | 0 / 0 |
| RT-15 | `src/index.ts` 追加未格式化行 | oxfmt 正文（无编号） | 1 | 0 / 0（`All matched files use the correct format.`） |

每例恢复后 `git status --porcelain -- packages` 均为空；全部 15 例跑完后工作区回到评审前状态（`inventory.md` + 标准文件两处改动 + 两份回执）。

## 消息段逐字回查（17/17，本人重算）

- 段数口径核实：15 条负例行里，RT-7 一条占 3 段（`src/version.ts` / `README.md` / `docs/limits/open-in-editor.md` 三处 lockstep 点位各报一条），其余 14 条各 1 段 → **14 + 3 = 17**。实现者「17 个消息段」不是数错，差额来源是 RT-7。
- 比对方式：从标准文件里按条款逐行取出「负例复验」的消息段，与本人注入运行的输出做子串精确匹配（不归一、不重排）。
- 结果：**17/17 逐字命中**，含 RT-15 的 `Format issues found in above 1 files. Run without \`--check\` to fix.`。

## 文案面复核（三处改动互不牵连，design C6）

- 首句：15 条 `**判定方式**` 的 `-`/`+` 行各 15 条；脚本剥离 `**判定方式**：机械判定。` 前缀后与 HEAD 同位置行**逐字节相等** → PASS（15/15）。其余文字零变化。
- 负例复验：15 行全部为 `已复核——2026-12-01：<消息段>`（日期与本次实际执行日一致），无注入配方文字，无 `上轮回执` 旧形态。
- 立据核查：本族 `grep -c` 为 0，删 0 处。
- 改动行总数 30 条（`-` 30 / `+` 30），即「15 首句 + 15 负例复验」，无第三类改动。

## 发现明细（非阻塞）

1. **RT-8 只声明了一半，声明方式诚实**（FYI，符合 `门禁规范.md` §2 的「按未复核计」边界）：负例只落已建的 `dsh.engines.dsh` 下限一半，`client.inject` ⇄ `devDependencies` 集合一致仍无判据；负例行与 `inventory.md` 差异列都只声称这一半，没有「覆盖条款全文」的不实陈述。注入实测报 `R-1-CM-RT-8`、消息段逐字命中。
2. **RT-4 同理**（FYI）：负例只落「自写完整 config」的工厂判据；纯 Node 侧分档仓内确无对象（9 个插件包全有 `dsh.client`，唯一无 `dsh.client` 的 `dsh-plugin-shared` 按 RT-2 另档处理），`inventory.md` 差异列已如实登记。
3. **RT-15 消息段无「标签 + 冒号」**（Suggestion，归维护层）：`规范维护.md` §1.4-4 把 `oxfmt` 输出列为工具原生载体、要求「标签 + 冒号 + 正文」，而 `oxfmt --check` 实际输出没有标签也没有条码。实现者按工具正文逐字抄、不补造标签，并在 `inventory.md` RT-15 差异列与回执 CONCERNS 登记，处置方向正确；§1.4 对该载体的口径缺口应在维护层（C7 / 收口波次）收敛，不在本票驳回。
4. **RT-7 条款正文仍写「无 `R-1-CM-RT-7` 报错」**（Suggestion，4.1 遗留登记态）：注入实测该条判据报出的编号是 `R-2-CM-DEP-2`（与 `inventory.md` RT-7 差异列「判据与 `R-2-CM-DEP-2` 共用实现」一致），但条款判定方式里的编号没同步，读者按 `R-1-CM-RT-7` 搜不到命中。本票 `_Boundary:_` 为「C3 复核，不改判据集合」，改条款编号涉及判据归属，留给维护层 / 收口波次一并裁决，不构成本票阻断。
5. **回执缺 `pnpm check:all` 一行读数**（Suggestion）：需求 5.3 要求复核结束时 `pnpm check:all` RC=0 且零命中，两份回执的验收读数只列了 8 条单段命令。本人补跑：RC=0、`check:all 通过（9 项）`，事实成立，仅证据面缺这一行；后续同族任务建议把 `check:all` 写进回执读数表。

## 回归

- 本人 15 例注入 + 15 例复跑 + 6 段基线 + `check:standards` + `lint` + `check:all` 全部 RC=0 或按预期 RC=1，无残余红。
- 评审结束时工作区与评审前一致：`M inventory.md`、`M docs/standards/1-common-工程基线.md`、两份未跟踪回执；`packages/`、`scripts/`、`tasks.md` 无改动。
