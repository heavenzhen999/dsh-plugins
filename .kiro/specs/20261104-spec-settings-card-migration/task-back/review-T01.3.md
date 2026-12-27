---
VERDICT: APPROVED
TASK: 1.3
---

## 复评结论（整改后）

基线仍为 HEAD `5400828`，代码改动全部未提交。复核起点：`git status --porcelain` = 7 M（六个代码文件 + `tasks.md`）+ 5 ??（`task-back/` 回执）；`git diff --stat -- packages/` = **6 files, +157/-61**，`src/client/**` 命中 0 行。

### F1（原阻塞）· 已修好 — 逐键扫过，无残留同值字面量
`behaviors/config.ts:164` 已是 `refreshMs: CONFIG_DEFAULTS.refreshMs`；`defaultConfig` 的 providers 三键经 `defaultRow()` 由常量派生。为验证「不只是把 `:164` 改了一行」，我拉出六文件的**非注释改动行全量清单**（`git diff -U0 -- packages/ | grep -E '^[+-]' | grep -vE '^[+-]\s*(\*|/\*|//)'`），全部改动只有两类：① `.default(字面量)` → `.default(CONFIG_DEFAULTS.x)`；② `shared/config.ts` 新增常量块。没有第三条腿（无 schema 形状改动、无 `volatile()` 增减、无字段改名）。

同值字面量残留扫描（六文件）：
- `grep -nE '\b(300_000|300000)\b'` → **零命中**（`300_000` 只剩 `shared/types.ts:246` 的 `DEFAULT_REFRESH_MS` 声明点）。
- `grep -nE '=\s*(80|20|10|5|300_000)$|:\s*(80|20|10|5|300_000)$'` → 仅 `cost-panel/src/shared/config.ts:50` `DEFAULT_WARN_THRESHOLD = 5` 与 `:55` `DEFAULT_LOW_THRESHOLD_PERCENT = 5`，即值面叶子常量的**单一声明点**，符合 tasks.md:124「不再有复写默认值的字面量」。
- `.default(true|false|'x'|[])` 残留仅 `open-in-editor/src/behaviors/config.ts:45-47`（`CustomCommandEntry` 元素归一，见 C2 已裁决为不属本任务）。

### C3 · 已修好 — 运行时实测无共享嵌套引用
代码：`shared/config.ts:86` 起 `rowDefaults()` 工厂每次调用返回独立对象（`progress: { ...DEFAULT_PROGRESS }`、`quota: { ...DEFAULT_QUOTA_CONFIG }` 逐层展开），`CONFIG_DEFAULTS` 三行各调一次；`behaviors/config.ts:156` `defaultRow()` 写作 `{ ...row, progress: { ...row.progress }, quota: { ...row.quota } }`，对唯一的两个嵌套对象再展开一层。
我没有只靠读代码，直接做了引用恒等实测（`node --experimental-strip-types` 动态 import 真模块）：

```
CD_vs_DC_progress_shared= false,false,false      # CONFIG_DEFAULTS vs defaultConfig，三行逐行
CD_vs_DC_quota_shared= false,false,false
CD_cross_row_shared= false false                 # 常量内部三行之间
DC_cross_row_shared= false                       # 入口默认值内部三行之间
values= 300000 300000 {"warnThreshold":5,"lowThresholdPercent":5,"progress":{"dimension":"rolling"},"quota":{"rollingMinAvailablePercent":20,"weeklyMinAvailablePercent":10,"monthlyAvailablePercent":...}
```

即 `CONFIG_DEFAULTS.providers.*.progress` 与 `defaultConfig.providers.*.progress` 是**不同对象**，就地改写任一方不再污染另一方；同时 `refreshMs` 与四键数值逐键不变（5 / 5 / rolling / 20·10·10 / 300000）。

