# 实现计划

## 任务清单

- [ ] 1. Foundation：环境、协议与编辑器运行时就绪

- [x] 1.1 环境准备与基线：worktree 内安装依赖，确认改动前基线全绿
  - 可观察：`pnpm install --frozen-lockfile` 成功；基线测试 `RC=0`
  - _Requirements: 1.1_

- [x] 1.2 定义内置编辑器的线协议：两条路由的路径常量、编辑器状态、打开请求与结果形状、编辑器 id
  - 协议单测断言路径字符串与形状；host 与 client 两侧 import 类型可编译
  - _Boundary: SharedProtocol_
  - _Requirements: 1.1_

- [x] 1.3 实现编辑器运行时：内置表（本期仅 qoder）、探测（可执行解析）、启动（复用既有启动层与观察窗）、SSH 拒绝、错误码复用
  - 探测已装返回 resolved 路径，未装返回空表
  - 启动成功、未知编辑器、SSH、观察窗早退四种结果各有单测
  - _Requirements: 1.1, 1.3, 3.4_

- [ ] 2. Core：host 路由

- [x] 2.1 提供探测路由：只接受 GET（其余 405 + allow 头），非本机 403，探测异常返回空表
  - 空表与有编辑器两种 200 响应各有集成测试
  - _Boundary: EditorsRoute_
  - _Depends: 1.2, 1.3_
  - _Requirements: 1.1, 1.3_

- [x] 2.2 提供打开路由：校验序列（本机 → JSON → 字段 → 目录存在 → 编辑器在表内）后启动
  - 四类 400、403、500、502 各有集成测试
  - _Boundary: OpenEditorRoute_
  - _Depends: 1.2, 1.3_
  - _Requirements: 3.1, 3.2, 3.4_

- [x] 3. Core：client 合并层
  - 探测缓存：成功缓存、失败可重试、并发单飞
  - 合并纯函数：qoder 插 vscode 位并移除 vscode；无 vscode 插 cursor 后；都无插首位；qoder 未装时原样返回
  - 打开调用：非 2xx 抛带状态码与错误码的 Error
  - 可观察：四组合并边界用例全绿；探测失败后再调用会重试
  - _Boundary: BuiltinEditorsClient_
  - _Depends: 1.2_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 3.1_

- [ ] 4. Integration：把能力接到两个菜单

- [x] 4.1 组装与注入：把两条路由与运行时接进组合根，开关门控与既有路由一致
  - 插件启动后两条路由可达；关闭开关时随既有路由一起摘除
  - _Boundary: PluginComposition_
  - _Depends: 1.3, 2.1, 2.2_
  - _Requirements: 1.1, 3.4_

- [x] 4.2 集成任务：名册与文案同步（AppLabels + LocaleDict）——官方 34 项镜像上加入 qoder 一项（共 35 项），zh/en 文案成对，失败与 SSH 提示复用既有错误键
  - 名册单测 35 项；文案键锁通过；切换语言后 Qoder 行文案即时更新
  - _Boundary: AppLabels, LocaleDict_
  - _Requirements: 2.1, 2.4, 3.3, 3.4_

- [x] 4.3 会话头菜单呈现与默认选择：可见列表改由合并结果驱动、图标兜底、行结构与键盘可达与官方行一致；主按钮默认编辑器按记忆选择并在被隐藏时回落
  - 组件测试：无 vscode 行、有 qoder 行、键盘可达、记忆命中仍指向该编辑器、记忆项被隐藏时回落首个、切换语言后文案即时变化
  - _Boundary: OpenInAppMenu_
  - _Depends: 3, 4.2_
  - _Requirements: 1.2, 2.1, 2.3, 2.4, 5.1, 5.2, 5.3_

- [x] 4.4 会话头菜单交互：qoder 点击走打开路由、成功写记忆、失败保持菜单且不写记忆、启动期间忽略重复点击
  - 组件测试：点击走新路由、成功写记忆、失败不写记忆、重复点击只触发一次
  - _Boundary: OpenInAppMenu_
  - _Depends: 4.3_
  - _Requirements: 3.1, 3.3, 3.5_

- [x] 4.5 工作区行菜单呈现：装配期取合并结果，app:qoder 可渲染，app:vscode 在 Qoder 可用时不渲染，行结构与键盘可达一致
  - 组件测试：配置 app:qoder 时出现；Qoder 可用时 vscode 行不出现；切换语言后文案即时变化
  - _Boundary: WorkspaceMenuRows, WorkspaceMenuMount_
  - _Depends: 3, 4.2_
  - _Requirements: 1.2, 2.2, 2.3, 2.4_

