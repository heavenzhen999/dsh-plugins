---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/logs/impl-2.2-{red,test-green,typecheck,local-probe,lint}.log
---

# 任务 2.2 回执 · 实现自动填充的端点推断（行为类，标准 RED → GREEN → REFACTOR）

## 变更摘要

两个新文件，都在 `_Boundary: AutoDetect_` 内：`src/behaviors/autodetect.ts`（新建，334 行，落地 design.md:405–449 的 AutoDetect 契约）、`tests/behaviors/autodetect.spec.ts`（新建，373 行，25 例）。未改 `tasks.md`、未改 `src/shared/server.ts`（只值导入 `SERVER_NAME`、类型导入 `DetectFailure` / `DetectOutcome` / `ParsedServer`）、未写 2.3–2.5 的任何内容、未提交、未跑 `pnpm check:all`。

### 1) RED（先写测试并跑出失败）

`tests/behaviors/autodetect.spec.ts` 先落盘，覆盖需求 2.1–2.4 的可观察面：七例点名（① 命中、② 非 socket、③ 缺目录、④ 安装信息缺失、⑤ 安装信息非法、⑥ 双目录都在、⑦ 仅 `/tmp` 一侧存在）、stamp 实测三向量与自算组性质断言、候选路径顺序去重。此时 `src/behaviors/autodetect.ts` 尚不存在，实测 `Cannot find module '../../src/behaviors/autodetect.ts'`，`Test Files 1 failed | 6 passed (7)`、`Tests 53 passed (53)`（新增文件 0 例跑起），RC=1（`impl-2.2-red.log`）。

### 2) GREEN（实现到测试通过）

`src/behaviors/autodetect.ts` 一处落定，四段职责与五个模板键**逐字照抄 `api-findings.md` 第五、七项**，无一处推测：

- 纯复算：`sidecarStampKey(stamp)` 按 `SIDECAR_STAMP_FIELDS` 的原文次序拼 `channel` / `namespace` / `source` / `mode` / `app` 逐行 `key=value`；`sidecarDigest(uid, stamp)` = `sha256(uid + "\n" + stampKey)` 十六进制前 32 位。两者都是导出函数——实测组的 `desktop` / `web` 两支只能经它们断言，`detectServer` 生产路径固定 `app=daemon`。
- 安装信息：`findInstall()` 走 `<homeDir>/Library/Application Support/Open Design/launcher/channels/*/namespaces/*/install.json`（design.md:414），目录项按字典序、取第一个可用条目。三字段 `channel` / `namespace` / `launchPath` 由 `requireString()` 逐个校验（缺字段与类型不对分开报，`detail` 带路径与字段名）。`no-install` 与 `unreadable-install` 的分界靠 error 的 `ENOENT` / `ENOTDIR`——真实适配器文件缺失抛它、JSON 坏掉抛解析错。
- 端点：`candidatePaths(principal, digest, tmpDirs)` 按 `tmpDirs` 顺序拼 `<tmpdir>/od-sidecar-<uid>/<digest>.sock`，带尾斜杠的 `$TMPDIR` 归一后去重；`probeCandidates()` 逐个 `stat`，**两处都探完**再取首个 `socket`（design.md:416 的不变量）。
- 条目：`buildServer()` 拼五键——`command` = `<launchPath>/Contents/MacOS/Open Design`、`args` = `[<launchPath>/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs, 'mcp']`（sidecar 分支，`--daemon-url` 分支不写）、`env.OD_DATA_DIR` = `~/Library/Application Support/Open Design/namespaces/<namespace>/data`、`env.OD_SIDECAR_CLIENT_ENDPOINT` = 采用端点、`ELECTRON_RUN_AS_NODE` = `'1'`；派生 `scriptPath = args[0]`、`dataDir = env.OD_DATA_DIR`（与 `paste.ts:86-87` 同口径），不写 `cwd`。
- 注入面：文件系统只有 `readJson` / `readDir` / `statKind` 三个注入能力，本文件不 `import` 任何 `node:fs`、不读 `process.env`；唯一直接取的环境事实是 `uid` 缺省时的 `process.getuid?.()`（端点公式的 `principal`，无对应环境变量）。

