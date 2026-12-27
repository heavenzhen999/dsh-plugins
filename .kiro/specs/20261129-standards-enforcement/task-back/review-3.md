STATUS: BLOCKED / REVIEW: 3 / RC: 0

# 波次 2 评审回执 · 任务 3.1（TYPE 9 条）/ 3.2（GIT 2 + HS-CFG 6 条）

> 评审基准：`6546702e`（HEAD），全部结论来自本人在该 worktree 内自跑的注入与门禁读数，不采信两份回执的自述。
> 注入方式一律「改真实仓库文件 → 跑该条判据命令 → 抄消息段 → `git checkout -- <文件>` → 复跑」；
> 收尾 `git status --porcelain` 只剩两份未跟踪回执，`git diff` 为空。

## 0 断点与结论

**断点：新增的 `checkHostConfigFace()`（`scripts/check-repo.mjs:382-673`）会误伤合法写法，且误伤面覆盖 CFG-2 / CFG-3 / CFG-5 / CFG-6 四个条款。** 已实测到的误伤：

| # | 合法写法（条款允许/要求） | 门禁给出的判定 |
| --- | --- | --- |
| F1 | 进程级内部开关，布尔、不进表单（条款原文「进程级常量（…内部开关）不得 volatile」） | `R-1-HS-CFG-2: 布尔字段 probeInternalSwitch 缺 .volatile()，不进设置表单` |
| F2 | 日志正文提到字段名、不含凭据值：`ctx.logger.warn('apiKey 未配置，已降级为 auto 发现')` | `R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` |
| F3 | 每次调用 `readConfigValues()` 现取、局部变量仅本次使用 | `R-1-HS-CFG-3: readConfigValues() 的结果绑定为整份快照（现值应逐次现取）` |
| F4 | 行尾注释提到 `defaultConfig.refreshMs`（代码未取用） | `R-1-HS-CFG-5: defaultConfig 被当作默认值直接取用（未流入 schema 解析）` |
| F5 | `prepare` 写成 `git config core.hooksPath ".githooks" \|\| true`（等价合法） | ``R-1-CM-GIT-2: prepare 脚本未装载钩子（缺 `git config core.hooksPath .githooks`）`` |

F2 最重：它拦住的是**条款要求的写法**（凭据只经 `configured/masked` 投影出门），而报出的结论（凭据进了日志）与事实相反。

**其余六项通过**：负例复验是真的（抽样 13 条逐字对得上）、登记面属实、形态合规、边界只有 1 处需登记、门禁自身 RC=0。
**最终判断：需整改（不接受）。**

---

## 1 单行负例复验是不是真的 —— 通过

抽 13 条（必含 CFG-2 / CFG-4 / GIT-1 / TYPE-3）注入真实违规复跑，条款里写的那句话与当次输出**逐字对得上**（含消息正文、冒号、括号与英文原句）。无一例是「把条款原文抄成消息」。

