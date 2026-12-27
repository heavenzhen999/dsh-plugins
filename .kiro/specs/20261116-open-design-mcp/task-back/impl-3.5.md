---
STATUS: READY_FOR_REVIEW
TASK: 3.5
RC: 0
EVIDENCE: task-back/logs/impl-3.5-red.log, impl-3.5-green-targeted.log, impl-3.5-green-test.log, impl-3.5-typecheck.log, impl-3.5-build.log, impl-3.5-oxfmt.log, impl-3.5-dict-red.log
---

# 任务 3.5 回执 — 展开态配置区（SettingsCard 的行为类 UI）

## 变更摘要

1. **卡**（`open-design-mcp-settings-card.tsx`）：3.4 的空壳里填「粘贴框 + 自动填充 + 保存 + 启用开关 + 清除」五项，端口与状态仍然只有 `card-model.ts` 的那一份 `CardStore`（未改容器）。展开态结构按 `design/open-design-mcp/card-expanded.html`：`label + hint + textarea`（等宽、132px 起、可竖直拉伸）→ `自动填充 + hint` → 就地提示行 → `保存并注册 + 弹性空白 + 启用开关` → `清除配置`。
2. **自动填充**（task 176）：`POST /detect` → 成功支只写 `draft`（`formatPastedConfig(outcome.server)`），**不触写回通道**（需求 2.5）；失败支按 `DetectFailure` 四类就地显示可读原因（`endpoint-missing` / `endpoint-not-socket` 附已尝试的绝对路径，`no-install` / `unreadable-install` 带上游 `detail`），**草稿原样保留**（需求 2.4）。网络层失败不进 `DetectOutcome`（该类型无对应支），落在组件本地的 `transportError` 上、以 `errorPrefix` 前缀显示。
3. **保存**（task 177 / design.md:596）：先 `parsePastedConfig(draft)` 本地跑一次，失败即把 `parsed` 的失败支就地显示并 `return`——**零请求**（连 `GET /status` 都不重发）；通过才经 `commit` 写 `{ rawConfig: draft, enabled: true }`（design.md:174「写 enabled 与 rawConfig」，保存即注册 / 需求 3.1），随后回拉一次状态。
4. **启用开关与清除**：开关只写 `{ enabled }`；清除写 `{ rawConfig: '', enabled: false }` 并把编辑区、`parsed`、`detect` 一起复原成空态。三个写动作都过 `empty` 门（`busy` 在途不重入）与同一 `commit` 通道。
5. **REST 通道**（`card-api.ts`，**唯一越出「已就位」清单的补写**）：`CardApi` 增加 `postDetect()`（`POST /detect`，超时 `DETECT_TIMEOUT_MS = 10s`）。原面只有 `getStatus` / `postTest`，而 task 176 要求自动填充打到 `/detect`；client 半区不得自写请求路径（R-1-HS-ROUTE-2），故只能在这一唯一出口补齐。既有两个方法与其语义未动。
6. **字典**（`i18n/index.ts` 54 → 62 键）：折叠态的 `statusUnparsed*` 四句结句是「展开配置区去改」，在展开态里自指，故另给 8 键——保存前校验四类（`parseErrorInvalidJson` / `parseErrorMissingServers` / `parseErrorMissingEntry` / `parseErrorInvalidField`，最后一句带 `{field} {expected} {actual}`）+ 自动填充失败四支（`detectFailedNoInstall` / `detectFailedUnreadable` / `detectFailedEndpointMissing` / `detectFailedNotSocket`）。中英同键同占位符；`tests/client/i18n/locales.spec.ts` 按既有「新增分支时追加一组」的约定登记一组，未改四条常量锁。
7. **样式**（`.module.css`）：`.expanded` 补 `flex column + gap 16px + line-height 1.6`（稿的 `.card-panel`）；新增 `.field / .label / .hint / .textarea / .row / .spacer / .secondary / .panelPrimary / .switch / .switchInput / .track / .error`。承载文本的 `<p>` / `<label>` 一律显式 `margin: 0`；配置区按钮按稿取 34px（`.secondary` / `.panelPrimary`），清除按钮沿用卡内 30px 的 `.ghost`（稿的 `btn-ghost btn-sm`）。
8. **3.4 评审的非阻塞项**：因 `CardApi` 增了必填方法，`card-model.spec.ts` 的两处 `CardApi` 字面量替身补了 `postDetect`；顺带删掉 `card-model.spec.ts:137` 那个只为恒真断言（`:158` 的 `busy='idle'`）而建的 `store`。

**未做**（按边界）：解析预览七项（3.6）、结果区三态与「测试连接」按钮（3.7）、「取消」（需 3.7 的探测中止能力）、设计稿 `card-states.html:64/:111` 的已知差异、`tasks.md`、路由、behaviors、`shared/*` 类型、`design/**`、提交。

## 证据明细

### RED（先写测试、后写实现）

`pnpm -C packages/dsh-open-design-mcp exec vitest run tests/client/components/settings/expanded-config.spec.tsx --maxWorkers=1` → **RC=1**，`Test Files 1 failed (1)`、`Tests 11 failed (11)`（`task-back/logs/impl-3.5-red.log`）。失败形态是「功能缺失」：卡体渲染出 `data-testid="open-design-mcp-expanded"` 但壳里没有标签 / 粘贴框 / 按钮 / 开关，故 11 条断言全部 `findByLabelText` / `findByRole` 超时。

### GREEN

