---
STATUS: APPROVED
TASK: 8.1
REVIEWER: lead
---

# 评审：8.1 dsh-figma-mcp 状态读数三处重拉

## 结论

APPROVED。三处触发收敛到唯一读数通道（`refreshBridgeStatus`），计数用例能分辨「挂载 / 保存落定 / 启用切换」三次读数各进哪一档；我派发时写的一句「点测试不增加状态读数次数」与票面原意不符，实现者按票面 + 需求 + 既有用例保留测试后重拉，判断正确。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 本包测试 | `pnpm -C packages/dsh-figma-mcp test` | **RC=0**，`Test Files 19 passed (19)`、`Tests 477 passed (477)`（基线 476，净 +1），无 act 告警 |
| 本包 typecheck | `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0** |
| 实现阅读 | `figma-mcp-settings-card.tsx:206-283` | `refreshBridgeStatus` 单一通道；挂载 effect、`wasSaving` 真→假 effect、`onEdit` 各调一次；`runTest` 也走同一通道 |
| 既有口径 | `…spec.tsx:593-612` | 既有用例断言「挂载 + 点测试 → 计数 2」，证明测试后重拉是既定行为 |
| 负例 | 回执记录：临时删保存落定分支 | 计数用例报 `expected 1 to be 2`，还原后绿 |

## 审查要点

1. **「唯一读数通道」比「三处各写一遍」重要得多**。三处触发若各自 `api.readBridgeStatus()` 再各自 setState，`liveRef` 门与 fail-open 都得写三遍，漏一处就是卸载后 setState 或某条路径不落未知态。现在三处都调 `refreshBridgeStatus`，通道内的两道门（`liveRef`、取数面 fail-open）只有一份。
2. **计数用例的分辨力来自「三次读数各给一支不同档位」**。只数次数看不出「哪次读数进了状态段」；用例让三次读数分别返回绿 / 黄 / 红，于是档位变化即证明对应那次读数落地，同时钉住「保存中（saving 为真）不重拉」。
3. **`runTest` 的重拉顺序有讲究**：重拉放在 `setTesting(false)` 之前，让新读数与复位同批提交，避免「旧档 → 灰 → 新档」三段跳。这不是实现自由发挥，是在 act/批处理语义下维持状态段不闪的必然选择。
4. **口径冲突的裁决**：我派发时写的「点测试不增加状态读数次数」是误述——票面原文是「点测试不**改变状态读数来源**」，需求 9.3 是「既有行为保持不变」，既有用例已断言测试后重拉。实现者按四处一致的口径保留是对的；若要删这条重拉，得先改需求与既有用例，属越界。

## 遗留

- 8.2（桥档读数直接断言与结构异常分支）依赖本票，随后派发。
- 7.4（cost-panel 逐实例投影）并行进行中。
