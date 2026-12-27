STATUS: DONE / RECHECK: 7 / RC: 0

# recheck-7 · 波次 2 收口复检（3.1 / 3.2 的 17 条单方向复核 + 误报回归）

复检基准：HEAD `c061b01f`（P0-1 落地、P1 登记面清理之后的第一次复检）。
立场：不采信任何回执的自述，全部读数由本轮在这份 worktree 内自跑得出。
注入脚本 `/tmp/verify3.mjs`（不入仓），完整输出 `logs/task-3-rereview.log`。

**结论：PASS（42 例全通过）。** 17 条条款共 33 个注入例逐条 RC 0→1 且抄下当次消息段；9 例误报回归按预期
（合法形态 5 例零命中、违规形态 4 例红且消息对得上）；每例还原后复跑同一条命令 RC=0，工作区逐字节回到原样。

---

## 0 环境、基线与被推翻的旧结论

- worktree：`.dsh/worktree/worktree/auto-cc3168e4`；`node v24.22.2`；`node_modules` 就位。
- 五条基线（开工前各跑一次，全部 RC=0）：`oxlint`（`pnpm lint` 同款参数）、`pnpm typecheck`、
  `node scripts/check-repo.mjs imports`、`node scripts/check-repo.mjs config`、`node scripts/check-git.mjs`。
- 本轮取代的两份旧结论：`review-3.md`（BLOCKED，五例误报）与 `recheck-6.md`（BLOCKED，P0-1 误报）。
  两者针对的判定面**已整体退役或改写**——`R-1-HS-CFG-2` 不再读设置卡写入点，改读 `behaviors/config.ts`
  的声明分片（`1961cf24`）。旧结论保留原文作追溯刻度，不再承担判定力。

## 1 17 条条款的单方向复核（33 例）

手法：改真实仓库文件（锚点断言「恰好命中 1 次」才动手）→ 跑该条判据 → 抄当次输出 →
逐字节还原 → 复跑同一命令断言 RC=0。Git 类改真实 git 状态（空提交 / `core.hooksPath` / 钩子文件 /
`prepare`），还原后断言 HEAD 与配置回到原值。消息段不含行首前缀与位置列（`规范维护.md` §1.4-4）。