### 3) REFACTOR

两处清理，均在不改行为的前提下：① `parseInstall` 原用 `raw.channel as string` 三处断言，改为 `requireString()` 逐字段返回判别联合，断言归零而报错更准；② design.md:233 点名的 `candidatePaths` 由内部函数提升为导出（候选顺序与去重因此可单测，补一例断言）。改后测试、typecheck、oxlint 三门重跑全绿。

### 4) 边界内的四处取舍（供评审核对契约）

1. **入参比 design.md:435 多两处**：`readDir`（`channels/*/namespaces/*` 的 glob 离了列目录做不到，design.md:414 却要求按它读）与 `uid?`（端点公式的 `principal` 无环境变量来源，不注入则不能钉住实测向量的 `501`）。二者都是**新增**，design 原有的 `homeDir` / `tmpDirs` / `readJson` / `statKind` 四字段语义不变，`uid` 缺省时回落 `process.getuid?.()`。
2. **真实 fs 适配器不在本票**：本票只落注入契约，`node:fs/promises` 的实现随 3.2 的装配点接线（本机实测探针已用真实适配器跑通全链路，见证据明细，证明契约够用）。
3. **`endpoint-not-socket` 优先于 `endpoint-missing`**：两处候选一支是文件、一支不存在时判前者——「在但不是套接字」比「不存在」更具体，两支都把已尝试的绝对路径原样列出（design.md:443）。
4. **`notes` 的形态**：`install: <path>`（采用了哪份安装信息）、`adopted: <path>`、其余候选逐条 `unused:` / `not-socket:` / `missing:`。成功支的 `notes` 因此能回答「为什么填的是这一处」，需求 2.3 的 `candidatePaths` 由导出函数 + 失败支 `candidates` 两处落地。

## 证据明细

| 命令 | RC | 关键输出 |
|---|---|---|
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`（RED，`impl-2.2-red.log`） | 1 | `Test Files 1 failed \| 6 passed (7)`；`Error: Cannot find module '../../src/behaviors/autodetect.ts'` @ `tests/behaviors/autodetect.spec.ts:20`；`Tests 53 passed (53)`（新文件 0 例跑起） |
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`（GREEN，`impl-2.2-test-green.log`） | 0 | `Test Files 7 passed (7)`；`Tests 78 passed (78)`；其中 `✓ tests/behaviors/autodetect.spec.ts (25 tests) 5ms` |
| `pnpm -C packages/dsh-open-design-mcp typecheck`（`impl-2.2-typecheck.log`） | 0 | `$ tsc --noEmit`，无输出 |
| `node_modules/.bin/oxlint <新建两文件> --config .oxlintrc.json`（`impl-2.2-lint.log`） | 0 | `Found 0 warnings and 0 errors.` |
| 本机真实探测探针（`node /tmp/probe-autodetect.mts`，`impl-2.2-local-probe.log`） | 0 | 见下方「本机实测」 |

### 三组 stamp 向量（正确性证据，逐字等于 api-findings 第五项）

uid=`501`、`channel=stable`、`namespace=release-stable`、`source=packaged`、`mode=runtime`：

| `app` | 断言值 | 用例 |
|---|---|---|
| `daemon` | `2c8aed90933f3fe8a7d97ce765ace5d3` | `sidecarDigest('501', …)` 断言 + `detectServer` 命中端点的文件名再断言一次（两处同值，公式与生产路径绑定） |
| `desktop` | `304bfdb593b9b77370067ea7e71caf9e` | `it.each` 实测向量组 |
| `web` | `00c6a953b276221b575e916a76f106b3` | `it.each` 实测向量组 |

另断言 `sidecarStampKey` 的逐行原文 `channel=stable\nnamespace=release-stable\nsource=packaged\nmode=runtime\napp=daemon`（行序即上游 `SIDECAR_STAMP_FIELDS`）。

### 自算组（只作性质断言，不断言具体 digest）

`channel=nightly` / `namespace=release-nightly`：① 同输入两次调用逐字相同且匹配 `/^[0-9a-f]{32}$/`；② `daemon` / `desktop` / `web` 三值两两互异（`Set.size === 3`）；③ 换 `uid` 即换摘要。自算组**不**断言任何具体 digest，实测组**不**省到只断长度——两组分工不混用。

