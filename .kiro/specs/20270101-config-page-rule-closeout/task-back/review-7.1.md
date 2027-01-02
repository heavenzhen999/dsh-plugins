---
VERDICT: APPROVED
TASK: 7.1
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 评审结论

- **判定：APPROVED（第 2 次评审，覆盖第 1 次的 REJECTED 结论）。** 第 1 轮驳回的四项证据完整性缺陷已逐条落实，`GO` 结论成立；本次只留三条不阻断的建议与一条 CONCERN 裁决。首段 `RC: 0` 指**评审期只读核实命令全部 RC=0**；两次评审均未重跑 `pnpm check:all` / `pnpm smoke`。
- **第 1 轮整改逐条核销（实读文件，不采信自述）**：
  1. **补记最终树文档门禁** —— 已落。`validate-full.md:58`（第 5 行，`/tmp/task-7.1-check-docs-final.log`，注明「晚于 `validate-full.md` 与 `impl-7.1.md` 的最后编辑」）与 `:59`（第 6 行，`/tmp/task-7.1-check-docs-final2.log`，注明其后仅回写本行与台账一行）；第 49、63 行的次数口径改为「`check:docs` 每轮文档改动各重跑，本轮共 5 次（基线 + 第 1、4、5、6 行）」。
  2. **口径互斥已消除** —— 已落。`validate-full.md:177` 改为「smoke 失败**未触发** `check:docs` / `check:all` 重跑；`check:all` 全程唯一一次；`check:docs` 的重跑只由文档改动驱动」，`impl-7.1.md:31` 同口径，两处一致。
  3. **smoke 首跑日志归属订正** —— 已落且未伪造。`validate-full.md:55` 明写「该路径的原始内容已被下一次重跑覆盖，首跑读数只留存于本表与 `impl-7.1.md` 的转述，不能按日志复核」，`:56` 标注现内容为重跑输出，`:62` 同步，`impl-7.1.md:25-26` 一致；不再把同一路径标成两次不同 RC。
  4. **枚举与 diff 范围表述** —— 已落。`:161` 逐项列出 `impl-*` 8 + 审计 2 + `review-*` 8 + `validate-full` 1 = 19、加 `tasks.md` 为 20，与实际 `git diff` 一致；`:86`（需求 2.5 行）改为「`:182` 起负例段替换 + 立据核查段整段重写，`git diff` hunk `@@ -179,20 +179,13 @@`，条款/派生约束/判定方式三段仅为上下文行」，与实测 diff 相符。
- **新鲜链是否成立**：成立且已显式声明边界。`check:docs` 的实际扫描面是 12 条 `R-DOCS` 规则（`scripts/check/r-docs/index.mjs` 的 `CHECKS`，覆盖 `docs/` 与 README 等），**不含 `.kiro/specs/**`**，因此在 13:34:51 那次门禁之后回写 `validate-full.md` / `impl-7.1.md` 不影响门禁有效性；唯一落在扫描面内的是台账 §8 新增的那一行（`:182`「最终文档门禁与证据订正」）。这属「文件记录自身运行」的固有一步滞后，已在 `validate-full.md:59` 显式声明，可作为收口边界接受；要零滞后只有一条路——把该读数只写在证据文件里、不写进 §8。
- **是否只触及允许文件**：是。`git status --porcelain` 仅 4 项：`M task-back/validate-full.md`、`M docs/todo/20261231-todo项状态汇总.md`、`?? task-back/impl-7.1.md`、`?? task-back/review-7.1.md`（本评审文件）；`tasks.md`、代码、测试、其它标准与台账零改动。`/tmp/task-7.1-check-all.log`（13:27）与 `/tmp/task-7.1-smoke.log`（13:28）mtime 未变，反证 `check:all` / `smoke` 未被重跑；新增 `/tmp/task-7.1-check-docs-final2.log`（13:34:51）内容为真实的 `check:docs通过（扫描 12 项）`，非伪造。
- **新引入的不一致（均不阻断）**：
  1. **[Suggestion]** `validate-full.md:185` 的证据清单仍写 `/tmp/task-7.1-{check-docs,check-all,smoke,check-docs-after,check-docs-final}.log`，**漏 `check-docs-final2`**，与 `impl-7.1.md:13`「并入证据清单」的自述不符；信息未丢（`:59` 表内已载该路径），属清单与正文的一行不一致。
  2. **[Suggestion]** 台账 §8 那行（`:182`）与 `validate-full.md:59` 的「其后回写只含本行」属实现者自述，机检不可复核（无中间快照）；已按可接受的口径记录为「声明 + 单步滞后」，不需再改。
