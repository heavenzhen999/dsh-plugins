# 实现计划：spec-standard-comments

> **提交切分**以 `design.md` → 附 C · 批次表 为准：C-B1 `dsh-cost-panel` … C-B10 `dsh-ui-plus`，一包一次提交，共十批；C-B0 是全仓取证（不单独提交），C-B11 是收尾复核（不单独提交）。批号与上游 `spec-standard-config-base` 的 A–E、`spec-standard-structure` 的 S1–S5 **不共用、不复用**；且一律带 `C-` 前缀（`C-B1` … `C-B10`），与 `spec-standard-types` 的 `T-B*`、`spec-standard-shared-surface` 的 `SS-B*` 区分。
>
> **进行中各批的退出码口径**：`pnpm exec oxlint …` 只要仓库还有其它族的存量违规（`no-as-never` 179、`no-any` 101、未使用变量 16、`no-console` 8、`no-default-export` 8、`eqeqeq` 2）就恒返回 1。**本 spec 的判定口径是两条规则的条数下降，不是退出码 0**。唯一要求退出码 0 的是每包 `pnpm -C packages/<pkg> test` 与收尾的 `pnpm -r typecheck`。
>
> **验收命令形态**（`docs/门禁规范.md` §2/§4 + roadmap Constraints）：每条命令输出 ≤ 40 行且以退出码结尾；门禁类把全文落 `logs/<命令名>.log`，终端只回退出码与尾部 10 行；清单类只回条数或表体。`logs/` 被根 `.gitignore` 忽略，故关键读数必须写进提交说明。
>
> **前置**：上游 `spec-standard-config-base` 与 `spec-standard-structure` 已落地（格式化基线、配置单一真源、文件路径稳定）。若未落地，本 spec 仍可推进（注释文本与它们无交集），但必须先在任务 1.1 重采基线，且任务卡里的目录级清单要按实际树重算（`design.md` → 附 A 是生成期读数，不是验收数字）。
>
> **安装**：本 spec 不改任何依赖，**全程不需要 `pnpm install`**；也**不跑** `pnpm build` 与全量 `pnpm test`。
>
> **子任务体量容忍**：单子任务 25–75 块候选注释（约 2–3 小时）。实测某子任务超过 3 小时时，按该目录下的二级目录再拆一个子任务继续——**拆的是子任务，不是提交**：一个包仍只提交一次（需求 5.1）。
>
> **判据先于执行**：每处注释的处置按 `design.md` → 「处置判据」的 Q1→Q2→Q3 顺序判 D-1/D-2/D-3；拿不准时先读该文件代码，再决定。改 code token 一律视为越界（需求 4.1/4.8）。
>
> **提交前复核（每批都做）**：`git diff -U0 packages/<pkg>` 逐文件看一遍，改动必须只落在 `//` 行、`/* … */` 块内、或 `@module` 标签行；出现任何代码/字符串/import/配置字段变化即回滚该处。
>
> **提交说明模板（四段，固定）**：
> `① 批号与包名（C-B<n> · <pkg>）` / `② 前 → 后读数：门禁文件数 <a> → <b>；候选块数 <c> → <d>；DOC-3 缺口 <e> → <f>；变更史 <g> → <h>` / `③ 例外清单：<路径>:<行>「<原文片段>」判为普通文本：<理由>（无则写「无」）` / `④ 边界声明：只改注释行；未跑 pnpm install / build / 全量 test`。

## 验收命令口径（所有任务卡复用这四组）

**① 门禁两族（批前 / 批后）**

```sh
# 仓库根
pnpm exec oxlint --config .oxlintrc.json --format=unix packages scripts > logs/comments-lint-<批号>.log 2>&1; echo "exit=$?"
grep -c 'dsh(no-plan-coordinate)' logs/comments-lint-<批号>.log; grep -c 'dsh(no-change-history)' logs/comments-lint-<批号>.log
```

单包口径把 `packages scripts` 换成 `packages/<pkg>`；尾部只回这两个数字与该包候选块数。

**② 候选面扫描（`§` / 字母编号 / 变更史，只读、不落库）**

```sh
# 仓库根（参数换成 packages/<pkg> 即单包口径）
node -e 'const{readdirSync,readFileSync,statSync}=require("node:fs");const{join,relative}=require("node:path");const R=process.argv[1];const SKIP=new Set(["node_modules","lib","dist","coverage",".git"]);const walk=(d,o=[])=>{for(const n of readdirSync(d)){if(SKIP.has(n))continue;const f=join(d,n);statSync(f).isDirectory()?walk(f,o):o.push(f)}return o};const P=[/\bP-\d{2}\b/,/\bTBD-?\d+\b/,/\b\d{2}\s?§\d/,/\b模块\s?\d{2}\b/,/\b任务\s?\d{2}\b/,/\b波\s?[A-Z]\b/,/§/,/\b(?:P|TBD|D|R|C|J|N|S|A|W|V|Q)\d{1,3}\b/,/v\d+\.\d+\.\d+[^\n]{0,12}已(?:摘除|删除|移除|迁移|改名)/,/（\s*终审[^\n）]*更正\s*）/,/\b返工(?:后|时)?\b/,/\b已迁移(?:到|至)\b/];let n=0,f1=0;for(const f of walk(R)){if(!/\.(ts|tsx|mjs)$/.test(f)||f.endsWith(".d.ts"))continue;const re=/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;let m,k=0;const t=readFileSync(f,"utf8");while((m=re.exec(t))!==null){if(P.some(p=>p.test(m[0])))k++}if(k){n+=k;f1++}}console.log("候选块="+n+" 文件="+f1)'; echo "exit=$?"
```

这是**候选清单**不是违规判据（会命中 `P95` 一类普通文本），处置时逐块判定，判为普通文本的进该批例外清单。

**③ DOC-3 枚举（`src` 模块首部 + `@module`）**

```sh
# 仓库根（参数换成 packages/<pkg> 即单包口径）
node -e 'const{readdirSync,readFileSync,statSync}=require("node:fs");const{join,relative}=require("node:path");const SKIP=new Set(["node_modules","lib","dist","coverage",".git"]);const walk=(d,o=[])=>{for(const n of readdirSync(d)){if(SKIP.has(n))continue;const f=join(d,n);statSync(f).isDirectory()?walk(f,o):o.push(f)}return o};const m=new Map();for(const f of walk(process.argv[1])){if(!/\/src\/.*\.(ts|tsx)$/.test(f)||f.endsWith(".d.ts"))continue;const pkg=relative(process.argv[1],f).split("/")[1];const t=readFileSync(f,"utf8");const ok=t.replace(/^\uFEFF/,"").trimStart().startsWith("/**")&&/@module\s+\S+/.test(t);if(!ok){m.set(pkg,(m.get(pkg)??0)+1)}}let s=0;for(const[k,v]of m){console.log(k+"\t"+v);s+=v}console.log("合计="+s)'; echo "exit=$?"
```

**④ 包测试（只回退出码与尾部）**

```sh
# 仓库根
pnpm -C packages/<pkg> test > logs/comments-test-<pkg>.log 2>&1; echo "exit=$?"; grep -E 'Tests +[0-9]+' logs/comments-test-<pkg>.log | tail -1
```