### 七个用例逐条验到（剧本验收项 → 用例）

| 用例 | 夹具 | 断言 |
|---|---|---|
| ① 命中 | 合法 `install.json` + `$TMPDIR` 侧为 socket | `server` 用 `toEqual` 钉住五键与两个派生字段（多一个 `cwd` 即红）；`endpoint` = `$TMPDIR` 侧；`notes[0]` = `install: <install.json>`，含 `adopted:` 与 `missing:`；`statKind` 调用序 = `[$TMPDIR 侧, /tmp 侧]`（两处都探）；写死的 `/var/folders/xx/yyyy/T/` 带尾斜杠，验斜杠归一 |
| ② 非 socket | 两处均 `file`；另一例「`/tmp` 侧 `file` + `$TMPDIR` 侧缺失」 | `failure` 精确等于 `{ kind: 'endpoint-not-socket', candidates: [两处] }`；后一例验「更具体者优先」 |
| ③ 缺目录 | 两处均 `missing` | `failure` 精确等于 `{ kind: 'endpoint-missing', candidates: [两处] }` |
| ④ 安装信息缺失 | `channels` 目录不存在；`channels` 有但无 `install.json` | `kind = 'no-install'`，`detail` 含 `channels` 根路径；另一例断言 `statCalls === []`（读不到安装信息就不探端点） |
| ⑤ 安装信息非法 | `readJson` 抛 `SyntaxError`；缺 `namespace`；`launchPath: 42`；`stable` 坏且 `beta` 可用 | 前三例 `kind = 'unreadable-install'`，`detail` 分别含 `install.json` 路径 + 解析器原文 / `namespace` / `launchPath`；第四例改用 `beta` 且 `notes[0]` 指向 beta 的 `install.json`、`dataDir` 取 `release-beta` |
| ⑥ 双目录都在 | 两处均 `socket` | `endpoint` = `$TMPDIR` 侧且 `!== /tmp` 侧；`notes` 含 `unused: /tmp/…`（未采用路径被列出） |
| ⑦ 仅 `/tmp` 一侧存在 | `$TMPDIR` 侧 `missing`、`/tmp` 侧 `socket` | `endpoint` 与 `env.OD_SIDECAR_CLIENT_ENDPOINT` 均为 `/tmp` 侧；`notes` 含 `adopted:` 与 `missing: $TMPDIR 侧` |

七例合计 25 例（含 `candidatePaths` 顺序去重一例）。全部不碰真实磁盘：`homeDir` 与 `tmpDirs` 是虚构路径，桩按「路径 → 结论」查表。

### 本机实测（可选证据，不作完成判据 —— 实测**通过**，未降级 `MANUAL_VERIFY_REQUIRED`）

真实适配器（`readFile` / `readdir` / `stat`）注入真实模块，在本机跑全链路，RC=0：

- 采用安装信息：`~/Library/Application Support/Open Design/launcher/channels/stable/namespaces/release-stable/install.json`（实测值 `channel=stable`、`namespace=release-stable`、`launchPath=/Applications/Open Design.app`）；
- 采用端点：`/var/folders/ln/3382_8hj6bb_fkj3p4fxrwh40000gn/T/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock`（`$TMPDIR` 侧，`stat` 为 socket，与 api-findings 第五项实测名逐字一致）；
- 未采用：`/tmp/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock`（本机 `/tmp` 侧确实不存在，记 `missing:`）；
- 五键：`command` = `/Applications/Open Design.app/Contents/MacOS/Open Design`、`args` = `[…/daemon-cli.mjs, 'mcp']`、`OD_DATA_DIR` = `…/namespaces/release-stable/data`（该目录存在）、`ELECTRON_RUN_AS_NODE` = `1`。

### 越界核对

`git status --porcelain -uall` 只列本次两个新文件；`src/shared/server.ts`、`tasks.md`、任何 2.3–2.5 的文件均未改动。两文件内 `grep -n 'TBD\|TODO\|FIXME'` 无命中。
