---
STATUS: READY_FOR_REVIEW
TASK: "2.1"
RC: 0
EVIDENCE: ".kiro/specs/20261219-remove-ui-plus-model-badge/task-back/impl-2.1.log"
---

# 任务 2.1 配置值面与 host schema 收缩为单键 — 回执

## 变更摘要

- `src/shared/config.ts`：删除 `ModelBadgeMode`、`ConfigValues.modelBadge`、`CONFIG_DEFAULTS.modelBadge`、`Config.modelBadge`，值面/默认值/Config 均只剩 `enabled`（注释口径改为「是否启用侧栏展开态样式修正（默认 true）」）。
- `src/host/behaviors/config.ts`：schema 只声明 `enabled`（沿用 `CONFIG_DEFAULTS.enabled` + `.volatile()`），注释由「两键」改「单键：总开关」。
- `tests/host/behaviors/config.spec.ts`：键集改 `['enabled']`；保留默认值、volatile、`default` 引用、往返、拒收非法 `enabled` 断言；新增残留 `modelBadge`（`always`/`mainOnly`/`never` + `'toggled'`/`true`/`0`/`null`/对象/数组）解析不抛错、`enabled` 取值不变、入参不被改写、输出仍保留残留键原值且未变成 Volatile 字段。
- 未声明键实测处置与设计一致（design 第 212、234、402、406 行）：schemastery 3.18.4 非 strict 解析对未知键**既不抛错也不丢弃**，输出保留原值原样；无兼容层、无迁移代码。
- 中间态整包 typecheck 尚未通过（`src/client/**` 仍引用 `ModelBadgeMode`/`modelBadge`），按票面由 2.2、2.3、2.4 承接；本票只对三文件做了隔离类型检查（RC=0）。
- 未创建 git 提交，未改 `tasks.md`，未越界改 `src/client/**` 或其它测试。

## 证据明细

### 1. RED（实现前）

命令：`pnpm -C packages/dsh-ui-plus exec vitest run tests/host/behaviors/config.spec.ts --maxWorkers=1`

```
RC=1
FAIL 值面键集恰为 enabled 一个键（漏键 / 多键都算越界）
FAIL 根 dict 的键集与值面键集逐键一致（schema 不声明模型徽章键）
FAIL 缺省输入 → 输出键集与值面一致，且 enabled 取默认值
FAIL 残留模型徽章键为任意非法值时解析不抛错，enabled 回落到默认值
FAIL 解析输出仍保留残留键、取值原样，且未变成 Volatile 字段
Test Files  1 failed (1) | Tests  5 failed | 8 passed (13)
```

关键失败行：`AssertionError: always: expected { get: [Function get], …(1) } to be 'always'`（旧 schema 把残留键解析成 Volatile 字段，而非原样保留）；非法残留值旧 schema 直接 `throw`。

### 2. GREEN（实现后，同一命令）

```
RC=0
✓ tests/host/behaviors/config.spec.ts (13 tests) 6ms
Test Files  1 passed (1) | Tests  13 passed (13)
```

全文日志：`task-back/impl-2.1.log`。

### 3. 未声明键处置实测（设计一致性核对）

```
z.object({ enabled: z.boolean().default(true).volatile() })
输入 { enabled:false, modelBadge:'always' }(以及 'mainOnly'/'never'/'weird'/42/null/{a:1}/['x']/undefined)
=> 全部不抛错；out.enabled.get() 恒为输入值或默认值；'modelBadge' in out === true；out.modelBadge === 入参原值；
   入参 JSON 前后逐字相同（未改写）；out.modelBadge 无 .get（不进入 ConfigValues 使用路径）。
```

对应设计：Config 组件「不声明、不读取 `modelBadge`…静默保留/忽略」（212）、后置条件（234）、Logical Data Model「不读取、不迁移、不改写」（398）、Error Handling「解析输出中保留原键但不进入 `ConfigValues` 使用路径」（406）。**与设计一致，未触发「抛错或丢弃未知键」的阻断条件。**

### 4. 隔离类型检查（不替代 2.4 包级 typecheck）

```
pnpm exec tsc --noEmit --strict --skipLibCheck --module nodenext --moduleResolution nodenext \
  --target es2022 --allowImportingTsExtensions \
  tests/host/behaviors/config.spec.ts src/shared/config.ts src/host/behaviors/config.ts
RC=0
```

### 5. 改动面与残留

```
git status --porcelain（本票产品面）：
 M packages/dsh-ui-plus/src/host/behaviors/config.ts
 M packages/dsh-ui-plus/src/shared/config.ts
 M packages/dsh-ui-plus/tests/host/behaviors/config.spec.ts
git diff --stat: 3 files changed, 48 insertions(+), 59 deletions(-)
```

`src/shared/config.ts` 与 `src/host/behaviors/config.ts` 对 `modelBadge|ModelBadgeMode|模型徽章` 零命中；唯一命中在 `config.spec.ts` 的兼容性用例里（票面要求保留）。

### 6. 未完成项归属

- 整包 `pnpm -C packages/dsh-ui-plus typecheck`：中间态必红（client 侧 `ModelBadgeMode`/`modelBadge`/字段表引用），由 2.2、2.3 清理、2.4 判定。
- 未提交：按实现者规程禁止创建提交；若控制器需提交，按 `docs/规范维护.md` §6.4 用 `--no-verify` 并在说明中写明承接 2.2 / 2.3 / 2.4。
