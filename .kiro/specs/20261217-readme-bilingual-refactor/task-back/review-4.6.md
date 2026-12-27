---
STATUS: DONE
TASK: 4.6
RC: 0
EVIDENCE: task-back/review-4.6.md
---

## 评审摘要

- VERDICT: APPROVED（无 Critical / Important 发现；2 条 Suggestion 非阻塞）
- 机械检查：复跑 `pnpm fmt:check` RC=0（765 文件格式正确）；`node scripts/check-repo.mjs docs package-json` RC=0、`check:repo通过（扫描 2 段 / 9 包）` 零条目；`node scripts/check-repo.mjs coordinates` RC=0 零条目；改动文件 `TBD/TODO/FIXME/HACK/XXX` 与密钥模式 0 命中；RED 阶段 N/A（纯文档迁移与清单追加，无行为改动；prompt-hub 既有测试不读取 README，无需同批适配）。
- 改动范围：基线 `65a595e6` 下追踪改动仅 `packages/dsh-prompt-hub/README.md`、`packages/dsh-prompt-hub/package.json`；未跟踪仅 `packages/dsh-prompt-hub/README.en.md`、`docs/projects/内部契约-prompt-hub.md`、`task-back/impl-4.6.md`；未改源码、版本、limits、locale、规则条款、`scripts/**`、其他包或 `tasks.md`，三段 Boundary 全部落在范围内。
- 头部与成对：中英文均 L1 一级标题 → L3 精确切换行（`简体中文 | [English](README.en.md)` / `[简体中文](README.md) | English`）→ L5 版本 blockquote（`> 当前版本：**v0.16.0**` / `> Current version: **v0.16.0**`，均在首个二级标题 L9 之前）→ L7 非空定位段 → L9 首个二级标题；版本号与 `package.json.version`（0.16.0）一致；标题层级序列（剔除围栏内 `#` 注释）与出现顺序一致（H1 + 5 个 H2），2 个 `sh` 围栏代码块（安装 L13–20、开发 L46–52）语言标记与正文逐字一致。
- 骨架与 limits：中文二级节依序 `安装 / 功能 / 配置 / 已知限制 / 开发`，英文 `Installation / Features / Configuration / Known limitations / Development`；必备节齐备、无骨架外二级标题，`其他` 按无内容整节省略；`已知限制` L42 与 `Known limitations` L42 均含可达的 `../../docs/limits/prompt-hub.md` 相对链接。
- 下沉与唯一真源：新建 `docs/projects/内部契约-prompt-hub.md`（76 行）L3 定位 blockquote、L4 `本文**不是条款载体**` 声明，与 `docs/projects/设计稿.md` 体例及先前 `内部契约-open-in-editor.md` 一致；§1–§6 覆盖词库文件路径与存储格式、host 路由与 8 码错误面、配置与设置卡内部契约、客户端面板/剪藏内部契约、六面布局与包内结构、源码与测试布局；抽查 `PROMPT_HUB_API.prompts = '/api/dsh-prompt-hub/prompts'`、8 个错误码、`CLIP_BODY_MAX_LENGTH = 8000`、`tests/` 目录清单均与源码一致；文内 4 条相对链接均可达；README 正文已无 `prompts.json`、`/api/`、`src/`、`tests/`、`cordis.patch.yml`、`registerBundleConfigPage`、`CONFIG_DEFAULTS`、`schemastery`、`六面`、`POST /polish` 等内部细节（仅保留面向使用者的 `$DSH_HOME` 默认 `~/.dsh` 配置路径）。
- 内容保留与清单：面向使用者的功能、安装（含重启说明）、设置卡说明（字段表 + 卡面行为）、配置字段表（`promptButtonEnabled` 与默认值/说明）、开发命令全部保留且与中文镜像对应；`package.json` 仅在 `files` 的 `README.md` 后追加 `README.en.md`，原有 `lib` / `cordis.patch.yml` / `README.md` / `locale` 条目保留，其余字段未改。
- FINDINGS：
  1. Suggestion（非阻塞）：`packages/dsh-prompt-hub/README.en.md:26` 将中文「以空词库可读态启动」译为 `opens in a read-only empty state`，引入「只读」语义；按主题文档 §1，缺失/损坏状态仍可写入（新建条目会写盘，损坏原件先备份为 `.corrupt-<ISO>`），英文读者会误以为不可新增；建议改为 `empty readable state`（或等价准确表述）。
  2. Suggestion（非阻塞）：`packages/dsh-prompt-hub/README.md:38` / `README.en.md:38` 的「编辑只改草稿，保存的唯一入口是宿主配置页底部的操作行」与主题文档 §3 L40 措辞近似逐字重复；其属面向使用者的设置卡说明，但可按 4.5 评审口径进一步收紧唯一真源（主题文档只留实现层事实，README 只留使用者可见行为）。
