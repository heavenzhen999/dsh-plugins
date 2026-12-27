---
STATUS: READY_FOR_REVIEW
TASK: 2.5
RC: 0
EVIDENCE: logs/task-2-5.log, logs/task-2-5-rev.log, docs/standards/1-common-规则集承载.md
---

## 变更摘要

- 只改一份文件：`docs/standards/1-common-规则集承载.md`，14 行（+14/−14）：三条负例复验行（RS-2 / RS-3 / RS-4）+ 四规则理由列（`no-control-regex`、`no-irregular-whitespace`、`unicorn/no-useless-spread`、`typescript/no-this-alias`）+ 两处移除条件数字（`第三处`→`第二处`、`17 处`→`30 处`）+ 五项 `ignorePatterns` 理由列。就地改写，未加新列、未加新段。
- `.oxlintrc.json`、`scripts/oxlint-plugin-dsh/index.mjs`、规则源码、`scripts/check-standards.mjs` 全程只做临时注入，`cp /tmp` 备份还原，每次 `cmp` 逐字节一致；`git diff --quiet -- .oxlintrc.json` 干净。未用 `git checkout --`。
- 三条条款的负例复验现为单行 `已复核——2026-11-29：<消息段>`，无「期望」、无「未复核」、无注入配方；该文件 `未复核` 计数 0。三段消息均已用脚本逐字回对 `logs/task-2-5.log`（3/3 OK）。
- 反查改出四处**原文与事实不符**（2.3 的 F-1 / F-4 同族）：`media-url.ts` 已不在 HEAD（控制字符正则现只 1 处）；`no-irregular-whitespace` 的「`locales.ts` 注释」「模板字面量」两处指认错（实为 `badge/contracts.ts:92`/`:111` 与普通字符串字面量）；`no-useless-spread` 的 17 处实为 30 处且 3 处不是 for-of；`**/lib/**` 与 `**/*.d.ts` 的「产物侧同源已判」实为「产物侧根本没进扫描面（`.gitignore` 挡住）」。
- `pnpm check:all` 9 项全绿、RC=0，运行时间晚于最后一次文档改动。

## 三类注入（真实输出摘要，逐字取自日志）

| 注入 | 改哪 | 输出（去行首前缀） | RC | 恢复后 |
| --- | --- | --- | --- | --- |
| RS-2 | `.oxlintrc.json` 加 `"no-empty": "error"`（未登记） | `R-1-CM-RS-2: 规则 no-empty 已启用，但三张登记表未登记` | 1 | RC=0、零命中，`CMP_OK` |
| RS-3（A） | `.oxlintrc.json` 的 override 把 `no-var` 改 `off` | `R-1-CM-RS-3: 规则 no-var 的静音（overrides 面 off）未在静音账登记`（同注入另命中一条 RS-2 状态不一致） | 1 | RC=0、零命中，`CMP_OK` |
| RS-3（B，判别力隔离） | 只删静音账里 `no-control-regex` 一行 | `R-1-CM-RS-3: 规则 no-control-regex 的静音（rules 面 off）未在静音账登记`（**只有 1 条**） | 1 | RC=0、零命中，`CMP_OK registry.md` |
| RS-4 | 规则源码去掉 `dsh/no-any` 消息里的 `（R-1-CM-TYPE-1）` | `R-1-CM-RS-4: 本地规则「dsh/no-any」的消息未带条款编号`（`index.mjs:137`） | 1 | RC=0、零命中，`CMP_OK` |

两条判据（编号出现在输出 / 退出码 1）四例全中；每次恢复后复跑 `pnpm check:standards` 零命中、RC=0。

## 九项反查表

命中数按命令分开记；`check:repo` 不读 `.oxlintrc.json`（其文件遍历自带跳过 `lib`/`coverage`/`node_modules`），故九项的 `check:repo` 均与基线同为 0 命中，不随注入变化。