## 任务

- [x] 1. 取证与口径预演（C-B0，不单独提交）
- [x] 1.1 采集全仓四类基线读数并落盘
  - 建目录后跑「验收命令口径」①（全仓）与②（全仓），把读数记下来：门禁两族条数、候选块数、候选文件数
  - 跑「验收命令口径」③（全仓）拿 DOC-3 逐包缺口表；跑 ④ 逐包拿 `Tests N passed` 基线，落 `logs/comments-baseline-tests.log`
  - 把四个关键读数（`no-plan-coordinate` 文件数、`no-change-history` 条数、候选块数、DOC-3 合计）与生成期读数（279 / 6 / 1507 / 88）逐项对照：一致则直接沿用 `design.md` 附 C 的批次表；不一致（上游已落地且注释被改过）则按重采值重排批次体量并在提交说明里注明差异
  - 只读动作：不修改任何文件；`logs/*.log` 不入库
  - 可观察完成条件：`logs/` 下出现 lint 全量日志、候选面读数与 DOC-3 逐包表；四个关键读数与生成期读数一致，或差异已在终端报告里点名
  - _Boundary: C3 BatchLedger_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 3.3, 3.8, 5.8_

- [x] 1.2 预演三类处置，校准判据
  - 从 `design.md` 的 D-1 / D-2 / D-3 样例表各取 2 处真实注释（共 6 处），按 Q1→Q2→Q3 逐处改写，写在草稿里不提交
  - 重点校验三条反判据：①「剥掉坐标后与标识符同义」才许走 D-1；②「含代码读不出来的判断」走 D-2 且必须能在代码里找到依据（常量/类型/断言）；③「坐标是唯一指向」时禁止走 D-3（`（00 §3.3 ProviderState）` 必须补出含义）
  - 用 ② 命令对 6 处所在文件重跑一次，确认改写后该文件命中数下降；若某处改写引入了新形态（`§`/`D\d`/`R\d` 等），当场改判据记法
  - 把 6 处处置写成 3 行摘要（每类 2 处：位置 → 判为哪类 → 一句话理由），作为后续十批的校准样本留在本任务记录里
  - 可观察完成条件：6 处样本全部能按判据推出唯一结论；无一处需要「凭印象补写」；三类处置各至少 2 处真实样本
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.5, 1.6, 1.7, 4.2_

- [x] 2. `dsh-cost-panel`：注释治理（提交 C-B1，候选 375 块 / 64 文件，DOC-3 缺口 2）
- [x] 2.1 (P) `src/host` 顶层 10 个文件（72 块）
  - 逐文件一次过：先把代码读一遍、标出每个注释块说明的对象，再按 Q1→Q2→Q3 判 D-1/D-2/D-3
  - 该目录以括号旁注为主（`（00 §3.4）`、`（D11 / D7 · D10）`），多数走 D-3；`api.ts` 的「v0.4.0 会话费用端点随模块 08 整体删除」属变更史 + 坐标，按 D-2 改成现状（端点不存在这一事实已在代码里）
  - `config.ts`、`balance-scheduler.ts` 的阈值/默认值注释走 D-2：保留「剩余百分比」单位与 `0 = 不开启` 一类判断，删掉出处
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-cost-panel/src/host`），命中数必须降
  - 可观察完成条件：该目录候选块数由 72 降为 0；`grep -n '§' packages/dsh-cost-panel/src/host/*.ts` 零输出
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 2.1, 2.2, 2.3, 4.2_

- [x] 2.2 (P) `src/host/balance`（17 块）与 `src/host/usage`（27 块）
  - `usage/rollup.ts`、`usage/usage-index.ts` 的 `需求书 §4.3`、`规格 §5.1` 多为 D-3（括号旁注）；`usage/event-source.ts` 的「桶名换算方向（规格 §5.2 第 2 条）在此定死」走 D-2，保留「定死在这里、别处不再换算」这层约束
  - `usage/index.ts` 的装配说明若含「v0.4.0 重写：从计价→落盘→账本改为纯内存读数」，按需求 2.2 删掉版本锚点，只留「本模块不 import 宿主 home-paths、不解析 DSH_HOME、不落盘」这类现状红线
  - 注意：上游 `structure` 会把这个目录的 `index.ts` 改名为 `install.ts`；本任务只改注释，**不改文件名**，按执行时的实际文件名操作
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-cost-panel/src/host`），命中数必须降
  - 可观察完成条件：该两目录候选块数 44 → 0；`pnpm -C packages/dsh-cost-panel typecheck` 退出码 0
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 4.2_

- [x] 2.3 (P) `src/client/panels` 7 个文件（64 块）
  - 本目录是样板区：`view.ts`（14 块）、`styles.ts`、`balance-footer-card.tsx` 里的 `（D10）`、`（D7）`、`（00 §3.5：多家 = 每 5s 切换）` 混排，逐块判类，**不要统一按一种处置扫掉**
  - `view.ts` 的「provider 色点常量：只服务 rail 窄态」含「为何只剩 rail 用」的判断，走 D-2；`styles.ts` 的 `/** 进度条轨道（D7）。 */` 走 D-3
  - `view.ts:282` 附近含 `no-change-history` 命中，按需求 2.1/2.2 改写为现状
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-cost-panel/src/client/panels`），命中数必须降
  - 可观察完成条件：该目录候选块数 64 → 0；`grep -n 'D1\|D7\|D10\|§' packages/dsh-cost-panel/src/client/components/panels/*.ts*` 零输出
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.4, 4.2_

- [x] 2.4 (P) `src/client` 顶层 5 个文件（23 块）与 `src/client/settings` 4 个文件（25 块）
  - `client/api.ts` 的模块头同时含 `模块 06 §3.1`、`00 §3.4`、`（v0.2.0 形状读取 + 旧 host / 缺字段降级）`、`v0.4.0：会话费用端点…`：先清坐标与变更史，再补/核 `@module`（该文件已有合规 `@module`，只清叙述）
  - `client/store.ts`、`client/index.ts` 的 `W6 汇合`、`07/09` 一类编号走 D-3 或 D-2；`client/settings/settings-model.ts` 无首部 JSDoc，本任务只清坐标，补首部留给 2.8
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-cost-panel/src/client`），命中数必须降
  - 可观察完成条件：该两处候选块数 48 → 0；源码里不再出现 `模块 06`、`00 §`、`W6`、`07/09` 形态
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 4.2_

- [x] 2.5 (P) `src/shared` 2 个文件（29 块）与 `src` 根 2 个文件（20 块）
  - `src/shared/types.ts`（15 块）与 `protocol.ts`（7 块）以字段级 `（00 §3.1）`、`（D7）` 旁注为主，逐条走 D-3；字段语义若只在坐标里（`（00 §3.3.2）`），改走 D-2 补出字段含义
  - `src/index.ts`（12 块）与 `src/version.ts`（8 块）里的 `R7`、`D2`、`D22`、`V2` 一类编号走 D-3，但**版本号字面量与 `package.json` 一字不能动**（需求 2.5）
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-cost-panel/src/shared` 与 `packages/dsh-cost-panel/src`），命中数必须降
  - 可观察完成条件：该两处候选块数 49 → 0；`git diff packages/dsh-cost-panel/src/version.ts` 只含注释行，版本号字面量未变
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 2.5, 4.1, 4.2_