| 条款 | 注入点 | 命令 / RC | 当次输出（与条款行比对的结果） |
| --- | --- | --- | --- |
| CFG-1 | `dsh-figma-mcp/src/index.ts` 追加 `const probeInline = z.object({…})` | `check-repo config` / 1 | `R-1-HS-CFG-1: 模块根内联了配置 schema（内联）` ✅ 逐字 |
| CFG-2（布尔面） | `session-notification` 的 `eventRow.enabled` 去 `.volatile()` | 同上 / 1 | `R-1-HS-CFG-2: 布尔字段 enabled 缺 `.volatile()`，不进设置表单` ✅ |
| CFG-2（写入口） | `birthday` 去 `.volatile()` | 同上 / 1 | `R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单` ✅ |
| CFG-2（反向面） | `git-worktree` 的 `dirName` 加 `.volatile()` | 同上 / 1 | `R-1-HS-CFG-2: 字段 dirName 标了 `.volatile()` 却不在设置面消费（进程级常量不进表单）` ✅ |
| CFG-3 | `cost-panel/src/index.ts` 追加 `const probeSnapshot = readConfigValues(cfg)` | 同上 / 1 | `R-1-HS-CFG-3: readConfigValues() 的结果绑定为整份快照（现值应逐次现取）` ✅ |
| CFG-4 | `figma-mcp/src/client/i18n/index.ts:135` 字典键改 `heavenzhen999-dsh-figma-bridge` | 同上 / 1 | `R-1-HS-CFG-4: 命名空间「heavenzhen999-dsh-figma-bridge」与 patch 条目 id「heavenzhen999-dsh-figma-mcp」不一致` ✅ |
| CFG-5（回退值） | 追加 `readConfigValues(cfg).refreshMs ?? 60000` | 同上 / 1 | `R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量` ✅ |
| CFG-5（越界取用） | 追加 `const probeDefault = defaultConfig.refreshMs` | 同上 / 1 | ``R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用（未流入 schema 解析）`` ✅ |
| CFG-6 | 追加 `ctx.logger.info('probe', cfg.providers.deepseek.apiKey)` | 同上 / 1 | `R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` ✅ |
| GIT-1 | 空提交 `minor fix` / `feat(规范维护): …` / `feature(repo): …` | `pnpm check:git` / 1 | `R-1-CM-GIT-1: 提交首行不是 <type>(<scope>): <subject> 形态：minor fix`；同文案带 `feat(规范维护): probe chinese scope`；`R-1-CM-GIT-1: 提交 type「feature」不在允许集内` ✅ 三条全中，随后 `git reset --hard 6546702e` |
| GIT-2 | `git config --unset core.hooksPath` | `pnpm check:git` / 1 | `R-1-CM-GIT-2: core.hooksPath 未装载（应为 .githooks）` ✅ |
| TYPE-3 | `dsh-ui-plus/src/client/index.ts:32` 整行改值导入 | `pnpm typecheck` / **2** | `error TS1484: 'ModelCatalogReader' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.` ✅ 与条款行的符号、句子逐字相同（同注入另报 2 个符号） |
| TYPE-9 | 追加 `var` / `==` / `debugger` / 未使用常量 | `pnpm lint` / 1 | 四个标签全部真实存在：`Unexpected var, use let or const instead. [Error/eslint(no-var)]`、`Expected === and instead saw == [Error/eslint(eqeqeq)]`、`` `debugger` statement is not allowed [Error/eslint(no-debugger)] ``、`Variable 'probeUnusedConst' is declared but never used.… [Error/eslint(no-unused-vars)]` ✅ |

另补两条辅助面：TYPE-1 的 `dsh(no-any): 禁止使用 any 类型，改用 unknown 并收窄（R-1-CM-TYPE-1）`、TYPE-2 / TYPE-8 的 `dsh(no-as-never)` / `dsh(no-default-export)` 消息正文亦逐字命中。

**TYPE-9 的 `eslint(...)` 标签不是抄条款原文**：`.oxlintrc.json` 启用的是 oxlint 内置规则，实测输出形态为 `<消息> [Error/eslint(<规则名>)]`，条款记成 `[Error/eslint(<规则名>)]: <消息>`——四个标签都是本轮真跑出来的，不是把「`eslint(no-var)`」这串字抄进消息（见第 6 条对顺序的说明）。

**还原**：每例 `git checkout -- <文件>`（GIT-1 用 `git reset --hard 6546702e`，GIT-2 用 `git config core.hooksPath .githooks` 回写），逐例复跑 RC=0。收尾：

```
$ git status --porcelain
?? .kiro/specs/20261129-standards-enforcement/task-back/impl-3.1.md
?? .kiro/specs/20261129-standards-enforcement/task-back/impl-3.2.md
$ git diff --stat        # 空
```

## 2 新增的 339 行判据对不对 —— 不通过

`e896d026` 给 `scripts/check-repo.mjs` 加了 `checkHostConfigFace()` 与 8 个辅助（`:382-673`，+339 行）。判据对当前仓库是绿的（`node scripts/check-repo.mjs config` RC=0），但**对合法写法会误伤，对条款明写的面有实质漏判**。

### 2.1 误判（对合法代码）——阻塞

