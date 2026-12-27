# 任务 4.2 实现回执 · open-design 配置页断言

- 任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 4.2 节（_Requirements: 2.3, 3.1, 4.1, 7.3, 9.3, 9.4, 9.6, 9.8_；_Depends: 2.5–2.7_）
- 工作目录：`.dsh/worktree/worktree/auto-2f21200b`
- 状态：完成（未提交、未推送）

## 1. 五组断言 → 落点

| 任务要求的这组 | 落点与判据强度 |
| --- | --- |
| 三段顺序、保存入参不含启用字段、测试入参等于草稿 | `tests/client/components/settings/settings-card.spec.tsx:209`（恰三段、顺序固定）、`:218`（**按 `data-config-section` 的渲染顺序真判**，两两成前序——2.6 评审实测的「把状态段前移仍绿」在这条下必红）、`:232`（段内无标题）；`tests/client/components/settings/register.spec.tsx:272`（只改原文时保存入参只有 `rawConfig`，逐条比对 `[{op:'set',path:['rawConfig'],value:…}]`，出现 `enabled` 即红）、`:292`（保存不改写 `enabled`）；`settings-card.spec.tsx:390`（测试请求体 = `state.field` 草稿文本，不是已保存值）、`:405`（草稿为空不发体） |
| `FIELDS` 与渲染出的字段行数咬合 | `settings-card.spec.tsx:306`（「登记一项就有一行」：集合、顺序、形态三项逐行比对——登记了没渲、渲了没登记两侧都红） |
| 行关且启用字段为真：禁用 + 就地提示（组件级桩） | `tests/client/components/settings/parameters-section.spec.tsx:328`（行关 + 启用为真 → 启用字段 `disabled`、说明位换成行关提示、原说明零命中）、`:345`（行关但启用为假 → 不禁用）、`:356`（行开 → 无行关形态） |
| 四档归并与徽章 / 状态点的渲染色 | `settings-card.spec.tsx:656`（渲染面只出现四档，同档在不同分支取同一组渲染色）、`:341`（偏离态字段行内零徽章）；`tests/client/components/settings/status-tone.spec.ts:180`（四档 ↔ `Tag` tone / `StateDot` state 的双向映射）、`:197`（每个渲染分支都归入四档，无第五档） |
| 保存 / 启用 / 清除后各重拉一次状态读数；测试结果不回填状态 | `register.spec.tsx:308`（保存落定后重拉一次）、`parameters-section.spec.tsx:278`（启用后重拉一次）、`:305`（清除后重拉一次）；`settings-card.spec.tsx:425`（测试失败只更新结果区，不写配置、不回填状态）、`:438`（测试后状态段仍是服务端快照）、`:454`（结果区只显示字典文案） |
| 两个配置项各成一行、标签数 = 「恢复默认」按钮数、无覆盖徽章 | `settings-card.spec.tsx:261`（两个字段各成一行、各带一枚「恢复默认」）、`:291`（默认态两枚都禁用）、`:298`（偏离态逐行可点） |

## 2. 读数

- `pnpm -C packages/dsh-open-design-mcp test` → `Test Files 24 passed (24)`、`Tests 302 passed (302)`
- `pnpm -C packages/dsh-open-design-mcp typecheck` → 退出码 0

## 3. CONCERNS

1. **「保存入参不含启用字段」只在 `register.spec.tsx` 判**：`settings-card.spec.tsx` 是组件级（卡拿不到宿主写通道），保存面的契约因此落在注册点那一层。位置在 `register.spec.tsx` 而不是 `settings-card.spec.tsx` 是分工结果，不是漏判。
2. **行关形态仍靠桩**：宿主 `plugins.bundle.config` 槽不下发行启用态、本仓插件未声明 remote 取不到 `pluginManager/listBundles`（4.5 第 11 项），组件级桩是本票唯一可执行形态；实机缺口在 4.5 登记。
3. **`status-tone.spec.ts` 与共享 `status-tier.spec.ts` 有一处判据重叠**：前者判「徽标五名 → 四档」的包内归并，后者判「四档 → 宿主取值」的共享映射；两张表都在断言里被逐项钉住，重叠是刻意的（任一侧漂移都能红）。
