---
STATUS: APPROVED
TASK: 9.8
REVIEWER: lead
---

# 评审：9.8 配置页正文档位（13）复核与收敛

## 结论

APPROVED（0 文件改动，结论成立）。本票的价值不在改动，而在把「需求 5.1 的后半句到底还能不能判」查清楚了：**八张配置页里六张的字段全部是布尔 / 下拉 / 多行形态，走共享字段行的自渲染分支，标签与控件既无宿主类也无字号声明**——这句话在现状下没有可判对象，属另一立项的缺位，不是「已经合规」。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 档位扫描 | `scan-tiers.mjs --all` | **RC=0**，九包 `violations=0` |
| 九包测试 | 逐个 `pnpm -C packages/<pkg> test` | cost-panel 2069 / shared 249 / figma-mcp 487 / ODM 323 / session-notification 261 / ui-plus 214 / prompt-hub 553 / git-worktree 913 / open-in-editor 645 = **5714**，与我逐包读数一致 |
| 九包 typecheck | 逐个 | 全 **RC=0** |
| 宿主 `.label` / `.input` | 宿主 `ui-primitives/src/settings-form/fields.module.css` | `.label:23` = **13px**、`.input` = **13px**（与已安装 rc.2 产物同值） |
| 字段行两路径 | 读 `shared/src/client/components/settings/settings-field-row.tsx` | `text/number/secret` → 宿主 `SettingsValueField` / `SettingsSecretField`（13）；`boolean/select/multiline` → `nativeFieldOf` 自渲染，`span` 仅带 `data-settings-field-label`，**无类无字号** |
| `SettingRow` 消费面 | `grep 'import.*SettingRow\|<SettingRow' packages/*/src` | **0 处**（只有 shared 自己的测试）；`classes.*` 命名空间 **0 处导入** |

## 裁决

**D1 · 本票不改任何包内声明，正确。** 有声明值的配置项节点（宿主字段类那一路）本来就是 13；自绘文本节点没有一类是「配置项标签 / 取值控件」（分组标题、读数行、说明、动作按钮属判面外）。把 12 改成 13 的地方全是判面外节点或录入弹窗表单——改了就是制造无依据的视觉变化。

**D2 · 三形态的「无声明」是缺位，不是合规。** `R-2-CL-CFG-14` 要求字段容器 / 标签 / 控件 / 说明的类只来自宿主字段模块；`boolean` / `select` / `multiline` 三类宿主没有组件、也不导出字段类，共享字段行自渲染时没有类可挂。这条已在 `docs/todo/20261203-配置页迁移差异.md:16` 登记为 D-05（与 D-02 同一立项）。**所以需求 5.1 的正文档在现状下只能判「走宿主字段类的那一路 = 13」，另三形态是「无判据」**——本票的可观察完成已按此实测口径就地改写，不留一句无法达成的判据。

**D3 · 共享 `setting-row.module.css` 的 `.title` 14 不动。** `SettingRow` 在 `packages/*/src` 零消费，`classes.title` / `classes.desc` 也零导入；票面给的前提（open-in-editor 菜单行复用 `classes.title`）在当前树不成立——菜单行走 `rows.module.css` + `borrowCellClasses`。既然没有配置页在用它，改它的字号只会动到 shared 自己的组件测试。

**D4 · cost-panel 录入弹窗的 4 处 12px 判为判面外，成立。** `add-provider-dialog` / `route-panel` 的表单标签与输入框属「录入表单」，不是配置字段行（无默认值、无复位语义、不落在配置条目子树内）。且即便改，「标签 13 / 控件 14」仍不齐——共享 `Select` 的 `TRIGGER_STYLE.fontSize = 14`，那是另一处要动共享组件的事。

## 遗留

- **D-05**（字段类归属缺位）是本票暴露的最大缺口：三形态字段的标签 / 控件没有字号与类来源。它挡着「配置页正文档 13」在六包上真正成立。已在 11.2 / 12.x 收尾里按「未达成 + 承接立项」记录，不能写成就地满足。
- **`SettingRow` + `classes.*` 是死面**：组件零消费、`classes` 命名空间零导入，但仍挂在共享桶导出面上。按 `R-2-CM-SHARE-4` 它们的「使用方」应登记为 `—`；是否有必要整体删除属另一轮清理，不在本 spec。
- 共享 `Select` 的 `TRIGGER_STYLE.fontSize = 14` 与「配置页控件文本 13」不一致，若将来 select 进配置页需一并处理。
