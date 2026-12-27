---
STATUS: DONE
TASK: 12.3
RC: 0
EVIDENCE: task-back/impl-12.3.md
---

## 变更摘要
- 新增 `src/behaviors/core/icons.ts`（IconStore）：由 `EditorRuntime.detect()` 的 `resolved` 反查 bundle，`plutil` 读 `CFBundleIconFile`（缺失 / 读不出则扫 `Contents/Resources/*.icns` 排序取首个），`sips -Z 128` 转 PNG，按魔数确认后回字节。
- 每 id 一个 promise 缓存，成功与 `null` 都缓存；并发共享同一次提取；非 macOS / 未装 / 转换失败 / 探测异常一律回 `null` 不抛。
- 临时目录 `mkdtemp` 现建现删（`finally` 保证），子进程全部异步 `execFile`（带 5s 超时与输出上限），每次提取结束即回收；PNG 只在内存，不落盘。
- 注入面仅三处（`platform` / `run` / `fs`），测试不建真实子进程；另有一条 Finder.app 真实 `plutil` + `sips` 断言 128×128 PNG。
- 新增 `tests/behaviors/icons.spec.ts`：12 条用例覆盖声明存在 / 声明缺失扫目录 / 后缀补全去重 / 转换失败 / 无 icns / 未装 / 非 macOS / 探测抛错 / 两次取用一次提取 / 并发共享 / 失败缓存 / 真实系统应用。

## 证据明细
- 基线（实现前）：`pnpm -C packages/dsh-open-in-editor test` → RC=0，25 文件 / 446 用例全过（/tmp/t-12.3-baseline.log）。
- RED：同一命令 → RC=1，1 文件失败（`Cannot find module '../../src/behaviors/core/icons.ts'`），446 用例照常通过（/tmp/t-12.3-red.log）。
- GREEN：同一命令 → RC=0，26 文件 / 458 用例全过（446 + 新增 12），失败 0（/tmp/t-12.3.log）。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（/tmp/tc-12.3.log）。
- 本票两文件的 lint（oxlint）与格式（oxfmt --check）→ RC=0、RC=0。
- 真实路径断言：`/System/Library/CoreServices/Finder.app` 经真实 `plutil` 取 `CFBundleIconFile=Finder`、`sips -Z 128` 转出 128×128 PNG，测试断言魔数与 IHDR 宽高。