| 面 | 误伤形态 | 实测 |
| --- | --- | --- |
| CFG-2 布尔面 | **任何**不带 `.volatile()` 的布尔字段都报，不看它是否进表单。条款恰恰说「进程级常量（路径段、上限、内部开关）不得 volatile」，而内部开关多半是布尔 | 加 `probeInternalSwitch: z.boolean().default(false)` → `R-1-HS-CFG-2: 布尔字段 probeInternalSwitch 缺 .volatile()，不进设置表单`，RC=1（F1） |
| CFG-2 反向面 | 「设置面消费」被代换成「字段名在 `src/client/**` 中出现过」。宿主是**从 schema 自动派生表单**的（CFG-1 文件头即这么写），合法的 volatile 字段可以完全不出现于 client；反过来，client 里出现一次（类型声明、i18n 键、注释）就再也不会被这条判到 | 机制见 F1/§3-CFG-2；实证见 §3 的 E4 |
| CFG-3 | `const x = readConfigValues(…)` 一律判违规，不区分「apply 期缓存」与「每次调用现取、仅本次使用」 | 函数体内 `const values = readConfigValues(cfg)` → 报「绑定为整份快照」，RC=1（F3） |
| CFG-5 | 不剥行尾注释，行内出现 `defaultConfig.` 即报 | `const probeComment = 1 // 这里刻意不用 defaultConfig.refreshMs…` → `R-1-HS-CFG-5: defaultConfig 被当作默认值直接取用…`，RC=1（F4） |
| CFG-6 | 只看「凭据字段名与日志标记同一行」，不区分「取用值」与「提到名字」 | `ctx.logger.warn('apiKey 未配置，已降级为 auto 发现')` → 报「凭据字段 apiKey 进入日志」，RC=1（F2） |
| GIT-2（新分支） | `prepare` 按子串 `git config core.hooksPath .githooks` 判 | 带引号的 `git config core.hooksPath ".githooks"` 与 `git -C . config core.hooksPath .githooks` 两种等价写法各报一次，RC=1（F5） |

其中 F1 / F2 不是「形态稍异」，是**条款明写允许的写法**；F2 拦截的还是安全实践。按本轮纪律（误伤合法代码属阻塞级），第 2 项不通过。

### 2.2 漏判（条款明说、判据抓不到）

| 条款 | 条款明写的面 | 判据的实际面 | 证据 |
| --- | --- | --- | --- |
| CFG-2 | 「用户可编辑字段（进设置表单的字段）一律 volatile」 | 只认三种形态：布尔字段、`commit('<字面键>'`、`src/client/**` 里没出现过的字段名。变量键写入的字段**完全不在面内**：`commit(field, …)`（`worktree-settings-card.tsx:123,133`）、`commit(kind, {…})`（`notifications-section.tsx`）、`commit({ rawConfig, enabled })`（`open-design-mcp`）都不被收集 | 读码 + `settingsWriteKeys()`（`:627-646`）只匹配 `commit(\s*['"]` |
| CFG-2 | 同上 | `.volatile()` 只出现在**行尾注释**里即视为已标：把 `soundEnabled` 删掉 volatile 再补 `// 这里本该有 .volatile()`，`check-repo config` **RC=0**，真实缺标逃逸 | E18 |
| CFG-3 | 「读取当前值一律经 `readConfigValues()` 现取」「volatile 变更事件触发重读」 | 只认 `const|let x = readConfigValues(…)` 收在行尾一种形态；解构 `const { refreshMs } = readConfigValues(cfg)`、成员赋值 `this.cfg = …`、多行参数、行尾注释全部漏（解构与行尾注释实测 RC=0）；正向面（该用而未用）无判据对象 | E7c / E7d；§12 已登记正向面 |
| CFG-4 | 「全包以**单一常量**承载…不得在多个文件抄写不同值」 | 只判「字面量 = 条目 id」：同一字符串抄在 N 个文件、只要都等于 id 就全绿；模板拼接 / 常量间接拼出的命名空间解析不到 | 读 `checkNamespaceLiterals()`（`:512-540`）；仓内现存的同值字面量全在注释行，被 `isCommentLine()` 跳过 |
| CFG-5 | 「除 schema 外不得在任何第二处再写同一字段的默认值（含 apply 兜底常量、消费面回退字面量）」 | 回退值只在**含 `readConfigValues(` 的同一行**判；`ConfigSchema(defaultConfig)` 这种「组合入口套用」不判（§12 已登记） | 读 `checkSecondDefault()`（`:542-564`） |
| CFG-6 | 「不得进入任何日志 / 错误响应 / 明文落盘」 | `role('secret')` 必须与字段名**同一行**才能被识别；拆成多行即 `secretFieldNames()` 返回空，整条 CFG-6 对该包静默失效。实测：把 `apiKey: z.string().role('secret')` 拆成三行后，同样的 `ctx.logger.info(…, cfg.providers.deepseek.apiKey)` **RC=0** | E9b |

