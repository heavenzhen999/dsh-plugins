---
STATUS: DONE
TASK: 4.5
RC: 0
EVIDENCE: task-back/review-4.5.md
---

## 评审摘要

- VERDICT: APPROVED（无 Critical / Important 发现；2 条 Suggestion 非阻塞）
- 机械检查：`pnpm fmt:check` RC=0；`node scripts/check-repo.mjs docs package-json` RC=0 零条目；`node scripts/check-repo.mjs coordinates` RC=0 零条目；改动文件占位标记与密钥模式 0 命中；改动全部在 4.5 边界内；RED 阶段 N/A（纯文档迁移与既有 user 文档重写，未引入可运行行为改动）。
- 判断检查：中英文 README 头部顺序（H1 → 切换行 → 版本 blockquote → 非空定位段 → 首个 H2）、精确切换文本、版本 blockquote 格式与 `package.json.version` 一致；目标骨架 `安装 / 功能 / 配置 / 已知限制 / 开发`（`其他` 无内容整节省略）；标题层级序列与 4 个围栏代码块逐字一致；limits 链接位于 `已知限制` / `Known limitations` 节内；`files` 仅追加 `README.en.md`；主题文档含定位 blockquote 与非条款载体声明且完整覆盖 `/host` 路由表/错误面、配置内部契约与源码测试布局；README 无 `/host` 路由表、源码/测试路径残留；未越界改其他文件。
- 配置命名空间核对：README 将配置片段命名空间从基线的 `open-in-editor` 校正为 `heavenzhen999-dsh-open-in-editor`，仓内有据——`packages/dsh-open-in-editor/cordis.patch.yml:6` 条目 `id:`、`src/client/i18n/index.ts:199` 的 `NS`、`docs/limits/open-in-editor.md:13`、`docs/standards/1-host-配置与设置.md:48` 均如此；插件 `name` 仍为 `open-in-editor`，未改变插件身份或配置语义，属对基线的错误纠正。
- FINDINGS:
  1. Suggestion（非阻塞）：`packages/dsh-open-in-editor/README.md:75` / `README.en.md:74` 仍保留设置卡实现层措辞（「走共享字段行」「卡不自渲染卡头、版本行与保存行」「按第二行草稿判定」），与主题文档 §6 L80–82 近似逐字重复；建议只留使用者可见行为（默认值按钮禁用、第三行从属第二行、保存入口在宿主页底部），以进一步收紧需求 4.1 / 4.3 的唯一真源（与 4.2 / 4.3 评审处理口径一致）。
  2. Suggestion（非阻塞，超出本任务边界）：`docs/limits/open-in-editor.md:44` 称三条 host 路由「常驻注册，不随开关摘除」，与 `src/index.ts:35-51` 的 OR 门注册/摘除实现及主题文档 §1 的准确记录矛盾；该文件属本任务不可修改范围，建议 5.2 / 6.1 跨任务一致性核对时单独登记或修正。
  3. FYI：主题文档将稳定错误码记为 8 码，与 `src/routes/shared/route-error.ts:17-24` 八项一致（基线 README 原写 9 码），同属对基线错误事实的纠正。
- 结论：任务 4.5 的实现真实、完整、在边界内且与 requirements / design 一致，可以接受。

## 证据明细

- 基线 `b0a0f72b` 下真实改动：`git status --porcelain` 显示修改 `packages/dsh-open-in-editor/README.md`、`packages/dsh-open-in-editor/package.json`；未跟踪 `packages/dsh-open-in-editor/README.en.md`、`docs/projects/内部契约-open-in-editor.md`、`.kiro/specs/20261217-readme-bilingual-refactor/task-back/impl-4.5.md`；无其它文件改动。
- 边界对照：`README Pair Migration (dsh-open-in-editor)`、`Topic Docs Extraction (内部契约-open-in-editor.md)`、`Package Manifest Sync (dsh-open-in-editor)` 三段只涉及上述文件；未改源码、版本、limits、locale、规则条款、`scripts/**`、`tasks.md`。
- 头部顺序：
  - `packages/dsh-open-in-editor/README.md`：L1 `# dsh-open-in-editor` → L3 `简体中文 | [English](README.en.md)` → L5 `> 当前版本：**v0.16.0**` → L7 非空定位段 → L9 `## 安装`。
  - `packages/dsh-open-in-editor/README.en.md`：L1 `# dsh-open-in-editor` → L3 `[简体中文](README.md) | English` → L5 `> Current version: **v0.16.0**` → L7 非空定位段 → L9 `## Installation`。
  - 版本号 `0.16.0` 与 `package.json.version` 一致。
