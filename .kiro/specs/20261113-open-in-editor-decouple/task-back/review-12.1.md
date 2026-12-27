---
STATUS: DONE
TASK: 12.1
RC: 0
EVIDENCE: task-back/review-12.1.md
---

## 评审摘要
- VERDICT: APPROVED。票面四条要求逐条核实：29 项声明安装源（28 `macApp` + 1 `macDeveloper`）、29 项均带 `macExecutable`、6 项仅 Windows/Linux 不声明；`candidates` / `args` 零改动（diff 中移除行全为注释）；35 项 id 集与 HEAD 逐项相同、`qoder` 末位未动。
- 机械面全绿：全量测试 430/430（落盘证据产生时刻晚于最后一次代码改动，判为新鲜）、typecheck RC=0、oxlint 0/0、无 TBD/TODO、无密钥、边界 WITHIN（仅 `editor-catalog.ts` + 其单测 + task-back）。
- 测试具突变敏感性：删 `macApp`→第 2 条红、删 `macExecutable`→第 3 条红、`macDeveloper` 移位→第 4 条红；第 1 条为形状断言（空数组时空转），但与第 2 条的存证组合覆盖完整。
- CONCERNS 判非阻断：`finder` / `terminal` 保留 `open -a` 参数模板是票面「保留既有的可执行名候选与参数模板不动」的直接结果，与需求 1.4（本票只提供取图标所需的 bundle 路径，design.md:773 明确要求 Finder / 终端取真图标）不矛盾，也不违反 design.md:405-413 的 `EditorSpec` 契约形状。
- 但该形态在 design.md:442「命中 `macApp` 时启动路径直接取 `<bundle>/<macExecutable>`」字面落地时会打穿这两行（Finder/Terminal 二进制不按 argv 打开目录），与需求 2.1 冲突——已登记为 12.2 的阻断检查项，非本票缺陷。
- 已在本机核实 `Contents/MacOS/Finder`、`Contents/MacOS/Terminal` 实际存在；Qoder 未安装，其 shim 路径无法核实。

## 证据明细
- 改动面：`git status --porcelain -uall` → 2 改 + 1 新增（`task-back/impl-12.1.md`）。
- 移除行审计：`git diff -U0 | grep '^-'` → 3 行，全为注释（模块头 1 行、xcode 行注释 2 行）；无 `candidates` / `args` / `id` / `EDITOR_SPECS` 结构行被删。
- 行级覆盖核对（node 解析 `EDITOR_SPEC_LIST`）：rows=35、dup=0、`no-source` = explorer,filemanager,windowsterminal,gitbash,gnometerminal,konsole、`source-without-exe` = none、`exe-without-source` = none。
- id 键集：`diff <(git show HEAD:file) <(worktree)` → IDS_IDENTICAL。
- 验证证据：`task-back/impl-12.1.log`（25 files / 430 tests 全通过，Start at 17:30:22）；源文件 mtime 17:30:19、测试文件 17:30:00 → 证据晚于改动，按 kiro-heaven-custom「新鲜」判据有效，未重跑全量。
- 静态检查（本次自跑一次，落 `/tmp/rv12.1-static.log`）：`pnpm -C packages/dsh-open-in-editor typecheck` + `oxlint --deny-warnings` 两文件 → RC=0，「Found 0 warnings and 0 errors」。
- RED：`impl-12.1.md` 记 RC=1、`Tests 2 failed | 428 passed`，失败项为「除仅 Windows / Linux 行外每项都声明了安装源」与「`macDeveloper` 只出现在 xcode」；形状类两条在无数据时空转，属数据形状断言的正常形态。
- 设计一致性：`EditorSpec` 三字段名、类型与注释与 design.md:405-413 逐字一致；零 IO（未新增 import、无 `fs`）。
- 后续票的阻断检查项（供 12.2）：包装型行 `finder` / `terminal` 若在 12.2 按 design.md:442 取 `<bundle>/<macExecutable>`，`['-a','Finder', PATH]` / `['-a','Terminal', PATH]` 不会被消费，等价于需求 2.1 失效；处置为「12.2 对这两行保留 `open -a` 包装解析」或「控制器修订 design.md:442 增加包装行例外」。