### 2.3 `nearestFieldName()` / `chainHasVolatile()` / `schemaFieldNames()` 的失败模式

- **`nearestFieldName()`（`:485-510`）**：链尾独占一行时向上按缩进找最近一处 `name:`。骗法：把 `.volatile()` 赋给一个**同缩进的相邻字段**（缩进比较是 `< indent`，同缩进不取；但数组元素 / 对象字面量参数里缩进更深的字段会被跳过，最终归给外层字段）；`.volatile()` 写在 `z.object({…}).volatile()` 的尾链上时，会归给「最近一处看起来像字段」的键，哪怕它其实是上一行的参数键。归错名字的直接后果是反向面拿错字段名去比 `src/client`。
- **`chainHasVolatile()`（`:464-483`）**：只看字段行之后 ≤6 行，遇「下一个 `name:` / `export` / `const` / `}` 收尾 / `return` / 行尾逗号」即停，且**不剥行尾注释**。骗法：① 辅助函数包装——`enabled: withForm(z.boolean().default(true))` 里 `.volatile()` 一字不现，正向面直接不判、反向面也看不到；② 行尾注释写 `.volatile()` 即被当成已标（E18）；③ 链条因格式化超过 6 行。
- **`schemaFieldNames()`（`:580-594`）**：只认「行首缩进 + `name:`」。`z.object({ a: z.boolean() })` 这种内联、`z.dict(...)` 的动态键、以及跨行的字段名都不在面内；它把顶层与嵌套键并成同一命名空间，因此 `commit('<同名字段>')` 的判定可能张冠李戴。
- **`isCommentLine()`（`:648-656`）**：只认整行注释。E17 / E18 证明行尾注释在 CFG-2 / CFG-5 两处各造成一次误判与一次漏判。

### 2.4 CFG-3 的正面面：收窄与条款正文的关系

`R-1-HS-CFG-3` 的**判定方式本身就只写了一个禁止面**（「报出的『apply 期快照缓存并复用』命中集合为空」）——这句在 `e896d026` 之前就存在，本次只加了「机械判定。」首句。所以「只判整份快照绑定」不是实现顺手收窄，是继承了条款自己声明的判定面。但条款正文有两条更强的正面义务（一律经该函数现取 / volatile 事件触发重读），判定方式里一个字都没有，等于**条款正文 ⊋ 判定方式**；这一点 §12 已如实登记（「该用而未用现取入口的形态没有判据对象」）。结论：收窄与判定方式相符，与条款正文不相符；属条款面的既有问题，本次登记到位，但「已落地」的状态需要括注说明——门禁规范 CFG 行有指向 §12 的括注，可接受。

## 3 三条 CONCERN 的结论

### CFG-2「进程级常量不得 volatile 判不到」——判得到，但只判「客户端一次都没提过这个名字」的字段

不是「判不到」，也不是「判得到」。判别式是 `字段名 ∉ src/client/**`。两个方向各实测一次：

- 报得到的：`dirName`（全仓唯一一个 client 完全不提的字段）→ 加 `.volatile()` 即报（第 1 节表内第 4 行）。
- 报不到的：`apiKey`（`role('secret')`，`cost-panel/src/client/**` 里出现过名字）→ 加 `.volatile()` 后 `node scripts/check-repo.mjs config` **RC=0**。这比 CONCERN 说的「进程级常量」严重：凭据字段标 volatile 会让宿主把它投影成自动派生表单的输入项（`config.ts` 注释自己写着「顺带避免把 secret 暴露成自动派生表单里的输入项」），门禁全绿。

