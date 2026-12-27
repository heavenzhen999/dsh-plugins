# 实现计划：spec-standard-types

> **提交切分**以 `design.md` → C11 批次台账 为准：T-B3 … T-B9 `dsh-git-worktree`（仓根两个脚本随 T-B9 落地），一包一次提交，共七次提交；T-B0 是全仓取证（不单独提交），T-B10 是收尾复核（不单独提交）。批号与 `spec-standard-comments` 的 `C-B1`–`C-B11`、`spec-standard-shared-surface` 的 `SS-B1`–`SS-B6` **不共用、不复用**，但同名包顺序一致——三处一律带各自 spec 的前缀，禁止只写 `B1`。
>
> **顺序执行，不标 `(P)`**：验收口径 ① 是**全仓单次** `oxlint packages scripts` 读数，`git commit` 与「每批开工前重采基线」都是共享可变资源；两批并发时 A 批的「后读数」会含 B 批的改动，需求 7.3 的单调下降门会误判。故本 spec 全部串行推进；任务顺序即依赖顺序。
>
> **退出码口径**：`pnpm exec oxlint …` 在本 spec 进行期间**恒返回 1**（其它族存量未清：注释、格式、`check:repo` 其余段）。本 spec 的判定口径是**六条规则的条数下降**，不是退出码 0。唯一要求退出码 0 的是每包 `pnpm -C packages/<pkg> typecheck`、每包 `pnpm -C packages/<pkg> test` 与收尾的 `pnpm -r typecheck`。
>
> **验收命令形态**（`docs/门禁规范.md` §2/§4 + roadmap Constraints）：每条命令输出 ≤ 40 行且以退出码结尾；门禁类把全文落 `logs/`，终端只回退出码与尾部 10 行；清单类只回条数。`logs/` 被根 `.gitignore` 忽略，故关键读数必须写进提交说明。
>
> **前置**：上游 `spec-standard-config-base`、`spec-standard-structure`、`spec-standard-comments` 已落地（格式化基线、终态路径、注释终态）。若未落地仍可推进 T-B1–T-B3（A 类删除与注释无交集），但必须先在 1.1 重采基线；`design.md` 的 82 文件清单与第七类的 19 文件清单都是生成期读数，不是验收数字。
>
> **第七类（`R-1-CM-TYPE-4`）**：判定器读数 **38 处**、真实 **44 处 / 22 文件**（差 6 处是判定器漏判的多行导入收尾行，见 1.1 笔记 ①），按 `design.md` → C12 处置，**并入 T-B4 / T-B5 / T-B9 三个批次落地**（不另开批次、不产生二次提交）。逐包真实分布（1.3 重采，`design.md` C11 的 13/1/23 = 37 是生成期旧数）：`dsh-cost-panel` **18 处 / 9 文件**、`dsh-git-worktree` **25 处 / 12 文件**、`dsh-figma-mcp` **1 处 / 1 文件**（`.mjs` 构建脚本导入，按例外登记、不改）。改写面 = **43 处 / 21 文件**（44 − 1 例外）。收尾段读数应为 `R-1-CM-TYPE-4` 1 处（例外）+ `R-1-CM-TYPE-6` 3 处 = `imports` 段 4 处。
>
> **安装与构建**：本 spec 不改依赖、不改配置，**全程不跑** `pnpm install`、`pnpm build`、全量 `pnpm test`（逐包 `pnpm -C packages/<pkg> test` 可以跑，它是需求 6.2 的唯一证据来源）。
>
> **判据先于执行**：每处断言按 `design.md` → C1 的 A → M1 → M2 → M3 → M4 顺序判；判据是「删掉断言后该包 `typecheck` 报错里点名的目标类型归谁」。拿不准时先实跑 typecheck，再决策；**不许凭印象选手法**。
>
> **硬边界（每批都查）**：只改类型写法、默认导出行、未使用声明与日志出口；出现业务逻辑、字符串字面量、路径、配置、注释整段改写即回滚该处。删断言后仍需改被依赖模块公开签名的，停下进候选表（`design.md` → C6），不得自行改签名。
>
> **提交前复核（每批都做）**：`git diff -U0 packages/<pkg>` 逐文件看一遍；再跑一次 `grep -rn 'as never' packages/<pkg> | wc -l` 应为 0（挂起批不提交，故该批不存在例外）。
>
> **提交说明模板（四段，固定）**：
> `① 批号与包名（T-B<n> · <pkg>）` / `② 前 → 后读数：AS <a>→<b>；ANY <c>→<d>；DEF <e>→<f>；UNU <g>→<h>；CON <i>→<j>；EQ <k>→<l>；EXT <m>→<n>（**真实读数**，口径见 1.3 台账 G 段：宽松正则排除 `lib/types/`；`check-repo` 的 `R-1-CM-TYPE-4` 判定器数只作对照）` / `③ 断点清单：<文件>:<行> 原断言遮蔽的断点层（宿主服务面 / 平台组件 props / Node HTTP / 平台工具定义 / 内部入参）+ 采用手法（A / M1 / M2 / M3）+ 「原契约断在哪」一句` / `④ 边界声明：只改类型写法与日志出口；未跑 pnpm install / build / 全量 test；候选表条目：<编号或「无」>`。

## 验收命令口径（所有任务卡复用这六组）

**① 六条读数（批前 / 批后）**

```sh
# 仓库根；单包口径把 packages scripts 换成 packages/<pkg>
pnpm exec oxlint --config .oxlintrc.json --format=unix packages scripts > logs/types-lint-<批号>.log 2>&1; echo "exit=$?"
for r in no-as-never no-any no-default-export no-unused-vars no-console eqeqeq; do
  printf "%s=%s " "$r" "$(grep -c "($r)" logs/types-lint-<批号>.log)"; done; echo
```

尾部只回这六个数字（合计应等于 `grep -c 'Error/' logs/...`）。

**② 单包 typecheck（只回退出码）**

```sh
pnpm -C packages/<pkg> typecheck > logs/types-tc-<pkg>.log 2>&1; echo "exit=$?"; tail -5 logs/types-tc-<pkg>.log
```

**③ 反作弊：`as unknown as` 计数不增（基线 300，含 1 处 `as unknown as never`）**

```sh
grep -rn 'as unknown as ' packages/ | wc -l
```

**④ 单包测试基线（只回退出码与通过/跳过数）**

```sh
pnpm -C packages/<pkg> test > logs/types-test-<pkg>.log 2>&1; echo "exit=$?"; grep -E 'Tests +[0-9]+' logs/types-test-<pkg>.log | tail -1
```

**⑤ 残留断言扫描（该批必须为 0）**

```sh
# 判定口径：按规则计数（与 ① 同源），不用字面 grep
pnpm exec oxlint --config .oxlintrc.json --format=unix packages/<pkg> 2>&1 | grep -c 'dsh(no-as-never)'
```

**不要**用字面 `grep -rn 'as never' packages/<pkg> | wc -l` 作判据：它会把 `lib/` 构建产物（`*.js.map`）与注释里的「`as never`」字样一起算进来。T-B1 实测该包字面计数 = **2**、真断言 = **0**（1 处 `lib/client.js.map`、1 处 `src/client/components/settings/register.ts:54` 的注释文字）。若确需 grep 形态：`grep -rn --include='*.ts' --include='*.tsx' --exclude-dir=lib 'as never' packages/<pkg> | grep -vE ':[0-9]+:[[:space:]]*(//|\*)' | wc -l`。

**⑥ 残留 console 扫描（该批必须为 0）**

```sh
# 判定口径：按规则计数（`no-console` 的 override 只覆盖 packages/*/src，即本口径的判定面）
pnpm exec oxlint --config .oxlintrc.json --format=unix packages/<pkg> 2>&1 | grep -c 'eslint(no-console)'
```

同理，字面 `grep -rn 'console\.' packages/<pkg>/src` 会把注释里出现的 `console.` 字样算进来。

**⑦ 第七类读数（`R-1-CM-TYPE-4`，批前 / 批后）**

```sh
node scripts/check-repo.mjs imports > logs/types-imports-<批号>.log 2>&1; echo "exit=$?"
printf "TYPE4=%s TYPE6=%s\n" "$(grep -c 'R-1-CM-TYPE-4' logs/types-imports-<批号>.log)" "$(grep -c 'R-1-CM-TYPE-6' logs/types-imports-<批号>.log)"
```

尾部只回这两个数字。1.1 已重采：**`TYPE4=38 TYPE6=3`**（段读数 **41**），终态 **`TYPE4=1 TYPE6=3`**（段读数 **4**）——那 1 处就是 C12 例外清单里的 `.mjs` 脚本导入。**判定器读数只作对照，改写面一律按 1.1 的真实清单 43 处 / 21 文件推进**（判定器漏判 6 处多行收尾行，其中 2 处在 `dsh-cost-panel/src/host/usage/usage-index.ts` 生产源）。单包口径：`node scripts/check-repo.mjs imports 2>&1 | grep -c "packages/<pkg>/.*R-1-CM-TYPE-4"`。

## 任务

- [x] 1. 取证与口径预演（T-B0，不单独提交）
- [x] 1.1 重采六条基线、逐包测试基线与 typecheck
  - 跑验收口径 ①（全仓）与 ③，把六条计数、逐包分布、`as unknown as` 计数写进工作记录。
  - 跑 `pnpm -r typecheck` 确认十包退出码 0（唯一「改前也必须绿」的读数）。
  - **逐包跑验收口径 ④**（十个包各一次），把每包的通过/跳过数记成一张「包 → 通过数/跳过数」基线表；后续每批的「测试通过数与基线一致」只认这张表。
  - 跑验收口径 ⑦（全仓），记录 `TYPE4` / `TYPE6` 两个数与逐包分布（`design.md` → C12 的落点表），并与 `design.md` 的 19 文件清单逐一比对；差异以本次重采为准。
  - 采注释面基线（需求 6.9 的唯一判据）：`pnpm exec oxlint … packages scripts | grep -c 'dsh(no-plan-coordinate)'` 与 `… | grep -c 'dsh(no-change-history)'` 两个数落 `logs/types-lint-B0.log`；收尾要求这两个数与本次相等（不上升）。
  - 与 `design.md` 的 82 文件 / 314 处清单（六类）与 19 文件 / 37 处清单（第七类）逐一比对；有差异（上游批次已改过同文件）时以本次重采值为准，并把差异记进 1.3 的台账。
  - 完成态：六条计数 + 逐包分布 + 第七类 `TYPE4`/`TYPE6` 两个数 + 注释两族两个数 + 十包测试基线表 + `pnpm -r typecheck` 退出码 0 齐备。
  - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1, 6.1, 6.2, 6.7, 6.9, 8.1_
- [x] 1.2 判定阶梯干跑预演（只读，不改代码）
  - 取一个 A 类样本（`dsh-git-worktree/tests/host/tools.spec.ts`）与一个 M2 样本（`dsh-open-in-editor/tests/host/open-list.spec.ts`），在副本上删掉断言后跑 typecheck，确认「零报错」与「报错点名本包具名面」两种结论与 `design.md` C1 的判据一致。
  - 取 Node 面一处（`dsh-session-notification/tests/host/voice-endpoint.spec.ts`），实跑 `res as ServerResponse`，确认得到 `TS2352`（证明 M4 的具名断言退路不存在），把报错首行抄进台账。
  - 全部探针改回原样，复跑 `pnpm -r typecheck` 退出码 0、验收口径 ① 计数回到 1.1 的值。
  - 完成态：三类结论各有一条实测证据，探针净副作用为零。
  - _Requirements: 1.2, 1.3, 1.4_
- [x] 1.3 落定批次台账与提交说明模板
  - 建九批的行（包名、六读数、断点清单、候选表条目、测试基线数），每批一行；把「开工前重采」写成每批第一步。
  - 预备三份清单：候选表（CAND-1/CAND-2 待裁决）、「注释因删断言失真」清单、`dirName` 选项无效登记。
  - 完成态：台账可被每批直接填数，三份清单存在（前两者为空，第三者为空待填）。
  - _Requirements: 1.5, 4.5, 6.2, 6.3, 6.4, 6.6, 7.1, 7.2, 7.3, 8.1_
- [x] 1.4 候选表前置提交并取回裁决（T-B5/T-B8/T-B9 的关键路径）
  - 把 `design.md` → C6 的候选表提交给作者：CAND-1（`createVoiceHandler` 处理面，40 处）、CAND-2（两个包的路由 handler 面，13 处）各自给出「建议改法 + 兼容性论证（参数逆变）+ 备选方案（测试改用真实 Node 对象）」；CAND-3/CAND-4 标注「可选扩参，无需裁决」。
  - 把裁决结果（批准 / 否决 / 待定）写进台账；**否决或待定时**：4.3、7.3、8.6 只做其余部分、对应包**整批不提交**，未达成项写进 9.2 的阻塞报告。
  - 完成态：裁决结果与时间已落台账；裁决为「待定」时后续三处任务卡按挂起分支执行。
  - _Requirements: 1.4, 1.5, 7.2_
- [x] 2. 最小三批（A 类与形态样板）
- [x] 2.3 T-B3 `dsh-ui-plus`：前后半区的 A 类 + 默认导出
  - 删 `src/client/index.ts` 的 1 处断言（`registerUiPlusSettingsCard(ctx as never, …)`）与 `tests/client/components/settings/register.spec.ts` 的 3 处——**4 处全属实 A 类**（`ClientContext` 合并 `slots` 声明后结构上满足本包具名面，方向是「宿主宽 → 本包窄」；`makeCtx()` 替身逐成员咬合，非放宽类型）。
  - `tests/smoke.spec.ts` 的 2 处：**任务卡原方案不成立**——「声明具名最小结构面（`effect` + `fiber`）」满足不了 `apply(_ctx: Context, _config: Config)` 的宿主 `Context`（实测 `TS2740` 缺 `root/events/logger/reflect` 等 **30** 个成员；直接 `as Context` 得 `TS2352`，两条具名断言路全封死）。改用 **C3 rung① 的真实实例**：`const minimalCtx = new Context()`（cordis 真实构造器；本包 `devDependencies` 已有、仓内 10 个 tests 文件同款先例）+ `{ enabled: { get: () => false } }`（`Volatile<T>` 的公开面就是 `{ get(): T }`，类型合法、非作弊）。**零 src 签名改动**，故不进候选表。
  - 删 `src/client/components/settings/ui-plus-settings-card.tsx` 的默认导出（零默认导入方）。
  - 完成态：该包 `no-as-never` 与 `no-default-export` 为 0，typecheck 退出码 0，测试通过数与基线一致。
  - _Boundary: C1, C3 DoubleFace, C8_
  - _Requirements: 1.2, 1.3, 3.1, 3.2, 3.3, 6.1, 6.2_
- [x] 3. 手法定型批（T-B4 `dsh-cost-panel`）
- [x] 3.1 平台工具定义面 spike（决定 M3 形态，只改一处）
  - 只改 `src/host/tools.ts` 的 `opencode_go_quota` 一处：`parameters`/`output` 以 `as const satisfies ParameterSchemaSpec` 固定，handler 按平台泛型声明；先试「零断言」，不行再落具名适配函数（函数内允许一处具名断言）。
  - 跑 `pnpm -C packages/dsh-cost-panel typecheck` 与 `pnpm -C packages/dsh-cost-panel exec vitest run tests/host/tools.spec.ts`；记录采用哪一形态与理由。
  - 若两形态都失败：停手，把该处进候选表（这是唯一允许新增候选的情形），本子任务记 FAIL，并把结论传给 3.3 与 4.2。
  - 完成态：一处工具定义 typecheck 通过且运行时 schema 的 JSON 投影与改造前一致（由该包既有 schema 校验用例证明）；形态结论写进台账。
  - _Requirements: 1.3, 1.7_
- [x] 3.2 跨包值边界形态落地（M1，已实测零断言）
  - 改 `src/client/components/settings/register.ts`：座位组件只声明它消费的 `t` 键、`scope` 由注册点闭包捕获、用一个具名 `typeof` 守卫收窄 `t`，守卫失败返回 `null`。
  - 确认卡 props 的键名映射结果与改造前逐键相同；`createElement` 不再有断言。
  - 完成态：该文件 `as never` 为 0，typecheck 退出码 0，该包设置卡相关用例全绿（键名不变量未被破坏）。
  - _Requirements: 1.3, 1.7, 6.2_
- [x] 3.3 M3 第二处与三个替身 spec
  - `src/host/tools.ts` 剩余 1 处按 3.1 的形态结论改（该文件共 2 处，3.1 只做了 spike 那一处）。
  - 删 `tests/host/tools.spec.ts` 的 2 处 A 类断言；`tests/client/client-inject.spec.ts`(2)、`tests/host/apply.spec.ts`(4)、`tests/host/harness-providers.spec.ts`(2) 按 M2 声明具名面。
  - 完成态：这 5 个文件的 `as never` 为 0，typecheck 退出码 0，该包工具与注入相关用例全绿。
  - _Boundary: C1, C3, C4_
  - _Depends: 3.1_
  - _Requirements: 1.2, 1.3, 1.7, 6.2_
- [x] 3.4 语言形态四小处与默认导出
  - `tests/stubs/dsh-scope.ts` 的 `..._args: any[]` 改 `unknown[]`。
  - `src/client/components/panels/anchor.ts` 的参数 `margin` 改 `_margin`；`src/host/balance/http.ts` 的 `catch (error)` 改 `catch {`。
  - `src/client/components/settings/provider-panel.tsx` 的 `!=` 改 `!==`。**措辞更正**：原写「两侧均 `string | undefined`」失准——实际形态是 `credential?.masked != null` 这个 **`!= null` 惯用法**（同时排除 `null` 与 `undefined`），直换 `!== null` 会翻转 `undefined` 分支且丢失可选链收窄。按需求 4.4 做显式转换：`credential !== undefined && credential.masked !== null`（`credential` 类型不含 `null`、`masked` 为 `string | null` 不含 `undefined`，故三个分支逐项等价）。删 `src/client/components/settings/cost-panel-settings-card.tsx` 的默认导出（零默认导入方）。
  - 完成态：该包 `no-any` / `no-unused-vars` / `eqeqeq` / `no-default-export` 均为 0。
  - _Boundary: C7, C8, C9_
  - _Requirements: 2.1, 2.4, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4_
