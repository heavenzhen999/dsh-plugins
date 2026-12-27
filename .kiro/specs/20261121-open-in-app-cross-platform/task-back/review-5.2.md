---
VERDICT: APPROVED
TASK: 5.2
ROUND: 1
---

## 核查摘要

独立复核（不采信实现者自报），全部证据为本次评审实测：

| 核查项 | 结果 |
|---|---|
| 边界 | `git status --porcelain` 仅 3 份 spec 修改（`tests/routes/{editors,open-editor,icons}.spec.ts`，+231/−29）+ 未跟踪 `task-back/impl-5.2.md`；`src/` 零改动、名册 / spec 文档零改动 |
| `tests/routes` | `CI=true npx vitest run tests/routes --maxWorkers=1` → RC=0，4 文件 / 92 passed |
| 包级 `test` | RC=1，25 failed / 616 passed（641），失败面与 5.1 契约（28 failed / 605 passed，其中 3 条归 5.2）一致：本票修掉 3 条、剩余 25 条全为 6.1/6.3 |
| `typecheck` | RC=2，5 条且全为 `TERMINAL_ROW_ID`（归 6.1），与 5.1 契约逐条相同，无本票引入 |
| `fmt:check` | RC=0 |
| 占位标记 / skip / 注释断言 | `tests/routes/` 内 `TBD|TODO|FIXME|HACK|XXX`、`.skip/.only/.todo/xit/xdescribe`、`expect(true)`、行首注释里的 `expect(`、均零命中 |
| 退役形态 | `macExecutable|包内可执行|executable.*bundle|Contents/MacOS` 在 `tests/routes/` 零命中 |
| RED 证据 | 本票是测试票，其「RED」= 造变异后必红；以下 7 个变异全部实测红（见下） |

**自造变异（改 `src/` → 跑对应 spec → `git checkout --` 还原，末尾 `git status -- src/` 为空）**

| # | 变异（src 落点） | 结果 | 抓住它的用例 |
|---|---|---|---|
| M1 | `locator.ts:401` darwin `resolved` 改回包内可执行路径 | RC=1（1 red） | darwin 命中应用包 → `resolved` 就是该 bundle 路径 |
| M2 | `locator.ts:241` 去掉 `-a`（`open <bundle>`） | RC=1（1 red） | darwin → `open -a <bundle> <cwd>` |
| M3 | `editors.ts:236` SSH 判定移到解析之后 | RC=1（1 red） | SSH → 502 且零解析 / 零存在判定 / 零 spawn |
| M4 | `editors.ts:240` `tried: [...located.tried]` → `[]` | RC=1（1 red） | linux 链全落空 → `detail.tried` 按链序 |
| M5 | `routes/icons.ts:117` 提取失败 404 → 200 | RC=1（1 red） | 已装但提取失败 → 404 |
| M6 | `routes/icons.ts:124` `content-type` 硬编码 `image/png` | RC=1（1 red） | 200 取到 SVG → `image/svg+xml` |
| M7 | `routes/icons.ts:102` 未知 id 404 → 200 | RC=1（7 red） | 未知 id / 原型链键三类 |

票面六项逐条成立：三平台载荷（M1 + 三平台用例 + 键集矩阵）、macOS 启动形态（M2）、SSH 先于解析（M3 直接以「零调用」为证）、解析全败 tried（M4）、图标三 404 两 200（M5/M6/M7）。

**25 条失败归属（逐文件实测）**：`locales` 2、`app-labels` 5、`editors-api` 1、`icon.spec.tsx` 1、`open-in-app-menu` 4、`service-face` 6、`visible-editors` 2、`workspace-menu` 3、`protocol.spec.ts` 1 = 25。全部命中断言均为「名册 35 项 / 泛化终端行 / 位置替代 / 终端条件剔除」，无一条在 `tests/routes/`；`protocol.spec.ts` 虽不在派单点名的 8 个文件内，但 `tasks.md:113` 已把它显式列为 6.1 承接项，归属成立。无本票引入或掩盖的失败。

**「清掉的是已退役形态」核实**：被删的 4 处断言逐条对应已退役语义——①`resolved` 位于 bundle 内的 `/Contents/MacOS/Electron`（design.md:610 已改「macOS 为 bundle 路径」）；②macOS 上 `explorer` 经可执行解析出行（平台专属行不再声明其余平台）；③「35 项逐项 200」（名册基数 34 + 未声明本平台链按解析全败）；④`icons.spec` 夹具 `/opt/qoder/Qoder.app/Contents/MacOS/Qoder`。每处都有更强的替代断言（精确等值 / 正控换成 `finder` / declared+undeclared 两类互斥覆盖且 `launch` 调用数 == declared.length），无有效断言被净删。

**Implementation Notes 遗留核对**：`1.5 遗留`「`index.spec.ts` 只验能构造三条路由」与 `4.1 契约`「5.2 修该假绿用例」已在 5.1（`344e149c`，「路由表测试升级为行为护栏」）落地——`index.spec.ts` 现含 detect 计数、解析数、argv 展开、iconStore 注入等行为护栏，且本票未越界改它，符合「三份 spec」边界。

## FINDINGS

1. **Suggestion** — `open-editor.spec.ts:386` 的 describe 标注「需求 5.1 / 5.2 / 5.3」，但此处三条用例都是成功路径；需求 5.3（失败不关菜单、行内提示、不写记忆）在路由面只能由错误信封承载，实际由既有「502 / 500 信封」用例覆盖（`:252-291`）。标注口径与覆盖面略不对齐，不影响可证伪性。
2. **Suggestion** — 新用例把名册字面量钉进断言（`detail.tried === ['code.desktop','code']`、win32 的 `C:/Program Files/...`）。这是本票「按链序」的合同，但它把 `editor-catalog.ts` 的链字面值与路由测试耦合；后续改链会连带红。属有意取舍，记录备查即可。
3. **FYI** — 图标侧本票只改了 1 行夹具（`resolved` 形态），三 404 / 两 200 的覆盖沿用 `20261113` 既有用例；变异 M5–M7 证明这些断言在当前 `src` 下仍是活的护栏，故不构成「无本票贡献」的空壳，但票面「图标三种 404 与两种 200」实为继承而非新增。
4. **FYI** — `command-not-found` 的 `tried` 只测了 linux 命令名链（安装源落空的 `tried` 形状未测）；若后续要守「安装源优先」的 tried 语义，需另补一例，超出本票字面覆盖要求。

## REMEDIATION

无（APPROVED）；上述 1–4 均为非阻塞项，不要求整改。

## SUMMARY

三份路由 spec 在边界内落地，票面六项覆盖经 7 个自造变异逐条实测可红，25 条包级失败全部落在 6.1/6.3 且无遮蔽，退役形态断言为「替换为更强断言」而非净删。
