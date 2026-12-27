---
RC: 0
SCOPE: full
COMMAND: pnpm check:all；pnpm smoke；node ESM 导入 lib/index.js；假宿主 loader 载入 lib/client.js；本轮增量：单包 test/typecheck、全仓 lint
TAIL: check:all 通过（9 项）/ RC=0；本轮增量：单包 test RC=0（710 passed）
---

# 特性级校验：20261113-prompt-hub（任务 10.1）

## Validation Report

- **DECISION: MANUAL_VERIFY_REQUIRED**
- MECHANICAL_RESULTS:
  - Tests: **PASS** — 全量 `pnpm check:all` RC=0、9/9 项绿、4147 passed / 0 failed（本包当时 709 / 23 文件）；**该全量证据早于本轮测试改动**，本轮改动后单包复跑 `pnpm -C packages/dsh-prompt-hub test` **RC=0 / 710 passed / 23 文件**（见 §2 新鲜度）。
  - TBD/TODO grep: **CLEAN** — 词边界正则 0 命中；宽松正则唯一命中是标识符 `registerXxx`（`tests/client/index.spec.ts:343`）。
  - Secrets grep: **CLEAN** — 0 命中。
  - Smoke boot: **PASS** — `pnpm smoke` RC=0（9 bundle 真 boot、零未激活条目、根路径 303）；产物可加载两档各 RC=0。**浏览器侧未跑**（见 §4）。
- INTEGRATION:
  - Cross-task contracts: **6/6 一致** — 13 码满键、取消 `{ok:false}`、12000/8000/40 码点、槽名常量、默认值单一真源均一致；`PanelAnchorRect.source` 的 design 接口块已由控制器补齐，D1 关闭（见 §5 契约 4、§6）。
  - Shared state consistency: **PASS** — client 只持一份 `panel-state` 快照，条目权威在 host store；排序在 service 层（`prompt-service.ts:194-197`）。
  - Boundary audit: **PASS（B1 已关闭，无遗留 Suggestion）** — 无向上导入、无越界热改；非包改动 9 个文件全部落在 design 的 Modified Files 内（B1 已由 `design:216` 登记，见 §6）。
- COVERAGE:
  - Requirements mapped: **52/52 有实现位**；**51/52 有自动化测试位**（50 条完整 + 9.2 部分自动化），9.3 为纯静态。
  - Coverage gaps: **未满足需求 ID：无**。打折项：9.3 无自动化用例；9.2 的「无 `#` 触发处理器」仍只有静态证据；19 条 ID 的最终判据依赖真机复核（未执行）。
- DESIGN:
  - Architecture drift: **无** — 组件表 15/15 命中；Directory Structure 与 `src/**` 实际布局 **37/37 一致**（D1 / D2 / D3 / B1 全部关闭，核对见 §6）。
  - Dependency direction: **无违规** — `src/client/**` 只引 `src/shared/**` 与 `@heavenzhen999/dsh-plugin-shared/client`；零 `node:`、零 `../behaviors`、零 `../routes`。
  - File Structure Plan vs actual: **一致**（37 个 src 文件全在树内，遗漏 0）。
- OWNERSHIP: **LOCAL / 无本地残留** — 本轮整改项已清零；剩余两项是环境前置（MANUAL），不属任何 spec 的本地整改任务
- UPSTREAM_SPEC: **N/A**
- BLOCKED_TASKS: **无** — `_Blocked:_` 0 命中；34 张叶子票全 `[x]`；`- [ ]` 只剩父级标题行与 10.1/10.2/10.3。
- REMEDIATION（本 DECISION 为 MANUAL：两处缺环境前置 + 一条过期证据收口）：
  1. **真机浏览器校验（缺环境前置，MANUAL 成因之一）**：本 worktree 的包未装载进运行 profile（`~/.dsh/profiles/web` 的 `dsh.profile.bundles` 现无 `@heavenzhen999/dsh-prompt-hub`），真机浏览器交互无法取证：浮标/浮层的同宽贴合（误差 ≤2px）、真实 Tab 序列的焦点循环、真实 `mousedown` 触发的折叠选区。已登记在 `task-back/manual-verify.md`，**属缺环境前置，不是本地可整改缺陷**。
  2. **真机并存校验（缺环境前置，MANUAL 成因之二）**：未与上游 `@sunjuntao/dsh-prompt-library@0.17.3` 同装，真机并存截图无法取证（并存不重叠结论目前只有 DOM 替身排序 + 静态 order 读数）。同样已登记 `manual-verify.md`，属缺环境前置。
  3. **全量证据过期（收口动作，不是缺陷）**：本轮的 keydown 用例晚于 `verify-full.md` 的全量证据（RC=0 / 4147 passed），该证据**已过期**；须在 10.3 收口时重跑一次 `pnpm check:all` 并覆盖 `verify-full.md` / `verify-full.log`（预计 4148 passed）。**在此之前，10.2 不得据此报 `FEATURE_GO`，只能报「缺环境前置的完成断言」**（两处缺项见上面两条）。
  4. **评审覆盖度降低（未消除的打折项）**：28/34，缺 1.1 / 1.2 / 1.3 / 2.1 / 2.2 / 2.3；本轮已补核 2.2、2.3（见 §1.2），余 4 票仍无对抗核验；10.2 的完成断言必须带这条打折，不得写成「34 票全评审」。
  5. **9.3 的注册面断言（Suggestion，可自动化，不挡本轮判据）**：「无侧边栏菜单入口」目前只有 `rg` 静态证据；可在 `index.spec.ts` 的注册面替身上断言「注入的服务名集合不含 menu / statusBar」。

---

## 1. 校验目标与输入

| 项 | 值 |
| --- | --- |
| feature | `20261113-prompt-hub`（`spec.json`） |
| 实现范围 | 34 张叶子票（1.1–9.3）全 `[x]`；10.1/10.2/10.3 为收尾票，本轮做 10.1 |
| 读取 | `read-index.md` 行号索引 + `requirements.md`（52 条）+ `design.md`（617 行）+ `tasks.md`（368 行，含 `## Implementation Notes`）+ 包内 `src/**` `tests/**` |
| 复用证据 | `task-back/verify-full.md`（上一轮全量，**早于本轮测试改动**）、`verify-smoke.log`、`manual-verify.md`、`decisions.md`、`impl-9.2.md`、`review-*.md` |
| steering | 仅有 `.kiro/steering/roadmap.md`（无 product/tech/structure）；本仓规范由根 `AGENTS.md` + `docs/standards/` 承担，风险面未因此失守 |
| 任务级评审覆盖度 | **28/34（实数）**，逐票点名见 §1.1 |
| 本轮改动面 | 只改 `tests/client/components/panels/polish-action.spec.tsx`（+1 用例）；未改 `src/**`、`tasks.md`、`requirements.md`、`design.md` |

### 1.1 任务级评审覆盖度（实数 + 缺失逐票点名）

**实测**：`ls task-back/review-*.md | wc -l` = **29 份**。其中 28 份对应已实现叶子票 3.1–9.3（3.1/3.2/3.3、4.1–4.5、5.1–5.4、6.1–6.7、7.1–7.4、8.1/8.2、9.1/9.2/9.3），第 29 份是 `review-10.1.md`（本票上一轮评审的载体，不覆盖任何实现票）。叶子票实数 `grep -cE '^- \[x\] [0-9]+\.[0-9]+' tasks.md` = **34**。