```
$ sed -i '' "s/apiKey: z.string().role('secret'),/apiKey: z.string().role('secret').volatile(),/" …
$ node scripts/check-repo.mjs config
check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））
RC=0
```

到什么程度：**只要字段名在 client 侧出现过（类型、i18n 键、注释都算），反向面就永久失明**。全仓 49 个 schema 字段里 client 不出现的只有 2 个（`dirName`、`openrouter`），所以这条判据实际只覆盖「孤字段」。

### CFG-5「三个包导出 `defaultConfig` 并在组合入口套用」——判据的判断不对，是口径自定，不是漏

事实：`dsh-cost-panel`、`dsh-figma-mcp`（另加 `dsh-session-notification`）都在 `src/behaviors/config.ts` 导出 `defaultConfig`，并在 `apply` 里写 `const cfg = config ?? ConfigSchema(defaultConfig)`（`cost-panel/src/index.ts:154`、`figma-mcp/src/index.ts:112`）。

- 它们是「导出但流入 schema 解析」——字面上成立，`ConfigSchema(defaultConfig)` 确实过了一遍 schema。
- 但默认值的**实际来源**变成了 `defaultConfig`：入参已把每个键填满，schema 的 `.default(...)` 一次也不会生效。这正是条款说的「第二处默认值」。
- 条款的违规示例逐字是「额外导出 `defaultConfig` 常量**并在组合入口套用**」——这三行就是它的逐字实例。判据却只看「`defaultConfig.` 成员读取 / `...defaultConfig` 展开」，于是三者全绿。

所以：不是判据漏了识别能力，而是判据自定了一个比条款窄的口径（「当值取用才算」）。仓库现状与条款示例冲突，必须在收口时裁一次（§12 已如实登记并给了两条裁法）。**判据对「是否合法」的判断不可信**：它把条款点名的违规形态判成了合规。

### GIT-1 的 `scope` 枚举——三条全部属实，但门禁规范的括注写软了

① 判据确实不校枚举：`check-git.mjs` 的形态正则是 `^([a-z]+)\(([a-z0-9-]+)\): (.+)$`，`scope` 只要求 `[a-z0-9-]+`。实测 `docs(standards): 主题名 scope 探针` → `check:git通过…` **RC=0**；现 HEAD `docs(standards-enforcement): 回填 GIT/HS-CFG 清点行` 同样 RC=0。
② 条款正文确实是**封闭枚举**，不是举例：「`scope` 为包短名（去掉 `dsh-` 前缀，如 `cost-panel`）或 `repo`…`scope` 不在允许集…均视为违规」。
③ 登记：`docs/todo/20261026-规范落地差距.md` §12 的 GIT 行写得很实（「条款正文的枚举面未被判据覆盖，判据实际是一个更宽的形态集」+ 两条裁法），属实；但 `docs/门禁规范.md:20` 的括注写「条款正文列的是包短名与 `repo` **举例**，不做包清单枚举」——把封闭枚举说成举例，与 §12 的口径不一致，属轻度登记不实。本条按「已登记、措辞需收紧」计，不阻塞。

## 4 边界有没有越界 —— 通过（1 处需显式登记）

- **改动面**：`git diff d6c58b80~..HEAD -- docs/standards/` 只碰 3 个文件、34 行删 34 行加。脚本比对：17 条 `判定方式` 与 17 条 `负例复验` 一一配对，去掉「机械判定。」后 **16/17 逐字相同**，唯一例外 `R-1-CM-TYPE-2`：

```
old: **判定方式**：`pnpm check:repo` 无 `R-1-CM-TYPE-2` 报错；期望零违规。
now: **判定方式**：机械判定。`pnpm lint` 无 `dsh(no-as-never)` 报错；期望零违规。
```

  即载体名从不存在判据 `check:repo` 改成了真实载体 `dsh(no-as-never)`。**判断**：越出需求 2.4「其余文字逐字保留」的字面（2.4 只豁免 ROUTE 族），但有任务 3.1 的「发现既有断言与条款原文不符的按部分落地就地补齐」与需求 5.4 授权，且已在 `inventory.md` 的 TYPE-2 行「差异」列登记。可接受，但清点表应显式标「这是需求 2.4 的唯一例外（非 ROUTE 族）」，否则下一个人按 2.4 逐字核会判它越界。
