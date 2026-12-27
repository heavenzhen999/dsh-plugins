---
STATUS: DONE
TASK: 2.2
VERDICT: APPROVED
EVIDENCE: task-back/review-2.2.md
---

## 变更摘要

- 核实 `git diff` 中 2.2 增量仅位于 `scripts/check-repo.mjs` 的 `tests` 段及其 `src-scan` 导入调用点（`allowedTopDirs` 保留、补入 `srcPositionOf`、移除 `actualTopDirs` 引用）；其余 4 个已跟踪文件改动属 2.1 切片 A 已评审内容，`.kiro/steering/roadmap.md` 属任务前既有改动；无新增 helper/测试文件、无 docs/packages/limits/plans/tasks 改动、无提交、无夹具残留。
- `TEST-1`：顶层允许集改为 `[...allowedTopDirs(pkg), 'stubs']`（插件 `node / client / shared / stubs`，共享库 `node / client / stubs`），根 `tests/` 文件继续留根；新增 `checkTestMirrorDirs` 对非 `stubs`、非根文件校验相对父路径在 `src/` 存在同名目录，违规报 `R-1-CM-TEST-1` 且顶层非法时 `continue` 不叠报归属。
- `TEST-3`：保留替身表解析与零条「判定无法执行」、包 `vitest.config.ts` 声明键命中表、`tests/stubs/<file>.ts` 存在、跨包 stubs import 禁令；明确删除 `stubNameDerivedFrom` / `checkStubNames` / `PLATFORM_SCOPE`，表为名与文件的唯一真源。
- `TEST-7` / `TEST-8`：`specFaces` 改消费 `resolveImporterTarget` + `srcPositionOf`，插件 Node 计 `host/<面>`、共享库 Node 统一计 `node`、client 计 `client/<类别>` / `client`；单面、多面共同祖先、镜像下沉与留根（0 或 ≥2 面合法、1 面违规）数值口径保留，根非 spec 辅助文件不再误入留根判据。
- `tests/stubs/**` 的 fake、装配助手、替身自检 spec 不参与镜像与归属判据，与 spec 同目录的 helper 仅受父目录镜像约束可通过；错误路径与条款编号齐全，无静默吞错或弱化既有判据。

## 证据明细

- 规格对照：`requirements.md` 3.1–3.6、6.1；`design.md` ClauseBaseline（247–249）、LayoutModel（257–297）、RepositoryChecks TEST-1/3/7/8（322–324）、Error Handling（348–354）、Testing Strategy（356–373）、实施切片与提交原子性（155–160）；`tasks.md` 20–25 行及 2.3 边界。
- 代码核查：`scripts/check-repo.mjs` 4738–5175 行（tests 段终态）；`scripts/lib/src-scan.mjs` `allowedTopDirs` / `srcPositionOf` / `resolveImporterTarget`；`scripts/lib/repo.mjs` `listPackages` / `testFiles`；对比 `/tmp/review-2.2-head.mjs`（HEAD tests 段）确认仅删除派生命名断言并新增镜像判据与面键切换。
- 独立命令：`node --check scripts/check-repo.mjs` RC=0；`git diff --check -- scripts/check-repo.mjs` RC=0；oxlint RC=0；oxfmt --check RC=0；`node scripts/check-repo.mjs tests` RC=1 共 113 处全部为旧 `tests/<旧面>` 顶层 `R-1-CM-TEST-1`（预期迁移边界，无 TEST-3/TEST-7/TEST-8 意外命中），输出见 `/tmp/review-2.2-tests.log`。
- 占位/密钥扫描：改动行无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` 与密钥模式；`stubNameDerivedFrom` / `checkStubNames` / `PLATFORM_SCOPE` 在脚本面零残留，`actualTopDirs` 引用已清除。
- 实现者证据核对：`task-back/impl-2.2.md` 与 `task-back/impl-2.2.log` 的 RED（旧脚本新布局夹具两项旧误报、深层/错面/共享库根探针未命中）与 GREEN（正例 RC=0；旧顶层/镜像缺失/深层/错面/多面错位/根单面/共享库根单面/替身缺文件/未登记替身/跨包 stubs/空替身表逐项命中预期条款）与当前 diff 行为一致；整仓 277 处读数含 113 处旧 tests 顶层布局，与独立复跑一致，无需弱化判据。
- 非阻塞备注：深层无镜像目录的 spec（如 `tests/host/behaviors/sub/x.spec.ts`）会同时命中 `R-1-CM-TEST-1`（父目录无镜像）与 `R-1-CM-TEST-7`（镜像下沉路径不存在）；两条判据各自条件均真实成立，属设计口径交叠，不影响结论。