**缺失票（6 张，逐票点名）**：**1.1**（最小可用骨架与同批元数据）、**1.2**（面职责与落点就位）、**1.3**（共享面两条槽名常量）、**2.1**（条目形状与归一纯函数）、**2.2**（词库 JSON 存储与原子落盘）、**2.3**（词库编排服务）。这 6 票都无 `review-<票号>.md`、也无第二人的裁决记录；证据面也不齐：2.1 / 2.2 / 2.3 有 `impl-*.md` 回执（含 RED 与变异 `.log`），**1.3 只有 `impl-1.3.log`**（无回执 `.md`），**1.1 / 1.2 在 `task-back/` 下没有任何文件** —— 这两票的可追溯证据只剩 commit 与代码。

**评审覆盖度降低声明**（`kiro-validate-impl`「若本次实现显式跳过了任务级评审…要在报告里点明评审覆盖度被降低」）：本特性 **28/34 ≈ 82%** 的已实现叶子票经过任务级对抗评审，**18% 没有**。该技能同时明文声明它**不**复核「单个任务的验收标准／逐文件的真实性检查／单任务的 spec 对齐」——所以缺评审的 6 票在整条链路上**无第二人对抗核验**。缺票覆盖的面不轻：骨架与共享例外（1.1–1.3）、纯函数归一口径（2.1）、持久化不变式（2.2，8.5 是全 spec 最硬的不变量）、跨模块编排（2.3）。为此本轮**自行补核 2.2 与 2.3**（见 §1.2）；余下 4 票（1.1/1.2/1.3/2.1）如实标为未核验面，10.2 的 `FEATURE_GO` 断言必须带这条打折。

### 1.2 补核 2.2 / 2.3：真实性与边界（本轮新增）

两票无第三方评审，故按「读实现 + 读测试 + 读提交面」三项自证，判据对齐 `requirements.md` 原文与 `design.md` 的边界承诺。

**2.2 词库 JSON 存储与原子落盘（需求 8.1 / 8.3 / 8.4 / 8.5 / 8.6）— 结论：真实满足，边界干净**

| 判据 | 证据 | 判断 |
| --- | --- | --- |
| 8.1 路径与上游分家 | `store.ts:66`（`DSH_HOME` 去空白后非空 → `~/.dsh`）、`:73-80`（`prompt-hub/prompts.json`）；`store.spec.ts:69/74/81` | 满足。空白 `DSH_HOME` 按未设处理，避免写到文件系统根 |
| 8.3 缺文件降级 | `store.ts:355`（`ENOENT` → `missing`，不建目录）；`store.spec.ts:94/106` | 满足 |
| 8.4 损坏保留不覆盖 | `store.ts:271-287`（写前发现损坏 → `rename` 成 `.corrupt-<stamp>`；改名失败即整次写失败，不静默覆盖）；`store.spec.ts:113/127/135/146/154/161/169/295` | 满足。条目级非法逐条丢弃并计数（`:169`），不污染整体判定 |
| **8.5 整文件原子落盘、中断不留半截** | `store.ts:290-334`：`.tmp-<pid>` 写入 → `handle.sync()` → `close` → `rename`；`:366-370` 进程内写队列串行化 | 满足。**判别力够**：`store.spec.ts:232` 断言 save 前后 **inode 变化**（就地覆写会保同一 inode）、`:244` 用旧 inode 句柄仍读到**完整旧文档**（POSIX rename 语义；就地覆写会让它读到新内容）、`:263` 无 `.tmp-` 残留、`:282` 并发两次 save 终态为最后一次 |
| 8.6 可读写错误 | `store.ts:104-121`（`StoreWriteError` 带 `operation` 阶段）、`:254-261` | 满足，阶段信息供路由映射 500 |
| 边界 | 只导入 `node:fs/promises` / `node:os` / `node:path` + `../shared/prompt-entry.ts`；提交 `b0538e0` 只碰 `store.ts`、`store.spec.ts`、`impl-2.2.md`、`tasks.md` | 无 HTTP/路由/客户端耦合，无越界文件 |

一处**限度**（不是缺陷）：原子性由 `rename` 换目录项实现，测试证明的是「旧 inode 不被改写 + 临时文件不残留」，不是真做一次断电；单进程并发由写队列兜住，跨进程并发不在设计承诺内（模块头 `store.ts:9-11` 已明写）。

**2.3 词库编排服务（需求 4.2 / 4.3 / 4.4；兼核 4.1 / 4.5 / 4.6 的口径）— 结论：真实满足，边界干净**

| 判据 | 证据 | 判断 |
| --- | --- | --- |
| 4.2 新增置顶 + 按更新时间排序 | `prompt-service.ts:194-197`（`list` = load + `updatedAt` 降序稳定排序）、`:207-220`（时间取 `max(时钟, 既有最大)`，故必在首位）；`prompt-service.spec.ts:114/126/160` | 满足 |
| 4.3 编辑刷新更新时间 | `:239-263`（patch 合并而非整体替换、`id`/`createdAt` 保持、`updatedAt` 刷新）；`prompt-service.spec.ts:267/295/308` | 满足，重复应用同一 patch 幂等（`:308`） |
| 4.4 删除不可恢复 | `:282-293`（整份文档只写剩余条目，无回收站字段）；`prompt-service.spec.ts:361/377`；UI 二次确认 +「不可恢复」文案在 `entry-form.spec.tsx:315`（4.4 的 UI 半边，6.6 票） | 满足 |
| 写串行 | `:188-192` 队列 + 三个写操作；`prompt-service.spec.ts:249` 并发两次新增不丢条目 | 满足 |
| 4.1 vs 4.6 的口径冲突 | 服务层只拒 `body/empty`，空标题合法；依据 `design:534` 的不变量「`title` 可为空（显示兜底在 UI 层，需求 4.6）；`body` 非空」；4.1 的「标题为空禁止保存」落在 `entry-form.spec.tsx:201`（表单就地提示 + 保存禁用） | **不判违反**：设计已裁决口径，UI 半边有测试，服务层与 4.6、以及 5.x 剪藏入口（不带标题）自洽 |
| 边界 | 只导入 `../shared/prompt-entry.ts` 与 `./store.ts`；`prompt-service.spec.ts:455` 源级守卫（剥离注释后断言无 `node:`、无 `require(`、无 `http`/`fetch`）；提交 `66a5c5c` 只碰 `prompt-service.ts`、`prompt-service.spec.ts`、`impl-2.3.md`、`tasks.md` | 无 HTTP 解析、无文件系统原语、无越界文件 |

补核的**限度**（如实声明）：我补的是「实现是否真的满足需求 + 边界是否溢漏 + 测试是否真有鉴别力」三项，**不等于**一次完整任务级评审（未做逐文件身份核验、未回溯 2.1↔2.2↔2.3 的改动顺序、无第三方签名）。故覆盖度仍记 28/34。

## 2. 机械项（命令 / RC / 计数）

主证据 `task-back/verify-full.md`（上一轮全量，**早于本轮测试改动**）：

| 步骤 | 结果 | 计数 |
| --- | --- | --- |
| lint | ok | 0 违规 |
| fmt:check | ok | 637 文件 / 0 差异 |
| check:repo | ok | 18 段 / 10 包 / 0 条目 |
| check:standards | ok | 19 族 / 0 违规 |
| check:gate | ok | 9 步骤 / 0 违规 |
| check:git | ok | 0 违规 |
| typecheck | ok | 10 包 / 0 错误 |
| test | ok | 206 文件 / 4147 passed / 0 failed（本包当时 709 / 23） |
| build | ok | 9 包 / 0 失败 |

