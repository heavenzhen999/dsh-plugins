STATUS: BLOCKED / RECHECK: 3 / RC: 0

# 波次 2 整改复检回执（定向四项）

> 基准：HEAD `f22e8385`（整改提交 `96d890c7` + 清点 `f22e8385`）。工作区 = 本 worktree，唯一提交者。
> 方法：**每一例都改真实仓库文件 → 跑该条判据 → 抄当次输出 → `git checkout --` 还原 → 复跑 RC=0**。
> 旧判据对照：把 `96d890c7^:scripts/check-repo.mjs` 落到 `scripts/zz-old-check-repo.mjs` 跑同一注入，跑完删除（收尾 `git status` 无该文件）。
> 全部结论来自本人自跑，不采信 `fix-3.md` 的自述。基线：`node scripts/check-repo.mjs config` RC=0、`node scripts/check-git.mjs` RC=0。

## 0 结论

| 项 | 结论 | 一句话 |
| --- | --- | --- |
| 1 五个误报清零 | **不通过（4/5 对通过，第 ③ 对只报一半）** | 五例合法写法全部 RC=0；但「apply 期缓存并复用」的真违规里，**被常驻闭包捕获的函数体内快照**漏判（旧版命中、新版放行） |
| 2 三处隐患翻命中 | **通过** | 注释冒充 volatile、`role('secret')` 拆行、多行链归属三例逐例实测命中，消息字段名正确 |
| 3 是否引入新误报 | **不通过（阻塞）** | 实测到 **3 个新误报**（旧版 RC=0 → 新版 RC=1），其中 1 例是仓库自己文档化的合法调用形态；同批还引入 3 个新漏判 |
| 4 状态词与登记 | **不通过** | 状态词「部分落地」与结构拆分到位，但「误报面已清零」/§12.1「为 0」与实测不符，且 §12.2 未登记本轮回检发现的漏判面 |

**最终判断：仍需整改（不接受「误报面已清零」的结论）。**

---

## 1 五个误报是否清零（逐例，每对都贴命令与输出）

命令统一为 `node scripts/check-repo.mjs config`（GIT 项为 `node scripts/check-git.mjs`）。注入点经 `git checkout --` 还原后才做下一例。

### ① 进程级内部开关（布尔、不进设置表单）

```
# 合法：schema 的 visible 后插一行
$ probeInternalSwitch: z.boolean().default(false),
$ node scripts/check-repo.mjs config
check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））      RC=0
# 违规：同文件 birthday 去 .volatile()
$ node scripts/check-repo.mjs config
R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单   RC=1
```
✅ 通过（违规消息与 `docs/standards/1-host-配置与设置.md:30` 逐字一致）。

### ② 日志正文提到凭据字段名

```
# 合法（cost-panel/src/index.ts 的 apply 体内，getConfig 之后一行）
$ ctx.logger.warn('apiKey 未配置，已降级为 auto 发现')
$ node scripts/check-repo.mjs config
check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））      RC=0
# 违规：同一位置
$ ctx.logger.info('probe', cfg.providers.deepseek.apiKey)
packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口   RC=1
```
✅ 通过（违规消息与 `docs/standards/1-host-配置与设置.md:70` 逐字一致）。

### ③ 每次调用现取、仅本次使用的局部快照

```
# 合法：apply 体内
$ const values = readConfigValues(cfg)
check:repo通过…                                                    RC=0
# 违规 A：模块层
$ const probeSnapshot = readConfigValues({} as Config)
packages/dsh-cost-panel/src/index.ts:152: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）   RC=1
# 违规 B：赋给对象字段（apply 期缓存）
$ ctx.probeValues = readConfigValues(cfg)
packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）   RC=1
# 违规 C：apply 体内取快照、被常驻监听闭包长期复用（条款原文点名的形态）
$ const values = readConfigValues(cfg)
$ ctx.on('probe', () => { void values.refreshMs })
check:repo通过…                                                    RC=0     ← 旧判据同注入 RC=1
```
❌ **不通过（部分）**：合法面与「模块层 / 对象字段」两个违规形态对得起，但**条款点名的「apply 期缓存并复用」在函数体内被闭包捕获时漏判**。判据用「缩进 = 0」代理「长寿命」，而寿命由绑定被谁捕获决定，不由缩进决定。
另：`const probeGet = (cfg: Config): ConfigValues => readConfigValues(cfg)` 放在模块层（惰性 getter，每次调用重新快照，合法）→ 新版 RC=1、旧版 RC=0（见第 3 节 N3），同一代理的反向误报。