- **CONCERN 裁决（台账 §4.6 悬空括注「（收尾门禁读数，收尾回填）」）：不构成任务 7.1 的阻断，只需登记为结项风险。** 依据三条：①任务 7.1 的授权改动面是 `validate-full.md`、`impl-7.1.md` 与台账 **§8**，§4.6 属任务 6 的 `N04AuditAndLedger` 面（已随 `5b11def`/`ed5a9f9` 提交），7.1 越权改写即边界外改动；②该括注语义是「`validate-full.md` 是收尾回填件」，不属「待复核 / 待整理」类未完成标记，与 §8「已完成回填」不构成事实矛盾（需求 3.3 禁止的是无结论的待办占位，不是描述性括注）；③`impl-7.1.md:35` 已把它登记为「属任务 6 的面、已登记给后续收口」，落地位置存在。建议在 7.3 收口时就地改写为「（收尾门禁读数，已完成回填）」，由持 §4.6 权限的环节执行，不由 7.1 代改。
- **需求覆盖复核**：29 条（1.1–1.4、2.1–2.5、3.1–3.5、4.1–4.5、5.1–5.5、6.1–6.5）逐条有实现位与测试位、状态为满足，**无空洞、无未满足项**；本任务 `_Requirements: 2.5, 4.5, 6.1, 6.2, 6.3, 6.4, 6.5_` 全部有可执行证据锚点（见下节抽查）。
- **结论**：`GO` 维持。可把 7.1 标为完成进入 7.2；唯一遗留是上文 Suggestion 1（一行清单）与 §4.6 的结项风险，两者都不改变门禁读数、不需要重跑 `check:all` / `smoke`（若改 `validate-full.md`，按其自身口径只需再跑一次 `pnpm check:docs`）。

## 证据

| 核实项 | 方法（只读） | 读数 |
| --- | --- | --- |
| 工作区身份 | `pwd` / `git rev-parse --git-dir` vs `--git-common-dir` | 链接 worktree `…/.dsh/worktree/worktree/auto-a86dc23c`，未在主工作区作业 |
| 改动面 | `git status --porcelain` | 4 项：`validate-full.md`、台账、`impl-7.1.md`、`review-7.1.md`；无代码/测试/`tasks.md` |
| 门禁日志真实性 | `cat` + `stat` | check:docs ×4（13:25 / 13:30:22 / 13:30:59 / 13:34:51）均 `扫描 12 项` RC=0；check:all 13:27 未变、唯一一次 `check:all 通过（15 项）`；smoke 13:28 未变、RC=0 四读数齐全 |
| 未重跑反证 | 日志 mtime 对比整改时点 | `check-all.log` 13:27、`smoke.log` 13:28 早于整改（13:34-13:35），证明 `check:all` / `smoke` 未重跑 |
| 新鲜链 | `stat` + 读 `validate-full.md:49,58,59,63,177` | 最终两次门禁 13:30:59 / 13:34:51；文件回写 13:35:09；`.kiro/specs/**` 不在 `check:docs` 扫描面（12 条 `R-DOCS` 规则覆盖 `docs/`、README），滞后仅落在台账一行且已声明 |
| 四项订正 | 读 `validate-full.md:55,56,58,59,62,63,86,161,177` 与 `impl-7.1.md:11-13,25-31` | 逐条落实，两文件口径一致，无伪造读数 |
| 台账 §8 | `git diff -- docs/todo/20261231-…` | 新增 4 条：合并轮读数独立化、规则 02 收口轮验证（12 项/15 项/307 文件/6284 用例/smoke 四读数/41=40+1）、证据与变更边界、最终文档门禁与证据订正（RC=0 + final2 路径 + 「check:all 与 smoke 未重跑」） |
| §4.6 CONCERN | `sed -n '98p'` + 权限面比对 | 括注「（收尾门禁读数，收尾回填）」仍在，属任务 6 面；判定非阻断，需 7.3 就地改写 |
| 需求锚点抽查（上一轮已核，本轮复核未变） | 读源码与用例行 | figma `fields.ts:26-27`、`settings-card.tsx:71`、`i18n/index.ts:63`；open-design `fields.ts:41-43`、`connection-view.ts:56`、`i18n/index.ts:112,122,123`；figma `settings-card.spec.tsx:436/449/457/463/477`；open-design `parameters-section.spec.tsx:212/221/233/240/247`、`connection-view.spec.ts:159` 与 `:252-254` 反向断言；`08-配置页.md:182/388-398/420-433`；`docs/limits/plugin-shared.md:52`；三份旧档 `:277`/`:63`/`:57` |
| 越界与残留 | 变更清单过滤 + 读 `plugin-config-page.tsx:229-268` | 共享包 / `package.json` / lockfile / `dsh-ui-plus` / `scripts/` / `.repo-lint.yaml` 零改动；无 `PLUGINS_ROW_CONFIG_SLOT` / `plugins.row.config` / `SettingsFieldRow.idPrefix` 实现；共享保存边界无注入残留 |
| 占位与密钥 | 40 个改动文件检索 | 源码/测试/标准/限制面 `TBD|TODO|FIXME|HACK|XXX` 0 命中；密钥模式 0 命中 |

**未执行（遵纪律）**：两次评审均未运行 `pnpm check:all`、`pnpm smoke`、任何包测试或全量套件，只读日志、规格、台账、条款与源码。

**遗留（不阻断结项，共两项）**

1. `validate-full.md:185` 证据清单补 `check-docs-final2`（或其措辞改为「另有第 6 行的 final2 日志」）；改后按其自身口径重跑一次 `pnpm check:docs` 即可，`check:all` / `smoke` 不重跑。
2. 台账 §4.6 括注「（收尾门禁读数，收尾回填）」→「（收尾门禁读数，已完成回填）」，由持 §4.6 权限的环节（7.3 收口或任务 6 面）执行；7.1 不代改。