**4147 的出处（本轮补注）**：`verify-full.log` 里**没有** `4147` 这个字面量，只有逐包的 `Tests N passed (N)`。4147 = 逐包相加 `161+455+739+484+709+86+203+55+316+939`；文件数 206 同理 = `15+18+26+28+23+12+15+7+22+40`。复核者按包相加即可，不要以为 log 里有聚合行。

**本轮增量复跑（只跑单包与 lint，未跑 `check:all`）**：

| 命令 | RC | 读数 | 落盘 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-prompt-hub test` | **0** | **710 passed / 0 failed / 23 文件**（较全量证据 +1：本轮新增的 9.2 用例） | `task-back/impl-10.1.log` |
| `pnpm -C packages/dsh-prompt-hub typecheck` | **0** | `tsc --noEmit` 无输出 | `task-back/impl-10.1.log.typecheck.log` |
| `pnpm lint` | **0** | oxlint 全仓 0 警告 | `task-back/impl-10.1.log.lint.log` |

**新鲜度（本轮修正时态）**：`verify-full.md` 的全量证据产生于上一轮、`HEAD=2a39e81`、**产生时刻**工作区无未提交改动；**但本轮改了 `tests/client/components/panels/polish-action.spec.tsx`，这份全量证据自此不再「新鲜」**——按 `kiro-heaven-custom` 的「新鲜」判据（证据须产生于当前代码状态最后一次改动之后）已不成立。同时 `git status --porcelain` 现在**非空**（`M design.md`、`M verify-full.md`、`M polish-action.spec.tsx`、`?? impl-10.1.md`、`?? review-10.1.md`、`?? validate-full.md`），这是报告落盘后的正常形态，不再当作「工作区干净」的证据。**收口动作**：在 10.3 或特性收尾时重跑一次 `pnpm check:all` 并覆盖 `verify-full.md` / `verify-full.log`（预计 4148 passed），本报告不得被当作当前代码状态的全量证据。**10.2 不得据此报 `FEATURE_GO`，只能报「缺环境前置（真机浏览器交互 + 真机并存）的完成断言」**；10.3 用重跑后的 `check:all` 读数替换本条。

## 3. TBD/TODO/FIXME 与密钥 grep（范围：`packages/dsh-prompt-hub/**`）

```bash
# 宽松（票面原样）
grep -rniE "TBD|TODO|FIXME|HACK|XXX" --include='*.ts' --include='*.tsx' \
  --include='*.css' --include='*.json' --include='*.md' src tests package.json README.md
# → 1 命中，且是标识符：tests/client/index.spec.ts:343 `registerXxx`

# 词边界（判据）
rg -noE "\b(TODO|FIXME|TBD|HACK|XXX)\b" src tests -g '*.ts' -g '*.tsx'
# → 0 命中

# 密钥（票面原样 + 本仓口径）
grep -rniE "(password|api_key|apikey|secret|token)\s*[:=]" --include='*.ts' --include='*.tsx' src tests
# → 0 命中
```

结论：**本特性未引入任何 TBD/TODO/FIXME/HACK/XXX 标记**（唯一命中为标识符子串）；**无硬编码密钥**，也无环境变量外的凭据类字段。级别：无 Warning、无 Critical。

## 4. 运行时存活冒烟（三档，逐档说清证明了什么）

| 档 | 命令 | RC | 证明了什么 | **没证明什么** |
| --- | --- | --- | --- | --- |
| 真 boot（最强） | `PATH=<dsh bin>:$PATH pnpm smoke`（`scripts/smoke.mjs`：临时 `DSH_HOME` + 9 bundle 链入 profile + 组合校验 + `--port 0` 真启动） | 0 | 9 个插件条目**全部激活**（零 `did not activate` / `failed to import`）、服务打印 URL、根路径 303、产物齐全（含本包 `lib/index.js` + `lib/client.js`）。原始输出 `task-back/verify-smoke.log` | **浏览器侧**：client 半区只证明产物存在且被组合，未证明它在真浏览器里渲染、定位、焦点循环、剪藏浮标、按钮挂摘真实生效；也未证明与上游插件同 profile 并存 |
| 产物可加载 · host | `node --input-type=module -e "await import('./lib/index.js')"` | 0 | ESM 导入无顶层异常，导出 `Config, apply, inject, name`（`src/index.ts:46-178`） | 不证明 `apply()` 在真实 ctx 上的装配成功（由真 boot 档补上） |
| 产物可加载 · client | `node -e` 在 `vm` 沙箱里造 `window.__ModuleLoader__` 跑 `lib/client.js`，再以替身 `require` 调 `factory` | 0 | 宿主 loader 收到 `id=@heavenzhen999/dsh-prompt-hub`、`factory` 可调、返回 `apply/createClientShares/inject` | 不证明 React 渲染与宿主槽/设置卡/语言服务的真实注入 |

**环境前置缺项（如实登记）**：① 运行中 profile（`~/.dsh/profiles/web`）未装本包，真机 GUI 里没有本插件；② 未在真浏览器（无头或有人）里跑过任何交互；③ 上游 `prompt-library@0.17.3` 未与本包同 profile 并存。故本档结论：**host 侧 PASS / 浏览器侧 MANUAL**。

## 5. 跨任务一致性（同一契约在实现 / 测试 / 文档三处）

| # | 契约 | 实现位 | 测试位 | 文档位 | 结论 |
| --- | --- | --- | --- | --- | --- |
| 1 | 13 个错误码 ↔ `PROMPT_HUB_STATUS_BY_CODE` 满键 | `src/shared/protocol.ts:64-77`（13 码）、`:103-117`（13 键，`Readonly<Record<…>>`） | `tests/routes/prompts.spec.ts:336`（满键 + 逐码比对）、`:352`；`tests/client/i18n/locales.spec.ts:107`（文案映射键集相同） | design §Routes 状态表 + §Error Handling | **一致**（13/13）。`network`→502、`internal`→500 design 未列状态行，属设计未穷举、非矛盾 |
| 2 | 取消语义 `{ ok: false }` 且无 `error` | `src/behaviors/polish.ts:208-210`（`cancelled()`）、`:257-259` | `tests/behaviors/polish.spec.ts:272/295/314/325/353`；`tests/client/components/panels/polish-action.spec.tsx:734`；`tests/routes/polish.spec.ts:265/313` | design §PolishService「取消不入错误通道」 | **一致**。路由层把取消编入 `internal` 500 信封是「客户端已断开、无接收方」的处置，已在 `src/routes/polish.ts:23-27` 写明，不新增错误码 |
| 3 | 码点口径 12000 / 8000 / 40 | `polish.ts:241-242`（使用点 `:325/328/330`）；`clip-action-capture.ts:49`（`:126/131`）；`prompt-entry.ts:32`（`:127-129/153`） | `polish.spec.ts:517`（代理对切点）；`clip-action.spec.tsx:205/281`（恰好 8000 不截）；`prompt-entry.spec.ts:161/169`（40 兜底不回写） | design:420（12000）、design:515（8000）、需求 4.6（40）；`manual-verify.md` 附注四条口径 | **一致**：同 `Array.from` 码点计数、同闭区间不截、同 `slice().join('')` 拼回 |
| 4 | `PanelAnchorRect.source` 降级标记 | `src/client/behaviors/panel-anchor.ts:58`（类型）、`:61-70`（字段）、`:112/120`（赋值） | `tests/client/behaviors/panel-anchor.spec.ts:225`；`tests/client/components/panels/prompt-hub-panel.spec.tsx:1017/1026`；`polish-action.spec.tsx:768/779` | design §PanelAnchor 的接口块（`design:455-460`；`:459` 为 `readonly source: 'measured' / 'css-var'`） | **一致**（D1 由控制器就地补齐后关闭） |
| 5 | 槽名常量（`CONVERSATION_INPUT_LEFT_SLOT`） | shared `slot-names.ts:33`（+`:36` 第二条，文件头 11 条）；包内注册点 `prompt-hub-launcher.tsx:37/108/…`、`polish-action.tsx:54/561/631/649` | `prompt-hub-launcher.spec.tsx:268/269`；`polish-action.spec.tsx:314/318`；`tests/client/index.spec.ts:212/239/736` | design §This Spec Owns + 需求 9.1 | **一致**：注册/断言全走常量，字面量只出现在注释（`R-1-CL-SLOT-1` 成立） |
| 6 | 默认值单一真源 | `shared/config.ts:42`（`CONFIG_DEFAULTS`）→ `behaviors/config.ts:38`（schema `.default()`）→ 卡 `initialDraft` | `tests/behaviors/config.spec.ts:109/115`（缺省值全引自 `CONFIG_DEFAULTS`）；`tests/client/components/settings/prompt-hub-settings-card.spec.tsx:225` | design §SettingsCard「卡内不复制字面量」 | **一致** |

## 6. 设计端到端对齐 + 边界审计

**组件落点（design §Components and Interfaces 的组件→文件对应，`design:310`；15 条映射）**：**15/15 命中**。`ClipAction` 现映到三文件 `{clip-action.ts, clip-action-capture.ts, clip-action-toast.tsx}`，与实际的「判定/监听 + 建档载荷 + 提示面」三分一致；`design:504` / `:592` 的正文与测试清单同口径，全仓库已无 `clip-action.tsx` 的引用残留（D3 关闭）。

**File Structure Plan vs 实际（§File Structure Plan 的 §Directory Structure，`design:125-197`）**：

- 四处漂移**全部关闭**：D1（`PanelAnchorRect.source` 接口块 → `design:459`）、D3（`ClipAction` 三文件 → `design:169-172` 目录树 + `:310` 对应关系；全仓库无 `clip-action.tsx` 残留）、B1（`docs/todo/20261113-路由面门禁落差.md` → `design:216` Modified Files）。
- **D2 关闭（机械核对）**：`packages/dsh-prompt-hub/src` 实际 **37 个文件**，逐一比对 design §Directory Structure（`design:125-197`），**37/37 全部在树内，遗漏 0、幽灵 0**。控制器本轮补的正是上一轮遗留的四处：`routes/shared/route-face.ts`（`design:154`）、`settings/switches.ts`（`design:179`）、`panels/entry-form.module.css`（`design:167`）、`panels/prompt-hub-launcher.module.css`（`design:169`）。
- **不在该段口径内的文件（说清边界，避免把清单当穷举）**：`tests/**`（design 的 tests 段只列 `*.spec.ts(x)`，`tests/stubs/ui-primitives.ts` 是测试替身辅助文件）与包根配置文件（`package.json` / `tsconfig*.json` / `tsdown.config.ts` / `vitest.config.ts` / `cordis.patch.yml` / `README.md` / `.gitignore`）—— 它们由 `design:128-136` 的包根段承担，不参与 `src/**` 的目录树比对。
- 目录形态本身与 `R-2-CM-PKG-3` 一致：`client/` 二级目录只 `panels/ behaviors/ i18n/ contracts/ settings/`、根只 `index.ts`（`tests/faces-layout.spec.ts:79/95` 机械守）。

**架构与依赖方向**：design 的 mermaid（Browser → Routes → Service/Polish → Store/LlmRuntime）在代码中同构：`src/index.ts:178` 装配 host 两服务 + routes，`src/client/index.ts:404` 装配 client 三条槽位 + 设置卡 + 字典。**无向上依赖**：`src/client/**` 只导入 `src/shared/**`（protocol/prompt-entry/config）与 `@heavenzhen999/dsh-plugin-shared/client`，零 `node:`、零 `../../behaviors`、零 `../../routes`；`tests/faces-layout.spec.ts:116` 把「浏览器侧无 `node:`」做成机械断言。

**边界溢漏审计（`Boundary Commitments` / `Out of Boundary` / `Allowed Dependencies`）**：

- 非包改动共 9 个文件：`README.md`、`docs/limits/prompt-hub.md`、`pnpm-lock.yaml`、shared 的 `slot-names.ts` / `client/index.ts` / `plugins-settings-seat.ts` 及两份钉值 spec、以及 `docs/todo/20261113-路由面门禁落差.md`。前 8 个都在 design 的 Modified Files 清单内（seat 一行属 9.1 修订后的「设置卡席位登记」例外：`plugins-settings-seat.ts:73 'prompt-hub': 100`，零新增导出、零签名变化、既有 9 键未动）→ **无溢漏**。第 9 个（B1）现已由 `design:216` 登记进 Modified Files → **无溢漏**（内容本身是按 `AGENTS.md` 的「标准与现状落差登记」纪律写的两条门禁落差，见 `review-3.2.md` F5/F6）。
- 禁止项逐条核：未改上游包/未写其数据/未读其 SQLite（`src` 内 `sqlite|prompt-library` 0 命中）；未改 `docs/standards/` 与 `历史计划归档`；无 client 侧 FS（`faces-layout.spec.ts:116` + `client/behaviors/api.ts` 同源相对路径 fetch）；无 `submit()`（`polish-action.tsx:588` 注释 + `prompt-hub-panel.spec.tsx` 的 submit 零调用断言）；无 `#` 键拦截与侧边栏注册（见 §7 的 9.2/9.3）。

## 7. 阻塞任务与 Implementation Notes

- `_Blocked:_`：**0 命中**。`- [ ]` 共 13 行：9 个父级标题（1.–9.）+ 第 10 组 + 10.1/10.2/10.3。34 张可执行叶子票全 `[x]`。
- `## Implementation Notes`（tasks.md 338–368 行）逐条消化情况：

| 备注条目 | 状态 | 落点／判断 |
| --- | --- | --- |
| 守卫落点在 `routes/shared/route-face.ts`、`index.ts` 只做清单 | 已消化 | `routes/index.ts:39` + `tests/routes/prompts.spec.ts:378/402` |
| `logError` 接缝只收 path/stage/类名 + 正向断言 | 已消化 | `route-face.ts:106/188`；`prompts.spec.ts:287`、`polish.spec.ts:379` |
| `RC=` 必须与输出同落 log | 已消化 | 本轮 `verify-full.log` 末行 `RC=0`；各票 `.log` 同形 |
| 注释禁裸章节坐标 | 已消化 | lint `dsh(no-plan-coordinate)` 0 违规 |
| 取消 `signal` 传导到装配 + 「取消不写日志」用例 | 已消化 | `routes/polish.spec.ts:313/339/360`；`index.spec.ts:704` |
| 6.2 三处几何缺口（null 兜底／数值哨兵／maxHeight 归零） | 已消化 | 显式 `source` 标记 + 兜底宽度；`prompt-hub-panel.spec.tsx:437/451/477/488/1017/1026` |
| 6.4/6.5 裁决（两种空态归 6.5、回落不关浮层、`notice` 复位；另有「降级哨兵改显式标记 → `panel-anchor.ts` 契约同步」，落点 `panel-anchor.ts:58-70`，与 §5 契约 4 同源） | 已消化 | `976/998/849/868`、`panel-anchor.ts:58-70` |
| 6.6：`EntryForm` 零消费者、标签 chip 无承载者 | 已消化 | `9.1` 挂载（`panel.spec.tsx:1123` 块）+ `6.7` chip（`:1048/1065`） |
| 6.7 四条（写失败提示／丢行回 ok／IIFE 无 catch／invalid 族区分） | 已消化 | `entry-form.spec.tsx:500/514`、`api.spec.ts:344/402/413` |
| 7.2 两条（`polishPlacement` 用数值哨兵、复制失败零用例） | 已消化 | `polish-action.spec.tsx:768/779`、`:679/702/718` |
| 7.4 F-2（`switches.ts` 自造快照契约） | 已消化 | `settings/switches.ts:32` 改为 `Pick<SettingsScopeFace, 'getSnapshot'>` |
| 8.1 F-1/F-2/F-5/F-6（dispose 断言、冗余判据、翻转夹取、portal 标记） | 已消化 | `clip-action.spec.ts:266/338`、`:362-402`；`index.ts:369`、`panel.tsx:356`、`polish-action.tsx:406` |
| 8.2 F-1/F-5/F-7（ClipToast 消费者、层级、`void save()` 无 catch） | 已消化 | `index.spec.ts:567/621`、`clip-action.spec.ts:402`、`entry-form.spec.tsx:514` |
| 9.1 遗留：`index.spec.ts` 两处 `describe` 带历史坐标 | 已消化（9.3） | `2a39e81` 改写；剩余 10 处标题仍带评审编号 → 见下 |
| 9.2 四条 Suggestion（测试自写 sort 的鉴别力、`registered===1` 恒真、probe log 占位、上游 10/11 属快照） | **未消化** | 转 10.3 校正；**不阻塞**（只影响证据可复核性，不影响实现行为；本轮判据由真机两项的环境前置决定，与本条无关） |
| 9.3 F-1 尾部：同包剩余同类标题 + 一处注释「另开清理票」 | **未消化** | 本轮实数 10 处 `describe`/`it` 标题带评审编号（正则计数；9.3 记 7 处，口径差未复核）；lint 不报，**不阻塞**（同上） |

**判断**：无阻塞任务；两条未消化项都是证据/命名洁癖，不改变任何需求的可观察行为。§7 的表格是「有落点的横切结论」，不是穷举 tasks.md 原文（上一轮缺 6.4/6.5 的降级位一行，本轮已补在该行附注里，不算新的未消化项）。

## 8. 满足度汇总

| 口径 | 结果 |
| --- | --- |
| 52 条验收标准的实现位 | **52/52 有**（见 §9 矩阵） |
| 52 条的自动化测试位 | **51/52 有**：50 条完整；**9.2 部分自动化**（「打字/回删/回车不被拦」已有用例）；**9.3 纯静态**（注册面无断言） |
| 未满足需求 ID（无实现位 / 无任何验证位） | **无** |
| 仅 jsdom、需真机复核的 ID | 1.1 1.2 1.3 1.4 1.5 5.1 5.2 5.5 6.1 6.2 6.3 6.5 7.2 7.3 7.4 7.7 8.1 9.1 9.2（共 19 条） |
| 文档滞后（本轮全关） | D1（`PanelAnchorRect.source`）、D2（Directory Structure 37/37，遗漏 0）、D3（`ClipAction` 三文件）、B1（`docs/todo` 入 Modified Files） |
| 任务级评审覆盖度 | **28/34**（缺 1.1 / 1.2 / 1.3 / 2.1 / 2.2 / 2.3；2.2、2.3 已补核，见 §1） |

**DECISION 理由（MANUAL_VERIFY_REQUIRED）**：机械项全绿、52/52 有实现位、跨任务契约 6/6 一致、设计对齐无漂移（Directory Structure 37/37）、边界无溢漏、阻塞任务 0 —— 本轮的本地整改项（D1/D2/D3/B1）已全部关闭，没有具体失败可供 NO-GO 驱动。**剩下的只有两类「必需校验无法完成」**：① 本 worktree 的包未装载进运行 profile，真机浏览器交互（同宽贴合 ≤2px、真实 Tab 序列、真实 `mousedown` 折叠选区）无法取证；② 未与上游同装，真机并存截图无法取证。二者已登记在 `task-back/manual-verify.md`，属缺环境前置而非本地可整改缺陷，故按 `kiro-validate-impl`「必需校验无法完成时返回 MANUAL_VERIFY_REQUIRED」判 MANUAL。

**不得据此报 FEATURE_GO（写死给 10.2）**：① `verify-full.md` 的全量证据早于本轮 keydown 用例，已过期，10.3 收口时必须重跑 `pnpm check:all` 覆盖；② 评审覆盖度 28/34 这条打折项未消除；③ 上面两处真机缺项未补齐。三条任一未关，10.2 只能报「缺环境前置的完成断言」。

## 9. 需求覆盖矩阵（52 条，全量）

> 实现位路径均相对 `packages/dsh-prompt-hub/`；测试位写 `spec 文件 > 用例名`。
> 「结论」三档：**满足**＝有实现位 + 自动化测试位；**满足（静态）＋已知可自动化缺口**＝主要靠静态核对，缺口已点名且部分可自动化；**实现✓/验证打折**＝有实现位与 jsdom 断言，但最终判据需真机复核（见 §8）。

### 9.1 需求 1：浮层与输入框同宽、贴近展开

| 需求 ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 1.1 | `src/client/components/panels/prompt-hub-panel.tsx:338`（`PromptHubPanel`；`PANEL_GAP=8` 见 `:85`）+ `prompt-hub-launcher.tsx:108`（槽位元数据） | `tests/client/components/panels/prompt-hub-panel.spec.tsx:368`「下边缘贴在卡片上边缘上方 8px，不遮挡输入框」；`:351`「关闭态不渲染浮层，开启后出现、再关闭即消失」；`prompt-hub-launcher.spec.tsx:297`「点击后浮层出现，再点收起」 | 实现✓/验证打折（真机同宽待复核） |
| 1.2 | `src/client/behaviors/panel-anchor.ts:106`（`createPanelAnchor`）、`:115-123`（`measure`） | `panel-anchor.spec.ts:146`「有 composer 卡片时返回该节点的实测矩形」；`prompt-hub-panel.spec.tsx:392`「宽度取自锚定实测宽度（误差 ≤2px），左边缘与锚点水平对齐」、`:402`「锚点推来新矩形后宽度与位置跟随，卸载时退订」 | 实现✓/验证打折（≤2px 需真机） |
| 1.3 | `src/client/components/panels/prompt-hub-panel.tsx`（`maxHeight` 夹取；常量 `:88-94`） | `prompt-hub-panel.spec.tsx:378`「高度上限收在视口内：内容超高走内部滚动，外壳不越出视口顶部」、`:488`「卡片上边缘贴近视口顶时仍给可见高度下限」 | 实现✓/验证打折 |
| 1.4 | `src/client/components/panels/prompt-hub-panel.tsx`（焦点管理与 Tab 序列，`:244`）+ `prompt-hub-launcher.tsx:79/179`（必填 `onReturnFocus` prop）、`prompt-hub-panel.tsx:420`（关闭时调用） | `prompt-hub-panel.spec.tsx:630`「打开后焦点落在搜索框，占位文案取字典」、`:639`「Tab 从最后一个可聚焦元素回到第一个，Shift+Tab 反向循环」、`:661`「Esc 关闭浮层并把键盘还给输入框，草稿快照前后一致」 | 实现✓/验证打折（真实 Tab 序列待复核） |
| 1.5 | 同上一行（外点 / Esc / 二次点击三条关闭路径，均不写草稿） | `prompt-hub-panel.spec.tsx:661`、`:680`「浮层外点击关闭，草稿快照前后一致」、`:695`「再次点击触发按钮关闭，草稿快照前后一致」 | 实现✓/验证打折（Esc 回焦真机待复核） |
| 1.6 | `src/client/components/panels/prompt-hub-panel.tsx:504-505`（`role="dialog"` + `aria-modal="false"` + 可读名） | `prompt-hub-panel.spec.tsx:320`「标记为对话框语义：role="dialog"、aria-modal="false"，可读名取字典的面板标题」 | 满足 |

### 9.2 需求 2：标签过滤与关键词搜索

| 需求 ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 2.1 | `src/client/components/panels/filter.ts:76`（`filterEntries`，不区分大小写包含，标题或正文） | `tests/client/components/panels/filter.spec.ts:54`「关键词命中标题或正文任一处即保留」、`:59`「大小写不敏感」、`:75`「只认连续子串」（无模糊匹配） | 满足 |
| 2.2 | `filter.ts:76`（标签 AND）+ `prompt-hub-panel.tsx:1048`（标签 chip）+ `client/behaviors/panel-state.ts:101`（`toggleTag`） | `filter.spec.ts:82`「单选标签只保留带该标签的条目」、`:87`「多选标签按同时具备过滤」、`:97`「标签开关只改筛选条件，不动条目数据」；`prompt-hub-panel.spec.tsx:1048`「每个标签一个 chip；点击切标签筛选、再点取消」、`:1065` | 满足 |
| 2.3 | `filter.ts:76`（三参求交集） | `filter.spec.ts:120`「只保留同时满足关键词与标签的条目」、`:132`「三参直调…结果与经筛选状态求值一致」 | 满足 |
| 2.4 | `filter.ts:94`（`resolveListState` → `no-match`）+ `prompt-hub-panel.tsx`（「清除筛选」→ `panel-state.clearFilter`） | `filter.spec.ts:140`「有条目但筛选后零命中判「无匹配」」、`:146`；`prompt-hub-panel.spec.tsx:976`「有条目但筛后零命中：空态 + 清除筛选，点它后筛选清空且列表恢复」 | 满足 |
| 2.5 | `filter.ts:94`（`no-entries` 分支） | `filter.spec.ts:150`「词库本来零条判引导态，与筛选条件是否为空无关」；`prompt-hub-panel.spec.tsx:998`「本来零条：给引导态而不是清除筛选，两态互斥」 | 满足 |

### 9.3 需求 3：条目插入与覆盖

| 需求 ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 3.1 | `src/client/components/panels/prompt-hub-panel.tsx:433/437/441`（`captureInsertion` + `insertText`，二次失败回落 `setDraft(existing + payload)`）+ `prompt-hub-launcher.tsx:199-200`（缺省插入动词补全，无快照时整段写入） | `prompt-hub-panel.spec.tsx:810`「追加：条目正文以换行接在草稿末尾，光标落末尾、浮层关闭并回焦输入框，不发送消息」、`:833`（二次成功不回落）、`:849`（重取仍失败回落）；`tests/client/index.spec.ts:538`「追加时草稿非空则以换行分隔」 | 满足 |
| 3.2 | `prompt-hub-panel.tsx:451`（覆盖走 `inputActions.setDraft`，光标落末尾） | `prompt-hub-panel.spec.tsx:893`「覆盖：草稿为空时不弹确认，整段替换后关浮层、回焦、光标落末尾」 | 满足 |
| 3.3 | `prompt-hub-panel.tsx:365`（`pendingOverwrite` 就地确认条）、`:455-458`（确认后才 `setDraft`） | `prompt-hub-panel.spec.tsx:914`「覆盖：草稿非空先二次确认，确认后才整段替换」；`index.spec.ts:505`「非空草稿点「覆盖」先要确认，确认前不写草稿」 | 满足 |
| 3.4 | 关闭路径全部不触草稿写面（`panel-state` 无草稿写动作） | `prompt-hub-panel.spec.tsx:661/680/695`（三条关闭路径草稿快照一致）、`:943`「覆盖确认里取消：草稿逐字不变」 | 满足 |
| 3.5 | 无 `submit()`：`PromptDraftActions` 只有 `captureInsertion/insertText/setDraft`（`:142-148`） | `prompt-hub-panel.spec.tsx:810`（替身塞入 `submit` 并断言调用 0 次，口径见 `:134`） | 满足 |

### 9.4 需求 4：条目维护

| 需求 ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 4.1 | `src/client/components/panels/entry-form.tsx:152`（`entryFormIssues`）、`:185`（`EntryForm` 三字段） | `entry-form.spec.tsx:201`「新建空表单：标题与正文的空值提示同时出现，保存按钮禁用」、`:214`、`:228`；`tests/routes/prompts.spec.ts:515` | 满足 |
| 4.2 | `src/behaviors/prompt-service.ts:180`（`createPromptService`；新增置顶 + 按 `updatedAt` 降序） | `tests/behaviors/prompt-service.spec.ts:160`「新条目置顶，id 取生成器、时间取注入时钟」、`:114`「按 updatedAt 降序返回」；`routes/prompts.spec.ts:494`「创建成功后 GET 能读到同一 id」 | 满足 |
| 4.3 | 同上一行（`update` 合并 patch + 刷新 `updatedAt`） | `prompt-service.spec.ts:267`「刷新 updatedAt，正文与标签更新，id 与 createdAt 不变」、`:295`、`:308`；`routes/prompts.spec.ts:562` | 满足 |
| 4.4 | 同上一行（`remove` 直接移除、无回收站记录）+ `entry-form.tsx` 删除二次确认 | `entry-form.spec.tsx:315`「删除先展开二次确认，文案写明不可恢复且不进回收站」、`:329`、`:342`；`prompt-service.spec.ts:361`「删除后列表与落盘内容都不再含该条（无回收站记录）」；`routes/prompts.spec.ts:614/636` | 满足 |
| 4.5 | `src/shared/prompt-entry.ts:26/29`（标签数 ≤10、单个 ≤24）、`:169`（`normalizeEntry` 按逗号/空格拆分、修剪、去重保序） | `tests/shared/prompt-entry.spec.ts:75` 块（上限）、`:58`（去重保序）、`:33`（修剪）；`entry-form.spec.tsx:238`「按逗号或空格拆分、去首尾空白并去重」、`:251`、`:268` | 满足 |
| 4.6 | `src/shared/prompt-entry.ts:32`（`PROMPT_DISPLAY_TITLE_LENGTH=40`）、`:150-153`（`displayTitle` 派生，不回写 `title`） | `prompt-entry.spec.ts:161`「标题为空时取正文首行前 40 字符，且不回写 title」、`:169`；`prompt-service.spec.ts:184`「空标题合法…存储 title 保持空串」 | 满足 |

### 9.5 需求 5：选中文本剪藏

| 需求 ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 5.1 | `src/client/components/panels/clip-action.ts:205`（`createClipAction`：选区判定 + 浮标）、`:338`（`registerClipAction`）；`clip-action-capture.ts:137`（标题取首个有内容行 ≤40 码点） | `tests/client/components/panels/clip-action.spec.ts:97`「根内选中文字时，浮标出现在选区矩形旁并 portal 到 body」；`clip-action.spec.tsx:179`「多行选中：标题取第一个有内容的行」、`:187`；`index.spec.ts:567` | 实现✓/验证打折（真机 `mousedown` 时序） |
| 5.2 | `clip-action.ts:96-190`（无范围/折叠/纯空白一律判无选区）、`:67`（排除 composer 座位） | `clip-action.spec.ts:204`「空选区（无范围 / 折叠 / 纯空白）都不出浮标，且不把节点留在 DOM 里」、`:127/147/167/188`（排除面）；`clip-action.spec.tsx:242`「空白选区不产出载荷（不建空条目）」 | 实现✓/验证打折 |
| 5.3 | `src/client/components/panels/clip-action-capture.ts`（`source.capturedAt`，角色判得出才写 `role`）+ `entry-form.tsx` 来源只读行 | `clip-action.spec.tsx:222`「source.capturedAt 取时钟…角色判得出时一并写入」、`:230`「角色判不出时 source 里没有 role 键」；`prompt-entry.spec.ts:204` 块「source 透传（需求 5.3）」；`entry-form.spec.tsx:393`「有角色时展示「采集时间 + 角色」，且来源行里没有任何可编辑控件」、`:406` | 满足 |
| 5.4 | `src/client/components/panels/clip-action-toast.tsx:27`（`ClipToast`）+ `src/client/index.ts` 装配（提示面与浮标同批注册） | `clip-action.spec.tsx:248`「点浮标即建档：…给成功提示、清选区、关浮标，且不开面板不改草稿」、`:414`；`index.spec.ts:621`「提示面组件渲染一条可读提示」 | 满足 |
| 5.5 | `clip-action-capture.ts:49`（`CLIP_BODY_MAX_LENGTH=8000`）、`:126-134`（按码点、恰好 8000 不截） | `clip-action.spec.tsx:205`「恰好 8000 码点不截断；超过则截前 8000 并标记截断」、`:281`「超 8000 码点：只存前 8000，并在提示里带上截断说明」 | 实现✓/验证打折（人工项含 8000 复核） |

### 9.6 需求 6：AI 润色

| 需求 ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 6.1 | `src/behaviors/polish.ts:305`（`polish` 单轮调用 + 聚合）；`src/client/components/panels/polish-action.tsx:137`（`startPolishRun`）、`:305`（`PolishAction` 进行中禁用） | `tests/behaviors/polish.spec.ts:214`「可用时恰好调用一次 stream，并按 block-end 聚合出完整文本」；`polish-action.spec.tsx:385`「进行中：按钮禁用、显示润色中，重复点击不发起第二次请求」 | 实现✓/验证打折（真实 provider 待复核） |
| 6.2 | `polish-action.tsx`（结果三态：替换 `setDraft` / 复制 `writeClipboard` / 放弃） | `polish-action.spec.tsx:437`「替换：只有这条路径写草稿，只写一次」、`:457`「放弃：草稿不变」、`:504`「复制：走注入的剪贴板面，草稿不变」 | 实现✓/验证打折（真机三态待复核） |
| 6.3 | `polish.ts:224`（空白文本 → `empty-draft`，不发起调用）+ `polish-action.tsx` 前置守卫 | `polish.spec.ts:557`「草稿为空且 provider / model 也为空时，empty-draft 优先」；`polish-action.spec.tsx:572`「草稿为空：提示「草稿为空」、一次请求都不发」、`:591`（仅空白）、`:603` | 实现✓/验证打折 |
| 6.4 | `polish.ts:123/234`（`model-unavailable`，不伪造结果）；`polish-action.tsx:620`（提示指向设置卡） | `polish.spec.ts:81`「provider 有效但 model 无效时判不可用」、`:584`；`polish-action.spec.tsx:620`「模型不可用：提示取字典并指向设置卡」、`:661` | 实现✓/验证打折 |
| 6.5 | `polish.ts:253`（超时）、`:289`（限流）、鉴权/网络同族映射；`src/routes/polish.ts:128`（码 → 状态码）；`src/routes/shared/route-face.ts:42`（信封） | `polish.spec.ts:431`「超时…映射为可重试的 timeout」、`:517`（码点截断）；`tests/routes/polish.spec.ts:150-190`（五条映射）、`:233`「响应体与 detail 里都查不到 provider / model / 凭据」；`polish-action.spec.tsx:520`「失败：渲染字典里的可读错误，草稿不变、可重试」 | 实现✓/验证打折（真实网络分类待复核） |
| 6.6 | `polish.ts:208-210`（`cancelled()`）、`:257-259`；`polish-action.tsx:137`（取消即中止在途请求） | `polish.spec.ts:272`「取消时返回 { ok: false } 且不填 error」、`:295/314/325/353`；`polish-action.spec.tsx:403`「取消之后返回的结果被丢弃」、`:421`「取消中止在途请求」、`:734`；`tests/routes/polish.spec.ts:313` | 满足 |
| 6.7 | `polish-action.tsx`（只经 `setDraft` 写草稿；`:588` 明示 `submit` 不消费） | `polish-action.spec.tsx:437`（只写一次）、`:457/473/488`（放弃/Esc/关闭均不改草稿）；`prompt-hub-panel.spec.tsx:810`（submit 调用 0）；`index.spec.ts:704` | 满足 |

### 9.7 需求 7：三项配置

| 需求 ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 7.1 | `src/shared/config.ts:25/42/56`（`ConfigValues` / `CONFIG_DEFAULTS` / `Config`）、`src/behaviors/config.ts:38`（schema，字段 `.volatile()`）、`src/client/components/settings/prompt-hub-settings-card.tsx`、`register.ts:120` | `tests/behaviors/config.spec.ts:66`「CONFIG_DEFAULTS 覆盖全部四项字段」、`:99`（volatile 与值面一一对应）；`tests/client/components/settings/prompt-hub-settings-card.spec.tsx:182`「渲染三行：模型行 + 两个按钮开关行」 | 满足 |
| 7.2 | `src/client/index.ts:404`（`apply` 订阅开关 → `ctx.effect` 注册/注销）+ `prompt-hub-launcher.tsx` 注册面 | `tests/client/index.spec.ts:247`「关掉「提示词」：该槽位恰一次注销、零重复注册，条目数量 2 → 1」 | 实现✓/验证打折（真机挂摘待复核） |
| 7.3 | 同上（润色槽 `polish-action.tsx` 注册面） | `index.spec.ts:287`「两个开关各自独立：只关「润色」不影响「提示词」」 | 实现✓/验证打折 |
| 7.4 | 同上（重新打开即重注册，无需刷新） | `index.spec.ts:260`「重新打开：恰一次新注册，条目数量回到 2（无需刷新）」 | 实现✓/验证打折 |
| 7.5 | `src/client/components/settings/prompt-hub-settings-card.tsx`（`commit` 单段实时写）+ `src/shared/config.ts`（值面） | `prompt-hub-settings-card.spec.tsx:266`「选择 provider 发一次写」、`:275`「选择 model 发一次写」、`:284`「同值不发写」；`polish-action.spec.tsx:332`（下一轮润色读到新草稿） | 满足 |
| 7.6 | `src/shared/config.ts:42`（默认值唯一真源；schema 逐字段 `.default(CONFIG_DEFAULTS.x)`，卡用 `initialDraft={CONFIG_DEFAULTS}`） | `config.spec.ts:109/115`「缺省值只引自 CONFIG_DEFAULTS：代码面没有字面量」；`prompt-hub-settings-card.spec.tsx:225`「两个开关默认取 CONFIG_DEFAULTS：均开启」 | 满足 |
| 7.7 | `src/client/index.ts:404`（两开关都关时设置卡仍在）+ `src/client/components/settings/register.ts` | `index.spec.ts:298`「两个都关：槽位归零，设置卡仍在，从卡里重开即挂回」 | 实现✓/验证打折 |

### 9.8 需求 8：数据持久化与降级

| 需求 ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 8.1 | `src/behaviors/store.ts:66/73/78`（`resolveDshHome` → `~/.dsh/prompt-hub/prompts.json`）、`:45`（文档 `version: 1`） | `tests/behaviors/store.spec.ts:69`「缺省 DSH_HOME 时落到 ~/.dsh/prompt-hub/prompts.json」、`:74`「DSH_HOME 非空时优先，且与上游 prompt-library 目录不共享路径」 | 满足 |
| 8.2 | 无 SQLite 代码：`src/` 内 `sqlite|prompt-library` 0 命中；只读/写 JSON 单文件 | `store.spec.ts:74/78`（目录与上游不共享）；**无「未读 SQLite」的直接否定断言**，靠源码 grep 0 命中 + 依赖面审查 | 满足（目录分离用例 + 源码 grep 静态取证） |
| 8.3 | `store.ts:93`（`StoreLoadResult` 的 `missing` 分支）、`:346`（`createPromptStore`）+ `prompt-hub-panel.tsx` 引导态 | `store.spec.ts:94`「返回 kind=missing、空列表与 path，且不创建目录」、`:106`（永不抛错）；`routes/prompts.spec.ts:470`；`prompt-hub-panel.spec.tsx:1103`；`api.spec.ts:246` | 满足 |
| 8.4 | `src/behaviors/store.ts:358/362`（`corrupt` 分支：空列表 + `path`）、`:283`（写入前改名 `.corrupt-<stamp>` 保留原文件）+ `prompt-hub-panel.tsx` 只读提示 | `store.spec.ts:113`「非法 JSON → kind=corrupt、空列表、原文件字节不变」、`:127`「未知 version 按损坏处理」、`:161`、`:295`「损坏文件在写入前被改名保留」；`routes/prompts.spec.ts:481`；`prompt-hub-panel.spec.tsx:1088`；`api.spec.ts:265` | 满足 |
| 8.5 | `store.ts`（`.tmp-<pid>` 写入 → fsync → `rename`；进程内写队列串行化） | `store.spec.ts:217`「写后 load 读到同一份内容」、`:232`「save 前后 inode 必须变化」、`:244`「未被就地改写」、`:263`「不留临时文件」、`:282`「并发两次 save 终态为最后一次」 | 满足 |
| 8.6 | `store.ts`（`StoreWriteError` 带阶段）+ `route-face.ts:42`（500 `store-write-failed`）+ 表单保留编辑内容 | `store.spec.ts:364`「StoreWriteError 带可读消息与阶段，便于路由映射 500」；`routes/prompts.spec.ts:527`；`entry-form.spec.tsx:500`「上层只回可读错误键（写失败 / 网络）时渲染提示，不静默」 | 满足 |
| 8.7 | `src/client/behaviors/api.ts`（同源相对路径 `fetch`，零文件系统）+ 面纯度 | `tests/faces-layout.spec.ts:116`「浏览器侧不出现 node: 内置模块导入（需求 8.7）」；`api.spec.ts:87`「列表：GET 集合端点」 | 满足 |

### 9.9 需求 9：与上游并存、不干扰输入、双语

| 需求 ID | 实现位 | 测试位 | 结论 |
| --- | --- | --- | --- |
| 9.1 | `src/client/components/panels/prompt-hub-launcher.tsx:108`（id `prompt-hub`、order 12）、`polish-action.tsx:64/67`（id `prompt-hub-polish`、order 13）+ 共享槽名常量 | `tests/client/index.spec.ts:729`「上游 10/11 与本包 12/13 同槽排序为 10、11、12、13，四 id 唯一且各注册一次」；`prompt-hub-launcher.spec.tsx:263`「注册到共享槽名常量上，id 唯一、order 取 12」；`polish-action.spec.tsx:289`「order 取 13」 | 实现✓/验证打折（真机并存未做） |
| 9.2 | 无 `#` 触发：`src/client/index.ts:86` 只注入 `['locale','slots','configForms']`，无 `#` 处理器；唯一的 document 级 keydown 是 `polish-action.tsx:388-400`（`phase !== 'idle'` 时挂载），**只拦 `Escape`**（`:391` 先 `if (event.key !== 'Escape') return`，`:392` 才 `preventDefault`） | `polish-action.spec.tsx:505`「Esc 监听不吞输入：普通打字、回删与回车放行，只有 Esc 被拦」——从真实挂进文档的 `input` 派发 `a`/`Backspace`/`Enter`/`Escape`，断言 `defaultPrevented` 为 `[false, false, false, true]`，并断言运行中 Esc 只关结果（在途请求 `aborted`、草稿逐字不变、`submit` 0 次）；变异自检：删掉 `:391` 的守卫后该用例 1 failed（`impl-10.1-mutation.log`） | **满足（静态）＋已知可自动化缺口**：可观察行为「不吞输入」已有自动化用例；**缺口**＝「无 `#` 触发处理器」仍只有 `rg` 静态取证（`impl-9.2.md`），无处理器/注册面断言 |
| 9.3 | 无侧边栏菜单注册：注册面仅两处 `conversation.input.left` 项 + 剪藏浮标 + 设置卡，无 menu 服务依赖 | **无自动化用例**；同上静态核对（`impl-9.2.md`） | **满足（静态）＋已知可自动化缺口**：缺口＝「未注册菜单入口」无注册面断言（可在 `index.spec.ts` 的注入名集合上机械断言，见 REMEDIATION 第 5 条） |
| 9.4 | `src/client/i18n/index.ts:20`（`NS`）、`:28`（`KEY`）、`:135`（键类型）、`:160/243`（`zh`/`en`）；组件只经 `t` 取文案（`src/client` 内非注释 CJK 0 命中） | `tests/client/i18n/locales.spec.ts:32`「zh 与 en 键集双向相等」、`:49`（KEY 取值不重复）、`:74`「en[key] 与 zh[key] 不同值」、`:79`「en[key] 不含 CJK」、`:107`「错误码全集与文案映射的键集一致」 | 满足 |

## 10. 计数与自检

| 项 | 计数 |
| --- | --- |
| 需求验收标准总数 | 52 |
| 有实现位 | 52 |
| 有自动化测试位 | 51（50 完整 + 9.2 部分）；纯静态 1（9.3） |
| 无实现位 / 无任何验证位 | 0 |
| 实现✓但最终判据需真机复核 | 19 条 ID（见 §8） |
| 跨任务一致性检查 | 6 项全一致（D1 关闭） |
| 设计对齐检查 | 组件表 15/15 命中；Directory Structure 37/37（D2 关闭，遗漏 0） |
| 边界审计 | 非包改动 9 文件全部在 Modified Files 内（B1 关闭）；禁止项 0 违反 |
| 阻塞任务 | 0 |
| 未消化 Implementation Notes | 2 条（均为证据/命名洁癖，与判据无关） |
| 任务级评审覆盖度 | 28/34（缺票点名与降级声明见 §1.1） |
| 本轮改动面 | 1 个测试文件 +1 用例（未改 `src/**`；`design.md` 由控制器改） |

**本轮未复核的内容（如实声明）**：① 未重读 28 份 `review-*.md` 的全文，仅按 `grep -rln APPROVED`、票号对照与抽样核对覆盖度；② 未复核 1.1–1.3、2.1 四张缺票（本轮只补核 2.2/2.3），这仍是 10.2 的打折项；③ 未重跑 `pnpm check:all`（改动后只跑单包 test/typecheck + 全仓 lint，见 §2）；④ 未做真机浏览器与真机并存复核；⑤ `decisions.md` 的「未采纳的两条」保持现状（属已裁决不动项，不计入不合格）；⑥ 上游 `order` 10/11 属 `0.17.3` 快照字面量，上游升级后需重核（9.2 已登记）。

RC=0
