---
STATUS: READY_FOR_REVIEW
TASK: 3.2 徽章组件：三段展示、主会话判定与复制
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-3.2.log
---

## 变更摘要

- `model-badge.tsx` 重写为「取值时序 + 前置门 + 复制交互」三层：三段名称交 `resolveBadgeNames`（2.1），行文案交 `formatModelLine`，两行文本交 `buildModelCopyText`（2.2）；删掉 `toUpperCase()` 临时归一（技术债 a），第二行标识改由 `resolveEffort` / `modelDisplayName` 给出。
- 前置门五条短路为零占位：`useSessions` 缺失、行缺失、投影缺失、`modelSelection` 双 null、两段皆空；另加 `mode === 'never'` 与「`mainOnly` 且 `row.parentId` 非空」两条，均 `return null` 不留容器。
- 显示名异步替换保留（首帧投影标识 → 落地显示名），落地键扩为 `sessionId::provider::model::effort`；目录订阅触发一次重取值，缺目录时自愈（目录晚到补上显示名与默认等级）。
- 复制：按钮作容器直接子节点（`> .badgeCopy`），播报位在容器外带裸类 `badgeLive`；写 `buildModelCopyText` 两行；成功切对勾 + 播报、1500ms 回默认；`ok=false` 与 reject 同路只播报不改图标；在途哨兵拦重复点击；切会话/换路由清定时器并回 idle。
- `contracts.ts`：`SessionRowLike` 增 `parentId`（主会话判定的唯一依据，不读 `origin`）；`ModelBadgeProps` 增 `mode?` / `readCatalog?` / `subscribeCatalog?`，`ModelBadgeMode` 以 `import type` 复用 `shared/config.ts` 单一真源。
- 用例由 12 例扩到 31 例（覆盖票面八项清单 + 三种回落 + 订阅自愈 + 六个前置门），全包 178 → 197 条无删减。
- 未碰入口门控与槽位注册（4.1 承接，`mode` 缺省按需求 3.5 取「显示」，故 `index.ts` 无需改动即通过类型检查）、未碰 session id 下线（4.2）、未碰设置卡；未改 `tasks.md`、未创建提交。

## 证据明细

- RED（TDD 强制）：组件未实现时 `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` **RC=1**，**16 条新用例失败 / 181 条通过（共 197）**；失败原因均为功能缺失（三段顺序断言失配、复制按钮未渲染、`mainOnly` 未拦截），非笔误。全文见 `task-back/impl-3.2.log` 第 1 段。
- GREEN：同命令 **RC=0**，`Test Files 14 passed (14)` / `Tests 197 passed (197)`（基线 178，+19 = 本票新增用例，无删减无放宽）。见 log 第 2 段。
- 类型：`pnpm -C packages/dsh-ui-plus typecheck` **RC=0**（无输出）。见 log 第 3 段。
- 格式：`npx oxfmt --check` 三个改动文件 **RC=0**（printWidth 120）。见 log 第 4 段。
- Lint：仓 lint 本体 `oxlint --deny-warnings` 扫 `src/client/badge` 与 `tests/client/badge` **RC=0**（无输出）。`npx eslint` 为环境故障（npm cache 权限、且本仓无 eslint 配置），已改用仓内 `oxlint`。
- 可观察完成三项：① 组件用例全绿（197/197）；② 父会话行渲染结果为 `null`（`仅主会话 > 行带父会话标识时不渲染，且零占位`，断言 `container.innerHTML === ''`）；③ 连点两次只触发一次剪贴板写入（`复制 > 在途连点两次只触发一次写入`，断言 `writeClipboardCalls` 长度 1）。
- 改动面：`git status --porcelain -uall` 为 `contracts.ts`(M) / `model-badge.tsx`(M) / `tests/client/components/badge/model-badge.spec.tsx`(M) 三个文件 + 本回执与 log；`.log` 命中 `.gitignore` 不入库。
- 一处取证瑕疵（已在 log 第 1 段可见）：首轮 GREEN 有 1 条用例红，原因是我的断言写窄（目录晚到后同时补上 `defaultEffort: medium`），按「测试反映正确行为」改为含等级段后转绿，未放宽实现要求。
- 结论：需求 1.1–1.7、2.1、2.3、3.2、3.3、4.1、4.5–4.8 在组件侧闭合；入口门控（4.1）与 session id 下线（4.2）的 wiring 仍待后续票，本票未越界。
