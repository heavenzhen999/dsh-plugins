---
STATUS: APPROVED
TASK: 12.4
RC: 0
EVIDENCE: task-back/review-12.4.log
---

## 评审摘要

- 第 1 轮唯一阻塞项（403 裸状态码丢掉 `loopback-denied`）已闭环：`icons.ts:85-88` 改 `writeJson(res, 403, { error: { code: 'loopback-denied' } }, NO_STORE)`，与 `editors.ts:36` 同形；`icons.spec.ts:151-155,164` 断言信封逐字相等，非本机 + POST 分支同样断言。
- 405 与三种 404 仍是**裸状态码**：`icons.ts:91-95`（405 + `allow`）、`99-104`（名册外）、`107-111`（未装）、`114-119`（取字节回 `null`）全部 `writeHead` + 空 body；`expectBare`（`icons.spec.ts:109-113`）保留并**加强**（新增 `cache-control: no-store` 断言），没有删断言或改宽松。
- 错误码集合未扩未改：`protocol.ts` 的 diff 只有头注释与 `OPEN_IN_EDITOR_API.icons` 常量，`ClientErrorCode` 九码联合零改动（`git diff -U0` 该行族无输出）。
- 校验顺序未被带偏：loopback → `method !== 'GET'` → `iconIdOf` + `EDITOR_ORDER.some`（`icons.ts:84-104`）→ `isInstalled` → `iconStore.load`；名册判定改自有项后，`constructor` / `__proto__` / `toString` 回 404 且零探测（`icons.spec.ts:210-220` 三条新例）。
- 成功响应头未动：`ICON_HEADERS`（`icons.ts:31`）与 200 断言（`icons.spec.ts:127-131`）逐字保持 `image/png` + `content-length` + `private, max-age=86400`。
- 机械证据（本次重跑，代码晚于任何既有证据）：`pnpm -C packages/dsh-open-in-editor test` RC=0，27 文件 / 480 例全过（477 + 3 条原型链用例，与新增数一致）；typecheck RC=0；oxlint RC=0；占位标记与密钥 0 处。

## 证据明细

### 机械检查

| 检查 | 结果 | 落盘 |
| --- | --- | --- |
| 测试（本次重跑） | RC=0，27 文件 / 480 用例全过，失败 0 | `task-back/review-12.4.log` |
| typecheck | RC=0（`tsc --noEmit`） | /tmp/rv12.4-tc2.log |
| oxlint（含 `dsh(max-path-depth)`） | RC=0 | /tmp/rv12.4-lint2.log |
| TBD/TODO/FIXME/HACK/XXX | 0 处（`icons.ts` / `icons.spec.ts`） | — |
| 硬编码密钥/凭据 | 0 处 | — |
| 边界 | WITHIN：`src/routes/icons.ts`（新）、`src/routes/index.ts`、`src/shared/protocol.ts`；5 个测试文件为必要连带 | `git status --porcelain -uall` |
| 路径深度 | `src/routes/icons.ts` = 5 段、`tests/routes/icons.spec.ts` = 5 段（≤6） | lint RC=0 |
| 连带测试二次改动 | 与第 1 轮 diff 逐字相同（`git diff` 41+/20-），未借整改放宽口径 | `git diff` |

### 第 1 轮驳回项闭环核对

1. **403 信封**：`icons.ts:84-88` 发 `{ error: { code: 'loopback-denied' } }`，`loopback-denied` 是既有九码之一，未新增码；design.md:545 该行错误列、714 通用口径、`editors.ts:36` / `open-editor.ts:71` 同形，现已一致。文件头注释（`icons.ts:11-18`）改为「失败分两档」表述，与实现一致。
2. **测试固化偏差**：`icons.spec.ts:145-166` 的 403 用例不再用 `expectBare`，改断言 `JSON.parse(body)` 全等信封；405（176）与三种 404（188、197、206）仍走 `expectBare`，未出现「两者都断言为真」的弱化写法。

### 逐条核对（票面 + 需求 1.4/1.5/1.6 + design 534–550 / 710–735）

1. **无信封契约**：405 裸 + `allow: GET`；三种 404（未知 id / 未装 / 提取回 `null`）裸；403 带既有码信封 —— 与 design 545/548/728/751 一致。
2. **校验顺序**：同前一轮，逐段未变；「未知 id 零探测、未装不取图标」仍由 `detect` / `load` 的零调用断言守住（`icons.spec.ts:184-200`）。
3. **成功响应**：三头齐全，字节原样（`icons.spec.ts:122-142`）。
4. **边界**：三个 src 文件恰在票面 `_Boundary` 内；测试连带改动是口径变红后的必要收紧（逐 path 断言 kind、kind 数组逐位相等、协议键集三键、注册次数 3）。
5. **测试质量**：真 `IncomingMessage` / `ServerResponse` 桩驱动真 handler，只替注入面（`detect` / `iconStore.load`）；三种 404 为三种不同成因；原型链三条新例补上「名册判定只认自有项」的守护。
6. **新增行为定性**：404 / 405 补 `cache-control: no-store`（`icons.ts:34`、92、101、108、116）属 design 未规定的附加响应头，方向为「避免旧 404 被启发式缓存」，不改变状态码与 body 契约 —— FYI，不构成偏差。

### 非阻塞备注

- FYI：名册判定由 `EDITOR_ORDER.some(...)`（35 项线性扫描）承担，语义等价于 `EDITOR_SPECS` 键集（单测守两者逐项相等），开销可忽略。
- FYI：`iconIdOf` 对多段路径直接判 `null`，design:547 写「取前缀后的末段」；两种读法可观察结果同为 404。
