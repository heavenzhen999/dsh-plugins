STATUS: READY_FOR_REVIEW
TASK: 5.2 一级页卡本体与卡 spec（第 1 轮整改：删失败句方位词 + 补守卫断言）
RC: 0
EVIDENCE: /tmp/t52-fix-test.log（包全量 18 files 466 tests RC=0）/ /tmp/t52-fix-typecheck.log（RC=0）/ /tmp/t52-fix-fmt.log + /tmp/t52-fix-lint.log（RC=0）/ RED 仍为 /tmp/t52-red2.log（RC=1，17 条 AssertionError）/ /tmp/t52-checkrepo2.log（RC=1，仅剩 3 条 R-2-CM-SHARE-4，承接 8.2）

## 变更摘要

- 新增 `src/client/components/settings/figma-mcp-settings-card.tsx`：四部分自上而下 = 参数段（`[data-config-section="params"]`，`enabled` 布尔行走共享 `SettingsFieldRow` 堆叠形态 + 假态说明位）→ 使用前置说明块（`[data-guide]`，无段标记）→ 验证段（`[data-config-section="verify"]`，一条 `ActionRow`）→ 状态段（`[data-config-section="status"]`，点 + 徽章 + 说明句）。
- 说明位判据在卡内：`state.value.enabled === false` 时才把 `hintEnabled` 交给字段行（为真时该句不渲染）；判据取已保存取值，不取草稿。
- 验证段按钮恒取 `testButton`（动作词），三态（进行中 / 成功 / 失败）只改描述行的状态点与状态句；取数面在卡内 `useMemo(createFigmaMcpCardApi)` 自建，无模块级可变状态、无自建写链。
- 重写 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx`（21 例）：段序与说明块落位、布尔行堆叠（标签在头行 / 开关是字段壳直接子节点 / 复位键头行右端）、复位启用态、说明位真假两态与「草稿假但已保存真」、拨开关与复位零写盘、`[data-action-row]` 恰 1 个、三态文案、`status → probe → status` 顺序与空体 POST、状态段三态各一次、测试结果不回填状态段、无 chevron / 「查看」 / 面包屑、恒等 `t` 无硬编码中文、失败句方位词守卫。
- **整改 1**：`i18n/index.ts` 的 `testFail`（zh `:124` / en `:164`）删掉方位词——zh 改「按『使用前置』检查后再点一次『测试』」、en 改 `Check "Before you start", then click Test again.`；删词而非换「上方 / above」，段序再重排也不会指错方向。
- **整改 2**：卡 spec 新增一条守卫断言（`文案面` 组），断言 `testFail` 的 zh 与 en 取值不含「下方 / 上方 / below / above」。
- `tests/stubs/ui-primitives.ts`：补 `SettingsValueField` / `SettingsSecretField` 两片（共享字段行经 barrel 值 import，本包替身缺面会直接抛），语义与 cost-panel 同源替身一致。
- `src/client/components/settings/card-api.ts`：仅改写文件头与两处「组件页」措辞（指向新卡、取数面由卡自建），取数行为一行未动。
- `src/client/i18n/index.ts` 另新增两枚键 `verifyTitle`（`settings.verify.title`，「连接测试」/「Connection test」）与 `buttonReset`（`settings.field.reset`，「恢复默认」/「Restore default」）——卡要渲染的标题行与复位键文案，5.1 只给了 `enabled` 的 label / hint；未动其它键与文件头。

## 证据明细

| 项 | 命令 / 日志 | 结果 |
| --- | --- | --- |
| RED（第一轮，骨架） | `/tmp/t52-red.log` | RC=1，`Tests 17 failed \| 3 passed (20)` |
| RED（断言级定稿） | `pnpm -C packages/dsh-figma-mcp exec vitest run --maxWorkers=1 tests/client/components/settings/figma-mcp-settings-card.spec.tsx` → `/tmp/t52-red2.log` | RC=1，`Tests 17 failed \| 3 passed (20)`，17 条全 `AssertionError`（骨架卡返回空 `div[data-figma-settings-card]`；3 例为负例断言空转通过） |
| 卡 spec 首轮全绿 | 同命令 → `/tmp/t52-green2.log` | RC=0，`Tests 20 passed (20)` |
| 整改后包全量 | `pnpm -C packages/dsh-figma-mcp test` → `/tmp/t52-fix-test.log` | RC=0，`Test Files 18 passed (18)` / `Tests 466 passed (466)`（含新增守卫 1 例） |
| 整改后类型检查 | `pnpm -C packages/dsh-figma-mcp typecheck` → `/tmp/t52-fix-typecheck.log` | RC=0 |
| 整改后格式 / 静态检查 | `pnpm exec oxfmt --check`、`pnpm exec oxlint --deny-warnings`（`i18n/index.ts` 与卡 spec）→ `/tmp/t52-fix-fmt.log`、`/tmp/t52-fix-lint.log` | 各 RC=0；其余三文件在 `/tmp/t52-fmtcheck2.log`、`/tmp/t52-lint2.log` 已 RC=0 且其后未再改动 |
| 方位词零命中 | `rg '下方\|below' packages/dsh-figma-mcp/src` | 0 命中（`上方` / `above` 同样零命中） |
| 仓内自查 | `node scripts/check-repo.mjs` → `/tmp/t52-checkrepo2.log` | RC=1：只剩 3 条 `R-2-CM-SHARE-4`（见 CONCERNS），本票文件面 0 命中（先前 1 条 `R-1-CM-DOC-6` 已修） |
| 零命中 | `rg 'localStorage\|sessionStorage\|放弃\|丢弃\|撤销修改\|TODO\|TBD\|FIXME'` 于卡源与卡 spec | 0 命中；骨架 `void props` 已被实现整体替换 |
| 改动面 | `git status --porcelain` | 5 个文件：新增卡 `.tsx`；改 `card-api.ts`、`i18n/index.ts`、卡 spec、`tests/stubs/ui-primitives.ts`；未动 `register.ts` / `client/index.ts` / 组件页两文件 / 服务端 / `tasks.md`；未提交 |

## CONCERNS

1. **`R-2-CM-SHARE-4` 三条由 8.2 承接**：卡改为从 barrel 消费 `SettingsFieldRow` / `booleanOnlyFieldRowLabels` / `ActionRow`，`packages/dsh-plugin-shared/README.md` 的使用方清单与 `ActionRow` 登记未同步（8.2 的可观察完成即「R-2-CM-SHARE-4 零命中」，票面自己写了「新增 `ActionRow` 一行」）。本票未越界改该 README。
2. **字典增两键属边界内的最小让步**：票面文件面写的是「卡本体 + 卡 spec + `card-api.ts` 头注释」，但卡必须渲染标题行（`verifyTitle`）与复位键（`buttonReset`）；5.1 只新增了 `enabled` 的 label / hint。若控制器认为该归 5.1 补记，可回滚这两键并把卡的两处文案改由 5.1 承接（回滚后卡会渲染空文案，不能以现状交付）。
3. **`i18n/index.ts` 文件头仍以「组件页」描述自定义层**（本票只加键 + 改 `testFail` 两处取值，未改头注释）；随 5.3 / 8.2 的陈述收口一并改写。
4. 布尔行的非法值文案位按共享口径传空串（`booleanOnlyFieldRowLabels(t(KEY.buttonReset), '')`）：布尔草稿只可能是 `'true'` / `'false'`，该位不可达，与共享对凭据四位的处理同口径；已在源码注释写明。
