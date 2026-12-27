---
STATUS: REVIEWED
TASK: 5.2 一级页卡本体与卡 spec（第 1 轮整改后复评）
VERDICT: APPROVED
EVIDENCE: task-back/impl-5.2.md ｜ /tmp/t52-fix-test.log（466/466 RC=0）｜ /tmp/t52-fix-typecheck.log ｜ /tmp/t52-fix-fmt.log + /tmp/t52-fix-lint.log ｜ /tmp/t52-red2.log ｜ /tmp/rev52-card.log（第 1 轮独立复跑）
---

## 变更摘要

- 第 1 轮唯一阻断项（`testFail` 方位词与四部分段序相反）已整改：`src/client/i18n/index.ts:124` zh 改为「连接失败（{code}）：{reason}；按「使用前置」检查后再点一次「测试」。」，`:164` en 改为 `Failed ({code}): {reason}. Check "Before you start", then click Test again.`——两侧都删掉方位词，改为按区块标题指名；`"[KEY.guideTitle]"` 逐字为「使用前置」/「Before you start」（`i18n/index.ts:143`、`:185`），句子仍准确指得到说明块，语序通顺、无残留的「再点一次测试连接」类旧词。
- 守卫断言落在 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx:747-750`：直接读 `DICT_ZH[KEY.testFail]` / `DICT_EN[KEY.testFail]`（不读渲染结果），两侧同时禁 `下方|上方|below|above`。判据与段序解耦——今后任何一次重排都不会让该句失配，比「方向词与段序一致」的断言更强。用例名写明意图，属可读的行为守卫而非形式断言。
- 第 1 轮已核的六处重点结论不变：四部分 DOM 序 `params → guide → verify → status` 且说明块无段标记、不计段数；布尔行复用共享 `SettingsFieldRow` 的堆叠形态（无卡内自建开关行）；说明句仅在 `state.value.enabled === false` 时交给字段行；验证段一条 `ActionRow`（barrel 导入）、按钮恒为动作词、`[data-action-row]` 恰 1 个；无 chevron／「查看」／面包屑；卡源无 storage／模块级可变状态／「放弃」类按钮。
- 整改只动两个文件（`git status --porcelain` 与第 1 轮同一文件集：i18n、卡 spec；`card-api.ts`、`tests/stubs/ui-primitives.ts` 为第 1 轮改动，未再变）；边界仍在 `figma settings card / i18n 消费面` 内，未碰注册点、组件页、服务端。
- 残留非阻断项（不要求在票 5.2 处理）：`card-api.ts:10-11`「注册点只把卡挂到整包配置槽」要到 5.3 才成立（Suggestion）；`enabled:true` 时说明句不渲染但共享字段行仍留空的 `p[data-settings-field-hint]`（票 2 形态，FYI）；`check:repo` 的 3 条 `R-2-CM-SHARE-4` 由 8.2 承接（FYI）。

## 证据明细

第 2 轮（整改后）证据与两个改动文件的时序核对：两文件 mtime 均为 `15:35:21`，`/tmp/t52-fix-test.log` 收尾 `15:35:24`、`t52-fix-typecheck.log` `15:35:24`、`t52-fix-fmt.log` / `t52-fix-lint.log` `15:35:26`，均晚于改动；且 466 例通过这件事本身要求守卫（只会在新字典取值上通过）已被执行，故证据确在改动之后产生。

| 项 | 命令 / 日志 | 结果 |
| --- | --- | --- |
| 包全量 | `pnpm -C packages/dsh-figma-mcp test` → `/tmp/t52-fix-test.log` | RC=0，`Test Files 18 passed (18)` / `Tests 466 passed (466)`（465 + 新增守卫 1，与卡 spec 由 20 例增至 21 例一致） |
| 类型检查 | `pnpm -C packages/dsh-figma-mcp typecheck` → `/tmp/t52-fix-typecheck.log` | RC=0（`$ tsc --noEmit` 无诊断） |
| 格式 / 静态 | `oxfmt --check`（2 文件）、`oxlint` → `/tmp/t52-fix-fmt.log`、`/tmp/t52-fix-lint.log` | 各 RC=0（fmt `All matched files use the correct format.`；lint 0 字节输出） |
| 方位词 | `grep -rn '下方|上方|below|above' packages/dsh-figma-mcp/src` | 0 命中（自报属实；整改前的两处都在字典文本里） |
| 指向性 | `grep -n guideTitle src/client/i18n/index.ts` | zh「使用前置」/ en `Before you start`，与失败句引用的块名逐字相同 |
| RED | 复用 `/tmp/t52-red2.log` | `Tests 17 failed | 3 passed (20)`，`grep -c AssertionError` = 17（骨架卡下的断言级 RED，整改未动该证据的适用范围） |
| 第 1 轮独立复跑 | `/tmp/rev52-card.log`、`/tmp/rev52-tc.log`、`/tmp/rev52-fmt.log` | 卡 spec 20/20 RC=0、tsc RC=0、oxfmt RC=0（当轮改动前的同一棵树） |
| 仓内自查 | 复用 `/tmp/t52-checkrepo2.log` | RC=1，3 条 `R-2-CM-SHARE-4`（`SettingsFieldRow` / `booleanOnlyFieldRowLabels` 使用方清单缺 figma、`ActionRow` 未登记），票 8.2 承接，非本票文件面 |

FINDINGS：

1. **Suggestion** — `src/client/components/settings/card-api.ts:10-11` 的「注册点只把卡挂到整包配置槽，不向卡注入取数面」要到 5.3 才成立（现 `register.ts` 仍注册行槽、未引用本卡）。建议标注「5.3 后」或改写为设计目标，避免文件头描述当前不存在的代码。
2. **FYI** — `enabled:true` 时说明句不渲染，但共享字段行仍输出空的 `p[data-settings-field-hint]`（`settings-field-row.tsx:427-435` 无条件渲染）。满足「为真时 DOM 里没有这句」的要求，空节点属票 2 的共享形态、卡无法抑制；卡 spec 的 `hintTexts()` 已按非空过滤，源码注释写明了口径。
3. **FYI** — `tests/stubs/ui-primitives.ts` 的两片替身属卡消费共享字段行的必需面（barrel 值导入缺面会直接抛），不在票面三文件清单内，但不越 `figma settings card / tests` 边界。
4. **FYI** — 本轮 `check:repo` 的 3 条 `R-2-CM-SHARE-4` 属已知的中间态红点，票 8.2 的可观察完成即其零命中；本票不改 `packages/dsh-plugin-shared/README.md` 是正确的边界选择。

（本轮无阻断项，无需 REMEDIATION；上述 1 为可选改进，2–4 仅备查。）
