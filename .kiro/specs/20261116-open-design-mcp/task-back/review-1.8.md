---
VERDICT: APPROVED
TASK: 1.8
RC: 0
EVIDENCE: task-back/review-1.8.md
---

## 发现明细

1. **Important — 包 README 把尚不存在的能力写成现在可用。**
   - `packages/dsh-open-design-mcp/README.md:5-8` 以现在时宣称「把本机 Open Design 的 MCP 服务器接进 DSH 会话…粘贴 → 解析成注册项…自动复算端点…对已保存配置做一次连接测试」；`:22-25` 写「此后只改卡上的配置即生效」；`:71-81` 写注册与状态五态、连接测试（超时 15 秒）；`:83-91` 给三条路由表（`/api/open-design-mcp/status|test|detect`）；`:93-107` 把 `enabled` / `rawConfig` 写成已在 `settings.yaml` 生效的配置面。
   - 反证（实测 `find src tests -type f`）：包内仅 6 个源/测文件。`src/index.ts:30` 的 `apply` 为空实现；`src/client/index.ts:25` 的 `apply` 为空；**无** `src/routes/`、无 `settings/`、无 `behaviors/autodetect*` 或 `behaviors/registration`、无 `shared/paste`；`tests/` 只有 `behaviors/config.spec.ts` 与 `version.spec.ts`。
   - tasks.md:68 的原文是「建包内 `README.md` **骨架**」，本票判据面是四节齐全 + 链接 + 代码块首行注释 + 门禁绿；把整份功能手册（含未落位的路由协议）当前置写入，等于让本批次提交的 README 宣称当前不可用的能力。

2. **Important — `## 配置` 被降级为 `### 配置`，偏离 R-1-CM-DOC-5 的固定骨架。**
   - 条款 `docs/standards/1-common-注释与文档.md:54`：骨架为「版本 blockquote / 一句话定位 / `## 安装` / `## 开发` / `## 功能` / `## /host 说明` / `## 新增命令` / `## 配置` / `## 其他`」，且「节标题文字与顺序必须与骨架一致」。
   - 新 README 顶层节为 `## 安装`(10) / `## 开发`(35) / `## 功能`(49) / `## 其他`(109)，配置面被放进「功能」节内的 `### 配置`(93)。仓内 8 个插件包 README 的顶层节一律含 `## 配置`（cost-panel、figma-mcp、git-worktree、open-in-editor、session-notification、think-zh-expand、ui-plus）。
   - 门禁未捕获：`scripts/check-repo.mjs:1035` 的 `README_SECTIONS` 只查四节，故 `check:repo` 绿而条款文字未合（骨架里的 `## /host 说明` 在本票按「无内容节整节省略」缺省，可接受；`## 配置` 有内容，不可省略）。

3. **FYI — limits 第二节标题带括注后缀，不判违规。** 落地为 `## 已知功能缺口（不修的理由）`（`docs/limits/open-design-mcp.md:16`），与任务原文 `## 已知功能缺口` 字面不同；但仓内既有 9 份 limits 全用同一后缀，机检是子串包含（`scripts/check-repo.mjs:1072-1084`），属与仓内既有形态一致，不算违约。

4. **FYI — 版本 blockquote 形态与依赖关系成立。** `docs/limits/open-design-mcp.md:3` = `> 对应当前版本：**v0.1.0**`，与 10 份既有 limits 同款；包 README:3 = `> 当前版本：**v0.1.0**`，与 9 个包 README 同款。变异实测（两处改 `v0.1.1` 后立即还原）：`pnpm -C packages/dsh-open-design-mcp test` → `2 failed | 15 passed`，两处断言（`tests/version.spec.ts:38-48`）变红；`pnpm check:repo` → 2 条 `R-2-CM-DEP-2`（README / limits 各一）。两者都真依赖该行。

5. **FYI — 门禁实现比条款弱一处。** `R-2-CM-DEP-2` 对 README/limits 用整文件 `includes('v'+version)`（`scripts/check-repo.mjs:915-922`），不是行 3 锚定；「第 3 行」这一口径由新增的两条断言（`readThirdLine` + `startsWith('> ')`）承担，已核实其读的是第 3 行。

