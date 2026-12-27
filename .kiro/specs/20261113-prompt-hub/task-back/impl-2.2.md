# 票 2.2 证据 · 词库 JSON 存储与原子落盘（第 2 轮：按评审整改）

## 结论

| 门禁 | 命令 | 退出码 |
|---|---|---|
| RED（断言级：真实实现换成行为桩 `load()` 恒回 `ok/[]`、`save()` 空实现） | `pnpm -C packages/dsh-prompt-hub test --maxWorkers=1` | `RED_RC=1`（**20 failed** / 41 passed / 61） |
| GREEN（真实实现恢复，`cmp` 校验逐字节一致） | 同上 | `TEST_RC=0`（5 files / 61 tests，`store.spec.ts` **24** 条） |
| 类型 | `pnpm -C packages/dsh-prompt-hub typecheck` | `TYPECHECK_RC=0` |
| 变异自检（原子性判别位是否真能识别就地覆写） | `pnpm -C packages/dsh-prompt-hub exec vitest run tests/behaviors/store.spec.ts --maxWorkers=1` | `MUTATION_RC=1`（**2 failed** / 22 passed / 24，恰好是两条 inode 断言） |

原始输出（真落盘，非回执转述）：

- RED：`.kiro/specs/20261113-prompt-hub/task-back/impl-2.2-red.log`
- GREEN + 类型：`.kiro/specs/20261113-prompt-hub/task-back/impl-2.2.log`
- 变异自检：`.kiro/specs/20261113-prompt-hub/task-back/impl-2.2-mutation.log`

## 产物

| 路径 | 性质 | 说明 |
|---|---|---|
| `packages/dsh-prompt-hub/src/behaviors/store.ts` | 新建 | 路径解析、三分类读取、原子写、写队列、结构化写错误 |
| `packages/dsh-prompt-hub/tests/behaviors/store.spec.ts` | 新建 | 24 条用例 |

零第三方依赖：只用 `node:fs/promises`（`mkdir` / `open` / `readFile` / `rename` / `unlink`）、`node:os`（`homedir`）、`node:path`（`dirname` / `join` / `resolve`）。

## RED_PHASE_OUTPUT（断言级）

做法：把 `src/behaviors/store.ts` 中 `createPromptStore` 起往后的实现替换为行为桩（常量、路径解析、`StoreLoadResult`、`StoreWriteError` 保留，`load()` 恒返回 `{kind:'ok',entries:[]}`、`save()` 空实现），**测试文件不动**，跑全包：

```text
=== 命令：pnpm -C packages/dsh-prompt-hub test --maxWorkers=1 ===
 Failed Tests 20
 Test Files  1 failed | 4 passed (5)
      Tests  20 failed | 41 passed (61)
RED_RC=1
```

失败均为 `AssertionError`（缺文件 2、损坏 8、原子写 7、写失败 3），即「行为不存在 → 断言红」，不再是上一轮的「模块缺失」。

## GREEN 原始输出

```text
=== GREEN: pnpm -C packages/dsh-prompt-hub test --maxWorkers=1（真实实现已恢复） ===
 ✓ tests/behaviors/store.spec.ts (24 tests) 106ms
 Test Files  5 passed (5)
      Tests  61 passed (61)
TEST_RC=0
=== TYPECHECK: pnpm -C packages/dsh-prompt-hub typecheck ===
$ tsc --noEmit
TYPECHECK_RC=0
```

恢复前后文件逐字节一致（`cmp` 通过，`RESTORE_IDENTICAL=yes`）。

## 变异自检（回应评审第 1 点）

把 `writeDocument` 的 `await rename(tempPath, target)` 换成评审指定的就地覆写形态 `copyFile(tempPath, target)` + `unlink(tempPath)`（并补 `copyFile` 导入，避免上一版变异体因缺导入而误红）：

```text
 × save 前后数据文件 inode 必须变化（排除 copyFile 式就地覆写）
 × rename 后旧 inode 仍能读到完整旧文档（证明未被就地改写）
 Test Files  1 failed (1)
      Tests  2 failed | 22 passed (24)
MUTATION_RC=1
```

恰好只红这两条，其余 22 条全绿——判别位成立：原子替换被就地覆写替换时，本套用例不再全绿。变异后已恢复原实现（`cmp` 一致）。

## 用例面（`tests/behaviors/store.spec.ts`，24 条）

**路径解析（需求 8.1、8.2，4 条）**：缺省 `DSH_HOME` → `~/.dsh/prompt-hub/prompts.json`；`DSH_HOME` 非空优先且不含 `prompt-library`；空白 `DSH_HOME` 视为未设置；`store.filePath` 与解析一致且可显式注入。

**缺文件（需求 8.3，2 条）**：`kind='missing'` + 空列表 + `path`，且**不创建目录**；任意缺失层级都 `resolves`（永不抛错）。

**损坏（需求 8.4，8 条）**：非法 JSON → `corrupt` + 原文件字节不变；`version+1` 未知版本 → `corrupt`；`version` 缺失 / 类型不符（`'1'`）→ `corrupt`；`entries` 非数组 → `corrupt`；**空文件 → `corrupt`**；**`filePath` 指向目录（EISDIR）→ `corrupt` 且不抛错**；文档合法但个别条目非法 → `ok` + `dropped: 4`；条目字段被归一而 `id` / 时间戳原样保留。

