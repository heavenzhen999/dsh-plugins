STATUS: DONE
TASK: 4.8
RC: 0
EVIDENCE: task-back/review-4.8.md

## 评审摘要

- VERDICT: APPROVED（初评 1 条 Important 已整改复验通过；无剩余 Critical / Important 发现）
- 复评变更核对（基线 `9c226a15`，当前工作区）：`docs/projects/内部契约-ui-plus.md` L10 已删除「旧 README 曾描述…」历史补丁句，保留现行静态 CSS Module + `.armed` 激活类名描述；L22 改为「含 `.armed` 作用域前缀后，几何三条 (0,3,0)，槽排布一条 (0,4,0)」，与 `ui-plus.module.css:7-26` 的现行选择器特异度一致。其余产品文件与初评一致，未新增越界改动：追踪改动仅 `packages/dsh-ui-plus/README.md`、`packages/dsh-ui-plus/package.json`；未跟踪仅 `packages/dsh-ui-plus/README.en.md`、`docs/projects/内部契约-ui-plus.md`、`task-back/impl-4.8.md`、`task-back/review-4.8.md`；未改源码、版本、`docs/limits/**`、locale、规则条款、`scripts/**`、其他包或 `tasks.md`。
- 机械检查（复跑）：`pnpm fmt:check` RC=0（767 文件格式正确）；`node scripts/check-repo.mjs docs package-json` RC=0、`check:repo通过（扫描 2 段 / 9 包）` 零条目；`node scripts/check-repo.mjs coordinates` RC=0 零条目；改动文件 `TBD/TODO/FIXME/HACK/XXX` 与密钥模式 0 命中（初评已扫，整改未增写此类文本）；RED 阶段 N/A（纯文档与清单追加，无行为改动）。
- 头部与成对：中英文均 L1 一级标题 → L3 切换行（`简体中文 | [English](README.en.md)` / `[简体中文](README.md) | English`）→ L5 版本 blockquote（`> 当前版本：**v0.16.0**` / `> Current version: **v0.16.0**`，在首个二级标题 L9 之前）→ L7 非空定位段 → L9 首个二级标题；版本号与 `package.json.version`（0.16.0）及 `docs/limits/ui-plus.md` 一致；中英标题层级序列一致、4 个围栏代码块（3 个 `sh` + 1 个 `yaml`）info 与正文逐字一致。
- 骨架与 limits：中文二级节依序 `安装 / 功能 / 配置 / 已知限制 / 开发`，英文 `Installation / Features / Configuration / Known limitations / Development`，无骨架外二级标题；`会话头徽章` 归入 `## 功能` 下三级节；`已知限制` L81 与 `Known limitations` L81 均含可达的 `../../docs/limits/ui-plus.md` 相对链接。
- 下沉与唯一真源：`docs/projects/内部契约-ui-plus.md`（77 行）L3 定位 blockquote、L4 `本文**不是条款载体**` 声明，体例与 `docs/projects/设计稿.md` 一致；承载 §1 选择器表与激活机制、§2 徽章装配/门控/取值兜底/复制反馈、§3 配置内部契约、§4 源码与测试布局，文内相对链接可达、未写条款判据；README 中英正文不含选择器表、内部行为契约、`src/`、`tests/`、`.ts`、`.css`、`<style` 等内部细节残留，面向使用者的安装/生效/回滚、功能、配置字段表与 YAML、开发命令与热重载说明保留。
- 校正核对：① 样式机制——`src/client/behaviors/styles.ts:7-35`、`ui-plus.module.css:7-26` 与 `tests/client/behaviors/styles.spec.ts:88,94,115` 确认静态 CSS Module + `.armed` 激活类名、无运行期 `<style>` 注入，README 与主题文档口径一致；② 配置卡顺序——`src/client/components/settings/ui-plus-fields.ts:17-33` 为 `enabled` → `modelBadge`，`src/client/i18n/index.ts` 标签 `启用侧栏样式修正` / `显示模型徽章`、失败播报 `复制失败` 与文档一致；③ 特异度——按 `.armed` 作用域复算几何 (0,3,0)、槽排布 (0,4,0)，整改后文档一致。
- 清单与保留内容：`package.json` 仅在 `files` 的 `README.md` 后追加 `"README.en.md"`，原有 `lib` / `cordis.patch.yml` / `README.md` / `locale` 保留，版本 0.16.0 与其余字段未改；未发现该包测试读取 README 固定行位。
- FINDINGS：
  1. 初评 Important（已关闭）：主题文档 L22 特异度旧口径，已按 `.armed` 前缀更正为 (0,3,0)/(0,4,0)。
  2. 初评 Suggestion（已关闭）：主题文档 L10 历史补丁句已删除。
  3. FYI（边界外，非阻断）：`docs/limits/ui-plus.md:5,24` 与 `packages/dsh-ui-plus/package.json` 的 `description` 仍残留旧 `<style>` / `runtime style injection` 措辞；按需求 6.3/6.4 本任务不改 limits 或包描述其它字段。
