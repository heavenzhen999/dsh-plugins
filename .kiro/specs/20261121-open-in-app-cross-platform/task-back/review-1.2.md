---
VERDICT: APPROVED
TASK: 1.2
ROUND: 2
---

# 评审 1.2 · macOS 定位器声明（第 2 轮）

评审依据：`kiro-review` + `kiro-heaven-custom` + `session-hygiene`。证据全部自取：`git diff` / `git diff -U0` / `git numstat`、两文件源码与 `tests/shared/editor-catalog.spec.ts`、`git show 67cdd97d^:src/shared/editor-catalog.ts`（旧 `macApp` 真源）、`design.md` 296–455·690–701、`tasks.md` 1–45·110–175、`requirements.md` 38–47，四次门禁实跑（本票 spec / 包级套件 / typecheck / fmt:check）。实现者报告只当线索，不当证据。

## 机械检查结果

- Tests（本票面）：PASS —— `CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1`，**RC=0，`Tests 32 passed (32)`**（25 例旧 + 7 例本票新增；`grep -cE '^\s+it\('`：HEAD 25 → 现 32，无 `it(` 被删）。
- Tests（包级）：FAIL 但**零新增红点** —— `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`，RC=1，`Test Files 14 failed | 14 passed (28)`、`Tests 67 failed | 451 passed (518)`。把 `×` 失败标题清单与 1.1 基线 `impl-1.1.full.log`（`67 failed | 444 passed (511)`）做 `diff`：**72 行逐条相同、差异为空**；518−511=7 恰为本票新增例且全绿。67 例全落承接票 4.1 / 4.2 / 5.1 / 5.2 / 6.1 / 6.3 消费面。
- Static checks：PASS —— `pnpm -C packages/dsh-open-in-editor typecheck` RC=2，`grep -c 'error TS'` = **26**，error 消息集合与 `impl-1.1.typecheck.log` `diff` 为空；`grep -cE 'src/shared/editor-catalog\.ts\(|tests/shared/editor-catalog\.spec\.ts\('` = **0**（改动两文件零命中）。`pnpm fmt:check` **RC=0**（564 文件）。
- TBD/TODO/FIXME/HACK/XXX：CLEAN（两文件零命中）。密钥：CLEAN（仅 `PATH_TOKEN` 常量名）。
- Boundary：WITHIN —— package 侧仅 `src/shared/editor-catalog.ts`（+33 −3）与 `tests/shared/editor-catalog.spec.ts`（+182 −1）；另有 controller 侧 spec 修订（`design.md` 3 处、`tasks.md` 3 处），已在票面声明、不计入实现边界。
- Boundary audit：CLEAN —— `win32` / `linux` 链仍全缺省，未触碰运行时 / 路由 / 客户端，未新增跨边界依赖。
- RED phase：VERIFIED —— `impl-1.2.red.log` 实测 `Tests 2 failed | 30 passed (32)`，两例正是本轮新断言；断言结构亦独立核对为可失败（见下 2）。

## 核查摘要

### 上一轮驳回项逐条复核（不采信自述）

1. **Terminal 覆盖根冲突 → 已按裁决就地修订 spec，代码侧无 Terminal 行**。逐处独立核对六处改动，全部自洽：
   - `design.md:386` 只留 `finder`（`roots: ['/System/Library/CoreServices']`）；`:447` 作「系统内置应用行（`finder`）」；`:698` 作「含 `finder` 的覆盖根」。
   - `tasks.md:14` 作「含系统内置项的应用根覆盖：Finder」；1.2 第三条「可观察完成」已改为「覆盖根字面值与 design 一致」并注明「应用根顺序语义归 3.1 解析矩阵」；Implementation Notes（`:173`）记了裁决、删了原「terminal 不得改」那条。
   - 自洽性：`grep -rn -i terminal`（design/tasks/requirements）只剩 `group: 'terminal'` 语义、`TERMINAL_FAMILY`、6.1 的 `TERMINAL_ROW_ID` 边界三处无关命中；`Applications/Utilities` 在活文档零命中（仅存于 `task-back/` 历史日志与本轮 RED 注入记录）；`共 **8 种** kind`（`:389`）未因删一行而失真；`Finder、Terminal` 的唯一命中是 `tasks.md:173` 的裁决记录本身（追溯刻度，非现行要求）。
   - 实现侧：名册 34 项无 `terminal` 行、源码无 `Terminal.app`，`finder` 是**唯一**覆盖根行（`grep -n 'roots' src` 仅命中类型定义 `:37` 与 `finder` 行 `:165`）。
