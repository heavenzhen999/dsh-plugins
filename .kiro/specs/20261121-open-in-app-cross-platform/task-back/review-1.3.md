---
VERDICT: APPROVED
TASK: 1.3
ROUND: 1
---

# 评审 1.3 · Windows 定位器声明

评审依据：`kiro-review` + `kiro-heaven-custom` + `session-hygiene`。证据全部自取：`git diff`（本票未提交改动）、两文件源码、`design.md` 303–395·450–487、`requirements.md` 全 107 行、`tasks.md` 1.3 与 Implementation Notes，四次门禁实跑 + 一次**置换实验**。实现者报告只当线索。

## 核查摘要

| 项 | 结果 |
|---|---|
| Tests（本票验收） | PASS —— `CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1` RC=0，`39 passed (39)`（1.2 基线 32 + 本票 7 条，7 条全绿） |
| Tests（包级） | FAIL 但零新增红点 —— RC=1，`Tests 67 failed | 458 passed (525)`；`×` 标题清单与 1.2 基线 `impl-1.2.test.log`（67 failed / 451 passed / 518）`diff` **为空**；458−451=7 恰为本票新增例且全绿；67 例全落承接票 4.1/4.2/5.1/5.2/6.1/6.3 |
| Static checks | typecheck RC=2，`error TS` = **26**，消息集合与 `impl-1.1.typecheck.log` `diff` **为空**；`editor-catalog.ts(0)` / `editor-catalog.spec.ts(0)` 零命中；`pnpm fmt:check` RC=0（564 文件） |
| TBD/TODO grep | CLEAN —— 0 命中（TBD/TODO/FIXME/HACK/XXX） |
| Secrets grep | CLEAN —— 0 命中 |
| 改动面 | `src/shared/editor-catalog.ts` 172+/2−（两行注释改写）、`tests/shared/editor-catalog.spec.ts` 128+/0−（纯追加）；`args:` 改动行 = 0 |
| Boundary | WITHIN —— 只动 `EditorCatalog` 与其单测；另有无跟踪回执 `task-back/impl-1.3.md` |
| Boundary audit | CLEAN —— 未越界到 `editor-locator` / registry / 路由，未新增跨边界依赖，`id`/`group`/`args`/`darwin`/`linux` 一字未动（diff 逐行核） |
| RED phase | VERIFIED（弱形，见 F2） |

**逐项独立核实（不采信自述）**

1. **名册基数与声明集**：`grep -c '^    win32: \['` = **26**；名册 34 = 26 声明 + 8 不声明，与测试 `toHaveLength(26)` 一致，脚本枚举平台键确认 8 行（`finder`/`xcode`/`iterm` 仅 darwin，`filemanager`/`gnometerminal`/`konsole` 无平台键（linux 归 1.4），`kitty`/`ghostty` 仅 darwin）。
2. **排除集合理性**：8 行逐一按「有无 Windows 发行版」核——`finder`/`xcode`/`iterm`（macOS 专属）、`filemanager`/`gnometerminal`/`konsole`（Linux 专属）、`kitty`/`ghostty`（仅 macOS + Linux）→ **无可疑排除**；26 声明行逐一核（含易误判的 `warp`、`zed`、`fork`、`tower`、`qoder`、`gitbash`、`windowsterminal`）**均有 Windows 发行版**，无凭空多出的行。
3. **design kind 代表行**：`vscode`=`app-paths`、`androidstudio`=`install-record`、`intellij`=`scan`、`sublimetext`=`file`、`explorer`=`cli` 与 design.md:381–387 逐条一致；`explorer` 链为 `[{kind:'cli',name:'explorer'}]`，与 :389「不保留 `fixed`，系统自带行改由 `cli` 表达」及票面「打开器行用命令名」一致。
4. **链序断言真能失败（本轮关键核实）**：我把 `vscode` 链的 `app-paths` / `file` **置换**后跑同一命令 → **RC=1，`Tests 2 failed | 37 passed`**，红项正是「链序：注册表在前…」与「代表行…注册表在链首」；还原后 md5 逐字节相同（`5767c227…`）再跑 **RC=0 / 39 passed**。断言的实现方式（`WIN32_KIND_RANK` 单调不减 + 链末恒 `cli` + `vscode` 逐项 `toEqual` + 多环链行数 >19 非空洞守卫，实测 24/26）钉住了 kind 次序，非恒真。
5. **args 白名单**：本票 `args:` 改动行 = 0；1.2 落地的白名单用例在 diff 中**零删改**（测试文件纯追加 128 行），39 例全绿 → 白名单未改弱、未扩张。
6. **需求核对**：1.1（未进 PATH 也能出现）——23 行链首为注册表定位器（`app-paths`/`install-record`），`gitbash` 链首为机器级绝对路径 `file`，`explorer`/`windowsterminal` 为系统别名 `cli` 单环；均不依赖用户加 PATH。1.2（多来源只出一行）——每行一条链、同行多来源按链内首命中收敛，行级去重按设计归 3.1/6.1，名册层无重复行。未绕过或降级 requirements.md:22–23 与 design.md:381–392。