- [x] 3.5 第七类：`dsh-cost-panel` 的 18 处 `.js` 相对导入归一（并入 T-B4 提交）
  - **按 1.3 重采的真实清单改 9 个文件 18 处**。本包三套 `.js` 相对导入读数：`design.md` → C12 落点表 **13 处 / 6 文件**（生成期旧数）、判定器实跑 **14 处 / 8 文件**、**真实 18 处 / 9 文件（判据，见台账 G 段）**。差额构成：判定器比 design 落点表多 `src/host/usage/rollup.ts`(1) 与 `src/host/pricing.ts`(1)（判定器本可判到，是**落点表漏列**），但 `tests/host/usage/usage.spec.ts` 只判到 1 处（design 记 2）；真实比判定器多 **4 处判定器真盲区**（多行收尾行）：`src/host/usage/usage-index.ts`(2，**生产源**，整个文件未被判定器看到)、`tests/host/usage/usage-index.spec.ts` 第 2 处、`tests/host/usage/usage.spec.ts` 第 2 处。逐文件：
    - `src/`（7 处 / 5 文件）：`host/usage/usage-index.ts`(2)、`host/usage/rollup.ts`(1)、`host/pricing.ts`(1)、`host/pricing-table.ts`(1)、`host/tools.ts`(2)。
    - `tests/`（11 处 / 4 文件）：`host/pricing.spec.ts`(4)、`host/pricing-table.spec.ts`(3)、`host/usage/usage.spec.ts`(2)、`host/usage/usage-index.spec.ts`(2)。
  - **只改扩展名**：`'../shared/types.js'` → `'../shared/types.ts'`；后缀按磁盘真实文件定（是 `.tsx` 就写 `.tsx`）。符号列表、`type` 修饰、引号形态、语句位置一律不动。
  - **先枚举再改**：先用 1.3 的 G 段宽松正则原样枚举全部命中行（含动态 `import()` 分支，命令与 G 段逐字一致，把 `packages/ scripts/` 换成 `packages/dsh-cost-panel`），逐行 `ls` 确认目标文件存在；**不要只用判定器**（`check-repo.mjs imports` 在本包漏 **4** 处多行收尾行；全仓共 6 处，见 1.1 笔记 ① 的逐包分解）；不做跨文件正则批量替换。
  - `packages/dsh-cost-panel/lib/types/**/*.d.ts` 下的 6 处同形态导入是 `tsc` 编译产物（`lib/` 在 `.gitignore` 内、`git ls-files` 跟踪数 0），**不改、不计入完成态**。
  - `tests/host/usage/usage.spec.ts` 的那一行若已被上游 `structure` 的 S2 改成 `.ts`，本任务按重采值少做一处（开工前以 ⑦ + 宽松正则的双读数为准）。
  - 完成态：`node scripts/check-repo.mjs imports 2>&1 | grep -c 'dsh-cost-panel/.*R-1-CM-TYPE-4'` 为 0；上述宽松正则在 `packages/dsh-cost-panel`（排除 `lib/`）计数为 0；该包 `typecheck` 退出码 0；该包 `test` 通过数与 1.1 基线一致（830/25）。
  - _Boundary: C12 RelativeImportExt_
  - _Requirements: 8.1, 8.3, 8.5, 8.6_
- [x] 3.6 T-B4 提交与读数比对
  - 跑验收口径 ①②③④⑤⑥，填台账第 T-B4 行；提交说明 ③ 段逐处记录本批 12 处断点：平台组件 props 面 ×2（`register.ts`）、平台工具定义面 ×2（`src/host/tools.ts`）、内部入参 ×8（`client-inject.spec` 2 / `apply.spec` 4 / `harness-providers.spec` 2）；A 类 2 处无断点。
  - 完成态：六读数只降不升（本包六条全归零），`EXT` 由 18（1.3 重采）降为 0，`as unknown as` 计数 ≤ 1.1 基线，提交已落地。
  - _Requirements: 1.1, 1.5, 6.1, 6.2, 7.2, 7.3, 7.4_

- [x] 4. T-B5 `dsh-figma-mcp`
- [x] 4.1 A 类 2 处 + M2 1 个 spec + 默认导出 + 未使用导入
  - 删 `tests/host/tool-registry.spec.ts`(1) 与 `tests/host/index.spec.ts`(1) 的断言（实测零报错）。
  - `tests/client/components/settings/register.spec.ts` 的快照替身补 `revision` 成员（按 M2 用 `satisfies` 对上 `SettingsScopeSnapshotFace`）。
  - 删 `src/client/components/settings/figma-mcp-settings-card.tsx` 的默认导出行；删 `tests/shared/protocol.spec.ts` 的 3 个未使用类型导入；`tests/stubs/dsh-scope.ts` 的 `any[]` 改 `unknown[]`。
  - 完成态：这 6 个文件的 `as never` / `no-any` / `no-default-export` / `no-unused-vars` 命中为 0，typecheck 退出码 0。
  - _Boundary: C1, C3, C8, C9_
  - _Requirements: 1.2, 1.3, 2.1, 2.4, 3.1, 3.2, 3.3, 4.1, 4.3_
- [x] 4.2 平台工具定义面推广（复用 3.1 的形态结论）
  - 按 3.1 定下的形态改 `src/host/tool-registry.ts` 的两处：`defineTool` 的 schema/handler 面 + `PRE_EXECUTE` 中间件的具名面（该处原先还是 `as never` 外套一层 `as unknown as () => void` 的双层逃逸，改后应同时消掉外层）。
  - 确认中间件的委托语义不变（非本包工具一律放行 `next()`）。
  - 完成态：该文件两处断言为 0 且不再有 `as unknown as`，typecheck 退出码 0，该包工具注册相关用例全绿。
  - _Depends: 3.1_
  - _Requirements: 1.3, 1.7, 6.2_
- [x] 4.3 路由 handler 面（M4，CAND-2，须 1.4 的裁决为「批准」）
  - 裁决为否决/待定时：本子任务不执行、**本批整批不提交**（4.1/4.2 的改动留在工作区，不得压过后续批），把 CAND-2 条目编号写进 9.2 的阻塞报告。
  - 批准后：把 `src/host/routes.ts` 的 handler 参数面收窄为具名结构面（`{ method?, url? }` / `{ writeHead(...), end(...) }`），删掉 `tests/host/routes.spec.ts` 的 10 处断言，确认交给 `ctx.webServer` 的注册点一行未改。
  - 完成态：验收口径 ⑤ 为 0，typecheck 退出码 0，测试通过数与基线一致。
  - _Depends: 1.4_
  - _Requirements: 1.3, 1.4, 1.7, 6.1, 6.2_
- [x] 4.4 第七类：`dsh-figma-mcp` 的唯一 1 处（`.mjs` 脚本导入，只登记不改，并入 T-B5 提交）
  - `tests/skill-bundle.spec.ts:3` 的 `'../scripts/verify-skill-bundle.mjs'` **不改**：目标是真实 `.mjs` 构建脚本（同目录有 `verify-skill-bundle.d.mts` 提供类型），改 `.ts` 会指向不存在的文件；而 `R-1-CM-RT-13` 又要求 `scripts/**` 共享模块保持 `.mjs`——两条条款在此不可同时满足，属条款边界冲突（`design.md` → C12 的例外清单）。
  - 把该处按「例外清单格式」写进本批提交说明与 9.2 的交付说明：路径 + 原文 + 判为例外的理由 + 关闭条件。
  - 完成态：`node scripts/check-repo.mjs imports 2>&1 | grep -c 'dsh-figma-mcp/.*R-1-CM-TYPE-4'` 为 1（不是 0，且不得用任何改写手段把它压到 0）；该包 `typecheck` / `test` 退出码 0。
  - _Boundary: C12 RelativeImportExt_
  - _Requirements: 8.1, 8.4_
- [x] 4.5 T-B5 提交与读数比对
  - 跑六组命令填台账；③ 段记录 Node HTTP 面的裁决状态与本批的断点层分布。
  - 完成态：提交说明写明本批是否含挂起项、`EXT` 是否为 1（唯一登记例外）、六读数只降不升；若整批挂起，台账记「T-B5 挂起 · CAND-2」。
  - _Requirements: 1.5, 1.6, 7.2, 7.3, 7.4_
- [x] 6. T-B7 `dsh-open-in-editor`
- [x] 6.1 A 类 6 处（3 个 spec）
  - 删 `tests/client/components/menu/service-face.spec.tsx`(2)、`tests/client/components/menu/service.spec.ts`(1)、`tests/client/session-path.spec.ts`(3) 的断言（实测零报错）。
  - 完成态：这 3 个文件 `as never` 为 0，typecheck 退出码 0。
  - _Boundary: C1_
  - _Requirements: 1.2_
- [x] 6.2 跨包值边界两形态（M1，共 4 处）
  - 设置卡座位按 3.2 已定型的形态改（`openInEditorSettings` + `t` 两键）。
  - 自建菜单槽的 `ctx.slots.register(meta, seat)` 两处：`meta` 与 `seat` 都已有具名类型，先把它们显式喂给 `register` 的泛型位；泛型不可达时落单点具名断言并记断点。
  - 完成态：`src/client/index.ts` 的 4 处断言为 0，typecheck 退出码 0，`tests/client/components/menu/service-face.spec.tsx` 的服务面形状用例全绿（键名与座位面未变）。
  - _Depends: 3.2_
  - _Requirements: 1.3, 1.7, 6.2_
- [x] 6.3 替身面收尾（M2，6 个文件 / 30 处）
  - `tests/client/components/settings/settings-card.spec.tsx` 的 20 处：`FakeScope` 补 `SettingsScopeFace` 成员、`mutateMock` 与 `translate` 用具名签名；负面输入用例（非法 `customCommands` 成员）按 M2 子判据④处理，不得把非法值物化成合法类型。
  - `tests/host/command-core.spec.ts` 的 4 处（`42 as never` / `null as never`）同属负面输入，按同一子判据处置。
  - `tests/host/commands.spec.ts`(2)、`tests/host/open-list.spec.ts`(2)、`tests/smoke.spec.ts`(1)、`tests/client/client-index.spec.ts`(1) 按具名最小结构面处理。
  - 完成态：该包六条规则命中为 0（含 `as never` 残留扫描），typecheck 退出码 0，测试通过数与基线一致。
  - _Requirements: 1.3, 6.2_
- [x] 6.4 T-B7 提交与读数比对
  - 跑六组命令填台账；③ 段记录跨包值边界 4 处与内部入参若干处的断点。
  - 完成态：六读数只降不升，提交落地。
  - _Requirements: 1.5, 6.1, 7.2, 7.3, 7.4_
- [x] 7. T-B8 `dsh-session-notification`
- [x] 7.1 M1 + A 类 3 处 + M2 3 处
  - 设置卡座位按 M1 定型形态改（`notificationsSettings` + `t`）。
  - 删 `tests/host/host-events.spec.ts`(2) 与 `tests/client/alpha2-compat.spec.ts`(1) 的断言；前者所在文件同时消掉全仓唯一一处 `as unknown as never`（先把外层 `as unknown as` 一并改掉，再删内层断言）。
  - `tests/client/client-inject.spec.ts`(2)、`tests/client/settings.spec.tsx`(1) 按 M2 具名面处理。
  - 完成态：除 CAND-1 那一个 spec 外，本包 `as never` 为 0；typecheck 退出码 0。
  - _Boundary: C1, C2, C3_
  - _Depends: 3.2_
  - _Requirements: 1.2, 1.3, 1.7_
- [x] 7.2 默认导出与未使用参数
  - 删 `src/client/notifications-section.tsx` 的默认导出；`src/host/host-events.ts` 的未使用参数 `approvalId` 改 `_approvalId`。
  - 完成态：`no-default-export` 与 `no-unused-vars` 在该包为 0。
  - _Requirements: 3.1, 3.2, 3.3, 4.1, 4.2_
- [x] 7.3 语音路由 handler 面（M4，CAND-1，须 1.4 的裁决为「批准」）
  - 裁决为否决/待定时：本子任务不执行、**本批整批不提交**，把 CAND-1 写进 9.2 阻塞报告。
  - 批准后：把 `src/host/voice-endpoint.ts` 的两个 handler 面（`registerVoiceEndpoint` 的 options 里那一处与 `createVoiceHandler` 的返回值）收窄为具名结构面，删掉 `tests/host/voice-endpoint.spec.ts` 的 40 处断言，确认平台注册点零改动。
  - 完成态：该包 `as never` 为 0，typecheck 退出码 0，该 spec 的 200/404/405/HEAD 断言全绿（行为未变）。
  - _Depends: 1.4_
  - _Requirements: 1.3, 1.4, 1.7, 6.1, 6.2_
- [x] 7.4 T-B8 提交与读数比对
  - 跑六组命令填台账；③ 段记录本包 40 处的断点层与裁决状态。
  - 完成态：读数只降不升，提交落地（或整批挂起并记「T-B8 挂起 · CAND-1」）。
  - _Requirements: 1.5, 1.6, 7.2, 7.3, 7.4_
- [x] 8. T-B9 `dsh-git-worktree`（最大批，含仓根脚本）
- [x] 8.1 A 类 17 处（5 个文件）
  - 删 `tests/host/tools.spec.ts`(10)、`tests/host/output-schema.spec.ts`(2)、`tests/client/fork-entry-actions.spec.ts`(1)、`src/host/tools.ts`(3)、`src/host/manager.ts`(1) 的断言（实测零报错）。
  - 完成态：这 5 个文件 `as never` 为 0，typecheck 退出码 0。
  - _Boundary: C1_
  - _Requirements: 1.2, 1.7_
- [x] 8.2 `no-any` 的 src 面 6 处
  - `src/host/commands.ts` 的 4 处外部入口（`invocation`、`agent.session.header.cwd`、`agent.session.cwd`、`agent.session.id`）按 `design.md` C7 类别 B 声明具名结构面并逐字段收窄。
  - 其余 2 处（`(ctx as any).commands`、`result.worktree as any`）按类别 C 换具名服务面 / 结果面。
  - 完成态：该文件 `no-any` 为 0，typecheck 退出码 0，命令面用例全绿（`handler` 的读取路径未变）。
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
- [x] 8.3 `no-any` 的 tests 面（一）：命令与替身
  - `tests/host/commands.spec.ts`(41)：`Record<string, any>` → 具名记录类型、`(def: any)` → 具名命令定义、`'cmd-test' as any` → 具名面、`(invocation: any) => Promise<any>` → 具名面。
  - `tests/host/manager.spec.ts`(1) 与 `tests/stubs/dsh-scope.ts`(1) 同法。
  - 完成态：这 3 个文件 `no-any` 为 0，typecheck 退出码 0。
  - _Requirements: 2.1, 2.4_
- [x] 8.4 `no-any` 的 tests 面（二）：client 与入口
  - `tests/client/client-index.spec.ts`(ANY 35 + AS 3)：`apply(ctx as any)` → 具名 ctx 替身 + `satisfies`；同文件的 3 处 `as never` 按 M2 随替身面一并删除（该文件在 8.1 的 A 类清单里不出现，此处是它唯一的归口）。
  - `tests/client/badge.spec.tsx`(1)、`tests/client/legacy-menu.spec.tsx`(1)、`tests/host/index.spec.ts`(13) 的 `vi.fn((input: any)` / `let mockCtx: any` / `handler: any` 换具名面。
  - 完成态：这 4 个文件 `no-any` 与 `as never` 均为 0，typecheck 退出码 0，测试通过数与基线一致（本子任务收口本包 client 面 50 处 `any` 与 3 处断言；`no-any` 99 处的全包收口在 8.4 完成）。
  - _Requirements: 2.1, 2.4, 2.6_
- [x] 8.5 日志出口（S1/S2/S3 共 5 处）与语言形态
  - S1：`src/index.ts` 的 `warn` 闭包直调 `ctx.logger.warn`。S2：`createWorktreeManager` 增可选 `warn` 并由组合根接线、`src/host/manager.ts` 删 console 调用、`src/host/workspace.ts` 删 console 回退（`HookContext.logger` 保持可选）。S3：`src/client/fork-entry-menu.ts` 的 2 处 `console.debug` 改 `opts.onDiagnostic?.(...)`，缺省静默。
  - 改 3 个断言 console 的用例：`tests/host/workspace.spec.ts` 的「⑧ logger 缺失时 console.warn 兜底」改为「缺失即静默且不抛」；`tests/client/fork-entry-menu.spec.tsx` 的 F1b / F1c 把 `vi.spyOn(console,'debug')` 换成传入 `onDiagnostic` 并断言调用次数。**用例数与断言条数不变**。
  - `src/host/manager.ts` 的未使用参数 `dirName` 改 `_dirName`（保留选项键）并把「该选项当前无效」填进 1.3 的登记表；删未使用变量 `sourceSessionId`；`src/client/components/base/worktree-manager-modal.tsx` 的 `==` 改 `===`（改前确认 `undefined` 分支行为不变）。
  - 完成态：验收口径 ⑥ 为 0，`no-unused-vars` 与 `eqeqeq` 在该包为 0，测试通过数与基线一致。
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 6.2, 6.5_
- [x] 8.6 替身面、Node 面收尾与仓根脚本
  - `tests/client/session-lookup.spec.ts`(1)、`tests/client/components/settings/settings-register.spec.tsx`(1) 按 M2 处理（后者另删未使用变量 `cardMeta`）。
  - `tests/host/smoke.spec.ts` 的 3 处属 M4（CAND-2）：按 4.3 已定的形态同步改；若 4.3 挂起则本批整批不提交。
  - 删仓根 `scripts/check-repo.mjs` 的未使用导入（随本批提交）。
  - 完成态：该包与两脚本的全部命中为 0（含 `as never` 与 `console` 残留扫描），typecheck 退出码 0，测试通过数与基线一致。
  - _Depends: 4.3_
  - _Requirements: 1.3, 4.1, 4.3, 6.1, 6.2_
