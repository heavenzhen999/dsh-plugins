---
STATUS: APPROVED
TASK: 9.3
REVIEWER: lead
---

# 评审：9.3 dsh-ui-plus 徽章样式收敛

## 结论

APPROVED。徽章 2 处档位外声明归零，注释里对已删 `SettingsCardShell` 的引用就地改写，独立性用例补上（214 用例，+1）。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 档位扫描 | `node …/scan-tiers.mjs packages/dsh-ui-plus` | **RC=0**，「档位外声明：0 处」（基线 2 处） |
| 本包测试 | `pnpm -C packages/dsh-ui-plus test` | **RC=0**，`Tests 214 passed (214)`（基线 213） |
| 注释 | `git diff badge.module.css` | `SettingsCardShell` / `SettingRow` → 「宿主配置页 chrome（字段行等）」 |
| 取值 | 同上 | `font-size: 11px → 12px`；`border-radius: 999px → 28px` + 就地说明「自有标记非宿主 `Tag`、28px 在 20px 行高上等同满圆」 |

## 审查要点

1. **`999px → 28px` 走的是「确需包内声明」分支，理由成立**。徽章是自带复制按钮与隐藏播报位的自有 `<span>`，不是宿主 `Tag`；票面同时冻结了结构（不改构成），所以不能靠「换成宿主组件自带圆角」解决。28px 是圆角六档里的最大档，在 20px 行高上视觉等同胶囊——取值合规且不破形。
2. **注释改写保留了信息量**。「本包依赖 shared 只管宿主配置页 chrome（字段行等），会话头徽章与该 chrome 无交集」这句在删掉 `SettingsCardShell` / `SettingRow` 两个已删/收窄的名字后，语义仍然成立，不是把整段删掉了事。
3. **独立性用例补的是「互不影响」这条真需求**：关一枚时另一枚照常渲染、对调亦然、两枚都无模型信息时整组为空。这类「两枚徽章」的独立性如果用「渲染出两个元素」来测是测不出来的。
4. **扫描器 bug 已修**：`var(--x, Npx)` 的圆角此前被误判「非静态 px」（`border-radius` 多值按空格拆分时把 `var(--x,` 与 `8px)` 拆开）。已改为顶层括号感知拆分，重跑全仓后 `dsh-open-in-editor` 的误报消失（3 → 2）。这条修在共用脚本上，9.4 / 9.5 / 9.6 用到的都是修后版本。

## 遗留

- SC-10 契约写「徽章取宿主 `Tag`」，与现有 `<span>` 实现有偏差；属结构面（`R-2-CL-CFG` 族），本票按票面「徽章落位与结构不变」未动，11.3 运行期核验时一并看。
- 批 2（9.4 / 9.5 / 9.6）随后派发；基线已收敛到 26 处（git-worktree 19 / open-design 4 / open-in-editor 2 / session-notification 1）。
