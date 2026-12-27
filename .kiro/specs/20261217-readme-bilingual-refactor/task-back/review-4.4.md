---
STATUS: DONE
TASK: 4.4
RC: 0
EVIDENCE: task-back/review-4.4.md
---

## 评审摘要

- VERDICT: APPROVED（无 Critical / Important 发现；1 条 Suggestion）
- 机械检查：包测试 PASS；占位标记与密钥模式 0 命中；`fmt:check`、`check-repo docs package-json`、`check-repo coordinates` 均 RC=0 零条目；改动全部在 4.4 边界内；RED 阶段 N/A（非行为任务的文档迁移与既有测试行位适配，实现者已声明）。
- 判断检查：中英文 README 头部顺序、精确切换行、版本 blockquote 位置与格式、目标骨架、标题层级与 4 个围栏代码块逐字一致、limits 链接位于 `已知限制` / `Known limitations`、`files` 仅追加 `README.en.md`、主题文档含定位 blockquote 与非条款载体声明并完整覆盖下沉项、README 无内部端点/实现/源码测试路径残留，均核对通过；主题文档关键符号经源码抽查属实。
- 版本测试：`version.spec.ts` 改为在首个 `## ` 前取首个 `> ` 行，保留 `startsWith('> ')` 与 `toContain('v0.16.0')`，limits 第 3 行断言与 `readThirdLine` 未动；变异模拟确认缺失、`>当前版本`（无空格）格式错、版本号错、移到首个二级标题后均会失败，原版通过，版本 blockquote 之后的其它 `>` 文本不被误读。
- FINDINGS:
  1. Suggestion（非阻塞）：`readVersionBlockquoteBeforeFirstH2` 取头部首个 `> ` 行，未按 design Implementation Notes 的风险提示以 `> 当前版本：` 目标格式再加唯一性锁定；当前头部（一级标题 → 切换行 → 版本 blockquote → 纯文本定位段 → 首个二级标题）只有版本 blockquote 一个 `>` 行，目标顺序下不会误读，若后续有人在版本 blockquote 之前插入含 `v0.16.0` 的 `>` 文本才可能出现误判。
- 结论：任务 4.4 的实现真实、完整、在边界内且与 requirements / design 一致，可以接受。

## 证据明细

- 基线 `978292dd` 下真实改动：`git status --porcelain` 显示修改 `packages/dsh-open-design-mcp/README.md`、`packages/dsh-open-design-mcp/package.json`、`packages/dsh-open-design-mcp/tests/version.spec.ts`；未跟踪 `packages/dsh-open-design-mcp/README.en.md`、`docs/projects/内部契约-open-design-mcp.md`、`.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.4.md`；无其它文件改动。
- 边界对照：`README Pair Migration (dsh-open-design-mcp)`、`Topic Docs Extraction (内部契约-open-design-mcp.md)`、`Package Manifest Sync (dsh-open-design-mcp)`、`Test Layout Alignment (version.spec.ts)` 四段均只涉及上述文件；未改源码、版本、limits、locale、规则条款、`scripts/**`、`tasks.md`。
- 头部顺序：
  - `packages/dsh-open-design-mcp/README.md`：L1 `# dsh-open-design-mcp` → L3 `简体中文 | [English](README.en.md)` → L5 `> 当前版本：**v0.16.0**` → L7 非空定位段 → L9 `## 安装`。
  - `packages/dsh-open-design-mcp/README.en.md`：L1 `# dsh-open-design-mcp` → L3 `[简体中文](README.md) | English` → L5 `> Current version: **v0.16.0**` → L7 非空定位段 → L9 `## Installation`。
  - 版本号 `0.16.0` 与 `package.json.version` 一致。
- 目标骨架：中文二级标题依序 `安装 / 功能 / 配置 / 已知限制 / 开发 / 其他`；英文依序 `Installation / Features / Configuration / Known limitations / Development / Other`；无骨架外二级标题（`配置`、`其他` 有内容故保留）。
- 标题与围栏：脚本比对两份 README 共 13 条标题行（含代码块内 `# 仓库根` / `# settings.yaml` 注释行）的深度序列和出现顺序一致；4 个围栏代码块（`sh` / `sh` / `yaml` / `sh`）语言标记与正文逐字相等。
- limits 链接：`README.md` L66 位于 L64 `## 已知限制` 节内，链接 `../../docs/limits/open-design-mcp.md`；`README.en.md` L66 位于 L64 `## Known limitations` 节内，同一链接；目标文件存在。
- `package.json` diff：仅 `files` 数组在 `README.md` 后追加 `README.en.md`；原条目 `lib`、`cordis.patch.yml`、`README.md`、`locale` 保留；版本、导出、locale、依赖等其它字段无变化。
- 主题文档 `docs/projects/内部契约-open-design-mcp.md`：L3 定位 blockquote、L4 非条款载体声明；正文覆盖三条本机路由与错误面、配置文本解析与端点自动探测、装配/注册/状态折叠/连接测试、配置页注册与内部字段面、源码与测试布局；文内相对链接 `../规范维护.md`、`../standards/README.md`、`../limits/open-design-mcp.md`、`./配置页整包配置槽契约.md` 均可解析；抽查 `OPEN_DESIGN_MCP_ROUTES`、`ROUTE_ERROR_STATUS`、`LOOPBACK_GUARD`、`POST_GUARD`、`JSON_BODY_MAX_BYTES`、`SERVER_NAME = 'open-design'`、`parsePastedConfig`、`formatPastedConfig`、`detectServer`、`DEFAULT_PROBE_TIMEOUT_MS`、`STATUS/DETECT/TEST_TIMEOUT_MS`、`makeCard`、`prepareSaveOf`、`createSaveGate`、`enabledFieldSpecFor`、`RAW_CONFIG_FIELD`、`ENABLED_FIELD` 与源码一致。
- README 残留与安全：对中英文 README 检索 `/api/`、`src/`、`tests/`、`vitest`、`probeServer`、`mcpManager`、`registerBundleConfigPage`、`.volatile(` 等内部符号零命中；五个改动文件检索 `TBD|TODO|FIXME|HACK|XXX` 与密钥模式零命中。
- `tests/version.spec.ts`：新增 `readVersionBlockquoteBeforeFirstH2`（`^##\s` 定首个二级标题，取之前首个 `> ` 行，归一 CRLF）；测试用例改为调用该 helper，仍断言 `line.startsWith('> ')` 与 `line.toContain('v0.16.0')`；`readThirdLine` 与 `docs/limits/open-design-mcp.md` 第 3 行断言（L48–52）未改。
- 变异模拟：用当前 `README.md` 副本在内存执行该 helper：原版 PASS；删除版本 blockquote / 改为 `>当前版本`（无空格）/ 改为 `v0.15.0` / 移到 `## 安装` 之后均 FAIL；版本 blockquote 之后插入 `> 定位说明` 仍取到版本行（PASS）。
- 复跑命令与结果：
  - `node scripts/check-repo.mjs docs package-json`：RC=0，`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`，零条目。
  - `pnpm fmt:check`：RC=0，`All matched files use the correct format.`（763 个文件）。
  - `pnpm -C packages/dsh-open-design-mcp test`：RC=0，25 个测试文件 / 295 条用例全部通过。
  - `node scripts/check-repo.mjs coordinates`：RC=0，零条目。