- [x] 8.7 第七类：`dsh-git-worktree` 的 25 处 `.js` 相对导入归一（并入 T-B9 提交）
  - **按 1.3 重采的真实清单改 12 个文件 25 处**；`design.md` → C12 的「23 处」是**判定器视图**，漏 2 处（均在 `tests/`，是多行导入的收尾行）：`core/worktree-list.spec.ts` 实为 2 而非 1、`core/management-view.spec.ts` 实为 2 而非 1。逐文件：
    - `src/`（9 处 / 3 文件）：`host/core/management-view.ts`(2)、`host/manager.ts`(6)、`host/workspace.ts`(1)。
    - `tests/`（16 处 / 9 文件）：`host/smoke.spec.ts`(3)、`host/manager.spec.ts`(2)、`host/workspace.spec.ts`(2)、`host/core/for-each-ref.spec.ts`(2)、`host/core/management-view.spec.ts`(2)、`host/core/worktree-list.spec.ts`(2)、`host/git.spec.ts`(1)、`host/routes.spec.ts`(1)、`host/core/repo-root.spec.ts`(1)。
  - **只改扩展名**，其余一字不动；后缀按磁盘真实文件定。**先枚举再改**：用 1.3 的宽松正则枚举（`grep -rnE --include='*.ts' --include='*.tsx' "from ['\"]\.{1,2}/[^'\"]*\.js['\"]" packages/dsh-git-worktree | grep -v '/lib/types/'`），逐行 `ls` 确认目标存在，再落手；**不要只用判定器**（漏 2 处收尾行）。
  - `packages/dsh-git-worktree/lib/types/**/*.d.ts` 下的 4 处同形态导入是 `tsc` 编译产物，**不改、不计入完成态**。
  - 本包 `typecheck` 是唯一断链判据（该包 `tests/**` 在 `include` 内，漏改必报 `TS2307`）。
  - 完成态：`node scripts/check-repo.mjs imports 2>&1 | grep -c 'dsh-git-worktree/.*R-1-CM-TYPE-4'` 为 0；上述宽松正则在 `packages/dsh-git-worktree`（排除 `lib/`）计数为 0；该包 `typecheck` 退出码 0；该包 `test` 通过数与 1.1 基线一致（919/36）。
  - _Boundary: C12 RelativeImportExt_
  - _Requirements: 8.1, 8.3, 8.5, 8.6_
- [x] 8.8 T-B9 提交与读数比对
  - 跑六组命令填台账；③ 段记录本包 133 处的断点分布（A 类 17 处无断点；`any` 99 处按类别 B/C 记；console 5 处按 S1/S2/S3 记）。
  - 完成态：六读数中本包五项归零、`EXT` 由 25（1.3 重采）降为 0，`as unknown as` 计数不高于基线，提交落地（或整批挂起并记「T-B9 挂起 · CAND-2」）。
  - _Requirements: 1.5, 1.6, 7.2, 7.3, 7.4_
- [x] 9. 收尾复核（T-B10，不单独提交）
- [x] 9.1 全量读数与等价性核对
  - 跑验收口径 ①（全仓）确认六条全部为 0；跑 ③ 确认 `as unknown as` **= 295 行 / 304 处**（基线 300 行 / 310 处。轨迹：**T-B5** 删 `dsh-figma-mcp/src/host/tool-registry.ts` 的 `as unknown as () => void` → 299 行；**T-B6** 删两处逃逸本体（`(ctx as unknown as HostLoggerContext)`、`vi.fn(...) as unknown as ReturnType<typeof vi.fn>`）→ **297 行 / 307 处**；**T-B7** 删 `dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx` 的 `mutateMock` fallback 断言（随 `MutateFn` 具名面退场）→ **296 行 / 306 处**；**T-B8** 删 `tests/host/host-events.spec.ts:85` 的 1 行 2 处 → **295 行 / 304 处**。口径是**行数**（`grep -rn | wc -l`，含 `lib/` 的 7 行），不含 `lib` 时为 288 行 / **291 处**（T-B10 实测；此前写的「297 处」是把含 `lib` 与不含 `lib` 两口径混算的错值，`lib/` 段自身为 7 行 / 13 处，295−288=7、304−291=13 自洽）。原写「预期恰为 299 / 296」两版都曾漏算：第一版漏 T-B5 与 T-B6 的 3 处，第二版漏 T-B7 这 1 处、并漏了 T-B8 之后的处数重算）；跑 `pnpm -r typecheck` 确认十包退出码 0。
  - 跑验收口径 ⑦（全仓）：`TYPE4` 必须为 **1**（唯一登记例外，见 C12 例外清单）、`TYPE6` 为 3（归 `spec-standard-shared-surface`），即 `imports` 段 4 处；`EXT` 若为 0，说明有人改动了那处 `.mjs` 导入（越界，须回滚）。
  - **注释面非回归门（需求 6.9）**：重跑 `grep -c 'dsh(no-plan-coordinate)'` 与 `grep -c 'dsh(no-change-history)'`，两个数必须与 1.1 采的基线**相等**（不上升）。两族归零是上游 `spec-standard-comments` 的事，本 spec 只保证不把它们改坏；任一上升即定位到本 spec 改动过的那句紧邻注释并回滚。
  - 对已提交的包逐个跑 ④，与 1.1 的逐包基线表比对通过/跳过数（唯一允许的差异是 3 个 console 用例的断言目标变化，通过数应不变）。
  - 完成态：六读数全 0、`EXT`=1 且 `TYPE6`=3、注释两族计数与基线相等、typecheck 全绿、已提交包的测试通过数与基线逐包一致。
  - _Requirements: 1.1, 1.6, 2.1, 3.1, 4.1, 5.1, 6.1, 6.2, 6.9, 7.5, 8.1, 8.2_
- [x] 9.2 交付物落稿与阻塞点报告
  - 汇总候选表（CAND-1 / CAND-2 的裁决结果与最终形态、CAND-3 / CAND-4 的「无需裁决」结论）。
  - 汇总「注释因删断言失真」清单（每处：文件:行、原文片段、改动后的一句事实修正）与「`dirName` 选项无效」登记。
  - 汇总第七类的例外清单：唯一 1 处（`dsh-figma-mcp/tests/skill-bundle.spec.ts:3` 的 `../scripts/verify-skill-bundle.mjs`）+ 为何不能改成 `.ts`（`R-1-CM-RT-13` 与 `R-1-CM-TYPE-4` 的条款边界冲突）+ 关闭条件（条款维护流程或把纯函数搬到 TS 侧）。**这一处是全仓 `check:repo` 归零的最后一块**，必须在报告里点名，不得混在「已归零」里。
  - 若有批因裁决挂起：写出阻塞点原文与未达成项，不冒充完成。
  - 完成态：四份清单齐备（候选表裁决 / 注释失真 / `dirName` 无效 / 第七类例外）；未达成项逐条列出并附阻塞原因。
  - _Requirements: 1.4, 1.5, 4.5, 6.6, 6.8, 7.6, 8.4_

## Implementation Notes

### 1.1 整改轮 1（2026-10-28）· 第七类双读数、`as unknown as never` 计数口径与 `usage.spec.ts` 归因修正

> 本节为整改轮新增条目，不改动上方任何既有任务卡。所有数字均为本轮**自行重采**（命令随条目给出），不沿用评审给出的数。

#### ① 第七类（`R-1-CM-TYPE-4`）必须记**双读数**：判定器读数 ≠ 真实读数

盲区机理：`scripts/lib/repo.mjs` 的 `parseImports()`（L122–L145）是**逐行**正则 `/^\s*(import|export)\s+(type\s+)?(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/g`，要求匹配从**行首**的 `import|export` 开始，因此多行 import / export 的**收尾行** `} from '…js'` 全部漏判；动态 `import('…js')` 由独立的 `dyn` 正则处理，**不漏**。

- **判定器读数**（`node scripts/check-repo.mjs imports`）：`TYPE4=38`、`TYPE6=3`，段合计 41。
- **真实读数**：**44 处 / 22 文件**，分解为 **同行 36 + 多行收尾行 6 + 动态 `import()` 1 + `.mjs` 1**：
  - 同行 36：`grep -rn "from '\.[^']*\.js'" packages/*/src packages/*/tests --include='*.ts' --include='*.tsx' | wc -l` → 42（= 同行 36 + 收尾行 6），减去收尾行即 36；
  - 多行收尾行 6：`grep -rn "^\s*} from '\.[^']*\.js'" … | wc -l` → 6；
  - 动态 1：`dsh-cost-panel/tests/host/pricing.spec.ts:44` 的 `await import('../../src/host/pricing.js')`（判定器**已判到**，非盲区）；
  - `.mjs` 1：`dsh-figma-mcp/tests/skill-bundle.spec.ts:3` 的 `'../scripts/verify-skill-bundle.mjs'`（C12 例外，不改）。
- **判定器漏判的 6 处多行盲区**（`路径:行` + 原文）：

| # | 路径:行 | 原文 | 位置性质 |
| --- | --- | --- | --- |
| 1 | `packages/dsh-cost-panel/src/host/usage/usage-index.ts:27` | `} from './event-source.js'` | **生产源码**（`import { … } from './event-source.js'` 的收尾行） |
| 2 | `packages/dsh-cost-panel/src/host/usage/usage-index.ts:37` | `} from './event-source.js'` | **生产源码**（`export type { … } from './event-source.js'` 的收尾行） |
| 3 | `packages/dsh-cost-panel/tests/host/usage/usage-index.spec.ts:23` | `} from '../../../src/host/usage/usage-index.js'` | 测试 |
| 4 | `packages/dsh-cost-panel/tests/host/usage/usage.spec.ts:21` | `} from '../../../src/host/usage/usage-index.js'` | 测试 |
| 5 | `packages/dsh-git-worktree/tests/host/core/management-view.spec.ts:14` | `} from '../../../src/host/core/management-view.js'` | 测试 |
| 6 | `packages/dsh-git-worktree/tests/host/core/worktree-list.spec.ts:16` | `} from '../../../src/host/core/worktree-list.js'` | 测试 |

- **判定**：第七类**一律记双读数**——「判定器 38 / 真实 44 处 22 文件」。**T-B4 与 T-B9 的改写面、以及逐批「该包 `EXT` 降为 0」的判据，以真实清单为准**；判定器归零（`TYPE4=1`）是必要不充分条件，`EXT` 计数若只认判定器会漏掉生产源码里的 2 处。

#### ② `as unknown as never` 是 **1 行 2 处**，不是 1 处

- `grep -ro 'as unknown as never' packages/ | wc -l` → **2**，两处同在 `packages/dsh-session-notification/tests/host/host-events.spec.ts:85` 的**同一条语句**上：`route.handler({ method, url } as unknown as never, res as unknown as never)`。
- 基线 `as unknown as` 三口径实测：③ 口径 `grep -rn 'as unknown as ' packages/ | wc -l` → **300**，其中 `lib/*.js.map` **7 行（13 个出现）**、源码面（`--include='*.ts' --include='*.tsx'`）**293 行**；按出现次数计为全仓 310 / 源码面 297。
- **删该语句后的期望值**（必须写明口径，否则会算错）：
  - ③ 口径是**行数**口径（`grep -c` 一行命中多次仍计 1）。该语句只有 1 行，删掉它 → **300 → 299**。
  - 若改按**断言处数**口径，基线应为 310 → 删后 308。
  - **评审给出的 298 = 300 − 2**，是把行数口径的 300 当作断言数再减 2，两种口径都对不上（行口径 −1 = 299，断言口径 −2 = 308），故本条目**不采 298**。
- **由此改正**：需求 1.2 与 `tasks.md` 9.1（第 310 行附近）的「含 **1 处** `as unknown as never`，故删后**恰为 299**」——「299」在 ③ 口径下**仍然成立且可达**，真正错的是「1 处」这个前提，应改为「**1 行 2 处**」；`as never`（① 口径 `no-as-never`）的下降量因此是 **2**，不是 1。

#### ③ `usage.spec.ts` 的「design 记 2 / 实测 1」是**判定器漏判**，不是上游改写

- `grep -n "\.js'" packages/dsh-cost-panel/tests/host/usage/usage.spec.ts` → **2 行**：`:14`（`import type { TokenUsage } from '../../../src/shared/types.js'`）与 `:21`（`} from '../../../src/host/usage/usage-index.js'`）。
- 判定器对该文件只报 **1** 处（`:14`），`:21` 是多行收尾行 → 落在 ① 的盲区里。
- 故 `design.md` C12 落点表给该文件的「2」是**对的**；表中那句「其中 1 处由上游 `structure` 的 S2 顺带改写，开工重采时可能只剩 1 处」**不成立**，应删除；实测记录为「真实 2 / 判定器 1，差 1 为判定器漏判」。

#### ④ 需求 8.2 的 `imports` 段开工值按重采记 **41**（`TYPE4 38 + TYPE6 3`），终态 4 不变

- `tasks.md` 验收口径 ⑦ 原写「基线 `TYPE4=37 TYPE6=3`（若上游已改写 `usage.spec.ts` 则为 `36/3`）」——两处都不成立：实测 `TYPE4=38`（不是 37，也不是 36），`TYPE6=3`；段读数开工值 = **41**，不是 `design.md`/`requirements.md` 写的 40。
- 终态不变：`TYPE4=1`（唯一登记例外：`.mjs` 脚本导入）+ `TYPE6=3` = 段读数 **4**。改写面按 ①的真实清单 43 处（44 − 1 例外）推进。

#### ⑤ 六类（`AS/ANY/DEF/UNU/CON/EQ`）与逐包基线的复核结论

- 重采：`AS=179 ANY=101 DEF=8 UNU=16 CON=8 EQ=2`，合计 **314**。按六条规则过滤后：`packages/` 下 **80 文件 / 310 处**，加 `scripts/` 两文件 **4 处**（`check-repo.mjs:19` UNU 1）= 全仓 **82 文件 / 314 处**，与 `design.md` 的汇总句**完全一致**；逐包处数（11/19、8/22、20/133、10/40、8/50、14/29、2/2、4/7、3/8）与 `design.md` 各分包标题逐项一致，无代码面差异。
- **口径说明（勿把 80 当成 design 算错）**：`design.md` 的分包表只列九个 `packages`，未单列 `scripts` 节；「分包之和 80」与「汇总 82」不矛盾——差的 2 个文件就是 `scripts/check-repo.mjs`。本 spec 的六类判定面**含 `scripts/` 的 4 处 UNU**（`tasks.md` 验收口径 ① 的路径实参就是 `packages scripts`），故一律以 82/314 为全仓基线、`packages/` 80/310 为分包基线。
- 唯一确属文档遗留的：`design.md:153` 注释「TYPE-4 的 25 处 .js 相对导入（11 文件）」与 C12 落点表（37 处 / 19 文件）不一致，按 ① 的真实清单 44 处 / 22 文件为准。
- 其它不变读数：`as unknown as`（含 `lib`）= 300；`pnpm -r typecheck` 退出码 0；十包测试合计 **3599 passed / 197 文件**，逐包退出码全 0；注释两族 `dsh(no-plan-coordinate)` / `dsh(no-change-history)` = **0 / 0**（上游已归零，收尾要求保持不上升）。

### 1.2 判定阶梯干跑预演（2026-10-28）· 三组探针实测、C1 判据第四类缺口与 TS 码不可分派

四组探针逐条实测（实现者一轮 + 评审者独立复现一轮，TS 码/位置/报错首行逐字一致）：

| 探针 | 位置 | 改法 | 退出码 | TS 码 | 点名类型 | C1 判据 |
| --- | --- | --- | --- | --- | --- | --- |
| A 类 | `dsh-git-worktree/tests/host/tools.spec.ts` 10 处 | 删 `ctx as never` → 裸传 | **0** | — | — | 成立 |
| M2a 局部返回 | `dsh-open-in-editor/tests/host/open-list.spec.ts:54` | 删 ` as never` | 2 | `TS2322` | `{ handler: (invocation: unknown) => Promise<unknown> }`（测试本地匿名面） | 成立（补第四类） |
| M2b 入参 | 同文件 `:43` | 删 ` as never` | 2 | `TS2345` | `Context`（宿主结构面，缺 root/events/logger/reflect 等 38 项） | 成立 |
| M4 Node 面 | `dsh-session-notification/tests/host/voice-endpoint.spec.ts:90` | `res as never` → `res as ServerResponse` | 2 | `TS2352` | `ServerResponse<IncomingMessage>`（缺 statusCode 等 61 项） | 成立（证据面需补论证） |

1. **C1 的 M2 判据补第四类：报错点名为「测试本地声明 / 被测模块内部未导出的匿名结构面」仍归 M2。** 2a 点名的 `{ handler: … }` 无「本包具名接口」可点——`packages/dsh-open-in-editor/src/host/commands.ts:115` 的 `CommandsServiceLike` **未 `export`**，三个字面枚举（本包具名接口 / 宿主结构面 / React props）覆盖不到。处置：走 rung①把该面抽成**具名导出类型**给测试复用（运行时签名零变化，先例是 C7 的 `WorktreeCommandDefinition`），不愿扩导出面则立 **CAND-5** 进候选表。**不得因「没有具名名字」就降级为停手或保留 `as never`。**
2. **2a 是双因子断点，必须拆开判。** 删断言后同时暴露 ① `registered` 的元素类型 `Record<string, unknown>` 过宽、② `Array.find()` 可返回 `undefined`（报错首行 `Record<string, unknown> | undefined` 两个因子都在）。最小落地形态 =「具名元素面 + 显式 `undefined` 分支」，**不是只换注解**；后续同类 21 文件 / 67 处一律先拆这两因子再选手法。
3. **TS 码不可作手法分派依据。** 实测 M2a=`TS2322`、M2b=`TS2345`、M4=`TS2352`，而 M1 主判据是 `TS2769`；同一码可跨手法（`TS2345` 既可能是 M1 槽位 `register` 入参、也可能是 M2 的宿主 `Context`）。一律按 **「报错点名的目标类型归谁」** 判，TS 码只作辅助定位。
4. **M4 的判据证据口径要收窄。** `TS2352` 只证明「直接具名断言（rung②）不可行」，**不证明「只能进候选表」**。台账每条 M4 须并列写下两条才算闭合：(a) 替身缺 `statusCode`/`statusMessage`/`strictContentLength`/`assignSocket` 等 61 成员，补全不现实；(b) 备选真实对象（`new IncomingMessage(new Socket())` / `new ServerResponse(req)` + `vi.spyOn`）的代价。
5. **A 类判据成立的两个前置必须同时核。** ① 该包 `tsconfig.json` 的 `include` 含 `tests/**/*.ts`（否则「零报错」可能是根本没检）；② 目标文件无 `@ts-nocheck`/`@ts-ignore`/`@ts-expect-error`。三份探针文件本次两条均满足，后续每个 A 类文件按此两条过。
6. **探针作业规范固化。** 探针前 `cp` 备份、探针后精确还原，并以 `git diff --stat` + `git status --porcelain` **取证入日志**（本次为「原地改 + 精确改回」，结果等价、净副作用实测为零：`git diff -- packages/` 空，10 处 `ctx as never, manager`、2 处 `as never`、18 处 `res as never` 全部原位，`ServerResponse` 出现 0 次），但探针期缺 diff 留痕，属方法可改进。
7. **复核读数**：探针全部还原后 `pnpm -r typecheck` exit=0；口径① 回到 `AS=179 ANY=101 DEF=8 UNU=16 CON=8 EQ=2`（合计 314，与 1.1 基线一致）。`logs/` 的忽略真相是根 `.gitignore` 忽略 `*.log`，**不是**忽略 `logs/` 目录，故 `git status` 仍会显示 `?? logs/`。

