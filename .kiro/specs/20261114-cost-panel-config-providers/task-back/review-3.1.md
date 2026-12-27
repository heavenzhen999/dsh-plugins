---
VERDICT: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/review-3.1.log
---

## 结论摘要

- 机械检查：TC/TEST/BUILD 全 RC=0（37 files / 944 tests），定向 oxlint 0 error，占位标记与密钥 0 命中，边界 = `src/shared/protocol.ts`(+71) 与新增 `tests/shared/protocol-instances.spec.ts`，无外溢。
- 重点 1（散落断言非自我确认）：成立。`findInstancesPathLiterals` 是真跑的逻辑，两条自检（必命中样本含模板字面量 / `/state` 与 import 必不命中 / 真实定义文件必命中）在 vitest 中实际执行。我独立注入 `src/routes/refresh.ts` 裸串后 RC=1、报 `routes/refresh.ts:50`，还原后 cmp 一致 —— 判别力实测成立。
- 扫描范围：`SRC_DIR` 递归全遍 `src/**` 的 `.ts/.tsx`（52 文件），覆盖 client/routes/shared/behaviors/tools；排除项只有 `shared/protocol.ts` **单文件**而非目录/前缀，换文件逃不过（F1 即换文件被抓）。
- 重点 2（编译期不可表达）：成立。`UpdateInstancePayload` 确由 `Omit` 派生；我加回 `sourceProviderId?: PanelProviderId` 后 TC 转红（TS2741 成员矩阵缺键 + TS2578 `@ts-expect-error` 未使用），还原后 `git diff --stat HEAD -- packages/dsh-cost-panel/src` = 1 file, 71 insertions(+) 原样。
- RED 证据：`git show HEAD:protocol.ts` 中 `PATH_INSTANCES|instancePath` 计数 0，故改前必然红（常量 undefined / 函数非函数 / 定义文件 0 命中 = 3 条），与 `/tmp/t31-red.log` 的 `3 failed | 941 passed` 精确吻合；RED 者可独立复核，不依赖自报。
- 重点 4：`InstanceListResponse.instances` 直接是 `InstanceStateView[]`，另有 `expectTypeOf<...[number]>().toEqualTypeOf<InstanceStateView>()`；`sourceProviderId`/`kind` 复用 `PanelProviderId`/`ConfigProviderKind`（`types.ts:20,293` 各一份，无第二份枚举）。
- 重点 6：`instancePath` 断言含 `/`、空格、`?`、`#` 四类特殊字符并断言编码后段数 = 集合段数+1；**未测中文**，列为 Suggestion（同源 API，判别力不缺）。
- 两条 FINDINGS 交控制器裁决（`Record<string, never>` 的调用方代价、扫描器单文件排除粒度），均不构成驳回。
- 未发现 Critical / Important。

## 证据明细

### 机械结果（评审者自跑，非转述）
| 项 | 结果 |
| --- | --- |
| typecheck | RC=0（`tsc --noEmit`，输出为空） |
| test | RC=0，37 files / 944 passed |
| build | RC=0，client.js 163.32 kB |
| lint（定向两文件） | 0 warnings / 0 errors |
| TBD/TODO/FIXME/HACK/XXX | 0 命中（两文件） |
| 硬编码密钥 | 0 命中；protocol.ts:94 的 `sk-***1234` 属既有未改动行（新增区 grep 计数 0） |
| Boundary | WITHIN：`M src/shared/protocol.ts`、`?? tests/shared/protocol-instances.spec.ts`；client/routes/behaviors/tools/config/types 零改动 |
| Boundary audit | CLEAN：本任务未新增端点、未引第二份枚举、未跨边界拉取兼容性校验（留给 3.3） |
| RED phase | VERIFIED（结构可复核 + 落盘日志吻合） |

### 判别力实测（两次变异均原样还原）
- 变异 A：`UpdateInstancePayload = Omit<...> & { sourceProviderId?: PanelProviderId }` → `TC_RC=2`，错误 `spec.ts(45,7) TS2741` 与 `spec.ts(202,5) TS2578`。还原后 `git diff --stat HEAD -- packages/dsh-cost-panel/src` 输出 `1 file changed, 71 insertions(+)`，与改动前逐字一致。
- 变异 F1：`src/routes/refresh.ts` 末尾追加 `const SCATTER_PROBE = "/api/dsh-cost-panel/instances"` → `TEST_RC=1`，`AssertionError: expected [ 'routes/refresh.ts:50' ] to deeply equal []`，`1 failed | 943 passed`。还原后 `cmp` 一致。

### FINDINGS（供控制器裁决，未自行改动）
1. **Suggestion — `DeleteInstancePayload = Record<string, never>` 的调用方代价**（`protocol.ts:249-256`）。类型本身比 `{}` 严格（能拒 `{id:'x'}`，实测 `@ts-expect-error` 生效），也优于不定义 body。但一旦 3.3/4.1 的 api 层签名写成 `(id: string, body: DeleteInstancePayload)`，调用方被迫写 `{ }` 字面量，属别扭。两处替代：方法签名不设 body 参数（推荐，`DELETE` 语义本就没有 body），或 `body?: undefined`。当前声明不阻塞本任务，建议由控制器在 3.3 定 api 签名时一并裁决，勿在 3.1 改。
2. **Suggestion — 散落扫描的排除粒度是整文件**（`spec.ts:75,157`）。`shared/protocol.ts` 内若再添第二份裸字面量不会被发现（JSDoc 里 `PATCH /instances/:id` 等 7 行本就命中，故不能简单断言命中数===1）。加固方式：扫描前剥离 `//` 与 `/* */` 注释，再断言命中行恰为 `export const PATH_INSTANCES` 那唯一一行。属加固，非缺陷。
3. **Suggestion — `instancePath` 编码用例未覆盖中文**（`spec.ts:137-140`）。已覆盖 `/`、空格、`?`、`#` 与「编码后段数不变」；中文与上述字符同走 `encodeURIComponent`，判别力不缺，仅覆盖完整度提示。
4. **FYI — 正则 `\b` 的误报方向**：`INSTANCES_LITERAL` 会把 `/instances-list` 这类前缀相同的路径段判为散落，属保守误拦（宁可误拦不漏），无需处理。

### spec 一致性
- requirements 1.2 → 三路径载体齐备：`PATH_INSTANCES`（集合，创建+列表）、`instancePath(id)`（更新+删除）；发送方的 URL 编码由函数独占，调用方无须自拼。
- design `### 接口契约`（design.md:174-178）→ `PATH_INSTANCES` 值与规定逐字一致；`POST`/`PATCH`/`DELETE` 三种载荷形状与「`sourceProviderId`/`kind` 创建后不可变」的契约在类型层兑现；错误信封未涉及（正确留给 3.3）。
- 未把兼容性校验、端点实现等 3.3 职责提前塞入，无「非集成任务表现得像集成任务」的越界。

### 测试质量
- 若移除 `PATH_INSTANCES`：集合路径用例与散落用例（定义文件命中 >0）转红；若移除 `instancePath` 的编码：第 137-140 行转红；若把 `UpdateInstancePayload` 放回全字段：TS2741 + TS2578；若另造展示类型：`toEqualTypeOf<InstanceStateView>` 转红。破坏实现必红，非空架子。
