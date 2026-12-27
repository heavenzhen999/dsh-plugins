---
STATUS: DONE
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要

- 新增 `packages/dsh-cost-panel/tests/stubs/host-services.ts`（354 行）宿主服务桩工厂，按 design 的 Service Interface 最小结构面提供：
  - `createLlmCatalogStub`：provider 列表（id 或对象）与可配置目录条目（`settingsNs` / `settingsPath` 可自定义，省略时按 `llm-pi-ai` + `providers.<id>` 生成）；`omit` 模拟方法缺失、`throwOn` 模拟抛错，`calls` 记录两方法调用次数。
  - `createSettingsDescribeStub` + `projectRedactedDescriptor`：按 `secretPaths` 输出 schema 可见脱敏投影（删除敏感路径并在 `secrets` 报 `set`）；**任何调用都只返回脱敏投影，无 `redactSecrets: false` 原值回退通道**；`calls` / `redactSecretsRequests` 记录每次请求参数（`undefined` / `true` 两态）；`omitDescribe` / `throwOnDescribe` 模拟缺失与抛错。
  - `createCredentialsStub`：`resolve` 可配返回值、来源、`null`（无值对象）、空白串（空值）、缺失引用与按方法抛错；`describe` 可配 `configured` / `source` / `writable` / `masked`、`description: false`（未配置形态）、缺失与抛错；`resolveCalls` / `describeCalls` 记录 ref。
  - `serviceGetter` / `absentServiceGetter` / `throwingServiceGetter`：装配 `HarnessProviderProbeDeps` / `CredentialResolverDeps` 的惰性 getter 三种形态（可得 / 缺失 / 读取抛错）。
  - 安全夹具：`PLACEHOLDER_SECRET_PREFIX` + `placeholderSecret(ref)` 生成可辨识占位明文；凭据桩在构造期拒绝任何非占位、非空白的字符串值（`TypeError`），夹具无法写入真实密钥；`describe` 未显式配置时只按 resolve 结果给 `configured`/`source`，不臆造 `writable`/`masked`。
- 新增 `packages/dsh-cost-panel/tests/stubs/host-services.spec.ts`（255 行、18 个用例）覆盖上述可配置行为与参数记录：先写测试跑出 RED（模块缺失、RC=1），再实现至 GREEN。
- 首轮评审整改（就地改写）：删除 settings 桩的 `{ redactSecrets: false }` 原值回退分支及 spec 中依赖它的四处断言——该模式会破坏 `tests` 内「无 `redactSecrets: false` 残留」的收口扫描，且脱敏投影本身已由默认调用断言覆盖。
- 未改 `src/**`、未改既有测试、未改 `tasks.md`、未创建提交；仅新增上述两个文件与 `task-back/impl-1.2.md` / `impl-1.2.log`。

## 证据明细

- RED（实现前）：`pnpm -C packages/dsh-cost-panel test` → RC=1，`Failed Suites 1`（`Cannot find module './host-services.ts'`），其余 84 文件 1869 用例通过。
- 整改后复验（GREEN）：
  - `grep -rn "redactSecrets: false" packages/dsh-cost-panel/src packages/dsh-cost-panel/tests` → 命中 0（grep RC=1）。
  - `pnpm -C packages/dsh-cost-panel typecheck` → RC=0（`tsc --noEmit` 无输出）。
  - `pnpm -C packages/dsh-cost-panel test` → RC=0，`Test Files 85 passed (85)`、`Tests 1887 passed (1887)`（新增 18 用例全部通过；较整改前少 1 个已删除的 false 回退断言用例）。
  - `pnpm -C packages/dsh-cost-panel build` → RC=0（ESM + client CJS 均 Build complete）。
  - `oxlint` 两文件 → 0 warnings / 0 errors；`oxfmt --check` 通过。
- 工作区状态：`git status --porcelain` 仅列出两个新增测试文件（`??`），`src/**` 与既有测试零改动。
- 原始输出全文：`.kiro/specs/20261216-cost-panel-provider-credentials/task-back/impl-1.2.log`（含 RED / 整改后 grep、typecheck、test、build 各段与退出码记录）。
