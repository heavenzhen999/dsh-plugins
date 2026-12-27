---
STATUS: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.md
---

## 变更摘要

- 第 2 轮（整改后复审）：上一轮唯一阻塞项 `R-1-CM-DOC-4` 已修 —— `src/client/index.ts:135`、`:141` 的两处 `//` 改为 TSDoc，一句话写清「是什么」且不复述符号名。
- 逐字比对第 1 轮与第 2 轮的源码 diff：除这两行注释外零差异（`diff /tmp/d32-src.diff /tmp/d32-src-r2.diff` 仅报两处注释行与新 blob 号）；`tests/client/index.spec.ts` 的 diff 与第 1 轮逐字相同，测试面未借整改放宽。
- 评审者独立复跑（不带段名、全量口径）：`node scripts/check-repo.mjs` RC=0（扫描 25 段 / 9 包）、`typecheck` RC=0、`test` RC=0（30 文件 / 634 用例）、改动文件 `oxfmt --check` RC=0、`oxlint` RC=0。
- 第 1 轮已核过且本轮未受触动的判断面结论继续成立：会话绑定惰性缓存与隔离、共享库单份与降级不伪装空、删除不伪造成功、双槽同门控（先卸载两槽再 `closeAllSessions`）、按钮/浮层同源状态、`R-1-CL-SLOT-5` 单 disposer 回 `effect`、剪藏装配不回归。
- 非阻塞建议保留两条（`registerPromptHubSlots` 未列入 design 三函数接口；「先卸载后收起」的先后顺序未被测试钉值），均不阻断接受。
- 本轮未改动实现代码、未提交。

## 证据明细

### 第 2 轮复跑命令（评审者本机）

| 命令 | RC | 结论 |
| --- | --- | --- |
| `pnpm -C packages/dsh-prompt-hub typecheck` | 0 | PASS |
| `pnpm -C packages/dsh-prompt-hub test` | 0 | PASS（Test Files 30 passed、Tests 634 passed） |
| `node scripts/check-repo.mjs`（全量 25 段） | 0 | PASS —— 上一轮的两处 `R-1-CM-DOC-4` 归零 |
| `oxfmt --check <两个改动源文件>` | 0 | PASS（All matched files use the correct format） |
| `oxlint <两个改动源文件>` | 0 | PASS（0 warnings / 0 errors / 119 rules） |

### 整改范围核对（只改注释）

```
diff /tmp/d32-src.diff /tmp/d32-src-r2.diff   （第 1 轮 vs 第 2 轮源码 diff）
2c2   < blob b151d519  ---  > blob 94aeed4b
57c57 < +// 会话的触发节点引用：…   ---  > +/** 会话触发按钮的节点引用：… */
63c63 < +// 一次会话的绑定：…       ---  > +/** 该会话独立的 UI 状态、触发引用，以及绑定该会话的保存/删除动词。 */
```

- 现行 TSDoc（`index.ts:135`、`:141`）：

```ts
/** 会话触发按钮的节点引用：挂载时写入、卸载时按归属清空，浮层与回焦都以它为准。 */
export interface PanelTriggerRef { … }

/** 该会话独立的 UI 状态、触发引用，以及绑定该会话的保存/删除动词。 */
export interface PanelSession { … }
```

- 条款符合：`docs/standards/1-common-注释与文档.md:42` `R-1-CM-DOC-4` —— 一句「它是什么 / 做什么」，不复述符号名；机械判定零违规。
- 测试面未变：`git diff -- tests/client/index.spec.ts` 与第 1 轮 diff `diff` 返回 0（INDEXSPEC_CHANGED_RC=0），说明整改没有通过改测试换绿灯。

### 第 1 轮已核判断面（本轮未改动，结论继续成立）

1. **会话绑定**：`sessionOf` 惰性缓存同一实例、不同会话 `state`/`trigger` 独立；`createSessionPanelState(library)` 投影共享库，`refresh()` 只 `library.write` 一份（测试以引用相等钉住同一份 `entries`）。
2. **降级不伪装空**：`refresh` 失败写 `degraded` + 空条目数组 + `KEY.emptyLoadFailed`，测试 `index.spec.ts:670` 覆盖。
3. **删除不伪造成功**：`deleteEntryOf` 失败回可读键，`not-found` 只清本会话 `form`，不 refresh、不复删。
4. **双槽同门控**：`attachGatedSlot` 先 `dispose?.()` 再 `onDisabled?.()`（`index.ts:112-121`），重开只挂回条目、`open` 保持 `false`，测试 `index.spec.ts:802` 覆盖「重开不自动弹出」；`R-1-CL-SLOT-5` 由 `registerPromptHubSlots` 的单 disposer 承接（`index.ts:332-341`）。
5. **边界**：改动面 = `ClientShares` / `PanelSession` / `apply` + register 合成点 + launcher/overlay 的类型归属两行 + 测试，WITHIN；占位标记与密钥扫描 CLEAN。
6. **RED 证据**：`task-back/impl-3.2.red.log` 16 failed / 618 passed，失败集中在 `shares.sessionOf is not a function` 与浮层槽零注册，VERIFIED。

### 非阻塞建议（留档，不阻断接受）

- `register.ts:181` `registerPromptHubSlots` 是 design 第 387–402 行三函数之外的第 4 个导出；合成点本身是控制器前置建议且为 `R-1-CL-SLOT-5` 所需，但 design 的 Service 接口未列它，后续需在 design 补签名或把它降为 `index.ts` 内的局部组合。
- 「关掉开关先卸载两槽、后收起打开态」的顺序目前只由实现保证，测试只断言结果；要钉死可在 `slots` 替身里记录注销时刻的 `open` 快照。
