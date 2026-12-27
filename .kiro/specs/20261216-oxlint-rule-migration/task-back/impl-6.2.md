---
STATUS: DONE
TASK: 6.2
RC: 0
EVIDENCE: task-back/impl-6.2.md
---

## 变更摘要

- 一次性生成 `packages/probe-migration-6-2/` 与 `packages/probe-m62-*` 批量探针（含包配置与各级判定面负例），未改动实现源码与 tasks.md。
- 以生产配置派生的单规则 oxlint 配置逐规则运行：21 条完整迁移条款 41 个用例全部以原条款编号命中（`dsh(R-1-…)`），共 66 项 PASS / 0 FAIL。
- 4 条部分迁移条款分别验证规则半边（oxlint）与剩余半边（`scripts/check-repo.mjs` 的 `tests`/`docs`/`slots`/`styles` 段），单面输入无双载体重复报出。
- 清理探针后 `pnpm lint` RC=0、`node scripts/check-repo.mjs`（22 段）RC=0、`pnpm check:all` 9/9 通过 RC=0；工作区无探针残留。
- 原始输出：`task-back/impl-6.2.log`（未跟踪，不提交）。

## 证据明细

### 21 条完整迁移条款负例命中

探针包命名 `packages/probe-m62-<case>/`（一次性创建后已删除）；每条规则运行于仅启用目标 `dsh/<条款>` 的派生配置，断言退出码 1、输出含 `dsh(R-1-…)` 与条款编号括注。

| 规则 | 判定面 / 负例位置 | 命中行与消息摘要 |
|---|---|---|
| R-1-CL-SLOT-1 | `probe-m62-slot1/src/client/slot-lit.ts` | 1：出现槽名字面量 `settings.plugin.item`，改引共享包常量 |
| R-1-CL-SLOT-3 | `probe-m62-slot3/src/client/register-side-effect.ts` | 1-6：六类顶层副作用（定时器/监听/网络请求、ctx、槽注册、字典注册、订阅）全部命中 |
| R-1-CL-VIEW-3 | `probe-m62-view3-{fetch,xhr,client,ctx,host}/src/client/probe-view.tsx` | 各 2：fetch-call / xhr / client-construction / ctx-access / host-namespace 五面全部命中 |
| R-1-CL-VIEW-4 | `probe-m62-view4-{two,zero}/src/client/probe.tsx` | 1：对外组件数为 2（ProbeA / ProbeB）与为 0（无对外组件）两例命中 |
| R-1-CM-DOC-3 | `probe-m62-doc3-{header,prose,tag,wrong}/src/probe.ts` | 1/1/1/3：缺 JSDoc 块、缺一句定位、缺 @module、@module 值不符四面命中 |
| R-1-CM-DOC-4 | `probe-m62-doc4-{doc,prose}/src/probe.ts` | 1 / 2：导出符号缺 TSDoc 与 TSDoc 缺说明句命中 |
| R-1-CM-DOC-7 | `probe-m62-doc7/src/probe.ts` | 1：TODO 未带归属短名 |
| R-1-CM-TEST-4 | `probe-m62-test4/tests/probe.spec.ts` | 1：`.skip` 禁用标记命中 |
| R-1-CM-TEST-5 | `probe-m62-test5/tests/probe.spec.ts` | 1-2：空标题与占位词「should work」命中 |
| R-1-CM-TEST-6 | `probe-m62-test6/tests/probe.spec.ts` | 1-2：实连网络与写真实用户目录命中 |
| R-1-CM-TYPE-4 | `probe-m62-type4/src/probe.ts` | 1-2：相对导入缺扩展名与 `.js` 后缀命中 |
| R-1-CM-TYPE-5 | `probe-m62-type5/src/probe.ts` | 1：插件包互相依赖命中 |
| R-1-CM-TYPE-6 | `probe-m62-type6/src/{client/cross-face,routes/probe-route}.ts` | 双向各 1：浏览器侧面→Node 侧面、Node 侧面→浏览器侧面均命中 |
| R-1-CM-TYPE-7 | `probe-m62-type7/src/probe.ts` | 1：平台包非 `import type` 命中 |
| R-1-HS-CFG-1 | `probe-m62-cfg1-{placement,purity,residue,inline,alias,wrong,star,missing}/src/...` | 8 面全部命中：落点、纯度、转出残留、内联、alias、wrongSource、星号裸转出、缺 Config 再导出 |
| R-1-HS-CFG-2 | `probe-m62-cfg2-{form,mixed}/src/behaviors/config.ts` | 2 / 2：表单片缺 `.volatile()` 与中性块混标命中 |
| R-1-HS-CFG-3 | `probe-m62-cfg3/src/behaviors/probe-{binding,destructure}.ts` | 各 1：模块层整份绑定与解构缓存命中 |
| R-1-HS-ROUTE-2 | `probe-m62-route2/src/routes/probe.ts` | 1：路由路径字面量落在 `src/routes/` 命中 |
| R-1-HS-ROUTE-4 | `probe-m62-route4-{fallback,envelope}/src/routes/probe.ts` | 1 / 2：状态映射 `??` 兜底与错误响应体首键不是 `error` 命中 |
| R-1-HS-ROUTE-5 | `probe-m62-route5-{stream,response}/src/routes/probe.ts` | 2 / 2：手写流读取与手写响应命中 |
| R-1-HS-ROUTE-7 | `probe-m62-route7-{throw,mask}/src/routes/probe.ts` | 2 / 1：未包在就地 `try/catch` 的 `throw` 与不可信结构掩码命中 |