## FINDINGS

1. **FYI** — 链序断言已被**置换实验**独立证明可失败（见核查摘要 4），非空断言；1.2 教训（不可证伪的顺序断言不许写）未复发。
2. **Suggestion** — RED 证据偏弱：`impl-1.3.md` 的 RED 是「数据未落地 → 5 例红」，空链首先触发 `length > 0`，这不能证明**顺序**语义会红。建议同类名册顺序断言在 RED 段附一次置换/篡改实验（本轮我已代跑，结果可直接登记）。
3. **Suggestion** — `WIN32_KIND_RANK` 把 `app-paths`/`install-record` 同为 0、`scan`/`file` 同为 1，只钉「注册表 → 固定路径 → 命令名」三级，**同层内次序未约束**（如某行把 `install-record` 排在 `app-paths` 前不会红）。design 未规定同层次序，故不算缺陷；若 3.1 解析矩阵依赖同层优先级，宜在 3.1 侧钉住而非名册侧。
4. **Suggestion** — 若干 `cli` 兜底名与官方命令行工具名不符（`sublimetext`=`sublime_text` 而非 `subl`、`gitkraken`=`gitkraken` 而非 `gk`、`gitbash`=`git-bash` 通常不在 PATH 上）。不影响需求 1（Windows 未要求「只提供 CLI 的行要出现」，该条是需求 2.3 的 Linux 口径），真机边界亦已由 design 测试矩阵登记；但真机核验或 3.2 的「PATH 有 CLI」夹具沿用这些名字时会失真。
5. **FYI** — 口径张力：design.md:387「`cli` … 仅用于『无 bundle 可定位』的打开器型行」字面与该行自举的代表行 `kitty`（linux）及本票逐行 `cli` 兜底不一致。票面 1.3 明确要求逐行声明「命令名」，故本票按票面执行正确；建议 7.x/8.x 收口时把该句改写为「打开器型行必用，其余行仅作链末兜底」，避免后被读成约束。
6. **FYI** — 实现者报告「每行首端为注册表定位器」措辞过强：`gitbash` 链首是 `file`，`explorer`/`windowsterminal` 是 `cli` 单环。代码本身合规（这三行无机器级 App Paths 可写），仅报告表述需收窄。

## REMEDIATION

无需整改（VERDICT: APPROVED）。FINDINGS 2–5 为非阻塞建议：2、4 可在真机核验票（7.1 已登记豁免）或 3.2 落地时处理；5 建议并入 spec 文本收口。

## SUMMARY

26 行 win32 链与 design kind 表代表行逐条一致、8 行排除集按「有无 Windows 发行版」核实无错配，链序断言经置换实验确认可失败，包级 67 红与 26 条 TS 错误分别与 1.2 / 1.1 基线逐条相同、新增 7 例全绿——本票 APPROVED。
