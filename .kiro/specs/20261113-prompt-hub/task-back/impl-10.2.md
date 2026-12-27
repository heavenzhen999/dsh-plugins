---
STATUS: DONE
TASK: 10.2
RC: 0
EVIDENCE: task-back/verify-feature.md
---

## 变更摘要

- 本票只做断言与取证：新增 `task-back/verify-feature.md`、`impl-10.2.md`，就地覆盖 `task-back/verify-full.md` / `verify-full.log` / `verify-smoke.log`；**未改** `src/**`、`tests/**`、`tasks.md`、`design.md`、`requirements.md`。
- 收口重跑一次全量：`pnpm check:all` **RC=0**，9/9 步骤 ok，**4148 passed / 0 failed / 206 文件**（本包 **710 / 23**）；较过期证据 +1，恰是 10.1 新增的 keydown 用例。
- 运行时冒烟本次实跑：`pnpm smoke` **RC=0**（9 包真 boot、零未激活、根 303）；host 产物 `import('./lib/index.js')` RC=0，导出 `Config, apply, inject, name`。
- **结论：`MANUAL_VERIFY_REQUIRED`**（不是 `FEATURE_GO`），缺件两个、与 10.1 同源：① 运行时冒烟的浏览器侧（本包未装进 `~/.dsh/profiles/web`，本次实测清单无该条目）；② 跨任务集成的真机并存（未与上游 `0.17.3` 同装，无真机截图）。
- 三件已满足且各附一线证据：全量套件（RC=0 / 4148 / 本包 710）、需求覆盖（52/52 有实现位、未满足 ID 无）、设计与契约（树 37/37、组件 15/15、契约 6/6）。
- 10.1 的「全量证据过期」一条已关闭；新鲜度由 `git status --porcelain`=0 行 + `HEAD=9c59987` 支撑。
- 未做：真机浏览器交互与真机并存取证（环境前置缺失）、任何实现修改（本票只断言，发现缺陷只记录）。

## 证据明细

| 项 | 读数 | 落盘 |
| --- | --- | --- |
| 全量门禁 `pnpm check:all` | **RC=0**，9/9 ok，4148 passed / 0 failed / 206 文件，本包 710 / 23，`failed (` 命中 0 | `task-back/verify-full.log`（883 行，末行 `RC=0`）、`task-back/verify-full.md`（就地覆盖） |
| 运行时冒烟 `pnpm smoke` | **RC=0**，6/6 步，9 包真 boot、零未激活条目、根路径 303，19:04:10 落盘 | `task-back/verify-smoke.log`（末行 `RC=0`，就地覆盖） |
| host 产物加载 | `node --input-type=module -e "await import('./packages/dsh-prompt-hub/lib/index.js')"` → **RC=0**，导出 `Config,apply,inject,name`；`lib/*.js` 时间戳 19:00 | 一次性探针，命令与输出记在 `verify-feature.md` §2，未单独落盘 |
| 运行 profile 装载现状 | `grep -n 'prompt-hub' ~/.dsh/profiles/web/package.json ~/.dsh/profiles/web/cordis.yml` → **无输出** = 未装载 | 同上（`verify-feature.md` §2 / §6 缺件 A） |
| 需求矩阵 | `grep -cE '^\| [0-9]+\.[0-9]+ \|' validate-full.md` → **52**；未满足 ID 无；自动化位 51/52 | `task-back/validate-full.md` §8 / §9 / §10 |
| 契约抽读复核 | 13 码满键（`protocol.ts:64/103/117`）、取消 `{ok:false}`（`polish.ts:208`）、12000/8000/40（`polish.ts:241-242` / `clip-action-capture.ts:49` / `prompt-entry.ts:32`）、`PanelAnchorRect.source`（`panel-anchor.ts:58/61`） | `verify-feature.md` §4 |
| 设计对齐 | 树 37 / 实际 37 / 遗漏 0 / 幽灵 0（`review-10.1.md:13`）；实际文件数本次复读 `find` → 37；组件 15/15；边界 9 文件全在 Modified Files 内 | `verify-feature.md` §5 |
| 新鲜度 | `git status --porcelain` 0 行；`HEAD=9c59987a25d1c94a85907d085ae167d64ebc2b22`（18:58:31）；证据时刻 18:59–19:04 | `verify-feature.md` §7 |

**改动面**：`task-back/verify-full.md`（覆盖）、`task-back/verify-feature.md`（新）、`task-back/impl-10.2.md`（新）；`task-back/verify-full.log`、`task-back/verify-smoke.log` 为 gitignore 的原始输出（不入库）。

**未做的校验（不掩饰）**：① 真机浏览器交互三类（同宽贴合 ≤2px、真实 Tab 焦点循环、`mousedown` 折叠选区）——环境前置缺失，步骤已登记 `manual-verify.md`；② 与上游 `@sunjuntao/dsh-prompt-library@0.17.3` 真机并存——同上；③ 未复核缺评审的 4 票（1.1 / 1.2 / 1.3 / 2.1），打折项照旧声明。