| 例 | 条款 | 注入点 | 命令 | RC | 当次消息段（逐字，去文件前缀与位置列） |
| --- | --- | --- | --- | --- | --- |
| `TYPE-1` | R-1-CM-TYPE-1 | `dsh-plugin-shared/src/host/i18n/text.ts` 追加 `export function probeAny(value: any): any` | `lint` | 1 | 禁止使用 any 类型，改用 unknown 并收窄（R-1-CM-TYPE-1） [Error/dsh(no-any)] ／ 禁止使用 any 类型，改用 unknown 并收窄（R-1-CM-TYPE-1） [Error/dsh(no-any)] |
| `TYPE-2` | R-1-CM-TYPE-2 | 同文件追加 `export const probeNever = (value: unknown): unknown => value as never` | `lint` | 1 | 禁止 as never 断言，改用具名类型收窄（R-1-CM-TYPE-2） [Error/dsh(no-as-never)] |
| `TYPE-3` | R-1-CM-TYPE-3 | `dsh-ui-plus/src/client/index.ts:32` 的 `import type { … } from './badge/contracts.ts'` 改值导入 | `typecheck` | 2 | src/client/index.ts: error TS1484: 'ModelCatalogReader' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled. ／ src/client/index.ts: error TS1484: 'ModelProviderGroupLike' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled. ／ src/client/index.ts: error TS1484: 'SessionHeaderActionsPropsLike' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled. |
| `TYPE-4a` | R-1-CM-TYPE-4 | `dsh-prompt-hub/src/index.ts` 追加 `import type { fmt } from '../../dsh-plugin-shared/src/host/text'`（缺扩展名） | `imports` | 1 | R-1-CM-TYPE-4: 相对导入必须带扩展名（TS 源码用 .ts/.tsx）：../../dsh-plugin-shared/src/host/text |
| `TYPE-4b` | R-1-CM-TYPE-4 | 同文件追加同源的 `.js` 后缀导入 | `imports` | 1 | R-1-CM-TYPE-4: 相对导入不得用 .js 后缀：../../dsh-plugin-shared/src/host/text.js |
| `TYPE-5` | R-1-CM-TYPE-5 | 同文件追加 `import type { ToolUnit } from '@heavenzhen999/dsh-cost-panel/src/tools/index.ts'` | `imports` | 1 | R-1-CM-TYPE-5: 插件包之间不得互相依赖：@heavenzhen999/dsh-cost-panel/src/tools/index.ts |
| `TYPE-6` | R-1-CM-TYPE-6 | `dsh-prompt-hub/src/client/index.ts` 追加 `import type { PromptService } from '../behaviors/prompt-service.ts'` | `imports` | 1 | R-1-CM-TYPE-6: 浏览器侧面不得 import Node 侧面（../behaviors/prompt-service.ts） |
| `TYPE-7` | R-1-CM-TYPE-7 | 同文件追加值导入 `import { defineSettingsSlot } from '@deepseek-ai/dsh-client-ui-settings'` | `imports` | 1 | R-1-CM-TYPE-7: 平台包只允许 import type：@deepseek-ai/dsh-client-ui-settings |
| `TYPE-8` | R-1-CM-TYPE-8 | `dsh-prompt-hub/src/index.ts` 追加 `export default function probeBadExport(): void {}` | `lint` | 1 | 禁止默认导出，改为具名导出（R-1-CM-TYPE-8） [Error/dsh(no-default-export)] |
| `TYPE-9` | R-1-CM-TYPE-9 | `text.ts` 追加 `var` / `==` / `debugger` / 未使用常量各一处 | `lint` | 1 | Variable 'probeUnusedConst' is declared but never used. Unused variables should start with a '_'. [Error/eslint(no-unused-vars)] ／ Unexpected var, use let or const instead. [Error/eslint(no-var)] ／ Expected === and instead saw == [Error/eslint(eqeqeq)] ／ `debugger` statement is not allowed [Error/eslint(no-debugger)] |
| `GIT-1a` | R-1-CM-GIT-1 | 空提交首行 `minor fix` | `git` | 1 | .git: R-1-CM-GIT-1: 提交首行不是 <type>(<scope>): <subject> 形态：minor fix |
| `GIT-1b` | R-1-CM-GIT-1 | 空提交首行 `feat(规范维护): probe chinese scope` | `git` | 1 | .git: R-1-CM-GIT-1: 提交首行不是 <type>(<scope>): <subject> 形态：feat(规范维护): probe chinese scope |
| `GIT-1c` | R-1-CM-GIT-1 | 空提交首行 `feature(repo): probe bad type` | `git` | 1 | .git: R-1-CM-GIT-1: 提交 type「feature」不在允许集内 |
| `GIT-2a` | R-1-CM-GIT-2 | `mv .githooks/pre-commit .githooks/pre-commit.probe-bak` | `git` | 1 | R-1-CM-GIT-2: 缺少该钩子 |
| `GIT-2b` | R-1-CM-GIT-2 | `git config core.hooksPath /tmp/nowhere` | `git` | 1 | R-1-CM-GIT-2: core.hooksPath 指向 /tmp/nowhere，应为 .githooks |
| `GIT-2c` | R-1-CM-GIT-2 | `git config --unset core.hooksPath` | `git` | 1 | R-1-CM-GIT-2: core.hooksPath 未装载（应为 .githooks） |
| `GIT-2d` | R-1-CM-GIT-2 | `package.json` 的 `prepare` 改 `echo no-hooks` | `git` | 1 | R-1-CM-GIT-2: `prepare` 脚本未装载钩子（缺 `git config core.hooksPath .githooks`） |
| `CFG-1①` | R-1-HS-CFG-1 | `dsh-figma-mcp/src/client/index.ts` 追加 `export const probeInlineSchema = z.object({})` | `config` | 1 | R-1-HS-CFG-1: 配置 schema 未落在 src/behaviors/config.ts（落点） |
| `CFG-1②` | R-1-HS-CFG-1 | `dsh-figma-mcp/src/shared/config.ts` 追加 `import type { Rule } from '@deepseek-ai/schemastery'` | `config` | 1 | R-1-HS-CFG-1: 出 @deepseek-ai/schemastery 的 import 语句（纯度） |
| `CFG-1③` | R-1-HS-CFG-1 | 同文件追加 `export * from './defaults.ts'` | `config` | 1 | R-1-HS-CFG-1: 仍转出 ./defaults.ts（转出残留） |
| `CFG-1④` | R-1-HS-CFG-1 | `dsh-figma-mcp/src/index.ts` 追加 `const probeInlineRoot = z.object({})` | `config` | 1 | R-1-HS-CFG-1: 模块根内联了配置 schema（内联） |
| `CFG-1⑤` | R-1-HS-CFG-1 | `src/index.ts` 的 `export { Config }` 改 `export { Config as ConfigProbeAlias }` | `config` | 1 | R-1-HS-CFG-1: `Config` 不得带 `as` 别名导出（导出形态） |
| `CFG-1⑥` | R-1-HS-CFG-1 | `src/index.ts` 的 `export { Config }` 注释掉并追加 `export * from './shared/config.ts'` | `config` | 1 | R-1-HS-CFG-1: 模块根以 `export *` 裸转出，不算 `Config` 原样再导出（导出形态） |
| `CFG-2①` | R-1-HS-CFG-2 | `dsh-git-worktree/src/behaviors/config.ts` 的 `showSessionBadge` 去 `.volatile()` | `config` | 1 | R-1-HS-CFG-2: 表单片 configForm 的字段 showSessionBadge 缺 `.volatile()`，宿主不把它投影进表单 |
| `CFG-2②` | R-1-HS-CFG-2 | 同文件 `configPlain` 的 `dirName` 加 `.volatile()` | `config` | 1 | R-1-HS-CFG-2: 配置片 configPlain 的字段 dirName 标了 `.volatile()`，进程内字段会被投影进设置表单 |
| `CFG-2③` | R-1-HS-CFG-2 | 同文件 `Config` 块在两次展开后追加内联键 `inlineProbe: z.string().volatile()` | `config` | 1 | R-1-HS-CFG-2: 声明块 Config 既展开片又写内联键 inlineProbe，两片的 volatile 面无法分辨 |
| `CFG-3①` | R-1-HS-CFG-3 | `dsh-cost-panel/src/index.ts` 追加 `const cfgSnapshotProbe = readConfigValues(cfg)` | `config` | 1 | R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取） |
| `CFG-3②` | R-1-HS-CFG-3 | 同文件追加 `const { refreshMs: probeRefreshMs } = readConfigValues(cfg)` | `config` | 1 | R-1-HS-CFG-3: `readConfigValues()` 的取值在模块层缓存（现值应逐次现取） |
| `CFG-3③` | R-1-HS-CFG-3 | 同文件追加函数内取整份快照并被 `setInterval` 闭包引用 | `config` | 1 | R-1-HS-CFG-3: `readConfigValues()` 的快照被常驻监听闭包复用（现值应逐次现取） |
| `CFG-4` | R-1-HS-CFG-4 | `dsh-figma-mcp/src/shared/config.ts` 的 `ENTRY_ID` 改 `heavenzhen999-dsh-figma-bridge` | `config` | 1 | R-1-HS-CFG-4: 命名空间「heavenzhen999-dsh-figma-bridge」与 patch 条目 id「heavenzhen999-dsh-figma-mcp」不一致 |
| `CFG-5①` | R-1-HS-CFG-5 | `dsh-cost-panel/src/index.ts` 追加 `readConfigValues(cfg).refreshMs ?? 60000` | `config` | 1 | R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量 |
| `CFG-5②` | R-1-HS-CFG-5 | 同文件追加 `const cfFiveDefaultProbe = defaultConfig.refreshMs` | `config` | 1 | R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用（未流入 schema 解析） |
| `CFG-6` | R-1-HS-CFG-6 | 同文件追加函数内 `ctx.logger.info('probe', cfg.providers.deepseek.apiKey)` | `config` | 1 | R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口 |

