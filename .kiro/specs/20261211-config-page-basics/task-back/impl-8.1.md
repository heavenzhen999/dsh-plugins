STATUS: READY_FOR_REVIEW
TASK: 8.1 九包版本 lockstep（第 2 轮：补 4 处版本面残留 + 九包全量套件）
RC: 0（9 包全量 test 全 RC=0，共 278 文件 / 5747 项；check-repo 退出码 1，红项仅 R-2-CM-SHARE-4 ×6，属票 8.2）
EVIDENCE: /tmp/t81-fix-sn.log /tmp/t81-fix-figma.log /tmp/t81-fix-uiplus.log /tmp/t81-full-{cost-panel,git-worktree,open-design-mcp,open-in-editor,plugin-shared,prompt-hub}.log /tmp/t81-checkrepo3.log /tmp/t81-fmt4.log

## 变更摘要

- 改前版本基线（非 lockstep，逐包各异）：`cost-panel 0.14.0` / `figma-mcp 0.6.0` / `git-worktree 0.15.1` / `open-design-mcp 0.2.1` / `open-in-editor 0.13.1` / `plugin-shared 0.4.0` / `prompt-hub 0.2.0` / `session-notification 0.9.0` / `ui-plus 0.6.0`。
- 44 个 lockstep 点位统一到 `0.16.0`：8 个可装包各 5 处（`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md` blockquote、`docs/limits/<短名>.md` blockquote）；`dsh-plugin-shared` 4 处（无自身版本字面量）。
- 第 2 轮补漏（评审驳回 1）：`session-notification/tests/package-assets.spec.ts:25-26` 包版本硬断言 `0.9.0` → `0.16.0`（用例名与断言各 1 处）。
- 第 2 轮补漏（评审驳回 2）：`figma-mcp/src/behaviors/bridge-client.ts:72` 的 `CLIENT_INFO.version`（本插件自身握手上报）`0.6.0` → `0.16.0`；上游 `serverInfo`、`BRIDGE_VERSION`、`@figwright/mcp` 声明等 `0.6.0` 全部保持原值。
- 第 2 轮补漏（本轮自查追加）：`ui-plus/src/client/components/badge/badge.module.css:1`、`ui-plus/src/client/behaviors/ui-plus.module.css:1` 头注 `dsh-ui-plus v0.6.0` → `v0.16.0`（同为自身上报版本，不属上游豁免）。
- 其余前轮改动不变：`open-design-mcp/tests/version.spec.ts` 的 4 处 README / limits 断言、`figma-mcp` 与 `open-design-mcp` 的 `src/version.ts` 头注、3 处 README 示例注释的当前版本号，均随值同步。
- 未动：`tasks.md`、`dsh-plugin-shared/README.md`（票 8.2 面）、行为代码、`docs/limits/*.md` 的历史沿革叙述。

## 证据明细

