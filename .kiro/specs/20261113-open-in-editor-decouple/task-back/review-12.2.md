---
STATUS: APPROVED
TASK: 12.2
RC: 0
EVIDENCE: task-back/review-12.2.log
---

## 评审摘要

- VERDICT: APPROVED。判定与启动同源（`resolveTarget` → `spawnCommandOf`）真实落地，两坑处置正确。
- 边界：`editors.ts` 属 `EditorRuntime_`；另两个路由测试文件只加 `platform: 'linux'`。实测反证必要：去掉该行后 4 条用例变红（`/tmp/exp-12.2.log`，`EXP_RC=1`），故属必要连带而非越界。
- 坑 1：`finder` / `terminal` 仍走 `open -a <AppName> {path}` 模板（X2 断言 launched 的 command=解析后的 `open`、args 为模板展开），探测侧给包内可执行供图标反查。
- 坑 2：`candidates` 未被 macOS 分支消费为「已装判定」；仅用于未声明安装源的行与包装命令解析。
- 错误分类：4 个错误码（`entry-not-found` / `command-not-found` / `launch-failed` / `spawn-failed`）与 detail 形状逐条对照 diff 无新增、无改名；SSH 先于判定（X5 断言 existsChecks=[]、probes=[]）。
- 需求 1.1「同集」：本机实测（`/tmp/setdiff.mjs`）旧集合 `finder,vscode,xcode,ghostty,terminal`，新集合仅少 `xcode`，差异恰好一项，与票面承认的修正一致。
- 测试质量：新增 M/X 组与路由三条用例均走真实 `appSourceOf` / `resolveTarget`，只在 OS 边界（`exists` / `developerDirectory` / `platform` / `resolveExecutable`）注入；RED 证据 13 failed | 39 passed，13 条 FAIL 全落在新增组。

## 证据明细

- 全量测试：`pnpm -C packages/dsh-open-in-editor test` → `RC=0`，`Tests 446 passed (446)`，`Test Files 25 passed (25)`；日志 `task-back/review-12.2.log`（本次自跑，先前 `task-back/verify-full.md` 为 11-19 旧证据，已失效）。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → `TC_RC=0`；日志 `task-back/review-12.2-typecheck.log`。
- 占位标记 / 密钥：5 个改动文件 `rg 'TBD|TODO|FIXME|HACK|XXX'` 0 命中；diff 内无密钥模式。
- 边界反证实验：`tests/routes/index.spec.ts` 与 `tests/routes/open-editor.spec.ts` 的 `platform: 'linux'` 注释掉后跑两文件 → `RC=1`、`4 failed | 33 passed`，失败项为「35 项逐项过校验」「探测不缓存」「解析 null → 空表 fail-open」「打开路由可达」；已原样还原（`git diff --stat` 回到 406+/24-）。
- 边界与门禁：改动 5 文件，无新增路径（`dsh(max-path-depth)` 不涉）、无新增 client 目录（`CLIENT_TABLE_DIRS` 不涉）。
- 集合对照脚本 `/tmp/setdiff.mjs`：读真实 `EDITOR_SPECS` + PATH 解析 + `xcode-select -p`（`/Library/Developer/CommandLineTools`），`oldOnly=['xcode']`、`newOnly=[]`。
- RED 证据：`/tmp/red-12.2.log` 存在，`Test Files 2 failed`、`Tests 13 failed | 39 passed (52)`、13 条 `FAIL` 行，与实现者自述数字一致。
- 发现（非阻塞）：
  - Suggestion：`systemDeveloperDirectory` 用 `execFileSync`（`editors.ts:113`，timeout 3s）在 `detect()` 的请求路径上同步阻塞事件循环。常态 ~15ms、无 `xcode-select` 时快速 ENOENT，但查询挂死时整宿主卡 3s；`appSourceOf` 已在 async 链内，异步化成本低，建议 12.3 收口时评估。
  - FYI：`detail.tried` 在 darwin 未命中时由「候选序列」变为「声明的 bundle / 开发者目录」，码与形状不变；client 只按 `code` 映射文案、无 `tried` 消费方（`rg tried src` 仅命中 runtime）。
  - FYI：「本机已装集合差异只有 Xcode」是宿主相关事实，无法写成确定性单测；结构性等价保障由 M1（darwin 空盘 = 未声明安装源的行集）与 M7（未声明行退回解析）承担。
  - FYI：应用装在非标准路径（如 `~/Applications/<X>.app`）而命令行可用的行，新口径下不再出现——属需求 1.2 的预期，名册只声明标准 bundle 路径。
  - FYI：实现者回执落在工作区根 `task-back/impl-12.2.md`，与既有的 `{spec}/task-back/` 约定不一致，提交前需归位（否则根目录多一个未跟踪目录）。