### 1.3 批次台账与提交说明模板（C11 / 需求 7.1、7.2、7.3、6.2、6.6、4.5）

#### A. 批次施工参数（**整 feature 统一基线**，1.3 预填；批级「前」读数仍须按 B 段每批重采，本表只作对照与填数起点）

| 批 | 包 | 六读数基线 `AS/ANY/DEF/UNU/CON/EQ` | 合计 | `EXT` 处/文件 | `test` 基线 通过/文件 |
| --- | --- | --- | --- | --- | --- |
| T-B3 | `dsh-ui-plus` | 6/0/1/0/0/0 | 7 | — | 50/7 |
| T-B4 | `dsh-cost-panel` | 14/1/1/2/0/1 | 19 | **18/9** | 830/25 |
| T-B5 | `dsh-figma-mcp` | 17/1/1/3/0/0 | 22 | 1/1（例外，不改） | 416/18 |
| T-B7 | `dsh-open-in-editor` | 40/0/0/0/0/0 | 40 | — | 351/22 |
| T-B8 | `dsh-session-notification` | 48/0/1/1/0/0 | 50 | — | 204/12 |
| T-B9 | `dsh-git-worktree` | 25/99/0/3/5/1 | 133 | **25/12** | 919/36 |
| T-B9 附带 | `scripts/check-repo.mjs` | 0/0/0/4/0/0 | 4 | — | —（随 T-B9 同一提交） |
| 不设批次 | `dsh-plugin-shared` | 0/0/0/0/0/0 | 0 | — | 141/13 |
| **合计** | 全仓 | **179/101/8/16/8/2** | **314** | **44/22**（改写 43/21） | **3599/197** |

`EXT` 分配已按 1.1 真实清单重采修正：`design.md` C11 写的「`dsh-cost-panel` 13 处 / 6 文件」「`dsh-git-worktree` 23 处 / 12 文件」是生成期读数，实测为 **18/9** 与 **25/12**，差额 7 处即判定器漏判面。`packages/*/lib/types/**/*.d.ts` 下的 10 处同形态导入是编译产物，**不进判定面、不改**。

#### B. 每批第一步（固定，写在提交说明之前）

1. **开工前重采**：跑验收口径 ①（全仓六条）与 ⑦（`imports` 段 `TYPE4`/`TYPE6`，**只作对照**），并按 **G 段唯一口径**跑宽松正则拿 `EXT` 真实前值；把六条写进 **C 表「全仓六条 前 → 后」列的前半**、`EXT` 写进 **「`EXT` `前 → 后」列的前半**；口径③ `as unknown as` 行数记入该列。**不得沿用上一批的「后」读数，也不得把 A 表当开工读数**（需求 6.7、7.3）。
2. 按 `design.md` C1 阶梯处理，每处先判后改；**边改边把该处写进 C 表的「断点清单」列**（`文件:行` + 断点层 + 手法），并把用到的候选表条目写进「候选条目」列。
3. 跑口径 ②④（该包）填 `tc` 与 `test` 列；跑口径 ⑤⑥ 作**自检**（结果不单设列，最终由「包内六条终态」列全 0 承载，⑤ 对应 AS 归零、⑥ 对应 CON 归零）。
4. **提交前重采**口径 ①（全仓）与 G 段的 `EXT` 真实后值 → 填两个「后」半格 → 判**单调下降门**：六条中任一条上升或未下降、或 `EXT` 未降到该批预定值（T-B4 由 18 → 0、T-B9 由 25 → 0、T-B5 的 1 处例外**保持不变**），即就地修，**不提交**（需求 7.3）。
5. 暂存该包改动 + `tasks.md` → 提交（说明按 D 段模板，其中 ②③④ 直接抄 C 表该行）。

#### C. 交付记录（**每批只填这一张表**，做完就地填数）

| 批 | 全仓六条 `前 → 后` | `EXT` **全仓真实** `前 → 后` | 单调下降 | 包内六条终态 | 口径② `tc` | 口径④ `test` 通过/跳过 | 口径③ `as unknown as` | **断点清单**（`文件:行` · 层 · 手法） | **候选条目** | 提交 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-B1 | `179/101/8/16/8/2` → `179/101/7/15/8/2` | `43` → `43` | ✅ 两降零升 | `0/0/0/0/0/0` | exit=0 | 103 passed / 0 skipped（19 文件，与基线一致） | 300 | `think-settings-card.tsx:156` 删默认导出（零默认导入方，不触断点）；`register.spec.ts:17` 删未使用导入项（N/A） | 无 | `b37c072` |
| T-B3 | `173/101/6/14/8/2` → `167/101/5/14/8/2` | `43` → `43` | ✅ 两降零升 | `0/0/0/0/0/0` | exit=0 | 50 passed / 0 skipped（7 文件，与基线一致） | 300 | 4 处 A 类（`client/index.ts:100`、`register.spec.ts:60/89/97`，无断点层）；`smoke.spec.ts:90` 两处 = **M2 rung① 真实实例**（`new Context()` + `{ enabled: { get: () => false } }`，断在宿主 `Context` 面 30 成员）；默认导出（零导入方） | 无 | `5f5e779` |
| T-B4 | `167/101/5/14/8/2` → `153/100/4/12/8/1` | `43` → `25`（+`.mjs` 例外 = 26） | ✅ 四降零升（ANY/DEF/UNU/EQ 各降，AS 降 14） | `0/0/0/0/0/0` | exit=0 | 830 passed / 0 skipped（25 文件，与基线一致） | 300 | **M3 平台工具定义面 ×2**（`tools.ts:244`、`:379`，零断言）；**M1 平台组件 props 面 ×2**（`register.ts` 的 `createElement` 两实参）；**M2 替身面 ×5**（`client-inject.spec:349` 具名 `CostPanelStore`、`apply.spec:519/542×2` 的 `ToolDefinition`/`JsonSchemaNode`、`harness-providers.spec:130/258` 负例运行时注入）；**A 类 3 处**（`tools.spec:624×2`、`client-inject.spec:231`）；**语言形态 5 处**（ANY/DEF/UNU×2/EQ，无断点）；第七类 18 处纯扩展名 | 无 | `5756cb0` |
| T-B5 | `153/100/4/12/8/1` → `136/99/3/9/8/1` | `25` → `25`（+`.mjs` 例外 = 26，本批不改） | ✅ 四降零升 | `0/0/0/0/0/0` | exit=0 | 416 passed / 0 skipped（18 文件，与基线一致） | 299 | **M3 平台工具定义面 ×2**（`tool-registry.ts:609/:621`，零断言且消掉外层 `as unknown as () => void`）；**M4 Node HTTP 面 ×10**（`routes.spec.ts`，走 C6 备选方案：真实 `IncomingMessage`/`ServerResponse` + spy，零 src 改动）；**M2 快照替身面 ×3**（`register.spec.ts` 用 `satisfies SettingsScopeSnapshotFace`）；**A 类 ×2**（`tool-registry.spec:886`、`index.spec:123`）；**语言形态 5 处**（UNU×3 / ANY×1 / DEF×1，无断点）；**第七类 1 处例外**（`.mjs`，不改） | **CAND-2**（已批准但改走备选方案，**未使用签名改动**） | `8c84c91` |
| T-B6 | `136/99/3/9/8/1` → `113/99/1/8/5/1` | `25` → `25` | ✅ 四降零升 | `0/0/0/0/0/0` | exit=0 | 276 passed / 0 skipped（22 文件，与基线一致） | 297 | **M1 平台组件 props 面 ×2**（`register-settings-card.ts:60`，座位只声明 `t` + 闭包捕获 scope + 具名谓词，须用平台 `SettingsScope<S>` 而非 shared 的可选面）；**M2 替身面 ×12**（`settings-card.spec:83` 的 scope、`settings-register.spec` 7、`client-index.spec:110`、`badge.spec:79`、`smoke.spec:28/52` —— 后 4 类走真实 `new Context()` + `Object.assign`）；**A 类 9 处**（`session-data.spec:103`、`usage-view-real-hook:68/69`、`usage-view:166/167`、`badge:62/63/87`、`settings-card:83` 的 `t`）；**日志出口 3 处**（S1 `index.ts` 直调 ctx.logger、S2 `session-cache.ts` 可选 logger 缺失静默、`cache-store.ts` 默认 no-op，无断点）；**DEF 2 + UNU 1** | 无 | `6e37f2e` |
| T-B7 | `113/99/1/8/5/1` → `73/99/1/8/5/1` | `25` → `25`（本批不改） | ✅ 一降零升（AS −40，恰为本包命中数；其余五条零变动） | `0/0/0/0/0/0` | exit=0 | 351 passed / 0 skipped（22 文件，与基线一致） | 296 | **A 类 6 处**（`session-path.spec:281/282/294`、`service-face.spec:196/352`、`service.spec:128`，无断点层，手法 A；`SessionId` 因上游 SDK 未安装退化为 `any`，故 `byId[sessionId]` 本就无需断言）；**M1 平台组件 props 面 ×4**（`client/index.ts:217` 的 `slots.register` 两实参 + `:247` 的 `createElement` 两实参，全零断言；卡座位只声明 `t` + 闭包捕获 scope + 具名谓词 `isTranslate`，目标面取平台 `PropsLocale<typeof NS>['t']`）；**M2 替身面 ×30**（`settings-card.spec` 20 → `CardProps['t']` + `MutateFn` + `OpenInEditorSettingsView` 具名面；`command-core.spec` 4 → 负面输入 `JSON.parse` 运行时注入；`commands.spec` 2 + `open-list.spec` 2 → 具名 `OpenCommandDefinition` + `find` 显式 `undefined` 分支；`smoke.spec` 1 + `client-index.spec` 1 → 真实 `new Context()` + `Object.assign`）；另 2 个非清单源文件属编译器强制闭合（`open-in-app-menu.tsx` 座位 `t` 收为 `unknown`、`commands.ts` 抽出 `OpenCommandDefinition` 供测试复用，运行时签名零变化） | 无 | `8bde144` |
| T-B8 | `73/99/1/8/5/1` → `25/99/0/7/5/1` | `25` → `25`（本批不改） | ✅ 三降零升（AS −48 = 本包命中数；DEF −1；UNU −1；合计 187 → **137**） | `0/0/0/0/0/0` | exit=0 | 204 passed / 0 skipped（12 文件，与基线一致） | 295 | **A 类 4 处**（`host-events.spec:85` 两处 —— 该文件 `:56` **本地声明** `handler: (req: unknown, res: unknown) => void`，故 `as unknown as never` 纯装饰，删语句本体后全仓唯一 `as unknown as never` 消失；`alpha2-compat.spec:176` 与 `client-inject.spec:241` —— `dsh-client-runtime/lib/types/client/index.d.ts:55` 的 `ClientContext = Context` 纯别名，测试 ctx 本就是 `Context` 实例）；**M1 平台组件 props 面 ×2**（`client/index.ts:268` 的 `createElement` 两实参，零断言；座位只声明 `t` + 闭包捕获 `boundScope` + 具名谓词 `isTranslate` 取 `NotificationsSectionProps['t']`）；**M2 替身面 ×2**（`client-inject.spec:335` G1c → `TS2345` 点名 `Context` 缺 34 成员，用真实 `Object.assign(new Context(), …)`；`settings.spec:610` → 原声明是**卡面**而子槽实际注入**座位件**，改具名座位面 `SeatProps`，经变异证明行为仍被钉住）；**M4 语音路由 handler 面 ×40**（CAND-1 已批准：`voice-endpoint.ts:76` 收窄为 `VoiceRequestLike` / `VoiceResponseLike`，平台注册处 `:37` 与 `registerVoiceEndpoint` 一字未改；40 处删法用方法语法捕获器走参数双变，**未**借用 C6 的「真实 Node 对象」备选方案）；**DEF 1 + UNU 1**（`notifications-section.tsx` 默认导出零导入方；`mergeHostEvent` 的形参 `approvalId` → `_approvalId`，规则源码 `scripts/oxlint-plugin-dsh/index.mjs:280-296` 的 visitor 不含 params） | 无（CAND-1 批准已执行） | `1ae0ebe` |
| T-B9 | `25/99/0/7/5/1` → `0/0/0/0/0/0` | `25` → **`0`**（+`.mjs` 例外 = 1，改写面清零） | ✅ 六条全降（AS −25、ANY −99、UNU −7、CON −5、EQ −1；本包 133 + 根脚本 UNU 4 = 137 → 0） | `0/0/0/0/0/0` | exit=0 | 919 passed / 0 skipped（36 文件，与基线一致） | 295 | **A 类 17 处**（`tools.spec` 10、`output-schema.spec` 2、`fork-entry-actions.spec` 1、`src/host/tools.ts` 3、`src/host/manager.ts` 1，无断点层；`src` 那 4 处经 emit 逐字节比对确认运行时零变化）；**`no-any` 99 处按 C7 分两类**（类别 B 外部入口：`commands.ts` 的 `CommandInvocationLike` 4 处逐字段收窄；类别 C 服务面/结果面：`CommandsServiceLike`、`WorktreeStatusView`）；**M2 替身面 ×5**（`client-index.spec` 3 处 `as never` 的根因是替身行面漏 `SessionSnapshotRow.retainedBy`、`session-lookup.spec` 用真 ctx + 五服务真 `provide`、`settings-register.spec.tsx` 座位面 `unknown`→`ReactElement`、`badge`/`legacy-menu` 各 1）；**M4 Node HTTP 面 ×3**（`smoke.spec`，CAND-2 的 C6 备选方案：handler **整体委托** shared 的 `isLoopbackRequest`/`readJsonBody`/`writeJson` 实型入口，收窄必 `TS2345`，故零 src 改动、改真实 `new ServerResponse(req)` + 穿透 spy）；**日志出口 5 处**（S1 `index.ts` 直调 `ctx.logger.warn`、S2 `manager` 注入可选 `warn` + `workspace.ts` 删 console 回退、S3 `fork-entry-menu.ts` 两处 `console.debug` → `onDiagnostic?` 且**组合根不接线**，属 C10 已决损失）；**UNU 3 + EQ 1**（`dirName: _dirName` 保留选项键与默认值、删 `sourceSessionId` 解构绑定、`== null` 显式三支）；**第七类 25 处 / 12 文件纯扩展名**（含 2 处多行导入收尾行） | 无（CAND-2 批准的收窄方案未被采用，改走 C6 备选；理由见 Notes） | `f4e104f` |

`断点清单`列的层枚举固定为五项：宿主服务面 / 平台组件 props 面 / Node HTTP 面 / 平台工具定义面 / 内部模块入参（需求 1.5）；手法枚举固定为 A / M1 / M2 / M3 / M4（挂起批的 M4 处标「挂起」）。`候选条目`列写 `CAND-n` 或「无」。

口径③ 全局只允许**下降、不得上升**：基线 300 行（310 处），删掉 `host-events.spec.ts:85` 那 1 行 2 处后为 **299 行 / 308 处**，这是本 spec 唯一允许的 ③ 变化。

#### D. 提交说明模板（四段，与文件头第 24 行一致，此处落成可直接复制的形态）

```
refactor(<pkg>): 类型断言治理 T-B<n>（<一句话主改动>）

① 批号与包名：T-B<n> · <pkg>
② 前 → 后读数：AS <a>→<b>；ANY <c>→<d>；DEF <e>→<f>；UNU <g>→<h>；CON <i>→<j>；EQ <k>→<l>；EXT <m>→<n>（真实读数，口径见 G 段）
③ 断点清单：
   <文件>:<行> 原断言遮蔽的断点层（宿主服务面 / 平台组件 props / Node HTTP / 平台工具定义 / 内部入参）+ 采用手法（A / M1 / M2 / M3）+ 原契约断在哪一句