另 `R-1-CM-DOC-6` 可迁半边四类（机器绝对路径、UP 裸引用、`src/…` 仓根相对、`dsh-…` 包短名）以 `probe-m62-doc6-rule/src/probe.ts` 第 1-4 行全部命中，并在部分迁移表重复确认。

### 4 条部分迁移条款两面载体

| 条款 | 规则半边（oxlint，命中） | 剩余半边（`scripts/check-repo.mjs` 段，命中） | 重复报核验 |
|---|---|---|---|
| R-1-CM-TEST-2 | `probe-migration-6-2/tests/probe-test2-rule.ts:1`（含调用但非 `.spec` 后缀） | `tests` 段：`tests/probe-residual.test.ts`（`*.test.*` 命名）、`tests/__tests__/probe-residual.ts`（`__tests__/` 目录） | 规则半边探针 check-repo 0 条；两剩余半边探针 oxlint rc=0 零命中 |
| R-1-CM-DOC-6 | `src/shared/probe-doc6-rule.ts:1-4`（机器路径 / UP / 仓根相对 / 包短名） | `docs` 段：`src/shared/probe-doc6-residual.ts:1`（引用不存在的 `docs/…`）、`:2`（裸文件名 `probe-unique-name.ts` 唯一命中） | 规则半边探针 check-repo 0 条；剩余半边探针 oxlint rc=0 零命中 |
| R-1-CL-SLOT-7 | `src/client/probe-slot7-rule.tsx:2`（`.tsx` 内槽注册调用） | `slots` 段：`src/client/styles/probe-slot7-residual.ts`（`styles/` 集中目录） | 规则半边探针 check-repo 0 条；剩余半边探针 oxlint rc=0 零命中 |
| R-1-CL-I18N-4 | `src/client/probe-i18n4-rule.ts:2`（同块 `createElement('style')` 与 `textContent` 共现） | `styles` 段：`src/client/probe-residual.css`（非 `.module.css` 全局样式）、`src/client/styles` 目录（集中样式目录） | 规则半边探针 check-repo 0 条；两剩余半边探针 oxlint rc=0 零命中（`.css` 在规则 `STYLE_SCAN_FILE` 面外） |

- check-repo 四段共报 9 条，其中与 4 条部分迁移相关 7 条（上表），其余 2 条为探针包连带条款；21 条完整迁移条款在 check-repo 中零命中（`clauses=[]`）。
- 逐项断言记录见 `task-back/impl-6.2.log`（`PASS partial-*` / `PASS no-dup *` / `SUMMARY passed=66 failed=0`）。

### 零误报、清理与门禁复核

- 合规仓库零命中：清理探针后 `pnpm lint` 输出 `LINT_RC=0`（无 `dsh(R-1-…)` 命中）；`node scripts/check-repo.mjs` 22 段 `CHECK_REPO_RC=0`。
- 全量门禁：`pnpm check:all` 9 项全通过 `CHECK_ALL_RC=0`（lint/fmt:check/check:repo/check:standards/check:gate/check:git/typecheck/test/build）。
- 探针清理：`probeDirs=0`；`git status --porcelain` 仅剩原有未跟踪 spec 文件（brief/design/requirements/research/spec.json），无探针或临时配置残留。`pnpm check:all` 通过时最近提交仍为任务 6.1 提交，未提交任何改动。
