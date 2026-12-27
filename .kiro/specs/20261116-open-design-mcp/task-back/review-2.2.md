---
VERDICT: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/review-2.2.md
---

## 发现明细

无阻塞项（Critical / Important 均为 0）。以下为非阻塞条目。

1. **Suggestion — 入参比 design.md:435 多两字段（`readDir` / `uid?`）。** 已读 `src/behaviors/autodetect.ts:48-55`：在 design 原有 `homeDir` / `tmpDirs` / `readJson` / `statKind` 之上新增两项。判定为**不构成契约冲突**：(a) `readDir` 是 design.md:414「读 `launcher/channels/*/namespaces/*/install.json`」的通配枚举前提，缺它无法实现该条，属 design 的入参清单漏列而非实现臆造；(b) `uid?` 是端点公式 `principal` 的注入点，缺省回落 `process.getuid?.()`（`autodetect.ts:229-231`），生产语义不变，注入后单测可钉住实测向量 `uid=501`（否则测试依赖宿主 uid）。两者都在模块头与 `DetectInput` docstring 里显式标注为对 design.md:413/435 的扩展，属**已声明的偏离**，非静默替换。建议在后续触碰 design 的任务里把这两字段补进 design.md:435 签名，本票 _Boundary: AutoDetect_ 不改 design 正确。
2. **Suggestion — `readDir` 的异常一律按空目录处理（语义粗化）。** `autodetect.ts:186-192` 的 `listOrEmpty` 吞掉全部异常返回 `[]`，故 `channels/` 存在但 `EACCES` 时落入 `no-install`（detail 写「未找到安装信息」），而设计上这更接近 `unreadable-install`。影响面很小：四种 kind 里没有「目录不可读」这一支，且 detail 仍给出查找位置；`no-install` 与 `unreadable-install` 的 ENOENT 分界对 **install.json 文件级**错误是准确的（`autodetect.ts:206`）。不阻塞，留待 3.2 真实适配器接线时按实际错误码收窄。
3. **FYI — `ELECTRON_RUN_AS_NODE='1'` 恒写入，未编码 `electronAsNode` 条件。** api-findings 第七项原文是 `if (inputs.electronAsNode) env.ELECTRON_RUN_AS_NODE = "1"`；本实现在 `command` 恒为打包 Electron 二进制（`<launchPath>/Contents/MacOS/Open Design`）的前提下恒写 `'1'`，条件恒真，故与模板等价。install.json 只暴露 `launchPath` + `schemaVersion:1`，没有可判定「非 Electron 运行时」的信息，无从分支。
4. **FYI — 两处分支无单测：** `parseInstall` 的「顶层不是对象」分支（`autodetect.ts:164`）、`principalOf` 的 `process.getuid` 缺省回落分支。后者不测是刻意的（避免测试依赖宿主 uid，`tests/behaviors/autodetect.spec.ts:94` 恒注入 `uid`），取舍合理；前者属 1 行的对称分支，缺测风险可忽略。
5. **FYI — 导出面比 design 契约多两个纯函数**（`sidecarStampKey` / `sidecarDigest`）。实测组 `desktop` / `web` 两支只能经它们断言（生产路径固定 `app=daemon`），`candidatePaths` 则是 design.md:233 点名的接口。均在同一边界内、无跨边界耦合。

## 逐条核实

### 1) stamp 公式逐字对照（独立复算，未复用被测实现）

用 `node -e` 独立实现 `sha256(uid + "\n" + `channel\nnamespace\nsource\nmode\napp` 逐行 key=value)` 取前 32 位 hex：

| `app` | 独立复算 digest | api-findings 第五项 | 测试断言值 | 本机实际 sock 文件名 |
|---|---|---|---|---|
| `daemon` | `2c8aed90933f3fe8a7d97ce765ace5d3` | 同 | 同（spec:344） | `$TMPDIR/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock` ✅ |
| `desktop` | `304bfdb593b9b77370067ea7e71caf9e` | 同 | 同（spec:345） | 同目录存在 ✅ |
| `web` | `00c6a953b276221b575e916a76f106b3` | 同 | 同（spec:346） | 同目录存在 ✅ |

