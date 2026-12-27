# 特性级校验报告 · 20261113-ui-plus-session-info（单枚模型徽章版）

- **DECISION: MANUAL_VERIFY_REQUIRED**（全部可自动校验项通过；缺真机冒烟，`task-back/smoke-manual.md` 不存在）
- 校验对象：14 个叶子任务 1.1–1.3 / 2.1–2.2 / 3.1–3.2 / 4.1–4.2 / 5 / 6 全部 `[x]`，分支 HEAD `afd7e54a`，工作区 `git status --porcelain -uall` = 0 行
- 实现提交链：`8eef76a3 → 575530be → c51d62df → 6142e2c5 → 7ce8c9b0 → 8d8347df → 1462657e → 8edfd4d4 → 2161a35f → b9c92a7e → afd7e54a`
- 校验者：validate-7（`model=deepseek-flash` / `reasoning_effort=high`）；语言 zh

## Validation Report

- **DECISION**: MANUAL_VERIFY_REQUIRED
- **MECHANICAL_RESULTS**:
  - Tests: **PASS** — `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → **RC=0**，`Test Files 13 passed (13)` / `Tests 191 passed (191)`；同批 `typecheck` / `build` / `lint` / `fmt:check` / `node scripts/check-repo.mjs` 均 **RC=0**。全部读 `task-back/verify-full.md` + `task-back/gate.log`（本 feature 生命周期内全量只跑一次，不重跑）
  - TBD/TODO grep: **CLEAN** — `packages/dsh-ui-plus/{src,tests}` 对 `TBD|TODO|FIXME|HACK|XXX` **0 命中**（`docs/` 历史文档未计入）
  - Secrets grep: **CLEAN** — 同范围 `(password|api_key|apikey|secret|token)\s*=` **0 命中**
  - Smoke boot: **MANUAL_REQUIRED** — `command -v dsh` 无输出（本机未安装 dsh CLI），`pnpm smoke`（`node scripts/smoke.mjs`）前置即失败（该脚本第 14 行要求 PATH 上有 dsh CLI 且 `lib/` 已构建）；故运行时存活未取得证据，不以「测试通过」推断能启动
- **INTEGRATION**:
  - Cross-task contracts: **一致**。三值键四处同名同值：值面 `src/shared/config.ts:29,45-48`（`ModelBadgeMode` / `CONFIG_DEFAULTS.modelBadge='always'`）↔ schema 面 `src/behaviors/config.ts:48-51`（`z.union([always,mainOnly,never]).default(CONFIG_DEFAULTS.modelBadge)`）↔ 门控 `src/client/index.ts:208-215,316`（`enabled && modelBadge !== 'never'`，缺省取 `CONFIG_DEFAULTS`）↔ 卡内 `src/client/components/settings/ui-plus-settings-card.tsx:50-54,99-101`（`MODE_OPTIONS` 逐字相同三值，写入 `commit('modelBadge', next)`）
  - Shared state consistency: **一致**。取值拼装链 `contracts.ts:351-367`（`resolveBadgeNames`）→ `model-badge.tsx:191-197,234-239`（`buildModelCopyText` / `formatModelLine`）与 2.1/2.2 的 `BadgeNames.providerLabel` **非可选**口径一致（未用空串判「目录未命中」，命中判据取 `names.providerLabel ?? 兜底链`）；i18n 键 `KEY.modelBadgeOption{Always,MainOnly,Never}` 由卡 `MODE_OPTIONS` 按 `UiPlusKey` 编译期消费，`KEY.badgeCopy{Done,Failed}` 由 `model-badge.tsx:240` 消费，两侧无拼写漂移
  - Boundary audit: **通过**。`src/client/**` 对 `src/behaviors/config.ts` **零引用**（含 `import type`）；client 半区值导入仅 `@deepseek-ai/dsh-client-ui-primitives`（冻结表内，design Allowed Dependencies 明列）+ `@heavenzhen999/dsh-plugin-shared/client`；槽注册入参形状 `{name,id,order,locale}` 与同槽既有占用者 `dsh-git-worktree`（`order:-30`）同形，本方 `order:-20` 与其不冲突；组件 props 与 `ModelBadgeProps` 逐字段匹配（`index.ts:325-335`）
- **COVERAGE**:
  - Requirements mapped: **30/30**（1.1–1.7 / 2.1–2.3 / 3.1–3.6 / 4.1–4.8 / 5.1–5.4 / 6.1–6.2，原文编号）
  - Coverage gaps: **无未映射条目**；1 条口径差见「观察项 1」（1.7，归 LOCAL）
- **DESIGN**:
  - Architecture drift: 组件图与实盘一致（Entry→Gate→Badge、Badge→Lookup→Directory/Fallback、Entry→Card→configForms 均落地）；实现多出两个 design 未列但属既有文件的改动面：`tests/stubs/{model-catalog,segmented-control,ui-primitives}.ts*`（任务 1.2 认领）与 `tests/smoke.spec.ts`（4.1 重写，IM 记录在案），无未认领孤儿
  - Dependency direction: **无违规**（无向上导入；client 不触碰 behaviors 配置面；无新增包名依赖，`package.json` 依赖面自 merge-base 未变，仅版本号 0.5.0）
  - File Structure Plan vs actual: **匹配**。`git diff --stat $(git merge-base master HEAD)..HEAD` 的包内改动面与 design `Modified Files`（含根 `README.md`）逐项对应；`Deleted Files`（`session-id-badge.tsx`、其 spec）实际不存在
- **OWNERSHIP**: LOCAL
- **UPSTREAM_SPEC**: N/A
- **BLOCKED_TASKS**: 无（`grep -c '_Blocked:_' tasks.md` = 0）
- **REMEDIATION**: 无代码整改项。补件动作：在装有 dsh CLI 的机器上装 web profile → 按 design 手工验收（三段可读名 / 仅主会话 / 复制两行 / 总闸关闭后按原值恢复 / 会话头与设置卡均无 session id 残留）→ 结果写入 `task-back/smoke-manual.md` → 重跑 `/kiro-validate-impl` 方可升 GO

## 机械检查逐项（A–D）

| 项 | 命令 / 取证 | 结果 | 判据结论 |
| --- | --- | --- | --- |
| A 全量套件 | 读 `task-back/verify-full.md:1,15-20`；`task-back/gate.log`（100 行，尾行 `=== RUN END 2026-11-20T19:24:18 ===`） | 六项 RC=0（test/typecheck/build/lint/fmt:check/check-repo） | PASS |
| A 证据新鲜度 | `git log -- packages/dsh-ui-plus` 末条代码提交 `b9c92a7e 19:23:49`；`afd7e54a` 仅含 `task-back/*.md` + `tasks.md`；gate.log mtime `19:24:18`、verify-full mtime `19:24:48`；工作区 0 行 | 证据晚于最后一次代码改动 | 新鲜，成立 |
| A 证据形态缺口 | `grep -n 'RC=' gate.log` → 0 命中 | 六条命令的 `echo RC=$?` 落在 stdout 未进日志 | 观察项 5（不阻断：`verify-full.md:1` 已逐项给 RC，日志尾部可见成功标记） |
| B 残留标记 | `grep -rnE 'TBD\|TODO\|FIXME\|HACK\|XXX' packages/dsh-ui-plus/{src,tests}` | 0 命中 | CLEAN |
| C 硬编码密钥 | `grep -rniE '(password\|api_key\|apikey\|secret\|token)\s*='` 同范围 | 0 命中 | CLEAN |
| D 运行时存活 | `command -v dsh` → 空；`scripts/smoke.mjs:14,96` 以 `spawnSync('dsh', …)` 起 web 服务 | 无法执行 | MANUAL_REQUIRED（缺 dsh CLI + 装好 profile） |

## 覆盖矩阵（30/30）

| 需求 | 实现位（文件:行） | 测试位（用例名） |
| --- | --- | --- |
| 1.1 有选择信息即显示 | `client/index.ts:311-347`（注册项）+ `badge/model-badge.tsx:118-137,229-232` | `smoke.spec.ts`「默认值下模型徽章进会话头槽，注册项带负序号与语言座位」；「model-badge 注册项把 useSessions 透传给组件，投影能渲染出模型名（需求 1.1）」 |
| 1.2 三段顺序与分隔 | `contracts.ts:90,122-131`（`formatModelLine`）+ `model-badge.tsx:234-239` | `contracts.spec.ts`「正常三段：provider 显示名 · 模型显示名　思考等级可读名」 |
| 1.3 用显示名 | `contracts.ts:232-247`（`lookupCatalog`）、`351-367`（`resolveBadgeNames`）+ `provider-display.ts:64-103` | `contracts.spec.ts`「provider 与模型都命中时返回两个显示名」；`model-badge.spec.tsx`「provider 与模型都是目录显示名、思考等级是目录可读名，且不走兜底链」 |
| 1.4 标识先出、显示名后替换 | `model-badge.tsx:93-99,136-137,148-167`+ `contracts.ts:363-364` | `model-badge.spec.tsx`「解析前显示原 id，解析落地后替换为显示名」；「解析失败保留原 provider id 而不是空白」；「目录晚到（订阅推送）后自愈为显示名」 |
| 1.5 思考等级可读名 / 原值兜底 | `contracts.ts:258-274`（`resolveEffort`）+ `model-badge.tsx:97` | `contracts.spec.ts`「投影有值时取该值 + 目录中同 id 的可读名」；「目录无该等级…退化为大写原值」；`model-badge.spec.tsx` 同名三例 |
| 1.6 缺等级省略不加占位 | `contracts.ts:129-131` + `model-badge.tsx:236-237` | `contracts.spec.ts`「缺思考等级时整段省略，且无尾随分隔符」；`model-badge.spec.tsx`「投影与目录都没有等级时整段省略，末尾不留全角空格」 |
| 1.7 两段皆缺只呈现可得段 | `contracts.ts:122-132`（只剩等级段）+ `model-badge.tsx:232` | `contracts.spec.ts`「两端皆空时只剩思考等级段，且不带前导分隔（需求 1.7）」；`model-badge.spec.tsx`「provider 与 model 皆空串时不渲染空气泡」（口径差见观察项 1） |
| 2.1 无模型信息不渲染 | `model-badge.tsx:229-232` + `contracts.ts:96-100` | `model-badge.spec.tsx`「useSessions 缺失 / projectionValues 缺失 / lastUsed 与 next 皆 null 时不渲染任何节点」（3 例） |
| 2.2 读取异常吞掉 | `contracts.ts:237-246,264-273,315-326,329-339` + `model-badge.tsx:66-74` + `index.ts:146-167` | `contracts.spec.ts`「目录结构异常时同样收敛为空对象」；`model-badge.spec.tsx`「快照读取抛错时吞掉异常，且异常消失后的下一次渲染仍能出徽章」；`smoke.spec.ts`「目录句柄查询抛错时按空目录降级」 |
| 2.3 切会话不残留 | `model-badge.tsx:83-85`（`namesKey`）、`136-137`、`148-167`（`alive`）、`182-186` | `model-badge.spec.tsx`「换 sessionId 并换投影后旧模型名与旧显示名都不残留」；「切换会话后迟到的旧解析结果不落地」；「同一 provider 换会话时不沿用上一会话的显示名」 |
| 3.1 三种显示方式 | `shared/config.ts:29` + `behaviors/config.ts:48-51` + `settings/ui-plus-settings-card.tsx:50-54` | `behaviors/config.spec.ts`「round-trip：模型徽章的三个取值逐个往返」；`ui-plus-settings-card.spec.tsx`「三选一逐段切换…（需求 3.1）」；`smoke.spec.ts`「三种显示方式在槽内的注册结果」 |
| 3.2 「显示」全会话 | `model-badge.tsx:120,131` + `index.ts:316` | `model-badge.spec.tsx`「显示方式为「显示」时子会话照样渲染」 |
| 3.3 「仅主会话」子会话不显示 | `model-badge.tsx:76-80,131` | `model-badge.spec.tsx`「行带父会话标识时不渲染，且零占位」；「行不带父会话标识时照常渲染」；`smoke.spec.ts`「显示方式改为「仅主会话」后不重挂也即时生效」 |
| 3.4 「不显示」零注册零占位 | `index.ts:316,237-259` + `model-badge.tsx:131,229` | `smoke.spec.ts`「模型徽章设为「不显示」时零注册」；「…连会话头槽都不占」；`model-badge.spec.tsx`「显示方式为「不显示」时不渲染」 |
| 3.5 默认「显示」 | `shared/config.ts:45-48` + `behaviors/config.ts:48-51` | `behaviors/config.spec.ts`「模型徽章的默认值为「显示」（需求 3.5）」；`ui-plus-settings-card.spec.tsx`「快照未带值时回落 initialDraft」 |
| 3.6 总闸关闭保留取值、重开照原值 | `index.ts:208-215,237-259` + `shared/config.ts:35` | `smoke.spec.ts`「总闸关闭时模型徽章不挂，即使显示方式为「显示」」；「总闸翻回开启后按原值重挂（取值不清零）」；「总闸关闭不挂，翻回后按原值（仅主会话）重挂」 |
| 4.1 提供复制动作 | `model-badge.tsx:248-261` + `badge.module.css:71-92` | `model-badge.spec.tsx`「复制按钮是徽章容器的直接子节点，容器外另有隐藏播报位」 |
| 4.2 写两行文本 | `model-badge.tsx:191-197,206` + `contracts.ts:295-308` | `model-badge.spec.tsx`「点击写两行：第一行可读名、第二行逐一对应的标识」 |
| 4.3 第一行名称 / 第二行标识 / 斜杠 | `contracts.ts:276-308` | `contracts.spec.ts`「三段齐…行内以斜杠分隔」；「第二行用的是标识而不是名称」 |
| 4.4 缺等级两行同省 | `contracts.ts:302-307` | `contracts.spec.ts`「缺思考等级时两行都省该段，且两行都不留尾随分隔符」；`model-badge.spec.tsx`「无思考等级时两行都只有两段」 |
| 4.5 1.5 秒成功标记 | `model-badge.tsx:50,215-218` | `model-badge.spec.tsx`「成功 → 对勾 + 播报，1500ms 后回默认态」 |
| 4.6 失败有提示 | `model-badge.tsx:211-214,220-225,240` | `model-badge.spec.tsx`「失败（ok=false）→ 只播报失败文案，图标不变」；「失败（reject）→ 与 ok=false 同路」 |
| 4.7 在途忽略重复 | `model-badge.tsx:171,203-204` | `model-badge.spec.tsx`「在途连点两次只触发一次写入」 |
| 4.8 提示对 AT 可见 | `model-badge.tsx:263-265` + `badge.module.css:102-112` | `model-badge.spec.tsx`：`role="status"` / `aria-live="polite"` 断言（`:266-267`）+ 上述复制两例的播报文案断言 |
| 5.1 卡内一行控件 + 说明 | `settings/ui-plus-settings-card.tsx:87-105` + `i18n/index.ts:40-48` | `ui-plus-settings-card.spec.tsx`「展开后：模型徽章行是三选一且默认「显示」…」；「两行文案齐备（模型行带说明…）」 |
| 5.2 切换即时生效 | `settings/ui-plus-settings-card.tsx:99-101` + `index.ts:334` | `ui-plus-settings-card.spec.tsx`「两行各自写对应字段：modelBadge / enabled」；`smoke.spec.ts`「显示方式改为「仅主会话」后不重挂也即时生效（需求 3.3、5.2）」 |
| 5.3 选项文案双语 | `i18n/index.ts:44-48,69-71,84-86` | `locales.spec.ts`「KEY 常量值面与三键字面量清单逐字一致」；「三键在 zh / en 两侧都存在且文案逐字落盘」；「zh 与 en 键集完全一致」 |
| 5.4 总开关行保留且可区分 | `settings/ui-plus-settings-card.tsx:106-115` | `ui-plus-settings-card.spec.tsx`「展开后：模型行是三选一、总开关行是 Switch」；「卡体首行带 data-first、末行带 data-last」 |
| 6.1 会话头无 session id 徽章 | `index.ts` 仅注册 `id:'model-badge'`（无第二注册项）；全包 grep 零命中 | `smoke.spec.ts`：`badgeIds(registered)` 恒等于 `['model-badge']`（`:278,328,337,353,362,497`） |
| 6.2 无其配置项与文案 | `shared/config.ts:37-48`（两键）+ `behaviors/config.ts:46-52` + `i18n/index.ts:32-58`（无 sid 键） | `behaviors/config.spec.ts`「值面键集恰为两个键」；`locales.spec.ts`「KEY 常量值面与四键字面量清单逐字一致」；「模型徽章行的说明文案已改写，不再提 session id」 |

## 边界审计对照（design 27–61）

| 承诺 | 核对结果 |
| --- | --- |
| 渲染面归本 spec（组件 / 局部样式 / 槽注册项 / 挂摘门控） | 成立：`model-badge.tsx` + `badge.module.css` + `index.ts:311-347`，无第二处渲染实现 |
| 取值与呈现规则（`lastUsed ?? next`、回退顺序、缺项省略） | 成立：仅在 `contracts.ts:96-132,258-274` 一处定义，组件不重写（`model-badge.tsx:191-197` 只调用） |
| 三值键四处一致 | 成立（见 INTEGRATION 第一条） |
| session id 下线（组件 / 注册项 / 配置键 / 文案键 / 测试 / 文档） | 成立：`grep -rn -i 'session-id-badge\|showSessionIdBadge'` 在 `src`/`tests`/`lib`/两份 README/`docs/limits/ui-plus.md` 全部零命中；`lib/types/client/badge/` 仅 `contracts.d.ts`/`model-badge.d.ts`/`provider-display.d.ts` |
| 硬约束：client 不得引用 `behaviors/config.ts` | 成立（零命中）；client 值导入仅冻结表内平台包与 shared |
| Out of Boundary：不碰目录服务实现 / 共享包 / 写路径 | 成立：`packages/dsh-plugin-shared` 本次零改动（diff 面不含） |
| 未声明的新隐藏依赖 | 未发现。入口只用 `slots`/`locale`/`configForms` + `ctx.inject(['modelDirectories'])` + `ctx.remote.llm`，四项均在设计 `Allowed Dependencies` 内 |
| 重校验触发器 | 未触发（槽 props 形状、投影结构、`directoryFor` 返回、`SegmentedControl`/`writeClipboard` 契约、`enabled` 语义均未变；`modelBadge` 取值集合是本次新建，非变更既有） |

## 阻塞任务与 Implementation Notes（H）

`_Blocked:_`：**0 条**。`## Implementation Notes` 9 条逐条处置（独立核实，不照抄回执）：

| IM | 处置结论 |
| --- | --- |
| 1.1 三键值族 `settings.modelBadge.option*` 与同族不同族 | 已消解：现键族统一为 `settings.modelBadge.{label,description,optionAlways,optionMainOnly,optionNever}`（`i18n/index.ts:40-48`），记载本身已过时；非阻断 |
| 1.3 README/limits 仍含旧布尔键，任务 5 收口 | 已收口：`grep -rn -i 'showModelBadge\|showSessionIdBadge' packages/dsh-ui-plus/README.md docs/limits/ui-plus.md README.md` 零命中；两份 README 已写 v0.5.0 与「一个三值 + 总开关」口径 |
| 1.3 `tests/smoke.spec.ts` 旧 5.x 编号，4.1 重写时刷新 | 已收口：现为「入口徽章槽门控（3.1/3.4/3.6）」「徽章槽门控去抖」「入口模型徽章门控与目录注入（4.1）」「入口接线」四节 |
| 2.1 `providerLabel` 非可选，3.2 不得拿空串判未命中 | 成立：`BadgeNames.providerLabel: string`（`contracts.ts:185-189`），命中判据在 `resolveBadgeNames:363` 用 `??` 而非空串比较 |
| 2.2 `toUpperCase()` 临时归一与复制文本无生产调用点 | 已收口：归一保留在取值侧（`resolveEffort:270` / `baseNames:97`，design 明许「退化大写原值」）；`buildModelCopyText` 已接入点击路径（`model-badge.tsx:191-197,206`） |
| 3.1 样式表头仍把 session id 写成现状 / 焦点环被 `overflow:hidden` 裁切 | 前半已收口（`badge.module.css:1` 已为 v0.5.0 且不再提 sid）；后半**未收口**：容器 `overflow:hidden`（`:34`）与 `:focus-visible{outline-offset:1px}`（`:89-92`）并存，裁切风险仍存，无用例/截图证据 → 计入人工验收（观察项 3） |
| 3.2 切会话定时器清理缺用例断言 | 部分收口：`model-badge.spec.tsx`「复制成功后切会话回到默认态，不残留对勾与播报」覆盖状态重置；「卸载时 `clearTimeout`」本身无直接断言（非阻断） |
| 4.1 store 订阅 disposer 未释放，由 4.2 修 | 已收口：`index.ts:174-178`（`releaseCatalogAccess`）+ effect 清理 `:338-341`；用例 `smoke.spec.ts:590` 断言卸载后 `liveStoreSubscriptions()=0` |
| 4.2 `lib` 增量残留会被发布，任务 6 清 `lib` | 已收口：`verify-full.md:22-30` 记录 `rm -rf lib` → 重建；本票复核 `lib/types/client/badge/` 无 sid 声明文件、`lib` 内 grep 零命中；`package.json.files` 含 `lib` 但内容已干净 |

## 观察项（均非阻断，归 LOCAL）

1. **需求 1.7 口径差**：纯函数层`formatModelLine`支持「只剩思考等级段」并有用例；但组件在 `providerId === '' && modelId === ''` 时整体返回 `null`（`model-badge.tsx:232`），因此「两段标识皆不可得、仅等级可得」这一子情形不呈现任何段。这与 requirements 1.7 字面（只呈现可得到的段）有差，但与 design `Error Handling`「投影缺失或为空 → 返回 null」和任务 3.2「任一前置门未通过都返回空」一致 —— 属 spec 内部口径不一致，非实现偏离设计。
2. **需求 5.2「即时生效」的真机前提**：`mode` 在注册项渲染时现取快照（`index.ts:334`）成立，但宿主是否在配置推送后重渲染会话头槽无法在本仓取证；`smoke.spec.ts:611` 的用例显式 `rerender` 后才成立。归入人工验收。
3. **焦点环裁切**（承接 IM 3.1 后半）：`badge.module.css:34` 的 `overflow:hidden` 可能裁掉复制按钮的 `outline`，静态无法判定，需真机目视键盘 Tab。
4. **vitest 的 React `act(...)` 警告**：`verify-full.md:40` 记录，指向 `model-badge.tsx:104`，191 例全绿；噪声非失败，未处理且不在本票边界。
5. **`gate.log` 无 `RC=` 行**：`echo RC=$?` 未重定向进日志，仅落 stdout；证据文件 `verify-full.md:1` 已逐项给 RC，日志尾部亦可见各项成功标记，故不阻断，但削弱了「日志自证退出码」的第一手强度。

## 为什么不是 GO

唯一缺件是**运行时存活 + 真机验收**：本机 `command -v dsh` 为空，`pnpm smoke` 无法起步；`tasks.md:127` 要求的 `task-back/smoke-manual.md` 不存在。按 `kiro-validate-impl` 与 `kiro-heaven-custom` 收尾口径，缺信任冒烟证据时结论最高为 `MANUAL_VERIFY_REQUIRED`，不得以「测试通过」代替其余要件，也不得据此声明 `FEATURE_GO`。

## 为什么不是 NO-GO

- 六项门禁 RC=0（191 例）、证据新鲜（晚于最后一次代码改动）、工作区 0 行改动
- 30/30 需求均有实现位与用例位，无未映射条目；跨任务契约、共享状态、边界承诺、依赖方向、文件布局全部通过
- 无 `_Blocked:_` 任务；IM 中两条实质收口项（4.1 disposer、4.2 lib 残留）独立复核成立
- 观察项 1 属 spec 口径不一处（design 已明确决定），观察项 2/3 属人工验收面，均不构成缺陷阻断