- [x] 2.6 (P) `tests/host` 14 个文件（58 块）
  - spec 文件头部的「真源 / 归属 / 断言面」段落里常带计划坐标（`R23`、`TEST-7`、`§`），逐处判定：断言面说明走 D-2（保留「断言什么」），纯出处走 D-3
  - **spec 标题、断言、fixture 语义、mock 目标一字不动**（需求 4.1）；`tests/host/scheduler.spec.ts:230` 附近的变更史按需求 2.1 改写
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-cost-panel/tests/host`），命中数必须降
  - 可观察完成条件：该目录候选块数 58 → 0；`pnpm -C packages/dsh-cost-panel test` 退出码 0，`Tests N passed` 与 1.1 基线一致
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.3, 4.1, 4.2_

- [x] 2.7 (P) `tests/client` 7 个文件（36 块）与 `tests` 根 3 个文件（4 块）
  - `tests/client/store.spec.ts`、`panels/panels.spec.tsx` 里的 `00_总体规划 §6.4 接线检查表` 属 D-3（旁注）；`v0.5.0 08：过渡期旧卡同传 base` 属变更史，按需求 2.2 改成现状（「过渡期旧卡与 mini 卡同内容集」这层事实保留）
  - `tests/credential-chain.spec.ts` 的「`P8` 的线上症状」若不删就不可读，按 D-2 改写成「哪些字段缺失会让路由发现静默 fail-open」
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-cost-panel/tests`），命中数必须降
  - 可观察完成条件：该两处候选块数 40 → 0；该包 `test` 通过数与基线一致
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 4.1, 4.2_

- [x] 2.8 补 `@module`、提交 C-B1 并核对读数
  - 给 `src/client/components/settings/settings-model.ts` 补一句定位 + `@module dsh-cost-panel/client/settings/settings-model`（该文件当前无首部 JSDoc，是本批唯一的无首部模块）
  - 复核另一处缺口（首部存在但缺 `@module` 的 1 个 `src` 模块），只追加标签行、不改既有定位句（需求 3.4）
  - 跑「验收命令口径」③（参数 `packages/dsh-cost-panel`），合计必须为 0
  - 跑 ①（全仓）与 ④（`dsh-cost-panel`），与 1.1 基线比对：`no-plan-coordinate` 的全仓报数须由 279 降到 219（本包门禁命中文件 60，见 `design.md` 附 C）、`no-change-history` 须由 6 降到 2（本包 4 处）、其余规则不得上升
  - 提交：`git add -A packages/dsh-cost-panel`（只含注释行）后一次提交；提交说明四段：批号与包名 / 前 → 后读数（门禁文件数、候选块数、DOC-3 缺口）/ 例外清单 / 「只改注释行，未跑 install/build/全量 test」
  - 可观察完成条件：`git show --stat HEAD` 只含 `packages/dsh-cost-panel/**` 下的注释改动；提交说明含四个读数；`pnpm -C packages/dsh-cost-panel test` 退出码 0
  - _Boundary: C2 ModuleHeaderFill, C3 BatchLedger_
  - _Depends: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_
  - _Requirements: 1.2, 1.8, 2.4, 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 3.8, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.6_

- [x] 3. `dsh-git-worktree`：注释治理（提交 C-B2，候选 290 块 / 62 文件，DOC-3 缺口 18）
- [x] 3.1 (P) `src/host` 顶层 7 个文件（50 块）与 `src/host/core` 3 个文件（11 块）
  - `host/manager.ts`（11 块）的 `Q1/D1`、`管用 P2 R7` 一类编号是计划产物，按 D-3 或 D-2 处置；「`.dsh/` 已追踪告警（非阻塞，仅日志）」是现状判断，保留语义删出处
  - `host/fork-inherit.ts` 的模块头同时含 `历史计划文档 §3.2 / §3.4` 与契约说明：坐标路径整段删，契约内容保留（需求 1.9 禁止引用 `历史计划归档`）
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-git-worktree/src/host`），命中数必须降
  - 可观察完成条件：该两处候选块数 61 → 0；`grep -rn '历史计划归档' packages/dsh-git-worktree/src/host` 零输出
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 2.1, 2.3, 4.2_

- [x] 3.2 (P) `src/client` 顶层 12 个文件（58 块）
  - `client/index.ts`（487 行附近）含「见 docs/limits，M6 收口」这类带计划编号的旁注：`docs/limits` 引用可保留（现行文档，需求 1.9 允许），`M6` 一类编号删掉
  - `client/index.ts:268` 有一处被截断的引用（`历史计划文档 §3.2`）：该句按需求 1.7 只保留可核对的事实，不补写被截断的内容
  - `client/locales.ts`、`worktree-api.ts`、`worktree-store.ts` 等以模块头长注释为主，逐段判类；已有 `@module` 的不动标签行
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-git-worktree/src/client`），命中数必须降
  - 可观察完成条件：该目录候选块数 58 → 0；`grep -rn '历史计划归档' packages/dsh-git-worktree/src/client` 零输出
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 2.1, 2.3, 4.2_

- [x] 3.3 (P) 其余 `src`：`client/components`（24 块）、`client/{legacy,settings}`（6 块）、`src/shared`（11 块）、`src` 根（10 块）
  - `components/worktree-manager-modal.tsx` 的 `设计 §2/§3`、`06 md §3.4/§3.5`、`v0.8.0 UI 返修 · 设计 §4` 混排：坐标走 D-3，`v0.8.0 … 返修` 属变更史走需求 2.2
  - `components/reuse-select.tsx` 的 `/** 05 模块 refreshWorktrees 结果（00 §3.1 WorktreeListItem）。 */` 与 `/** 行主文案…（00 §3.1 name 定义）。 */` 按 D-1/D-3 分别处置（前者整段删、后者只删坐标）
  - `open-in-editor-entries.ts` 是本包唯一「只有变更史、无坐标」的文件（`no-change-history` 命中在第 1 行），按需求 2.1 整句改写为现状
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-git-worktree/src`），命中数必须降
  - 可观察完成条件：该四处候选块数 51 → 0；`git diff packages/dsh-git-worktree/src/shared` 只含注释行
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 4.2_

- [x] 3.4 (P) `tests/client` 14 个文件（69 块）
  - `tests/client/client-index.spec.ts:281` 含 `no-change-history` 命中，按需求 2.1/2.2 改写；同文件「规格 R4 的 grep 红线」走 D-2（把「为什么用前缀匹配而不写字面量」这层理由留下）
  - `tests/client/fork-entry-actions.spec.ts`、`components/manager-modal.spec.tsx` 的 `历史计划文档` 路径整段删（需求 1.9），场景表内容若只在被删文档里，按需求 1.7 只保留可核对部分
  - 断言、fixture、mock 目标一字不动（需求 4.1）
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-git-worktree/tests/client`），命中数必须降
  - 可观察完成条件：该目录候选块数 69 → 0；`grep -rn '历史计划归档' packages/dsh-git-worktree/tests` 零输出；该包 `test` 通过数与基线一致
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 2.1, 2.2, 2.3, 4.1, 4.2_