- 字段序：`STAMP_FIELDS = ['channel','namespace','source','mode','app']`（`autodetect.ts:72`），与上游 `SIDECAR_STAMP_FIELDS` 一致；独立复算的 stampKey 字面量 = `channel=stable\nnamespace=release-stable\nsource=packaged\nmode=runtime\napp=daemon`，与 `spec:337-341` 断言的逐行原文逐字相同。
- 分隔：`join('\n')`、末尾不加换行（`autodetect.ts:101`）✅；digest 前缀 `uid + "\n"`（`:112`）✅；`.slice(0, 32)` ✅。
- 路径：`<tmpdir>/od-sidecar-<principal>/<digest>.sock`（`autodetect.ts:243`）✅，尾斜杠归一（`:89-93`，`$TMPDIR` 真机带尾斜杠）。
- 本机 `stat` 复核：三个 `.sock` 均在 `$TMPDIR/od-sidecar-501/` 下；`/tmp/od-sidecar-501/` 不存在。impl 自述的「本机真实探测命中 `2c8aed…sock`」与独立复算 + 磁盘事实一致。

### 2) 五键模板（api-findings 第七项）

| 键 | 实现值（来源行） | 核对 |
|---|---|---|
| `command` | `<launchPath>/Contents/MacOS/Open Design`（`:296`） | ✅ 与第七项 `command = inputs.execPath`（packaged 下 Electron 二进制）一致；磁盘存在，53008 B，与 findings 记录的字节数相同 |
| `args` | `[<launchPath>/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs, 'mcp']`（`:297`） | ✅ 取 **sidecar 形态**，`args[0] = cliPath` 磁盘存在（`daemon-cli.mjs`）；`--daemon-url` 形态未取，理由正确：本插件已复算并写入 `OD_SIDECAR_CLIENT_ENDPOINT`，落 sidecar 分支，模块头 `:11-13` 显式记录该判据 |
| `env.OD_DATA_DIR` | `~/Library/Application Support/Open Design/namespaces/<namespace>/data`（`:292`） | ✅ 与 tasks.md:94「数据目录取 namespace」、brief.md:30 一致；本机 `namespaces/release-stable/data` 存在（内含 app.sqlite 等），非推测路径 |
| `env.OD_SIDECAR_CLIENT_ENDPOINT` | 采用端点绝对路径（`:298`、`:327`） | ✅ |
| `ELECTRON_RUN_AS_NODE` | `'1'`（`:298`） | ✅ 条件恒真，见发现明细 3 |

- 无多余键：`env` 只有这三个键，条目只有 `name` / `command` / `args` / `env` / `scriptPath` / `dataDir`，不写 `cwd`；`spec:124-135` 用 `toEqual` 钉住整对象（多一个键即红），比逐键断言更强。
- 派生字段 `scriptPath = args[0]`、`dataDir = env.OD_DATA_DIR`（`:291-300`）与 paste.ts 口径一致，并另有一例交叉断言（`spec:138-146`）。

### 3) 双目录策略

- 两处都探：`candidatePaths` 按 `tmpDirs` 顺序产出（`:240-247`，归一后去重），`probeCandidates` 对**全部**候选逐个 `stat` 后才收口（`:262-264`），`spec:162` / `:309` 断言 `statCalls === [$TMPDIR 侧, /tmp 侧]` ✅。
- 两处都在：取 `$TMPDIR`（`kinds.find(...)` 取首个 socket），未采用的 `/tmp` 路径进 `notes` 记 `unused:`（`spec:300-310`，⑥）✅。
- 仅 `/tmp` 存在：取 `/tmp`，缺失的 `$TMPDIR` 侧记 `missing:`（`spec:321-330`，⑦），且 `env.OD_SIDECAR_CLIENT_ENDPOINT` 同步取 `/tmp` 侧 ✅。
- 上游 darwin「路径字节长 > 103 回退 `/tmp`」未复刻，靠 `tmpDirs` 同时含 `/tmp` 自然覆盖（`:21-22` 已注明），与 design.md:413 的 `tmpDirs` 口径一致。

### 4) 四类 `DetectFailure` 可达性 + 七例点名

- 可达性：`no-install`（`autodetect.ts:222-224`，channels 目录/install.json 全缺）、`unreadable-install`（`:225`，文件在但 JSON 坏 / 缺字段 / 类型错，detail 逐条列路径与原因）、`endpoint-missing`（`:271` 全 `missing`）、`endpoint-not-socket`（`:271` 至少一个 `file`）——四支均有测试命中，且都与 `shared/server.ts:84-92` 的既有类型逐字一致（未改该文件）。
- 七例逐一点名（我按 spec:97 的七个用例名数出，全在测试文件顶层 `describe` 里）：
  ① 命中 `spec:115`；② 非 socket `spec:174`；③ 缺目录 `spec:196`；④ 安装信息缺失 `spec:208`；⑤ 安装信息非法 `spec:237`；⑥ 双目录都在 `spec:299`；⑦ 仅 `/tmp` 一侧存在 `spec:321`。七例合计 18 + stamp 7 = 25 例，与 `impl-2.2.md` 自述一致。