- REMEDIATION: 无（接受为完成）。
- SUMMARY: 初评两项整改均已落地复验，双语成对、目标骨架、下沉映射、清单追加、源码口径校正与全部门禁通过，可接受任务 4.8。

## 证据明细

| 检查项 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 格式门禁 | `pnpm fmt:check`（worktree 内，整改后复跑） | RC=0，`All matched files use the correct format.`（767 文件） |
| 文档与清单门禁 | `node scripts/check-repo.mjs docs package-json` | RC=0，`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`，零条目 |
| 坐标门禁 | `node scripts/check-repo.mjs coordinates` | RC=0，零条目 |
| 占位与密钥 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 与密钥模式覆盖 README 中英、`package.json`、主题文档 | 零匹配（CLEAN） |
| 改动范围 | `git status --porcelain`、`git diff --stat 9c226a15` | 追踪仅 `README.md`（+43/-56）与 `package.json`（+1）；未跟踪为 `README.en.md`、`docs/projects/内部契约-ui-plus.md`、`task-back/impl-4.8.md`、`task-back/review-4.8.md` |
| `files` 差异 | `git diff -- packages/dsh-ui-plus/package.json` | 仅 `files` 追加 `"README.en.md"` 一行；其余字段与版本未改 |
| 头部/骨架/围栏 | Python 围栏感知解析两份 README（初评） | L1/L3/L5/L7/L9 顺序与精确文本正确；H2 序列中文 `安装/功能/配置/已知限制/开发`、英文 `Installation/Features/Configuration/Known limitations/Development`；标题层级序列一致；4 个围栏 info 与正文逐字相等；版本 v0.16.0 一致 |
| 链接可达 | Python 解析三份文档全部相对链接并 `Path.exists()`（初评） | README 中英各 6 条、主题文档 3 条全部可达 |
| 内部细节残留 | grep 关键词：`src/`、`tests/`、`.ts`、`.tsx`、`.css`、`<style`、`ARMED_CLASS`、`CONFIG_DEFAULTS`、`listConfigurableProviders`、`modelDirectories`、`选择器`、`命名空间`（初评） | README 中英均为空集 |
| 整改复验 | 读 `docs/projects/内部契约-ui-plus.md:1-30`；对照 `ui-plus.module.css:7-26` | L10 历史句已删；L22 为「含 `.armed` 作用域前缀后，几何三条 (0,3,0)，槽排布一条 (0,4,0)」，与现行选择器一致 |
| 校正依据 | 读 `styles.ts`、`ui-plus.module.css`、`ui-plus-fields.ts`、`i18n/index.ts`、`index.ts`、`config.ts`、`register.ts`、`ui-plus-settings-card.tsx`、`contracts.ts`、`provider-display.ts`、`model-badge.tsx`、`badge.module.css`、`tests/client/behaviors/styles.spec.ts` | 静态 CSS Module + `.armed` 激活类名、卡序 enabled→modelBadge、标签/播报文案与 README 一致；主题文档 §2/§3/§4 的装配、兜底链、复制反馈、配置契约与源码/测试路径均有源码/测试实位 |
| 基线内容对照 | `git diff 9c226a15 -- packages/dsh-ui-plus/README.md` | 旧选择器表、徽章内部行为细节、配置内部契约细节、源码/测试路径均已下沉；安装/生效/回滚、功能、配置字段表与 YAML、开发说明保留 |
| 回执文件 | 读 `task-back/impl-4.8.md` | 含 STATUS/TASK/RC/EVIDENCE、变更摘要、命令 RC 与失败条数、改动文件清单；本次仅更新 `task-back/review-4.8.md`，未改产品文件或 `tasks.md`，未 `git add` / `git commit` |
