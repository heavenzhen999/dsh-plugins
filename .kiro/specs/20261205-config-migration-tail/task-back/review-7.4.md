---
STATUS: APPROVED
TASK: 7.4
REVIEWER: lead
---

# 评审：7.4 dsh-cost-panel 逐实例投影单一来源

## 结论

APPROVED。`/state` 的内联组装删掉，三处出口共用 `buildInstanceViews`；等价性用例能证明「两份实现曾经等价」这件事现在由结构保证而不是靠人眼。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 本包测试 | `pnpm -C packages/dsh-cost-panel test` | **RC=0**，`Test Files 83 passed (83)`、`Tests 2069 passed (2069)`（基线 2067，+1 文件 +2 用例） |
| 本包 typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | **RC=0** |
| 组装点计数 | 读 `routes/state.ts` diff | 全文件只剩 `buildInstanceViews` 内一处 `instances.map`；`/state` 改为 `await buildInstanceViews(instances, deps, active)` |
| 变异 | 回执记录：临时让 `/state` 不传 `active` | 新用例两条全红，还原后 md5 与终态一致 |
| JSDoc | 读 diff | 从「状态视图与实例列表端点共用」改为三处出口逐条列名，并写明 `broken` 在场 / 缺席两档口径 |

## 审查要点

1. **等价性用例的写法是关键**：同一份实例数据分别打 `/state` 与 `/refresh`，`toEqual` 逐字段相等并逐条对齐键集合，fixtures 覆盖 `broken=false/true`、`quota` 有/无两向。这样「两份实现恰好一致」从巧合变成断言；将来任一处漂移立刻红。
2. **`broken` 的两档口径被显式钉住**：`/state` 与 `/refresh` 传 `active` → `broken` 恒在（true/false）；写端点回包不传 → 键整个缺席。这是很容易被「统一成 false」抹平的语义差别，用例②专门守它。
3. **变异验证证明用例不空转**：让 `/state` 不传 `active` 后用例立即红，说明断言确实依赖 `active` 的传递而不是碰巧相等。
4. **`/state` 从同步 map 改为 `await` 是必要代价**：`buildInstanceViews` 本身是 async（要逐实例取读数）。响应形态未变，既有 2069 条用例全绿即证；这比「为保持同步再复制一份同步实现」正确得多——那正是本票要消掉的债。
5. **`buildInstanceViews` 没迁文件是对的**：票面只要求复用；迁文件会牵动导入路径面，收益是形式整洁，成本是更大的 diff 与更高的回归风险。

## 遗留

- 8.2（figma-mcp 桥档读数直接断言）并行进行中。
- 7 组除 8.x 外已全清；接下来是 9.x（字号与圆角收敛，7 张并行票）。