### ④ 行尾注释提到 `defaultConfig.refreshMs`

```
# 合法：apply 体内
$ const probeComment = 1 // 这里刻意不用 defaultConfig.refreshMs 作兜底
check:repo通过…                                                    RC=0
# 违规 A：成员读取
$ const probeDefault = defaultConfig.refreshMs
packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用（未流入 schema 解析）   RC=1
# 违规 B：展开
$ const probeSpread = { ...defaultConfig }
同上消息                                                            RC=1
# 违规 C：schema 外回退字面量（单行 / 折行）
$ const probeMs = readConfigValues(cfg).refreshMs ?? 60000
packages/dsh-cost-panel/src/index.ts:163: R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量   RC=1
$ const probeMulti = readConfigValues(cfg)
$   .refreshMs ?? 60000
同 C 消息                                                           RC=1
```
✅ 通过（两条消息与 `docs/standards/1-host-配置与设置.md:60` 逐字一致）。

### ⑤ `prepare` 的等价装载写法

```
$ node scripts/check-git.mjs   （逐例改根 package.json 的 scripts.prepare，跑完 checkout）
prepare = git config core.hooksPath .githooks || true            → RC=0
          git config core.hooksPath ".githooks" || true          → RC=0
          git -C . config core.hooksPath .githooks               → RC=0
          git config core.hooksPath=.githooks                    → RC=0
          git config --local core.hooksPath .githooks            → RC=0
          git config core.hooksPath ./.githooks                  → RC=0
          echo no-hooks                                          → RC=1
package.json: R-1-CM-GIT-2: `prepare` 脚本未装载钩子（缺 `git config core.hooksPath .githooks`）
```
✅ 通过（六种合法形态全 RC=0，`echo no-hooks` 仍 RC=1，消息与 `docs/standards/1-common-GIT.md:28` 逐字一致）。

**「整改前」列独立复跑**：用 `96d890c7^` 的 `check-repo.mjs` / `check-git.mjs` 对上面五例各跑一次，五条整改前消息逐字复现（`R-1-HS-CFG-2: 布尔字段 probeInternalSwitch 缺 …`、`R-1-HS-CFG-6: 凭据字段 apiKey …`、`R-1-HS-CFG-3: … 结果绑定为整份快照 …`、`R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用 …`、``R-1-CM-GIT-2: `prepare` 脚本未装载钩子 …``），RC 全为 1——故 `fix-3.md` §2 的整改前读数属实，本节的「新读数为 0」是在同一注入上取得的。

---

## 2 三处「隐患翻命中」是否成立 —— 通过

| # | 注入 | 当次输出 | 判定 |
| --- | --- | --- | --- |
| 2.1 `.volatile()` 只写在行尾注释 | `soundEnabled` 去 volatile，行尾补 `// 这里本该有 .volatile()` | `R-1-HS-CFG-2: 设置卡写入字段 soundEnabled 缺 `.volatile()`，宿主不把它投影进表单`，RC=1 | ✅ 不被注释骗过，字段名正确 |
| 2.2 `role('secret')` 拆成三行 + 真凭据出境 | cost-panel 的 `apiKey: z` / `.string()` / `.role('secret')`，apply 体加 `ctx.logger.info('probe', cfg.providers.deepseek.apiKey)` | `R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口`，RC=1 | ✅ 不静默失效 |
| 2.3 多行链 / 相邻字段的归属 | ①`defaultWidth` 改六行链、`.volatile()` 在续行（合法）；②此形态下 `birthday` 去 volatile；③镜像：`defaultWidth` 去 volatile、`birthday` 保留 | ①RC=0；②`… 设置卡写入字段 birthday 缺 …`；③`… 设置卡写入字段 defaultWidth 缺 …` | ✅ 三条全部指向正确字段，无张冠李戴 |

