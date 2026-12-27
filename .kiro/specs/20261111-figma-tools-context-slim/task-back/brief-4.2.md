# Task Brief · 4.2 翻转幂等与残留测试

## 任务边界

| 项 | 内容 |
|---|---|
| 任务号 | 4.2 |
| 原文 | 翻转幂等与残留测试：连续翻转两次后注册数仍为 5，无重复注册；可观察完成：测试全绿 |
| 边界 | `_Boundary: EnableLifecycle_` |
| 需求 | requirements.md 4.4（启用开关反复翻转时工具注册不重复、不残留） |
| 设计 | design.md Components and Interfaces › EnableLifecycle（`sync(enabled)` / `dispose`；后置条件「`dispose` 后再 `sync(true)` 得与首次注册相同的工具集」） |
| 承接 | 4.1 已落 `syncTools`，既有用例 `[false,true,false,true]` 只断言末态计数 5 与注销 10——计数相等不等于集合相等 |

## 落点

- 只改 `packages/dsh-figma-mcp/tests/behaviors/index.spec.ts`：在 `工具注册跟随启用开关（EnableLifecycle）` 块末尾追加一条增强用例。
- 生产代码零改动：`syncTools` 的幂等已由 4.1 落实，本任务只把「计数」升级为「集合」。

## 断言（本轮新增）

| 断言 | 失败路径（RED） |
|---|---|
| 3 轮关/开后每轮 `liveTools()` 集合等于 `fiveSorted`，共 4 份快照 | 复位时换一批名字 → 集合不等 |
| 每轮关断后 `liveTools()` 为空 | 注销漏项 → 残留 |
| 每轮关断后 `toolsDisposed` 长度 = 关断次数 × 5 | 旧 disposer 被重复调用 → 多注销 |
| 末态 `live` 等于 `fiveSorted` 且 `new Set(live).size === 5` | 重复注册 → 长度 >5 |
| `toolsDisposed` 恰 15（3 关 × 5） | 注销次数与翻转次数不一致 |
| `definitions` 恰 20 条且为 `fiveSorted` 的四份拷贝 | 重复注册 → 多出 5 个 |

## 完成定义

- 只改测试文件；不改 `src/**`、不改 `tasks.md`、不提交。
- 验证：`pnpm -C packages/dsh-figma-mcp test` RC=0、`typecheck` RC=0、`oxlint`（该文件）RC=0。
