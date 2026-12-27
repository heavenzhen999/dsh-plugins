---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.md
---

# impl-4.2 · 组合根与状态路由集成测试

## 变更摘要

只改四个测试文件（`git status` 仅这四项 `M`；未触碰 `src/**`、`routes/**` 生产码与 `tasks.md`，未创建提交）：

- `tests/behaviors/apply.spec.ts`（13 → 21 用例）：`CtxStub` 补 `credentials/reference-updated` 订阅面（`credentialListeners` / `fireCredentialEvent` / `disposeAll`，反订阅函数从订阅表摘除）；全部旧 `settings.get(ns)` 与 `settings.yaml` 夹具改为 `tests/stubs/host-services.ts` 的目录 / 脱敏投影 / 凭据桩；新增 8 例，分三组：凭据更新事件四例（同刻三次相关引用只刷新一次、无关引用 0 次、非法载荷六种不抛、下游取数失败不污染宿主、卸载后不再响应且丢弃已排队刷新）、服务延迟挂载与全缺席两例、状态路由形状三例（字段集与掩码真源、账号类与 Open Design 语义及 AMR 恢复、发现只读脱敏投影）。原有 13 例及其断言全部保留。
- `tests/behaviors/channel-members-e2e.spec.ts`（3 例）：`settings.get(providers)` 夹具改为「动态目录（按 `routes` 现算）+ 脱敏设置投影 + 凭据桩」，三个明文 `sk-…` 常量改为 `placeholderSecret(...)`；三条用例断言未削弱（候选/说明行互补、双实例各取各的、删通道转损坏后零请求与恢复）。
- `tests/routes/state-provider-candidates.spec.ts`（10 例）/ `state-provider-unavailable.spec.ts`（9 例）：`parseHarnessSettings(YAML)` 改为 `toActiveProviders(...)` 显式通道表（端点经 baseUrls 映射），断言与用例数一字未减（字段集、候选判据、互斥互补、类型面）。

3.3 移交的 apply 级语义已等价承接：自定义引用名走 Bearer（command-code 实例例）、首帧 `/state` 的 configured/masked/usable（延迟挂载例）、发现只读脱敏投影（`redactSecrets: true` + 无明文例）、真实 AMR 两跳 Bearer（同源例，另加「宿主凭据面 describe/resolve 零调用」断言）、AMR 缺失零请求（账号类与 Open Design 例）。夹具全程只用占位凭据，无明文密钥、无 `settings.yaml`、无 `settings.get`。

边界说明：3.3 的落盘曾把两个 `state-provider-*` 路由测试记给 5.1；4.2 边界含 StateRoute 回归且交付要求「状态路由相关测试全绿」，故本次一并承接。全包测试现已全绿（见证据 3），5.1 只剩源码/测试残留扫描与文档、版本收口。

## 证据明细

1. **RED（迁移前，同一组定向命令）**：`RC=1`，`Test Files 4 failed | 3 passed (7)`、`Tests 6 failed | 19 passed (25)`；`state-provider-candidates` / `state-provider-unavailable` 两个套件加载即 `TypeError: parseHarnessSettings is not a function`；`apply.spec.ts` 3 例、`channel-members-e2e.spec.ts` 3 例因目录发现为空而红。
2. **GREEN（定向，13 个文件）**：`RC=0`，`Test Files 13 passed (13)`、`Tests 122 passed (122)`——命令见 `.log` 第 3 段（apply、channel-members-e2e、instances-integration、state-* 六个、instances/instance-*/refresh-instances）。
3. **全包**：`pnpm -C packages/dsh-cost-panel test` → `RC=0`，`Test Files 85 passed (85)`、`Tests 1904 passed (1904)`；3.3 记录的边界外红点（apply 3、channel-members 3、两个 route 套件）全部清零。
4. **类型检查**：`pnpm -C packages/dsh-cost-panel typecheck` → `RC=0`（3.3 时的 5 处错误随 4.1 与本次路由测试迁移清零）。
5. **静态检查**：四个文件 `oxlint --deny-warnings` → `0 warnings / 0 errors`；`oxfmt --check` 通过（先就地规范化一次）。
6. **残留扫描**：四个文件 `sk-[A-Za-z0-9]`、`settings.yaml`、`redactSecrets: false`、`maskSecret`、`settings.get` 全部零命中。
7. **边界外残留（承接 5.2，不在本任务范围）**：`node scripts/check-repo.mjs degrade` → `RC=1`，2 处——`src/index.ts:136` 的 `ctx.get('llm')` 未登记能力键 `cost-panel-llm`、`tests/behaviors/credentials.spec.ts` 缺 `// degrade: cost-panel-credentials` 标记（tasks.md 第 99 行归 5.2）。
8. **需求覆盖**：3.1（事件后凭据与可用性刷新）、3.2（发现变化后候选/说明行/损坏态同源跟随，保留原断言）、3.3（延迟挂载恢复、AMR 档案出现后恢复）、3.4（全缺席降级：200、空候选、未配置投影、零网络）、4.1–4.3（候选判据与说明行互斥互补）、4.4（损坏态与恢复、端点与凭据同源）、4.5（输出形状与字段集不变）、4.6（凭据不可解析不判损坏）、5.2（桩驱动、无明文夹具）。
9. **原始输出**：`.kiro/specs/20261216-cost-panel-provider-credentials/task-back/impl-4.2.log`（RED / 定向 / 全包 / typecheck / lint+fmt / degrade 各段与退出码）。