## 逐条核实

| 核实项 | 结论 | 证据 |
| --- | --- | --- |
| 三节标题 | 通过（第二节带仓内统一括注） | `docs/limits/open-design-mcp.md:7,16,21`；`check-repo.mjs:1072` |
| 第一节 stamp 公式 | 与 api-findings 第五项逐字一致：字段序 channel/namespace/source/mode/app、逐行 `key=value` 换行拼装、`sha256(uid + 换行 + stampKey)` 前 32 位、`<临时目录>/od-sidecar-<uid>/<digest>.sock`、`source=packaged` / `mode=runtime` / `app=daemon`、`$TMPDIR` 与 `/tmp` 双候选、路径字节长 >103 回退 `/tmp` | limits:12-13 vs api-findings.md 第 5 项（`@open-design/sidecar/dist/index.mjs:531,629-631,636-648`） |
| 第一节 `install.json` 结构 | 一致：路径模式 `launcher/channels/<channel>/namespaces/<namespace>/install.json`，字段 `channel`/`launchPath`/`namespace`/`schemaVersion`/`updatedAt`，无多写字段 | limits:11 vs api-findings 第 5 项原文 JSON |
| 五模板键的实测状态 | 如实：五键齐（command/args/env.OD_DATA_DIR/env.OD_SIDECAR_CLIENT_ENDPOINT/ELECTRON_RUN_AS_NODE），并明写「本机**无已导出条目**可对照，五个键的实例值属人工核对项」——未把「未实测」写成「已实测」，与 findings 第 7 项的 `MANUAL_VERIFY_REQUIRED` 一致 | limits:14 vs api-findings 第 7 项 |
| 第二节两个缺口 | 齐：设置页列宽未实测（含不修理由与后果）、不做多 server | limits:18-19 |
| 第三节同名注册 | 写到：`mcpManager.register` 同名**同步抛错**、错误文案逐字、不抢占、转成 `failed`、保留 disposer | limits:23 vs api-findings 第 2 项 |
| 四节节名 | `^## 安装$ / ^## 开发$ / ^## 功能$ / ^## 其他$` 精确命中 | README:10,35,49,109；`check-repo.mjs:1043` |
| 「其他」链接仓根 limits | 有：`../../docs/limits/open-design-mcp.md` | README:111；`check-repo.mjs:1048` |
| `sh` 块首行 | 三块全为 `# 仓库根` | README:16,29,38 |
| 死链 | 无（`design/open-design-mcp/`、`../../README.md`、`../../docs/门禁规范.md` 均存在，`check:repo` 无 `R-1-CM-DOC-8`） | `ls design/open-design-mcp` |
| 根 README 表行 | 一行、链接指向包 README、归位在 figma-mcp 与 think-zh-expand 之间，diff 仅 +1 行无夹带 | `git diff -- README.md` |
| `check:repo` 全量 | RC=0（扫描 18 段 / 10 包），`R-2-CM-PKG-6`、`R-1-CM-DOC-5`、`R-1-CM-DOC-8`、`R-2-CM-DEP-2` 零命中 | `/tmp/r18-repo.log` |
| `check:standards` | RC=0（19 个族登记） | `/tmp/r18-std.log` |
| 单包 test（`--maxWorkers=1`） | RC=0，2 文件 17 passed（version.spec 5 条） | `/tmp/r18-test.log` |
| typecheck / lint | RC=0 / RC=0 | `/tmp/r18-tc.log`、`/tmp/r18-lint.log` |
| 越界 | 本票未暂存改动仅 `README.md`、`packages/dsh-open-design-mcp/README.md`、`docs/limits/open-design-mcp.md`、`tests/version.spec.ts`；`src/index.ts` 的未暂存改动是 1.5 的 `Config` 再导出（非本票）；`tasks.md` 暂存改动只把 1.2/1.3 翻 `[x]`（1.8 未标） | `git diff --stat`、`git diff --cached -- tasks.md` |
| 1.2/1.3/1.5 未被回退 | 七件套 + `behaviors/config.ts`、`tests/behaviors/config.spec.ts` 全在；17 tests 与 typecheck 双绿佐证未被削 | `git status --porcelain -uall`、`find src tests` |
| 占位标记 / 密钥 | 零命中 | `rg 'TBD|TODO|FIXME|HACK|XXX'`、密钥模式 grep 均 NONE |
| RED 阶段 | N/A（文档登记票，无行为改动） | — |

