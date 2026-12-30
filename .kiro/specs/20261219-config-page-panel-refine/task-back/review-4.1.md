---
VERDICT: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: 自读 `task-back/impl-4.1.log` 全 156 行（build 段 L1-145：8 次 `build$`、8 次 `Build start`、16 次 `Build complete`、8 次 `build: Done`，0 条 `error|ELIFECYCLE|ERR_`；smoke 段 L147-156：[1/6]-[6/6] 全过，末行 `验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无`）、`task-back/impl-4.1.md`、`scripts/install/smoke.mjs:226-287`、`git show 25aec06 --stat`（1 文件 +2/−2）与 `-- scripts/base/install/shared.mjs` 全文 diff、`git status --porcelain`（仅 `?? …/impl-4.1.md`，HEAD=`25aec06`）、`git log --oneline 25aec06..HEAD`（空）、log mtime `2026-12-28 20:59:20` vs 提交 `20:57:10`、`git check-ignore` 确认 `.log` 命中 `.gitignore:12 *.log`、node 实测 `REPO_ROOT` == worktree 根且 `packages` 存在、`dsh --version` = `0.2.2-rc.5` vs `engines.dsh: >=0.2.2-rc.2 <0.3.0`；未重跑 `pnpm -r build` / `pnpm smoke`
---

## 机械检查

1. **验证证据（读证据，未重跑）**：`pnpm -r build` 段逐包完整、结构连续，无被裁剪迹象——每包 `tsc && tsdown` 均有 `build$` 起行、`Build start`、主/客户端两半区 `Build complete`、`Done` 收行（8×1 + 8×1 = 16 条 `Build complete` 对应 8 包双半区）；全段无非 pnpm 前缀的杂行。`pnpm smoke` 段 [1/6] 产物齐全 8 包、[2/6] 临时 profile、[3/6] 8 包链入、[4/6] roster 8/8、[5/6] `http://127.0.0.1:50109/?token=***` 且零未激活、[6/6] 根路径 303，收尾即格式末行。结论：构建 8/8 与冒烟六步全过属实。
2. **占位标记**：本任务唯一新增文件 `task-back/impl-4.1.md` grep `TBD|TODO|FIXME|HACK|XXX` = 0；无源码改动，故不涉及生产文件。
3. **密钥**：新增文件无凭据模式；log 内 token 已由 `smoke.mjs:234` 打码为 `token=***`。
4. **静态检查**：本任务无源码改动，无新增编译面；改为核对运行时前提——`dsh --version` 0.2.2-rc.5 落在 `engines.dsh` 区间内、`REPO_ROOT` 实测解析到 worktree 根（`packages` 目录存在），与 log 记录一致。
5. **边界**：`git status --porcelain` 仅一条未跟踪的 `impl-4.1.md`；无源码、无 `scripts/**`、无 `tasks.md` 改动，未提交（HEAD 停在 `25aec06`）。属 WITHIN。
6. **RED 阶段**：本任务为验证票，N/A。上一轮 RC=1 的机制解释成立：旧 `REPO_ROOT` 只退到 `scripts/`，`smoke.mjs:75/78` 取 `join(REPO_ROOT,'packages',…)` 必落空，[1/6] 即失败退 1。
7. **证据新鲜度**：log mtime `20:59:20` 晚于修复提交 `25aec06`（`20:57:10`）；`25aec06..HEAD` 为空、工作区无源码改动，故证据产生于当前代码状态之后，无「证据后又改动」。
8. **清理与隔离**：`smoke.mjs:259` `mkdtempSync(tmpdir())` 造临时 home、`:98/:150/:174` 以 `DSH_HOME` 注入子进程、`:272-274` `finally rmSync`；实测 `/tmp` 与 `/var/folders/*/*/T` 下已无 `dsh-smoke-1Ck3Wg`，仅余 12-25 的空残留 `dsh-smoke-nITht0`（非本轮）；端口 50109 无监听。清理属实。
9. **控制器越任务修复 `25aec06`**：`git show --stat` = 1 文件 2 行（`scripts/base/install/shared.mjs:31-32`，`'../..'` → `'../../..'`，JSDoc 同步）；该模块 `REPO_ROOT` 的消费方仅 `scripts/install/{smoke,install-local,uninstall-local}.mjs` 三个安装脚本，未越出「安装脚本定位仓库根」这一约定，无第二个退级常量同类错误。

## 判断检查

- **真实性**：证据是命令原始输出，非手写摘要；`验证证据：…｜ RC=0 ｜ 失败清单=无` 一行只在 `smoke.mjs:276` 成功路径打印，失败路径 `:279-287` 走 `process.exit(1)`，故该行不可伪造为「失败也照样出现」。
- **验收标准覆盖**：`tasks.md:159-165` 的可观察完成为「构建与启动冒烟 RC=0，日志与回执存在，无未激活或导入失败条目」。冒烟 RC 有脚本自带标记；构建 RC 无字面标记（见 F1），但由「8 包全部 `Done` + 零 error/ELIFECYCLE + 8 次 `build$` 齐备」可独立推出；日志与回执俱在；`did not activate|failed to import` 的实质保障是 `smoke.mjs:227-229` 对 stdout+stderr 合并流的 `DEGRADED` 扫描（命中即 `fail` 退 1），[5/6] 通过即等价于零降级。
- **requirements 一致性**：需求 5.1 / 5.2 / 5.3 是「既有保存 / 草稿 / 恢复默认、Open Design 重读、状态档位不变」，其行为级证据由 2.x / 3.x 包测试与 4.2 / 4.3 承担；本任务只提供构建与启动面证据，回执亦明确「不承载 4.2 的观感核对」，未越权宣称。
- **design 一致性**：design.md 未规定构建/冒烟步骤（见 F3），故不构成「静默替换 design 强制选项」；命令集来自任务卡，已逐字执行（含 `pnpm -r build`、`pnpm smoke`）。
- **边界审计**：`25aec06` 是控制器在用户批准下的独立修复，单独成提交、与 4.1 的实现面无交集；实现者未借「让冒烟通过」把修复夹带进自己的改动（其文件面为空），也未把 4.2 的观感核对提前做进本任务。未见隐藏耦合或跨界协作。
- **错误处理**：冒烟失败路径有显式 `fail`/`exit 1`，未静默吞错；临时目录在 `finally` 清理，异常路径亦不残留。