- [x] 4.6 工作区行菜单交互：qoder 行点击走打开路由、失败行内提示；把现有一次性 fired 锁改为可重置的 in-flight 门
  - 组件测试：点击走新路由、失败行内提示、请求结束后再次点击可触发
  - _Boundary: WorkspaceMenuRows_
  - _Depends: 4.5_
  - _Requirements: 3.2, 3.3, 3.5_

- [x] 4.7 工作区行菜单复制行：新增「复制工作区绝对路径」行，复制被点工作区路径，成功关菜单、失败行内文案
  - 组件测试：成功关闭、失败行内、内容为被点路径
  - _Boundary: WorkspaceMenuRows_
  - _Depends: 4.6_
  - _Requirements: 4.2, 4.3, 4.4_

- [x] 5. 版本收口与门禁：lockstep 到 v0.10.0
  - 点位：`package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、`tests/client/components/settings/settings-card.spec.tsx:477,479`、`README.md:3`、`README.md:136`、`docs/limits/open-in-editor.md:3`
  - 可观察：`version.spec` 与 `settings-card.spec` 断言绿；`package.json` 与 `src/version.ts` 版本一致
  - _Boundary: VersionLockstep_
  - _Requirements: 2.1, 2.4_

- [x] 6. Validation：跨菜单与跨插件一致性
  - 会话头复制行回归用例；git-worktree 弹窗经服务获得同样的 Qoder 行与复制行；服务面 props 不扩展（四 props 冻结），复制与编辑器状态均在组件内部
  - 可观察：服务面测试与回归用例通过
  - _Boundary: CrossPluginConsistency_
  - _Depends: 4.3, 4.4, 4.5, 4.6, 4.7_
  - _Requirements: 4.1, 6.1_

- [ ] 7. 收尾：特性级校验

- [x] 7.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 6.1_

- [x] 7.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 7.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 1.3：`makeEditorRuntime` 的默认接线（生产 `ctx` 注入 + 真实 `resolveExecutable`）没有单测覆盖，评审记为 S1。须由 2.1/2.2 的路由集成测试或 4.1 组合根装配测试兜住，否则「探测/启动在真实 ctx 下可用」无证据。
- 1.3：`launch` 侧解析失败分支与 `probe` 变量遮蔽（评审 S2/S3）暂留，若 2.2 集成暴露语义歧义再一并处理。
- 2.1/2.2 提交延后：新路由文件必须登记进 `src/routes/index.ts`（`R-2-CM-PKG-7`），登记会扩 `RouteDeps` 并连带改 `src/index.ts` 与 `tests/routes/run.spec.ts:89-90` 的 `toHaveLength(1)`，属 4.1 边界。因此 `check:repo` 在 4.1 落地前恒报 1 处「动作文件未进清单」，2.1/2.2 与 4.1 必须同一批提交。
- 2.1（评审 S1）：「探测不缓存」缺直接断言（每例新建 route 实例，闭包内加记忆不会红）。4.1 接入面清单时补「同一实例连续两次 GET → detect 调用 2 次」。
- 2.2 两处口子按 design 收口（评审已认定，勿再翻）：目录不存在 = 400 `dir-missing`（任务卡的「500」与 design.md:317 / `run.ts` `STATUS_BY_CODE` 冲突，以 design 为准）；打开路由不做 405 方法围栏，与既有 `POST /run` 同形（GET 无 body → 400 `body-invalid`）。
- 2.2（评审 S1）：`STATUS_BY_CODE` 在 `run.ts` 与 `open-editor.ts` 各一份，改值漂移无检查。本 feature 不做合并重构（避免越界改既有 `run.ts`），留给后续独立任务。
- 4.1 欠账（来自 1.3 S1 / 2.1 S1 / 2.2 S2）：必须补「真实 `makeEditorRuntime` + 两条路由」的组合用例，至少覆盖：同实例连续两次 GET → `detect` 调用两次（不缓存）、未知 `editorId` 不触发探测、开关关闭时两条路由随既有路由摘除。
- 任务 3 三条非阻塞缺口（评审记录，后续任务接）：① `openBuiltinEditor` 未留本地化缝（`run-api.ts` 有 `openErrorMessage(error,t)`），4.4 需明确失败文案本地化落哪层——4.4 边界不含 `builtin-editors.ts` 时须在派发中显式放行；② 空表缓存被 design.md:268 允许但不自愈，只能靠刷新或 `resetBuiltinEditorsCache`；③ 畸形 200 被当成功空表缓存（应与「失败不缓存」一致，返回 null 不缓存），暂按建议留待 4.3 消费侧兜底。
- 4.2（评审 Suggestion，已就地修正）：`src/client/i18n/index.ts` 文件头原写「34 项 `app.<id>`」，与同文件已改的 35 项矛盾，已连同本条一并改为 35。L1g「语言切换即时更新」用例因 `app.qoder` 两语同值 `Qoder` 而无可判别差异，行级即时性由 4.3 承接。
- 4.3（评审裁定）：「行结构与键盘可达与官方行一致」在组件层是「不够但可接受」——`tests/stubs/ui-primitives.ts` 的 Menu 替身不渲染 icon 槽、无 roving focus，且该 stub 超出本任务边界；行构造为单一 `officialItems.map`（无按 id 分叉）故同形构造性成立。缺口由 7.1 特性级校验承接，须在 validate-impl 里点明。
- 4.3（评审记录）：`editors: []` 空表分支无独立用例；探测竞态下 qoder 行会短暂占首位（一帧，不违反需求）。
- 4.4（评审 Suggestion，留待后续独立任务）：错误码靠 `Error.message` 正则解析（`open-editor: HTTP <status> (<code>)`）是隐式契约，失配即回落 `error.unknown`；正解是把 `code` 正式暴露为 Error 字段。另：错误提示存已本地化字符串，失败后切语言不重译（与自定义命令行基线一致）。
- 4.5（首评 REJECTED → 整改后 APPROVED，教训适用 4.6/4.7）：**新增的生产接线必须有 deps 记录器断言**。首版 `src/client/index.ts` 接了 `ctx.locale.subscribe → subscribeLocale`，但 `tests/client/client-index.spec.ts` 的 deps 记录器不含该字段、fake locale 无 `subscribe`，删掉该行 463 例仍全绿 —— 属「生产接线零覆盖」。整改为 S8h（委派断言 `toBe(fn)`，空壳返回会红）+ S8i（locale 面裁剪 → no-op 不抛）。凡本 feature 新增的 deps 字段，都要在同一 spec 里补「形状 + 被调用 + 退订/关闭」三件套。
- 4.5（评审 FYI，交 7.1 收口）：工作区行可见条目的顺序取**配置清单顺序**，与需求 1.4 的「qoder 置 vscode 位 / cursor 后 / 首位」口径不同；1.1/1.4 不在 4.5 需求面，需在特性级校验里判定这是否构成 1.4 未满足。另：条目全被隐藏时会挂空 mount 容器。
- 4.6（评审 S1/S2）：① 无「成功后再次点击」用例，锁释放先于 onClose 属静态保证（不阻塞）；② `openEditorFailureText` 现与 `open-in-app-menu.tsx` 逐字同形**两份**，4.7 不得再复制第三份——需要相同能力时抽到共用处或复用既有一份。
- 4.7（首评 REJECTED → 整改后 APPROVED）：`design.md:129` 要求 `mount.ts` 注入 `writeClipboard`，与 `research.md:92-96`／使用点节／会话头先例（`open-in-app-menu.tsx:22` 值导入）三方矛盾；评审裁定**不构成实质偏离**，实现取 `rows.tsx` 值导入。后续若有人按注入面误解，以本节为准（建议在 design 侧补注）。
- 4.7（复评澄清，重要）：`CopyPathRow` 的 `reject` 回调**不是死代码** —— `writeClipboard` 的 `navigator.clipboard?.writeText` 属性访问与 execCommand 分支的 DOM 操作都在 `try` 之外，async 体在 try 外抛错即 reject（覆盖 getter 抛 SecurityError、`document.body` 为 null 等契约外失败）；写入被拒则走 `return false`。双回调是防御层，与会话头 `open-in-app-menu.tsx:526` 同形，**不得清理**。
- 5（评审 FYI，交 7.1 判定）：① `docs/limits/open-in-editor.md:24` 写「v0.9.2 起」，而版本史是 0.9.1 → 0.10.0，**0.9.2 从未发布**（评审 `git log -S'0.9.2'` 只命中 d39b1cd），属先于本 feature 存在的文档勘误；本任务按沿革未动，7.1 需决定是否随本 feature 改正为 `v0.10.0 起`。② `tasks.md:91` 给任务 5 的 `_Requirements: 2.1, 2.4_` 与版本 lockstep 无追溯关系（需求 2 是菜单呈现），属规划期缺口，7.1 在覆盖矩阵里如实标注。
- 6（跨包面，用户裁决 2026-11-10）：需求 6.1 要求弹窗显示复制行，而消费方 `worktree-manager-modal.tsx` 原固定 `showCopyPath={false}`（弹窗每行另有复制按钮）。**用户选择「让弹窗也显示复制行」**，故本任务追加 6b：删除该 prop 整条链路（接口字段 + 注释 + 传参），弹窗现在渲染复制行；`dsh-git-worktree` 测试由「键集三项含 showCopyPath」改为「键集两项且不得出现该键」，`service-face.spec.tsx` 6.1 组补全「Qoder 行在 / vscode 行不在 / 末尾复制行」。
- 6/6b（待收口，交 7.1 与人工裁决）：**`dsh-git-worktree` 因本次改动产生了用户可见行为变化**（管理弹窗菜单多出复制行），但本 feature 的版本 lockstep 只覆盖 `dsh-open-in-editor` v0.10.0。该包是否需随之提版本（并同步其 `docs/limits/git-worktree.md`、README）尚未决定。
- 6/6b（FYI，不追溯）：`历史计划归档` 仍写「键集三项含 showCopyPath」，属已收口历史裁决记录，按「历史不追溯」不改；`packages/dsh-git-worktree/lib/` 构建产物含旧注释，`lib/` 不跟踪，无需处理。
- doc（用户裁决的文档补全，已完成并 APPROVED）：`packages/dsh-open-in-editor/README.md` 补 Qoder 内置行与两处复制行；`docs/limits/open-in-editor.md` 在既有「已知功能缺口（不修的理由）」节登记 4 条本期限制（缓存不自愈 / 无设置开关 / 无品牌图标 / 工作区行不继承位置替代）。评审 5 条 Suggestion 中 ①②④ 已整改复评通过；③⑤ 按裁决不动，其中「`/open Qoder` 命令示例与不再登记的 Qoder 条目脱节」由父控制器就地改为 `/open nvim`（附「条目名以你的 customCommands 为准」）。
- 7.1 首轮 NO-GO 的三条整改（全部文档面，父控制器执行，2026-11-10）：
  1. `packages/dsh-git-worktree/README.md` 行操作一节原写「传 `showCopyPath={false}`」，与 6b 后的实现与测试矛盾（`worktree-manager-modal.tsx` 已不传、`manager-modal.spec.tsx` 断该键不得出现）→ 就地改为「与两个编辑器菜单同形，含末尾『复制工作区绝对路径』行」。
  2. `docs/limits/open-in-editor.md` 的「注入行样式需自备（v0.9.2 起两级策略）」→ 改为 `v0.9.1 起`：`menu-cell.ts` 首现于提交 `d39b1cd`，该提交 `package.json` 版本即 `0.9.1`，`0.9.2` 从未发布（不得按 `review-5.md` 的建议改成 v0.10.0）。
  3. **交付登记（版本口径）**：`dsh-git-worktree` 因 6b 产生用户可见行为变化（管理弹窗打开菜单多出复制行），但**本次不提版本**（用户 2026-11-10 裁决；该包当前 version 0.14.2），待该包下次自身发版时一并带上；其 README 已按新行为改写。
- 7.3 证据落盘与复核（2026-11-10）：
  - 全量门证据 = `task-back/verify-full.md`（首行 `RC=0 ｜ 失败清单=无`，末行 `0`，`commit=afe548e`，复判时补「源码/测试零改动」说明保持新鲜）。
  - 7.1 校验报告 = `task-back/validate-full.md`（首判 NO-GO → 整改于 `663ec08` → 复判 GO）；7.2 断言 = `task-back/assert-feature.md`（`MANUAL_VERIFY_REQUIRED`，冒烟 `RC=0`）。
  - **三方读同一份证据**：7.1 复判、7.2 断言、逐任务评审的全量门依据均指向 `verify-full.md`，未各自重跑（符合「同一验证命令一个 feature 只跑一次全量」）。
  - 路径已写回 `spec.json` 的 `validation` 块（含 `verdict` 与 `pending_manual_checks`）。
  - `task-back/*.log` 为命令原始输出，按口径不提交（命中 `.gitignore` 的 `*.log`）。
