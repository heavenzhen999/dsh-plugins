---
STATUS: READY_FOR_REVIEW
TASK: 1
RC: 0
EVIDENCE: task-back/host-decl.md
---

## 变更摘要

- 第五节重做：字号档位集合改测宿主**字号 token 族** `ui-theme/src/styles/gradient-shadow-text.css` 的 `--dsw-font-*-font-size`（30 条声明），定档为配置页六档 `12 / 13 / 14 / 16 / 20 / 24`，逐档指到 token 名与声明行（24→189、20→196、16→203/210/217、14→224/231、13→238/245、12→252/259）。
- 正文 13 改指 `--dsw-font-xs-13-font-size`（`gradient-shadow-text.css:238`），不再用组件包 `font-size: 13px` 字面量承担档位证据。
- 被排除取值单列（`5.2` 各给出处）：`11`（宿主 `--dsw-font-xxxs-11` 266 / 273，`brief.md` 第 10 条不收）、`12.5`（`.crumb`：`DiscoverSection.module.css:242/252`、`PluginManagerPage.module.css:1437/1446`，宿主全量 11 处）、`10`（`Menu.module.css:159` 字面量，token 族无此档）。
- `5.3` 单列 13 条非静态声明（markdown `calc`/`var` 族），`5.4` 把 `ui-primitives` 的 48 处 `font-size` 分布降级为分布参考，删掉「档位位数 = 6（10/11/…）」与把 13 计入档位数的旧行。
- 第八节自检表按 `tasks.md:24` 三条停止判据重写（六档缺档 / 某档无声明 / 不含 13），圆角行仍为六档。
- 非阻断项 1：`host-decl.md` 6.2 的四个 `--dsl-*` 别名补上使用行（`WebBlock:8`、`TerminalBlock:22`、`SearchBlock:9`、`markdown/CodeBlock:17`），定义行与使用行并列。
- 非阻断项 2：本回执原「无 `tasks.md` 改动」一句改写为「spec 六文件的改动来自裁决，非本票所改」。
- 第九节补宿主 token 族枚举命令，五条命令均已实跑，正文每个数字都能对应到命令输出。
- 只改 `task-back/host-decl.md` 与本回执（`task-back/impl-1.log` 追加重测输出，`*.log` 不入库）；spec 六文件、`packages/**`、`docs/**`、`scripts/**` 零改动。

## 证据明细

- 证据本体：`task-back/host-decl.md`（九节；首行结论为字号六档 `12/13/14/16/20/24` + 圆角六档）。
- 命令 1（第九节第 1 条，宿主字号 token 族）：`rg -n -- '--dsw-font-[a-z0-9-]+-font-size:' "$TOK" | wc -l` → **30**；px 常量 `rg -c -- '--dsw-font-[a-z0-9-]+-font-size:\s*[0-9.]+px'` → **17**（其中刻度族 13 条：189–273）；非静态 `rg -c -- '…:\s*(calc|var)'` → **13**；17+13=30 相符。
- 命令 2（第 2 条，`ui-primitives` 字号分布）：`rg -o --no-filename -g '*.css' 'font-size:\s*[^;]+' "$PKG/lib" | sed 's/font-size:\s*//' | sort | uniq -c | sort -rn` → **11 行输出**、48 处声明（12px 14 / 14px 10 / 13px 8 / 11px 8 / 16px 1 / 10px 1 / 非静态 6）。
- 命令 3（第 3 条，宿主圆角档位）：`rg -n -- '--dsw-radius-[a-z]+:' …/base.css` → **6 行**（18–23：4/8/12/16/20/28），`rg -c` → **6**。
- 命令 4（第 4 条，包内圆角分布）：`rg -o --no-filename -g '*.css' 'border-radius:\s*[^;]+' "$PKG/lib" | …` → **13 行**、51 处（token 37 + 非 token 14）。
- 命令 5（第 5 条，12.5px 与 `.crumb`）：宿主 `packages/client` 全量 `font-size: 12.5px` → **11 处**；`DiscoverSection.module.css` 242 行 `.crumb {` / 252 行 `font-size: 12.5px`；`PluginManagerPage.module.css` 1437 行 `.crumb {` / 1446 行 `font-size: 12.5px`。
- 统计变量：`PKG` = 已安装 `@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 realpath；`HOST` = `~/Workspaces/deepseek-harness`；`TOK` = `$HOST/packages/client/ui-theme/src/styles/gradient-shadow-text.css`。
- 命令原始输出：`task-back/impl-1.log`（378 行，末段「第 3 轮重测」含 token 族全量、px 常量、非静态与 12.5px 明细）。
- 判据自检（七条全过）：两文件存在（145 / 53 行）、六档齐全且逐档有声明、含正文 13、圆角六档全量并入、档位集合与分布分节。本票无门禁可跑（取证类），未运行测试套件。
- 工作区：`git status --porcelain` 中 `brief.md / design.md / requirements.md / spec.json / tasks.md / ui-design.md` 六处改动来自控制器与用户的裁决，**非本票所改**；本票产出仅 `task-back/` 下三件（`*.log` 不入库）。