### C4 · 已修好 — 两个 `satisfies` 都真起保护，且未改 `Config` 可选性
- `dsh-session-notification/src/shared/config.ts:69` `} satisfies Required<Config>`。`Required<>` 是**浅层且只作用于检查目标**：`diff` 中六文件的非注释改动行不含任何 `export interface` / 成员行（清单见 F1），`Config`（`:43-49`）五键仍全 `?`、`StoredEventRow`（`:72`）/`StoredConfig` 一行未动 → 硬约束 2 守住。`Required` 只把顶层五个键变必填（`EventRow` 内部仍可选），因此漏掉一个事件键会报 TS1360，而 `{ enabled: true, sound: 'default' }` 仍可满足 `EventRow`。
- `dsh-open-in-editor/src/shared/config.ts:40` `type ConfigPlain = { [K in keyof Config]: Config[K] extends Volatile<infer U> ? U : never }`，`:51` `} satisfies ConfigPlain`。该映射是**同态**映射（`[K in keyof Config]`），故继承 `Config` 四键的必填性 → 漏键报错；条件类型把 `Volatile<U>` 正确剥成 `U`：`satisfies` 能通过本身就是实证——`showMenuItems: true` 若要赋给 `never`（剥壳失败时的落点）必然报错，实际零报错，说明 `U` 解析为 `boolean` 且逐键值类型也对得上。
- 三包现在都有类型保护（cost-panel 用 `Required<Pick<ConfigProviderRow, …>>` + `satisfies ConfigValues`），强度对齐，见 S2 的小差异备注。

### tsc 与用例 · 无新增
复用上一轮在 HEAD 上取的基线归一化清单（`/tmp/n-base-*.txt`），本轮三包独立重跑：

| 包 | RC | 报错数 | 与基线剥行列号后 diff |
| --- | --- | --- | --- |
| dsh-cost-panel | 2 | 4 | 0 行 |
| dsh-open-in-editor | 2 | 6 | 0 行 |
| dsh-session-notification | 2 | 5 | 0 行 |

`vitest run tests/behaviors/config.spec.ts`：36 / 7 / 20 全通过（RC=0）——这三组用例钉键集、`volatile` 标记与有效默认值，能兜住「值被改坏」。

### 夹带检查 · 干净
改动面仍为 6 个代码文件（3 包 × `src/shared/config.ts` + `src/behaviors/config.ts`）；`src/client/**` 零改动（卡体的 `DEFAULTS` / `DEFAULT_DRAFT` / `useMemo` 全部原封不动）；`dsh-plugin-shared` 与 `dsh-ui-plus` 零改动；改动文件内 `TODO/FIXME/HACK/XXX/TBD` 零命中，无密钥形态字面量。

### C1 / C2 · 已在 tasks.md 收口
`tasks.md:124` 已改为「报错数与 1.2 基线**逐条相同**（cost-panel 4 / open-in-editor 6 / session-notification 5，剥掉行列号后 diff 为空）——判据是**无新增**而非 RC=0」，并点名 `refreshMs: 300_000` 这类同值字面量也须改指常量；`tasks.md:122` 保留了「引用默认值的 `.default(...)`」这一限定词，故 open-in-editor 的 7 → 4 不再有口径冲突。C2、FYI-1（`shared/config.ts → behaviors/quota.ts` 反向边带来的 bundle 影响）由控制器裁决为不属本任务，我据此关闭，不再计入。

## 发现（余留，均非阻塞）

### S1 · Suggestion · `defaultRow()` 现在硬绑 `providers.deepseek` 作模板
`dsh-cost-panel/src/behaviors/config.ts:156` `const row = CONFIG_DEFAULTS.providers.deepseek`，三行（含 `opencode-go` / `openrouter`）都从这一行复制。今天三行同值是设计如此，结果与逐行复制完全等价（已实测三键值一致）；但改前的 `defaultRow()` 只依赖叶子常量、不带 provider 名字耦合，现在多了一条隐式假设：若将来某行默认值分家，`defaultConfig` 会静默把 deepseek 的值发给另外两行。建议改成按 id 遍历（`PROVIDER_IDS.map(id => copyRow(CONFIG_DEFAULTS.providers[id]))`）把假设显式化。不阻塞。

### S2 · Suggestion · 三包常量保护用了三种写法
cost-panel `Required<Pick<…>> + satisfies ConfigValues`、open-in-editor `ConfigPlain`（`Volatile` 感知）、session-notification `Required<Config>`。三者都成立，但同一模板 E 落点出现三套 idiom，后续 8 包实例会各自抄一套。若 1.1 的模板正文里能定一个统一形态（例如统一 `ConfigPlain` 风格），B / C 批不必再逐个判断。不阻塞。

### 备注 · 回执路径
本文件按控制器指定写到 `task-back/review-T01.3.md`（与 `impl-T01.3.md` 点号式一致）；上一轮的 `task-back/review-T01-3.md` 已被本文件取代并删除，避免同一份评审存两处。