- [x] 3.5 (P) 其余 `tests`：`tests/host`（39 块）、`tests/(根)`（8 块）、`tests/{shared,stubs}`（4 块）
  - `tests/host/fork-inherit.spec.ts` 的「`历史计划文档` §4 验收红线 8 项」整段删路径、保留「8 项红线」的清单形态（若清单本身只在被删文档里，只留能核对的条目）
  - 其余以 spec 头部「真源 / 归属」段落为主，逐处判 D-2/D-3
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-git-worktree/tests/host`），命中数必须降
  - 可观察完成条件：该三处候选块数 51 → 0；该包 `test` 退出码 0
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 2.1, 2.3, 4.1, 4.2_

- [x] 3.6 补 `@module`（18 个）、提交 C-B2 并核对读数
  - 跑「验收命令口径」③（参数 `packages/dsh-git-worktree`）列出 18 个缺口，逐个只追加 `@module` 标签行；取值按 `design.md` → C2 的四形态表（`src/index.ts` → `@module dsh-git-worktree`，`src/version.ts` → `@module dsh-git-worktree/version`，半区文件带半区段）
  - 缺口为 0 后跑 ①（全仓）与 ④（`dsh-git-worktree`）比对基线：`no-plan-coordinate` 的全仓报数须由 219 降到 176（本包 43）、`no-change-history` 须由 2 降到 0（本包 2 处）、其余规则不得上升
  - 提交一次，只含 `packages/dsh-git-worktree/**`；提交说明四段同上
  - 可观察完成条件：③ 的合计为 0；提交说明含四个读数；`pnpm -C packages/dsh-git-worktree test` 退出码 0
  - _Boundary: C2 ModuleHeaderFill, C3 BatchLedger_
  - _Depends: 3.1, 3.2, 3.3, 3.4, 3.5_
  - _Requirements: 1.2, 1.8, 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.6_

- [x] 5. `dsh-open-in-editor`：注释治理（提交 C-B4，候选 153 块 / 42 文件，DOC-3 缺口 20；不含上游消除的 `tsdown.config.ts` 1 块）
- [x] 5.1 (P) `src/client` 五个子目录（70 块）
  - `client/index.ts` 的模块头是全仓最密的坐标区（`01 menu 装配重写`、`01_menu.md §3.5`、`v0.7.0 变更（判据 J1/J4）`、`v0.9.0 第 7 步`）：坐标走 D-3、版本锚点走需求 2.2，但「七步接线」「`showMenuItems` 的 host 侧注册门保留不动」这类现状必须完整保留
  - `client/menu/*` 与 `client/settings/*` 的 `C7`、`S5`、`03 §3.3` 一类编号逐块判类；`client/menu/open-in-app-menu.tsx` 的 `历史计划文档 §3.3 的 D1–D13` 整段删（需求 1.9）
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-open-in-editor/src/client`），命中数必须降
  - 可观察完成条件：该五处候选块数 70 → 0；`grep -rn '历史计划归档' packages/dsh-open-in-editor/src` 零输出
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 2.1, 2.2, 2.3, 4.2_

- [x] 5.2 (P) 其余 `src`（11 块）加小体量 `tests`（`tests/host` 10 块、`tests/(根)` 4 块、`tests/{shared,stubs}` 3 块）
  - `src/host/routes.ts`、`src/host/core/*` 的注释以行为契约为准，只清坐标；**`tsdown.config.ts` 不在本任务内**（随上游 config-base 整文件改写消失，需求 5.7）
  - `tests/client/session-path.spec.ts` 一带的 `历史计划文档 §3.2（逐字签名）` 整段删路径（需求 1.9）
  - 每改完一个文件重跑「验收命令口径」②（参数对应目录），命中数必须降
  - 可观察完成条件：该四处候选块数 40 → 0
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 4.1, 4.2, 5.7_

- [x] 5.3 (P) `tests/client` 15 个文件（55 块）
  - `tests/client/client-index.spec.ts`（8 块）、`tests/client/settings-card.spec.tsx`（`07 · 设置卡工作区菜单（v0.9.0，W1-W6）`）、`tests/client/locales.spec.ts` 等：坐标走 D-3、版本锚点走需求 2.2；`role`/`aria-label` 断言面说明保留
  - 断言、fixture、mock 目标一字不动（需求 4.1）
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-open-in-editor/tests/client`），命中数必须降
  - 可观察完成条件：该目录候选块数 55 → 0；该包 `test` 通过数与基线一致
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 4.1, 4.2_

- [x] 5.4 补 `@module`（20 个）、提交 C-B4 并核对读数
  - 跑 ③（参数 `packages/dsh-open-in-editor`）：22 个 `src` 模块里 20 个缺 `@module`；`src/index.ts` 取 `@module dsh-open-in-editor`（该文件当前无 `@module`），`src/version.ts` 若上游 `structure` 已补则取 `@module dsh-open-in-editor/version`
  - 跑 ①（全仓）与 ④ 比对基线；提交一次，只含 `packages/dsh-open-in-editor/**`
  - 可观察完成条件：③ 合计为 0；提交说明含四个读数；该包 `test` 退出码 0
  - _Boundary: C2 ModuleHeaderFill, C3 BatchLedger_
  - _Depends: 5.1, 5.2, 5.3_
  - _Requirements: 1.8, 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.6_

- [x] 7. `dsh-session-notification`：注释治理（提交 C-B6，候选 118 块 / 26 文件，DOC-3 缺口 4）
- [x] 7.1 (P) `src/client` 8 个文件（72 块）
  - `src/client/engine.ts`（20 块）是全包命中密度最高的文件，逐块判类：`（TBD2）`、`（C2）`/`（C3）`/`（C4）` 一类编号走 D-3，「校准并发启动：仅到期时已落定的结果参与覆盖」这类顺序语义走 D-2
  - `custom-audio.ts` 的存储布局段（`00 §3.1/§3.3.2 冻结，全插件唯一`）保留布局事实、删坐标；「decode 校验取舍（TBD2）」改写成「put 只存不校验，解码失败由播放路径降级内置音」
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-session-notification/src/client`），命中数必须降
  - 可观察完成条件：该目录候选块数 72 → 0；`grep -rn '§\|TBD' packages/dsh-session-notification/src/client` 零输出
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 4.2_

- [x] 7.2 (P) 其余 `src`（13 块）与 `tests` 13 个文件（33 块）
  - `tests/stubs/fake-indexeddb.ts` 的「背景（模块 md 03 TBD3）」走 D-2（保留「仓库无 IndexedDB 测试先例、不新增依赖，故自写最小内存实现」这层理由），删 `TBD3`
  - 断言、fixture、mock 目标一字不动（需求 4.1）
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-session-notification`），命中数必须降
  - 可观察完成条件：该两处候选块数 46 → 0；该包 `test` 通过数与基线一致
  - _Boundary: C1 CommentDisposition_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 4.1, 4.2_

- [x] 7.3 补 `@module`（4 个）、提交 C-B6 并核对读数
  - 跑 ③（参数 `packages/dsh-session-notification`）：14 个 `src` 模块里 4 个缺 `@module`，只追加标签行；`src/version.ts` 取 `@module dsh-session-notification/version`
  - 跑 ①（全仓）与 ④ 比对基线；提交一次，只含 `packages/dsh-session-notification/**`
  - 可观察完成条件：③ 合计为 0；提交说明含四个读数；该包 `test` 退出码 0
  - _Boundary: C2 ModuleHeaderFill, C3 BatchLedger_
  - _Depends: 7.1, 7.2_
  - _Requirements: 1.8, 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.6_

- [x] 9. `dsh-figma-mcp`：注释治理（提交 C-B8，候选 38 块 / 17 文件，DOC-3 缺口 0；不含上游消除的 `vitest.config.ts` 2 块）
- [x] 9.1 全包处置（38 块）
  - 本包密度最高的是 `src/host/tool-map.ts`（`规格 §5.1–§5.4`、`§3.3/§3.4/§3.5` 反复出现）：坐标走 D-3，但「工具面错误码闭集真源只在本文件」「写操作多文件未绑定时必须拦」这类判断全部保留（D-2）
  - `src/host/tool-map.ts` 的 `历史计划文档 §3，不得凭记忆改写或新增` 整段删（需求 1.9）；`src/skill-contract.ts` 的 `docs/limits/figma-mcp.md` 引用属现行文档，保留
  - **不含 `vitest.config.ts`**：该文件的命中由上游 `spec-standard-config-base` 随整文件改写消除，本包不处置（需求 5.7）
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-figma-mcp`），命中数必须降
  - 可观察完成条件：该包候选块数 38 → 0；`grep -rn '历史计划归档\|§\|票' packages/dsh-figma-mcp/src` 零输出（`docs/limits` 除外）；`pnpm -C packages/dsh-figma-mcp test` 通过数与基线一致
  - _Boundary: C1 CommentDisposition, C2 ModuleHeaderFill_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 3.3, 4.1, 4.2, 5.7_

- [x] 9.2 提交 C-B8 并核对读数
  - 跑 ③（参数 `packages/dsh-figma-mcp`）确认仍为 0；跑 ①（全仓）与 ④ 比对基线；提交一次，只含 `packages/dsh-figma-mcp/**`
  - 可观察完成条件：`no-plan-coordinate` 下降、其余规则不上升；提交说明含四个读数；该包 `test` 退出码 0
  - _Boundary: C3 BatchLedger_
  - _Depends: 9.1_
  - _Requirements: 1.8, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.6_

- [x] 10. `dsh-plugin-shared`：注释治理（提交 C-B9，候选 31 块 / 14 文件，DOC-3 缺口 12）
- [x] 10.1 全包处置（31 块）并补 12 个 `@module`
  - `src/client/classes.ts` 的「（00 §0.4 #2 / 模块 02 §3.1）」与「类名前缀 `dsh-plugin-shared-` 为稳定契约」混排：删坐标、保留稳定契约声明；`src/client/index.ts` 的「五包直接用官方 `Switch`（00 §3.3）」走 D-3
  - `src/host/*` 与 `src/index.ts`、`src/version.ts` 的注释较短，逐条走 D-3；版本号字面量不动
  - 跑 ③（参数 `packages/dsh-plugin-shared`）：15 个 `src` 模块里 12 个缺 `@module`，其中 3 个是 `src/client/{select,setting-row,settings-card-shell}.tsx`——这 3 个**无首部 JSDoc**，需补一句定位 + `@module dsh-plugin-shared/client/<文件名去扩展名>`
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-plugin-shared`），命中数必须降
  - 可观察完成条件：该包候选块数 31 → 0 且 ③ 合计为 0；`pnpm -C packages/dsh-plugin-shared test` 通过数与基线一致
  - _Boundary: C1 CommentDisposition, C2 ModuleHeaderFill_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.2_

- [x] 10.2 提交 C-B9 并核对读数
  - 跑 ①（全仓）与 ④ 比对基线；提交一次，只含 `packages/dsh-plugin-shared/**`
  - 可观察完成条件：`no-plan-coordinate` 下降、其余规则不上升；提交说明含四个读数；该包 `test` 退出码 0
  - _Boundary: C3 BatchLedger_
  - _Depends: 10.1_
  - _Requirements: 1.8, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.6_

- [x] 11. `dsh-ui-plus`：注释治理（提交 C-B10，候选 22 块 / 11 文件，DOC-3 缺口 5；不含上游消除的两个配置文件 3 块）
- [x] 11.1 全包处置（22 块）并补 5 个 `@module`
  - **不含 `tsdown.config.ts` / `vitest.config.ts`**：这两个文件的命中由上游 `spec-standard-config-base` 随整文件改写消除，本包不处置（需求 5.7）
  - `src/client/index.ts` 的「任务 09 起本入口不再是极简无服务形态」是**变更史 + 计划引用**，按需求 2.1 改成现状（只写当前三条注入与为什么需要它们）
  - 跑 ③（参数 `packages/dsh-ui-plus`）：9 个 `src` 模块里 5 个缺 `@module`，只追加标签行
  - 每改完一个文件重跑「验收命令口径」②（参数 `packages/dsh-ui-plus`），命中数必须降
  - 可观察完成条件：该包候选块数 22 → 0 且 ③ 合计为 0
  - _Boundary: C1 CommentDisposition, C2 ModuleHeaderFill_
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.3, 3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 4.1, 4.2, 5.7_

- [x] 11.2 提交 C-B10 并核对读数
  - 跑 ①（全仓）与 ④ 比对基线；提交一次，只含 `packages/dsh-ui-plus/**`
  - 可观察完成条件：`no-plan-coordinate` 下降、其余规则不上升；提交说明含四个读数；该包 `test` 退出码 0
  - _Boundary: C3 BatchLedger_
  - _Depends: 11.1_
  - _Requirements: 1.8, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.6_

- [x] 12. 收尾复核与留痕（C-B11，不单独提交）
- [x] 12.1 四项终态归零复核 + 全量只降不升
  - 跑 ①（全仓）：`no-plan-coordinate` 与 `no-change-history` 的条数必须都为 0（`grep -c` 输出 0）
  - 跑 ②（全仓）：候选块数必须为 0；若有残留，逐条判定是漏清还是应登记的例外，漏清的一律回补到对应包（补一次提交，提交说明注明「C-B<n> 回补」）
  - 跑 ③（全仓）：合计必须为 0
  - 跑 `pnpm -r typecheck > logs/comments-final-typecheck.log 2>&1; echo "exit=$?"`，退出码必须 0
  - 逐项比对全量 `pnpm lint` 的其余规则（`no-as-never` 179、`no-any` 101、未使用变量 16、`no-console` 8、`no-default-export` 8、`eqeqeq` 2）与 1.1 基线：只允许持平，不允许上升
  - 可观察完成条件：四项终态同时为 0；`typecheck` 退出码 0；其余 6 个规则计数与基线逐项相等
  - _Boundary: C3 BatchLedger_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 3.3, 4.3, 4.5, 5.5, 5.6_

- [x] 12.2 报告与盲区留痕
  - 逐批汇总十次提交的读数变化，形成「前 → 后」总表（门禁文件数、候选块数、DOC-3 缺口、变更史条数）
  - 抽查每批例外清单各 ≥ 3 条，确认判为「普通文本」的确实是普通文本；发现误判则回补（同 12.1 的回补口径）
  - 在报告里点名本 spec 未消除的残留：判定器只认 7 形态（新增 `D7` 一类引用不会被拦）、`R-1-CM-DOC-3` 条款正文与四形态的落差、`DOC-4`/`DOC-6`/`DOC-7` 未做。**不回写 `docs/todo/**`、不改判据**（登记属交接，不属执行期改文档）
  - 核对边界：`git log --oneline` 的十次提交只含 `packages/**`；`git diff --stat` 里没有 `docs/**`、`scripts/**`、`.oxlintrc.json` 的改动
  - 可观察完成条件：报告含「前 → 后」总表、例外抽查结论、三点残留、边界核对结果；仓库里没有任何非注释文件被改动
  - _Boundary: C3 BatchLedger_
  - _Depends: 12.1_
  - _Requirements: 1.8, 4.6, 4.7, 4.8, 5.2_

## Implementation Notes

- **`@module` 半区段惯例在本仓不统一**：`dsh-git-worktree` 的 host 侧一律缺 `host` 段（`dsh-git-worktree/manager`），`dsh-session-notification` 两种混用。C-B1 已把 `dsh-cost-panel` 的 21 个 `src/host` 模块补齐为 `dsh-cost-panel/host/…`；后续批次一律按需求 3.2 的 `<包名>/<half>/<相对路径>` 校正，不沿用同包既有写法，也不把 `dsh ≥ 0.1.7` 一类现行契约误当版本锚点（依据是 `package.json` 的 `dsh.engines.dsh`）。
- **批量改 `@module` 时 `perl -pe` 必须转义 `@`**：未转义时 perl 把 `@module` 当数组插值展开成空串，正则静默失配、文件不变（2.8 实测首轮空转）。替换后必须用 `git diff --numstat` 复核确有落盘。
- **`pnpm -r test` 十包并行时 cost-panel 的 `client-inject.spec.ts` 会撞 5s 超时**：该 spec 单跑两次均通过（830 passed）。全量并行跑的首次失败应先单包复跑再判回归，不要直接判特性失败。
- **判定器不覆盖的三种形态（C-B2 实测，后续每批必须额外扫）**：① `任务 NN` / `模块 NN`（候选脚本的 `\b` 在 CJK 前导处恒失配，oxlint 的 `no-plan-coordinate` 也不覆盖）；② `调研 NN` / `裁定` / `评审 Fn` / `裁决 Xn`；③ 裸三段版本号 `vX.Y.Z`（三套扫描器全不覆盖）。每批完成前额外跑：`grep -rnE '任务 ?[0-9]{1,3}|模块 ?[0-9]{1,3}|波次 ?[#0-9]|返修 ?[0-9]|ticket ?[0-9]|调研 ?[0-9]{1,3}|裁定|评审 ?[A-Z][0-9]|v[0-9]+\.[0-9]+\.[0-9]+'`（后在 `it`/`describe` 标题字面量与测试数据处登记例外，其余清零）。
- **D-3 的括号内判断词必须保留（C-B2 因此被驳回 4 次）**：`（规格 R3 最坏后果 = fork 被 veto 并回滚）`、`（D9 退化）`、`（顺序铁律 D10）`、`（模块 04/05 §6 验收红线）` 这类括号里「坐标 + 代码读不出的判断词」混排，只能摘坐标、判断词重写保留；去掉编号后句子失去降级/顺序/阈值含义的，走 D-2 补写成一句话。
- **`@module` 取值（C2 四形态的实际落法）**：`src/host/**` 必须带 `host/` 段（C-B2 校正 12 处，含 `host/core/…`）；`src/client/index.ts` → `<包名>/client`；`src/index.ts` → `<包名>`；`src/version.ts` → `<包名>/version`；七包共用的镜像文件 `src/client/slot-contract.ts` 的 `@module <pkg>/client/slot-contract` 是占位符，必须落成本包实名（C-B1 的 cost-panel、C-B2 的 git-worktree 已落，其余五包待各自批次）。
- **已提交读数（后续批次的前值）**：C-B1 后全仓 `no-plan-coordinate` 215 / `no-change-history` 2；C-B2 后 **172 / 0**（本包 43/2 清零）；C-B3 后 130 / 0；C-B4 后 102 / 0；C-B6 后 41 / 0；C-B7 后 **21 / 0**（本包 20 条清零）；C-B8 后 **18 / 0**（本包 3 条清零）；C-B9 后 **7 / 0**（本包 11 条清零）；C-B10 后 **0 / 0**（本包 7 条清零，全仓归零）。候选块：C-B1 375→0、C-B2 290→0、C-B7 206→2、C-B8 166→128、C-B9 128→97、C-B10 97→75（全仓当前 75，均为已登记例外/假阳性，见 12.1 判定表）。DOC-3 缺口：C-B10 后全仓 **0**。
- **`pnpm -r test` 十包并行会让 cost-panel 的 `client-inject.spec.ts` 撞 5s 超时**（单跑两次均 830 passed）：全量并行跑的首次失败先单包复跑再判回归。
- **第四种盲区：英文形态计划编号（C-B3 实测）**：候选脚本的模式表只有 CJK 形态（`任务 NN` / `模块 NN`）与字母编号（`D7` / `R14` / `P-03`），**不含** `module NN` / `task NN`；oxlint 的 `no-plan-coordinate` 也不覆盖。C-B3 的 `tests` 目录实测 15 处注释命中、跨 4 个文件（`usage-view.spec.tsx` 10 处、`session-data.spec.ts`、`usage-view-real-hook.spec.tsx`、`smoke.spec.ts` 等），首轮评审前一条都没被任何扫描器看见。每批收口额外跑：`grep -rnE 'module ?-?0[0-9]|Module ?0[0-9]|task ?0[0-9]|Task ?0[0-9]' <本批目录>`，落在注释的清掉，落在 `it`/`describe` 标题与 fixture 值里的登记例外。
- **否定断言必须先核已装产物的实际导出（C-B3 因此被驳回两轮）**：把「某 API / 字段 / 记录不存在 / 已删除」改写成现状句时，依据不能是记忆或另一条注释，必须在 `node_modules` 里核实际导出与生产代码。实测两例：① 「当前 SDK 不含 `settingsNamespace` / `sctx.settings.register`」被已装 `@deepseek-ai/dsh-settings@0.1.1-rc.2` 的 `lib/types/index.d.ts:20`/`:341` 证伪；② 「runtime 没有 per-parent `subagentsByParent` record」被已装 `dsh-client-runtime@0.1.1-rc.2` 的 `lib/client.js:8586` 与 `service.d.ts:76`（必填字段）证伪。核不到就删掉这条否定，只留能核对的部分，不得把 API 名泛化成「命名空间助手」这类模糊说法。
- **行号锚点会随注释删改漂移**：`routes.ts:85`、`usage-view.spec.tsx:37-43`、`badge.spec.tsx:33-36` 三处在删注释后全部指错（真实位置漂到 `:89-92`、`:56`、`:32`）。处置口径：注释里的 `file:NN` 锚点一律优先删行号只留仓内相对路径（需求 1.9 只要求路径可核对），除非该行号是断言的一部分。
- **每批收口前先做一次全目录四类事实普查**：否定断言 / 行号锚点 / 路径引用 / 变更史。只清计划坐标不做这一步，评审每轮都会挖出新的失真陈述（C-B3 的 4.4 因此走了 4 轮评审）。普查中「本包 `src/**` 不 import `dsh-settings`」「client `inject` 是 `['slots','locale','configForms']`（host 侧才是 `['webServer']`）」这类可核对约束属必须保留的判断，不得当变更史顺手删掉。
- **补 `@module` 后必须跑 `fmt:check`（C-B4 因此被驳回一轮）**：追加标签行时把空注释行写成 `  *`（两空格）、闭合写成 `*/`（顶 0 列），会让 `oxfmt --check packages scripts` 从 exit 0 翻成 exit 1 —— 它是 `scripts/lib/gates.mjs` 的 `fmt:check`（fast 档 / pre-commit）判据，直接卡住提交。正确形态是 ` *` + ` * @module <值>` + ` */`；补完立刻跑 `pnpm exec oxfmt --check packages scripts`，失败就用 `pnpm exec oxfmt packages/<pkg>/src` 就地修正再复跑。后续批次（C-B6…C-B10）把这条并入验收清单。
- **候选扫描的假阳性要保留原文 + 登记，不得改写规避（C-B7）**：`media-url.ts:9` 的 `含 C0/DEL 控制字符`（C0/DEL 是 ASCII 控制字符标准分类名，同文件 `/[\u0000-\u001f\u007f]/u` 可核对）与 `client-inject.spec.ts:9` 的 `装配组 A1–A4`（A1–A4 是同文件四个 `describe` 标题的活指针，`:324`/`:358`/`:371`/`:402`）都会命中候选正则的 `\b[A-C]\d{1,3}\b` 分支。实现者首轮把这两处改写成 `U+0000–U+001F 与 U+007F` 与「四个 describe 块」以求归零，判为「用改写冒充判定」并回退：需求 1.4 要求的交付物是**登记**，改写成等值文本会让后续批次误以为该形态已判过。故 C-B7 的候选读数是 42 → 2 而非 → 0。
- **第五种盲区：裸模块号（C-B7 实测）**：`01`/`03`/`04`/`05`/`06` 这类**不带「模块」「任务」字样的裸序号**同时逃过三套检查器——候选脚本要求 `模块`/`任务` 在前，oxlint 的 `no-plan-coordinate` 不认孤立两位数字。已提交的 C-B6 曾有 1 处（`dsh-session-notification/tests/client/settings.spec.tsx:555`）；C-B8…C-B10 收口时一并按裸序号 grep，命中即按 D-2/D-3 处置。
- **变更史也有第五类形态落在全部检查器之外（C-B8 实测）**：`v0.1.0 PAT 档的 X 已随桥档改造删除`、`（不再有 token / proxy）`、`（原 WeakMap 的性质）`、`此前两份手抄同步`、`写操作的审批已在 0.4.0 关闭`、`撤销工具的入口名（v0.3.0）` 这类「版本锚点 + 已/不再/原/此前」句式，既不被 `dsh(no-change-history)`（`HISTORY_PATTERNS` 只认 4 种）也不被候选脚本的 6 条变更史正则命中，两族读数都显示 0。C-B8 首轮即因此被驳（13 处清单内 + 7 组清单外）。收口必跑：`grep -rnE '已[^，。；]{0,6}(删除|摘除|移除|关闭|改|漂移|迁移)|不再有|此前|原先|原来|原本|已随|v[0-9]+\.[0-9]+\.[0-9]+' packages/<pkg>/src packages/<pkg>/tests --include='*.ts' --include='*.tsx'`，注释内一律处置、字符串字面量登记例外。
- **删括号后要读整句，防悬挂半句与失实指向（C-B8 两轮实测）**：① 删 `（此前两份手抄同步，已漂移出「本仓」这种…）` 会把上一句的句号留在括号前，导致「…不保存第二份描述常量。」后接半句残文 —— 必须通读改写后的整句；② 改写括注时补上的指向必须落到真文件：`src/index.ts` 曾写「配置 schema 与默认值真源在 `src/shared/config.ts`」，而 schema 实在 `src/host/config.ts`（`shared` 只有值面与 `CONFIG_DEFAULTS`），是二次驳回落点。补指向一律当场 `grep -n 'z.object\|export const'` 核落点。
- **新建 `@module` 首部块必须与文件正文自洽（C-B9）**：给无首部 JSDoc 的文件补定位句时最容易写出与正文矛盾的一句——`select.tsx` 首轮写「本文件零样式、视觉全走 `className`」，而同文件有 5 个 `CSSProperties` 样式对象并直接 `style={…}`。补句前先 grep 该文件有无 `CSSProperties` / `style=` / css import，再写「零 CSS 文件」这类断言。
- **计数式注释（「消费点：A/B/C 三处」）不得在清理时改写成新名单（C-B9）**：`loopback.ts` 原句含合流叙述且写「三处」，实际有 6 个显式消费包，另有 `dsh-session-notification` 的两条本机路由按 `历史计划文档` 的决策豁免鉴权。安全做法是删掉计数与名单、只留规则句（「spawn 进程的路由必须过此围栏」），或当场 `grep -rn` 全量核实后再写。
- **候选面的字母分支不含 `F`（C-B9 实测）**：`PLAN_PATTERNS` 只认 `P|TBD|D|R|C|J|N|S|A|W|V|Q`，`// F1：…` 这类前缀编号既不在候选面也不在任何盲区 grep 里。收口时补跑 `grep -rnE '//\s*[A-Z][0-9]{1,2}[：:]' packages/<pkg>/src packages/<pkg>/tests`。

