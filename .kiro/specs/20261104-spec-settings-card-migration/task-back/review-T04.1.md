---
VERDICT: APPROVED
TASK: 4.1
---

## Review Verdict（复评）

复跑证据（worktree `release-20261030`，改动仍未提交）：

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-session-notification typecheck` | RC=0，`error TS` 计数 **0** |
| `pnpm -C packages/dsh-session-notification test` | RC=0，13 files / **204 tests** 全绿（`settings.spec.tsx` 由上轮 26 → 27） |
| `rg -n "INITIAL_DRAFT\|UNAVAILABLE_SNAPSHOT\|makeFallbackScope\|buildOps" packages/dsh-session-notification/src/client/components/settings/` | RC=1（零命中） |
| `git status --porcelain` / `git diff --stat` | 仍是同一组 5 文件（861+/697−），无越界；`tests/client/client-inject.spec.ts`、`dsh-open-in-editor`、`src/behaviors/config.ts` 均未动 |

### F1 已闭合（独立核实，非采信报告）

1. **两个符号连引用点都不剩**：`rg -c 'DEFAULT_VOLUME|DEFAULT_ROW' packages/dsh-session-notification/src/client/index.ts` → **rc=1（零命中）**。
2. **没有换一种字面量形态绕过判据**：`rg -n "enabled: true|sound: 'default'|80" .../src/client/index.ts` → **零命中**。全仓 `enabled: true, sound: 'default'` 的 5 处命中只剩两处合法落点：`src/shared/config.ts`（`CONFIG_DEFAULTS` 自身，即唯一真源，4 行）与 `tests/behaviors/config.spec.ts:1`（既有断言），`client/index.ts` 为 0。
3. **回落真的走 `CONFIG_DEFAULTS`**：`client/index.ts:212`–`:219` `const fallback = CONFIG_DEFAULTS[kind]` → `enabled: r?.enabled ?? fallback.enabled`、`sound: normalizeStoredSound(r?.sound ?? fallback.sound)`；音量 `:222` `: CONFIG_DEFAULTS.volume`。文件内已无「看起来引用但另有兜底」的第二层——`rg '\?\?' client/index.ts` 的命中全部由 `CONFIG_DEFAULTS` 承载右值（`?? fallback.x` / `: CONFIG_DEFAULTS.volume`），`normalizeStoredSound` 只做叶子值域归一（不是默认值）。头注 `:206`–`:211` 已同批改写为「三处指向同一常量，本文件不持有任何默认值字面量」，与代码一致。
4. 1.3 落点未被改动：`src/shared/config.ts:98`–`:104` 的 `CONFIG_DEFAULTS … satisfies ConfigValues` 原样保留，`configOf` 侧由 `import { CONFIG_DEFAULTS }` 值导入。

### 新增 lockstep 断言有效（做了变异测试，不是读代码猜的）

`settings.spec.tsx:682`–`:696`：`emptyScope.getSnapshot()` 返回 `{ status:'ready', revision:1, writable:true, value: undefined }`，经真实 `apply()` 注册后从被 mock 的 `startEngine` 实参取 `getConfig()`。命中链逐环核实：`startEngine` 由 `vi.mock(.../behaviors/engine.ts)` 提供（spec `:70`/`:73`），`apply()` 的 `getConfig` 闭包读 `scope.getSnapshot()`，`status === 'ready'` 且 `value === undefined` → 交给 `configOf(undefined)` → **四个事件行与音量全部走回落分支**（不是被别处的值染色）；`:692` 的 `toBeTypeOf('function')` 还保证 `startEngine` 确实被调用，避免「取不到 deps 而断言空转」。

**非恒真验证（变异测试，已还原）**：临时把行为入口回落改成字面量（`fallback = { enabled: true, sound: 'default' }`、音量 `: 70`）后单跑该用例 → `MUT_RC=1`，`AssertionError: expected { volume: 70, …(4) } to deeply equal { volume: 80, …(4) }`（`1 failed | 26 skipped`）；随后按备份还原，`shasum` 前后一致（`RESTORED=yes`），仓内无残留改动。结论：该断言**能抓住 F1 的复发形态**——行为入口一旦重新持有一份默认值字面量，`CONFIG_DEFAULTS` 后续变更即让它变红；两侧同源于同一常量是需求 4.5 的正解，不构成循环论证（被测对象是 index.ts 的构造逻辑，期望值来自 shared/config.ts 的常量，构造逻辑一旦改字面量即不等）。

### F2 撤 `Config` 场景未被本轮动到、也无新问题

- `Config`（`shared/config.ts:60`–`:66`）与 `ConfigValues`（`:81`–`:87`）本轮未改；`CONFIG_DEFAULTS` 仍 `satisfies ConfigValues`，键集对齐由 `tsc` 强制，typecheck 0 错即为证据。
- 上轮 B 项判据无变化：`Stored*` 仍可选、`ConfigValues` 仍真必填、`engine.spec.ts:599`–`:601` 的 `{}` 调用面未被击穿。

## 发现

### F2（Suggestion，非阻塞，留待收口登记）`Config` / `ConfigValues` 双名同形
`shared/config.ts:60`–`:66` 与 `:81`–`:87` 把同一份 5 字段清单写了两遍（仅可选性不同）。补救：`export type Config = Partial<ConfigValues>` 收敛为单一形状源，`shouldPlay(config: Readonly<Config>)` 与 `{}` 调用均不变。本轮按裁决未动代码，判定成立。

### F3（CONCERN，非阻塞）design `:330` 的 `commitOps` 记载已过时
`design.md:330` 仍把 `session-notification` 的「整段保存」列为 `commitOps` 用户；实测该「整段保存」= 旧壳 Save + `buildOps` diff，迁移后已不存在，卡内四个写点各只写一个叶子，不接 `commitOps` 正确（需求 1.9 为条件式）。按本 spec 纪律不改 design，建议 4.3 收口时登记一行。

### 备注
- 新用例只覆盖「空快照 → 全回落」这一支；`configOf` 的非回落支（有值时直取 + 值域夹取/归一）由既有用例覆盖，本轮无新增缺口。
- 变异测试的临时改动已还原并校验哈希，工作区与实现者交付内容逐字一致。