| 静音项 | 移除后 lint 命中 | check:repo 命中 | 逐条定性 | 理由列改写后的要点 |
| --- | --- | --- | --- | --- |
| `**/node_modules/**` | 0（RC=0） | 0 | 无命中 | pnpm 布局：包内只有 `.bin`、`.vite` 与 216 个指回 `.pnpm` store 的符号链接，实体依赖不在包内，oxlint 不跟随符号链接（直接以该目录为目标报 No files found）；该静音项与 `.gitignore` 的 `node_modules/` 重叠 |
| `**/lib/**` | 1（RC=1） | 0 | 1 处**有意放行**（`scripts/lib/plan-coordinate.mjs:10`，`R-1-CM-DOC-2`，坐标形态真源）；产物侧 0 命中 | 两类分开写：① 各包 `lib/` 319 个产物 0 命中**不是**「同源已判」，而是 `.gitignore` 的 `lib/` 让 oxlint 遍历跳过（对照探针：同文件放进非 gitignore 目录判 34 条、单文件显式目标报 34 条噪声）；② `scripts/lib/**` 8 个手写源码被 `!scripts/lib/` 负向放行、确实进判面，1 处命中是有意放行，且该面无替代判定 |
| `**/coverage/**` | 0 | 0 | 无命中 | 本 worktree 内 0 个 coverage 目录；`coverage/` 亦在 `.gitignore`；该静音项是产物生成后的兜底 |
| `docs/**` | 0 | 0 | 无命中 | `docs/` 下 0 个 `.js`/`.ts`/`.mjs`，直接以 `docs` 为目标也报 No files found；且 lint 目标只有 `packages`/`scripts`；`docs/` 的真实判面是 `check-repo.mjs` 的 `coordinates` 段（仅 `docs/limits/**`） |
| `**/*.d.ts` | 10（RC=1） | 0 | 10 处**全部有意放行**（10 个 `contracts/css-modules.d.ts`，8 个在 `:8:3`、2 个在 `:12:3`，`dsh(no-default-export)`/`R-1-CM-TYPE-8`）；产物侧 292 个 0 命中 | 两类分开写：① 产物侧 0 命中同样是被 `.gitignore` 挡住（同时移出 `**/lib/**` 的合并探针共 11 命中：10 个手写垫片 + 1 条 `scripts/lib/plan-coordinate.mjs:10`，后者因 `**/lib/**` 一并移出才进判面，`packages/*/lib/` 下 292 个产物无一条）；② 手写垫片 10 处是有意放行，缺垫片 `typecheck` 在 `import css` 处报找不到模块 |
| `no-control-regex` `off`→`error` | 1 | 0 | 1 处**有意放行**（`manager.ts:91` 用字符类范围刻意检测 git ref 名的控制字符与保留符号） | 原文「两处用法」不成立：`media-url.ts` 在 HEAD 已不存在（`git ls-files` 无此路径），改为「现全仓一处用法」并写清命中数 |
| `no-irregular-whitespace` `warn`+`skip*` | 升 `error` 保选项 0；只关 `skipStrings` 6；只关 `skipComments` 1 | 0 | 代码面 7 处**全部有意放行**（6 处测试字符串字面量 + 1 处 `badge/contracts.ts:111` 注释） | 三探针分摊写清：`warn` 档本身不遮任何项，`skipStrings` 挡 6 处、`skipComments` 挡 1 处、`skipTemplates` 当前 0 对象；另 6 行同字面量在 `.md`/`.css`（口径：不含 spec 回执 `task-back/**`；不在 oxlint 判定面，本规则不判），原文的「本仓 7 处」改为「判定面内 7 处」；原文的 `locales.ts` 指认改为 `badge/contracts.ts:92` 的 `EFFORT_PREFIX`（转义写法，不构成命中） |
| `unicorn/no-useless-spread` `off`→`error` | 30（`src` 6 / `tests` 24） | 0 | 29 处**有意放行** + 1 处**真违规**（`settings-register.spec.tsx:365` 的 `[...Object.values(KEY)]` 冗余，无行为影响） | 17 处改 30 处；三类分开写：27 处 for-of（23 快照 + 4 NodeList）、1 处 `readonly` 常量 `.sort()` 拷贝（需要）、1 处 `Set`→数组（规则误报）、1 处真违规 |
| `typescript/no-this-alias` `warn`+`allowedNames` | 升 `error` 保白名单 0；去白名单 1 | 0 | 1 处**有意放行**（`sounds.spec.ts:69` 的 mock 音频类外露实例） | 白名单挡的就是这一处；其余 `this` 别名零命中 |

完整逐条清单（30 条 spread、10 条 `.d.ts`、探针原文）在 `logs/task-2-5-rev.log`。

## CONCERNS（交你裁定，本卡未动手）

