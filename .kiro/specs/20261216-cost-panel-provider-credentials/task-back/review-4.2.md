---
STATUS: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.md
---

## 变更摘要

工作区实测只有 4 个测试文件改动（`git status --porcelain`：apply / channel-members-e2e / 两个 state-provider 路由测试），未触碰 `src/**`、`routes/**`、`tasks.md`，边界成立。apply.spec.ts 21 例（13 保留 + 8 新增）、channel-members-e2e 3 例、两个路由套件 10 + 9 例；`git diff -U0` 的 44 行删除项全为旧夹具（`settings.get(ns)` / YAML / 明文常量），无断言删除，仅按桩语义替换取值（`Bearer sk-cc` → `placeholderSecret('CC_API_KEY')`、`not.toContain('sk-seam')` → 占位值）。定向 43 例、全包 85 文件 1904 例、typecheck、oxlint、oxfmt 全部 RC=0。两条非阻塞观察（见证据 7/8）不影响验收。

## 证据明细

1. **真实改动面**：`git status --porcelain` → 仅 `M` 四个测试文件 + 未跟踪 `task-back/impl-4.2.md`；`git log --oneline -1` 仍为 4.1 的 `6a9f20ad`（本任务未提交，符合控制器收口节奏）。
2. **断言无删减**：`git diff -U0 apply.spec.ts | grep '^-'` 共 44 行，逐行核对全部为夹具/取值替换；`it(` 计数 13 → 21，13 条旧标题逐字保留。channel-members-e2e 的 39 行改动全在 import / 夹具（`settings.get(providers)` → 动态目录 + 脱敏投影 + 凭据桩、三条明文 `sk-…` → `placeholderSecret`）；两个路由套件的 26 / 22 行改动只把 `parseHarnessSettings(YAML)` 换成 `toActiveProviders([...], [], baseUrls)`，用例数与断言未动。
3. **覆盖与任务文本逐条对齐**：事件四类（`apply.spec.ts:840` 同刻三事件合并为一次刷新、无关引用 0 次、六种非法载荷不抛；`:876` 下游失败不污染发射方；`:900` 卸载解绑并丢弃已排队刷新）；延迟挂载与全缺席（`:928` 200 / `activeChannels`、候选、说明行均空 / 未配置常量 / 零网络；`:960` 服务挂载后候选与 `ref/configured/source/writable/masked` 同源恢复、刷新用宿主值作 Bearer）；形状三类（`:1012` 字段集与 `masked` 真源、`:1050` 账号类进候选 + Open Design 走 `amr-profile` 且 `describe/resolve` 零调用、AMR 出现后恢复、`:1128` `redactSecrets: true` 恒成立且显式 `apiKey` 不进输出）。
4. **机械验证（本次独立跑）**：定向 `vitest run --maxWorkers=1` 四个文件 → `RC=0`，`Test Files 4 passed`、`Tests 43 passed`；`pnpm -C packages/dsh-cost-panel test` → `RC=0`，`85 passed`、`1904 passed`；`typecheck` → `RC=0`；`oxlint --deny-warnings` → `0 warnings and 0 errors`；`oxfmt --check` → 通过。
5. **无残留占位/密钥**：四个文件对 `settings\.yaml|redactSecrets: false|maskSecret|settings\.get|sk-[A-Za-z0-9]{4}`、`TBD|FIXME|HACK|TODO|XXX` 均零命中；夹具凭据统一 `stub-placeholder:` 前缀（`tests/stubs/host-services.ts:15-23`）。
6. **边界与边界审计**：`node scripts/check-repo.mjs degrade` → `RC=1` 两条：`src/index.ts:136`（4.1 引入的 `ctx.get('llm')` 未登记 `cost-panel-llm`）与 `tests/behaviors/credentials.spec.ts`（3.3 的文件缺 `// degrade:` 标记），均按 `tasks.md:99` 归 5.2；非 4.2 验证命令，且 4.2 未触碰这两处，不构成越界。生产侧 `parseHarnessSettings`、`settings.get` 已从 `src/` 消失，故 HEAD 版两个路由套件必然加载失败——RED 叙述可独立印证。
7. **非阻塞观察一（Suggestion）**：`apply.spec.ts:876` 的「回调异常不抛」驱动的是下游 fetch 抛错，未直接构造 `index.ts:215` `.catch(() => undefined)` 或 `:211/:227` 同步 `try{}catch{}` 的拒绝路径。需求「不向宿主事件发射方抛出」已被覆盖（`expect(() => stub.fireCredentialEvent(...)).not.toThrow()` 且断言刷新确已发起），故不阻断。
8. **非阻塞观察二（FYI）**：`apply.spec.ts:954` 的 `not.toContain('stub-placeholder')` 在全缺席场景属弱检查（该场景本无凭据可泄）；真正的明文检查在 `:994`（Bearer 占位值不入 body）与 `:1162`（显式密钥不入输出）。
9. **RED 证据**：`task-back/impl-4.2.log:5,17-18` → `RC=1`、`4 failed | 3 passed (7)`、`6 failed | 19 passed (25)`，与「两个路由套件加载即红 + apply 3 例 + channel-members 3 例」一致；同文件 `:26-46` 记录定向/全包/typecheck/lint 的 `RC=0`，与本次实测逐项吻合。