- **其余文字**：`条款` / `违规示例` 行零改动（上面的 34/34 配对已穷尽三个文件的所有变更行）。
- **`locales` 段**：未动。`git show e896d026 --format= -- scripts/check-repo.mjs | grep -c locales` = **0**；`checkLocales()` 与 `I18N-1` 的断言原样。
- **顺手改的族**：无。三个条款文件之外，`docs/standards/` 其余文件在区间内零改动。
- **判据改松**：没有。`check-git.mjs` 的 `hooksPath` 分支是**收紧**——旧代码 `hooksPath !== '' && hooksPath !== '.githooks'` 会放行「未装载」，新代码 `!== '.githooks'` 不放行。实测 `git config --unset core.hooksPath` → `R-1-CM-GIT-2: core.hooksPath 未装载（应为 .githooks）`，RC=1；旧版同一状态 RC=0。新增的 `prepare` 分支对**当前** `package.json`（`git config core.hooksPath .githooks || true`）不误报，但对两种等价合法写法误报（F5）。

## 5 登记面是不是实况 —— 基本通过

- `inventory.md` 的 17 行逐条核对属实：TYPE-2「已改为 `pnpm lint`（`d6c58b80`）」——实测该提交改的就是这句，且 `dsh(no-as-never)` 是真实载体、全仓无 `R-1-CM-TYPE-2` 的 `check:repo` 断言，自我纠正正确；TYPE-3「已补开 `verbatimModuleSyntax`（`d9863dca`），全仓 1 处已修」——`tsconfig.base.json:27` 确有该键、`d9863dca` 只改 2 文件（`ConfigValues` 改内联 `type`）；TYPE-9「补第三族抄法（`6fced14d`）」——`规范维护.md` §1.4-4 的第三族确由该提交引入；GIT-1 / GIT-2 的缺口与差异与实况一致；CFG-2～6 的「归属表记已落地、清点未找到判据（3.2 补建）」与代码一致，CFG-4 那条「同一比对已实现在 I18N-1」也属实（`checkLocales()` 用 `patchEntryId()` 比 `NS`）。
- `docs/门禁规范.md` §1 的 TYPE / GIT / HS-CFG 三行：载体逐个可证存在——`tsc`（`verbatimModuleSyntax`）、`oxlint` 的 `dsh(no-any)` / `dsh(no-as-never)` / `dsh(no-default-export)`、四个内置规则、`check-repo` 的 `imports` / `config` 段、`check-git.mjs`；判定命令 `pnpm typecheck` / `pnpm lint` / `pnpm check:repo` / `pnpm check:git` 全部存在，状态「已落地」与 RC=0 及负例命中一致。没有写不存在的载体。唯一问题是 GIT 行的「举例」措辞（见 §3）。
- `docs/todo` 追加不删条目：`f4ba99c4` 是在 RT-6 那一行**行尾追加** `<br>**已裁决（2026-11-29）：**…`（原文逐字保留）；`e896d026` 追加 §12（+12 行、0 删除）。
- **补一条实况**：三处登记只登记了「漏判方向」，没登记「误判方向」（F1～F5）。这是登记面的实质缺口——回执与清点表读起来像「判据比条款窄」，实际是「窄的同时还宽」。

## 6 形态合规 —— 通过

```
1-common-类型与依赖.md   未复核=0 已复核=9 机械判定=9 立据核查=0
1-common-GIT.md          未复核=0 已复核=2 机械判定=2 立据核查=0
1-host-配置与设置.md      未复核=0 已复核=6 机械判定=6 立据核查=0
```

17 条首句齐备、`机械判定。` 的条款零 `立据核查`、负例复验全部单行。抄法按 §1.4-4 三族抽查：本地规则写 `dsh(no-any): …（R-1-CM-TYPE-1）`、自封装脚本写 `R-1-CM-TYPE-4: …`、工具原生载体写 `TS1484: …` / `[Error/eslint(no-var)]: …`——**均无位置列（行号/列号）、无工具行首前缀、原生载体未补条款编号**。