## 整改建议（可执行）

1. 把 `### 配置`（README:93-107）提为顶层 `## 配置`，置于 `## 功能` 之后、`## 其他` 之前；功能节内不再保留同一表格（唯一真源一处分节）。
2. 把 README 收窄到已落位面：`enabled` / `rawConfig` 两个 schema 字段、包身份与安装回滚方式可留；`:22-25`「只改卡上的配置即生效」、`:71-81` 五态与连接测试、`:83-91` 三条路由表须删去或改为不宣称为当下可用的表述，待对应能力落地的那一票再补（不得以票号标注——`R-1-CM-DOC-2` 禁计划期坐标）。
3. 复跑：`pnpm check:repo`、`pnpm check:standards`、`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` 三者 RC=0。

## 复评记录（第 1 轮整改后）

三条判定，全部实测，不采信实现者自述：

1. **Important-1（README 失实）已闭合，非改说法。** `packages/dsh-open-design-mcp/README.md:5-8` 明写「当前落位的只有配置面…`apply()` 仍是空实现…都尚未落位」；`:22-25` 把设置卡标为「尚未落位」；功能节拆为 `### 已落位的面`(51) 与 `### 尚未落位`(56)，后者 `:58-59` 逐条写明「都还没有代码…本插件不产生任何运行时效果」；`:82` 改为「将来只由代码在 `apply()` 内注册」。原首轮的三条路由表、五态、连接测试、`enabled` 即生效等现在时宣称已全部不存在（全文 82 行，无 `### 配置` 残留，无路由表）。
2. **Important-2（DOC-5 骨架）已闭合。** 顶层节 `安装`(10) / `开发`(35) / `功能`(49) / `配置`(61) / `其他`(78)，`## 配置` 已回顶层且位于「功能」之后、「其他」之前，与仓内 8 个插件包同形；`### 配置` 已不存在。
3. **第 3 行措辞未变，自述有误但不影响结论。** 实测（`awk 'NR==3'` 逐文件）：包 README 第 3 行仍是 `> 当前版本：**v0.1.0**`（与 9 个包 README 同款），`docs/limits/open-design-mcp.md:3` 仍是 `> 对应当前版本：**v0.1.0**`（与 10 份既有 limits 同款）；首轮记录的也是这两个值，两文件该行本轮未改动，同形约定未破。判别力未变：`R-2-CM-DEP-2` 是整文件 `includes('v'+version)`（`scripts/check-repo.mjs:915-922`），两条断言（`tests/version.spec.ts:38-48`）只校验第 3 行以 `> ` 开头并含 `v0.1.0`，均与「当前版本 / 对应当前版本」措辞无关。
4. **未引入新问题。** 全篇 `rg` 无计划期坐标（`NONE`，不触 `R-1-CM-DOC-2`）；「尚未落位」一节无反向暗示（`:59` 明说「除配置对象本身外…不产生任何运行时效果」，`:24` 明说设置卡未落位）；README:53/76 对 `Config` 的描述与 `src/behaviors/config.ts:34-37` 逐项相符（两键均 `.default(...).volatile()`）；正文引用的仓内路径均存在（`src/behaviors/config.ts`、`cordis.patch.yml`、`scripts/lib/vitest.base.ts`、`design/open-design-mcp/`）。
5. **本轮门禁自跑**：`pnpm check:repo` RC=0（18 段 / 10 包）、`pnpm check:standards` RC=0（19 个族登记）、`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=0（2 文件 17 passed）；`git diff --stat` 仍只有 `README.md`、`src/index.ts`（1.5 的 `Config` 再导出）、`tests/version.spec.ts` 三项，limits 三节（7/16/21）与根 README 表行未动。