④ 边界声明：只改类型写法与日志出口；未跑 pnpm install / build / 全量 test；候选表条目：<CAND-n 或「无」>
```

`③` 是**逐处**记录，不许写成「同前」「若干处」（需求 1.5 的五个分类就是这一段的枚举口径）。

#### E. 三份清单（1.3 建立，随批次填）

**E-1 候选表（需求 1.3、C6）—— 待 1.4 取回裁决**

| 编号 | 模块与符号 | 触及处数 | 裁决 | 裁决时间 | 挂起分支 |
| --- | --- | --- | --- | --- | --- |
| CAND-1 | `dsh-session-notification/src/host/voice-endpoint.ts` · `createVoiceHandler` | 40 处（1 个 spec） | **已批准** | 2026-10-28 | 按批准分支执行：收窄为 `(req: VoiceRequestLike, res: VoiceResponseLike) => Promise<void>`，测试面 40 处断言全删；平台注册处零改动。挂起分支不触发，T-B8 正常提交 |
| CAND-2 | `dsh-figma-mcp/src/host/routes.ts`、`dsh-git-worktree/src/host/routes.ts` 的路由 handler 面 | 13 处（2 个 spec） | **已批准** | 2026-10-28 | 按批准分支执行：两包各加一对具名 `*RequestLike` / `*ResponseLike`，测试面 13 处断言全删；平台注册处零改动。挂起分支不触发，T-B5 与 T-B9 正常提交 |
| CAND-3 | `dsh-git-worktree/src/host/manager.ts` · `createWorktreeManager` 的 `warn?` 扩参 | 1 处 console | 无需裁决 | — | 直接按可选扩参落地 |
| CAND-4 | `dsh-git-worktree/src/client/fork-entry-menu.ts` · `mountForkEntryMenu` 的 `onDiagnostic?` 扩参 | 2 处 console | 无需裁决 | — | 直接按可选扩参落地 |

**E-2 「注释因删断言失真」清单（需求 6.6）—— T-B10 定稿，共 5 组 9 句**

| 文件:行 | 原注释陈述 | 删断言后的事实 | 改后文本 |
| --- | --- | --- | --- |
| `dsh-cost-panel/src/host/tools.ts:377-378` | 「cast 绕过推断——schema 在 defineTool 的内部 JSON Schema 验证器中运行时校验」 | T-B4 把 M3 两处改成零断言后，前半句（cast 绕过）为假 | **T-B4 已修**：只改前半句的事实面，保留后半句（运行时校验仍为真）。同族 `:242-243`（`session_usage` 上方）当时仍为真故未动，3.3 删掉 `:244` 后按同一口径再改一次 |
| `dsh-figma-mcp/src/host/anchor.ts:46`、`:51`、`:85` | 三句均指代形参名 `margin`（「故 `margin` 形参…」「`@param margin` …」「`// margin` 刻意不进依赖数组…」） | T-B5 把该形参改名 `_margin`（UNU 处置），三句指代全部失效 | **T-B5 已修**：三处随改名同步为 `_margin`；同文件 `:52`「删除该形参会让本契约位静默消失」仍为真，未动 |
| `dsh-session-notification/src/client/index.ts` 座位 doc 的 `@param props`/`@returns` | 「槽位注入面：`{ scope, t }`」 | T-B8 的 M1 改造后座位只声明 `t`、`scope` 由注册点闭包捕获 | **T-B8 已修**：改写为「座位形态（design C2 M1 定型形态）」说明 |
| `dsh-session-notification/src/client/index.ts:277` | 「（见 `SettingsCardSeatProps`）」 | T-B8 后该具名面只剩 `t` 键，且原被指的模块级座位函数已搬进 `apply` 内闭包 → 指代失效 | **T-B8 已修**：改指 `apply` 内 `NotificationsSettingsCardSeat`（`:268`） |
| `dsh-session-notification/tests/client/settings.spec.tsx:613` | 「卡要求的注入面就必须真的由注册点的适配层送到卡上」 | T-B8 的 M1 后 `scope` 走闭包、不经 `inject()` 进渲染路径，该句对 `scope` 键失效 | **T-B8 已修**：限定为「`t` 注入面」并补注「`scope` 由注册点闭包捕获，不经注入面」 |
| `dsh-git-worktree/src/host/workspace.ts:53` | 「可选日志出口；缺失时退回 console.warn（仅归档非预期错误时使用）」 | T-B9 的 S2 删掉 console 回退后，「退回 console.warn」为假 | **T-B9 已修**：「可选日志出口；缺失即静默（仅归档非预期错误时使用）。」 |
| `dsh-git-worktree/src/host/tools.ts:105-106` | 「defineTool 的泛型推断与自定义 schema 格式（`required: true` 作为属性）不匹配」，并附「Cast options 绕过推断」 | T-B9 删掉 3 处 `defineTool` 实参断言后两句均失真（`required: true` 正是平台 DSL 的作者写法） | **T-B9 已修**：改为「输出 schema 沿用参数 DSL 的『属性上标 `required: true`』写法；`const O` 按字面量最窄推断。」后半句运行时校验仍为真故保留 |

判定标准：注释里写了「因为类型对不上所以断言」「这里先压成 never」这类**指向前断言存在理由**的句子，断言删掉后该句即为假 → 只改那一句的事实面，**不整段重写**。措辞面归上游 `spec-standard-comments`，本 spec 不新增计划期坐标、不写变更史（两族计数须保持 0/0）。

**E-3 `dirName` 选项无效登记（需求 4.5）—— 位置已实测，处置已实测，随 T-B9 落地**

| 位置 | 现状 | 为何不能删 | 处置 | 作者裁决 |
| --- | --- | --- | --- | --- |
| `dsh-git-worktree/src/host/manager.ts:662`（`createWorktreeManager` 的解构参数 `dirName = DIR_NAME`） | 该选项**当前无效**：`dirName` 不参与任何行为，故改前被 oxlint 报 `no-unused-vars`；但它是 `src/index.ts:142` 的唯一传参点与全部既有测试字面量的关键选项，删掉等于改公开签名 | 对外接口面，不属本 spec 可动范围（需求 4.5） | **T-B9 已落地**：解构改为 `dirName: _dirName = DIR_NAME`——**选项键 `dirName` 与默认值 `DIR_NAME` 双双原样保留**，组合根与全部测试调用点零改动、行为零变化；实测该处 `no-unused-vars` 消失且 `dsh(no-underscore-identifier)` 全仓仍 **0**，本包六条 `0/0/0/0/0/0` | **已落地；待作者追认该选项是否本就应接线（当前为死选项）** |

**下划线前缀的适用面（1.3 实测，需求 4.2 与 4.3 的分野）**：下划线**只在参数位安全**——`_dirName` 这类解构/形参通过 `no-unused-vars` 且不触发 `dsh(no-underscore-identifier)`；**变量声明位不安全**（`_S`、`_cardMeta` 会撞 underscore 规则），故需求 4.3 的「删除声明」禁令只覆盖变量与导入。本 spec 的 UNU 16 处按此二分：参数 3 处加下划线、catch 1 处省略绑定、变量/导入 12 处删除。

#### F. 挂起规则（T-B5 / T-B8 / T-B9 各含 M4 子块）

候选表裁决未到或否决时，**该包整批不提交**：改动留在工作区，不得压过后续批、**不得改回 `as never`**、不得用 `as unknown as` 变通；未达成项写进 9.2 的阻塞报告。批次本身**不并行**——全仓单次读数是共享资源，并发会让单调下降门误判。

#### G. `EXT` 的唯一口径（1.3 定死；文件头 ②、B 段、C 表三处一律以此为准）

**`EXT` = `R-1-CM-TYPE-4` 的真实处数，绝不用判定器读数。** 判定器（`check-repo.mjs imports`）只作对照，因为它漏判多行导入的收尾行（见 1.1 笔记 ①）。

```sh
# EXT 真实处数（改写面 43 处）；--include 三类都要，动态 import() 已含在正则里
grep -rnE --include='*.ts' --include='*.tsx' --include='*.mjs' \
  "from ['\"]\.{1,2}/[^'\"]*\.js['\"]|import\(['\"]\.{1,2}/[^'\"]*\.js['\"]\)" \
  packages/ scripts/ 2>/dev/null | grep -v '/lib/types/' | wc -l
# 单包口径：把 packages/ scripts/ 换成 packages/<pkg>
# 对照用（判定器，勿作判据）：node scripts/check-repo.mjs imports 2>&1 | grep -c 'R-1-CM-TYPE-4'
```

**这条命令的输出就是改写面本身：全仓 43 处 / 21 文件**（1.3 实测：`43`，逐包 `dsh-cost-panel` 18、`dsh-git-worktree` 25）。**`.mjs` 那 1 处例外因扩展名是 `.mjs` 而非 `.js`，不被该正则匹配**，须单独计：`grep -rn "verify-skill-bundle\.mjs'" packages/dsh-figma-mcp/tests/skill-bundle.spec.ts`。故**真实合计 = 43 + 1 = 44 处 / 22 文件**。

| 读数 | 全仓 | `dsh-cost-panel` | `dsh-figma-mcp` | `dsh-git-worktree` |
| --- | --- | --- | --- | --- |
| **真实（判据）** | **44 / 22 文件** | 18 / 9 | 1 / 1（例外） | 25 / 12 |
| 改写面（真实 − 例外） | 43 / 21 | 18 / 9 | 0（不改） | 25 / 12 |
| 判定器（仅对照） | 38 | 14 | 1 | 23 |

**`lib/types/` 的 10 处同形态导入是 `tsc` 编译产物**（`lib/` 在 `.gitignore` 内、`git ls-files` 跟踪数 0），**不进判定面、不改**——上面那条 `grep -v '/lib/types/'` 就是为此。

**单调下降门的 `EXT` 预定值**：T-B4 由 **18 → 0**（全仓 44 → 26）、T-B5 **1 → 1**（例外不动，全仓仍 26）、T-B9 由 **25 → 0**（全仓 26 → **1**，即收尾的 `TYPE4=1` 例外）。收尾段读数 = `TYPE4 1 + TYPE6 3` = **4**。

### T-B3（2026-10-28）· `dsh-ui-plus`：M2 的「真实实例」路线与 `Context` 面不可缩的实证

1. **任务卡 2.3 的「声明具名最小结构面（`effect` + `fiber`）」在宿主 `Context` 面前不成立。** 实测链：把替身标注为 `Context` → `TS2740`（缺 `root`/`events`/`logger`/`reflect` 等 **30** 个成员）；改 `minimalCtx as Context` → `TS2352`（两种具名断言路全封死，只剩被禁的 `as unknown as`）。所以**当 M2 的目标类型是宿主 `Context` 这种巨型接口时，M2 的 rung① 只剩「传真实实例」一条**，不是「声明最小面」。
2. **`new Context()` 是零依赖改动的合法解。** `@deepseek-ai/cordis` 本就在 `dsh-ui-plus` 的 `devDependencies` + `peerDependencies`；`package.json` 本批零改动；仓内已有 **10 个** tests 文件同款 `import { Context } from '@deepseek-ai/cordis'` 先例。测试文件不参与 `build`（`files: ["lib"]`），对外依赖面零变化。**后续同类（M4 之外的宿主 `Context` 面替身）优先走这条，不要再试「最小结构面」。**
3. **`Volatile<T>` 的公开结构面就是 `{ get(): T }`**（见 `@deepseek-ai+cosmokit@1.8.5` 的 `volatile.d.ts`）。故 `apply` 的 config 实参可写成 `{ enabled: { get: () => false } }` —— 类型合法、受 `Config` 逐键约束（键增删/面变化都会变成编译错误），**优于原来的 `{} as never`**（后者对任何值都放行）。注意它**不是**真 volatile（`isVolatile` 检内部 `write` 符号），但 `apply` 的 `_config` 全程未被读取（函数体为空），运行时零影响；`createVolatile` 用不了（`@deepseek-ai/cosmokit` 不在本包依赖里，引入即改依赖面）。
4. **A 类反查在本批抓到「真 A 类」的正例机理**：`src/client/index.ts:100` 的 `ctx` 是 `ClientContext`，声明合并后带 `slots`，**结构上满足**本包的窄具名面 `UiPlusSettingsCardContextLike`。这是「宿主宽 → 本包窄」——A 类成立要能说清**为什么**能赋过去，不能只说「删了没报错」。
5. **本批读数**：本包六条 `0/0/0/0/0/0`、`Error/`=0、`typecheck` exit=0、`test` **50 passed / 7 文件 / skipped=0**（`it()` 6→5、`expect()` 18→25 的计数差异来自删除断言行后本就不变，用例数与原始断言条数均未变）；全仓 **173/101/6/14/8/2（304）→ 167/101/5/14/8/2（297）**（`AS −6`、`DEF −1`，无一条上升）；`as unknown as` = **300**（未增）；`oxfmt --check` exit=0；注释两族仍 **0 / 0**；`EXT` 43 → 43（本包无第七类）。

### T-B4 · 3.1（2026-10-28）· M3 平台工具定义面：**零断言形态**定型（供 3.3 / 4.2 复用）

**形态结论：ZERO_ASSERTION（零断言）一次走通，不需要具名适配函数。** `defineTool` 的两个泛型参数是 **`const` 类型参数**：

```ts
defineTool<const S extends ParameterSchemaSpec, const O extends ValueSchemaSpec>(options: DefineToolOptions<S, O>): ToolDefinition
```

`const` 修饰使字面量**无需 `as const` 就已按最窄字面量推断**——所以 `tools.ts:242-243` 那句「泛型推断与自定义 schema 格式不匹配」的前提本身是错的，原有 `as never` 是历史沿袭而非必要。

**可复用配方（三步，4.2 直接套）：**

1. 把内联的 `output.schema` 字面量**原样提升**为模块级 `const X = { … } as const satisfies ValueSchemaSpec`（`as const` 只在**提升后**必需：具名常量会丢字面量；仍内联时 `const O` 已替你保）。
2. 加 `type Y = InferValue<typeof X>`，并把 **handler / 投影辅助函数的返回类型一律写成 `Y`**（子节点用 `Y['windows']` 这类索引）——**不要手写一份重复的形状**。
3. 删 `as never`。`parameters` 通常**什么都不用写**（空对象 `{}` 无需 `as const satisfies`，`const S` 已推断通过）。

**平台类型真名（勿照 `design.md` C4 的措辞写）：** 参数侧是 **`ParameterSchemaSpec`**，输出侧是 **`ValueSchemaSpec`**（9 支联合，`ObjectValueSchemaSpec.properties?: ParameterSchemaSpec`）。`design.md` C4 把 `output` 也写成 `ParameterSchemaSpec`，是错的。

**运行时等价性证据（本批最关键）：** 改造前后 `defineTool` 编译出的 JSON Schema 序列化后**逐字节相同（3134 B）**，评审者还自行用 `HEAD` 版源码重建了一份对照，三方互等。`dsh-tools` 的 `compileValueSchema`/`valueSchemaSpecToJsonSchema` 是**纯函数、不回写作者 spec**，故模块级常量被多次 `register` 共用无串扰。

**3.3 的避坑提示（已由评审实测修正）：** 把同一配方套到 `session_usage` 会报 **`TS2322`（不是 `TS2740`）**，落点是 `Projected = Record<string, unknown>` 与「`additionalProperties: true` 节点被推断成 `Record<string, JsonValue>`」互不赋值。开放对象共三处（`:180` `routes[].items.buckets`、`:196` `subagents.buckets`、`:197` `subagents.coverage`），根 `buckets` 是 `false` 不受影响。要做的正是把 `zeroReading`/`projectBuckets`/`projectCoverage`/`projectRoutes`/`projectSubagents` 五个辅助的返回类型逐节点换成 schema 派生类型；**可选属性（`reasoningTokens` 等）往 `Record<string, JsonValue>` 赋值并不报错**，别预先当成坑。

**注释失真：** `tools.ts:377-378` 原句「cast 绕过推断」在零断言后为假，已只改事实面（保留后半句「运行时由内部 JSON Schema 验证器校验」）。`:242-243`（`session_usage` 上方同族注释）在本轮**仍为真**（该处 :244 确实还靠 cast），故不动；3.3 删掉 `:244` 后它才失真，届时应按同一口径再改一次。

**本子任务读数：** typecheck exit=0；`tests/host/tools.spec.ts` **33 passed**（改前同文件同为 33）；本包 `no-as-never` **14 → 13**（其余五条 ANY 1 / DEF 1 / UNU 2 / CON 0 / EQ 1 不变）；全仓 **167/101/5/14/8/2（297）→ 166/101/5/14/8/2（296）**；`as unknown as` = 300（未增）；`oxfmt` exit=0；注释两族仍 0/0。

### T-B4 · 3.2（2026-10-28）· M1 跨包值边界：座位件「只声明消费键 + 闭包捕获 + 具名守卫」

**M1 形态定型（供 T-B7 的 6.2 复用）：** `createElement` 的跨包值边界断在**卡组件的 props 面**上，解法是三步，全程零断言：

1. **座位件只声明它真正消费的键**（`interface SettingsCardSeatProps { t?: unknown }`），不再把 `scope` 从 props 取。
2. **由注册点闭包捕获 `scope`**——注册点本来就持有 `configForms.get<CostPanelSettings>(NS)` 的具名值，同类替换必然等价（见下面核查 A，这是**可证明**的等价，不是猜测）。
3. **具名类型谓词守卫**（`function isTranslate(value: unknown): value is (key: CostPanelKey) => string`）收窄 `t`，**守卫失败 `return null`**（fail-closed）。`createElement` 的两个实参因此都由类型系统自己选重载，无需断言。

**核查 A（本任务核心风险，已独立证实）：** shared 的注册项原文是 `inject: () => ({ scope: opts.scope })`（`dsh-plugin-shared/src/client/plugins-settings-seat.ts:238-247`）——**没有换值、没有再套一层**，`opts` 在函数体内只读不写。故闭包捕获的 `scope` 与 `props.scope` 是**同一引用**。多实例疑虑也不成立：本包 `registerSettingsCard` 只在 `client/index.ts:126` 调一次，座位是它的内层闭包，各 client 实例各持自己的 `scope`。

**核查 B（行为变化已定性）：** 全包只有 `settings.spec.tsx:1023`（S24b）调用座位，且恒传真函数 `t`；无任何用例钉住「`t` 缺失时抛错/仍渲染」的旧行为。旧行为是带 `t=undefined` 进卡、卡内 `t(...)` 崩；新行为 `return null` 是 **fail-closed 改进，只影响异常路径**，正常路径逐键不变。补充：`locale: NS` 缺失时平台在合成座位前就抛，该守卫实际不可达。

**props 键名不变量：** 最终传给 `createElement` 的对象键**恰为 `scope` / `api` / `t`**，与改造前逐键相同（只是 `props.scope` 换成闭包 `scope`）。S24b 逐键断言 `element.props['scope'] / ['api'] / ['t']`，键名一改即红；S24 另钉住 shared 侧 `inject()` 键集恒为 `['scope']`。

**一个易错点：`t` 不是 `inject()` 给的。** 平台的 `ComposedProps = PropsRuntime & PropsRenderSlots & PropsStore & InjectFace<I> & MatchedShare & PropsLocale<N>`——`t` 来自 `PropsLocale<N>`（注册项声明 `locale:` 时补 `t: TranslateNS<N>`），`inject()` 只给 `{ scope }`。所以座位件只声明 `t` 不会漏掉「平台真会给的键」里的关键项（其余是渲染 kit 与 owner share，本包不消费）。也因此**「座位 props 里只有 `{scope}` 与 `t`」的说法是错的**，正确表述是「座位**只声明并只消费** `t`」（本轮已就地改准）。

**守卫宽度说明（勿误判为「假装收窄」）：** `typeof value === 'function'` 对任意函数都放行，函数签名无法运行时判定——这是**平台契约的固有限制**，写成内联 `typeof props.t === 'function'` 宽度完全相同，故不是放宽。在「`t` 由 `locale: NS` 座位合成、单一消费点」的前提下，这已是可判定条件下最诚实的写法。

**本子任务读数：** typecheck exit=0；`register.ts` 的 `as never` **2 → 0**；`tests/client/components/settings/` **39 passed**、`tests/client/` **482 passed**（均 0 skipped）；本包 `no-as-never` **13 → 11**；全仓 **166/101/5/14/8/2（296）→ 164/101/5/14/8/2（294）**（只有 AS 降 2，其余五条持平，零上升）；`as unknown as` = 300（未增）；`oxfmt` exit=0；注释两族仍 **0 / 0**。

### T-B4 · 3.3（2026-10-28）· M3 第二处 + 三组替身：本包 `AS` 清零