- 目标骨架：中文二级标题依序 `安装`（L9）、`功能`（L38）、`配置`（L64）、`已知限制`（L87）、`开发`（L91）；英文依序 `Installation`（L9）、`Features`（L38）、`Configuration`（L64）、`Known limitations`（L86）、`Development`（L90）；`其他` 无内容整节省略；无骨架外二级标题。
- 标题与围栏：两份 README 标题深度序列一致（`1,2,2,3,3,3,2,2,2`，三级节 `使用 / 国际化 / 安全模型` 与 `Usage / Internationalization / Security model` 对齐）；4 个围栏代码块（`sh` L14–25、`sh` L29–34、`yaml` L77–83 或 L76–82、`sh` L93–98 或 L92–97）语言标记与正文逐字相等。
- limits 链接：中文 L89 位于 L87 `## 已知限制` 节内、英文 L88 位于 L86 `## Known limitations` 节内，均指向 `../../docs/limits/open-in-editor.md`；目标文件存在。
- `package.json` diff：仅 `files` 数组在 `README.md` 后追加 `README.en.md`；原条目 `lib`、`locale`、`cordis.patch.yml`、`README.md` 保留；版本、导出、dependencies、locale 等其它字段无变化。
- 主题文档 `docs/projects/内部契约-open-in-editor.md`：L3 定位 blockquote、L4 非条款载体声明；正文覆盖 §1 `/host` 三条路由与 8 码错误面及安全栅栏、§2 编辑器名册与三平台定位/启动、§3 图标提取与缓存、§4 配置内部契约（schema/默认值、根导出与命名空间、旧键残留、volatile）、§5 菜单/跨插件服务/国际化/路径解析、§6 配置页注册与字段面、§7 源码与测试布局；文内相对链接 `../规范维护.md`、`../standards/README.md`、`../limits/open-in-editor.md`、`./配置页整包配置槽契约.md` 均可解析；抽查 `OPEN_IN_EDITOR_API`、`openInEditorMenu`、`registerBundleConfigPage`、`registerPluginLocale`、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT`、`REMEMBERED_APP_KEY`、`visibleEditorIds`、目录 `src/routes/index.ts`、`src/behaviors/core/editors.ts`、`src/client/components/settings/open-in-editor-fields.ts`、`tests/behaviors`、`tests/client` 均与源码/目录一致。
- README 残留与安全：对中英文 README 检索 `/api/`、`/host`、`src/`、`tests/`、`openInEditorMenu`、`registerBundleConfigPage`、`CONFIG_DEFAULTS`、`schemastery`、`registerPluginLocale`、`execFile` 零命中；全部相对链接（`README.en.md`/`README.md`、`.nvmrc`、`../../README.md`、两处主题文档、limits、`../../docs/门禁规范.md`）可达；四个改动文件检索 `TBD|TODO|FIXME|HACK|XXX` 与密钥模式零命中。
- 内容保留与下沉对照：基线功能/使用/国际化/安全模型/配置字段表/开发命令均保留面向使用者版本；基线 `/host` 路由与错误信封、三平台定位/图标内部细节、配置 schema/旧键/volatile、跨插件服务面、源码与测试矩阵均迁入主题文档，README 无旧副本。
- 复跑命令与结果：
  - `pnpm fmt:check`：RC=0，`All matched files use the correct format.`（764 个文件）。
  - `node scripts/check-repo.mjs docs package-json`：RC=0，`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`，零条目。
  - `node scripts/check-repo.mjs coordinates`：RC=0，零条目。
