---
VERDICT: APPROVED
TASK: 3.5
RC: 0
EVIDENCE: task-back/review-3.5.md
---

# 3.5 展开态配置区（UI 行为）· 任务级评审

评审者：独立评审子代理（review-3-5）｜工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f24aa968`｜分支 `worktree/auto-f24aa968`｜基线提交 `205c026`（未提交改动 7 文件 + 1 新测试文件 + impl 回执）。

## 机械检查结果

| 项 | 命令 | 结果 |
|---|---|---|
| 单测 | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | **RC=0**，`Test Files 16 passed`、`Tests 194 passed`（本票收口后复跑两次，其间源码已复原） |
| typecheck | `pnpm -C packages/dsh-open-design-mcp typecheck` | **RC=0** |
| build | `pnpm -C packages/dsh-open-design-mcp build` | **RC=0**（ESM 50.94 kB + client CJS 76.45 kB） |
| 格式 | `npx oxfmt --check packages` | **RC=0**，597 文件全格式 |
| 占位标记 | 改动面 grep `TBD\|TODO\|FIXME\|HACK\|XXX` | **CLEAN**（0 命中，含新增 spec） |
| 密钥 | 改动面抽查 | **CLEAN** |
| 边界 | `git status --porcelain -uall` | **WITHIN**：`i18n/index.ts`、`settings/card-api.ts`、`open-design-mcp-settings-card.tsx`、`.module.css`、`tests/.../card-model.spec.ts`、`tests/.../locales.spec.ts`、新 `tests/.../expanded-config.spec.tsx`；未碰 `shared/**`、`shared/routes.ts`、`src/behaviors/**`、`design/**` HTML、`tasks.md` |
| RED | `task-back/impl-3.5.md:25-27` 指向 `task-back/logs/impl-3.5-red.log` | **VERIFIED**（RED=11 failed，形态为「壳在位、内容缺失」，先测试后实现） |

## 发现明细

### Critical
无。

### Important
无。

### Suggestion

1. **字典值锁定只覆盖了一部分新键（实现者自报「二轮变异变红」只对已锚定键成立）**
   - 实测（改 `zh` 取值 → 跑 `tests/client/components/settings/expanded-config.spec.tsx`，每次复原）：
     - `parseErrorInvalidJson` → **RC=1**，`× 就地提示就是字典的当期取值…`（字面量锚定组咬住）；
     - `buttonAutofill` → **RC=1**，两个用例同时变红；
     - `parseErrorMissingEntry` → **RC=0**（13 passed，**没咬住**）；
     - `detectFailedEndpointMissing` → **RC=0**（13 passed，**没咬住**）。
   - 原因：`expanded-config.spec.tsx:195` 取 `zh[KEY.detectFailedEndpointMissing]` 作期望前缀，属同源；`parseErrorMissingEntry`、`parseErrorMissingServers`、`parseErrorInvalidField`、`detectFailedNoInstall`、`detectFailedUnreadable` 同样只有「同源取值」或「只断言 `detail`」的用例，`locales.spec.ts` 只保证键存在 / 非空 / 中英占位符一致。
   - 影响：**非功能破损**——需求 1.2 / 2.4 的可观察行为（就地报错、含字段名、含 `detail`、含 `candidates` 绝对路径）都被断言；只是「文案被改错仍绿」的风险面比自述更宽。
   - 建议（下一票搭车即可）：把锚定组的期望值补成字面量，覆盖余下 5 键；或删掉 `expanded-config.spec.tsx:195` 的 `zh[KEY.*]` 前缀、直接写字面量。

2. **`DetectFailure.unreadable-install` 支无运行时用例**：`detectFailureText` 的 switch 穷尽性由 typecheck 保证（缺支即 `string | undefined` 编译失败），`{detail}` 占位符的中英一致性由 `locales.spec.ts:147` 保证；但没有任何用例断言该支的 `{detail}` 真的被插值（`no-install` 支有）。同属文案锁定缺口，非阻塞。

### FYI

3. **设计稿没有展开态的就地提示位**：`rg` 设计稿只命中 `design/open-design-mcp/card-states.html:85` 的折叠态「缺 servers.open-design 条目 · 展开配置区去改」；`card-expanded.html:48-116` 的 `.card-panel` 里没有 `role="alert"` 或错误文案位。故 8 句就地提示是实现者自撰（字典为文案真源，符合 AGENTS「文案取自字典」），但需求 6.3「先更新设计稿再改实现」的次序在收口时应补设计稿（4.2 或设计稿回填）。本票 requirements 清单不含 6.3，不据此驳回。

4. **设计稿 `.card-panel` 里的「测试连接」按钮（`card-expanded.html:88`）无任务承载**：本票未实现（正确，超出 `_Boundary:_` 的五项）；实现者回执称归 3.7，但 `tasks.md:190` 的 3.7 只写「只做结果区渲染 … 不接管折叠态的按钮与展开逻辑」。`tasks.md` 里没有任何一行认领这个按钮，建议控制器核对（属 spec 覆盖缺口，不是本票越界）。

5. **启用开关可访问名与设计稿不同**：实现用包裹 `<label>` 的可见文本「启用」作 accessible name（`getByRole('checkbox', { name: '启用' })` 通过），设计稿 `card-expanded.html:91` 给的是 `aria-label="启用该服务器"`。视觉一致、a11y 命名词更短，无功能影响。

6. **`tests/client/components/settings/card-model.spec.ts` 删掉一条 3.4 断言**（`const store = createCardStore(harness.api)` + `expect(snapshotOf(store).model.busy).toBe('idle')`，该 spec 第 136-158 行那段）。删除原因是新增 `postDetect` 桩后该变量成为无用局部量；**无覆盖损失**——初始 `busy='idle'` 仍由同文件 `:83`（「初始快照 = … idle …」）与 `:88` 覆盖，`runTest` 结束回 idle 由 `:157` 覆盖。附带一句：该改动是 `CardApi` 增方法的连带面，边界上属邻近文件，可接受。

7. **`.expanded` 内衬沿用 3.4 的 `12px 16px 14px`**（设计稿 `.card-panel` 是 16px 四边），本票只加 `flex / gap:16px / line-height:1.6`。实现者已在 CONCERNS 4 自报；逐屏像素对照归 4.2，`docs/limits/open-design-mcp.md` 已登记该缺口。

## 逐条核实

### 一、tasks.md:178 的五条可观察完成项

| # | 判据 | 实现 | 测试证据 | 结论 |
|---|---|---|---|---|
| ① | 自动填充**不改**已保存配置 | `autofill()` 只在成功支 `store.update({ draft: formatPastedConfig(outcome.server), … })`，全程不触 `commit`（tsx:161-180） | `expanded-config.spec.tsx:157-167`：`expect(card.commit).not.toHaveBeenCalled()` + `postedRoutes` 恰为 `[POST /detect]` | **PASS** |
| ② | 非法 JSON **本地拦截且零请求** | `save()` 先 `parsePastedConfig(draft)`，失败即 `store.update({parsed})` 后 `return`，未进 `commit`、未 `refreshStatus`（tsx:183-199） | `:216-232`：`card.calls.length` 与保存前逐字相等（连 `GET /status` 都不重发）+ `postedRoutes === []` + `/detect`、`/test` 各零次 + `commit` 零调用 | **PASS** |
| ③ | 保存后配置**写回** | `commit({ rawConfig: draft, enabled: true })`（tsx:192） | `:251-263`：`toHaveBeenCalledWith({ rawConfig: draft, enabled: true })` 且 `toHaveBeenCalledTimes(1)`，保存本身不发 detect/test | **PASS** |
| ④ | 自动填充失败**显示原因 + 编辑区不变** | 失败支只落 `detect`、`busy:'idle'`，`draft` 不写（tsx:178-179）；`alertText` 经 `detectFailureText` 渲染（tsx:145-152, 324-328） | `:182-202`：`role="alert"` 含字典前缀 + 两条候选绝对路径 `/tmp/od-sidecar-501/a.sock`、`…/b.sock`，`textarea.value` 仍为手写原文，`commit` 零调用；`:204-212` 另验 `no-install` 的 `detail` 上屏 | **PASS** |
| ⑤ | 回填后编辑区文本经 `parsePastedConfig` 回读**等于** `DetectOutcome.server` | `formatPastedConfig` 与 `parsePastedConfig` 同取 `shared/paste.ts` 的同一引用（`card-model.ts:26` 再导出） | `:169-180`：`const reread = parsePastedConfig(textarea.value)` → `ok:true` 且 `expect(reread.server).toEqual(DETECT_OK.server)`（**真跑解析**，不是字符串比） | **PASS** |

补充落项（tasks.md:175-177 的其余部分）：粘贴框 `:148-155`；保存 `:251-263`；启用开关 `:267-276`（`{ enabled: true }`）；清除 `:278-287`（`{ rawConfig: '', enabled: false }` 且编辑区回空）。

### 二、字典变异是否真能咬住

- 复现实现者自述的现象：**首轮同源**成立——`expanded-config.spec.tsx` 大部分期望值由 `zh[KEY.*]` 拼出，与被测组件读同一份字典。
- 新加的「文案字面量锚定」组（`:308-339`）**确实绕过字典**：期望值写死为 `'配置 JSON'` / `'自动填充'` / `'保存并注册'` / `'清除配置'` / `'启用'` / 两句就地提示的全句，无一走 `zh[KEY.*]`。
- 但覆盖面有限：8 个新键里只有 `parseErrorInvalidJson`、`detectFailedNotSocket` 被字面量固定；实测 `parseErrorMissingEntry`、`detectFailedEndpointMissing` 变异后**仍全绿**（见发现 1）。
- 反向验证（源码变异，证明测试咬实现而不只咬字典）：把 `save()` 的 `if (!result.ok) return` 抹掉 → `× 非法 JSON 被本地拦截…` **RC=1**；给 `autofill()` 成功支插一行 `await commit(...)` → `× 自动填充…且不写回已保存的配置` **RC=1**。两次均复原，复原后全包 194 passed。

### 三、字典 +8 键的合理性

- 折叠态四句结句确实是「… · 展开配置区去改」（`i18n/index.ts:147-150` / `en:228-231`），在展开态内渲染即自指；`design/open-design-mcp/card-states.html:85` 也正是这句折叠态文案。**复用它们会造成明显错文案**，故另起 4 个 `parseError*` 是正当的，不是图省事另起一套。
- `detectFailed*` 四支与 `DetectFailure` 四类一一对应（`shared/server.ts:84-88`），端点两支带 `{paths}`、安装信息两支带 `{detail}`，与需求 2.4「含已尝试路径」同口径。
- 数量与一致性：`KEY` 62 项、`zh` 62 项、`en` 62 项（实测计数，54→62 = +8 ✓）；`locales.spec.ts` 的键集合等集、非空、占位符一致、每键归属分支四条断言全绿；新增 8 键已登记进 `REQUIRED_GROUPS`（`locales.spec.ts:110-121`）。
- 唯一保留意见：这是对 3.3 字典面的增量（无任务独占该文件的措辞），建议在收口文档里记一笔归属。

### 四、`postDetect` 是否复用路由常量

- `card-api.ts:95-99`：`OPEN_DESIGN_MCP_ROUTES.detect`，无路径字面量；文件头注释同步改为「三条路由」。`src/shared/routes.ts` 未被改动（`detect` 键 3.x 已有）。
- 超时常量新增 `DETECT_TIMEOUT_MS = 10_000` 并按路由分档，与既有 `STATUS_TIMEOUT_MS` / `TEST_TIMEOUT_MS` 同形态；`CardApi` 接口增方法后 `card-model.spec.ts` 的两处手写替身同步补齐（typecheck 强制，RC=0）。

### 五、CSS 陷阱（本仓无全局 reset）

- 容器 `.expanded` 显式 `line-height: 1.6`（`.module.css` diff 首段）✓。
- 新增文本位逐项 `margin: 0`：`.label`（`<label>`）、`.hint`（两个 `<p>`）、`.error`（`<p>`）✓；沿用 3.4 的 `.title`（`<h3>`）已有 `margin: 0`（`.module.css:49`）✓。
- `.textarea` 用 `line-height: 1.7`（等宽文本）、`.switch` / 按钮显式 `line-height: 1.6`；`box-sizing: border-box` + `width: 100%` + `min-height: 132px` + `resize: vertical`，与设计稿 `.textarea` 的「等宽、自适应高度、可滚动」同向。
- 结构与设计稿对齐：`.field`（label → hint → textarea）→ `.row`（自动填充 + hint）→ `.row`（保存 + spacer + switch）→ `.row`（清除），与 `card-expanded.html:48-116` 的层序一致（中间的 kv 预览归 3.6、result 归 3.7，本票不渲染）。
- 像素未实测（宿主真实列宽/换行）—— 实现者已自报，属 4.2。

### 六、自动填充失败时「已尝试路径」是否真呈现

- 呈现了。`detectFailureText` 对 `endpoint-missing` / `endpoint-not-socket` 两支取 `failure.candidates.join(' · ')` 填进 `{paths}`（tsx:84-87），渲染在唯一一处 `role="alert"`（tsx:324-328）。
- 两条候选均被断言上屏（`:197-198`），且 `:332-334` 用字面量固定了 `endpoint-not-socket` 全句。

### 七、边界

- 未写解析预览（3.6）：tsx 无键值表 / 七项渲染。
- 未写结果区（3.7）：tsx 无 `probe` 渲染（`state.model.probe` 在展开态未被读取）。
- 未改路由 / `behaviors/**` / `shared/**` 类型：`git status` 与 `git diff --stat` 均无这些路径。
- 未改 `design/**` HTML：无命中。
- 邻近文件三处（`i18n` +8、`card-api` 补 `postDetect`、两个既有 spec 的连带改动）都在本票任务文本的必然路径上（「就地显示可读原因」「自动填充」需 detect 通道、禁止写死字符串需字典），且未引入新的跨边界耦合：detect 走既有 shared 路由常量 + shared 类型，client 半区未新增网络出口。

### 八、需求/设计一致性（只引原始章节号）

- 需求 1.2（`:20`）→ 保存前 `parsePastedConfig` 四类失败逐支就地报错，`invalid-field` 带 `field/expected/actual`（`:234-249` 断言三值插值全等）。✓
- 需求 2.1（`:28`）→ 回填命令 / 参数 / 脚本 / 数据目录 / 端点：`formatPastedConfig` 产出 `command`、`args`、`env`（`OD_DATA_DIR`、`OD_SIDECAR_CLIENT_ENDPOINT`、`ELECTRON_RUN_AS_NODE`），回读等值由 ⑤ 覆盖。✓
- 需求 2.4（`:31`）→ 失败原因 + 手工粘贴可用（textarea 未被禁用、文案含「可手工粘贴配置」）。✓
- 需求 2.5（`:32`）→ `draft` 与 `status` 分离，`commit` 仅在保存 / 开关 / 清除三个显式动作里出现。✓
- 需求 5.4（`:60`）→ 单一 `CardStore`，展开态读同一份快照；3.4 的 17 条容器断言原样通过。✓
- 需求 1.1（`:19`）→ 解析结果的七项展示归 3.6，本票只取失败支；与 `tasks.md:184` 的分工一致。✓
- design.md:567-598 → 数据源唯一（`status` + `draft`）、不变量「自动填充只改 draft」、`CardModel` 四字段经 `store.update()` 落位（未另建状态）、`busy` 复用 3.4 的四值、校验口径「客户端先跑一次解析、不发请求」（:596）。无静默替换强制选项。✓

## 一句话总结

五条验收项逐条真跑通过、测试双向可咬（源码变异与字典变异都变红）、门禁四项全绿、边界与会话内邻近改动均有任务依据；余下是文案锁定覆盖面与设计稿回填次序两类非阻塞项。