- 目标 spec：`… expanded-config.spec.tsx --maxWorkers=1` → **RC=0**，`Tests 13 passed (13)`（`impl-3.5-green-targeted.log`）。
- 全包：`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → **RC=0**，`Test Files 16 passed (16)`、`Tests 194 passed (194)`（`impl-3.5-green-test.log`；3.4 收口时基线 181，本票 +13）。
- `typecheck` **RC=0**、`build` **RC=0**（`impl-3.5-typecheck.log` / `impl-3.5-build.log`）。
- `node_modules/.bin/oxfmt <本票 7 个文件>` **RC=0**，`oxfmt --check packages` **RC=0**（`All matched files use the correct format.`，597 文件，`impl-3.5-oxfmt.log`）。

### 逐条验收（tasks.md:178 的五个可观察完成项）

| 判据 | 断言 |
| --- | --- |
| 自动填充**不改**已保存配置 | `自动填充：发 POST /detect 回填草稿，且不写回…`：`commit` 零调用 + `postedRoutes` 恰为 `[POST /detect]` |
| 非法 JSON **本地拦截且零请求** | `非法 JSON 被本地拦截…`：`card.calls.length` 保存前后不变（连 `GET /status` 都未重发）、`postedRoutes === []`、`/detect` 与 `/test` 各零次、`commit` 零调用、`role="alert"` 就是字典里那句 |
| 保存后配置**写回** | `保存：校验通过才经写回通道写入…`：`commit` 收到 `{ rawConfig: <草稿原文>, enabled: true }` 且只调 1 次 |
| 自动填充失败：**显示原因 + 编辑区不变** | `endpoint-missing` 支：`role="alert"` 含字典前缀与两条候选绝对路径，`textarea.value` 仍为手写原文，`commit` 零调用；`no-install` 支另验 `detail` 上屏 |
| 回填文本经 `parsePastedConfig` **回读等于** `DetectOutcome.server` | 真跑解析：`parsePastedConfig(textarea.value)` → `ok:true` 且 `server` 与 `DETECT_OK.server` 深等 |
| 字段级错误就地显示 | `字段级错误就地指明缺哪个字段`：`servers.open-design.command` / `non-empty string` / `undefined` 三值插值后全等 |
| 启用开关 / 清除经写回通道 | 各一条：`{ enabled: true }`、`{ rawConfig: '', enabled: false }`，清除后 `textarea.value === ''` |
| 文案取自字典 | ①`换一份字典即整体换词`：`t = key => ⟨key⟩` 下标签、两句 hint、四个按钮名、开关名逐一对上；②`文案字面量锚定`：按稿的当期取值写死 7 处 + 两条就地提示 |

### 字典敏感性自验（`impl-3.5-dict-red.log`）

第一轮变异**没变红**——期望值由 `zh[KEY.*]` 拼出、与被测组件读同一份字典，属同义反复；据此补了「文案字面量锚定」组（字面量与 `t` 取词分离）。第二轮把 `zh[KEY.parseErrorInvalidJson]` 改成 `MUTATED-INVALID-JSON-COPY` → **RC=1**，`FAIL … 就地提示就是字典的当期取值（校验失败与自动填充失败各一句）`、`Received: "MUTATED-INVALID-JSON-COPY"`；随后复原，`grep -c MUTATED` = 0。

### 自审要点

- 无 `TODO` / `FIXME` / `TBD` 残留；无 mock、桩、假路径（网络替身只替 `fetch`，通道与写回都是真实现）。
- 运行时导入核对：`messageOf`（shared 既有导出）、`useId`（React 18.3 已在依赖里）、`fill` / `parsePastedConfig` / `formatPastedConfig` 均取 3.4 已声明的 client 侧出口（`card-model.ts` 再导出，同一引用），未直接读 `shared/paste.ts` 的私有实现。
- 容器未改：`draft` / `parsed` / `detect` / `busy` 四个字段全部经 `store.update()` 落位，没有另建第二份状态；折叠态与展开态仍读同一份快照（3.4 的 17 条断言原样通过）。
- 就地提示只占一处（`role="alert"`），取词次序：网络层失败 → 自动填充失败 → 保存前校验失败；发起保存会清掉上一轮自动填充的失败提示（提示只描述最近一次动作）。

### CONCERNS（非阻塞，供评审判断）

1. **字典自 54 增至 62 键**：3.3 未给「展开态就地提示」配词，而本票禁止写死字符串；折叠态那四句的「展开配置区去改」在展开态里自指，所以我按字典既有「新增分支追加一组」的约定补了 8 键并联动了 `locales.spec.ts` 的分组表。若评审认为字典面应先由 3.3 收口，可把 8 键改回复用 `statusUnparsed*`（代价：展开态里出现「展开配置区去改」）。
2. **`card-api.ts` 越出「已就位」清单**：`postDetect` 是 task 176 的必要动作，而 client 半区不得自写路径（R-1-HS-ROUTE-2），故在唯一出口补齐；若评审希望把它归入 3.4/1.9 的面，改动可原样平移。
3. **视觉未做像素核对**：配置区按 `card-expanded.html` 的取值落版（`.card-panel` 的 16px 间距、34px 面板按钮、12px 等宽粘贴框、36×20 开关轨道），但宿主真实列宽与换行未实测（`docs/limits/open-design-mcp.md` 已登记该缺口）；逐屏像素对照属 4.2。
4. **布局取舍一处**：`.expanded` 的上下内衬沿用 3.4 的 `12px 16px 14px`（稿的 `.card-panel` 是 16px 四边），本票只为它加了 `flex / gap / line-height`，未改 3.4 定的内衬值。