- **C-1 · RS-4 原文的注入配方与判据面错位**：原文写「注入 `.oxlintrc.json`：新增一条规则而不挂条款」，实测该注入报的是 `R-1-CM-RS-2`（「规则 no-empty 已启用，但三张登记表未登记」），不是 RS-4——「新增规则必须登记进组」由 S6/RS-2 判，「消息必须带条款编号」才由 S5/RS-4 判。本卡按实际判据面（规则源码的 `messages`）取证并回填，与任务卡「RS-4 的注入面在规则源码」一致；若条款措辞也要对齐，属 6.x 条款面，本卡不改 `check-standards.mjs`。
- **C-2 · 本文件 `**判定方式**` 仍无首句且有「期望零违规」**：RS-1/RS-2/RS-3/RS-4 的判定方式首句缺失（RS-5 已有），句尾「期望零违规」四处在。二者属各条「加首句」任务与 6.5 的面，本卡按任务卡只回填负例复验行，未越界改判定方式。若收口口径要求本文件「期望」字样归零，需与首句任务同批处理（RS-5 的同一句也会被扫到）。
- **C-3 · RS-1 / RS-5 的已复核单行在本 spec 的 `logs/` 内无命令输出**：`logs/` 下只有 `task-2-4-*` 与本次 `task-2-5-*`，任务 1.5 与 2.2 未留 log。本卡只对本卡负责的三行做了逐字回对校验（3/3 OK），未重跑 RS-1 / RS-5 的注入。
- **C-4 · 反查出 1 处真违规**：`packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx:365` 的 `[...Object.values(KEY)]` 的 spread 冗余。规则仍为 `off`，是否记 `docs/todo/` 或随 6.3 收口由你定；本卡边界不含代码改动。
- **C-5 · 四项静音与 `.gitignore` 重叠**：`**/node_modules/**`、`**/lib/**`、`**/coverage/**` 当前与 `.gitignore` 是两份兜底，单独移除任一项都 0 新增命中（`**/lib/**` 的 1 处属手写源码侧，与产物无关）。收窄或删除属 `.oxlintrc.json` 持久内容改动（C5 只读），本卡只记录。
- **C-6 · RS-3 单行给了两段消息**：一段来自 `.oxlintrc.json` 注入（同时触发 RS-2）、一段来自只删静音账行（RS-3 独立命中）。两段都是实测原文；保留两段是为了同时说明「配置侧改 off」与「账侧删行」两个方向都能被 RS-3 判到，若你要求单段，删第二段即可（判别力证据仍在 `logs/task-2-5-rev.log`）。

## 证据明细

- `logs/task-2-5.log`（192 行）：基线三点、三类注入原文与 RC、每次恢复的 `cmp` 结果与 md5、恢复完整性总核、文档改后三命令复跑、第 1 轮整改后复跑（第 8 / 9 / 11 条）。
- `logs/task-2-5-rev.log`（352 行）：九项反查逐项原文（lint/repo 的 RC 与命中行首尾）、两类对象的分别计数、gitignore 对照探针、单文件 34 条噪声的规则分布、30 条 spread 的逐条定性、三探针分摊。
- 改动文件：`docs/standards/1-common-规则集承载.md`（`git status --porcelain` 中属本卡的 `M` 只此一处；`git diff --stat` 对本文件 = 1 file changed, 14 insertions(+), 14 deletions(-)。同屏另有 `tasks.md` 的 `M`，来自承接票登记，非本卡改动）。
- `pnpm check:all` → 9 项（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）全 `ok`，`check:all 通过（9 项）`，RC=0。共跑五次：第 6 条（15:13:36，FINAL_RC=0）、第 7 条（15:15:28，FINAL2_RC=0）、第 8 条（15:30:51，FINAL3_RC=0，在两处数字改写之后）、第 9 条（15:32:49，FINAL4_RC=0，在回执证据行同步之后）、第 11 条（15:35:46，FINAL5_RC=0，在 S-3 计数口径落定之后）；第 10 条为 `fmt:check` 与 `check:standards` 的单项复核，不重复计；`pnpm check:standards` 亦在第 8 条内单独复跑，RC=0（19 个族登记 / 143 条条款 / 20 条规则登记 / 20 条启用）。

第 1 轮整改：S-1 / S-2 两处数字；S-3 计数口径：排除 `task-back/**`

STATUS: READY_FOR_REVIEW