2. **不可证伪的顺序断言 → 已换成能失败的断言**。原 `isUserLevelRoot` / `firstUserIndex` 永不执行分支随用例一并删除；新用例把 `DESIGN_COVERAGE_ROOTS`（`finder → ['/System/Library/CoreServices']`）这个**字面值**与源码双向比对（非覆盖根行 `rowsWithRoots ≡ []`、`finder` 恰 1 行且 `roots ≡` 字面值、`coverageIds ≡ ['finder']`），迭代 `EDITOR_ORDER` 覆盖全 34 行、无可早退分支、`finder` 确在序内，故「改源码即红」成立；`impl-1.2.red.log` 实测该例在旧值下红。字面值与 `design.md:386` 逐字一致。测试文件头第 17–20 行写明「应用根的顺序语义（默认两处根、系统级先于用户级＝需求 3.3）归 3.1 的 `tests/behaviors/locator.spec.ts`，该文件 3.x 才存在」（实测 `tests/behaviors/` 现无该文件，与注释一致）。
3. **args 黑名单 → 逐元素形态白名单，未被弱化**。`isArgvTemplateFragment` 只认三种形态：`{path}` 本身 / `/^--?[a-z][a-z-]*$/` 的独立 flag / `= {path}` 结尾的内联 flag，且独立 flag 的**后继元素必须 ≡ `{path}`**。命令名（`code`、`open`、`Finder`、`zed`、`.app` 路径、`Contents/MacOS`…）不含前导 `-`，一律被拒；上轮的 `['-a','Finder','{path}']` 在 `args[1]` 处即红（RED 已证）。零误伤：用例对 `EDITOR_ORDER` 全 34 行逐元素跑白名单 + 「每行 args 必须含 `{path}`」+ `finder.args ≡ ['{path}']`，实跑 32/32 绿；现 34 行 args 形态仅 6 种（`[PATH]`、`['--directory',PATH]`、`['--workdir',PATH]`、`['-d',PATH]`、``[`--cd=${PATH}`]``、``[`--working-directory=${PATH}`]``），全部落在白名单内。严格性强于上轮黑名单。
4. **`as { kind: string }` → 判别联合收窄**。`grep -nE '\bas\b'` 在 spec 只剩 `import * as catalog` 与 `as const`（`:298` 的 `['darwin','win32','linux'] as const`），5 处 `as { kind: string }` 与 3 处 `as { fsNames?: … }` 全无；`darwinChainOf` 返回 `readonly Locator[] | undefined`，`head?.kind !== 'app' → continue` 后直读 `fsNames`；覆盖根用例用 `row?.kind === 'app' ? row.roots : undefined`（非 `as`），类型安全且不弱化（非 `app` 分支会给 `undefined`，与字面数组比对必红）。

### 其余独立核实

- **28 项 darwin 链 ≡ 旧 `macApp`**：脚本解析 `67cdd97d^` 的 `macApp`（27 行，排除已退役 `terminal` 行）与当前源码 `fsNames`、测试 `EXPECTED_DARWIN_BUNDLES` 三方比对：**27 / 27 / 27，`mismatched ids: []`，`src-only` / `old-only` / `exp-only` 皆空**（`kitty.app` 小写、`Sourcetree.app`、`Sublime Merge.app`、`Qoder IDE.app` 等与旧路径尾段逐字相同）；再加 `xcode → [{kind:'xcode'}]`（无 bundle 名，需求 3.4 的数据前提）= **28**。`NON_DARWIN_IDS` 6 行与 28 行恰好划分全 34 项。
- **`finder` 契约**：`args: [PATH_TOKEN]`、`fsNames: ['Finder.app']`、`roots: ['/System/Library/CoreServices']` → 与旧 `macApp`（`/System/Library/CoreServices/Finder.app`）同路径、与 `design.md:386/447` 逐字一致；源码零 `'-a'` / `open` 残留（宿主拼 `open -a <bundle>` 归 4.1）。
- **包级红点归因**：失败标题清单 diff 为空 + typecheck 消息集合 diff 为空，两条独立证据共同支持「本票零新增红点」。

## FINDINGS

1. **FYI（「名册源码本轮零改动」只能按内容等价核实，不能按字节证伪）**：1.2 从未提交，工作区相对 HEAD 的 diff 是两轮叠加（src +33 −3），无法隔离出「本轮」的字节差；两文件 mtime（src 19:43:04 / spec 19:43:34）显示本轮两文件都被重写过，而 RED 注入后按备份还原也会产生同样效果，故不构成反证。可核的部分成立：27 个 bundle 名、`finder` 的 `args`·`roots`、`xcode` 形态与上轮 review 记录的旧值描述逐项一致，内容等价无漂移。
2. **Suggestion（design 侧测试矩阵未跟上本票新增断言）**：`design.md:700` 的 `tests/shared/editor-catalog.spec.ts` 行仍只列 1.1 的断言（链非空、`group`、顺序例外、`qoder` 末位、无 `macExecutable` 残留），未纳入本票新增的三组（bundle 名逐项、覆盖根字面值、args 形态白名单）。控制器本次只改了同表 `:698` 的 locator 行。建议 spec 收口时补一行，使本票「可观察完成」在 design 侧也有承接点。不阻断：`design.md:391` 只要求两类守护，本票多出的断言属加强。
3. **FYI（白名单的两处已知边界，实现者已在 CONCERNS 登记）**：① 白名单允许任意 `-`/`--` flag，故 `['-a','{path}']` 这类「把宿主保留 flag 写进 args」不会被本票抓红（只有 `finder` 一例被显式钉成 `['{path}']`）；② 「无值布尔 flag 置于末尾」（如 `['{path}','--wait']`）会判红，当前 34 行无此形态，3.x 新增时须开受控例外。两者均不弱于上轮黑名单，不影响本票判定。
4. **FYI（交付风险，非实现缺陷）**：本轮 controller 的 spec 修订（`design.md` / `tasks.md`）与 `task-back/*.md` 目前均未提交（`git status`：两文件 `M`、`task-back/` 未跟踪），须随本票同一次提交落库，否则五/六处裁决改动易丢。

## SUMMARY

Terminal 口径按用户裁决就地修 spec 六处且自洽、名册侧零残留；不可证伪的顺序断言已换成钉死字面值且 RED 实测可红；args 改形态白名单后命令名一律落不进且 34 行零误伤；判别联合去强转彻底；28 项 darwin 链与旧 `macApp` 三方机械比对逐项相等，包级红点与 typecheck 错误集合均与 1.1 基线逐条相同——零新增红点，可接受为本票完成。
