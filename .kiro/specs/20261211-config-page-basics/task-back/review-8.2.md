---
STATUS: DONE
TASK: 8.2 文档形态收口
VERDICT: APPROVED
EVIDENCE: task-back/impl-8.2.md；/tmp/rev82-check.log（自跑 RC=0）；/tmp/t82-baseline.log（改前 RC=1、红项 6 条全 SHARE-4）
---

## 变更摘要

- 改动面：7 份文档（根 `README.md`、`docs/limits/figma-mcp.md`、`docs/limits/open-design-mcp.md`、`docs/todo/20261126-配置聚合待迁移.md`、figma / open-design / shared 三份 README）+ 未跟踪 `task-back/impl-8.2.md`；无 code / test / `tasks.md` 改动，边界干净。
- 门禁自跑（唯一必跑命令）：`node scripts/check-repo.mjs` → **RC=0**，尾行「check:repo通过（扫描 25 段 / 9 包…）」；`R-2-CM-SHARE-4` 0 命中。改前基线同一命令 RC=1，6 条红项全为 SHARE-4（`SettingsFieldRow` / `booleanOnlyFieldRowLabels` / `ActionRow` 未登记 / `PLUGINS_ROW_CONFIG_SLOT` / `registerBundleConfigPage` / `registerRowConfigPage`），与实现者自报一致。
- 七项重点全过。①门禁真绿（不是「少了 6 条」）。②`ActionRow` 登记 cost-panel / figma / open-design 三包，与实际 `src`+`tests` import 等集，且未为消红写错描述。③figma README 三处行槽陈述整体换整包槽口径（`:8` 二级页 → 配置卡四部分、`:35` 配置入口、`:121` 原「组件页（行配置槽）」整节），`行槽|row.config|组件页|二级|测试连接|config.enabled` 在该文件零残留。④OD README「清除配置」段与两处「清除即注销」全删（`清除` 在该 README、其卡源码与 limits 均零命中），不是只改一个词。⑤`docs/limits/figma-mcp.md` 已写「模块根导出的 `Config` schema 只有 `enabled` 一项（布尔、默认真）」，与 `src/behaviors/config.ts:25` 的 `z.boolean().default(CONFIG_DEFAULTS.enabled).volatile()` 一致。⑥台账 `:24` / `:83` / `:98` 三句就地改（同一事实三处出现，票面写「两处」实为三处，全改对）；`:18`/`:37`/`:43`/`:44` 是原登记表行与带日期（11-26 / 12-08）读数，文件自述「修复后回填并追加结论，不删条目」，豁免成立；当前唯一仍待办项（行 5 figma 空体测试）不含聚合 tab / 行槽说法。⑦三类被禁陈述在面向使用者的文档面（根 + 8 包 README + `docs/limits/**`）零命中，改动文件无本批票号、无「本节已更新为」式追加说明。
- 事实对码复核（不信自报）：figma 卡「四部分 / 三段、说明块不计段」与 `figma-mcp-settings-card.tsx:1-13` 合同注释逐句一致；OD「同步 / 测试两枚动作 + 一行端点摘要 + 一处状态位」与其卡注释一致；`registerRowConfigPage` / `PLUGINS_ROW_CONFIG_SLOT` 在 `packages/**`（含 tests）确无消费方，登记「无」为事实。
- 建议（非阻断）：根 README「视觉真源一组件一份」条仍只列 `setting-row.module.css` / `settings-field-row.module.css` 两份，本批新增的 `action-row.module.css` 未列，与同批被改成「三份」的 shared README 表述不一致；`design.md:143` 对根 README 只点名四处行槽陈述，故不阻断，下次触碰补齐。
- FYI：`docs/todo/20261206-补漏清单.md:76`/`:532` 的「已落：figma 迁到 `plugins.row.config`、组件页 = 验证 + 状态 + 说明块」在本批后已与事实相反，属 2026-12-08 的时点结论、不在本票点名面；建议单独立项收口该台账户。

## 证据明细

| 检查项 | 取证命令 / 读点 | 结果 |
| --- | --- | --- |
| 门禁退出码 | `node scripts/check-repo.mjs > /tmp/rev82-check.log 2>&1; echo RC=$?` | `RC=0`；尾行「check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））」 |
| `R-2-CM-SHARE-4` 计数 | `grep -c R-2-CM-SHARE-4 /tmp/rev82-check.log` | 0 |
| 改前基线 | `head -8 /tmp/t82-baseline.log` | RC=1，6 行全 SHARE-4（与自报逐条同文） |
| `ActionRow` 行 | `packages/dsh-plugin-shared/README.md:51` 对 `grep -rln ActionRow packages/*/src packages/*/tests` | 三包等集：cost-panel / figma / open-design |
| 其余登记行抽查 | `registerBundleConfigPage` 8 包、`SettingsFieldRow` 6 包、`booleanOnlyFieldRowLabels` 3 包、`classes` 0 包 | 与清单等集（`classes` 用 import 语句精确检索，`host-field-classes` 类误命中已排除） |
| figma README 残留 | `grep -n "行槽\|row\.config\|组件页\|二级\|测试连接\|没有用户可配置字段\|config\.enabled" packages/dsh-figma-mcp/README.md docs/limits/figma-mcp.md` | 0 行 |
| OD 清除按钮残留 | `grep -rn "清除" packages/dsh-open-design-mcp/README.md docs/limits/open-design-mcp.md packages/dsh-open-design-mcp/src/client/components/settings/*.tsx` | 0 行 |
| 台账残留 | `grep -n "行槽\|聚合 tab" docs/todo/20261126-配置聚合待迁移.md` | 仅 `:131`「宿主菜单行槽」（菜单概念，非配置行槽） |
| 占位标记 / 密钥 | `grep -n "TBD\|FIXME\|HACK\|XXX"` 六份改动文档 | 0 行；文档面无凭据字面量 |
| 事实对码 | `sed -n 1,24p packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`、`src/behaviors/config.ts:25`、`src/shared/config.ts:37`、OD 卡注释 `:8-31` | README / limits 的新陈述逐句可对上代码 |
| 改动面 | `git status --porcelain` / `git diff --stat` | 7 M + 1 ??（`task-back/impl-8.2.md`）；无 `packages/**/src|tests` 改动 |
