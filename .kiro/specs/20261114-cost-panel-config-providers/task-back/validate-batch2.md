# 批二特性级校验 · validate-batch2

RC=0 ｜ 失败清单：无 ｜ 全量门禁 9/9 通过（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）
全量日志：`task-back/validate-batch2.log`（`check:all 通过（9 项）`）。`dsh-cost-panel`：63 文件 / 1424 用例全过。

## Validation Report

- **DECISION: MANUAL_VERIFY_REQUIRED**

其余五维均已通过，唯一缺件是**运行时冒烟**（见 §机械 D 与 §REMEDIATION），与批一同一根因、同一判据。

### 机械结果

| 项 | 结果 | 证据 |
| --- | --- | --- |
| A. 全量测试套件 | PASS | `pnpm check:all` RC=0，9/9 项；`dsh-cost-panel` 63 文件 / 1424 用例 |
| B. TBD/TODO/FIXME 残留 | CLEAN | 本批引入 0 处（`packages/dsh-cost-panel/src` + `tests` 全扫） |
| C. 硬编码密钥 | CLEAN | 0 处（排除环境变量引用） |
| D. 运行时存活（冒烟） | **MANUAL_REQUIRED** | 见下 |

**D 的判据**：本 worktree 无 `dsh` CLI，`pnpm smoke` RC=1；改用产物级加载也不成立——`lib/index.js` 依宿主运行时（独立 Node 进程报 `ERR_MODULE_NOT_FOUND: @deepseek-ai/dsh-scope`），`lib/client.js` 依浏览器（`window is not defined`）。两者都是插件产物的既定加载前提，不是缺陷。唯一有效路径是重启 `dsh web` 让宿主装载新模块，属用户环境操作，校验期不代做。

### 集成

| 维度 | 结果 | 说明 |
| --- | --- | --- |
| 跨任务契约 | PASS | `ProviderUnavailableView` 在类型 / 产出 / 归一层 / store 四处逐字一致；`providerUnavailable` 缺键按 `[]` |
| 共享状态一致性 | PASS | 候选表、`providerUnavailable`、`instances[].broken` 读同一份发现；16.1 装配级钉值 + 16.2 计数=1 双证 |
| 边界审计 | PASS | 无跨任务溢漏；14.3 的 `_Boundary` 已补齐；无设计未声明的新依赖 |

### 覆盖

- 需求映射：**7/7 章、43/43 条满足**（`task-back/validate-batch2-coverage.md`，结论 `PASS`）
- 覆盖缺口：无
- 抽验：判为「满足」的条目中抽验 8 条，实现位与测试位均可达（防按标题判满足）

### 设计

- 架构漂移：**无实现侧偏离**；文件布局与 design.md 的 File Structure Plan 一致
- 依赖方向：无向上导入违规
- 文档一致性：首轮判 `WARNING`（5 处未回写 + 4 处一致性残留），经两轮整改（`f6a619e`、二次整改）后逐项复核清零：三层候选面口径、组件 props、`/refresh` 回包口径、锚点漂移、历史留痕段落

### 归属与阻塞

- **OWNERSHIP: LOCAL**（本批自解）
- **BLOCKED_TASKS: 无**
- 12.1 记的「2.7 已被本批替代」在本轮闭环：需求 2.7 / 2.2 已按「凭据只读」裁决就地改写（原口径降为括注），覆盖矩阵由 `FAIL 42/43` 转为 `PASS 43/43`

### REMEDIATION（唯一缺件）

运行一次真实宿主装载的冒烟，证明构建产物到达第一个可用状态：

1. 在 `~/.dsh-plugins-workspace` 下重启 `dsh web`（该 profile 的 `@heavenzhen999/*` 已 link 到本 worktree）
2. `curl -s http://127.0.0.1:3081/api/dsh-cost-panel/state` 核对 `providerCandidates` 与 `providerUnavailable` 的实际形态（本批核心行为在此可见）
3. 打开设置卡新增实例弹窗，确认候选表含五家、说明行按预期出现不可选条目

此项完成前不得宣称 `FEATURE_GO`。

exit_code=0
