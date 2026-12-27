---
STATUS: APPROVED
TASK: 8.2
REVIEWER: lead
---

# 评审：8.2 桥档读数直接断言与计数用例

## 结论

APPROVED。取数面四条路径直接断言，结构异常落在卡面层的默认分支（灰档 + `unknown` / `unknownSummary` 双键），没有为解决测试可测性去扩导出面。

## 独立取证

| 项 | 我的命令 | 读数 |
| --- | --- | --- |
| 本包测试 | `pnpm -C packages/dsh-figma-mcp test` | **RC=0**，`Test Files 20 passed (20)`、`Tests 487 passed (487)`（基线 477，+1 文件 +10 用例） |
| 本包 typecheck | `pnpm -C packages/dsh-figma-mcp typecheck` | **RC=0** |
| 取数面用例 | 读 `card-api.spec.ts` | 四条路径各一条；成功路径断言**同一引用**（不复制不改写） |
| 改动面 | 回执 + `git diff --stat` | 仅两个测试文件，`src` 未动 |

## 审查要点

1. **「同一引用」比「字段相等」更贴这条缝**。取数面的契约是「盲转」——它不做校验、不复制、不改写；断言 `toBe(STATUS_READY)` 一旦实现开始 `{...data}` 浅拷贝或补默认字段就会红，而那正是「取数面偷偷做校验」的起点。
2. **结构异常不测在取数面、测在卡面，是正确落点**。`readBridgeStatus` 不做 schema 校验（合法 JSON 就原样下发），所以「畸形快照会怎样」只能在渲染层观测。用例用替身 `api` 注入缺 `state` / `state: 42` / 闭集外状态，断言落在灰档与 `settings.status.unknown` / `.unknownSummary` 两键——这是 `bridgeStatusBranchOf` 默认分支的可观察结果，而不是某个内部函数返回值。
3. **三处调用面的「成功 / 失败」两类都断言**，失败一律落「读数缺失」灰档双键。与 8.1 的分工清楚：8.1 管「调了几次」，本票管「结果怎么进状态段」，两边不重复。
4. **没有为可测性扩导出面**：畸形快照在测试里用 `as unknown as` 构造，而不是给 src 加一个「测试用入口」。这类「加个导出好测」的做法会永久污染公共面，本票避免了。

## 遗留

- 错误信封只覆盖了「HTTP 200 + error 键」；若实现另有 `!response.ok` 分支（HTTP 5xx + error 信封），该分支未单测。票面只要求四条路径，不阻塞；若后续读 `card-api.ts` 发现该分支真实存在且无覆盖，可另开小票。
- 8 组（8.1 / 8.2）完成。下一波是 9.x（字号与圆角收敛，六张并行票 + 9.7 全仓复核）。
