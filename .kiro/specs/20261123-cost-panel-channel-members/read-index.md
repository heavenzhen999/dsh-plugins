# 读取索引（父控制器整读一次后落盘，供子代理按行区间取）

## requirements.md
| 节 | 行区间 |
| --- | --- |
| 引言 | 3-13 |
| 需求 1 · 通道作为可看数对象 | 17-24 |
| 需求 2 · 新增实例的候选与不可选说明 | 26-35 |
| 需求 3 · 按实例选定的读数方案读数 | 37-44 |
| 需求 4 · 实例绑定与损坏态 | 46-53 |
| 需求 5 · 通道标识的展示 | 55-61 |

## design.md
| 节 | 行区间 |
| --- | --- |
| Overview | 3-25 |
| Boundary Commitments（This Spec Owns / Out of / Allowed Deps / Revalidation / Overrides） | 27-68 |
| Architecture（Pattern & Boundary Map、排序规则） | 80-113 |
| Technology Stack | 115-122 |
| File Structure Plan（Directory / Modified Files） | 124-171 |
| System Flows | 173-208 |
| Requirements Traceability | 210-235 |
| Components and Interfaces | 237-373 |
| Data Models | 375-415 |
| Error Handling | 417-436 |
| Testing Strategy | 438-462 |

## tasks.md
| 节 | 行区间 |
| --- | --- |
| 1.x 基础：通道与读数方案两个域的契约 | 3-15 |
| 2.x 发现：从预置名单改为全量通道 | 17-38 |
| 3.x 读数：按「方案 + 通道」分派 | 40-62 |
| 4.x 候选与不可选原因 | 64-81 |
| 5.x 界面与文案 | 83-103 |
| 6.x 集成与回归 | 105-123 |
| 7.x 收尾：特性级校验 | 125-144 |

## 验证命令（父控制器预检推导）
- TEST：`pnpm -C packages/dsh-cost-panel test`（vitest run，`-- <name>` 过滤不生效，恒跑全包）
- TYPECHECK：`pnpm -C packages/dsh-cost-panel typecheck`
- FMT：`pnpm fmt` → `pnpm fmt:check`（oxfmt，printWidth=120）
- GATE：`pnpm check:all`（9 项，父控制器收尾统一跑）
- SMOKE：`pnpm smoke`（需仓外 dsh CLI 且已 build；不进 check:all）