一处待定：TYPE-9 的原始输出顺序是「消息正文 ` [Error/eslint(no-var)]`」，条款记成「`[Error/eslint(no-var)]`: 消息正文」。§1.4-4 第三族只要求「抄 `[Error/eslint(<规则名>)]` 与同一行的消息正文」，未定顺序，故合规；但维护档应把顺序定死，否则下一个人逐字比对时会判成编造。

## 7 门禁自身 —— 通过

| 命令 | RC | 摘要行 |
| --- | --- | --- |
| `pnpm check:all`（注入前 / 全部还原后各一次） | 0 / 0 | `ok lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build` → `check:all 通过（9 项）` |
| `pnpm check:git` | 0 | `check:git通过（最近提交「docs(standards-enforcement): 回填 GIT/HS-CFG 清点行」）` |
| `node scripts/check-repo.mjs config` | 0 | `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））` |
| `pnpm check:standards` | 0 | `check:standards通过（19 个族登记、143 条条款、20 条规则登记 / 20 条启用）` |

两次 `check:all` 都在注入全部还原之后复跑，证明注入没有污染工作区。

---

## 8 需整改清单（按严重度）

**P0（阻塞，不修不能算「已落地」）**

1. **CFG-2 布尔面与条款允许面冲突**：现判「任何非 volatile 布尔即违规」，条款允许「内部开关（布尔）不得 volatile」。要么给布尔面加「是否进设置面」的判据（或改为按显式登记清单等集比对），要么在条款里删掉「内部开关」的允许面。证据 F1。
2. **CFG-2 反向面的代理错误**：以「`src/client/**` 里是否出现该字段名」代「设置面消费」，导致 `apiKey` 标 `.volatile()` 全绿（真实违规漏过），而依赖宿主自动派生表单的合法字段会被误报。证据 §3-E4。
3. **CFG-6 的判据不区分「取用值」与「提到名字」**，且 `role('secret')` 换行即整条静默失效。证据 F2 / E9b。
4. **CFG-3 不区分「apply 期缓存」与「每次现取的局部绑定」**，并漏解构 / 成员赋值 / 行尾注释形态。证据 F3 / E7c / E7d。

**P1（接受前必修）**

5. **CFG-5 不剥行尾注释**，注释提到 `defaultConfig.x` 即误报（F4）；`ConfigSchema(defaultConfig)` 形态按 §12 裁法处理（改条款或改三包入口）。
6. **GIT-2 的 `prepare` 按子串判**，等价写法（带引号、`git -C .`）误报（F5）。改判「`prepare` 存在且包含 `core.hooksPath` 赋值到 `.githooks`」，或允许引号与 `-C`。

**P2（登记/措辞，可同批带过）**

7. `docs/门禁规范.md:20` 的 GIT 括注把封闭枚举写成「举例」，改为与 §12 同口径。
8. `inventory.md` 的 17 行「差异」列补登**误判方向**（F1～F5），现只登记了漏判方向。
9. TYPE-2 的判定方式载体修正（`pnpm check:repo` → `pnpm lint`）应显式标为「需求 2.4 的唯一例外，非 ROUTE 族」。
10. `docs/规范维护.md` §1.4-4 第三族定死「标签与正文的顺序」，与现存 4 条已复核行的写法对齐。

## 9 判断

- **任务 3.1（TYPE 9 条）**：**可接受**。9 条负例全真、载体全部有效、形态合规、TYPE-2 自我纠正正确、TYPE-3 开关补齐有据。
- **任务 3.2（GIT 2 + HS-CFG 6 条）**：**不可接受**。负例是真的、登记基本属实、GIT 部分通过；但唯一新增的可执行判据在 CFG-2 / 3 / 5 / 6 四个条款上既误伤合法写法又漏判条款明写的面，其中 F2 拦的是条款要求的安全写法。按「误伤合法代码属阻塞级」，本轮 `STATUS: BLOCKED`。
