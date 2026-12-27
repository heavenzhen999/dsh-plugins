---
STATUS: APPROVED
TASK: 9.4
REVIEWER: lead
---

# 评审：9.4 dsh-git-worktree 样式收敛

## 结论

APPROVED。19 处档位外声明逐一落档，扫描 19 → 0，913 条用例不变；取档理由逐条可查（等距取大、半档抬下限、胶囊归属自绘）。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 档位扫描 | `node …/scan-tiers.mjs packages/dsh-git-worktree` | **RC=0**，「档位外声明：0 处」（基线 19） |
| 本包测试 | `pnpm -C packages/dsh-git-worktree test` | **RC=0**，`Tests 913 passed (913)` |
| 改动面 | `git diff --stat -- src/client/panels` | 2 张样式表 `+28 / −24`（含注释） |
| 胶囊 | 回执 + 源码 | `.badge` 唯一消费点是 `worktree-badge.tsx:187` 的自有 `<span role="status">`（含复制按钮），取 28px 分支正确 |

## 审查要点

1. **开工前读数用 `git archive HEAD` 重放**。工作区里已有多轮改动，直接跑「开工前」拿不到旧读数；抽 HEAD 版本的 5 个 css 重放，逐条对上基线文档的 19 行——这让「前后对比」成为可复现的读数而不是回忆。
2. **`.segmented` 的 7px 取 8、`.segment` 的 5px 取 4**，两处分别就近、方向相反——说明是按距离判的，不是一律「往上抬」。这类细节最能看出实现者有没有真按判据做。
3. **注释同步做得完整**：行高算式随字号改写（`12×1.3=15.6`、`12×1.2=14.4`、`45px`）、`.comboOption` 注释里的 `r10 → r12`、`.openTrigger` 的「数值逐字沿用」改成「布局数值沿用 + 字号/圆角已按档位收敛」。字号变了而注释还写着旧算式，是这仓里反复出现的漂移，这次没有。
4. **表头与正文同落 12 是规则的直接后果**：原本 11.5 / 12.5 的两级对比消失，层级改由 `font-weight` 与 caption 色承担。回执明确记了这点，属于「按判据执行后视觉需要二次确认」的项，留给 11.3 实机看。

## 遗留

- **兜底字面量与 token 值不一致**：`legacy/workspace-menu-adapter.module.css:27` 与 `menu/fork-entry-menu.module.css:27` 的 `var(--dsw-radius-md, 8px)`，宿主 `--dsw-radius-md` 声明值是 12，兜底写的是 8。token 在位时无影响，一旦缺失就静默变成另一个档位。扫描器按 token 解析所以判过。已记入收尾待办（不做在本票）。
- `.comboOption` 自述「镜像官方 `Menu.module.css` 的 `.item`」，宿主几何已漂移（min-h 34 / pad 6·8 / 13·20），本票只改圆角。镜像漂移属另一条债。
- 9.5 并行进行中；9.8（正文档 13）排在后面。