## 收尾报告（C-B11）

> 读数采集于 `ffb0af2..6aa8ebc`（本 spec 十批提交，共 25 个提交中的后 10 个）。基线取 `logs/comments-lint-C-B0.log`（2026-10-27 12:01）。

### 一、十批「前 → 后」总表

| 批 | 包 | 文件 | +/− | 全仓 `no-plan-coordinate` | 本包 | 候选块（本包） | DOC-3 缺口（本包） | 提交 |
|---|---|---|---|---|---|---|---|---|
| 基线 | — | — | — | 275 | — | 1507 | 88 | — |
| C-B1 | dsh-cost-panel | 66 | +845/−1000 | 275 → 215 | 60 → 0 | 375 → 0 | 2 → 0 | `4130914` |
| C-B2 | dsh-git-worktree | 74 | +834/−844 | 215 → 172 | 43 → 0 | 290 → 0 | 18 → 0 | `3c2e0dd` |
| C-B4 | dsh-open-in-editor | 47 | +434/−441 | 130 → 102 | 28 → 0 | 153 → 0 | 20 → 0 | `d0f9209` |
| C-B6 | dsh-session-notification | 28 | +326/−330 | 61 → 41 | 20 → 0 | 118 → 0 | 4 → 0 | `9806730` |
| C-B8 | dsh-figma-mcp | 29 | +100/−102 | 21 → 18 | 3 → 0 | 38 → 0 | 0 → 0 | `8086b3b` |
| C-B9 | dsh-plugin-shared | 23 | +121/−89 | 18 → 7 | 11 → 0 | 31 → 0 | 12 → 0 | `dab6340` |
| C-B10 | dsh-ui-plus | 15 | +95/−88 | 7 → **0** | 7 → 0 | 22 → 0 | 5 → **0** | `6aa8ebc` |

