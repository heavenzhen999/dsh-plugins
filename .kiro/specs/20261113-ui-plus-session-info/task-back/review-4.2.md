---
STATUS: APPROVED
TASK: 4.2 下线 session id 能力（跨三处集成票）+ 附加项（store 订阅 disposer 释放）
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.2
- MECHANICAL_RESULTS:
  - Tests: PASS（读落盘证据 `impl-4.2.log`：`Test Files 13 passed (13)` / `Tests 191 passed (191)`，RC=0；log 末次写入 19:12:49 晚于代码最后改动 19:12:15）
  - TBD/TODO grep: CLEAN（`src`+`tests` 0 命中 TBD/FIXME/HACK/已废弃/deprecated）
  - Secrets grep: CLEAN（diff 全文通读，无凭据模式）
  - Static checks: PASS（typecheck RC=0；build RC=0 两段 Build complete；oxlint 0/0、oxfmt RC=0，均取自证据）
  - Boundary: WITHIN（13 路径全部落在 BadgeSlotGate / BadgeSwitches / SettingsCard；`tasks.md`、`README.md`、`docs/limits/**`、`model-badge.tsx` 零 diff）
  - Boundary audit: CLEAN（三值门控判据 `enabled && modelBadge !== 'never'`、注册项 `id: 'model-badge'` / `order: -20` / `locale: NS` 逐字未动；三段渲染与复制交互未触碰）
  - RED phase: VERIFIED（附加项：`RC=1`、`Tests 1 failed | 25 passed (26)`、失败断言 `expected 1 to be +0`；删除类任务本身 N/A）
- FINDINGS:
  1. [Suggestion] 构建产物残留：`packages/dsh-ui-plus/lib/types/client/badge/session-id-badge.d.ts`（mtime 19:04，早于本次 build 19:12）仍存在。`package.json` 的 `files` 含 `lib`，而 `build` = `tsc -p tsconfig.build.json && tsdown` 不做增量清理，故按票面原命令 `grep -rn` 跑全包会命中它（另命中 README 3 处与 `node_modules/.vite` 缓存 1 处）。源码/测试/配置面零命中成立（`src`+`tests` 范围 grep RC=1），且该孤儿 `.d.ts` 未被 `lib/types/client/index.d.ts` 引用，`private: true`。不阻断；建议清理构建产物（build 前 `rm -rf lib` 或加 clean 脚本）。
  2. [Suggestion] `src/client/index.ts:139-141` 注释称 release 后「读写器退化成空目录」，但 `releaseCatalogAccess`（:174-178）只清 `stores` / `listeners`，无 disposed 闸：release 后再调 `readCatalog` 会经 `track()` 重新订阅、`subscribeCatalog` 仍可新增监听。真实卸载顺序是先 `disposeGate()` 后 `releaseCatalogAccess()`（:313-342），槽注册已摘、组件不再渲染，故无现实泄漏；建议加 `disposed` 标志使注释成立，并消除「宿主先卸作用域后卸 React 树」顺序下的复活竞态。
  3. [FYI] `packages/dsh-ui-plus/node_modules/.vite/.../results.json` 含历史 `session-id-badge.spec.tsx` 记录，属测试缓存，非源码。
  4. [FYI] `README.md` 73 / 89 / 103 三处仍写 session-id 徽章与 `showSessionIdBadge`，按票面归任务 5 收口，本票不计；建议任务 5 一并删除配置示例中的该键。
- REMEDIATION: N/A（无阻断项）
- SUMMARY: 六面一次删到位、设置卡收敛为模型行→总开关行两行、源码/测试零残句、附加项在真实卸载路径释放 store 订阅且有 RED+守护证据，构建与类型门禁 RC=0，仅两条非阻断的构建产物与注释一致性问题。

## 证据明细

### 1. 删除到位（判据 2）