**本轮实清 11 处（不是任务卡写的 10 处）**：任务卡把 `tools.ts` 那处漏计了——`src/host/tools.ts` 1（`session_usage`）+ `tests/host/tools.spec.ts` 2 + `tests/client/client-inject.spec.ts` 2 + `tests/host/apply.spec.ts` 4 + `tests/host/harness-providers.spec.ts` 2 = **11**。行号小差：`client-inject.spec.ts` 第二处在 **349**（卡上写 347），`apply.spec.ts` 的两处在 **542**（卡上把「两个」写在了 547）。

**M3 配方第二次套用即稳定：3.1 预警的 `TS2322` 根本没出现。** 原因是不手写等价形状、直接用 `InferValue` 的索引派生：`zeroReading → UsageOutput`、`projectBuckets → UsageOutput['buckets']`、`projectCoverage → UsageOutput['coverage']`、`projectRoutes → NonNullable<UsageOutput['routes']>`、`projectSubagents → NonNullable<UsageOutput['subagents']>`。开放节点（`routes[].buckets`、`subagents.{buckets,coverage}`，`additionalProperties: true`）由此匿名对象类型经隐式索引签名直接满足，**不需要单独派生**。顺手删掉已无用户的 `type Projected = Record<string, unknown>`（全包 grep 0 残留）。运行时等价：`session_usage` 的编译产物改前/改后 JSON **逐字节相同**（7198 B，sha256 `ed0fe62201e2…`，两次独立运行相差 38 s），评审另用 `git show HEAD:` 版源码重建三方互等。

**判定修正（两处比任务卡预期更干净）：**
- `tests/host/tools.spec.ts:624` 两处删后**零报错 → 真 A 类**（不是任务卡预期的 M2）。机理：`ToolDef.output.schema` 是 `Record<string, unknown>`，而 `JsonSchemaNode` 全部属性可选，索引签名源赋给「全可选属性」接口合法。
- `tests/client/client-inject.spec.ts:231` 也是 **A 类**（`ClientContext` 只是 cordis `Context` 的类型别名）。
- `tests/host/apply.spec.ts:542` 的**两个** `as never` 都多余，不只是实现者初判的「一个必需一个多余」——`validateJsonSchemaValue(schema: JsonSchemaNode, value: unknown)`，两处都由具名面（`captured: ToolDefinition`）消除。

**负面输入四处按 C3 ④ 处理，用「运行时注入非法值」而非物化：**
- `client-inject.spec.ts:349`：替身声明为本包具名 `CostPanelStore` / `CostPanelState` / `ProviderState`（补 `usable`/`credential`/`balance`/`cardConfig` 为必需成员的最小 stub）。虚构成员**不偏离场景**：`getCardConfig`/`getTier` 只读 `providerById.get(id)?.cardConfig / .tier`，不读那几个新补字段。
- `apply.spec.ts:547`：先建合法 `ToolDefinition`，再 `Object.assign(badDefinition.output, { render: undefined })`。判别力保持——真实 `ToolRuntime.register` **首段**即校验 `typeof output.render !== 'function'` 抛 `TypeError`，先于 schema 校验，故 `toThrow(TypeError)` 只能由 render 触发。
- `harness-providers.spec.ts:130/:258`：`JSON.parse('"zai"')`、`JSON.parse('{}')`。**不等于偷偷引入 `any`**：`dsh(no-any)` 只拦源码 `TSAnyKeyword` 节点，`JSON.parse` 的 `any` 来自 lib 声明不计入（实测本包 `ANY` 仍 1，未升），且该 `any` 不落变量、不扩散、只占单次实参/返回值位，被调面契约（`PanelProviderId` / `SettingsReader`）仍由具名面把守。更诚实的等价写法是 `const bad: unknown = 'zai'` + 单点具名断言，但现写法是 C3 ④ 的首选形态。

**计数不变量（需求 6.5）：** 4 个 spec 的 `it(` / `expect(` 与 HEAD 逐文件完全相同——`tools.spec` 33/98、`apply.spec` 8/38、`harness-providers.spec` 24/58、`client-inject.spec` 11/35；本包全量 `test` = **830 passed / 25 文件 / 0 skipped**，与 1.1 基线逐数一致。

**本子任务读数：** typecheck exit=0；5 文件 `as never` 全 0；本包六条 **AS 11 → 0**（另五条 ANY 1 / DEF 1 / UNU 2 / CON 0 / EQ 1 不变）——**本包 `AS` 已清零**；全仓 **164/101/5/14/8/2（294）→ 153/101/5/14/8/2（283）**；`as unknown as` = 300（未增）；`oxfmt` exit=0；注释两族仍 0/0。

**登记一条既有死代码（本轮不动）：** `src/host/tools.ts:21` 的 `// eslint-disable-next-line @typescript-eslint/no-explicit-any` 现指向无 `any` 的 import 行——但它在 **HEAD 就是死的**（那时指向 `import { defineTool }` 也无 any），不是本轮引入；不属本 spec 六条规则面，按最小改动原则**不删，仅登记**。收尾若要清，属于独立清理项。

### T-B4 · 3.4（2026-10-28）· 语言形态四小处与默认导出：本包六条全清零

**本包六条 `AS/ANY/DEF/UNU/CON/EQ` 全部归零**（`pnpm exec oxlint … packages/dsh-cost-panel` 的 `Error/` 行数 = **0**）。

**逐处实况（两处与任务卡不符，已就地更正任务卡）：**

1. `tests/stubs/dsh-scope.ts:33` `constructor(..._args: any[])` → `unknown[]`：`ScopedLayers` 函数体为空，**无任何使用处需要收窄**，零报错。
2. `src/client/components/panels/anchor.ts:58` `margin` → `_margin`：这是 `useAnchorWidth` 的**第 3 形参**（导出但在包内消费，`src/client/index.ts` 不转导出）。两处调用点（`hover-group.tsx:77`、`anchor.spec.ts:62`）都按位置传参且**从未传第 3 参**，改名对调用方零影响；无解构、无 `toString` 反射。改后 `dsh(no-underscore-identifier)` 实测 **0**，再次印证「下划线只在参数位安全」。
3. `src/host/balance/http.ts:62` `catch (error)` → `catch {`：改前逐处核过，该块内只有 `controller.signal.aborted` 判断与两处 `throw new BalanceHttpError(...)`，`error` 命中全是字符串字面量 `'error'` 与类型名 `HttpFailureStatus`，**确未使用**。
4. **`src/client/components/settings/provider-panel.tsx:186` 的 `!=` 不是「两侧均 `string | undefined`」**，而是 `credential?.masked != null` 这个 **`!= null` 惯用法**（同时排除 `null` 与 `undefined`）。直换 `!== null` 会**翻转 `undefined` 分支**（`undefined !== null` 为真，而 `undefined != null` 为假），并丢失可选链对 `credential` 的收窄。按需求 4.4 做显式转换：`credential !== undefined && credential.masked !== null`——`credential` 类型是 `ProviderCredentialState | undefined`（不含 `null`）、`masked` 是 `string | null`（不含 `undefined`），故「credential 缺失 / masked=null / masked=string」三分支**逐项等价**。**`design.md` C9 把该行写成「两侧均 `string | undefined`」，也是同源失准，实施时以本节为准。**
5. `src/client/components/settings/cost-panel-settings-card.tsx:255` 删默认导出：零默认导入方（仅 `register.ts:47` 与 `settings.spec.tsx:29` 两处引用，全具名），走 C8 的「删该行」分支。

**注释失真（三句，均为 `anchor.ts` 里指代形参名的句子）：** `:46`「故 `margin` 形参…」、`:51`「@param margin …」、`:85`「`// margin` 刻意不进依赖数组…」三处随形参改名同步为 `_margin`；`:52`「删除该形参会让本契约位静默消失」仍为真，未动。

**新增两条登记（本轮不动）：**
- `tests/stubs/dsh-scope.ts:32` 的 `// eslint-disable-next-line @typescript-eslint/no-explicit-any` **本轮变为死注释**（改前它指向确有 `any` 的下一行）。按与 `tools.ts:21` 相同的口径「不删、仅登记」，归独立清理项。

**本子任务读数：** typecheck exit=0；本包六条 `0/0/0/0/0/0`、`Error/`=0、`no-underscore-identifier`=0；本包全量 `test` **830 passed / 25 文件 / 0 skipped**（与 1.1 基线逐数一致，且**未改任何测试用例**）；全仓 **153/101/5/14/8/2（283）→ 153/100/4/12/8/1（278）**（ANY −1、DEF −1、UNU −2、EQ −1，AS 与 CON 持平，零上升）；`as unknown as` = 300（未增）；`oxfmt` exit=0。

### T-B4 · 3.5（2026-10-28）· 第七类 18 处归一：判定器后读数应为 **24**（不是 `38 − 18 = 20`）

**改动是纯扩展名级**：18 处 / 9 文件，全部 `.js` → `.ts`（**无一处 `.tsx`**，磁盘上 6 个目标源文件都是 `.ts`）。符号列表、`type` 修饰、单引号形态、语句位置、多行导入的换行结构**全部未动**（文件行数 HEAD = 工作区：410/216/544/127/157/215/543 逐对相等）；动态 `import()`（`pricing.spec.ts:44`）同法只改扩展名；`lib/types/**/*.d.ts` 的 6 处原样未碰（`git ls-files …/lib` = 0）。

**一个认识更正（本批最值得记的账）：全仓判定器读数由 38 降到 24，不是 20。** 因为**判定器开工基线 38 里本来就不含本包的 4 处盲区**——本包判定器只看得到 **14 处 / 8 文件**（`usage-index.ts` 一处都不可见，两处都是多行收尾行；`usage.spec.ts` 与 `usage-index.spec.ts` 各只见 1 处），盲区合计 `2 + 1 + 1 = 4`，恰好是 1.1 笔记 ① 六处盲区表里属于本包的那 4 条。所以 `38 − 14 = 24`，而 `38 − 18 = 20` 把 4 处盲区**重复扣了两次**。交叉验证两条路都通：`38 − 14 = 24`；`24（现状）+ 14（本包 HEAD 可见）= 38`。分解后剩 `dsh-git-worktree` 23 + `dsh-figma-mcp` 1，与本包零残留吻合。

**真实读数按 G 段口径：43 → 25**（降 18，与预定的「全仓 44 → 26」一致，`26 = 25 + .mjs 例外 1`）。**这正是「判定器读数只作对照、判据一律用真实读数」的意义**：只看判定器会以为只降了 14 处，漏掉 4 处生产/测试里的收尾行。

**本子任务读数：** 本包枚举（G 段正则排 `lib/types`）= **0**；本包判定器 = **0**；全仓 `TYPE4=24` / `TYPE6=3` / 真实 **25**；typecheck exit=0；`test` **830 passed / 25 文件 / 0 skipped**（与 1.1 基线一致，用例与断言条数逐文件未变：`pricing.spec` 11/25、`pricing-table.spec` 15/44、`usage.spec` 23/30、`usage-index.spec` 77/68）；全仓六条 **153/100/4/12/8/1（278）** 逐项不变（本任务不动六条）；`oxfmt` exit=0；注释两族仍 0/0。

### T-B5 · 4.1 + 4.2（2026-10-28）· `dsh-figma-mcp` 前半：M3 推广成功，`as unknown as` 提前降 1

**M3 配方第二次跨包复用即零断言**（`src/host/tool-registry.ts`）：`defineTool({ … })` 零断言，且**同时消掉了双层逃逸**——`PRE_EXECUTE` 中间件原形态是 `ctx.on(PRE_EXECUTE, (async (…) => next()) as never) as unknown as () => void`，改后是裸函数 `async (_exec: unknown, next: () => Promise<PreToolDecision>) => next()`。schema 逐键原样：10 个字面量（`OUTPUT.schema`、`STRING_LIST`/`OBJECT_LIST`/`NUMBER_LIST`、6 个 `FIGMA_*_PARAMETERS`）去空白比对 9 个逐字节相同，`OBJECT_LIST` 仅差 oxfmt 多行化引入的一个尾逗号。运行时等价：6 个 `ToolDefinition` 的 `{name, description, parameters, output.schema}` 投影 **30188 B 逐字节相同**（sha256 `4f48653d212a…`）。中间件委托语义不变，由 `tool-registry.spec.ts`「读工具与非本包工具都不被拦」钉住（`next` 调 4 次），参数仍 `(exec, next)` 两参原位。

**`as unknown as` 300 → 299（本批提前兑现 1 处）。** 这个下降是合法的——删的是逃逸形态本身（双层 `as never` 外套 `as unknown as () => void`），不是换另一种逃逸。**但 9.1 的预期值必须更正**：原文写「预期恰为 299，因为删掉 `host-events.spec.ts:85` 那 1 行 2 处」只算了 T-B8 那一处，漏了 T-B5 这 1 处。正确轨迹是 **300 行/310 处 →（T-B5）299/309 →（T-B8 删 `host-events.spec.ts:85`）298 行 / 307 处**，已就地改准 9.1。

**三条必须带进收尾的登记：**

1. **编译期负例的 type-only 缺口**（`tests/shared/protocol.spec.ts`）。原文件用 3 条独立的 `import { FigmaMcpStatusResponse/TestRequest/TestResponse }` + `@ts-expect-error` 做**编译期负例**（断言这三个 v0.1.0 PAT 档报文类型不在导出面）；它们被 oxlint 判 `no-unused-vars`，而**删导入必须连带删 directive**（否则 `TS2578`）。实测第三条路：`import type` + directive 仍被 oxlint 报未使用（不可行）；`import type` + directive + `void (null as X | null)` 消耗**技术可行**（tsc 与 oxlint 都绿），但要给门禁加 2–3 行无测试语义的语句，且任务卡 4.1 原文就要求「删 3 个未使用类型导入」→ **判定不值得阻塞，按任务卡执行**。留下的缺口：运行期负例（`:125`）只钉**运行时导出键**，对 `export interface` / `export type` 形式的回归恒真（type 被擦除）。**该 type-only 缺口写进 9.2 交付说明。**
2. **`design.md` C4 的 M3 后置条件在本包不可达。** C4 写「`execute` 的 `args` 不再是 `Record<string, unknown>`」，实测两种收窄写法（`<S extends ParameterSchemaSpec>` + `InferArgs<S>`、显式 `defineTool<S, typeof OUTPUT_SCHEMA>`）**皆报 `TS2321 Excessive stack depth`**，属本包 `build` 参数化形态的技术不可达。**结论：本包 M3 只做到零断言，`args` 面维持原样**——后续批不要误以为已收窄。
3. **`FacadeResult` 由手写 interface 换 `InferValue<typeof OUTPUT_SCHEMA>` 带来两处形状松动**：`truncated` 由必填变可选、`images[].mediaType` 由 4 字面量联合变 `string`。方向是**向 `output.schema` 对齐**（schema 本就没把 `truncated` 标 required、`mediaType` 只标 string），不是为消断言放宽；全仓 typecheck 0 说明无下游断点。但这确实是 M3 零断言形态的固有代价：**类型面只能与 schema 一样宽**——要更严就得给 schema 补 `required`/`enum`，那属于改 schema，超出本 spec 边界。

**其它：**
- `tests/stubs/dsh-scope.ts:32` 的 `// eslint-disable-next-line @typescript-eslint/no-explicit-any` 在本批把 `any[]` 改 `unknown[]` 后成为空转指令，按与 `cost-panel` 同款文件一致的「不删、仅登记」口径保留。
- `tests/client/components/settings/register.spec.ts` 的 M2 走 `satisfies` 而非断言：`{ status: 'ready', revision: undefined } satisfies SettingsScopeSnapshotFace` + `{ getSnapshot, subscribe } satisfies FigmaMcpSettingsScope`，零 `as`。反向取证：去掉 `revision` 报 `TS1360 + TS2741 + TS2345`。`SettingsScopeSnapshotFace` 真源在 `dsh-plugin-shared/src/client/settings-card-shell.tsx:21`，`revision: number | undefined` 为必填成员。
- 两处 A 类均为**真 A 类**（零报错）：`tool-registry.spec:886` 的字面量恰好落在 `BridgeCallOutcome` 第三支；`index.spec:123` 的 `providers` 本就是 `unknown[]`、`create` 是 `() => unknown`。

**本子任务读数：** typecheck exit=0；本包六条 **AS 10**（10 处全在 `tests/host/routes.spec.ts`，属 4.3）其余全 0；本包 `test` **416 passed / 18 文件 / 0 skipped**（与基线一致，4 个 spec 的 `it(`/`expect(` 逐文件未变）；全仓 **153/100/4/12/8/1（278）→ 146/99/3/9/8/1（266）**（AS −7、ANY −1、DEF −1、UNU −3，零上升）；`as unknown as` **300 → 299**；`oxfmt` exit=0；注释两族 0/0。

### T-B5 · 4.3 首轮 BLOCKED（2026-10-28）· CAND-2 的批准前提在 `dsh-figma-mcp` 不成立，改走 C6 备选方案

**发现：CAND-2 假设「handler 自写 `res.writeHead`/`res.end`」，本包不满足。** 本包 handler 是把 req/res **整体交给共享库的三个实型入口**：`writeJson(res: ServerResponse)`、`readJsonBody(req: IncomingMessage)`、`isLoopbackRequest(request: IncomingMessage)`。结构子集面一旦当实参传进这些实型形参，TS 就要求「窄面 ⊆ 实型」——这在类型系统里不可逆，缺的是运行时真有的成员，只能断言或换成真实对象。实测（spike，已还原）：v1 双面全收窄 → **6 条 `TS2345`**，全部是「窄面当实参传实型参数」方向（`writeJson` ×3、`readJsonBody` ×1、`loopback` ×2），**没有一条**落在 `WebRoute['handler']` 赋值点——说明**逆变本身是成立的**（`IncomingMessage`/`ServerResponse` 结构上确实满足窄面），卡在共享库的实参方向。

**关键旁证：`design.md` C5 的 `VoiceRequestLike`/`VoiceResponseLike` 之所以能成立**，是因为 `dsh-session-notification` 的 voice handler **自写 `res.writeHead`/`res.end`、且不做 loopback 判定**。`dsh-figma-mcp` 与 `dsh-git-worktree`（T-B9 的另一半，同样 grep 到三处共享库调用）都不具备该前提。**批准 CAND-2 时这个差异未被识别——这是候选表论证的一个缺口，必须记进 9.2。**

**三条路与裁决：**