变更史：基线 6 → C-B1 后 2（本包 4 清零）→ C-B2 起恒 0。

### 二、四项终态（12.1）

| 项 | 判据 | 实测 | 结论 |
|---|---|---|---|
| `no-plan-coordinate` 全仓 | 0 | 0（基线 275） | ✅ |
| `no-change-history` 全仓 | 0 | 0（基线 6） | ✅ |
| 候选块（`packages/**` 口径） | 0 或逐条登记 | **1**，全部为已登记例外（见下） | ✅ 判定后接受 |
| DOC-3 合计 | 0 | 0（基线 88） | ✅ |
| `pnpm -r typecheck` | exit 0 | `exit=0`（`logs/comments-final-typecheck.log`） | ✅ |

**候选块残差判定**（全仓脚本读数 75 的构成）：

- `scripts/**` = **7 块**：全是 `docs/门禁规范.md` §1 / §3 的**现行章节号**，且任务卡边界明列「不改 `scripts/**`」。→ 边界外 + 非计划坐标。
- `logs/review-head-client/*` = **66 块**：某次 review 时导出到 `logs/` 的源码副本；`logs/` 整个目录未被跟踪（`git status` 恒为 `?? logs/`），不入库、不是源码面。→ 扫描口径外。

### 三、其余规则「只降不升」核对（基线 vs 终态）