- 断言强度：失败支断言 `kind` **且** `candidates` 全量路径（③ 用 `toEqual` 精确比）；成功支断言完整条目 + 端点 + notes；④ 另断言「读不到安装信息时不探端点」（`spec:229-234`）。去掉实现即红，测试非空壳。

### 5) 两点 CONCERNS 的裁决

- CONCERN ①（多 `readDir` / `uid?`）：**不构成冲突**，理由见发现明细 1（属已声明的注入面扩展，design 一侧漏列）。但需在下次触碰 design 时补进 `design.md:435`，否则 3.2 装配会对着两份签名各拼一次。
- CONCERN ②（`endpoint-not-socket` 优先于 `endpoint-missing`）：**不掩盖「目录根本没有」**。实现的分界是「有任一候选在磁盘上存在（`file`）才判 not-socket，全不存在才判 missing」（`autodetect.ts:266-273`）；「目录根本不存在」恰是 `spec:196-206` 的 ③，判 `endpoint-missing` 并列出两处路径。因此两支互不遮蔽，语义比「存在性优先」更具体，**不属 Important**；`spec:185-193` 还专门为「一侧 file、一侧 missing」固定了期望，属有意设计而非疏漏。

### 6) 本机端点推断只作可选证据

`impl-2.2.md:79` 明确把本机真实探测标为「可选证据，不作完成判据」，且 25 个单测全部走注入查表桩（`spec:5-6`、`:91-110`），无一处读真实磁盘或真实 `process.getuid`；七例判据独立于本机事实成立。本机实测可复现（我另行 `ls` / 独立复算确认），故未触发 `MANUAL_VERIFY_REQUIRED` 降级，也未把它当通过依据。

### 7) 可测性 / 环境依赖

- 实现侧：`autodetect.ts` 不 `import` 任何 `node:fs`、不读 `process.env`（`:24-26` 声明，`grep` 核实无 fs 引用；唯一的 crypto 导入是公式本体）；`readJson` / `readDir` / `statKind` 全注入，`uid` 可注入。
- 测试侧：`homeDir` / `tmpDirs` 为虚构路径（`/Users/tester`、`/var/folders/xx/yyyy/T/`），查表桩缺省即 `ENOENT` / `missing`；`uid` 恒注入 `501`。CI 上无漂移风险。

### 8) 边界

`git status --porcelain -uall` 只有 `?? src/behaviors/autodetect.ts`、`?? tests/behaviors/autodetect.spec.ts`（加回执 `impl-2.2.md`）；`src/shared/server.ts` 未改动（仅值导入 `SERVER_NAME`、类型导入 `DetectFailure` / `DetectOutcome` / `ParsedServer`），`tasks.md` 未勾选，2.3–2.5 无文件。`_Boundary: AutoDetect_` **WITHIN**。

### 9) 自跑命令（本评审独立执行，非引用实现者日志）

```
pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1
  → RC=0，Test Files 7 passed (7)，Tests 78 passed (78)
pnpm -C packages/dsh-open-design-mcp typecheck
  → RC=0，tsc --noEmit 无输出
oxlint src/behaviors/autodetect.ts tests/behaviors/autodetect.spec.ts --config .oxlintrc.json
  → Found 0 warnings and 0 errors.
占位标记 grep（TBD|TODO|FIXME|HACK|XXX）→ 0 命中
密钥 grep（api_key|secret|token|password）→ 0 命中
RED 证据 task-back/logs/impl-2.2-red.log:19-33
  → FAIL tests/behaviors/autodetect.spec.ts；Error: Cannot find module '../../src/behaviors/autodetect.ts'
    Test Files 1 failed | 6 passed (7)；Tests 53 passed (53)  ← 真 RED（实现文件缺失）
```

一句话结论：两个新文件落在 AutoDetect 边界内，stamp 公式与五键模板经独立复算与磁盘事实双向核对一致，七例逐一点名且断言到位，四类失败可达，测试全经注入无环境依赖；四点 Suggestion/FYI 均非阻塞。