**条款行核对**：33 个注入例对应的 17 条「负例复验」行逐段比对，**17/17 全部命中**（脚本按 §1.4-4 的三族抄法分族比对）：

| 条款 | 抄法类别 | 段数 | 比对方式 | 结果 |
| --- | --- | --- | --- | --- |
| `R-1-CM-TYPE-1` / `-2` / `-8` | 本地规则 | 1 / 1 / 1 | 消息正文与 `[Error/dsh(<规则>)]` 两段都在当次输出中 | 命中 |
| `R-1-CM-TYPE-9` | 工具原生（oxlint 内置） | 4 | 四条消息正文与四个 `[Error/eslint(<规则>)]` 标签都在 | 命中 |
| `R-1-CM-TYPE-3` | 工具原生（tsc） | 1 | `TS1484: <消息>` 逐字 | 命中 |
| `R-1-CM-TYPE-4` / `-5` / `-6` / `-7` | 自封装脚本 | 2 / 1 / 1 / 1 | `R-…: <消息>` 逐字 | 命中 |
| `R-1-CM-GIT-1` / `-2` | 自封装脚本 | 3 / 4 | 逐字 | 命中 |
| `R-1-HS-CFG-1` | 自封装脚本 | 6 | 六类各一条，逐字 | 命中 |
| `R-1-HS-CFG-2` / `-3` | 自封装脚本 | 3 / 3 | 逐字（P0-1 改写后的新消息） | 命中 |
| `R-1-HS-CFG-4` / `-5` / `-6` | 自封装脚本 | 1 / 2 / 1 | 逐字 | 命中 |

