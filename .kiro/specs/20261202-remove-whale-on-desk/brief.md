# Brief: 20261202-remove-whale-on-desk

## Problem

`dsh-whale-on-desk`（桌面鲸鱼桌宠：精灵浮层 + 点击发声 + 成长台账 + 悬停统计牌）在 2026-12-02 决定整体下线。它占着一个 host+client 双半区包、三条 `webServer.register` 路由（`state` / `poke` / `assets`）、一张设置卡、一套精灵图资产与 4 个专用脚本；同时在仓内兼「示范源」：`dsh-plugin-shared` 的座位顺序表是**可执行代码**（`'whale-on-desk': 50`），根 README 与两份 limits 拿它凑计数，两条条款拿它做负例复验，另两条拿它的文件做判定边界举例。

只把目录删掉，上述位置会全部指向不存在的路径：座位表把幽灵包名带进聚合 tab 排序；条款里的负例复验变成「按图索骥找不到文件」的不可证伪断言。

## Current State

**被删对象**

- `packages/dsh-whale-on-desk/`：私有 workspace 包 `@heavenzhen999/dsh-whale-on-desk` v0.2.2，94 个文件 / 1.2M，含 `assets/manifest.json`、`assets/scale.json` 与精灵图；`src/index.ts` 注册三条路由，`src/client/index.ts` 挂浮层与设置卡。
- `scripts/whale-scan-sheet.mjs`、`scripts/whale-process-sprites.mjs`、`scripts/whale-measure-scales.mjs`、`scripts/whale-make-test-grid.mjs`：精灵图切图/量尺/测试网格工具，仅被历史计划文档引用，不参与任何判定。
- `docs/limits/whale-on-desk.md`：整份包限制档（v0.2.2）。

**活引用（代码与文档面）**

| 位置 | 形态 | 处理 |
| --- | --- | --- |
| `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:68` | 座位顺序表 `'whale-on-desk': 50` | 删键 |
| `packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts:397` | 同表断言 | 同步删 |
| `packages/dsh-plugin-shared/README.md`（6 行常量表） | 消费方清单单元格含该包 | 从单元格删该包名，保留其余 |
| `README.md:15` | 包表行 | 删行 |
| `README.md:123` | 「本仓 7 个画设置卡的插件包」 | 计数改 6，删枚举项 |
| `packages/dsh-figma-mcp/src/client/index.ts:9`、`packages/dsh-figma-mcp/tests/behaviors/config.spec.ts:9`、`packages/dsh-figma-mcp/src/client/i18n/index.ts:129`、`packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx:84`、`packages/dsh-open-in-editor/src/client/index.ts:61`、`packages/dsh-open-design-mcp/src/client/i18n/index.ts:13` | 注释里「照抄鲸鱼某文件 / 与鲸鱼同款」 | 改指向仍存在的同形态文件；无可替代时删该半句 |
| `docs/todo/`（3 份） | 历史差距登记条目点到该包 | 按历史清零规则处理 |
| `pnpm-lock.yaml:650` | workspace 包条目 | 由 `pnpm install` 重生成 |

**规则面引用（需实测复验）**

| 位置 | 现状 | 需换成 |
| --- | --- | --- |
| `docs/standards/2-common-插件包骨架.md:131` | 负例复验（2026-12-01 复核）：删该包的 `dsh.client` 报 `R-2-CM-PKG-8`；同句已并列 `dsh-open-in-editor` 的对照 | 以仍有双半区声明的包为主例重写，并按新主例重跑 |
| `docs/standards/1-client-locales与样式.md:28` | 负例复验：删该包 `CARD_EN` 的 `[KEY.birthdayPlaceholder]` 报 `R-1-CL-I18N-2` | 换一个仍有 zh/en 双字典、键可临时删的包（如 `dsh-ui-plus`），重跑并记新输出 |
| `docs/standards/1-client-locales与样式.md:58` | 行内样式判定边界举例：该包 `overlay.tsx` 的 `HOVER_CARD_STYLE` / `BUBBLE_STYLE` | 换一个仍有「常量对象 style」形态的包文件，重跑 `dsh(no-inline-style)` 验证边界仍成立 |
| `docs/standards/2-common-跨包共享与复制.md:36` | 「逐字镜像」非判据对象对照：`dsh-figma-mcp` 与该包同名 `slot-contract.ts` | 换 `dsh-figma-mcp` 与另一个仍有 `src/client/contracts/slot-contract.ts` 的包 |
| `docs/limits/ui-plus.md:29` | 「与其他 6 个插件包」共处聚合 tab，枚举含该包 | 计数改 5，删枚举项 |
| `docs/limits/plugin-shared.md:33` | 「消费方为 7 个插件包」，枚举含该包 | 计数改 6，删枚举项 |
| `docs/规范维护.md:323` | 变更记录行：`R-1-CM-TEST-8` 与 `TEST-7` 口径消歧，实测依据点名该包的 `tests/index.spec.ts` | **去标识化**：删包名与文件名，保留「某包 `tests/index.spec.ts` 被误报」这一判定事实（不整行删，避免变更史断条） |

**历史记录（零残留目标面）**

- `历史计划归档`：107 个文件提到该包，其中 `历史计划归档` 是它的过程档专档。
- `.kiro/specs/`：94 个文件提到该包，多为「把鲸鱼当范例/消费方」的引用；在飞的 `20261125-spec-plugin-config-unified` 其 brief / ui-design / task-back 有提及（`tasks.md` 无）。

**可行性核对（已做）**

