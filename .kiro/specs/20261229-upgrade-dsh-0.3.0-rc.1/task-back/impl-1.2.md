# 任务 1.2 实现回执：修正冒烟脚本的仓库根定位与宿主基线提示

- 任务：1.2 修正冒烟脚本的仓库根定位与宿主基线提示
- 边界：VerificationHarness
- 需求：requirements.md 5.4；design.md「File Structure Plan」「Verification / VerificationHarness」
- 状态：完成（完整冒烟验证留任务 6.2）

## 变更

唯一改动文件：`scripts/base/install/shared.mjs`（2 处常量，均在文件头部常量区）

1. `REPO_ROOT`：`resolve(dirname(fileURLToPath(import.meta.url)), '../..')` → `'../../..'`；
   注释由「仓库根（scripts/base/ 的上两级）」改为「仓库根（本文件的上三级）」。
   本文件位于 `scripts/base/install/`，上三级才是仓库根；旧值落到了 `<仓库>/scripts`。
2. `DSH_ENGINES`：`'>=0.1.5-rc.1'` → `'>=0.3.0-rc.1 <0.4.0'`；
   注释「版本下界」改为「兼容区间」（新值已是区间而非单一下界）。
   `PACKAGES_DIR`、`discoverPlugins`、`ensureDshCli` 的提示文本自动随该常量生效，无需另改。

未改：依赖/锁文件、`.nvmrc`、README、`tasks.md`、其它生产源码；未创建 git 提交。

## RED：改前复现（原始错误输出，已落盘 impl-1.2.log）

验证脚本（临时件 `/tmp/verify-1-2.mjs`，不落仓库）：以绝对路径 import `shared.mjs`，
打印 `REPO_ROOT` / `PACKAGES_DIR` / `DSH_ENGINES`，并统计 `PACKAGES_DIR` 下含
`package.json` 的子目录数，`REPO_ROOT/package.json` 存在且子目录数为 9 判 PASS。

改前（仓库根与脚本所在目录两个 cwd，结果相同）：

```
REPO_ROOT    = <worktree>/scripts
PACKAGES_DIR = <worktree>/scripts/packages
DSH_ENGINES  = >=0.1.5-rc.1
repo root package.json exists = false
package dirs (with package.json) = 0:
RESOLVE-CHECK: FAIL
RC=1（两个 cwd 均为 1）
```

## GREEN：改后验证（原始输出见 impl-1.2.log）

1. 解析检查，`cwd=<worktree>` 与 `cwd=<worktree>/scripts/base/install` 两处：

```
REPO_ROOT    = <worktree>
PACKAGES_DIR = <worktree>/packages
DSH_ENGINES  = >=0.3.0-rc.1 <0.4.0
repo root package.json exists = true
package dirs (with package.json) = 9: dsh-cost-panel, dsh-figma-mcp, dsh-git-worktree,
  dsh-open-design-mcp, dsh-open-in-editor, dsh-plugin-shared, dsh-prompt-hub,
  dsh-session-notification, dsh-ui-plus
RESOLVE-CHECK: PASS
RC=0 / RC(script-dir)=0
```

2. `discoverPlugins()` 真跑（两处 cwd）：`plugins=8`，条目为 8 个插件包目录；
   `dsh-plugin-shared` 无 `dsh.bundle` 字段，按 `discoverPlugins` 判据属共享库，不计入插件条目（与 design 一致），
   故「9 个包目录」由上面的枚举检查覆盖。
3. 旧宿主下限提示：`grep -rn "0[.]1[.]5[.]-rc\|0[.]1[.]5-rc" scripts --include=*.mjs` → 无匹配（RC=1），
   `scripts/base/install/shared.mjs` 与 `scripts/install/*.mjs` 均无旧下限残留。
4. `node --check scripts/base/install/shared.mjs` → RC=0。
5. `npx --no-install oxfmt --check scripts/base/install/shared.mjs` → 「All matched files use the correct format」，RC=0。
6. `node scripts/check/r-host/index.mjs` → RC=0（check:host 通过，扫描 6 项）。
7. `node scripts/check/r-repo/index.mjs` → RC=0（check:repo 通过，扫描 6 项）。
8. `git status --short` → 仅 ` M scripts/base/install/shared.mjs`（另有本 spec 的 task-back 产物未跟踪/未提交）。

## 备注 / 关注点

- Node 版本：命令统一在 `nvm use 24.22.3` 下执行（默认 shell 会按 `.nvmrc` 落到 24.22.2，需显式切换）。
- 未跑 `pnpm smoke` 与全量门禁：按任务约定留任务 6.2 / 6.1；本次只做解析级检查。
- `dshHomeExamples()` 与文件头 JSDoc 里的「仓库根」语义未变，无需随本次改动调整。
- 临时验证脚本放在 `/tmp`，未污染仓库工作区；证据全文见 `task-back/impl-1.2.log`。
