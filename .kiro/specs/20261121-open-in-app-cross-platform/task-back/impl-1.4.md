---
STATUS: DONE
TASK: 1.4
RC: 0
EVIDENCE: task-back/impl-1.4.md
---

## 变更摘要

- 名册 28 行新增 `linux` 链（34 项基数不变）：`desktop`（桌面启动项）在前、`cli`（命令名）兜底；`intellij` 在两者之间多一环 `scan`（design.md:383 点名的 Linux 代表行）。
- 系统打开器行 `filemanager` 只有一环命令名 `[{ kind: 'cli', name: 'xdg-open' }]`（design.md:387、448）；`kitty` 同形（design.md:387 的 `cli` 代表行，无桌面启动项）。
- 不声明 `linux` 的 6 行＝macOS 专属（`finder` / `xcode` / `iterm`）＋ Windows 专属（`explorer` / `windowsterminal` / `gitbash`），沿用 1.3 立下的「只在有发行版的行上声明链」口径。
- 单测新增 7 条：声明集合逐项相等（28）、非 Linux 行不声明、链序单调（桌面启动项先于命令名）、代表行（`desktop`→`ghostty`／`scan`→`intellij`／`cli`→`kitty`）、kind 全覆盖且不混平台、`filemanager` 精确等值、`desktopId`/命令名形态。
- 仅改两个文件（名册源码 + 名册单测）；未动 `args` 白名单、未动运行时/路由/客户端、未动 tasks.md/design.md、未建提交。

## 证据明细

### 命令 + RC + 失败条数（原始输出全文见 `task-back/impl-1.4.log`）

| 阶段 | 命令 | RC | 结果 |
|---|---|---|---|
| RED | `CI=true npx vitest run tests/shared/editor-catalog.spec.ts --maxWorkers=1` | 1 | 5 failed / 41 passed（新用例恰 5 红，原因＝零 `linux` 链） |
| GREEN | 同上（填链后） | 0 | 46 passed |
| RED（可证伪） | 同上（临时置换 `ghostty` 链的两项顺序） | 1 | 2 failed / 44 passed |
| GREEN（还原） | 同上 | 0 | 46 passed |
| GREEN（格式化后） | `npx oxfmt <2 files>` 后同上 | 0 | 46 passed |
| 包级测试（中间态） | `pnpm test --maxWorkers=1` | 1 | 67 failed / 465 passed（＝既定基线 67） |
| 类型检查（中间态） | `pnpm typecheck` | 2 | 26 条 `error TS`（＝既定基线 26） |
| 格式门禁 | `pnpm fmt:check` | 0 | 564 files 全部合规 |

### RED 摘录（未声明任何 `linux` 链）

```
× 每条 Linux 行都声明了非空 linux 链，且声明集合与名册顺序逐项相等
× 链序：桌面启动项在前、命令名兜底
× design.md 点名的 Linux 代表行真用上对应 kind
× 每个被用于 Linux 的定位器种类都有代表行，且不混入 macOS / Windows 专用种类
× 系统打开器行（文件管理器）用命令名定位
Tests  5 failed | 41 passed (46)
```

（「macOS / Windows 专属行不声明 linux 链」「desktopId / 命令名形态」两条在 RED 阶段即绿——前者断言的是「缺省」，必须由 GREEN 侧的声明断言兜住；后者遍历不到任何环。）

### 可证伪性证据（能证伪的顺序断言必须给置换红证据）

`ghostty` 的 `linux` 链临时写成 `[{ cli: 'ghostty' }, { desktop: 'com.mitchellh.ghostty.desktop' }]`（仅调换两项）：

```
× 链序：桌面启动项在前、命令名兜底
× design.md 点名的 Linux 代表行真用上对应 kind
Tests  2 failed | 44 passed (46)
```

还原后 46 全绿。故「桌面启动项先于命令名」不是恒真断言：数组序就是优先级本身。

### 逐条验收标准核实

| 验收标准（tasks.md:27-28） | 落点 | 证据 |
|---|---|---|
| 逐项声明 Linux 链：桌面启动项优先、命令名兜底 | `editor-catalog.ts` 28 行 `linux:` 链，除 `kitty` / `filemanager` 两行外均 `[desktop, (scan,) cli]` | 「每条 Linux 行都声明了非空 linux 链…」＋「链序…」两条用例；置换即红 |
| 系统打开器行（文件管理器）用命令名 | `filemanager: [{ kind: 'cli', name: 'xdg-open' }]` | 「系统打开器行（文件管理器）用命令名定位」用例（精确等值） |
| 每项 Linux 链非空 | 声明集合 28 项逐项 `length > 0` | 「每条 Linux 行都声明了非空 linux 链…」用例 |

