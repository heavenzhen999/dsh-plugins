---
VERDICT: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: 复评自读 `task-back/impl-4.2.log` 全 503 行（L427-503 为复核轮新增：install 关键行 / 两轮启动 URL / 八屏像素表 / 3.5 F1 量测 / 跨包 18→15 条归类 / 采集勘误）、`task-back/impl-4.2.md` 全 88 行、`task-back/impl-04-06-sync.md` 全 75 行、三份 spec 文档的 `git diff`（ui-design 17 行、design 2 行、tasks 9 行）、`~/Workspaces/open-design-workspace/dsh-plugins/{04-ui-plus,06-open-in-editor}.html` 现状、同项目 `screens.md:32-44` 与 `assets/reports/_/{04-ui-plus,06-open-in-editor}.md` 的 2026-12-28 收口节、`assets/briefs/_/04-06-config-fields-sync.md`、`assets/reports/_/04-06-verify-shots/` 8 张截图逐像素复算、临时目录 `shots42/{pixels.json,cardborder.json,collect3.json,measure-sc3-detail.json}`、`/tmp/web42.log` 与 `/tmp/web42b.log` 原文、`/tmp/install42.log`（25 235 B）、端口监听表、`git status --porcelain` 与 HEAD；未重跑四包测试与 4.2 环境
---

## 复评范围

本轮按用户 2026-12-28 裁决（配置页字段数以代码现状为准）复核三条整改链路：① 契约侧 `ui-design.md` / `design.md` / `tasks.md` 的期望条数；② OD 稿面 04 / 06 与 `screens.md`、报告、截图；③ 4.2 自身的回执与 log 修正。只读证据 + 定点复算，未重跑四包测试与 4.2 环境。

## 机械检查（复评）

