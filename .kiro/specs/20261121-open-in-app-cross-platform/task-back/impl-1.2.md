---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.md
---

## 变更摘要

- **① Terminal 口径（裁决后核对，代码未动）**：名册无 `id: 'terminal'` 行、无 `Terminal.app` bundle（`grep -nE "id: 'terminal'|Terminal\.app" src` 零命中；其余 `'terminal'` 命中均为 `group: 'terminal'` 取值与 `windowsterminal` / `gnometerminal` 的 id 片段），`finder` 是唯一覆盖根行 → 与裁决后的 `design.md:386/447/698`、`tasks.md:14` 一致。本轮未改 `tasks.md` / `design.md`。
- **② 删掉不可证伪的顺序断言**：删除原「应用根顺序即优先级」用例（连同 `isUserLevelRoot` / `firstUserIndex` 永不执行分支），改为「覆盖根字面值与 `design.md:386` 逐字一致，且不落在其它行」——逐 id 断言「带覆盖根的 `app` 行 ≤1 且值 ≡ `DESIGN_COVERAGE_ROOTS`」「其余行一律无 `roots`」＋ `coverageIds ≡ ['finder']`。
- **② 归属注释**：测试文件头写明「应用根的顺序语义（默认两处根、系统级先于用户级＝需求 3.3）归 3.1 的 `tests/behaviors/locator.spec.ts` 解析矩阵；该文件 3.x 才存在，单行名册的顺序断言不可证伪」。
- **③ args 守卫改白名单**：删 `LAUNCH_COMMANDS` 9 项黑名单，改逐元素形态白名单 `isArgvTemplateFragment`（只允许：`{path}` 占位本身 / 独立 flag 且后一元素 ≡ `{path}` / 内联 flag 且值 ≡ `{path}`），覆盖全部 34 行；`Finder`、`code`、`zed`、`.app` 路径、`Contents/MacOS` 均落不进白名单。
- **④ 去掉判别联合弱化**：删 5 处 `as { kind: string }` 与 3 处 `as { fsNames?: … }` 强转；`darwinChainOf` 返回 `readonly Locator[] | undefined`，`head?.kind === 'app'` 后按判别联合直读 `fsNames` / `roots`；`DARWIN_KINDS` 收窄为 `readonly Locator['kind'][]`。
- **名册源码本轮零改动**：RED 阶段临时改成旧值（多一个覆盖根 + 旧 `args`），跑完按备份逐字节还原（`grep Applications/Utilities|'-a'|Terminal.app` 零命中，`finder` 行回到 `roots: ['/System/Library/CoreServices']` / `args: [PATH_TOKEN]`）。
- 测试文件改动：`tests/shared/editor-catalog.spec.ts` +183 −?（上一轮已含 6 例 macOS describe，本轮重写其中 2 例、收紧 4 例）。

## 证据明细

### RED（新断言在旧值下能红）

- 命令：`CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1`（在包目录）
- 旧值注入：`finder` 的 `roots` 改回 `['/System/Library/CoreServices', '/Applications/Utilities']`、`args` 改回 `['-a', 'Finder', '{path}']`
- **RC=1，`Tests 2 failed | 30 passed (32)`**；红的正是本轮两条新断言：
  - `覆盖根字面值与 design.md 的 app（覆盖根）一行逐字一致，且不落在其它行（需求 3.1）`
  - `启动参数模板只含参数、不含命令名（34 行逐元素的形态白名单）`
- 30 例保持绿 → 新断言钉的是本轮整改点，不是旧行为。原始输出：`task-back/impl-1.2.red.log`（亦在 `impl-1.2.log` 首段）。

### GREEN（还原后全绿）

- 同命令，**RC=0，`Tests 32 passed (32)`**。原始输出：`task-back/impl-1.2.green.log`。

### 逐条验收标准核实（票面 tasks.md:13-18 最新版）

