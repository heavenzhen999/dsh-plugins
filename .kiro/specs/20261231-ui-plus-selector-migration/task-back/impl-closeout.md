---
STATUS: READY_FOR_REVIEW
TASK: CLOSEOUT
RC: 0
EVIDENCE: task-back/verify-manual.md
---

# Impl — 收口票：隔离实机目视证据回填与结论改判

## 变更摘要（≤10 行）

1. 用户已授权的隔离 DSH 实例补做已完成：构建本 worktree 产物 → 装隔离 profile → 启动 → 浏览器实测，五项目视全部「通过」。
2. `verify-manual.md`：状态由「未做 5/5」改为「通过 5/5（隔离 DSH 实例）」；§一 改为执行环境与隔离说明（新实例 + 迁移前旧基线实例对照）；§二/§三/§四 写入实际读数与运行时冒烟；§五 改为补做记录与残余。
3. `validate-full.md`：结论 `MANUAL_VERIFY_REQUIRED` → `GO`；覆盖矩阵 `1.1`/`1.4`/`1.5`/`1.6`/`3.4` 改「满足」；统计 18 满足 / 5 待人工 → **23 满足 / 0 待人工**；未满足项汇总改 0 条。
4. `verify-5.2.md`：`STATUS` → `VERIFIED`、`GAPS` → 无、§四 结论 → `GO`、需求覆盖 23/23；时效性备注与改判记录改写，不再作为现行结论。
5. `verify-5.3.md`：同步「同一份证据」表（5.2 改 `VERIFIED`/`GO`，新增收口一行）、去写死行号、末段残留清零。
6. 全部改动只在 `task-back/**` 的 4 份 md + 本文件；**未改**源码 / 测试 / 正式文档 / `tasks.md` / `spec.json`；**未** `git commit`。
7. 全量 `test` 与 `check:all` **未重跑**：代码 / 测试 / 正式文档自 5.1 证据后零改动，两次读数继续有效（仍是 5.1 那一次）。
8. 唯一残余：提问框那一项未自然触发真实 `QuestionComposer` 的 Agent 提问流程，改以「真实宿主类 `ggehTG_footerActions` 反例 + S1 全页命中集合 = 1」验证，不阻塞 `GO`。

## 证据明细

| 项 | 内容 |
| --- | --- |
| 原始读数（唯一事实来源） | `/tmp/ui-plus-verify-measurements.md`（控制器实测采集，本票只做转写，不新造读数） |
| 隔离实例 | `DSH_HOME=/tmp/dsh-uiplus-verify-home`、profile `verify`（宿主自带 web 模板初始化）；`pnpm -C packages/dsh-ui-plus build` → `RC=0`，`lib/client.js` 含新选择器 `data-slot="sidebar.footer.action"`；`pnpm install:local --profile verify` 装 8 个本仓插件；`dsh --profile verify --host 127.0.0.1 --port 3080 --no-open`；浏览器 `127.0.0.1:3080`（token 不入文档），弹窗关闭、未登录、未用凭据；viewport 1440×900；`<html>` 带 `_9pT6Tq_armed` |
| 旧基线实例 | `/tmp/dsh-uiplus-verify-old-home`；`@heavenzhen999/dsh-ui-plus` 链接到主工作区包（`lib/client.js` 仍为迁移前选择器，含 `footArea` / `footerActions`）；`127.0.0.1:3081`，同视口、同弹窗状态 |
| 关键读数 · 展开态 | logoRow height 44px（`auto`）/ margin-bottom 0px / rect 8,6,264,44；New Session 30px / 0 2px / 4px 16px / rect 14,50,252,30；footer flex column + gap 4px + rect 8,806,264,48，槽为直接子元素，armed 三条规则 `matches()` 均 true（计数 1/1/1）；settingsArea rect 8,854,264,40 与旧基线完全相同 |
| 关键读数 · 槽 occupant | 槽内 2 个 wrapper（`ui-cordis` 空、`cost-panel` 1 个可视按钮 264×48）；注入第二 occupant 后首 y=778 h=48、次 y=830 h=24、gap 4px、容器 76px，移除后回 48；旧基线同读数 778 / 830 / gap 4 / 76 |
| 关键读数 · 折叠态 | collapsed root 55×900；三条 armed 规则计数 0/0/0；logo 36px / margin 0 0 12px、New Session 36px、footer 0×0 row；旧基线完全相同；展开后 rect 全部恢复 |
| 关键读数 · 提问框 | 全页 `[class*=footerActions]` 计数 1、S1 命中数 1（注入前后均 1）；宿主真实类 `ggehTG_footerActions`（`QuestionReplyView.module.css`，`gap:12px`、无 `flex-direction`）反例注入后 computed row + gap 12px 且 S1 不匹配，侧栏仍 column；实际输入工具栏 `JZLxKW_tools` row（新旧一致）。口径如实：属真实宿主类反例对照，不是真实 Agent 提问流程触发 |
| 运行时冒烟 | 启动成功、UI 与侧栏 / 输入框渲染、加载的合并插件请求含 `@heavenzhen999/dsh-ui-plus/client.js`、armed 生效；console 仅 2 条 `Failed to load resource: 400`，网络定位 `POST /api/dsh-git-worktree/worktrees [400]`（属 dsh-git-worktree，与本包无关）；无未捕获异常、无其它错误请求 |
| 更新的文件（4 份） | `task-back/verify-manual.md`（状态与全套读数）、`task-back/validate-full.md`（结论 `GO` + 矩阵与统计）、`task-back/verify-5.2.md`（`VERIFIED` / `GO` / `GAPS: 无`）、`task-back/verify-5.3.md`（同证据表与计数同步）；另新增本文件 |
| 文档门禁 | `pnpm check:docs` → `RC=0`（扫描 12 项）；`pnpm fmt:check` → `RC=0`。注：`.kiro/**` 不在 `check:docs`（`**/*.md` + `!.kiro/**`）与 `.oxfmtrc.json` `ignorePatterns` 的覆盖内，故该 `RC=0` 不构成对这些 `.kiro` 文档内容的校验——如实报告，不据此声称本票文档已被门禁覆盖 |
| 边界 | 未改源码 / 测试 / 配置 / 正式文档 / `tasks.md` / `spec.json`；未 `git commit`；未重跑全量套件或 `check:all`；未重启或停止实例；未向共享 profile 安装插件；文档内无 token / 凭据、无本机绝对路径 |
| 结论 | `GO`：23 满足 / 0 待人工；1.1 / 1.4 / 1.5 / 1.6 / 3.4 由隔离实例运行时证据补足 |