1. **四包回归未变**：log L1-425 与上一轮同版——`dsh-open-in-editor` 34/617、`dsh-ui-plus` 9/103、`dsh-git-worktree` 44/916、`dsh-prompt-hub` 29/637，四个 `RUN v4` + 四个 `tsc --noEmit`，八项 `RC=0`；`dsh-figma-mcp` / `dsh-open-design-mcp` / `dsh-session-notification` / `dsh-cost-panel` / `dsh-plugin-shared` 未出现在 log，与 `design.md:155`「这四个包不改源码」一致。PASS。
2. **边界仍成立**：`git status --porcelain` = 3 份 spec 文档的 `M`（控制器同轮改动）+ `impl-4.2.md` / `impl-04-06-sync.md` / `review-4.2.md` 三份未跟踪；无源码、无 `packages/**`、未提交（HEAD `633aac9`）；`impl-4.2.log` 仍命中 `.gitignore:12 *.log`。WITHIN。
3. **占位与密钥**：`impl-4.2.md` / `impl-04-06-sync.md` 的 `TBD|TODO|FIXME|HACK|XXX` = 0；无凭据模式，log 内两处 token 均打码。CLEAN。
4. **契约一致性（本轮新增必查）**：`ui-design.md:78-101` 已就地改写为「界面增强 1 字段 0 线 / 在编辑器中打开 2 字段 1 线」，核对要点 2/3 与用途、不覆盖、要点 5 同步；批准记录追加 `2026-12-28 / 人工确认`（`:184`）。`design.md:398` 改为「在编辑器中打开 1 条；界面增强 0 条；Git工作树 4 条」。`tasks.md` 的 2.5、2.6 任务文本与 4.2 逐屏期望条数同步改为 0 / 1。2026-12-20 的旧字段口径留在 Implementation Notes，但同条加括注「04 / 06 的字段数以代码现状为准，已由下文 2026-12-28 用户裁决取代」，并新增 2026-12-28 裁决条——符合仓内「就地改写 + 原口径括注」的口径，不存在两套活判据；全 spec 已无活的「显示模型徽章 / 注入编辑器行」指针（仅旧决策条与历史回执保留）。
5. **稿面同步（本轮新增必查）**：`04-ui-plus.html` 的「显示模型徽章」0 命中、每画布 `.cfg-field` = 1；`06-open-in-editor.html` 的「注入编辑器行」0 命中、每画布 `.cfg-field` = 2；两页字段间线均来自共用规则 `assets/settings-form.css:161-162`（`.cfg-field + .cfg-field`），页内 `.cfg-div` 元素 0、无 `hr`、无行内 style。逐像素复核 `04-06-verify-shots`：04 浅色卡 y=8 / 223 只有上下卡边框、无内部线；06 浅色卡 y=8 / 181 / 343 = 上下卡边框 + 恰 1 条内部线；深色同构（04 无内线、06 y=181 一条）。
6. **报告与清单**：`reports/_/04-ui-plus.md:186`、`06-open-in-editor.md:158` 各有 2026-12-28 收口节，记 run `d0beafb3` / `947dc42b`、体量 505→387 / 470→454、读数「每画布 1 字段 0 线 / 2 字段 1 线」、几何表 15 / 14 行不动及其冻结依据；`screens.md:44` 记同日收口与 §4 冻结口径（`:48`）。「几何表未改」有明确依据（几何表是共用层取值登记表，不是本页实元素清单），不是漏改。
7. **运行时证据（原 F3）**：`/tmp/web42.log` 与 `/tmp/web42b.log` 实测各 1 行，分别为 `http://127.0.0.1:55386/` 与 `http://127.0.0.1:52316/`（与 log 记录逐字一致，token 已打码）；两端口当前均无监听（实例已关）；install 关键行含 `DSH_HOME`、`目标 profile：web`、三阶段推进、8 包清单与 `INSTALL_RC=0`，与 `/tmp/install42.log`（25 235 B）对得上；`dsh-verify-42/profiles/web/package.json` 的 8 条 `link:` 依赖仍在。
8. **3.5 F1（原 F2）**：机制已改为「线上 18px = 6px flex gap + 0 高空 hint + 12px 字段壳内衬（控制件底 197 → 线 215）；线下 12px 内衬，标签盒顶距线 17.3px 含 5.3px leading」，与 `settings-field-row.tsx:289-297` 无条件渲染 hint、`measure-sc3-detail.json` 的 `_field [135,215] / gap 6px / slider [173,197] / hint [203,203,0]` 三方一致；判定改为「观感可接受 + 登记 `docs/todo/` 交 5.1」，不再以「18px 不成立」关闭。
9. **跨包声明（原 F4）**：复扫 18 条命中 − 3 条 `border-bottom: 0` = 15 条带色，A5 / B3 / C7 与我的复扫逐条一致；A 组 5 条 `0.5px solid var(--dsw-alias-border-l2)` 逐字同值；B 组 `route-panel.module.css:53,265,356` 的 1px 线 token 浅 `#e4e4e7` / `#efefed`、深 `#2e2e35` / `#26262c`（实测在 `settings-card.module.css:153-154,197-198`），按需求 3.6 归为复合块既有外观；C 组 `instance-dialog` 3 条 + 共享 `setting-row` 1 条 + `dsh-git-worktree` 3 条在配置节外。
10. **八屏条数（原 F1）**：`pixels.json` 实测 1 / 1 / 3 / 0 / 1 / 1 / 0 / 4，与改后 `ui-design.md` 逐屏一致；浅色线像素 `rgb(220,221,221)`、深色 `rgb(77,78,80)`，卡边框 `rgb(220,221,222)` / `rgb(78,78,80)`，八屏同值；线 y（395 / 214.7·347.7·480.7 / 374.2 / 269.7 / 211.2·320.2·429.2·538.2）与上一轮我独立取得的像素位置一致。

## FINDINGS（全部非阻断）

