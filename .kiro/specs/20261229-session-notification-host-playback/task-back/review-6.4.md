---
STATUS: APPROVED
TASK: 6.4
RC: 0
EVIDENCE: task-back/review-6.4.log
---

## 变更摘要（裁决）

round 2 通过。上一轮两处致驳项均已按 REMEDIATION 修好并复核：`README.en.md` 六个标题还原英文（`## Installation` / `### Local mode` / `### npm mode` / `## Features` / `## Configuration` / `## Other`，第 10/12/40/56/70/104 行），与 HEAD 的同名标题逐字一致；英文侧全文件 CJK 行数仍为 9（语言导航、bash 注释、yaml 片段注释），与 HEAD 相同，未引入新的语言回归。中英 README「系统提醒」条都补上了原生回退（无 `role=notify` 页面连接或投递失败 → Electron 通知优先、其后 macOS / Linux / Windows 命令桥；都不可用或权限缺失则静默跳过、不影响声音），并写明「页面全部关闭即走这条路径」，与 `system-notifier.ts:129-149` 的「客户端优先 → 原生回退 → 失败静默」一致。`impl-6.4.md` 的 `R-DOCS-BILINGUAL`「同标题」误述已改为规则实际口径（只比较块级结构与节点标签），并新增 §五 整改记录。

代码面维持上一轮的核实结论，无一改动：`shared/config.ts` 只剩 `ENTRY_ID`、`CONFIG_DEFAULTS`（按序）；`REPEAT_INTERVAL_MINUTES` 落 `fields.ts`，全仓引用无一处仍走旧路径；`shared/types/config.ts` 只剩 `ConfigValues` / `Config` 两接口，`RepeatIntervalMinutes` 在 `domain.ts` 并由 `types/index.ts` 再导出，三处消费方导入同步；shared README 三条使用方清单与机械门禁的实际导入一致；`.research/` 已移出仓库、三份文件完整留在 `/tmp/dsh-session-notification-research-20261230/`；design 的 File Structure Plan / Modified Files 与实现文件对齐且无本机绝对路径。

## 机械检查（轮 2 独立自跑）

| 项 | 命令 | 结果 |
| --- | --- | --- |
| 全量门禁 | `pnpm check:all` | `RC=0`，15 项 `ok`，末行「check:all 通过（15 项）」 |
| 其中 docs / fmt | 同上（`ok check:docs` / `ok fmt:check`） | 绿 |
| 包测试 | 同上（`ok test`） | `Test Files 24 passed / Tests 451 passed` |
| 类型 | 同上（`ok typecheck`） | 绿 |
| 占位/密钥 | `git diff` 新增行 grep `TODO\|FIXME\|TBD\|HACK\|XXX\|key\|secret\|token` | 0 命中 |
| 绝对路径 | `git diff` + `design.md` grep `/Users/` | 0 命中 |
| 布局 | `ok check:repo` | 绿（`.research/` 已不在仓库） |
| 边界 | 轮 2 改动面 | 仅两份包 README 与 `impl-6.4.md`；`src/**`、`tests/**` 与轮 1 完全一致 |

## 发现

- **F1（Important，已修）**：`README.en.md` 六个英文节标题曾被译成中文（第 10/12/40/56/70/104 行）。现为英文，与 HEAD 逐字相同；`R-DOCS-BILINGUAL` 的 `normalizeNode` 对 `heading` 只保留 `{type, depth}`，还原后 `check:docs` 仍 `RC=0`，证实标题文本本不是门禁项。
- **F2（Important，已修）**：两语言 README 的「系统提醒」条原只写「桌面系统通知 / Web 浏览器通知」，与同段「页面全部关闭仍照常」及宿主原生回退相矛盾。现已补回退链与静默边界，措辞与 `src/host/behaviors/system-notifier.ts:129-149`、`design.md:506-507`、`docs/limits/session-notification.md:9,36-37` 三处口径一致。
- **F3（Suggestion，非阻塞）**：配置表里 `systemNotification` 的短说明仍是「桌面端系统通知 / Web 端浏览器通知」（`README.md:81`、`README.en.md` 对应行），是详条回退说明的缩写；单独读表格会漏掉原生回退。属摘要口径，可留待后续版本顺手收敛，不构成本票缺陷。
- **F4（FYI）**：`pnpm fmt` 的 6 文件口径与报告一致（4 个本票已改文件 + 2 个既有未格式化测试文件），逐行核对纯换行/缩进、无语义改动；两文件在 4.2/6.3 提交里被改过并留下 fmt 红，属「本特性引入的静态门禁红」，修复正当。
- **F5（Suggestion）**：设置卡 i18n 标题仍是「声音提醒」（`src/client/i18n/index.ts:79`），README 引用的是该实际 UI 文案，故不算错，但与「宿主判定 + 播放 + 系统通知」的新定位已有命名落差；改名属 i18n 面、超出本票边界，建议记入 7.x 或后续版本。

## 结论

`_Boundary: Docs, Shared Config, Shared Types_` 内收口完成，需求 7.1 / 7.6 的文档面一致性与静态门禁证据均为新鲜（`check:all` 在最后一次改动之后重跑）。无占位、无密钥、无越界功能改动、未改 `tasks.md`、未提交。