「本地规则」与「工具原生」两族的行是按 §1.4-4 定死的**重组抄法**（标签 + 冒号 + 正文），
工具实际把标签排在消息之后，故比对口径是「正文逐字 + 标签逐字」，两者都在即视为命中，不要求
在输出里出现拼接后的整串（这条差异是本轮才写清的，见 §4-3）。

## 2 误报回归（review-3 的 F1–F5 + recheck-6 的 P0-1 探针）

| 探针 | 条款 | 命令 | RC | 当次输出 |
| --- | --- | --- | --- | --- |
| FP-F1 进程级开关在配置片 | R-1-HS-CFG-2 | `config` | 0 | （零命中，合法形态通过） |
| FP-F1b 表单片布尔漏标（违规形态必须红） | R-1-HS-CFG-2 | `config` | 1 | R-1-HS-CFG-2: 表单片 configForm 的字段 probeFormFlag 缺 `.volatile()`，宿主不把它投影进表单 |
| FP-F1c 无片名块混标（违规形态必须红） | R-1-HS-CFG-2 | `config` | 1 | R-1-HS-CFG-2: 声明块 configMiddle 内混标：probeMixedA 带 `.volatile()`，probeMixedB 不带，volatile 面无从判定（按表单片 / 配置片拆开命名） |
| FP-F1d review-3 原注入形态（内联布尔） | R-1-HS-CFG-2 | `config` | 1 | R-1-HS-CFG-2: 声明块 Config 内混标：sleepAfterMinutes、birthday、soundEnabled、defaultWidth、visible 带 `.volatile()`，probeInternalSwitch 不带，volatile 面无从判定（按表单片 / 配置片拆开命名） |
| FP-F2 日志正文提字段名 | R-1-HS-CFG-6 | `config` | 0 | （零命中，合法形态通过） |
| FP-F3 函数内逐次现取 | R-1-HS-CFG-3 | `config` | 0 | （零命中，合法形态通过） |
| FP-F4 行尾注释提 defaultConfig | R-1-HS-CFG-5 | `config` | 0 | （零命中，合法形态通过） |
| FP-F5 prepare 带引号 | R-1-CM-GIT-2 | `git` | 0 | （零命中，合法形态通过） |
| FP-P0-1 与配置无关对象的 commit | R-1-HS-CFG-2 | `config` | 0 | （零命中，合法形态通过） |

