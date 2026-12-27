---
STATUS: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/verify-4.1.md
---

# 评审回执 · 任务 4.1 第 3 轮（第 2 轮整改后复评）

> 评审基准：`d7ac3d8b`（HEAD）+ 工作区改动（`scripts/check-repo.mjs` +533 / `inventory.md` 24 行）。
> 本轮只核整改面与回归；第 1、2 轮已确认无问题的部分按原结论保留，不重新计费。
> 结论全部来自本人自跑：改真实文件 → 跑段 → 抄编号与 RC → `git checkout -- <路径>`/`rm` 恢复 → 复跑。

## 结论

**APPROVED。** 第 2 轮的唯一阻塞项（RT-13 的 `.ts` 放行按「文本提及」判定）已按 `parseImports()` 落到真正的导入说明符上：注释、普通字符串提及不再放行（实测 RC=1），真实 import 才放行（RC=0），且放行只免「后缀 `.mjs`」、kebab 命名面照判（`scripts/lib/Evil.ts` 被 import 时只报命名、后缀零命中）。三处措辞（`verify-4.1.md` §1 / §4 CONCERN-5、`inventory.md` RT-13 差异列）与代码口径一致。10 条验收命令全 RC=0，`SEGMENTS` 19 段，边界仍 WITHIN，工作区只剩两处改动与三份回执。剩余两点为非阻塞建议。

- `- VERDICT:` APPROVED
- `- TASK:` 4.1
- `- MECHANICAL_RESULTS:`
  - Tests: N/A（改动面只有 `scripts/`，仓内无测试引用 `check-repo.mjs`；替代表征 = 门禁命令）
  - Gates（本人自跑，第 3 轮）：`package-json` / `config` / `root` / `scripts` / `halves` / `artifacts` / 全段（19 段）= 0；`pnpm check:standards` = 0；`pnpm lint` = 0；`pnpm fmt:check` = 0（741 文件）
  - TBD/TODO grep: CLEAN ｜ Secrets grep: CLEAN ｜ Static checks: PASS
  - Boundary: WITHIN（仍只动 `scripts/check-repo.mjs` + `inventory.md`；`tasks.md`、条款正文、其它段零改动）
  - Boundary audit: CLEAN（本轮未新增取面/依赖；`artifacts` 仍走 `listTrackableFiles()`）
  - RED phase: VERIFIED（本人本轮复做 9 例，含注释/字符串/真实 import/动态 `import()`/`import type`/内部段伪装/kebab 面，全部读数与预期一致）
- `- FINDINGS:` S1、S2（均非阻塞）
- `- REMEDIATION:` 无（非阻塞建议见下，可在 4.2 或收口时顺手做）
- `- SUMMARY:` 导入说明符判定取代文本提及判定，放行面收窄到「只免后缀」，回归全绿。

## 第 2 轮整改项复核（本人读数，不采信自述）

| 注入 / 观测 | 预期 | 实测 |
| --- | --- | --- |
| `scripts/lib/evil.ts`（无引用） | 红 | RC=1，`…R-1-CM-RT-13: 脚本文件后缀必须是 .mjs` |
| 同一文件 + 包配置**注释**提及 `scripts/lib/evil.ts` | 红 | RC=1，同一条后缀消息（第 2 轮的静默放行已消除） |
| 同一文件 + 包配置**字符串字面量**提及 | 红 | RC=1，同上 |
| 同一文件 + 包配置真实静态 `import` | 绿 | RC=0 |
| 同一文件 + 动态 `import('../../scripts/lib/evil.ts')` | 绿（属导入） | RC=0 |
| 同一文件 + `import type` | 绿（属导入） | RC=0 |
| `scripts/lib/Evil.ts` + 真实 import | 只报命名 | RC=1，仅 `脚本文件名必须是 kebab-case`，后缀命中 0 |
| 恢复后 | 绿 | RC=0；`git status --porcelain` 只剩 `check-repo.mjs` / `inventory.md` 与三份回执 |

三处措辞抽查：`verify-4.1.md:24` 写「以**导入说明符** import … 放行集由 `parseImports()` 解析的导入语句得出，注释与普通字符串里的同一路径不构成导入」；§4 CONCERN-5 同口径；`inventory.md:101` 同口径并写明「只免后缀 `.mjs` 一项，kebab 命名照判」。与 `scripts/check-repo.mjs:1257-1283` 的实现逐字对应。

## 发现明细（非阻塞）

### S1（Suggestion）说明符只按尾段匹配，可用「内部段伪装」放行不对应的文件

- 实测：配置写 `import { v } from '../../vendor/scripts/lib/evil.ts'`（解析后指向包外的 `vendor/…`，不是仓根 `scripts/lib/`），`scripts/lib/evil.ts` 仍被放行 → `scripts` 段 RC=0。
- 现由 `:1265` 的 `/(?:^|\/)scripts\/lib\/([^/]+\.ts)$/` 只比说明符尾段，未 resolve 成绝对路径。
- 影响有限：那条 import 本身解析不到模块，`tsdown` / `vitest` 加载配置时会直接失败，属自曝而非静默夹带；但门禁不该依赖下游报错。收口时一行可硬化：`resolve(join(REPO_ROOT,'packages',pkg.dir), specifier) === join(REPO_ROOT,'scripts/lib',name)` 才计入放行集。
- 不建议为此重开本票。

### S2（FYI）`KEBAB_STEM` 比原 `KEBAB` 宽一档

`:1243` 的 `KEBAB_STEM` 允许点分段（`tsdown.base` 因此合规），于是 `foo.bar.mjs` 由「不合规」变「合规」。这是给两处工厂命名让路的必然放宽，已由差异列「kebab 命名照判」覆盖其意图；若日后要严格到「只允许一个点（`.mjs`）」，把点段允许限制在后缀放行文件上即可，不必改回 `KEBAB`。

## 回归

- 第 1 轮 F1（RT-3 目标）、F2（RT-13 后缀）、F3（RT-1 major）、F4（`artifacts` 取面）、F6（§1 失实行）均保持已修状态，本轮未改动。
- 第 1 轮 F5（RT-8 inject⇄dev、RT-10 `SKILL.md`、RT-11 `design/`、RT-6 build 面四条登记偏离）与 F6（`docs/门禁规范.md` §1 RT 行过期，C7 面）结论不变：登记成立，由 6.5 收口逐条裁决。
- 报告行契约：本轮命中行均符合 `<文件>[:<行>]: <条款编号>: <消息>`，消息不重复编号与文件名。
