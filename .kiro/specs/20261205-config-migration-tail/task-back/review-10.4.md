---
STATUS: APPROVED
TASK: 10.4
REVIEWER: lead
---

# 评审：10.4 四个取值包版本 lockstep

## 结论

APPROVED。四包五处版本逐字相同、`package-assets.spec.ts` 硬断言同步、八份文档禁词归零；四包全量测试与基线逐数一致。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 版本 | `package.json` | session-notification **0.9.0**、git-worktree **0.15.1**、open-in-editor **0.13.1**、open-design-mcp **0.2.1** |
| 文档归零 | 八份 README / limits 禁词 | **全 0** |
| 四包测试 | `pnpm -C … test` | 261 / 913 / 645 / 323，与票面基线逐项一致 |
| limits 表列 | 回执 | 三份在 HEAD 即未格式化，`oxfmt` 只对齐空格、未改措辞 |

## 审查要点

1. **`package-assets.spec.ts` 的硬断言同步是容易漏的一处**：它按字面量断言包资源里的版本，升版不改它就红。回执明确改的是「用例名 + 硬断言」两处。
2. **`docs/limits/session-notification.md` 的依赖行删除是对的**：原文写「官方设置卡样式模块（`SettingsCardShell`）」，该组件已随聚合层删除，本包也不再依赖它——删行不是掩饰，是事实更新。
3. **四份 limits 的 `oxfmt` 规整**：只对齐表格空格、未改措辞，且回执如实说明「三份在 HEAD 即未格式化」。这类格式化改动混在版本票里容易被误读成内容变更，说明清楚就够。
4. **本票报告的三处 `check:repo` 红与 10.3 记的同源**：一处是 `R-1-CM-RT-14` 假阳性（已在 10.3 裁决并记规则面待办），两处是 `R-2-CM-SHARE-4`——后者由 11.1 新增 `SETTINGS_PLUGIN_ITEM_SLOT` / `CONFIG_PAGE_KEY` 导入触发，需在共享包 README 清单补登 `dsh-ui-plus`。这不是 10.4 的作业面。

## 遗留

- 共享包 README 清单补登 `dsh-ui-plus`（`SETTINGS_PLUGIN_ITEM_SLOT` / `CONFIG_PAGE_KEY` 两行）→ 归 11.1 收口或 10.5。
- `check:repo` 的 `R-1-CM-RT-14` 假阳性 → 规则面待办（见 review-10.3）。
