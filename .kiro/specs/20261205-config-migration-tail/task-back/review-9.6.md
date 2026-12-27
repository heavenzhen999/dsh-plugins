---
STATUS: APPROVED
TASK: 9.6
REVIEWER: lead
---

# 评审：9.6 dsh-session-notification 样式收敛

## 结论

APPROVED。本包只有一处档位外声明（`.actionButton` 的 14px 圆角），改到 16px 后扫描 0 处，261 条用例不变。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 档位扫描 | `node …/scan-tiers.mjs packages/dsh-session-notification` | **RC=0**，「档位外声明：0 处」（基线 1） |
| 本包测试 | `pnpm -C packages/dsh-session-notification test` | **RC=0**，`Tests 261 passed (261)` |
| 改动面 | `git diff --stat` | 1 文件 `+3 / −3`（圆角 + 两行注释） |

## 审查要点

1. **14 → 16 是按「等距取大」走的**，且回执点明了 16 就是宿主 `--dsw-radius-lg` 的声明值（`base.css:21`）——不是凭感觉挑的数。
2. **文件头那句「数值为契约原文，不得擅改」被就地改写**。这条注释原文把 14px 也包进契约，收敛后失实；改成「圆角按六档就近取 16px，除圆角外的数值为契约原文」，保住了契约的约束力又不留假话。这是这仓里最容易漏的一步——代码改了、注释还说旧值。
3. **控件高度 28px / padding / 字号契约值未动**，只动圆角一条，边界干净。

## 遗留

- 取值写的是字面量 `16px` 而非 `var(--dsw-radius-lg)`。与本文件其余尺寸声明一律字面量的既有风格一致，且与宿主声明值相同，不构成私有刻度；若后续统一改成宿主 token 引用，属单独一轮的机械替换。
- 9.4 / 9.5 并行进行中；9.8（配置页正文档位 13）排在它们之后。