| 票面条目 | 守护断言 | 结果 |
|---|---|---|
| 逐项声明 macOS 链：应用包（含系统内置项的应用根覆盖：Finder）与开发者目录（Xcode） | `declared ≡ EXPECTED_DARWIN_IDS`（28 项，名册顺序）且逐项链非空；`EXPECTED_DARWIN_BUNDLES` 27 项逐项 `toEqual`；`xcode` 链 ≡ `[{kind:'xcode'}]` | PASS |
| 启动参数模板只含参数、不含命令名；macOS 应用包命中时启动形态为「系统按应用包打开」 | 逐元素白名单 + 独立 flag 后继必须是 `{path}` + 每行 `args` 含 `{path}`；`finder.args ≡ ['{path}']`（`open -a <bundle>` 由宿主编排，归 4.1） | PASS |
| 可观察完成①「每个被使用于 macOS 的定位器种类都有代表行」 | `used ≡ ['app','xcode']`，逐 kind 代表行非空，`xcode` 代表行 ≡ `['xcode']` | PASS |
| 可观察完成②「每项 macOS 链非空」 | 声明行逐项 `length > 0`；`NON_DARWIN_IDS` 6 项链恒 `undefined` | PASS |
| 可观察完成③「覆盖根字面值与 design 一致」 | `coverageIds ≡ ['finder']` 且 `finder.roots ≡ ['/System/Library/CoreServices']`；其余 33 行 `app` 定位器 `roots` 恒 `undefined`；RED 证明改成旧值即红 | PASS |
| 需求 3.2 / 3.3（用户级应用目录、系统级优先） | 名册侧只声明「默认两处根缺省」这一数据前提；顺序解析归 3.1（`tests/behaviors/locator.spec.ts`，3.x 落地）——测试文件头注释已写明归属 | 本票口径：数据侧 PASS，顺序语义由 3.1 承接 |
| 需求 3.4（开发者目录指向 CLI 时不显示 Xcode） | `xcode` 行只声明 `{kind:'xcode'}`（不带 bundle 名），判定归 3.2 解析用例 | 数据侧 PASS |

### 代码路径清单

- `packages/dsh-open-in-editor/src/shared/editor-catalog.ts`：本轮零改动（上轮 1.2 的 28 项 `darwin` 链、`finder` 覆盖根与 `args` 保持不变）。
- `packages/dsh-open-in-editor/tests/shared/editor-catalog.spec.ts`：头部注释改写（含 3.1 归属行）、import 增 `type Locator`、`DARWIN_OVERRIDE_ROOTS` → `DESIGN_COVERAGE_ROOTS`、删 `LAUNCH_COMMANDS` 增 `STANDALONE_FLAG_RE` / `INLINE_FLAG_RE` / `isArgvTemplateFragment`、`DARWIN_KINDS` 收窄、`darwinChainOf` 返回 `readonly Locator[]`、kind/bundle/finder 三例去强转、顺序用例替换为覆盖根字面值用例、args 用例改白名单。

### 门禁实测（原始输出见 `task-back/impl-1.2.log`）

| 命令 | RC | 结果 | 判定 |
|---|---|---|---|
| `CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1` | 0 | `Tests 32 passed (32)` | 本票 spec 绿 |
| `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` | 1 | `Test Files 14 failed \| 14 passed (28)`、`Tests 67 failed \| 451 passed (518)` | 失败数与 1.1 基线**逐数相同**（评审已核清单 md5 一致），全落承接票；完整输出 `task-back/impl-1.2.test.log` |
| `pnpm -C packages/dsh-open-in-editor typecheck` | 2 | `TS_ERRORS=26`（TS2339×20 + TS2305×5 + TS7006×1），`editor-catalog.spec.ts` 与 `src/shared/editor-catalog.ts` 零命中 | 与 1.1 基线逐条同数，本票零新增 |
| `pnpm fmt:check` | 0 | `All matched files use the correct format.`（564 文件） | PASS |

`RC` 取最后一条验证命令（`fmt:check`）= 0。

### 两类红的区分（中间态约定）

- **本票引入的红：0。** 名册单测 32/32 绿；`src/shared/editor-catalog.ts` 在 typecheck 日志零命中。
- **包级已登记承接的红（67 例 / 26 条类型错误）**：`macApp` / `macExecutable` / `macDeveloper` / `candidates` 消费方 → 4.1 / 4.2；`TERMINAL_ROW_ID` 消费方（`app-labels.ts`、`visible-editors.ts`、菜单与 i18n spec、`protocol.spec.ts`、`editors-api.spec.ts`、`icon.spec.tsx`）→ 6.1 / 6.3；路由 spec 3 份 → 5.1 / 5.2。无无票红点。

### CONCERNS

- ③ 白名单的唯一边界：独立 flag 必须紧跟 `{path}`，故**无值布尔 flag 置于末尾**（如 `['{path}', '--wait']`）会被判红。现名册 34 行无此形态（6 种现状：`[PATH_TOKEN]`、`['--directory', PATH_TOKEN]`、`['--workdir', PATH_TOKEN]`、`['-d', PATH_TOKEN]`、`[`--cd=${PATH_TOKEN}`]`、`[`--working-directory=${PATH_TOKEN}`]`）；后续若出现无值 flag，需在判据里为该形态开受控例外（如「末尾 flag 必须 ∈ 已知无值 flag 集合」），不在本票预置。

### 自审

- 占位标记：两文件 `grep -nE 'TBD|TODO|FIXME|HACK|XXX'` 零命中。
- 断言对象仍是行为与数据（链内容、覆盖根字面值、args 形态、kind 覆盖），未读私有数组、未比对实现内部形态。
- 未触碰 `tasks.md` / `design.md`、未创建 git 提交、未越出 EditorCatalog 边界（运行时 / 路由 / 客户端 / Windows-Linux 链零改动）。
