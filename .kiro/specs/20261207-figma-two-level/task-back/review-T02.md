---
VERDICT: APPROVED
TASK: T02
---

## 核验要点（≤10 行）

1. 改动面仅 5 处：`contracts/slot-names.ts`、`behaviors/row-config-slot.ts`（新）、`client/index.ts`、`README.md`、`tests/client/**`（1 改 1 新）；无 figma 包 / `docs/**` / 版本号触碰，`plugins-config-slot.ts` 零改动——`_Boundary` 内。
2. 注册项恰为 `{ name: PLUGINS_ROW_CONFIG_SLOT, key: \`${packageName}#${rowId}\`, locale: namespace }`，无 `order`/`priority`/`id`（源码 L89–95；测试断言键集 `['key','locale','name']`）。
3. 源码 L117–123 只把 `{ t }` 交给卡，`injected.form` 仅存在于类型面、从未取值或外传；文件不 import `SettingsForm` / `SettingsFormModel`，无 `configForms` 取值（三处命中全在注释）。
4. `view === 'summary'` → `createElement('p', …, configPageText(t, CONFIG_PAGE_KEY.summary))`；否则渲染卡，与 design L238 逐字一致。
5. 去重/注销为 `WeakMap<ctx, Map<key, 外层 disposer>>`（L67、L80–106），与整包注册器外层语义同构；测试 L130–158 真有「同引用 + 只落一条 + disposer 后重注入且可渲染」三条断言，非注释。
6. 测试逐条覆盖票面七项：meta 四键 + 无 order、无 configForms 仍注册、多行 key 不串台、同引用、disposer 重注册、summary/page 两分支、`form` 在/缺同形（HTML 相等 + 卡 props 键集 `['t']`）。
7. RED 证据为模块不存在型失败（`Cannot find module … row-config-slot.ts`，00:26:50），实现文件 mtime 00:39:10——先写测试后写实现成立。
8. README 功能表与「导出 → 使用方」清单新增 `PLUGINS_ROW_CONFIG_SLOT` / `registerRowConfigPage`，消费方登记 `无 / —`，形制与既有条目一致；`check:repo` 无 `R-2-CM-SHARE-4` 命中。
9. 自复跑：shared `vitest run --maxWorkers=1` RC=0（21 文件 / 259 用例），`tsc --noEmit` RC=0；`grep -rn 'plugins.row.config' …/src` = 2 行（≥1 达标）。`pnpm check:repo` RC=1 仅剩基线红点 `figma-mcp/src/shared/config.ts: R-1-CM-RT-14`。
10. 无硬编码密钥、无 TBD/TODO/FIXME/HACK；无跨包依赖（figma 命名空间与宿主运行时类型均未引入）。

## 证据明细

### 范围（`git status --porcelain` + `git diff --stat`，相对 HEAD）

```
 M packages/dsh-plugin-shared/README.md
 M packages/dsh-plugin-shared/src/client/contracts/slot-names.ts
 M packages/dsh-plugin-shared/src/client/index.ts
 M packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts
?? packages/dsh-plugin-shared/src/client/behaviors/row-config-slot.ts
?? packages/dsh-plugin-shared/tests/client/behaviors/row-config-slot.spec.tsx
?? .kiro/specs/20261207-figma-two-level/task-back/impl-T02.md   ← 回执
```

diff 合计 4 文件 / +31 −8；`packages/dsh-figma-mcp/**`、`docs/**`、`.kiro/specs/**`（回执除外）、各 `package.json`、`plugins-config-slot.ts` 均无改动。边界判 WITHIN。

### 对照 spec

| 判据 | 来源 | 实况 | 结论 |
| --- | --- | --- | --- |
| 注册项 `{ name, key: <包名>#<行 id>, locale }` 无 `order` | 需求 3.1 / design L237 / tasks L26 | row-config-slot.ts L88–97 | 一致 |
| `name` = `plugins.row.config` | 同上 | 常量 `PLUGINS_ROW_CONFIG_SLOT`，序号唯一 | 一致 |
| 不读 `configForms` / 不造 `SettingsFormModel` / 不挂 `SettingsForm` | 需求 3.5 / design L239（不变量：卡不出现 `view`/`form`） | 卡 props 仅 `t`；包装组件无表单外壳 | 一致 |
| summary 一行摘要复用 `CONFIG_PAGE_KEY.summary` + `configPageText` | 需求 3.4 / design L238 | L120 | 一致 |
| 同 ctx 同 key 同 disposer；disposer 后可重注册 | 需求 3.3 / design L240 | L84–85、L100–105 | 一致 |
| 缺 `configForms` 服务仍注册 | 需求 3.7 | ctx 类型仅 `slots`，代码不引用表单服务 | 一致 |
| 导出面 + README 登记 | tasks L25、L29（`R-2-CM-SHARE-4`） | client/index.ts L60、L80–90；README 两表各补一条 | 一致 |

### 机械验证（本次评审自跑，落盘形态）

- `pnpm exec vitest run --maxWorkers=1`（`packages/dsh-plugin-shared`）→ `TEST_RC=0`，`Test Files 21 passed (21)` / `Tests 259 passed (259)`，`/tmp/t02-test.log`。
- `pnpm typecheck`（同包）→ `TSC_RC=0`，`tsc --noEmit` 零输出，`/tmp/t02-tsc.log`。
- `pnpm check:repo` → `REPO_RC=1`，唯一失败 `packages/dsh-figma-mcp/src/shared/config.ts: R-1-CM-RT-14`（master 基线同红）；`R-2-CM-SHARE-4` / `R-1-CM-DOC-6` 命中 0，`/tmp/t02-repo.log`。
- `grep -rn 'plugins.row.config' packages/dsh-plugin-shared/src` → 2 行（常量定义 + 模块注释），≥1 达标。
- 占位标记 grep（改动 5 文件）→ 0；密钥模式 grep → 0；`configForms` 三处命中均为注释，非取值。

### 测试逐条核对（`tests/client/behaviors/row-config-slot.spec.tsx`）

同 key 第二条注册在测试替身里**会抛错**（L54–57），因此「去重失效」必红而非静默通过——这是本文件最有效的一条设计。`form` 存在/缺席用两份独立 ctx 渲染后断言 HTML 全等（L204–216），能同时抓住「消费 form」与「透传 form」两种回退。summary 分支另有 `expect(calls).toHaveLength(0)`（L172），证明摘要不渲染卡。

### 非阻塞观察（不构成驳回）

1. RED 证据只到「模块不存在」层（`Tests no tests`），未到断言层失败；对新增 API 的票这是 tasks.md 承认的 RED 口径，可接受，但不构成对断言语义正确性的先行证明。
2. 测试替身 `makeContext` 的 `inject` 注销按常量 `ROW_KEY` 删条目（L50），而非 `meta.key`；当前无多行 disposer 用例，无假阴性，但若后续补多行注销用例需改为按 `meta.key`。
3. summary 分支渲染裸 `<p>`、无 class/data 钩子；视觉与摘要位壳层归 T05 的组件页与宿主行列表，本票只承担取词，不算缺口。
4. `RowConfigSlotContext` 为本地声明（不含 `configForms` / `locale`），真实宿主 ctx 结构上可赋值（非新鲜字面量不触发多余属性检查），T05 直接传同一 ctx 不会类型冲突——已核 `ConfigSlotContext` 的 `slots` 签名逐字一致。