四条说明（每条都是本轮实测，不是推断）：

1. **F1（进程级布尔开关被判「缺 `.volatile()`」）已消失**：同一形态放进「配置片」（`configPlain`）零命中——
   新条款允许进程级字段存在，只要它落在具名的配置片里。放进「表单片」才红，红的是表单片纯度。
2. **F2（日志正文提到字段名被判「凭据进日志」）已消失**：`ctx.logger.warn('apiKey 未配置，已降级为 auto 发现')`
   零命中；真取用值（`cfg.providers.deepseek.apiKey` 作实参）仍红。
3. **F3（函数内逐次现取被判「整份快照」）已消失**：函数体内 `const values = readConfigValues(cfg)` 后
   只在本次使用 → 零命中；模块层绑定、模块层解构、被常驻闭包复用三种形态各自命中。
4. **F4（行尾注释提及 `defaultConfig.refreshMs`）已消失、F5（`prepare` 带引号等价写法）已消失**：
   两者都是 review-3 曾判「误伤合法写法」的形态，现在零命中。
5. **P0-1 探针**：与配置无关的对象调用 `probeDraft.commit('dirName', …)` 零命中——判据已不读调用点，
   该误报类整体不存在（不是「补了一条排除」）。

## 3 还原纪律与收尾

- 每个编辑类用例：注入前存原文 → 跑 → 还原 → 断言文件 sha256 与原文一致（日志里逐例打印 `restored=true`）→
  复跑同一命令断言 RC=0（`baseline-after=0`）→ 断言期望消息段在复跑输出中**不**出现。
- Git 类用例：`GIT-1a/b/c` 用 `git commit --allow-empty --no-verify -m <坏消息>` 造坏提交，跑完
  `git reset --hard c061b01f`；`GIT-2b/c` 的 `core.hooksPath` 按原值 `.githooks` 回写；`GIT-2a` 的
  `pre-commit` 由 `mv` 移回。全部跑完后 `git rev-parse HEAD` 仍为 `c061b01f`。
- 收尾 `git status --porcelain`：只有本轮新增的回执与日志（未跟踪），源文件零残留、`git diff` 为空。

## 4 与历史结论的四处差异（必须记账）

1. **F1 的原注入形态仍会红，但红的原因换了。** 把 `probeInternalSwitch: z.boolean().default(false)` 直接内联进
   `Config`，现在报的是「声明块 Config 内混标：……（按表单片 / 配置片拆开命名）」——这是**结构约束**
   的提示，不是「这个字段必须标 volatile」的语义误判。新条款要求字段落在具名片里，未分片的块一旦混标就无从
   判定 volatile 面，报混标是条款原文的口径。
2. **未具名、也未摊进 `Config` 的字典字面量不在判定面。** `const configMiddle = { … }`（不 `...` 展开）不产生
   任何命中：它不影响 `Config` 的 volatile 面。一旦展开进 `Config` 立刻报「展开项不是具名片」。
   这是判定面「只读声明树、不追死代码」的有意取舍，不是漏判。
3. **「负例复验」行的三族抄法不同，核对比对方式要跟着分族**：本地规则与 oxlint 内置族是重组（标签 + 冒号 +
   正文），tsc 与自封装族是逐字。本轮把「逐字找到」操作化为「正文逐字 + 标签逐字都在」，不要求在输出里
   出现拼接后的整串。
4. **CFG-5① 的注入同时命中 CFG-3 的「整份快照」分支**（`readConfigValues(cfg).refreshMs` 的落点是属性访问）。
   两条都是真命中，不是抢报；条款行只登记了自己那条，不影响判别力。

## 5 本回执不覆盖的面

- 判据面比条款面窄的部分（CFG-5 组合入口、CFG-6 间接出境等）仍按 `docs/todo/20261026-规范落地差距.md`
  §12.2 登记，交波次 3 的 4.3 / 4.13 承接；本回执只回答「17 条的判别力与误报面」。
- 波次 3 起的 72 条不在本回执范围。本回执只解锁 4.x 的开工条件，不代替 4.x 的验收。
