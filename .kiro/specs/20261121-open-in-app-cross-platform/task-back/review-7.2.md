---
VERDICT: APPROVED
TASK: 7.2
ROUND: 2
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 7.2
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm check:all` RC=0，9 项全绿；包内 `Test Files 31 passed (31)` / `Tests 634 passed (634)`）
  - TBD/TODO grep: CLEAN（`git diff -U0 | grep '^+'` 零命中）
  - Secrets grep: CLEAN（同上，凭据词零命中）
  - Static checks: PASS（`pnpm fmt:check` RC=0，569 files；typecheck 段 ok）
  - Boundary: WITHIN（`README.md` 单行 + 包 README + 6 文件 8 值 lockstep 点位）
  - Boundary audit: CLEAN
  - RED phase: VERIFIED（impl-7.2.md §一：只改 `src/version.ts:13` 时 3 条断言转红，`settings-card.spec.tsx:298/300` 文本断言确由 `PLUGIN_VERSION` 驱动）
- SUMMARY: 第 1 轮唯一 Important（图标端点写死 `image/png`）已就地改对且与 `icons.ts` 实现一致，格式化重排经逐行核验仅动表格内边距，全部门禁自跑为绿。

## 核查摘要

### 一、上一轮 Important 的落实（控制器本人整改）

**1）新行与 `src/routes/icons.ts:117-130` 的实际行为逐项对拍（自读源码，不采信回执）**

| README:98 断言 | 源码事实 | 判 |
|---|---|---|
| 「`image/png` 或 `image/svg+xml`」 | `icons.ts:124` `'content-type': icon.contentType`；`IconPayload.contentType` 类型即 `'image/png' \| 'image/svg+xml'`（`src/behaviors/core/icons.ts:70`），取值由 `contentTypeOf(bytes)` 按字节嗅探得出（同文件 `168`、`329-330`；`isSvg` 分支） | 一致 |
| 「取存储返回值」 | 媒体类型不写死、不由调用方指定，直接取 `iconStore.load(id)` 返回载荷里的 `contentType`（`icons.ts:115,124`）——即「取存储返回值」 | 一致 |
| 「`cache-control: private, max-age=86400`」 | `icons.ts:32` `ICON_CACHE = 'private, max-age=86400'`，仅 200 分支（`:126`）带上 | 一致 |
| 「不可得回裸 404」 | 三条 404 路径：名册外 id `:101-104`、未装 `:108-111`、载荷 null `:114-119`，均 `res.writeHead(404, NO_STORE); res.end()`（空 body、`no-store`） | 一致（「裸」= 空 body，成立） |

**2）与同文件 `:56` 的口径冲突已消除**：`:56` 讲「Linux 桌面启动项的 `Icon=` …… PNG / SVG 原样返回不转格式」，`:98` 讲端点按存储值回 `image/png` 或 `image/svg+xml`——两者是同一事实的「取图侧 / 回包侧」两种说法，不再互相矛盾。三文件内 `image/png`／`PNG`／`SVG` 的全部出现（`README.md:6,56,98`、`docs/limits/open-in-editor.md:34`）已无任何「只回 PNG」的残留口径。

**3）格式化重排未改坏其他行（逐行核）**

- 包 README `git diff` 13+/13-，其中表格 5 行（`:94-98`）：`:95` 分隔行随列宽加长、`:98` 为本次内容改动，其余三行（表头 `:94`、`:96`、`:97`）逐行「折叠多余空格后与原行逐字符相等」（`row94/96/97 IDENTICAL(after pad collapse)`）——**纯内边距**。
- 空白无关比对 `git diff -w --numstat` = `10 10`（13 对减去 3 对纯内边距），说明没有任何一行把内容改动伪装成格式化、也没有格式化吃掉内容。
- 表格 5 行 `awk -F'|'` 均为 4 字段（2 单元格），单元格内无裸 `|`；`pnpm fmt:check` RC=0 亦复核。
- 其余 8 对改动均为本票应有内容（版本头 2 处、摘要句、名册条、已装判定条、图标条、Qoder 条、使用第 2 条）。

### 二、独立核实项

1. **8 值 lockstep**：`package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、`README.md:3`、`README.md:122`、`tests/client/components/settings/settings-card.spec.tsx:298,300`、`docs/limits/open-in-editor.md:3` 全为 `0.12.0`（6 文件 8 值）；上述文件 `0.11.0` 零残留。
2. **旧口径六词**（`35 项`/`位置替代`/`各自成行`/`让位`/`只在 macOS 实现`/`点开必败`）三文件（根 `README.md`、包 `README.md`、`docs/limits/open-in-editor.md`）grep 零命中（RC=1）。
3. **根 README**：`git diff -- README.md` 仅本包行一行一改（`35 项`→`34 项` + 「三平台图标来源」），其余 8 包行、表头、表下说明未动。
4. **门禁（自跑）**：`pnpm check:all` RC=0，尾部 `ok` 九行 + `check:all 通过（9 项）`；`pnpm fmt:check` RC=0（`All matched files use the correct format.`）。日志 `/tmp/all72.log`、`/tmp/fmt72.log`。

### 三、需求对表（Requirements 8.5 / 8.6）

| 判据 | 结论 | 锚点 |
|---|---|---|
| 8.5 已装判定按新能力改写 | 满足 | `README.md:55` 三平台定位链、链内首命中、判定与启动同源 |
| 8.5 启动按新能力改写 | 满足 | `README.md:55` 尾句 + `:6` 摘要 |
| 8.5 图标按新能力改写 | 满足 | `README.md:56` 分平台取图；`:98` 回包口径 |
| 8.5 名册条终端族口径 = 「命令行组只列具体终端行、泛化「终端」行已退役」 | 满足 | `README.md:54` |
| 8.5 Qoder 条清旧落位口径 | 满足 | `README.md:54,58,68`；旧词 grep 零命中 |
| 8.6 6 文件 8 值同值 | 满足 | 见「二、1」 |

## FINDINGS

1. **FYI（非阻塞）** `README.md:98` 用「该编辑器**已装应用**的图标」统称图标来源，而 Linux 侧来源实际是桌面启动项的 `Icon=`、Windows 侧是可执行文件内嵌图标。语义上该端点确实只对「已装项」供图（`icons.ts:108` 未装即 404），且 `:56` 已分平台写清来源，故不构成误导，不改也可。
2. **FYI** 表格分隔行随最宽单元格重排属 `oxfmt` 行为（`fmt:check` 为权威），无需人工调列宽。

## REMEDIATION

无（APPROVED）。