- FYI：
  1. 基线 `其他` 中「版本 lockstep」「不新增第三方依赖」为仓级标准/约定（`docs/standards/README.md` 的 lockstep 条款族、`docs/limits/prompt-hub.md` 版本行与主题文档 §5/§6 的 `src/version.ts`、`tests/version.spec.ts` 引用仍在），按设计「`其他` 可省略」未保留，不构成包内唯一事实丢失。
  2. 主题文档 §1 记录词库路径为 `$DSH_HOME/prompt-hub/prompts.json`，较基线 README 的 `~/.dsh/...` 更准确，属对基线简写的纠正。

## 证据明细

| 检查项 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 格式门禁 | `pnpm fmt:check`（worktree 内） | RC=0，`All matched files use the correct format.`（765 文件） |
| 文档与清单门禁 | `node scripts/check-repo.mjs docs package-json` | RC=0，`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`，零条目 |
| 坐标门禁 | `node scripts/check-repo.mjs coordinates` | RC=0，零条目 |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 覆盖中英文 README、`package.json`、主题文档 | 零匹配（RC=1，CLEAN） |
| 密钥模式 | `grep -nEi 'sk-…\|ghp_…\|AKIA\|api_key\|apikey\|secret:\|password\|token:'` 覆盖同上文件 | 零匹配（RC=1，CLEAN） |
| 改动范围 | `git status --porcelain`、`git diff --name-status 65a595e6` | 修改仅 `packages/dsh-prompt-hub/README.md`、`packages/dsh-prompt-hub/package.json`；未跟踪仅 `README.en.md`、`docs/projects/内部契约-prompt-hub.md`、`task-back/impl-4.6.md` |
| `files` 差异 | `git diff 65a595e6 -- packages/dsh-prompt-hub/package.json` | 仅 `files` 在 `README.md` 后追加 `"README.en.md"`；其余字段、版本 `0.16.0` 未改 |
| 头部/骨架/围栏 | Python 解析两份 README | 中英头部 L1/L3/L5/L7/L9 结构一致；H2 序列中文 `安装, 功能, 配置, 已知限制, 开发`、英文 `Installation, Features, Configuration, Known limitations, Development`；2 个 `sh` 围栏逐字相等 |
| 链接可达 | `test -e` 核对 README 与主题文档相对链接目标 | `docs/limits/prompt-hub.md`、`docs/projects/内部契约-prompt-hub.md`、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/standards/README.md`、`docs/projects/配置页整包配置槽契约.md` 均存在 |
| 内部细节残留 | `grep -nE '/api/\|/host\|src/\|tests/\|prompts.json\|cordis.patch\|registerBundleConfigPage\|CONFIG_DEFAULTS\|schemastery\|六面\|host 路由\|POST /polish\|~/\.dsh'` | README 中英仅命中 `~/.dsh`（面向使用者的配置路径说明），其余零命中 |
| 事实抽查 | 对照 `src/shared/protocol.ts`、`src/shared/config.ts`、`src/client/components/panels/clip-action-capture.ts`、`tests/` 目录 | 路由常量、8 码错误面、默认值、剪藏 8000 码点上限、测试目录清单与主题文档一致 |
- 完整命令输出落 `/tmp/review46-docs.log`、`/tmp/review46-fmt.log`、`/tmp/review46-coord.log`，未纳入版本库；评审未修改任何产品文件或 `tasks.md`，未 `git add` / `git commit`。
