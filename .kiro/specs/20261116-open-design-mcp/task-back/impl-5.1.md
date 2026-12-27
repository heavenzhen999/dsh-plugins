---
STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: 0
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/validate-full.md
---

# 任务 5.1 回执：全量套件与覆盖矩阵（收尾校验票｜含第 1 轮评审整改）

## 变更摘要

- **交付物**：`task-back/validate-full.md`（167 行，首行 RC/失败清单、末行退出码）与本回执。第 1、2 轮评审的整改均已落地（第 1 轮两条 Important；第 2 轮一条 Important + 两条 Suggestion）；按放宽后的边界同批修了两处**纯文档**（README、design.md），**未改任何代码与测试**。
- **A. 报告六条修正（全部落地）**：① 6.3 行改判为「满足（7 项经裁定遗留见 `docs/todo/20261118-open-design-mcp-设计稿对齐.md` #1–#7，均标 `MANUAL_VERIFY_REQUIRED`）」，并举可核偏差 `card-model.ts:172`（已连接摘要仍取 `command`，因 `StatusView` 无 `endpoint`，即 todo #3）；② 未满足项与结论两处保留「无未满足」并补 6.3 遗留说明；③ 未验证清单与点名节扩为「3.1 运行期前缀 + 6.3 遗留 7 项（是否阻断交付由控制器裁决）」；④ `:22` 证据自证改指日志**第 20 行**（19 是节头），条数归因改为「**24 是派发 prompt 笔误**，`requirements.md` 与 `tasks.md:226` 实列 25 个」；⑤ 6.2、5.3 两行的假挂靠已删/改写（`routes/index.spec.ts:293` 属 4.x，`probe-result*.spec` 是实现侧用例、不测 6.2 的稿覆盖面）；⑥ `§3.4` 定级 **Important**、`§3.5` 定级 **Suggestion**。
- **B1. README 就地改写**（`packages/dsh-open-design-mcp/README.md`）：首段改已落位实况；安装节补 peer 下界 `>=0.2.2-rc.4` 与「宿主低于该版本被兼容性校验拒绝」；功能节按八项已落位面重写并删去「尚未落位」整节。第 3 行 blockquote、五节节名、`sh` 块首行注释 `# 仓库根` 未动。
- **B2. design.md 补文件面**（`design.md:130/136/141/147` 四个目录节点各挂文件清单）：补齐 `behaviors/assembly.ts`、`shared/routes.ts`、`routes/shared/route-face.ts`、`client/settings/{card-api,card-model,parse-preview,probe-result}` 七件。**未插入新行**——`src/` 与 `tests/` 有 38 处 `design.md:<行号>` 引用（`:233`/`:541`/`:559–561`/`:596`/`:622`），插行会让这些引用整体漂移而本票不得改代码与测试；故用节点注记，`design.md` 保持 680 行，被引行号逐一复核未变。
- **第 2 轮三处**：① 报告「证据新鲜度」改为「代码与测试零改动；本票同批改 `README.md` / `design.md`（落在 `fmt:check` / `check:repo` 扫描面内），已补跑四项全 RC=0；`lint` / `typecheck` / `build` / `check:git` 未重跑；未重跑 `check:all`——其 9/9 只背书 `f4cc1fe` 那次提交」，删去「git status 空」；② `src/` 计数改为实测 **25 个 `.ts`/`.tsx`**（另 1 个 `.module.css`，`client/settings/` 六件），枚举自身即 25 项、与计数自洽；③ README 两处未来时清掉——`tests/stubs/` 两件替身改为「已实存」，`apply()` 注册改为「只由代码在 `apply()` 内注册（`src/index.ts:102`）」。
- **结论不变**：`MANUAL_VERIFY_REQUIRED`；未满足需求 ID **无**；未验证 **3.1** + **6.3 遗留 7 项**；受阻要件仍是 peer 下界与宿主 `0.2.2-rc.2` 不匹配。
- **门禁**：全量证据仍复用 `logs/validate-full.log`（未重跑 `pnpm check:all`）；本次改文档后补跑的四项全绿：包测试 224 例通过、`check:repo`、`check:standards`、`oxfmt --check packages` 均 RC=0。

## 证据明细

| 项 | 证据 |
| --- | --- |
| 全量门禁（复用） | `task-back/logs/validate-full.log:762–770`（ok × 9）、`:772`（`check:all 通过（9 项）`）、`:289–292`（本包 20 文件 / 224 用例） |
| 证据来源自证 | 日志 `:20` 记「最近提交：设计稿对齐复核」= 父提交 `07e665a`，即 `f4cc1fe` 的 pre-commit；`HEAD = f4cc1fe` |
| 本轮包测试 | `logs/impl-5.1-test-r3.log`：`Test Files 20 passed (20)` / `Tests 224 passed (224)`，RC=0（第 1 轮 `impl-5.1-test.log` 同结论） |
| 本轮仓检 | `logs/impl-5.1-check-repo-r3.log`（`扫描 18 段 / 10 包`，RC=0）、`logs/impl-5.1-fmt-check-r3.log`（仓级 `pnpm fmt:check`：624 文件格式合规，RC=0）、`logs/impl-5.1-check-standards.log`（`19 个族登记`，RC=0） |
| README 锚点未动 | 第 3 行仍 `> 当前版本：**v0.1.0**`（`tests/version.spec.ts:38` 行号断言在 224 例中通过）；五节节名与三处 `# 仓库根` 保持；「尚未落位 / 空实现 / 不产生任何运行时效果」grep 归零 |
| design.md 行号未漂移 | 编辑前后均 680 行；`:233`（2.3 追溯行）、`:541`（ProbeOutcome 成功支）、`:559`（status 端面）、`:596`（保存前校验）、`:622`（契约表）逐行内容与引用一致 |
| 6.3 遗留出处 | `docs/todo/20261118-open-design-mcp-设计稿对齐.md` #1–#7，文件头声明七条全部 `MANUAL_VERIFY_REQUIRED`；#3 即「`StatusView` 无 `endpoint`，摘要只能以 `command` 顶替」 |
| 6.3 可核偏差 | `src/client/components/settings/card-model.ts:172`（`return status.command ?? t(KEY.statusIdle)`）；字典 `statusConnectedHint` 要 `{endpoint}`（`i18n/index.ts:157`） |
| 覆盖矩阵 | 报告 §二 25 行（1.1–1.4 / 2.1–2.5 / 3.1–3.5 / 4.1–4.4 / 5.1–5.4 / 6.1–6.3） |
| 未改代码与测试 | `git status --porcelain -uall` 仅 README、design.md 与两份 task-back 报告 |