- 槽与组件：`src/client/index.ts` 删 `SessionIdBadge` import、`BadgeSwitches.showSessionIdBadge` 字段、`readBadgeSwitches` 的 `?? CONFIG_DEFAULTS.showSessionIdBadge`、整段 5b 槽注册（`id: 'session-id-badge'`、`order: -10`）与其 `ctx.effect`。
- 组件文件与用例：`src/client/components/badge/session-id-badge.tsx`、`tests/client/components/badge/session-id-badge.spec.tsx` 均 `D`（`git status --porcelain -uall` 确认）。
- 配置键两处：`src/shared/config.ts`（`ConfigValues` / `CONFIG_DEFAULTS` / `Config`）、`src/behaviors/config.ts`（schema 根 dict）各去一行，键集 3→2；`config.spec.ts` 的 `KEYS` 同步为 `['enabled','modelBadge']`。
- 设置卡：`SWITCH_FIELDS` / `SwitchField` 间接被移除，`<SettingRow>` 恰 2 处（grep `-c` 实测 2）：模型行（`SegmentedControl` + 说明）→ 总开关行（`Switch`，`last`）。样式表仅注释从「三行」改「两行」，无 `nth-child` / 会话 id 专用选择器残留（grep 证实只有 `.list` 与 `.segmented` 两条规则）。
- 文案键：`i18n/index.ts` 的 `KEY` / `zh` / `en` 各删两键（12→10）；`locales.spec.ts` 的 `SESSION_INFO_KEYS` 与 `SESSION_INFO_MIRROR` 由六键收为四键，含长度断言 `toHaveLength(4)`，mirror 未放宽。

### 2. 零命中自验

`grep -rniE 'sessionIdBadge|showSessionIdBadge|session-id-badge' packages/dsh-ui-plus` 实测命中 6 行：README 73/89/103（任务 5 豁免）、`node_modules/.vite` 缓存 1 行、`lib/types/client/badge/session-id-badge.d.ts` 2 行（见 FINDINGS-1）。`src` + `tests` 范围 `RC=1`（零匹配）。包内无空导出/兼容分支/`void` 消未用手段（diff 通读）。

### 3. 附加项：订阅释放真实路径

- `createCatalogAccess` 新增 `releaseCatalogAccess`（`src/client/index.ts:174`）：遍历 `stores.values()` 调用 stop、清 `stores` 与 `listeners`，可重复调用。
- `mountModelBadge` 把 `createCatalogAccess` 收进 `injected.effect` 回调，回调返回 `() => { disposeGate(); releaseCatalogAccess() }`（:313-342），即**作用域卸载的正常 disposer 路径**，非异常分支；`gateBadgeSlot` 恒返回函数（:237-258），`disposeGate()` 无 undefined 风险。
- 守护用例 `tests/smoke.spec.ts:590` 用 fake `modelDirectories` 记录 store 订阅生死，挂载后断言 1、逐个放 ctx disposer 后断言 0；实现前同用例 `RC=1`（RED 证据见 log 第 0 段）。
- 门控判据 `enabled && modelBadge !== 'never'`、`id: 'model-badge'`、`order: -20`、`locale: NS` 未改动（diff 逐字比对）。

### 4. 用例差额解释（判据 6）

203 → 191 = −11（`session-id-badge.spec.tsx` 整文件，log 记 11 tests）−1（`smoke.spec.ts` 25→24：删「只关 session id 徽章时仅剩模型徽章」「session-id-badge 透传」两条，新增订阅回收一条）→ 净 −12。其余文件个数与基线逐份相同（config 13 / locales 12 / 设置卡 17 / model-badge 31 / contracts 30 / provider-display 11 / register 5 / styles 19 / version 3 / stubs 8+11+7 = 191，逐项加总相符）。断言方向均为收窄（`switchEls()` 2→1、`setCalls` 去 `showSessionIdBadge`、`rows` 3→2），无放宽。

### 5. 门禁

- `typecheck` RC=0（`tsc --noEmit`）。
- `build` RC=0（两段 `Build complete`）。
- `oxlint --deny-warnings` 0 warning / 0 error；`oxfmt --check` 11 文件 RC=0。
- 以上取自 `impl-4.2.log`，本次评审仅自验零命中判据（父控制器指定最小面），未重跑全量。