| 规则 | 基线（C-B0） | 终态 | |
|---|---|---|---|
| `dsh(no-plan-coordinate)` | 275 | 0 | ↓275 |
| `dsh(no-change-history)` | 6 | 0 | ↓6 |
| `dsh(no-as-never)` | 179 | 179 | 持平 |
| `dsh(no-any)` | 101 | 101 | 持平 |
| `eslint(no-unused-vars)` | 16 | 16 | 持平 |
| `eslint(no-console)` | 8 | 8 | 持平 |
| `dsh(no-default-export)` | 8 | 8 | 持平 |
| `eslint(eqeqeq)` | 2 | 2 | 持平 |
| `unicorn(no-useless-spread)` | 17 | 17 | 持平 |
| `unicorn(no-useless-fallback-in-spread)` | 8 | 8 | 持平 |
| `eslint(no-unsafe-optional-chaining)` | 5 | 5 | 持平 |
| `eslint(no-irregular-whitespace)` | 5 | 5 | 持平 |
| `unicorn(prefer-string-starts-ends-with)` | 4 | 4 | 持平 |
| `eslint(no-control-regex)` | 2 | 2 | 持平 |
| 其余 3 项（各 1 条） | 1 / 1 / 1 | 1 / 1 / 1 | 持平 |
| **总条数** | **639** | **358** | ↓281 = 275 + 6 |

