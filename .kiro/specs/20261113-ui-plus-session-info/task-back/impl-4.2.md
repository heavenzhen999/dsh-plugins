---
STATUS: READY_FOR_REVIEW
TASK: 4.2 下线 session id 能力（跨三处集成票）
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-4.2.log
---

## 变更摘要

- 槽与组件：`src/client/index.ts` 删掉 `SessionIdBadge` 导入、`BadgeSwitches` 的 `showSessionIdBadge` 字段、读面里的 `?? CONFIG_DEFAULTS.showSessionIdBadge`，以及整段 5b 槽注册（`id: 'session-id-badge'`、`order: -10`）。模型徽章的注册项（`order: -20`）与三值门控判据 `enabled && modelBadge !== 'never'` 逐字未动。
- 文件：删 `src/client/components/badge/session-id-badge.tsx` 与 `tests/client/components/badge/session-id-badge.spec.tsx`。`badge.module.css` 只改注释（「两枚徽章共用」→ 单枚）：表里 6 条规则仍全部由模型徽章使用，无规则可删。
- 配置面：`src/shared/config.ts`（`ConfigValues` / `CONFIG_DEFAULTS` / `Config`）与 `src/behaviors/config.ts`（schema 根 dict）同时去掉该键，键集 3 → 2，默认值仍单向取自 `CONFIG_DEFAULTS`。
- 文案：`src/client/i18n/index.ts` 删 `sessionIdBadgeLabel` / `sessionIdBadgeDescription` 两键与中英四条文案，键集 12 → 10。
- 设置卡：`ui-plus-settings-card.tsx` 去掉 session id 行，并撤掉只为「两行开关」存在的 `SWITCH_FIELDS` / `SwitchField` 间接，总开关行改为直写；卡体只剩模型行（三选一）→ 总开关行两行，顺序不变。样式表只改「三行」注释（`.list` / `.segmented` 仍服务于两行）。
- 附加项（4.1 评审：store 订阅 disposer 未释放）：`createCatalogAccess` 新增 `releaseCatalogAccess`，`mountModelBadge` 把目录读写器与门控收进同一段 `injected.effect`，卸载时先放门控再放 store 订阅。
- 测试：`smoke.spec.ts` 的门控 / 去抖 / 目录缺席 / 接线四组按单枚徽章重写（挂载计数 2 → 1），删掉两条只测 session id 的用例；`config.spec.ts`、`locales.spec.ts`、设置卡 spec 的键集 / 行数 / `setCalls` 期望同步收窄，无断言放宽。
- 越界声明：未改 `tasks.md`、未动模型徽章三段渲染与复制交互、未动入口三值门控判据、未创建提交、未改 `README.md` 与 `docs/limits`（任务 5 承接）。

## 证据明细

- 计数（删除前后）：基线 **Test Files 14 passed / Tests 203 passed** → 本次 **13 / 191**，差 **-12**，构成 = `-11`（`session-id-badge.spec.tsx` 整文件）`-2`（smoke 中只测 session id 的两条：只关 sid 开关、sid 注册项透传）`+1`（附加项新增的订阅回收用例）。smoke 25 → 24；其余每份文件个数与基线逐份相同（`config.spec` 13、`locales` 12、设置卡 17、`model-badge` 31 …），无「借机删条数」。见 log 第 0) 段与 1) 段。
- 用例：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` **RC=0**，`Test Files 13 passed (13)` / `Tests 191 passed (191)`，见 log 1) 段。
- 类型：`typecheck` **RC=0**，0 处 error，见 log 2) 段；构建：`build` **RC=0**（两段 `Build complete`），见 log 3) 段。
- 零命中：`grep -rn -i 'sessionIdBadge|showSessionIdBadge|session-id-badge' packages/dsh-ui-plus` 现在只剩 `README.md` 三处（73 / 89 / 103 行）；按票面「包 README 文档口径由任务 5 承接」不计入本票判据。把范围收到 `src` + `tests` 后**零匹配**（grep RC=1 即无匹配，见 log 4b 段）。
- 设置卡两行：设置卡用例断言 `rows` 长度 **2**、首行 `[role=tablist]`、末行 `[role=switch]` 可访问名为 `settings.enabledLabel`，开关总数 1；写入接线断言 `setCalls` 恰好 `[{modelBadge},{enabled}]`。见 log 1) 段（该文件 17 条全绿）。
- 附加项证据（代码位置）：`releaseCatalogAccess` 实现在 `src/client/index.ts:174`（`for (const stop of stores.values()) stop()` + 清两本账），契约在 `:127`，与门控同段 `injected.effect` 在 `:313-342`（`disposeGate()` 之后紧跟 `releaseCatalogAccess()`）。
- 附加项证据（守护用例）：`tests/smoke.spec.ts:590`「入口替徽章挂上的目录 store 订阅随作用域卸载一起回收」。替身 `makeFakeModelDirectories` 记账 store 订阅生死（`:83/:94/:97/:108`），用例先断言挂载后 **1** 份订阅，再逐个放掉 ctx disposer 后断言归 **0**。不可由组件单测覆盖的理由：泄漏发生在入口闭包（`createCatalogAccess` 的 `stores` 表）里，组件只见到 `readCatalog` / `subscribeCatalog` 两个函数，观测订阅生死必须在 fake ctx 一侧。
- 附加项 RED（铁律要求的失败先行）：实现前同命令 **RC=1**，`Tests 1 failed | 25 passed (26)`，失败断点为 `expected 1 to be +0`（卸载后仍残留 1 份 store 订阅），即功能缺失而非笔误；实现后同一用例转绿。log 第 0) 段。
- Lint / 格式：`npx oxlint --deny-warnings` 扫 `src` + `tests` **RC=0**（0 warnings / 0 errors）；`npx oxfmt --check` 11 个改动文件 **RC=0**（printWidth 120）。见 log 5) / 6) 段。
- 变更面：13 个路径（10 改 / 2 删 / 1 改注释的 `badge.module.css`），清单见 log 7) 段；`tasks.md` 与 `docs/**` 零 diff。
- 需求闭合：6.1（会话头不再出现 session id 徽章——注册项、组件、用例三处不留）与 6.2（不再提供其配置项与文案——值面 / schema 面 / 字典 / 设置卡四处不留）在本票内可观察完成。