| 驳回项 / 可观察完成 | 取证 |
| --- | --- |
| 驳回 1：九包「包版本断言」全扫 | `rg -n "\.version\)?\.toBe\('0\.|version: '0\." packages/*/tests`（滤 `pluginVersion` / `serverInfo` / 上游）→ 命中的写死版本断言只有 10 行：9 包 `tests/version.spec.ts` 各 1 行 + `session-notification/tests/package-assets.spec.ts:26` 1 行，取值全为 `0.16.0`；`rg -n "pkg\.version\|packageJson\.version" packages/*/tests` 仅 `package-assets.spec.ts:26` 一处，已改 |
| 驳回 1：session-notification 整包 | `pnpm -C packages/dsh-session-notification test` → `RC=0`，`Test Files 18 passed (18)` / `Tests 261 passed (261)`（日志 `/tmp/t81-fix-sn.log`） |
| 驳回 2：CLIENT_INFO | `rg -n "CLIENT_INFO = " packages/dsh-figma-mcp/src/behaviors/bridge-client.ts` → `{ name: 'dsh-figma-mcp', version: '0.16.0' }` |
| 驳回 2：clientInfo 断言同步检查 | `rg -n "clientInfo" packages/dsh-figma-mcp/{src,tests}` → 仅 `src/behaviors/bridge-client.ts` 2 行（JSDoc + 实参），`tests/` 零命中；`bridge-client.spec.ts` 对首帧只做 `toMatchObject({ jsonrpc, id, method: 'initialize' })`，不含 `clientInfo` 字段值，无需同步 |
| 驳回 2：figma 整包 + 类型 | `pnpm -C packages/dsh-figma-mcp test` → `RC=0`，`20 passed` / `Tests 485 passed`；`pnpm -C packages/dsh-figma-mcp typecheck` → `RC=0` |
| ui-plus 头注 2 处 | `rg -n "dsh-(…九包…) v0\.1[0-9]" packages/*/src packages/*/tests` → 只剩 2 行，均为 `v0.16.0`；`pnpm -C packages/dsh-ui-plus test` → `RC=0`，`15 passed` / `Tests 222 passed` |
| 九包全量套件（防窄套件漏遮） | `for p in …; do pnpm -C packages/dsh-$p test; done` → 全 `RC=0`：cost-panel 83/2045、figma-mcp 20/485、git-worktree 40/913、open-design-mcp 25/333、open-in-editor 32/645、plugin-shared 23/282、prompt-hub 22/561、session-notification 18/261、ui-plus 15/222（合计 278 文件 / 5747 项） |
| 驳回 3：全仓旧值扫描 | 命令：`rg -n '0\.14\.0\|0\.15\.1\|0\.13\.1\|0\.9\.0\|0\.2\.1\|0\.4\.0\|0\.2\.0\|0\.6\.0' packages/*/src packages/*/tests -g '!*.snap' \| grep -v '10\.4\.0'`。结果 37 行，按类分：**本包当前版本 0 行**（唯一一处 `0.9.0` 断言与两处 `v0.6.0` CSS 头注、一处 `0.6.0` 握手上报均已改）；上游 Figwright `0.6.0` 25 行，全部落在 `dsh-figma-mcp`（`@figwright/mcp` 声明 3、`BRIDGE_VERSION` / release tag、`pluginVersion` 字段 19、插件下载版本文案 2、`mount.spec` 的 `plugin.version` 1），豁免；宿主 SDK `0.2.1-rc.2` 2 行（`skill-contract.ts`）；历史与协议标签 10 行（见下节） |
| 历史与协议标签 10 行（未动，逐类理由） | cost-panel 5 行：`v0.2.0 数据桥` 4 行（指 `/state` 数据体版本，非包版本）+ `PATH_SESSION_COST is gone (v0.4.0)` 1 行（移除史）；session-notification 1 行 `C-VAL v0.4.0`（模块标签）；git-worktree 3 行（`v0.9.0（05 模块）`、`lookup（v0.9.0, 02）`、`worktree-manager-modal.module.css:125 v0.9.0 UI 修订`）；open-in-editor 1 行 `protocol v0.6.0 类型面`（协议版本）。这些是变更史/协议版本标签，改值会篡改语义，属规则面或 8.2 面，不在版本 lockstep 内 |
| `R-2-CM-DEP-2` 零命中 | `node scripts/check-repo.mjs` → `RC=1`，`DEP2=0`、`RT14=0`，仅 `R-2-CM-SHARE-4` ×6（`packages/dsh-plugin-shared/README.md`，8.2 承接） |
| 版本去重一行 | 9 包 44 点位抽取 → `points: 44 unique: 0.16.0`（shared 报 `no literal src`，与「四处」一致） |
| 格式 | `git diff --name-only \| grep '^packages/' \| xargs pnpm exec oxfmt --check` → `RC=0` |

## 边界与遗留

- 未 `git commit`，未改 `tasks.md`；改动 48 文件（58 insertions / 58 deletions），全在版本面（含本轮 4 处补漏，均在 `src/**` 与 `tests/**`）。
- 遗留（前轮已知，供评审知悉）：`packages/dsh-plugin-shared/src/version.ts:9` 头注仍写「共享包的 package.json（0.1.0）」，升版前即已过期，属源码注释既有漂移，按「不碰行为代码」未动。
- 待裁决（仅一条）：上表「历史与协议标签 10 行」是否也要求清零。若要求，需改测试标题与 CSS 注释的语义（例如把 `v0.2.0 数据桥` 改成不带版本的数据桥表述），属规则面 / 8.2 面动作，本票未做。