1. **Suggestion**：log:L456 的降级扫描写成 `grep -ci "did not activate|failed to import"`——不带 `-E` 时 `|` 是字面量，该命令永远 0 命中，不构成有效判据。实测该日志仅 1 行、`grep -Eci` 亦为 0，结论本身成立；建议把命令改成 `grep -Eci` 或 `grep -ci -e 'did not activate' -e 'failed to import'`。
2. **Suggestion**：log §3 表头「卡边框像素(浅/深)」列里填的是页面底色（`[255,255,255]/[21,21,23]`），真正的卡边框像素在正文明细与 `cardborder.json`。列名或取值改一下，避免引用时读错。
3. **FYI**：关闭命令写作 `lsof -tiTCP:<port>`，占位符未替换为实际端口（端口已在上一行给出、实例实测已关），引用时会被当成模板未替换。
4. **FYI**：仍有一枚残留 headless Chrome（PID 43694，CDP 9461）在跑，页签是 OD 稿 `file://…/08-prompt-hub.html` 等，不是本轮 4.2 的捕获实例；回执「headless Chrome 均已关闭」只覆盖其自身实例，建议注明归属，避免被读成漏关。
5. **FYI**：`screens.md:32` 的 04 行历史列仍写「卡回到「配置」标题 + 两字段」（2026-12-11 记录），与同日收口说明（`:44`）并存；属按日期的流水记录，本轮不回改。20261214 / 20261216 等旧 spec 与 `docs/todo` 里的同名词同理，旧 spec 不追溯符合仓内惯例。

## REMEDIATION

无强制整改项。上述 5 条为非阻断建议，下次触碰该回执 / 日志时顺手处理即可（S1 修命令、S2 改列名、FYI 3 填真实端口、FYI 4 注明 Chrome 归属）。

移交 5.1 的两项保持原口径：

- 3.5 F1 的线上 6px（18px vs 12px）登记到 `docs/todo/<YYYY-MM-DD>-<主题>.md`，写明「共享字段壳空 hint 的 flex gap，观感可接受、暂不收口」与承接方；
- 3.3 F1 的 `design.md:306`「README 链接与常量一致」自动断言——补测或改该行，二选一，不得默默放过。

建议控制器在本条通过后勾选 `tasks.md:167` 的 4.2，并按 5.3 的暂存口径随 spec 收尾提交（三份 spec 文档 + `impl-4.2.md` + `review-4.2.md` + `impl-04-06-sync.md`；`.log` 不入库）。

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.2
- MECHANICAL_RESULTS:
  - Tests: PASS（读证据，未重跑：四包各一次 vitest + tsc，617/103/916/637，八项 `RC=0`）
  - TBD/TODO grep: CLEAN（0 matches）
  - Secrets grep: CLEAN（0 matches；log 内 token 已打码）
  - Static checks: SPOT_CHECKED（零源码改动；复算隔离 profile 8 条 link、两轮启动 URL、端口已关、`.log` 忽略）
  - Boundary: WITHIN（改动面只有控制器同轮的三份 spec 文档与本票回执；无源码、未提交）
  - Boundary audit: CLEAN（4.2 未改 `ui-design.md` / `design.md` / `tasks.md`，也未替控制器做稿面改动；稿面同步单列 `impl-04-06-sync.md`）
  - RED phase: N/A（验证票）
- FINDINGS:
  1. Suggestion：降级扫描命令缺少 `-E`，`|` 被当字面量、永远 0 命中；实测结论仍成立，需修命令。
  2. Suggestion：log 表头「卡边框像素」列填的是页面底色，真实值在正文明细与 `cardborder.json`。
  3. FYI：关闭命令的 `<port>` 占位符未替换。
  4. FYI：残留 Chrome（PID 43694 / CDP 9461）属 OD 稿核对流程，不是 4.2 捕获实例，建议注明归属。
  5. FYI：`screens.md:32` 与旧 spec 里的历史字段描述按日期并存，属流水与「旧 spec 不追溯」。
- REMEDIATION: 无阻断项；5 条建议择机顺手改。SC-4 / SC-5 已按用户 2026-12-28 裁决收口（契约、稿面、报告、截图同轮对齐），八屏 8/8 一致；3.5 F1（6px）与 3.3 F1（`design.md:306` 断言）按原口径移交 5.1。
- SUMMARY: 契约、稿面与实测三方已按代码现状对齐，八屏分割线 8/8 与证据链（DOM + 逐像素 + OD 稿面截图）自洽，仅余证据表述层的非阻断建议，故判 APPROVED。
