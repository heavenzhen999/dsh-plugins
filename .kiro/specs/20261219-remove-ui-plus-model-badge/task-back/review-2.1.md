---
STATUS: APPROVED
TASK: "2.1"
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

## 变更摘要

- 独立复跑任务级验证命令：`pnpm -C packages/dsh-ui-plus exec vitest run tests/host/behaviors/config.spec.ts --maxWorkers=1` → RC=0，13/13 passed。
- 真 diff 为纯删减：`shared/config.ts` 去掉 `ModelBadgeMode` / `ConfigValues.modelBadge` / `CONFIG_DEFAULTS.modelBadge` / `Config.modelBadge`；`host/behaviors/config.ts` 的 schema 只剩 `enabled`；无新增文件、无兼容层、无迁移代码、无「忽略残留键」的包装函数。
- 残留键行为自证（不经实现者转述）：自建旧 schema 得 `modelBadge:'always'` → Volatile（含 `.get`）、`'toggled'`/`true`/`0` → `throw`；自建新 schema 得任意残留值均不抛错、输出保留原值、无 `.get`、`enabled` 独立生效、入参 JSON 前后逐字相同。与 RED 记录的 5 条失败形态逐条吻合，RED 可核。
- 隔离类型检查（3 文件）RC=0；包级 `typecheck` RC=2 的 25 条错误全在 `src/client/**`、`tests/client/**`、`tests/smoke.spec.ts`（2.2/2.3 承接），本次改动面无一条，属已知中间态。
- 边界：`git diff --name-only` 恰为票面 3 文件；未碰 `src/client/**`、`tests/stubs`、`locale`、`package.json`、`tasks.md`、`spec.json`。

## 证据明细

### 机械检查

| 检查 | 结果 |
|---|---|
| 回归安全 | PASS — 上述 vitest 命令 RC=0，13 passed（独立复跑，日志 `/tmp/r21.log`） |
| TBD/TODO/FIXME 残留 | CLEAN — `src/**` grep 零命中，测试文件同 |
| 硬编码密钥 | CLEAN — 三文件为布尔默认值与断言，无凭据模式 |
| 静态检查 | SPOT_CHECKED + PASS — 3 文件隔离 tsc RC=0；包级 typecheck 红点全在 client 侧（见摘要） |
| Boundary | WITHIN — 仅 `shared/config.ts`、`host/behaviors/config.ts`、`tests/host/behaviors/config.spec.ts` |
| Boundary audit | CLEAN — 值面无越界读取、无向 client 侧新增耦合；`src/` 中剩余 `modelBadge` 引用全部位于 `src/client/**`（2.2/2.3 范围） |
| RED 阶段 | VERIFIED — 见下 |

### RED 可核性

实现者 RED 记录为 5 failed / 8 passed（13 条）。用仓内 schemastery 3.18.4 重建旧 schema 实测：`{enabled:false, modelBadge:'always'}` 的 `out.modelBadge.get` 为函数（对应 RED 关键行 `expected { get: [Function get], …(1) } to be 'always'`）；`'toggled'`/`true`/`0` 抛错（对应「非法残留值旧 schema 直接 throw」）。而 RED 的 5 条失败名恰为本次新增/改写的 5 条断言，其余 8 条通过。形态自洽，非事后编造。

### 判断检查

- 真实性：改的是生产值面与 schema 本体，非桩；测试直接调用真实 `Config` 解析函数并断言 `dict().meta`。
- 验收标准覆盖（需求 2.4 / 3.1 / 3.2 / 3.3 / 3.4）：
  - 2.4：默认值 `true` 断言 + 显式 `false` 往返保留；
  - 3.1：`CONFIG_DEFAULTS` 键集、根 `dict()` 键集均恰为 `['enabled']`（多键即越界）+ `Config`/`ConfigValues` 双向键集咬合的类型级断言；
  - 3.2：三个历史值在同一 `enabled:false` 输入下解析不抛错且 `enabled` 仍为 `false`；任意非法值（字符串/布尔/数字/null/对象/数组）不抛错且 `enabled` 回落默认；
  - 3.3：入参对象未被改写、输出保留残留键原值与原始类型（`null` 亦保留），且残留键未变成 Volatile 字段——即不写迁移、不改写、不进入使用路径；
  - 3.4：单键输入读取路径由缺省/往返用例覆盖。
- design 一致性：与 design 211–212（`CONFIG_DEFAULTS.enabled` 唯一真源、不声明不读取 `modelBadge`）、234（后置条件「未知键不抛错、不影响 `enabled`」）、398/406（不迁移、不改写、输出保留原键但不进 `ConfigValues`）逐条对应，无静默换方案。
- 测试质量：断言均针对可观察行为；若回退（重加 `modelBadge` 进 schema，或加 strict/迁移改写）至少 3 条断言会红，具备守护力。

### 非阻塞备注

- `task-back/impl-2.1.md` 与 `baseline.sha` 仍未跟踪：回执按 `kiro-impl` 由控制器随任务提交，`baseline.sha` 属本地材料不入库，不作驳回理由。
- test 文件残留 `FaceKeysAligned` 与单键 `dict()` 读取属既有结构复用，非过度抽象，无整改必要。
