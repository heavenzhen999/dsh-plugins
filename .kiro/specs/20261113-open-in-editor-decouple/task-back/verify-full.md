---
STATUS: DONE
TASK: 10.2
RC: 0
EVIDENCE: task-back/verify-full.md
---

# 验证证据（feature 级，本 feature 全生命周期共用此一份）

RC=0 ｜ 失败清单=（无） ｜ 证据产生于当前代码状态最后一次改动之后

## 1. 包内测试（串行跑一次）

```
cd packages/dsh-open-in-editor && npx vitest run --maxWorkers=1
RC=0
Test Files  25 passed (25)
     Tests  426 passed (426)
```

## 2. 仓库门禁全量（`pnpm check:all`，9 段）

```
ok   lint
ok   fmt:check
ok   check:repo
ok   check:standards
ok   check:gate
ok   check:git
ok   typecheck
ok   test
ok   build

check:all 通过（9 项）  RC=0
```

## 3. 跨包（`dsh-git-worktree`，9.3 的删除对象所在包）

```
pnpm -C packages/dsh-git-worktree test     RC=0   901 passed (901)
pnpm -C packages/dsh-git-worktree typecheck RC=0   0 error
```

## 4. 孤儿与悬空引用核查

- `pnpm -C packages/dsh-open-in-editor typecheck`：0 错，无 `TS2307`（无测试文件指向已删除模块）。
- `grep -rn '/api/dsh-open-in-editor/run\|OPEN_IN_EDITOR_API.run' packages/**/*.ts(x)`：源码面零命中。
- 版本 lockstep 实测：6 文件 8 值同值 `0.11.0`。

## 5. 复跑判据

本文件记录的 RC 可按上列命令逐条复跑，退出码一致。11.1 / 11.2 / 11.3 与本文件读同一份证据，不各自重跑。
