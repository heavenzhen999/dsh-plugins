---
STATUS: READY_FOR_REVIEW
TASK: 1.3 模型徽章配置三值化并改造设置卡模型行
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-1.3.log
---

## 变更摘要

- `src/shared/config.ts`：新增 `ModelBadgeMode = 'always' | 'mainOnly' | 'never'`；`ConfigValues` / `CONFIG_DEFAULTS` / `Config` 的 `showModelBadge: boolean` 换成 `modelBadge: ModelBadgeMode`，默认值放在值面常量里（`CONFIG_DEFAULTS.modelBadge = 'always'`）。`showSessionIdBadge` 本票不动。
- `src/behaviors/config.ts`：schema 面按 design 的写法 `z.union([z.const('always'), z.const('mainOnly'), z.const('never')]).default(CONFIG_DEFAULTS.modelBadge).volatile()`，非法值在写入校验面即被拒。
- `src/client/index.ts`：`BadgeSwitches` 收敛为 `{ enabled, modelBadge }`，`readBadgeSwitches` 缺省落回 `CONFIG_DEFAULTS.modelBadge`，模型徽章槽门控改为 `enabled && modelBadge !== 'never'`（入口的 per-session「仅主会话」判定仍属 4.1）。
- `src/client/components/settings/ui-plus-settings-card.tsx` + `.module.css`：模型徽章行改 `SegmentedControl`（三段文案取 `KEY.modelBadgeOption*`，`onChange` 即 `commit('modelBadge', next)`）并保留该行说明文案；session id 行与总开关行仍是 `Switch`，卡内仍是三行、顺序不变（模型 → session id → 总开关）；新增 `.segmented` 的 `min-width: 0` 与折行。
- 用例：`tests/behaviors/config.spec.ts` 改为三键契约（默认「显示」、三取值往返、非法值与布尔值被拒）；`tests/client/components/settings/ui-plus-settings-card.spec.tsx` 覆盖三选一形态/顺序/写入字段与取值；`tests/smoke.spec.ts` 仅按新键名替换夹具字面量，断言未放宽。

## 证据明细

- RED：先写三份用例后跑 `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → RC=1，`Test Files 3 failed | 11 passed (14)`、`Tests 21 failed | 137 passed (158)`；失败原因全为「新键不存在 / 控件仍是布尔开关」（config.spec 键集与取值、smoke 的 `never` 未摘挂、卡内 `tablist` 不存在），见 log 首段。
- GREEN：改实现后同命令 → RC=0，`Test Files 14 passed (14)`、`Tests 158 passed (158)`（基线 154 条，净增 4 条，无删除、无放宽）。
- 类型：`pnpm -C packages/dsh-ui-plus typecheck` → RC=0（`tsc --noEmit` 无输出）；值面/schema 面/client 门控/卡体/三份用例同批咬合。
- 格式：`npx oxfmt --check` 8 个改动文件 → RC=0（首轮 `src/behaviors/config.ts` 与设置卡用例各有一处超宽，`oxfmt` 就地回写后复验绿；printWidth 120）。
- 改动面（`git status --porcelain -uall`）：`src/shared/config.ts`、`src/behaviors/config.ts`、`src/client/index.ts`、`src/client/components/settings/ui-plus-settings-card.tsx`、`src/client/components/settings/ui-plus-settings-card.module.css`、`tests/behaviors/config.spec.ts`、`tests/client/components/settings/ui-plus-settings-card.spec.tsx`、`tests/smoke.spec.ts` 共 8 个文件；全部落在 `_Boundary: BadgeSwitches, SettingsCard_` 与票面点名的值面/schema 面。
- 边界：未碰徽章组件本体（3.2）、未碰入口 per-session 门控（4.1）、未删 session id 配置键与卡内那一行（4.2）、未改 `tasks.md`、未创建提交。
- 需求驱动面：3.1（三值显示方式）由三值键与三选一接线承担；3.5（默认「显示」）由 `CONFIG_DEFAULTS.modelBadge` 与卡内默认选中项各钉一条；5.1（控件 + 该行说明）与 5.2（即时生效）由卡内用例的 tablist/aria-label/desc 与 `setCalls` 断言钉住；5.4（总开关仍在同卡且可区分）由三行顺序用例钉住。
