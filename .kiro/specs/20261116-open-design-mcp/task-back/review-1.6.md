---
VERDICT: APPROVED
TASK: 1.6
RC: 0
EVIDENCE: task-back/logs/impl-1.6-{red,green,typecheck,check-repo}.log + 本次自跑 /tmp/r16-{test,repo,tc}.log
---

# 任务 1.6 独立评审 · 在共享席位登记本插件（shared 侧）

评审口径：`kiro-review`（`~/.agents/skills/kiro-review/SKILL.md`）+ `kiro-impl/templates/reviewer-prompt.md`。实现者报告只作上下文，结论全部由 `git diff` 与自跑命令得到。

## 发现明细

| # | 级别 | 位置 | 说明 |
|---|---|---|---|
| F1 | Suggestion | `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:62` | 表头注释已改「10 张卡」，但全表此刻 10 键、实际落卡的包仍为 9（`open-design-mcp` 的卡由 1.9 落地）。注释语义在 1.9 之前轻微超前一格，无功能影响。 |
| F2 | Suggestion | 同文件 `:26`、`contracts/slot-names.ts:14` | 另有两处「9 张卡注册于此」。二者在 `_Boundary: PLUGINS_SETTINGS_CARD_ORDER（shared 侧）与 seat spec` 之外（前者是该文件里另一条槽注释、后者在别的文件），且以「实际注册的卡」计此刻仍属实，不构成漏改；1.9 落卡时应一并改到 10。 |
| F3 | FYI | `docs/limits/plugin-shared.md:32-33` | 「9 包共用一条 Tab」「消费方为 8 个插件包」未变；因本票只登记 order，未产生新卡/新 CSS 消费方，此刻台账仍与地面真值一致，无需本票同步。 |
| F4 | FYI | RED 证据 | `impl-1.6-red.log` 为实现者自产：用例标题已是「10 个」、`Expected` 含 `"open-design-mcp": 100` 而 `Received` 缺该键，方向恰为「spec 先行」应有的形态；无法从日志反证伪造，但内部自洽且与当前 spec 文本逐字一致。 |

无 Critical / Important 发现。

## 逐条核实

1. **100 是否与既有键冲突** — 全表读出为 `git-worktree 10`、`open-in-editor 20`、`session-notification 30`、`subsession-plus 40`、`ui-plus 60`、`cost-panel 70`、`figma-mcp 80`、`think-zh-expand 90`、`open-design-mcp 100`，十值两两互异；`100` 是既有末位 90 之后的最小整十位，与该表「10 递增、末位追加」的既有约定一致（既有 9 项恰为 10–90）。tasks.md:53 只举了「避免与 `git-worktree: 10` 冲突」，实现取 100 与票面要求不冲突且比票面更严（同时避开了 20–90 全部既有值）。表的唯一性是本票 `toEqual` + `Set.size === values.length` 双断言，自跑通过。

2. **钉子 spec 两处同步 + 第三处** — `git diff` 显示 spec 侧 `toEqual` 表补 `'open-design-mcp': 100`（:402 邻域）、`toHaveLength(9)`→`toHaveLength(10)`（:407），另加用例标题「9 个」→「10 个」；源侧表头注释随改并追加表项。`rg -n 'PLUGINS_SETTINGS_CARD_ORDER'` 全仓消费方均为 `PLUGINS_SETTINGS_CARD_ORDER['<短名>']` 形态（think-zh-expand / ui-plus / cost-panel / session-notification），新增键不影响任何既有取值；其余命中全在 `docs/**`（沿革与 plan 文档，按仓规不同步）。`rg -n '9 张|10 张'` 命中见 F1/F2，均非本票边界内的漏改。**取键形态唯一性**：表内 10 键一律为去掉 `heavenzhen999-dsh-` 前缀的 plugin-short（如 `dsh-think-zh-expand`→`think-zh-expand`），故 `open-design-mcp` 对应 `cordis.patch.yml:10` 的 `heavenzhen999-dsh-open-design-mcp`；tasks.md:17 与 :75 明确该 patch id 即 1.9 的 i18n `NS`（逐字一致，仓检 `R-1-CL-I18N-1`），而「卡的 `id` = plugin-short、`locale` = NS」是本仓四处同值约定里的既有分工——短名与 NS 各司其位，1.9 按短名取 order 时不存在二义。

3. **RED 真实性与顺序** — `impl-1.6-red.log`：15 文件 / 163 用例中恰 1 失败，失败点即 `plugins-settings-seat.spec.ts:393` 的 `toEqual`，`Expected` 含 `- "open-design-mcp": 100`、`Received` 缺该键；`Expected` 侧已有 10 键、用例名已写 10，说明改 spec 先于改源。缺失键与 GREEN 后追加的表项完全对得上（同一键同一值）。时序：RED 12:25:20 → GREEN 12:25:35。结论 VERIFIED。

4. **自跑验收** — `pnpm -C packages/dsh-plugin-shared test --maxWorkers=1` → `TEST_RC=0`，15 文件 / 163/163 通过（与实现者自报一致）；`pnpm check:repo` → `REPO_RC=0`（扫描 18 段 / 10 包）；`pnpm -C packages/dsh-plugin-shared typecheck`（`tsc --noEmit`）→ `TC_RC=0`。包内无 lint 脚本（scripts 仅 `typecheck test`），按协议对改动文件做定向抽查：纯常量表与断言改动，无 type-only import 当值用、无命名空间值缺失、无新运行时依赖，无启动期风险。

5. **越界与文件面** — `git status --porcelain -uall` 仅三行：`M` 两个 `packages/dsh-plugin-shared/**` 目标文件 + `?? task-back/impl-1.6.md`（回执本体）。`packages/dsh-open-design-mcp/**`、`.kiro/specs/**/tasks.md`、`design/**` 零改动，`git diff --stat` 为 2 文件 / +5 −3。shared 包内除这两个文件外零改动。边界 WITHIN。

6. **验收标准与 spec 一致性** — `requirements.md:53-61` 需求 5.1（设置区提供入口）在本票只到「席位机械登记」这一前置步，卡本体与入口呈现由 1.9 承接，与 tasks.md:52-56 的分工一致，属正常拆分而非规避；design.md:599-602 `SeatRegistration` 要求「从 shared `PLUGINS_SETTINGS_CARD_ORDER` 取键值、包内不写 order 字面量」，本票在 shared 侧补齐该表项、未在包内落字面量，依赖方向（包 → shared）未被反转，符合 design 强制选项。

7. **占位标记与密钥** — 两文件 `TBD|TODO|FIXME|HACK|XXX|sk-…|apiKey[:=]` 零命中。

8. **测试有效性** — 表项移除/改值会使 `toEqual` 与 `Set.size` 双断言失败（RED 日志已实证该测试对缺键敏感），非搭架测试。

## 结论

APPROVED。本票为纯机械登记：表项、双断言、注释三处一致，值 100 无冲突，边界与越界均清白，证据（RED/GREEN/typecheck/check:repo）自跑复现。F1–F4 为非阻塞项，其中 F1/F2 建议并入 1.9 落卡时一并收拾。