**原子写往返（需求 8.5，7 条）**：目录不存在时自动创建、写后 `load()` 读到同一份；**`save` 前后 `stat(target).ino` 必须变化**；**rename 后旧 inode 句柄仍读到完整旧文档**；不留 `.tmp-<pid>`；整文件替换（旧条目不残留）；并发两次 `save` 串行化、终态为最后一次且无临时文件残留；损坏文件写入前改名保留（`.corrupt-<timestamp>`，备份字节与原文一致）。

**写失败（需求 8.6，3 条）**：目录 `chmod 0o500` 后 `save` 抛 `StoreWriteError`（`code='store-write-failed'`、`path` 指向数据文件），既有文件字节不变、无半截临时文件；**损坏文件备份改名失败（只读目录）→ 抛 `StoreWriteError` 且 `operation='rename'`，原文仍在原位**；父级是普通文件时 `mkdir` 阶段失败同样抛结构化错误，带可读消息与 `operation ∈ {mkdir,write,sync,rename}`。

只读目录类用例统一 `it.skipIf(isRoot || process.platform === 'win32')`：root 下权限位不生效，Windows 上 `chmod 0o500` 不产生只读语义（会假绿）。本机 macOS 非 root，实测执行未 skip（GREEN 日志无 `skipped` 标记）。

## 设计 / 需求对照

| 条款 | 落点 |
|---|---|
| 8.1 单文件、目录与上游分开 | `resolvePromptHubDir` / `resolvePromptStorePath`：`$DSH_HOME`（去空白非空）→ `~/.dsh`，再接 `prompt-hub/prompts.json`；用例断言不含 `prompt-library` |
| 8.2 不读写上游 SQLite | 本模块只碰 `prompts.json`，无任何 sqlite 依赖或旧库路径 |
| 8.3 缺文件空库启动 | `load()` `ENOENT` → `missing` + `[]` + `path`，不建目录 |
| 8.4 损坏保留原文件 | `load()` 解析失败 → `corrupt` + `[]` + `path`；`save()` 前 `preserveCorruptDocument` 改名保留，改名失败即整次写入失败（不覆盖原文） |
| 8.5 整文件原子落盘 | `open(.tmp-<pid>)` → `writeFile` → `handle.sync()` → `rename`；失败清理临时文件；inode 断言钉住「换目录项」语义 |
| 8.6 写失败可读错误 | `StoreWriteError`（`code` / `path` / `operation` / `cause`），不携带正文 |
| 8.7 浏览器侧不碰 FS | 实现只在 `src/behaviors/`（host 半区）；`tests/faces-layout.spec.ts` 的「`src/client/**` 无 `node:` 导入」守卫仍绿 |
| 设计 §Service Interface | `PromptStore { filePath, load, save }`；`StoreLoadResult` 三分类同形，**唯一偏差见下节**；`filePath` 不创建目录 |
| 设计 §Implementation Notes | 逐条过 `normalizeEntry`、非法条目丢弃并计数；进程内写队列串行化，不引入文件锁 |
| 设计 §Physical Data Model | `{ "version": 1, "entries": [...] }`；未知 `version` 按 `corrupt`，不猜测、不迁移 |

## 与设计的偏差（如实记录，评审第 4 点）

1. **`ok` 变体多一个可选 `dropped: number`** —— 设计 §Service Interface 的 `StoreLoadResult` 只列 `kind` / `entries`（`corrupt`、`missing` 另带 `path`），**并非逐字同形**。依据：§Implementation Notes 要求「读取后逐条过 `normalizeEntry`，非法条目丢弃并**计数**（不整体判损坏）」，而计数没有别的出口。该字段为可选、只加在 `ok` 上，对设计声明的联合类型仍可赋值，三分类语义不变。若评审要求严格同形，可移除并把计数改由上层重新统计（代价是多一次遍历）。
2. **`ENOENT` 之外的读失败按 `corrupt`** —— 需求 8.4 只点名「非法 JSON 或结构不符」，但「永不抛错 + 可读态 + 路径」的口径对 `EACCES` / `EISDIR` 同样成立；当 `missing` 会误导用户以为数据丢了。已补 `EISDIR` 用例。
3. **损坏备份改名失败 → 结构化错误（不再吞）** —— 上一版 `preserveCorruptDocument` 把 `rename` 失败整个 catch 掉，等于允许后续原子替换覆盖损坏原文，与需求 8.4「保留原文件不覆盖」相悖。现改为抛 `StoreWriteError(operation='rename')`：宁可整次写入失败（用户看到可读错误、原文仍在盘上），也不静默丢用户数据。已补用例钉住。
4. **`save` 每次先读一遍既有文档**（判损坏用）：几百条量级下开销可忽略，换来「损坏文件不被静默覆盖」；`corrupt` 时不写 `.corrupt-<timestamp>` 旁注提示文件，只做改名保留。

## 自审

- 票面四种情形（缺文件 / 损坏 / 原子写往返 / 只读目录写失败）均有对应用例且 `RC=0`；原子性有 inode 双向判别位，变异自检证明可识别就地覆写。
- 无 `TODO` / `TBD` / `FIXME`；无 mock / 桩 / 假路径——所有用例走真实文件系统（`os.tmpdir()` 沙箱，符合 `docs/standards/1-common-测试形态.md`）。
- 运行时用到的 `open` / `stat` / `homedir` / `join` 等均为值导入（非仅类型导入）。
- 未改 `tasks.md`、未创建提交、未越出 `behaviors/store` 边界（只新增 `src/behaviors/store.ts` 与 `tests/behaviors/store.spec.ts`，另有 `task-back/` 证据三份）。
