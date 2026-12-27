---
STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: 0
EVIDENCE: /tmp/red-5.1.log /tmp/tc-5.1.log /tmp/test-5.1.log /tmp/lint-5.1.log
---

# impl-5.1 · 版本号八处 lockstep 提升到 0.7.0

## 变更摘要

版本从 `0.6.0` → **`0.7.0`**，八处点位同值（含 `package-assets.spec.ts` 的两行断言）。先改测试断言取 RED，再改其余七处取 GREEN。**零源码行为改动**：`src/` 只动 `version.ts` 的版本字面量；README 正文描述与 `docs/limits` 正文未动。

| # | 点位 | 文件:行 | 旧值 → 新值 |
|---|---|---|---|
| 1 | 包清单 | `packages/dsh-session-notification/package.json:3` | `"version": "0.6.0"` → `"0.7.0"` |
| 2 | 版本常量 | `packages/dsh-session-notification/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.6.0')` → `'0.7.0'` |
| 3 | 版本测试断言 | `packages/dsh-session-notification/tests/version.spec.ts:27` | `toBe('0.6.0')` → `toBe('0.7.0')` |
| 4 | 资产测试 it 标题 | `packages/dsh-session-notification/tests/package-assets.spec.ts:25` | `it('package.json.version = 0.6.0'` → `0.7.0` |
| 5 | 资产测试 expect | `packages/dsh-session-notification/tests/package-assets.spec.ts:26` | `expect(pkg.version).toBe('0.6.0')` → `'0.7.0'` |
| 6 | 说明文档抬头 | `packages/dsh-session-notification/README.md:3` | `> 当前版本：**v0.6.0**` → `**v0.7.0**` |
| 7 | 说明文档 yaml 示例注释 | `packages/dsh-session-notification/README.md:125` | `# ~/.dsh/settings.yaml — dsh-session-notification v0.6.0` → `v0.7.0` |
| 8 | 限制文档抬头 | `docs/limits/session-notification.md:3` | `> 对应当前版本：**v0.6.0**` → `**v0.7.0**` |

**刻意未改**：`README.md:41` 的升级沿革段 `**v0.5.2 → v0.6.0**` 属历史记录；新增 `v0.6.0 → v0.7.0` 沿革是任务 5.2，不在本任务范围。

## 证据明细

### RED（先改 `tests/version.spec.ts:27`，实现仍旧 0.6.0）

```
$ pnpm -C packages/dsh-session-notification test > /tmp/red-5.1.log 2>&1; echo RC=$?
RC=1
 FAIL  tests/version.spec.ts > 插件元数据 · 版本 lockstep（V 系列） > 版本字面量回归（防误升/误降）
AssertionError: expected '0.6.0' to be '0.7.0' // Object.is equality
 Test Files  1 failed | 14 passed (15)
      Tests  1 failed | 202 passed (203)
```

失败点精确落在版本字面量回归用例上，其余 202 例未受扰动 —— 该断言确实是「八处同值」的唯一门禁。

### GREEN（改完其余七处后一次跑三门）

```
$ pnpm -C packages/dsh-session-notification typecheck > /tmp/tc-5.1.log 2>&1; echo TC_RC=$?
TC_RC=0
$ pnpm -C packages/dsh-session-notification test > /tmp/test-5.1.log 2>&1; echo TEST_RC=$?
TEST_RC=0
 Test Files  15 passed (15)
      Tests  203 passed (203)
$ node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-session-notification > /tmp/lint-5.1.log 2>&1; echo LINT_RC=$?
LINT_RC=0
Found 0 warnings and 0 errors.  (37 files, 108 rules)
```

### 版本号检索命中（可观察完成判据）

八处检索 `0.7.0` 命中 **8** 条，逐条对上前表：

```
packages/dsh-session-notification/package.json:3:  "version": "0.7.0",
packages/dsh-session-notification/src/version.ts:13:export const PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.7.0')
packages/dsh-session-notification/tests/version.spec.ts:27:    expect(PLUGIN_VERSION.version).toBe('0.7.0')
packages/dsh-session-notification/tests/package-assets.spec.ts:25:  it('package.json.version = 0.7.0', () => {
packages/dsh-session-notification/tests/package-assets.spec.ts:26:    expect(pkg.version).toBe('0.7.0')
packages/dsh-session-notification/README.md:3:> 当前版本：**v0.7.0**
packages/dsh-session-notification/README.md:125:# ~/.dsh/settings.yaml — dsh-session-notification v0.7.0
docs/limits/session-notification.md:3:> 对应当前版本：**v0.7.0**
```

旧值 `0.6.0` 残余命中 **1** 条，且在允许范围内（历史沿革段）：

```
packages/dsh-session-notification/README.md:41:> **v0.5.2 → v0.6.0**：配置面收窄（**breaking**）——…
```

检索范围限定为文本文件（`package.json` / `src/version.ts` / `tests/` / `README.md` / `docs/limits/session-notification.md`）；首次全目录 `grep` 会误命中 `dist/` 构建产物与 Map 文件中的二进制碎片，非版本点位。

## 验收对照

- **需求 7.3**（包清单、版本常量、说明文档抬头、限制文档抬头版本号一致）：八处同值 `0.7.0`，`version.spec.ts` 的 `assertVersionMatchesPackageJson` 与字面量回归双断言同时通过。
- **design.md §Modified Files 版本 lockstep 行**（第 169 行，明确「共八处」）：逐处对齐，无遗漏、无越界改动。
- **design.md Overview §版本升到 0.7.0**（第 17 行）：文档与实现不再有两套说法。
- **边界 `DocsAndVersion`**：只碰元数据与文档抬头，`src/**` 无行为改动。

## 环境

工作目录 `~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-e916763f`；未 `git commit`，未改 `tasks.md`。