需求 2.1：`desktop` 定位器 + `desktopId` 是 Linux 行链首（`ghostty` 精确等值 `['desktop','cli']`），并断言 `desktopId` 形态即 `*.desktop` 文件 id（无路径分隔符）。
需求 2.3：每行链末恒 `cli`（命令名兜底），多环链计数 > 20 保证顺序断言非空洞。
需求 2.4：不声明链的 6 行＝该平台无发行版；链恒落空即不出行（结构上等价，无需额外交付）。

### 设计核对（design.md:303-395）

- kind 表 8 行逐一对上（本票相关 4 行）：`desktop` = `ghostty`(linux) ✓、`scan` = `intellij`(linux) ✓、`cli` = `kitty`(linux) ✓ 与 `filemanager`(linux) ✓——断言见「design.md 点名的 Linux 代表行真用上对应 kind」。
- 「每 kind 至少被一行使用」：Linux 侧 `desktop` / `scan` / `cli` 三种各有代表行，且不混入 `app` / `xcode` / `app-paths` / `install-record` / `file`（「不混入 macOS / Windows 专用种类」用例双向核）。
- 名册基数恒 34：`EDITOR_ORDER` 未改，既有「名册恒为 34 项」用例仍绿。
- 多候选 `cli` 串联（design.md:387）本票未需要（每行单候选名即够），不擅自扩链。

### 代码路径清单

- `packages/dsh-open-in-editor/src/shared/editor-catalog.ts`：28 行新增 `linux` 链；文件内注释「`linux` 链由 1.4 落定」与「6 行不声明 `linux`」口径就地改写（不另加补丁段）。
- `packages/dsh-open-in-editor/tests/shared/editor-catalog.spec.ts`：新增 `LINUX_KIND_RANK` / `LINUX_KINDS` / `NON_LINUX_IDS` / `EXPECTED_LINUX_IDS` / `LINUX_KIND_REPRESENTATIVES` / `linuxChainOf` 与 7 条用例；文件头注释同步为「`win32` 由 1.3 守、`linux` 由 1.4 守」。

### 零新增红点证据

包级 67 failed / 465 passed 与类型面 26 条 `error TS` 与派发时给的基线逐数字相同；67 条 FAIL 的文件清单全部落在承接票范畴（`tests/behaviors/editors-core.spec.ts`、`tests/behaviors/icons.spec.ts`、`tests/routes/*.spec.ts`、`tests/client/**`、`tests/shared/protocol.spec.ts`），名册单测 `tests/shared/editor-catalog.spec.ts` 不在其中。本票未新增任何失败项。

## CONCERNS

1. **Linux 行集合口径（需父控制器确认）**：本票按「名册既声明 darwin 又声明 win32、且无平台专属证据」保留 `tower` / `fork` / `sourcetree` / `github` 的 `linux` 链（它们很可能没有官方 Linux 发行版，链恒落空、不影响行为：需求 2.4 兜住）。若评审要求严格按「只在有发行版的行声明」，需剔除这 4 行（声明集合 28 → 24），改动只在 `NON_LINUX_IDS`（测试）与 4 行源码，无其它连带。
2. **`scan` 的 Linux 取值未在真机验证**：`intellij` 用 `root: '/opt'` + `namePrefix: 'idea-'` + `relativeLauncher: 'bin/idea.sh'`（design.md:383 只点名 `intellij`(win32/linux) 用 `scan`，未给字面值）。其余 JetBrains 行不带 `scan`（设计只要求一个代表行，避免为每行编造安装目录）。真机覆盖度由 limits 的「Windows / Linux 未在真实设备上验证」登记承接（8.1 票）。
3. **`desktopId` / `cli` 名属数据工作取值**（与 1.2 的 bundle 名、1.3 的 exe 路径同类），按各发行版实际 `.desktop` 文件 id 取名，未在真机验证；3.1/3.2 的解析矩阵将以注入夹具消费这些字面值。
4. **`github` 行的 cli 名沿用 win32 的 `github`**：Linux 无官方发行包时该候选恒落空，属兜底位而非新增语义，未擅自改名。