| 路径 | 做法 | 代价 | 裁决 |
| --- | --- | --- | --- |
| **A** | **零 src 改动**：spec 改真实对象 `new IncomingMessage(new Socket())` + `new ServerResponse(req)` + `vi.spyOn(writeHead/end)`，10 处断言全删 | 测试装配面重写（~70 行） | **✅ 采此路** |
| B | res-only 收窄（spike 实测 typecheck exit=0），但 `writeJson` 的 3 个调用点须换成同文件内联写 | **改了业务逻辑**（违反「只改类型写法」硬约束） | ❌ 弃 |
| C | 双面全收窄，须把 `isLoopbackRequest`（~30 行安全围栏）与 `readJsonBody`（~15 行有界读流）复制进本包 | 安全判定出现**双真源** | ❌ 弃 |

**采 A 的三条理由：** ① 它就是 `design.md` C6 表里 CAND-2 那一行**明写的备选方案**（「测试改用真实 Node 对象」），不是临时发明；② **零 src 改动**意味着这个 spec 对生产代码的改动面更小，比路径 B 更保守；③ 用例数与断言条数可保持不变（`vi.fn()` 换成 `vi.spyOn` 后断言目标不变）。

**顺带更正两条台账口径：** ① 任务卡 4.3 说「删掉 `routes.spec.ts` 的 10 处断言」——实际 req 侧那处**在 `:72`（不是卡上写的 `:66`）**，`:66` 是函数体的 `return {`；② 9 处 `res as never`（`:115/:125/:147/:163/:174/:190/:199/:215/:233`）的替身 `fakeRes()` 本已结构满足窄 res 面，是**req 侧那 1 处**才需要真实对象——但按路径 A 统一走真实对象更一致。

**本轮的净副作用为零**：`src/host/routes.ts` 与 `tests/host/routes.spec.ts` 已精确还原（md5 与开工前逐一相等），注册点 `src/index.ts` 零改动，本包 `AS` 仍 10、全仓仍 266、`as unknown as` 仍 299。

### T-B5 · 4.3（2026-10-28）· M4 落地走「真实 Node 对象」：本包六条全清零

**CAND-2 批准了，但最终没用它。** 收窄签名（CAND-2 的建议形态）在本包不可行——handler 把 req/res 整体交给共享库三个实型入口（详见上一节 BLOCKED 记录）。改走 **C6 表里 CAND-2 的备选方案**（原文就是「测试改用真实 `IncomingMessage(new Socket())` / `ServerResponse(req)` + `vi.spyOn`，零 src 改动但装配面重写」），所以**生产代码一个字没改**——这比路径 B（要给 `writeJson` 换内联写）更保守。

**只改 `tests/host/routes.spec.ts` 一个文件**（+76/−73，239 → 242 行）：`fakeReq`/`fakeRes` 整体删除，换成 `makeRequest`（真实 `IncomingMessage(new Socket())`，`method`/`url`/`headers` 直接赋值，体用 `req.push(Buffer)`）+ `makeExchange`（真实 `ServerResponse(req)` + `vi.spyOn(writeHead)`/`vi.spyOn(end)` 两个**穿透式** spy）。10 处 `as never` 全删。**`IncomingMessage`/`ServerResponse`/`Socket` 是值导入**（不是 `import type`）。

**断言等价性（需求 6.5 的硬约束）：**
- `expect(res.status)` ×7 → `expect(res.statusCode)` ×7，**N 序列逐处不变**：`403 → 200 → 405 → 200 → 200 → 200 → 413`（`writeHead(status)` 本就设 `statusCode`，同一个东西换了读取位置）。
- `expect(res.body)` ×9 → `expect(responseBody())` ×9，判定内容逐条不变（`responseBody()` = `end.mock.calls.at(-1)?.[0]` + `JSON.parse`，与原替身「最后一次写覆盖」语义等价）。
- `it(` **10 → 10**、`expect(` **22 → 22**（逐数复核）。
- **没有**改成 `toHaveBeenCalledWith/Times`：原断言的判定对象是「客户端最终收到什么」而非「代码怎么写」，改成写面参数断言会同时新增条数、并把判定降级——不改是对的。

**判别力经双重突变验证证实仍在**：实现者做 `403→404` 与体断言 `SNAPSHOT→OUTCOME` 各打红 1 条；评审**独立再做** `405→406` 与 `SNAPSHOT→OUTCOME`，同样各打红 1 条，两次均精确还原（md5 与 `+76/−73` 复原）。10 个用例的断言全是具体值（`toBe`/`toEqual`/`toMatchObject`/`toHaveLength`），无 `toBeDefined()` 类空断言。

**一个必须记住的实现坑：`req.push(null)` 必须无条件调用。** `readJsonBody` 是 `for await (const chunk of req)`，真实 `Readable` 不 end 就永久挂起——评审独立实证：漏掉该行时 `for await` 在 400ms 内不 settle（表现是**超时红**，不会假绿）。另外未连接的 Socket 上 `res.end()` 不抛错（`writable = true`），故 spy 可只观测不 mock。

**两条登记（非阻塞）：** ① 没有任何用例依赖请求体**内容**抵达 `readJsonBody`（handler 明确不消费请求体字段），故 `req.push(Buffer…)` 的投递本身无断言兜底——但 HEAD 的 `asyncIterator` 替身是同一盲区，非本轮回归；② `vi.spyOn(res,'writeHead')` 创建后从未被断言，属「穿透即证明」的锚点，保留可接受。

**本子任务读数：** typecheck exit=0；`routes.spec.ts` 的 `as never` **10 → 0**；**本包六条 `0/0/0/0/0/0`（全包清零）**；本包 `test` **416 passed / 18 文件 / 0 skipped**（与基线一致，`routes.spec` 单独 10 passed）；全仓 **146/99/3/9/8/1（266）→ 136/99/3/9/8/1（256）**（只有 AS −10，其余五条零上升）；`as unknown as` = **299**（未增）；`oxfmt` exit=0；注释两族 0/0。文件内仍留 5 处窄 `as {…}` / `as object`，**与 HEAD 同数同位**，不属 `as never` 口径。

**CAND-2 的裁决状态更新**：E-1 表里 CAND-2 记的是「已批准」，但本包实际**未使用**该批准（改走备选方案）；`dsh-git-worktree` 的同类处（T-B9）需按同样的事实重新判断——见 9.2。**这一条要带进收尾报告：CAND-2 的论证前提有缺口（未识别「handler 是否自写 writeHead/end」这一差异条件）。**

### T-B7（2026-10-28）· `dsh-open-in-editor`：单规则批（只降 AS 40），M1 等价性靠构造证明而非用例

**本包 40 处全清，六条 `0/0/0/0/0/0`；全仓只动 AS（113 → 73），其余五条逐条零变动。** 三类分布与任务卡预估**完全吻合**（A 6 / M1 4 / M2 30），逐文件出现次数与 HEAD 对账：`index.ts` 2 行 4 处、`settings-card.spec.tsx` 19 行 20 处、`command-core.spec.ts` 3 行 4 处、其余 7 文件各 1–3 处。

**A 类 6 处的真伪判定依据（`SessionId` 实为 `any`）。** `session-path.spec.ts:294` 的 `state.byId[sessionId as never]` 删断言后零报错，原因不是「键类型宽」，而是 `SessionId` 在本 program 里解析成 **`any`**：`dsh-client-runtime/lib/types/sessions/service.d.ts:19` 从 `@deepseek-ai/dsh-api-remotes/client` 导入的类型，该 SDK 包不在 `.pnpm` 内，`skipLibCheck` 抑制了未解析报错 → 键型退化。弹针实测：`s.byId[12345]` 通过、`row?.cwdNotAField` 报 `TS2339`（`SessionSummary` 是真型、只有键型退化）、`const bad: (typeof s.ids)[number] = 42` 通过。**故「`Record<SessionId, …>` 的键可以随便取」不是本批造成的，是上游类型包缺失的既存后果**；这类 A 类在别的包遇到同一导入链时可直接判定为真 A 类，但**不得**据此把 `SessionId` 当 `string` 用（`no-any` 抓不到它）。

**M1 的等价性是构造性证明，评审建议的回归门被需求 6.5 否决。** 设置卡座位由 `props.scope` 改为**闭包捕获** `scope`，等价链：`scope` 定于 `client/index.ts:174`（`binder?.get<OpenInEditorSettings>(…)`）→ 早退 `:206 if (scope === undefined) return` → 座位 `:247`（早退之后，已收窄非空）→ shared `plugins-settings-seat.ts:236` 的 `inject: () => ({ scope: opts.scope })` 使 `props.scope` 就是 `:255` 传入的同一变量 → 同一实例被 `subscribe` 贯穿设置变更。键名逐键不变（`openInEditorSettings` + `t`，且被编译期钉死：变异改键名 → `TS2769`）。**评审者建议补 5 行用例把「同一个值」升级为运行时回归门——该建议违反需求 6.5「不应当改变测试用例数与断言条数」，不采纳**；M1 的等价性在本 spec 内一律由构造性证明 + 变异测试承担，不得以补测试的方式加强。

**两处守卫的台面各自不同，不是不一致。** `client/index.ts` 的 `isTranslate` 目标面取平台 `PropsLocale<typeof NS>['t']`（卡的签名恰为 `OpenInEditorSettingsCardProps & PropsLocale<typeof NS>`，`createElement` 实参由此恰好匹配）；`open-in-app-menu.tsx` 的 `isTranslate` 目标面用本包 `Translate`（该文件调用点吃动态键 `:406`/`:541` 带 params，换 `PropsLocale` 反而调不动）。**判据：守卫目标面取「该座位自己的 props 面」，不是全包统一一个。**

**两个非清单源文件改动均属编译器强制闭合，不是夹带。**
- `open-in-app-menu.tsx`：座位 `t?: Translate` 收为 `t?: unknown` + 守卫。**有必要**——变异改回 `Translate` 后 `client/index.ts:217` 报 `TS2769`，点名 `Types of property 't' are incompatible`：`openInAppMenuSlotMeta` 的 `locale: 'open-in-editor'` 是字面量，座位须吃 `TranslateNS<'open-in-editor'>`，窄键面不可赋给 `(key: string) => string`。兜底由内联 `(key: string) => key` 换用 **HEAD 既有常量** `identityKey`（`:242`），语义相同。
- `src/host/commands.ts`：匿名 `register` 入参抽成**导出**的 `OpenCommandDefinition` 供两个 spec 复用（`CommandsServiceLike` 仍不导出；两处均 `import type` → 运行时签名与产物零变化）。这是 1.2 裁决的落点，本批是首个实例、不是照抄既有代码先例（该处置的代码先例在 T-B9）。

**负面输入的 `JSON.parse` 路线引入 3 处口径抓不到的隐式 `any`。** `command-core.spec.ts:79/105/108` 用 `JSON.parse('{"name":42,…}')` 在运行时注入非法值（不物化成合法类型），`JSON.parse` 返回 `any` —— 本仓 `.oxlintrc.json` 只启 `dsh/no-any`、**未启** `no-unsafe-argument`，故 `ANY=99` 看不见这类逃逸。合法替代只有 `as unknown as`（破口径③）或 `as never`（本批要清零），都不更干净；**后续批次沿用该路线时须知道这是 `ANY` 读数的盲区**。

**本批读数：** typecheck exit=0；本包六条 `0/0/0/0/0/0`、`Error/`=0；本包 `test` **351 passed / 22 文件 / 0 skipped**（与基线一致；9 个 spec 的 `it(`/`expect(` 与 `git show HEAD:` 逐一相同）；全仓 **113/99/1/8/5/1（227）→ 73/99/1/8/5/1（187）**（只 AS −40，无一条上升）；`EXT` 全仓 **25 → 25**（本包无第七类，25 处全在 `dsh-git-worktree` 待 T-B9）；`as unknown as` **297 → 296 行**（降 1：`settings-card.spec.tsx` 的 `mutateMock` fallback 断言随 `MutateFn` 具名面删除；9.1 的口径待 T-B8 再降 1 后一并核准）；`oxfmt --check` 12 文件 exit=0；注释两族 0/0；无 `@ts-ignore`/`@ts-expect-error`/`eslint-disable`；无 `package.json`/`pnpm-lock.yaml` 改动（`@deepseek-ai/cordis` 本就是 devDep）。

### T-B8（2026-10-29）· `dsh-session-notification`：CAND-1 执行到位但**未**走 C6 备选方案，`end` 的一处不必要放宽被打回

**本包 48 处全清，六条 `0/0/0/0/0/0`。** 分类：**A 4 / M1 2 / M2 2 / M4 40**（任务卡估 A 3 / M2 3，实测 A 多 1、M2 少 1，总数 8 不变）。差的那一处是 `client-inject.spec.ts:241` 的 `client.apply(ctx)`——删断言零报错，因 `dsh-client-runtime/lib/types/client/index.d.ts:55` 明写 `export type ClientContext = Context`（纯别名），测试 `ctx` 本就是 cordis `Context` 实例；同文件 `:335`（G1c）才是 M2（`TS2345` 点名 `Context` 缺 `root`/`events`/`logger`/`reflect` 等 34 成员 → 真实 `Object.assign(new Context(), …)`）。**`host-events.spec.ts:85` 的两处 `as unknown as never` 也是真 A 类**：该文件 `:56` 本地声明的 `handler` 形参就是 `unknown`，两层断言纯装饰；删语句本体后**全仓唯一的 `as unknown as never` 消失**，`as unknown as` 随之 296 → 295 行。

**CAND-1 批准后的落地形态与 C6 预写方案不同，这是本批最该记住的一点。** C6 给 CAND-1 列的备选是「测试改用真实 `IncomingMessage(new Socket())` / `ServerResponse(req)` + `vi.spyOn`」，即 T-B5·4.3 里 figma-mcp 走的那条路。本包**没有走它**，也不需要走：`createVoiceHandler` 体内只用 `req.method`、`req.url`、`res.writeHead(status[, headers])`、`res.end([data])`，**没有把 req/res 整体委托**给 `writeJson(res: ServerResponse)` 那类实型入口——所以收窄为 `VoiceRequestLike` / `VoiceResponseLike` 后，测试用普通假对象（`writeHead` + `end` 两个方法）就能驱动，零真实 Node 对象。**判据：CAND-1 与 CAND-2 的处置分岔点是「handler 是否各自委托实型入口」，不是「是不是 HTTP handler」**——figma-mcp 委托了（故收窄 6× `TS2345`，走 C6 备选），本包没委托（故收窄零痛）。这条必须带进 9.2，与 T-B5·4.3 记的「CAND-2 论证前提有缺口」是同一件事的两面。

**注册缝的两处用「方法语法捕获器」取得参数双变，绕开了逆变检查（已知代价）。** `voice-endpoint.spec.ts` 的 `CapturedRouteHandler` 写成 `{ invoke(req: VoiceRequestLike, res: VoiceResponseLike): void | Promise<void> }`（**方法语法**），再把 `{ invoke: route.handler }` 塞进去——函数属性写法会报 `TS2322`，方法写法能过，因为 TS 对方法声明的参数按双变处理。方向是**收**不是放（把平台实型面收回运行时真实收窄面），但代价是将来 `createVoiceHandler` 若退回实型面，这两处不会报错（另 20 处直接调用仍会钉住）。评审建议补一条 `const _seat: CapturedRouteHandler = { invoke: createVoiceHandler() }` 做编译期钉桩——**不采纳**：该钉桩自身也走方法双变，钉不住任何东西；改成属性语法则桩自己必报错（它要证的正是「能当 invoke 用」）。记 MINOR。

**`VoiceResponseLike.end` 第一版写成 `end(chunk?: unknown)`，被评审打回。** 理由「Node `end` 首参是 `any`、逆变满足、假 res 直接匹配」只在第三点站得住；实测改成 `end(chunk?: Buffer)` 后 typecheck exit=0 且 204 全绿，假 res 无需改动（它的 `end(chunk?: unknown)` 是记录器天性、HEAD 版即如此）。**`unknown` 在这里是不必要的收窄面逃逸**：同接口的 `writeHead` 与 `VoiceRequestLike` 都具象，只有它失守。后续批次给 M4 写响应面时，先用最窄的真类型试一次，别因为「Node 那边是 any」就顺着写 `unknown`。

**`_approvalId` 的安全边界有规则源码实证。** `mergeHostEvent` 的第三参是**形参**（不是类型参数，也不是变量/导入）。`dsh(no-underscore-identifier)` 的 visitor 在 `scripts/oxlint-plugin-dsh/index.mjs:280-296`，只覆盖 `VariableDeclarator.id` / `FunctionDeclaration.id` / `ClassDeclaration.id` / `PropertyDefinition.key` / `MethodDefinition.key`，**不含 params**——所以加下划线不触发该规则，`no-unused-vars` 归 0，零级联。JSDoc 的 `@param` 已同步。

**注释失真修正 3 处**（需求 6.6，均只改那一句）：`index.ts` 座位 doc 的 `@param`/`@returns` 随座位形态改写；`index.ts:277` 的「见 `SettingsCardSeatProps`」指代失效（被指代者已搬进 `apply`，且只剩 `t` 键）→ 改指 `apply` 内 `NotificationsSettingsCardSeat`（`:268`）；`tests/client/settings.spec.tsx:613` 的 `renderRegistered` doc 把「注入面由适配层送到卡上」限定为 `t` 并补注 scope 走闭包。

**`settings.spec` 的座位面是真修正，不是按测试的误解造假面。** 原声明 `ComponentType<NotificationsSectionProps>`（**卡面**）描述的是错的组件——注册进子槽的实际是**座位件**。评审做了三次变异证明改后行为仍被钉住：座位件改 `t: () => 'MUTATED'`（不读 `props.t`）→ 2 failed；`notificationsSettings: undefined` → 2 failed；把 shared 的 `inject` 改成 `() => ({})`（模拟适配层丢 scope）→ `client-inject G1b` + `settings R1` 双红。**故「改成座位面」没有削弱回归守卫。**

**本批读数：** typecheck exit=0；本包六条 `0/0/0/0/0/0`、`Error/`=0；本包 `test` **204 passed / 12 文件 / 0 skipped**（= 基线；5 个 spec 的 `it(`/`expect(` 与 `git show HEAD:` 逐一相同，`git diff -U0` 中无任何 `expect(` 行被增删）；全仓 **73/99/1/8/5/1（187）→ 25/99/0/7/5/1（137）**（降 50 = AS 48 + DEF 1 + UNU 1，无一条上升；**剩余 25 处 AS 全在 `dsh-git-worktree`，交 T-B9**）；`as unknown as` **296 → 295 行**（= 9.1 的终值）；`EXT` 25 不变；`oxfmt --check` 9 文件 exit=0；注释两族 0/0；无 `@ts-ignore`/`@ts-expect-error`/`eslint-disable`；无 `package.json`/`pnpm-lock.yaml`（`@deepseek-ai/cordis` 是原有 devDep）。

