---
STATUS: APPROVED
TASK: 10.1
REVIEWER: lead
---

# 评审：10.1 dsh-ui-plus 与 dsh-prompt-hub 版本 lockstep

## 结论

APPROVED。两包各五处版本逐字相同（各 1 次命中）、四份文档的聚合口径归零、两处沿革位按判据保留。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| ui-plus 版本 | `grep -c '0.6.0'` × 五处 | 每处 **1** |
| prompt-hub 版本 | `grep -c '0.2.0'` × 五处 | 每处 **1** |
| 旧子槽名 / 已删符号 | `grep -c` on 四份 README + limits | **全 0** |
| 两包测试 | `pnpm -C … test` | **214** / **553**，与基线同数 |
| 沿革位 | `grep` | ui-plus `README:98`「已于 v0.5.0 下线」、prompt-hub `README:36`「骨架期（v0.1.0）」均在 |

## 审查要点

1. **沿革位的判定是这一票真正的难点**，版本号替换本身谁都做得到。ui-plus `README:98` 那句讲的是「v0.4.0 的两个布尔开关已于 v0.5.0 下线」，说的是历史，改了就成假话；prompt-hub `README:36`「骨架期（v0.1.0）」同理。两条都保留，其余 lockstep 位全替换——判定表在回执里逐行给出，可以复核。
2. **文档不是「把旧词换新词」而是重述口径**。旗舰段从「聚合 Tab + 子槽 + 卡壳」改写成「`plugins.bundle.config`，槽 key = 包名，配置命名空间 = profile 条目 id，渲染在包详情页描述与行列表之间，卡序由宿主决定」——`plugins.bundle.config` 在四份文档里落地 6 处，是能被人照着做的描述。
3. **顺手修掉一处已失真的引用**：ui-plus limits 原来引用 `ui-plus-settings-card.module.css`，该文件在 3.1 已删。文档指向不存在的文件，比写错版本更难被发现。
4. **根 README 未动是对的**：两包在根 README 里没有版本展示位；根 README 的聚合口径句归 10.5。

## 遗留

- prompt-hub `README:36` 的「骨架期（v0.1.0）……以下功能面随实现票落地」这句在 0.2.0 时已过期——功能面早落地了。按本票判据它属沿革位不动，但整段功能描述需要按当前形态重写，属文档口径的另一轮（10.5 只覆盖根 README 与 plugin-shared）。
- 10.2 并行进行中；10.3 / 10.4 随后。