---

## 3 整改有没有引入新的误报 —— 不通过（阻塞）

先确认「现有代码全绿」（基线 RC=0），再按新口径把仓库内**已存在的合法写法**逐类注入。旧判据列 = `96d890c7^` 同一注入。

### 3.1 新误报（旧 RC=0 → 新 RC=1）

| # | 合法写法（仓库现状/文档） | 旧判据 | 新判据输出 | 根因 |
| --- | --- | --- | --- | --- |
| N1 | `commitPath(['defaultPosition', 'corner'], next)`，现有代码只是把同一数组抽成模块常量 `CORNER_PATH`。schema 侧 `defaultPosition` 整节点 `.volatile()`（`behaviors/config.ts:55-64`），宿主按 volatile 子树放行深路径写入 | RC=0 | `R-1-HS-CFG-2: 设置卡写入字段 corner 缺 `.volatile()`，宿主不把它投影进表单` | `schemaFields()` 把嵌套键并进顶层字段表、`settingsWriteFields()` 从 `commitPath([…])` 的引号里收键名，`checkVolatileMarks()` 逐字段要自己的 `.volatile()`，**不认父节点的 volatile 子树**。消息里「宿主不把它投影进表单」与事实相反（宿主确实投影） |
| N2 | open-design-mcp 现存写形态 `commit({ rawConfig: draft, enabled: true })`（`*settings-card.tsx:201`）+ schema 里一个合法的非表单字段 `draft: z.string().default('')` | RC=0 | `packages/dsh-open-design-mcp/src/behaviors/config.ts: R-1-HS-CFG-2: 设置卡写入字段 draft 缺 `.volatile()`，宿主不把它投影进表单` | `commit({ … })` 分支的 `(?:^\|[{\s,])(name)\s*(?::\|,\|})` 把**对象字面量的值**也收成字段名（`draft`、`true`、`false` 全进集合），旧版只收 `commit('<键>'` |
| N3 | 模块层惰性 getter `const probeGet = (cfg: Config): ConfigValues => readConfigValues(cfg)`（每次调用重新快照，条款要求的现取） | RC=0 | `packages/dsh-cost-panel/src/index.ts:152: R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取）` | 新判据的模块层分支匹配 `const x = …readConfigValues(` 整条语句，不区分「存下快照」与「存下取快照的函数」；旧版要求行尾就是 `readConfigValues(…)`，恰好不误报 |

N1 是本轮最重的一例：**被拦的是仓库自己文档化的合法调用**，且判据给出的结论（宿主不投影）与实现相反。N1/N2 的合法写法在仓库里分别以「常量 + 同语义调用」和「对象形态写入」存在，N2 只是把一个合法字段起成与对象值同名。

### 3.2 同批引入的新漏判（旧 RC=1 → 新 RC=0，不是误报，但同一改动带来）

| # | 真违规 / 合法形态 | 旧判据 | 新判据 | 说明 |
| --- | --- | --- | --- | --- |
| N4 | apply 体内 `const values = readConfigValues(cfg)` 被 `ctx.on(...)` 常驻闭包长期复用（条款点名的「apply 期缓存并复用」） | RC=1 | RC=0 | 与 §1-③ 同一处：缩进代理放过它。**条款自己的禁止面现在没有判据对象** |
| N5 | `ctx.logger.info(\`key=${cfg.providers.deepseek.apiKey}\`)`（模板插值里的真凭据） | RC=1 | RC=0 | `withoutStrings()` 进引号后一路吃到配对引号，**把 `${…}` 插值当字符串正文一起剥掉**；`codeLines()` 保留的插值在判据里消失 |
| N6 | 辅助函数包装 `birthday: formField(z.string().default(''))`，`const formField = (s) => s.volatile()` | RC=1（当时是误报） | RC=0 | 字段值不是 `z.` 起头、`formField` 也不是同文件 schema 常量 → 整条字段从 `schemaFields()` 面里消失（误报换成漏判，两个方向都不对） |