### 四、例外清单抽查（每批 ≥ 3 条，共 16 条 + 2 个类目）

逐条抽查用 `git log -S"<片段>" ffb0af2..HEAD -- <文件>`：**输出为空**即该串在十批范围内从未被增删（= 确未改动）。14 条逐条抽查全部 `OK`，含：C-B1 的 `dsh ≥ 0.1.7`、C-B2 的 `R-2-CM-PKG-1`、C-B7 的 `含 C0/DEL 控制字符` 与 `装配组 A1–A4`、C-B8 的 `§5.1 的 6 个入口` / `#02 映射表不漂移` / `（v0.6.0）`、C-B9 的 `裁决 A1 守卫` / `应已从类名契约移除` / `TS2664`、C-B10 的 `裁决 A2 · C5` / `R-1-CM-RT-14` / `dsh-ui-plus v0.3.0`。

两个类目级验证：
1. **`.module.css` 零改动**：`git diff --stat ffb0af2..HEAD -- '*.module.css'` 空（Out of Boundary 守住）。
2. **除注释外零改动**：对十批涉及的 **412 个 `.ts`/`.tsx` 文件**，把 `ffb0af2` 版本与 HEAD 版本各自用状态机剥离注释（`//`、`/* */`、字符串/模板字面量内的不计）后逐字比对，**差异文件数 = 0**。这一步覆盖了 diff 行级过滤抓不到的 JSX 注释 `{/* … */}` 与行尾注释（行级过滤曾把 204 行 JSX/行尾注释误判为非注释行）。

### 五、边界核对（12.2）

- 十批提交的产物改动全在 `packages/**`；唯一非产物改动是每批的 `.kiro/specs/spec-standard-comments/tasks.md` 勾选与 Notes（计划记账，不属产物）。
- `git diff --stat ffb0af2..HEAD -- docs scripts .oxlintrc.json .gitignore package.json pnpm-lock.yaml` → **空**。
- 未执行 `pnpm install` / `pnpm build`；未重建 `lib/**`。

### 六、本 spec 未消除的残留（交接，不回写 `docs/todo/**`）

1. **判定器只认 7 种坐标形态**：`PLAN_PATTERNS`（候选脚本）与 oxlint `dsh(no-plan-coordinate)` 合起来只覆盖 `§`、`模块/任务 NN`、`P-NN`、`TBDn`、`D/R/C/J/N/S/A/W/V/Q` + 数字、`波 X` 等七类。**新增一个形如 `D7` 的引用不会被拦**；本 spec 期间实测到的四类盲区（CJK 前导 `任务 NN`、英文 `module 0X`、裸模块号 `01`、`F1` 前缀编号）都是靠每批额外 grep 补的，不在门禁能力内。
2. **`R-1-CM-DOC-3` 条款正文与四形态的落差**：条款要求「`src` 模块首部 JSDoc + `@module`」，实际四形态是 `src/<half>/…`、`src/client/index.ts`、`src/index.ts`、`src/version.ts`；`docs/standards/` 里的条款正文没写出这四种派生规则，执行期只能靠 `design.md` → C2 与批次实测校正。
3. **`DOC-4` / `DOC-6` / `DOC-7` 未做**：本次只做 `DOC-3`（模块首部）与注释坐标治理；`DOC-4`（文档与代码同步）、`DOC-6`、`DOC-7` 不在本 spec 范围内，未评估。

### 七、过程性结论（供后续同类 spec 复用）

十批共 21 次评审（其中 8 次驳回后整改：C-B3 ×3、C-B4 ×1、C-B6 ×2、C-B7 ×1、C-B8 ×2、C-B9 ×3、C-B10 ×3）。**驳回点全部落在扫描器看不见的面上**：臆造的现状断言、机械清理留下的半句/失实指向、为让读数归零而改写的正常文本。机械读数（两族归零、候选归零、DOC-3 归零）从未成为驳回原因——它们是必要条件，不是充分条件。

