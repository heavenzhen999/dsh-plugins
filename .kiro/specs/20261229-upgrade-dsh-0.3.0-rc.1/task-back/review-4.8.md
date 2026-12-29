---
VERDICT: APPROVED
TASK: 4.8
MODEL: deepseek-v4.1-flash
REASONING_EFFORT: high
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.8
- MECHANICAL_RESULTS: Tests=PASS（typecheck RC=0；vitest 9 files/105 tests RC=0）｜TBD/TODO=CLEAN｜Secrets=CLEAN｜Static=PASS（`oxlint --deny-warnings` RC=0，上轮 4 条 R-HOST-OPTIONAL-SERVICE 已清零；oxfmt RC=0；`check:client` 8 项、`check:code` 3 项 RC=0）｜Boundary=WITHIN（6 个 M 文件全在 `packages/dsh-ui-plus/**` + 未跟踪回执）｜Boundary audit=CLEAN｜RED=VERIFIED（TS2307×4 + TS2503×3）
- FINDINGS:
  1. 已闭环：`export const inject` 收窄为 `['slots']`，`locale`/`configForms` 保留 `ctx.get` 惰性读与缺席分支；配置快照缺席走 `CONFIG_DEFAULTS`。
  2. `tests/smoke.spec.ts` 替身只按属性暴露必选 `slots`、可选服务仅经 `get` 并记录 `queried` 轨迹；新增「只经 ctx.get 读取」与「缺 locale 跳字典注册仍成页」两条用例。
  3. FYI：字典注册顺序现依赖 `package.json` 的 `dsh.client.inject`，cordis 侧不再二次门控；行为由缺 locale 用例钉住，可接受。
  4. FYI：`never injects the client runtime service` 用例标题措辞略旧，守卫力已被 `toEqual(['slots'])` 等覆盖，非阻塞。
- REMEDIATION: 无
- SUMMARY: 上轮门禁红与 Suggestion 均已按裁决闭环，需求可观察面、边界与测试不变量全部成立。

## 第 3 轮复评（6.3 真机缺陷整改）

- VERDICT: APPROVED（`apply` 内单次 `ctx.get('configForms')`，注册改传结构面 `{ slots: ctx.slots, configForms }`；替身加入 `configForms` 抛错 getter 与回归用例；typecheck RC=0、vitest 9 files/105 tests RC=0、`oxlint --deny-warnings` RC=0）。
- RED：修复前 11 例失败，报错即真机同款 `cannot get property "configForms" without inject`。
- FYI：design.md 的「Context 可直接赋给 ConfigSlotContext」只在类型层成立，运行期被 Cordis 注入门否定；后续文档同步宜改写为「必选服务按属性读、可选服务经 `ctx.get` 后以结构面传入」。共享注册器去重 WeakMap 以传入对象为键，每次 apply 新建字面量使该守卫对该调用点失效（行为无影响，与 open-in-editor 同型）。

## 第 4 轮复评（6.3 第 2 轮 P2 整改）

- VERDICT: APPROVED（`inject` 恢复 `['slots','locale','configForms']`；`apply` 按属性读 `ctx.locale`/`ctx.configForms`，设置卡传原始 `ctx`；`ctx.get` 零调用断言；typecheck RC=0、vitest 9 files/105 tests RC=0、`oxlint --deny-warnings` RC=0）。
- 结论：与前 6 个已通过包机制一致，注册期服务就绪由 Cordis 服务级 inject 保证；卡是否按可用分支渲染以 6.3 第 3 轮真机复验为准。
- FYI：`ctx.configForms` 属性读只保证服务在 apply 前就绪，不保证命名空间快照已加载；若真机仍落回退分支，成因归 shared 注册期一次性取样（边界外新条目）。