### 3.3 按新口径复核过的、确实不误报的合法形态

普通字段声明（`probeInternalPath: z.string().default('')` → 0）、多行链 + 续行 `.volatile()`（→ 0）、`commit('字段', v)` 字面键（全仓现状 → 0）、`commit({ rawConfig, enabled })`（现状 → 0）、嵌套 `z.object`（cost-panel 的 providers 子树，逐叶 volatile → 0）、客户端写在 `src/client/components/settings/**` 之外（收集面本就是整个 `src/client/**`，未见误报）、模块层 `defaultConfig` 声明行 / import 行（跳过）。

---

## 4 状态词与登记 —— 不通过（状态词对，两处「如实性」不对）

### 4.1 通过的部分

- `docs/门禁规范.md:20`（GIT）/`:23`（CFG）两行均已记「部分落地」；`:17` 的 `R-1-CM-TYPE-` 维持「已落地」。
- 两条括注都逐项点名了「判据没有判据对象」的面，与代码相符：GIT-1 的 `scope` 封闭枚举 vs 判据只校 `[a-z0-9-]+`；CFG-2 进程级常量误标 / 自动派生表单字段漏标 / 变量键写入；CFG-3 正向面；CFG-4 单一常量；CFG-5 组合入口；CFG-6 间接出境。我逐条回测了其中两条（`dirName` 加 `.volatile()` → RC=0；`apiKey: …role('secret').volatile()` → RC=0），属实。
- `docs/todo/20261026-规范落地差距.md` §12 已分成 §12.1 误判方向 / §12.2 漏判方向（`:196`、`:208`），且 §12.1 五行的整改前后读数与本节实测一致；三处形态隐患的回归读数也一致。
- `inventory.md` 的差异列已补误判方向与整改 SHA：GIT-2（`:81`）、CFG-2（`:148`）、CFG-3（`:149`）、CFG-4、CFG-5、CFG-6 均带 `fix-3（96d890c7）`，GIT-1 / CFG-4 如实写「无」。
- 条款文件 `负例复验`：`1-host-配置与设置.md:30`（CFG-2 只剩 `birthday` 一段）与 `:40`（CFG-3 两段）逐字复跑命中；`docs/standards/` 里 `grep` 已无「布尔字段 / 不在设置面消费 / 绑定为整份快照（旧形态）」的失效面消息；CFG-4 / CFG-5 / CFG-6 / GIT-2 的消息同样逐字复跑通过，且 `1-common-GIT.md` 本波未改动。
- `check:all`：9 项 ok / RC=0（见第 5 节）。

### 4.2 不通过的部分