- 门禁脚本（`scripts/check-*.mjs`、`scripts/lib/*.mjs`）、CI、`tsconfig*.json`、`pnpm-workspace.yaml` 均不硬编码该包；`private: true`，无外部消费者；其他包的 `src/` `tests/` 只有注释级引用，无 import.
- `check-standards` / `check-repo` 不校验文档中被引用路径是否存在，故规则面举例改写与删包可分开提交、各自绿。

## Desired Outcome

1. `packages/dsh-whale-on-desk/`、4 个 `scripts/whale-*.mjs`、`docs/limits/whale-on-desk.md` 不存在。
2. 活引用与规则面引用全部清零；注释改指的文件真实存在。
3. 四处条款举例指向仍存在的文件，且负例复验按新举例**重新实测**，写明复核日期与命中消息。
4. 计数与实际包数一致：画设置卡的插件包 6 个（根 README 同步）、聚合 tab 共处 5 个、shared 消费方 6 个。
5. `grep -ri whale`（排除 `node_modules`、`.git`、`pnpm-lock.yaml`）**零命中**，含 `历史计划归档` 与 `.kiro/specs/**`。
6. `pnpm-lock.yaml` 无该 workspace 包条目，`pnpm install --frozen-lockfile` 通过；`pnpm check:all` 全绿。

## Approach

一份 spec、三批推进，同一 worktree 分支；提交按面切分（规则面改动单独一次提交）：

1. **删本体与可执行引用**：删包目录、4 个脚本、limits 专档；删座位表键与断言；`pnpm install` 重生成 lockfile。这一批必须同一次提交，否则中间态门禁红。
2. **文档与注释面**：根 README 两处、shared README 常量表、6 处注释指向；`历史计划归档` 与 `.kiro/specs/**` 历史清零、`docs/todo/**` 三条。
3. **规则面收口**（单独提交）：4 处条款举例重写 + 负例复验重跑；三处 limits 计数（ui-plus 6→5、plugin-shared 7→6）；规范维护一行去标识化。

**历史清零规则**（已定）：专档整个删除（`历史计划归档` 与仅因该主题存在的证据文件，如 `历史证据文件`）；其余历史文件删掉含该包名的**整句/整行**，连带该行的计数或枚举项；表格行只为它存在的删整行。**不**把历史句改写成别的包名，**不**重算历史数字。

**条款举例为何不照 CLEAN 一次过**：负例复验的正确性取决于「改坏真的会报错、改回真的零命中」，替代包是否被同一条判定命中必须现测；套用旧结论会留下一条看似完整、实则从来没人跑过的记录。

## Scope

- **In**：删包与 4 个资产脚本、`docs/limits/whale-on-desk.md`、shared 座位表与断言、根 README 包表与计数、6 处注释指向、lockfile 重生成、`历史计划归档` 与 `.kiro/specs/**` 历史清零、`docs/todo/**` 三条；规则面 4 处举例重写与负例复验、两份 limits 计数、规范维护一行去标识化。
- **Out**：
  - 本机 `~/.dsh/profiles/web` 的已安装副本（用户自行处理）。
  - Figma 里的鲸鱼设计稿（仓外资产，人工删除）。
  - 恢复或替代桌宠能力（不新建同类插件）。
  - 新增/作废条款、改判据实现、改 `docs/门禁规范.md` 归属表（本次无条款增减）。

## Boundary Candidates

- **边界一：可执行引用**（座位表与断言、lockfile）——删错即红，必须与删包同批提交。
- **边界二：文档与注释面**（README 包表与计数、6 处注释、历史清零、todo 三条）——不报错，靠全仓 grep 与「改指路径存在」核对兜。
- **边界三：规则面**（4 处条款举例与复验、3 处 limits 计数、规范维护一行）——依赖实测输出，单独一次提交。

## Out of Boundary

- 其他插件的功能行为（只改注释指向，不动实现）。
- 条款语义调整：若处理中发现某条失去唯一合适举例，登记到 `docs/todo/` 而不是改条款。
- 在飞 spec `20261125-spec-plugin-config-unified` 的任务范围与审批状态（只清理其历史提及）。
- 补足条款「实测依据」中与该包无关的其他陈旧引用。

## Upstream / Downstream

- **Upstream**：无。该包是叶子消费者（用宿主 `webServer.register`、`__ModuleLoader__` 与会话事件），不被任何包 import。
- **Downstream**：`dsh-plugin-shared` 座位表少一格；`docs/standards` 的示范源少一个包，后续新包的负例复验改用本 spec 选定的替代包。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261129-standards-enforcement`（负例复验栏的格式与「去标识化 vs 删行」口径须与它一致，不改其条款编号与判定器）、`20261026-spec-standard-*`（四处举例的出处，只换举例）、`20261125-spec-plugin-config-unified`（仅清理历史提及）。

## Constraints

- 工作在本任务 worktree（`worktree/auto-08f60795`）内，不在主工作区散落改动。
- **规则面提交边界**：`docs/standards/**`、`docs/limits/**`、`docs/规范维护.md`、判据实现的改动合并为一次提交，不与删包、文档面的改动混在同一次提交（`AGENTS.md` 第 12 条）。本次合并为一份 spec 是用户决定：删除不属「功能新增 / 缺陷修复 / 版本发布」，规则面 spec 级单独立项因此不适用；提交级约束照旧成立。
- `scripts/whale-*.mjs` 随删包同批：它们是资产工具、不参与任何判定，删掉不改变判定行为，不计入规则面。
- `check:all` 每次提交必须绿；若中间某次提交因顺序问题必红，改用 `--no-verify` 并在提交说明写明原因（`docs/规范维护.md` §6.4）。
- 不推远端（本次不触发部署）。
- 残留验收唯一口径是 `grep -ri whale`（排除 `node_modules`、`.git`、`pnpm-lock.yaml`）零命中，不用中文词替代检查。