## FINDINGS

- **F1（Suggestion）构建段缺退出码与命令回显**：`task-back/impl-4.1.log` 的 build 段（L1-145）没有 `$ pnpm -r build` 回显行，也没有 `RC=$?` 收尾；命令之间以人工插入的 `===== pnpm smoke =====`（L147）拼接。`impl-4.1.md:21` 的 `BUILD_RC=0` 因此没有字面出处，下游只能从「8 包 `Done` + 零 `ELIFECYCLE`」反推。反推结论可靠（pnpm 递归构建遇错即中断并打印 `ERR_PNPM`/`ELIFECYCLE`，且本仓恰有 8 个带 `build` 脚本的包，全部走到 `Done`），故不构成阻断。
- **F2（Suggestion）「grep 0 命中」在结构上恒真**：`impl-4.1.md:13` 以「对 `impl-4.1.log` 全文 grep `did not activate|failed to import` 命中 0」作为降级证据。但 boot 子进程的原始输出并未落盘（log 里只有脚本自打的六步摘要），该 grep 无论如何都是 0，本身不承载判据；真正的判据是 `smoke.mjs:226-234` 的 `assertBoot` 与 RC=0。表述宜改为「assertBoot 内部断言通过 + RC=0」，或把 boot 原始输出一并落盘。
- **F3（FYI）DESIGN_CHECKED 归属失准**：`impl-4.1.md:37` 称「构建与启动冒烟作为特性级运行面证据（design.md Testing Strategy 口径）」，但 design.md:382-404 的三节只列单测、集成、E2E/UI 与性能，没有构建或冒烟步骤。命令集实际来自 `tasks.md:160`。不影响结论，只影响溯源表述。
- **F4（FYI）越任务修复无回归护栏**：`25aec06` 修正的是一处真实缺陷（旧路径使 `smoke` / `install:local` / `uninstall:local` 同时指向 `scripts/`），但 `pnpm smoke` 不在 `check:all` 的 9 项门禁内，`shared.mjs` 也没有对 `REPO_ROOT` 深度的自检，同类「脚本搬家但退级未改」的回归无机制拦截。建议后续把冒烟纳入门禁或在共享模块加断言性自检，不属本任务整改项。
- **F5（FYI）「未触碰真实 `~/.dsh`」只能推证**：该结论由 `smoke.mjs` 的临时 `DSH_HOME` 注入（`:98/:150/:174`）与临时目录消失推出；直接查看 `~/.dsh` 目录被宿主凭据守卫拒绝，未重试，故未做实测核对。脚本层面无任何写真实 home 的路径。

## REMEDIATION

无阻断项。可选改进（非接受前提）：下一份 log 把 `$ pnpm -r build` 回显与 `RC=$?` 一并落盘；降级证据改按 F2 的表述，避免下游把「log 里 grep 不到」当成人证。

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.1
- MECHANICAL_RESULTS:
  - Tests: PASS（读 `task-back/impl-4.1.log`：build 段 8 包全 `Done`、0 error；smoke 六步全过、末行 RC=0。未重跑构建与冒烟）
  - TBD/TODO grep: CLEAN（新增 `impl-4.1.md` 0 命中；无源码改动）
  - Secrets grep: CLEAN（token 已由脚本打码为 `***`）
  - Static checks: PASS（`REPO_ROOT` 实测 == worktree 根；`dsh 0.2.2-rc.5` 在 `engines.dsh` 区间内）
  - Boundary: WITHIN（无源码 / `scripts/**` / `tasks.md` 改动；HEAD `25aec06`；未提交）
  - Boundary audit: CLEAN（`25aec06` 为控制器越任务的独立修复，1 文件 2 行、消费方仅三个安装脚本；实现者文件面为空，无夹带）
  - RED phase: N/A（验证票；上一轮 RC=1 的机制已由 `smoke.mjs:75/78` + 旧 `REPO_ROOT` 解释）
- FINDINGS: F1 构建段缺 RC 与命令回显（Suggestion，结论仍可反推）；F2「grep 0」判据恒真、真正保障是 `assertBoot`（Suggestion）；F3 design 归属失准（FYI）；F4 修复无回归护栏（FYI）；F5 `~/.dsh` 仅能推证（FYI）
- REMEDIATION: 无阻断项
- SUMMARY: 构建 8/8 与冒烟六步全过、RC=0、零降级、临时 profile 已清理，证据新鲜（晚于 `25aec06` 且其后无源码改动）且未越界，任务 4.1 通过。