1. **「误报面已清零」不实**。`docs/门禁规范.md:23` 写「误报面已清零」、`docs/todo/…§12` `:193` 写「误判方向…已清零」、`:196` 标题写「整改后为 0」——但第 3 节 N1/N2/N3 是**旧版 RC=0、新版 RC=1** 的新误报。三处文本都该改成「原五类误报已清零；另有三处由本批口径引入的误报（见 §12.1）」或先修判据再记清零。
2. **§12.2 漏登本轮回检发现的漏判面**：N4（apply 期局部快照被常驻闭包复用）——这是 CFG-3 条款**自己的禁止面**，而 §12.2 的 CFG-3 行只写「正向面没有判据对象」，读起来像禁止面已全覆盖；N5（模板插值里的真凭据）——§12.2 的 CFG-6 行只写「跨函数别名 / 结构化拼装」，但同行的直接插值也漏，且是旧版能命中、新版放行的回归；N6（辅助函数包装）。按用户裁决「判据没有判据对象就不许记已落地」，这三面必须在括注与 §12.2 露出来。
3. **`docs/门禁规范.md:23` 的判据描述与代码有出入**：「CFG-3 快照绑定落在模块层或对象字段、以及解构缓存的形态」——准确，但同格「部分落地（…CFG-3 的正向面…）」把 CFG-3 的缺口写成只有正向面，等于漏了禁止面的「apply 期闭包」；「CFG-6…字符串正文不计」也没说 `${…}` 插值一起被剥。
4. 次要：`inventory.md:148` 的 CFG-2 行前半句仍写「3.2 已补：布尔字段 / 设置卡 `commit()` 键漏标 + volatile 字段不被设置面消费」，其中后两个代理已在 `96d890c7` 删除；紧接的 fix-3 说明虽把删除写清了，但同一格内新旧口径并存，建议把前半句改成已删代理的历史表述。

---

## 5 门禁与收尾

```
$ pnpm check:all
ok   lint
ok   fmt:check
ok   check:repo
ok   check:standards
ok   check:gate
ok   check:git
ok   typecheck
ok   test
ok   build
check:all 通过（9 项）                                    RC=0
$ node scripts/check-repo.mjs config
check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））   RC=0
$ node scripts/check-git.mjs
check:git通过（最近提交「docs(standards-enforcement): 补登判据误判方向与整改提交」）   RC=0
$ git status --porcelain
?? .kiro/specs/20261129-standards-enforcement/task-back/fix-3.md
?? .kiro/specs/20261129-standards-enforcement/task-back/recheck-3.md
```

`git diff` 为空；旧判据副本 `scripts/zz-old-check-repo.mjs` 已在每轮用完后删除；未做任何代码/文档修改，未提交，未推送。

---

## 6 仍需整改（按严重度）

**P0（判据，阻塞）**

1. **CFG-2 的写入口集合与字段归属**（N1/N2）：`commitPath([…])` / `commit({ … })` 只许收**键名**、不许收对象值；嵌套叶子若落在父节点的 volatile 子树内（`defaultPosition` 整节点 volatile 的既有设计），不得再要求叶子自己 `.volatile()`，更不得报「宿主不把它投影进表单」这种反事实消息。修法方向：解析 `commitPath` 的路径首段是否指向已 volatile 的节点，或改为「路径可 volatile 校验」（`isVolatilePath` 同口径）。
2. **CFG-3 的寿命判定**（N3/N4）：缩进不是寿命。函数体内被常驻闭包捕获的整份快照要报（条款的禁止面），模块层的惰性 getter 不许报。判据至少要区分「存下快照」与「存下取快照的函数」，并覆盖「本地绑定被 `ctx.on` / 路由 handler 捕获」。
3. **CFG-6 的模板插值**（N5）：`withoutStrings()` 不得把 `${…}` 当字符串正文剥；剥字符串只该剥字面量正文、保留插值里的标识符（或对模板串单独按插值段判）。

**P1（登记，阻塞「已落地/清零」口径）**

4. 把 `docs/门禁规范.md:23`、`docs/todo/…§12` `:193/:196` 的「误报面已清零 / 为 0」按实测改写；把 N1–N3 登进 §12.1、N4–N6 登进 §12.2，并让归属表括注列出「CFG-3 禁止面（apply 期闭包）」这一缺口。

**P2（措辞）**

5. `inventory.md:148` 的 CFG-2 行前半句清理已删代理的旧表述。
6. 修完判据后按新输出重抄 `1-host-配置与设置.md` 的负例复验行（CFG-2 若改归属口径，`corner`/`defaultPosition` 类消息可能变）。

**波次 2 仍需整改（列项 1–5），修完按四项复检再来。**