### T-B9（2026-10-29）· `dsh-git-worktree`：全仓六条归零的收口批，CAND-2 与 CAND-1 是**反例面**

**本包 133 处 + 根脚本 4 处全清，全仓六条首次全 0。** 三轮推进、一次提交。对账：AS 25 = 17（8.1）+ 3（8.4 的 `client-index`）+ 5（8.6 的 `session-lookup` 1 / `settings-register` 1 / `smoke` 3）；ANY 99 = 6（8.2）+ 43（8.3：`commands.spec` 41 / `manager.spec` 1 / `stubs/dsh-scope` 1）+ 50（8.4：`client-index` 35 / `index.spec` 13 / `badge` 1 / `legacy-menu` 1）；UNU 7 = 本包 3 + `check-repo.mjs` 的 `readJson`；CON 5 + EQ 1；EXT 25 / 12 文件。**133 + 4 = 137 = 全仓前值**，逐条自洽。

**UNU 的归属曾被我算错（评审纠正）：8.5 是 2 处，不是 3 处。** `dirName → _dirName` 与删 `sourceSessionId` 属 8.5；第三处 `settings-register.spec.tsx` 的 `cardMeta` 按任务卡归 8.6。**合计仍是 3，但子任务账要按 2 + 1 记**，否则 cardMeta 被重复计入。后续批遇到「任务卡给了 N 处、实测也是 N 处，但分节对不上」时，先核分节归属，别把总数对就当过。

**CAND-2 与 CAND-1 是同一判据的反例面，这条必须带进 9.2。** 两家都被批准，但**只有 CAND-1 用了签名收窄**：
- `dsh-session-notification`（CAND-1，T-B8）：`createVoiceHandler` 体内**只读** `req.method`/`req.url`/`res.writeHead`/`res.end`，不把 req/res 交出去 → 收窄零痛，测试用普通假对象即可。
- `dsh-git-worktree`（CAND-2，本批）：`routes.ts` 的 handler 把 req/res **整体委托**给 shared 的 `isLoopbackRequest(req: IncomingMessage)`、`readJsonBody(req: IncomingMessage)`、`writeJson(res: ServerResponse, …)`（13+ 处调用点）→ 收窄必在 shared 侧 `TS2345`，故走 C6 备选：**零 src 改动**，`new ServerResponse(req)` 真实对象 + `vi.spyOn(res,'end')` 穿透（不带 implementation = 保留原实现只记录，`writeHead` 落真实 `statusCode`，比原纯桩**断言力更强**）。
- **判据不是「是不是 HTTP handler」，是「handler 是否把 req/res 各自交给实型入口」。** CAND-2 的论证缺口正在这里（T-B5·4.3 已记），本批给出了正反两面的实证。

**`Object.assign` 的可用边界被本批实测钉清（与 T-B3/B6/B7/B8 的先例不冲突，差在键的性质）。** `session-lookup.spec` 没用 `Object.assign`，因为 cordis 4 对**已被别的 fiber `provide` 的服务名**赋值会抛 `cannot set property "slots" in multiple fibers`。反之 `Object.assign(new Context(), { on, commands, inject, effect, provide })` 不抛 —— 键都不是跨 fiber 的服务名。**故判据是「assign 的键是不是跨 fiber 的服务名」，不是「能不能 assign」**：新建 Context 挂测试用服务面可继续用 T-B3 配方；要挂**真服务名**就得走 `ctx.provide(...)` + 让对端 fiber 自己 `ctx.get`。同理 `ctx.get` 在 `index.spec` 里**不可覆写**（cordis 服务解析走它，覆写后 `ctx.webServer` 解析成替身 mock 的返回值，18 例全红），`webServer` 因是带私有成员的 class 也只能 `provide`。

**唯一「新增」的类型断言其实是净减少。** `src/host/commands.ts:289` 的 `const cwd = (…) as string`：该行原本是**两处** `(agent as any)`，现在 1 处具名 `as string`。必要性成立：上游 `SessionHeader.cwd` 是**可选**，`cwd` 被原样透传给 `createSubprocessRunner` → `subprocess.spawn({ cwd })`，`undefined` 时等价「跟随进程 cwd」（要么在进程 cwd 的仓库里 `rev-parse` 成功、静默用错仓库，要么 `GIT_FAILED` 被 handler 的 catch 归一成既有 error 文案）；加 `typeof` 守卫会新增短路分支与新文案 = 改行为。`as string` 运行期擦除，传给 manager 的仍是 `undefined`，与 HEAD 逐字一致。**交付说明里应写「断言总数净减、无新增断言站点」，不要写成「唯一新增断言」**（评审纠正的原措辞）。

**8.5 是本批唯一改行为的地方，每处都有需求条款背书。** S1 拿得到 ctx → 直调 `ctx.logger.warn`（cordis 的 `logger` 是内置服务，非注入，不会 undefined）；S2 是纯工厂 → 组合根注入可选 `warn`，`workspace.ts` 的 `HookContext.logger` 保持可选、缺失即静默（两个生产调用点都传完整 `Context`，线索未被丢弃）；S3 客户端半区无 logger 服务 → 两处 `console.debug` 改 `onDiagnostic?`。**S3 的组合根按 C10 明写「不接线」，这是真实的生产可观测性降级（从浏览器 console 可见降为零），属 C10/CAND-4 的已决损失，必须在 9.2 作为「已决损失」点名，不能当成实现细节略过。**

**3 个 console 断言用例经变异证明没有变弱。** 还原 `else console.warn` → `workspace.spec` 的 ⑧ 变红；还原 `console.debug` → `fork-entry-menu.spec` 的 F1b 变红。⑧ 改后仍用 `resolves.toBe(1)` 钉「不抛」、新增 `not.toHaveBeenCalled()` 钉「静默」，比原来只钉「warn 被调用」更严；F1b/F1c 改后钉的是「传了 `onDiagnostic` 就会调」，与组合根不接线是两件事（前者是座位契约，后者是装配选择）。

**两处覆盖缺口（既有，非本批引入，交 9.2 单列）**：① `commands.ts` 的 `header?.cwd ?? session?.cwd` 的 **header 优先链没被任何用例钉住**——变异成只读 `session?.cwd` 后 919 全绿（`makeInvocation` 把两者都设成 `'/repo'`）；② `SessionsServiceLite.binding` 是必填，但据实现者注释线上 sessions 面可能更窄（缺 `binding`），而 `src/client/index.ts:227` 无守卫直调 `ctx.sessions.binding(current)`，本批让替身去补这个可能不存在的成员。两条都不阻塞本 spec，但要如实登记。

**死 `eslint-disable` 登记（不删，T-B4/T-B7 先例）**：`src/host/tools.ts:14`（HEAD 即已失效，挂在 `import` 上方，下一行从来没有 `any`）；`tests/stubs/dsh-scope.ts:32`（本批把 `any[]` 改 `unknown[]` 后变死）。`stubs/dsh-scope.ts` 模拟的 `@deepseek-ai/dsh-scope` **全盘未安装**（`.pnpm` 无条目），上游 `.d.ts` 不可读，故沿用 T-B4/T-B5 已评审通过的同文件形态 `constructor(..._args: unknown[])`，不凭调用点推断形状。

**本批读数：** typecheck exit=0；本包+脚本六条 **`0/0/0/0/0/0`**（前 133 + 4）；本包 `test` **919 passed / 36 文件 / 0 skipped**（= 基线；21 个改动 spec 的 `it`/`expect`/`describe` 与 HEAD 逐数相同，全批仅 10 条 `expect` 行变化 = 授权 3 例 + 5 条纯变量路径改名 + 1 条去 `as never`）；**全仓六条 `0/0/0/0/0/0`**（前 25/99/0/7/5/1 = 137），oxlint exit 首次转 0；本包 `EXT` **25 → 0**、全仓 `EXT` **0**（改写面清零，只剩 figma-mcp 的 `.mjs` 例外）、`check-repo imports` = 4（TYPE4 1 + TYPE6 3）；`as unknown as` **295**（未增）；`oxfmt --check` 32 文件 exit=0；注释两族 0/0；零新增 `@ts-ignore`/`@ts-expect-error`/`eslint-disable`；无 `package.json`/`pnpm-lock.yaml`/`tsconfig`/`.oxlintrc.json`/`lib/` 改动。

## 交付物清单（T-B10 · 9.2 落稿）

四份清单在这里定稿；前两份的明细表在 Implementation Notes 的 **E-2**（注释失真）与 **E-3**（`dirName` 无效），本节省去重复正文，只给结论与索引。

### 清单 1 · 候选表裁决与最终形态（CAND-1 ~ CAND-4）

| 编号 | 符号 | 触及处数 | 裁决 | **最终形态（实际落地的）** | 与预写方案的差异 |
| --- | --- | --- | --- | --- | --- |
| CAND-1 | `dsh-session-notification` · `createVoiceHandler` | 40（1 spec） | 已批准 | **用了签名收窄**：`(req: VoiceRequestLike, res: VoiceResponseLike) => Promise<void>`；平台注册处 `VoiceWebRoute.handler` 与 `registerVoiceEndpoint` 零改动 | 无差异（T-B8 落地） |
| CAND-2 | `dsh-figma-mcp` / `dsh-git-worktree` · 路由 handler 面 | 13（2 spec） | 已批准 | **两包都没用收窄**，改走 C6 备选「真实 Node 对象」：figma-mcp 用 `new IncomingMessage(new Socket())` / `new ServerResponse(req)` + `vi.spyOn`（T-B5）；git-worktree 用 `new ServerResponse(req)` + 穿透 `vi.spyOn(res,'end')`（T-B9）。两包均零 src 改动 | **有差异，且是判据性差异**：见下 |
| CAND-3 | `dsh-git-worktree` · `createWorktreeManager` 的 `warn?` | 1 console | 无需裁决 | 已按可选扩参落地：`createWorktreeManager({ git, dirName?, warn? })`，组合根 `src/index.ts` 接线，默认 no-op 在生产不可达 | — |
| CAND-4 | `dsh-git-worktree` · `mountForkEntryMenu` 的 `onDiagnostic?` | 2 console | 无需裁决 | 已按可选扩参落地：`onDiagnostic?: (message: string, detail?: unknown) => void`，缺省静默 | — |

**CAND-1 与 CAND-2 的裁决相同、落地相反，判据必须随报告一起交付。** 两家都批了「收窄签名」，但只有 CAND-1 真用：
- `dsh-session-notification` 的 `createVoiceHandler` **体内只读** `req.method` / `req.url` / `res.writeHead` / `res.end`，不把 req/res 交出去 → 收窄零痛。
- `dsh-figma-mcp` 的 handler 把 req/res **整体委托**给 `writeJson(res: ServerResponse)` / `readJsonBody(req: IncomingMessage)` / `isLoopbackRequest(request: IncomingMessage)`；`dsh-git-worktree` 同理（`isLoopbackRequest` / `readJsonBody` / `writeJson` 共 13+ 处调用点）→ 收窄必在 shared 侧 `TS2345`，只能走 C6 备选。
- **判据不是「是不是 HTTP handler」，是「handler 是否把 req/res 各自交给实型入口」。** CAND-2 的原始论证缺了这一条（T-B5·4.3 已记「前提缺口」），本 spec 用正反两面把它补上了。后续再遇同类候选，先查这一点再谈收窄。

### 清单 2 · 「注释因删断言失真」（需求 6.6）

**定稿：5 组 9 句，全部只改那一句的事实面、未整段重写。** 明细见 **E-2**：`dsh-cost-panel/tools.ts` 的 cast 断言前提（T-B4）、`dsh-figma-mcp/anchor.ts` 三句形参名（T-B5）、`dsh-session-notification` 三处座位/指代（T-B8）、`dsh-git-worktree` 两处日志兜底与 `defineTool` 推断（T-B9）。**T-B1/T-B3/T-B6/T-B7 五批无此类失真**（这五批删的断言所在处没有「因为类型对不上所以断言」这类句子）。

### 清单 3 · `dirName` 选项无效登记（需求 4.5）

**已落地**：`dsh-git-worktree/src/host/manager.ts:662` 的解构改为 `dirName: _dirName = DIR_NAME`，**选项键与默认值双双原样保留**，组合根与全部测试字面量零改动、行为零变化。明细见 **E-3**。**遗留待作者追认**：该选项当前是**死选项**（不参与任何行为），本 spec 只做了「让它不再报 `no-unused-vars`」，是否应当真正接线属对外接口面决策，不在本 spec 范围。

### 清单 4 · 第七类（`TYPE-4`）的唯一例外

**全仓只剩 1 处，不是「已归零」——必须单列。**
- 位置：`packages/dsh-figma-mcp/tests/skill-bundle.spec.ts:3` 的 `../scripts/verify-skill-bundle.mjs`。
- 为何不能改成 `.ts`：`R-1-CM-RT-13` 要求「技能包必须能被 Node 直接执行、不得依赖 TS 构建」，而 `R-1-CM-TYPE-4` 要求「包内相对导入必须带 `.ts`/`.tsx`」。该文件是**给 Node 跑的构建期脚本**，改成 `.ts` 会让 `R-1-CM-RT-13` 破；保持 `.mjs` 则 `R-1-CM-TYPE-4` 的正则（只匹配 `.js`）也就不匹配它。**两条条款在这一处正面对撞。**
- 关闭条件：① 走条款维护流程给 `R-1-CM-TYPE-4` 补一条「`.mjs` 构建脚本导入」的显式豁免；或 ② 把该脚本里的纯函数搬到 TS 侧、由 TS 侧测试直接 import（`verify-skill-bundle.mjs` 就不必被 spec 导入）。
- **现状读数**：`check-repo imports` = 4 处 = `TYPE4` **1**（本例外）+ `TYPE6` **3**（归上游 `spec-standard-shared-surface`）。全仓宽松正则（匹配 `.js` 相对导入、排除 `lib/types/`）为 **0**。

### 阻塞点报告

**无挂起批。** 九批（T-B1 ~ T-B9）全部提交，无一批因候选表裁决未到而挂起；CAND-1/CAND-2 均按「已批准」分支推进（后者走备选方案，理由见清单 1）。

### 两项「已决损失」与两处「既有覆盖缺口」（不阻塞，但须点名）

- **已决损失（C10/CAND-4）**：`dsh-git-worktree` 的 `mountForkEntryMenu` 两处 `console.debug` 改成可注入的 `onDiagnostic?` 后，**组合根按 C10 明写不接线** → 生产上这两条诊断（归属未命中、渲染期注入失败）无人接收，可观测性从「浏览器 console 可见」降为零。这是 C10 的预定形态，不是实现走偏，但必须在交付说明里作为已决损失点名。
- **已决损失（需求 5.3）**：`dsh-git-worktree/src/host/workspace.ts` 的 `HookContext.logger` 缺省从「退回 console.warn」改为「静默」。出口本身仍在（两个生产调用点都传完整 `Context`），只是宿主未注入时不再落 console。
- **既有覆盖缺口（非本 spec 引入）**：① `dsh-git-worktree/src/host/commands.ts` 的 `header?.cwd ?? session?.cwd` 的 **header 优先链没被任何用例钉住**（变异成只读 `session?.cwd` 后 919 全绿）；② `SessionsServiceLite.binding` 是必填，但线上 sessions 面据注释可能更窄（缺 `binding`），而 `src/client/index.ts:227` 无守卫直调 `ctx.sessions.binding(current)`。两者都不阻塞本 spec，建议单开清理项。
- **同族残留（集成校验发现，非本 spec 引入，规则抓不到）**：七包里有 **两包的设置卡座位仍用旧形态**——`dsh-figma-mcp/src/client/components/settings/register.ts:33` 与 `dsh-git-worktree/src/client/components/settings/register-settings-card.ts:62` 的 `CardSeatProps` 写 `t?: (key: string) => string` + `scope?: unknown`，且 `scope` 仍从 `props.scope` 取值后接一处 `props.scope as X | undefined`。**这两个文件在本 spec 内一行未改、开工前也没有 `as never`（0 处）**，故 M1 从未分配给它们（任务卡只给 T-B4/T-B6/T-B7/T-B8 分配了 M1）。它们能过类型检查，是因为上层 `SettingsCardContextLike.register` 把组件位窄化成 `(props: never) => unknown` —— **`never` 出现在参数位等于关掉了该座位的平台面约束**，这是 `no-as-never` 规则抓不到的同族逃逸。其余五包已统一为定型形态（座位只声明消费键 + 具名谓词守卫 + fail-closed，`isTranslate` 五处目标面各取自己座位的 props 面）。**建议单开清理项**：把这两包的 `register` 组件位从 `(props: never) => unknown` 收成真实平台面，再按定型形态加守卫。

### 收尾读数（9.1 定稿）

| 项 | 结果 |
| --- | --- |
| 全仓六条 `AS/ANY/DEF/UNU/CON/EQ` | **`0/0/0/0/0/0`**（基线 `179/101/8/16/8/2` = 314） |
| `pnpm exec oxlint … packages scripts` 退出码 | **0**（本 spec 期间首次转 0；此前的「恒 1」来自本批自己） |
| `pnpm -r typecheck` | **exit=0**（20 个 workspace 项目全绿） |
| `EXT` 真实（全仓改写面） | **0**（44 → 0：cost-panel 18 / git-worktree 25 / figma-mcp 1 例外保留） |
| 口径 ⑦ `check-repo imports` | **4 处** = `TYPE4` 1（清单 4 的例外）+ `TYPE6` 3 |
| `as unknown as` | **295 行 / 304 处**（基线 300/310；不含 `lib` 为 288 行 / 291 处，`lib/` 段 7 行 13 处）。轨迹：T-B5 → 299、T-B6 → 297、T-B7 → 296、T-B8 → 295 |
| 注释两族（需求 6.9） | `no-plan-coordinate` **0**、`no-change-history` **0**（= 开工基线，未上升） |
| 逐包测试（需求 6.2） | 十包逐一与基线相等：103/19、309/23、50/7、141/13、830/25、416/18、276/22、351/22、204/12、919/36 → 合计 **3599 passed / 197 文件 / 0 skipped**（与 T-B0 基线逐项相同；3 个 console 用例只换断言目标、通过数不变） |
