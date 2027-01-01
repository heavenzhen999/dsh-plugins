# AGENTS.md · DSH Plugins

本仓是 DSH（DeepSeek Harness）插件集合，pnpm workspace + TypeScript。

## 工作区约定

- 包在 `packages/` 下，一包一插件；共享 UI 基建在 `packages/dsh-plugin-shared`。
- 版本号唯一真源是各包 `package.json`。
- 目录与文件改动照 [项目结构](docs/项目结构.md) 的速查树和同层已有包写；不要通读 `.repo-lint.yaml`，用 `pnpm check:repo` / `check:all` 的报错定点纠偏。
- 文档入口：机制看 `docs/规范维护.md`，门禁看 `docs/门禁规范.md`，条款看 `docs/standards/README.md`，项目说明看 `docs/projects/`。
- 文件头 JSDoc 写简短综述（通常 2–4 行）；格式与判据头细节按 `R-DOCS-MODULE-JSDOC`、`R-GOV-RULE-FILE` 与 `docs/规范维护.md` §2.3。
- 规则面改动单独成 spec / 提交：条款与规则载体（`docs/standards/**`、`.repo-lint.yaml`、`docs/项目结构.md`、`docs/门禁规范.md`、`docs/规范维护.md`、本文件）、登记、判据与自测，以及为满足新规则所必需的既有代码迁移（移动、改名、导入、测试同步等）都算同一规则面，
  须同批完成并保持门禁通过；不得夹带新功能、缺陷修复、版本发版或无关重构。
- 新增规则先写条款、判据和负例，再迁移现有代码；负例可用临时文件验证，不提交空白生产文件占位。
- 规格实现进度与验收证据分离：`spec.json.phase` 与 `tasks.md` 任务勾选只表示实现进度，不是验收证据；后续规格收口时把已有最终结论、日期与证据路径写入 `spec.json.validation`（`final_verdict`、`final_closed_at`、`final_closeout`），口径见 [规范维护](docs/规范维护.md) §6.1。

## 第三方与合规

改动下列内容前先读 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) 的「合规场景与开发提醒」并同步声明：

- 复制或改写第三方源码、接口/类型、样式数值、规则/模板或文档时，先确认许可证并保留版权与许可文本；新增来源登记到该文件及受影响包的 `THIRD-PARTY-NOTICES.md`。
- 新增或替换音频、图标、截图或 AI 生成素材时，登记来源、服务/模型/音色、日期与授权依据，并核对再分发许可与 AI 标识要求。
- 涉及产品名、品牌、兼容性菜单或截图时只作事实性指称，不暗示官方关联或背书；不打包第三方品牌图标。
- 修改 `.kiro/settings/**`、`.kiro/specs/**` 或发布面（新增包、`files`、`LICENSE`、`THIRD-PARTY-NOTICES.md`、共享库文件）时，保留 cc-sdd 声明、使用 `~/...` 或仓内路径，不留本机绝对路径，并同步 `docs/项目结构.md` 与 `.repo-lint.yaml`。

## 验证

- `pnpm install --frozen-lockfile`（worktree 内首次开工必跑）。
- 单包测试：`pnpm -C packages/<pkg> test`（`-- <name>` 过滤不生效，恒跑全包）。
- 提交前跑 `pnpm check:all`（`pre-push` 同款全量门禁）。
- PR 一律 merge commit，不 squash / rebase。
