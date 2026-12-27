# 实现计划

> **2026-11-23 变更**：润色面整体移除，3.3 / 4.1–4.5 / 7.2 / 7.3 已取消（票面保留供追溯）；配置收窄为 `promptButtonEnabled` 一项，面板条目改为单行布局、删除确认改为弹窗、零条时「新建」居中；其余票面措辞已按当前实现校正。
>
> **票面形态照抄**：单包验收命令固定为 `pnpm -C packages/dsh-prompt-hub test`（`-- <name>` 过滤不生效，恒跑全包，不写过滤形式）、`pnpm -C packages/dsh-prompt-hub typecheck`、`pnpm -C packages/dsh-prompt-hub build`；门禁类命令全文落盘、只回退出码与尾部：`<cmd> > /tmp/prompt-hub.log 2>&1; echo RC=$?; tail -n 30 /tmp/prompt-hub.log`。
>
> **并行判据（`(P)`）按文件粒度判，不按面判**：两条票只要触碰同一文件就不得同时标 `(P)`；面相同而文件不同（如 `behaviors/store` 与 `client/settings`）才算互斥。本 spec 的并行跨度为两块：数据面（`src/shared/prompt-entry.ts` → `src/behaviors/store.ts` → `src/behaviors/prompt-service.ts`，块内串行、对外只暴露接口）、配置与文案面（`src/shared/config.ts`、`src/client/i18n/index.ts`、`src/behaviors/config.ts`、`src/client/components/settings/**`）；原润色面（`src/behaviors/polish.ts`）随润色面移除已取消。这两块之间可并行；路由面（`src/routes/**`）与界面面（`src/client/components/panels/**`、`src/client/behaviors/**`）依赖前置产物，故只在文件互斥处标 `(P)`。
>
> **两条技术前提已定，不在实现期重议**：① 浮层宽度取 `[data-composer-card]` 实测 + `ResizeObserver`，CSS 变量 `--dsh-composer-card-max-width` 只作降级；浮层必须 portal 到 `document.body`。② 剪藏主路径为原生选区（`document.getSelection` + `[data-conversation-scroll]` 判定），宿主 `TextInteraction` 注册面只作提升路径，获证前不按它写代码。
>
> **已知待验证项**（各票内已写明降级，不阻塞开工）：剪藏角色判定（票 8.2）；上游按钮实测 order（票 9.2）。润色调用面随润色面移除不再有待验证项。

## Foundation

- [x] 1. 包骨架与包元数据
- [x] 1.1 建立最小可用骨架与同批元数据
  - 按落点表建实际使用的面目录（`client/` `routes/` `behaviors/` `shared/`），`src/index.ts` 原样再导出 `Config`，`src/version.ts` 落版本常量，`src/client/contracts/css-modules.d.ts` 落类型座位；不建用不到的 `tools/` `commands/`（不留悬空入口）
  - 补齐七个必备文件（`package.json` 含 `dsh.bundle`、`README.md`、`cordis.patch.yml`、`tsconfig.json`、`tsconfig.build.json`、`tsdown.config.ts`、`vitest.config.ts`）与 `.gitignore`，配置复用根 `scripts/lib` 共享工厂；`client/index.ts` 先注册空字典骨架（zh/en 各一条键）
  - 同批落 `docs/limits/prompt-hub.md`、根 `README.md` 包清单行（**以包名锚点定位插入，不写行号**；该行单独提交且早于另外两份 spec 的 README 改动）、版本 lockstep 五处同值，并 `pnpm install` 更新 `pnpm-lock.yaml`
  - `tests/version.spec.ts` 与 `tests/smoke.spec.ts` 各一条最小用例
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub typecheck` 与 `test` 均 `RC=0`；`pnpm check:repo` 的 `packages` 段与版本一致性子段对该包零命中
  - _Requirements: 9.4_

- [x] 1.2 面职责与落点就位
  - `src/client/` 二级目录只出现落点表内的名字，根只留 `index.ts`；组件与同名 `.module.css` 在面目录平铺
  - `src/shared/` 只放类型、常量与无 IO 纯函数，不出现 `.tsx`、`.module.css`、`node:` 导入与 schemastery
  - 可观察完成：`pnpm check:repo` 的 `halves` 段对本包零命中；`rg -n "node:" packages/dsh-prompt-hub/src/client` 零命中
  - _Requirements: 8.7_

- [x] 1.3 共享面：补齐两条槽名常量（本 spec 接管的共享例外）
  - 在 `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 新增 `CONVERSATION_INPUT_LEFT_SLOT = 'conversation.input.left'` 与 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT = 'conversation.chat.text-interaction'`（`as const`），文件头「9 条常量」计数改 11
  - 在 `packages/dsh-plugin-shared/src/client/index.ts` 的官方槽名再导出块补齐两条；同步 shared 的槽名钉值 spec（新增两条与计数断言）
  - 本包 client 侧一律 `import` 这两条常量，不写槽名字面量（`R-1-CL-SLOT-1`）
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared test` 与 `typecheck` 均 `RC=0`；`rg -n "conversation\.input\.left|conversation\.chat\.text-interaction" packages --glob '!**/slot-names.ts' --glob '!**/contracts/**' --glob '!**/*.md'` 只命中本包常量导入处，无字面量注册；输出落盘 `task-back/impl-1.3.log`
  - _Boundary: dsh-plugin-shared/slot-names, dsh-plugin-shared/client-index_
  - _Depends: 1.1_
  - _Requirements: 5.1, 9.1_

## Core

- [x] 2. 词库数据面（host）
- [x] 2.1 (P) 条目形状与归一纯函数
  - `PromptEntry` 类型、`normalizeEntry`/`validateDraft` 纯函数与限制常量（标题 ≤200、正文 ≤20000、标签 ≤10 个且各 ≤24 字符、去空白去重保序）
  - 显示标题兜底（正文首行前 40 字符）只作为函数返回的派生值，不回写存储字段
  - 可观察完成：`tests/shared/prompt-entry.spec.ts` 覆盖上限、去重、修剪、空正文拒绝与兜底标题，`RC=0`
  - _Boundary: shared/prompt-entry_
  - _Depends: 1.1, 1.2_
  - _Requirements: 4.5, 4.6_

- [x] 2.2 词库 JSON 存储与原子落盘
  - 数据文件路径解析到 `~/.dsh/prompt-hub/prompts.json`，读取返回三类结果（正常 / 缺文件 / 损坏），永不抛错
  - 写入走 `.tmp-<pid>` → `rename` 原子替换；进程内写队列串行化；写失败转成结构化错误
  - 损坏时保留原文件不覆盖，只回空列表 + 路径；`version` 未知按损坏处理
  - 可观察完成：`tests/behaviors/store.spec.ts` 覆盖缺文件、损坏、原子写往返、只读目录写失败四种情形，`RC=0`
  - _Boundary: behaviors/store_
  - _Depends: 2.1_
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_

- [x] 2.3 词库编排服务
  - 列表按 `updatedAt` 降序；新增进首位；更新刷新 `updatedAt`；删除不可恢复（无回收站记录）
  - 编排放置在服务层，不解析 HTTP、不直接读写文件；条目校验只经 2.1 的纯函数、落盘只经 2.2 的存储面
  - 可观察完成：`tests/behaviors/prompt-service.spec.ts` 覆盖四种操作的顺序与幂等语义，`RC=0`
  - _Boundary: behaviors/prompt-service_
  - _Depends: 2.1, 2.2_
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 3. 路由面（依赖 2.x 接口与 4.x 服务）
- [x] 3.1 守卫流水线与错误信封
  - loopback 围栏（非本机 403）→ JSON body 形状校验（400）→ 业务分派 → 响应；错误信封 `{ error: { code, detail? } }`
  - 路径常量集中在 `shared/protocol.ts`，client 不硬编码字符串
  - 可观察完成：`tests/routes/prompts.spec.ts` 首个用例断言非 loopback 得 403，`RC=0`
  - _Boundary: routes/index, shared/protocol_
  - _Requirements: 8.7_

- [x] 3.2 词库四个端点
  - `GET /api/dsh-prompt-hub/prompts`（含 `degraded` 分类与 `path`）、`POST`、`PATCH /:id`、`DELETE /:id`；路径按 `R-1-HS-ROUTE-2` 以 `as const` 常量落 `shared/protocol.ts`，handler 与 client 不写字面量
  - 未知 id 一律 404；body 非法 400；写失败 500 且不吞掉用户内容
  - 可观察完成：`tests/routes/prompts.spec.ts` 下四条端点各有一条通过用例；创建后 `GET` 能读到同一 `id`；用例输出落盘 `task-back/impl-3.2.log`，`RC=0`
  - _Boundary: routes/prompts_
  - _Depends: 2.3, 3.1_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 8.1, 8.3, 8.4_

- [x] 3.3 润色端点接线 —— 已取消（2026-11-23，润色面移除）
  - **已取消（2026-11-23，润色面移除）**：本票不再执行，端点与代码已删除；以下票面保留为历史记录。
  - `POST /api/dsh-prompt-hub/polish` 接线：只做「服务返回的错误码 → HTTP 状态码」映射（`empty-draft`→400、`model-unavailable`→422、`timeout`→504、`rate-limited`→503、`auth`→422），成功回 `{ text }`；分支判定逻辑留在 4.4 与 6.x/7.x 的 UI 票，路由层不重复判断——**本票只覆盖状态码层**，不虚挂 6.3/6.4 的验收面
  - 响应体与 `detail` 不含模型名与凭据
  - 可观察完成：`tests/routes/polish.spec.ts` 下五条映射各一条通过用例（假服务直接返回对应码），且 `detail` 内不含 provider/model 字面量；用例输出落盘 `task-back/impl-3.3.log`，`RC=0`
  - _Boundary: routes/polish_
  - _Depends: 4.2, 4.3, 4.4, 4.5_
  - _Requirements: 6.5_

- [x] 4. AI 润色（host，与 2/5 并行）—— 已取消（2026-11-23，润色面移除）
  - **整组已取消（2026-11-23，润色面移除）**：4.1–4.5 不再执行，`src/behaviors/polish.ts`、路由与测试已删除；以下票面保留为历史记录。
- [x] 4.1 前置 spike：LLM 调用面取证 —— 已取消（2026-11-23，润色面移除）
  - 读宿主 `packages/llm/llm/src/index.ts` 的 `LlmRuntime` 类体（`:369` 起），取证单轮调用面的确切签名与语义：`stream(GenerateOptions)`（`:1185`）、`resolveCallConfig`、`prepareCall`、`listProviders`（`:498`）、`listModels`（`:275`）、`resolveModelInfo`
  - 产出结论：可用的调用路径 + 最小调用样例 + 所需类型（`GenerateOptions` 等），写入 `task-back/spike-llm.md`；**只取证不实现**
  - 若判定不存在可用单轮调用面，则结论写明「润色整体降级为不可用」，4.2–4.5 只实现不可用分支与提示，不留半截调用实现
  - 可观察完成：`task-back/spike-llm.md` 存在且给出「可用路径（步骤化调用序列）」或「不可用（降级）」二选一结论，附所读文件行号
  - _Boundary: LLM 调用面取证（只读宿主源码）_
  - _Depends: 1.1_
  - _Requirements: 6.1, 6.5_

- [x] 4.2 (P) 模型解析与可用性判定 —— 已取消（2026-11-23，润色面移除）
  - 按 provider 列举可用模型并确认 `provider`+`model` 同时有效；任一为空或不可用即返回不可用结论；**provider/model 由调用方（路由层）传入，本票不引用 `shared/config`**，故不依赖 5.1
  - 解析失败不伪造结果，只回可读错误码
  - 可观察完成：`tests/behaviors/polish.spec.ts` 覆盖「provider 有效 model 无效」得不可用；用例输出落盘 `task-back/impl-4.2.log`，`RC=0`
  - _Boundary: behaviors/polish_
  - _Depends: 1.1, 4.1_
  - _Requirements: 6.4_

- [x] 4.3 按 spike 结论落定调用路径 —— 已取消（2026-11-23，润色面移除）
  - 严格按 4.1 的结论实现：可用则接该调用面并聚合文本；不可用则本票只落「返回 `model-unavailable`」的降级分支，不写未取证的调用
  - `AbortSignal` 从请求传导到调用；并发多请求不共享可变状态；不引入新依赖
  - 可观察完成：成功路径（或降级分支）一条用例通；`task-back/impl-4.3.log` 落盘且 `RC=0`
  - _Boundary: behaviors/polish_
  - _Depends: 4.1, 4.2_
  - _Requirements: 6.1, 6.6_

- [x] 4.4 错误映射与输入护栏 —— 已取消（2026-11-23，润色面移除）
  - 超时、限流、鉴权、网络四类各自映射到错误码与 `retryable`；输入超 12000 字符截断并回 `truncated: true`
  - 错误对象与响应体均不含模型名与凭据
  - 可观察完成：四类错误 + 截断五个用例通过，断言 `detail` 无模型名；`task-back/impl-4.4.log` 落盘且 `RC=0`
  - _Boundary: behaviors/polish_
  - _Depends: 4.1, 4.2, 4.3_
  - _Requirements: 6.5_

- [x] 4.5 空草稿与无模型分支 —— 已取消（2026-11-23，润色面移除）
  - 空白文本直接判 `empty-draft`，不发起模型调用；未配置模型时回 `model-unavailable` 并保留可重试语义
  - 可观察完成：空草稿用例断言假运行时调用计数为 0；`task-back/impl-4.5.log` 落盘且 `RC=0`
  - _Boundary: behaviors/polish_
  - _Depends: 4.1, 4.2_
  - _Requirements: 6.3, 6.4_

- [x] 5. 配置一项与文案（与 2 并行）
- [x] 5.1 (P) 配置值面与默认值
  - `ConfigValues` / `CONFIG_DEFAULTS` 承载一项字段（「提示词」按钮开关，默认开），零 IO、零 schema 依赖
  - 默认值只在此处出现一次
  - 可观察完成：`tests/behaviors/config.spec.ts` 断言全部字段已给默认值，且文件内无 schemastery 导入
  - _Boundary: shared/config_
  - _Depends: 1.1_
  - _Requirements: 7.1, 7.4_

- [x] 5.2 (P) i18n 字典与键类型
  - `client/i18n/index.ts` 提供 `NS`、`KEY` 常量对象、`zh`/`en` 双字典，`satisfies Record<Key, string>` 收口
  - 键覆盖面板、条目表单、剪藏、设置卡、错误与空态全部文案（设置卡只有一行文案；润色分区与模型相关键已删除）
  - 可观察完成：`tests/client/i18n/locales.spec.ts` 断言 zh/en 键集双向相等，`RC=0`；`rg -n "[\u4e00-\u9fa5]" packages/dsh-prompt-hub/src/client --glob "!**/i18n/**"` 零命中
  - _Boundary: client/i18n_
  - _Depends: 1.1_
  - _Requirements: 9.4_

- [x] 5.3 配置 schema 面
  - `behaviors/config.ts` 的 schema 每个字段 `.default(CONFIG_DEFAULTS.x).volatile()`，由 `src/index.ts` 原样再导出 `Config`
  - 可观察完成：`tests/behaviors/config.spec.ts` 断言 volatile 字段集与 `ConfigValues` 键集一一对应，`RC=0`
  - _Boundary: behaviors/config_
  - _Depends: 5.1_
  - _Requirements: 7.1, 7.4_

- [x] 5.4 设置卡单行实时写入
  - 一行：「提示词」按钮开关；开关用共享 `SettingRow` + 官方 `Switch`（不再有模型行与 `Select`）
  - 单段字段 `commit('promptButtonEnabled', next)`；默认态取 `initialDraft={CONFIG_DEFAULTS}`；文案只取 5.2 的键
  - 卡内不调 scope 写方法、不自造兜底常量
  - 可观察完成：`tests/client/components/settings/prompt-hub-settings-card.spec.tsx` 覆盖单行渲染、卡内无 `Select`、改动触发一次写入、同值不发写，`RC=0`
  - _Boundary: client/settings_
  - _Depends: 5.1, 5.2, 5.3_
  - _Requirements: 7.1, 7.4, 7.5_

- [x] 6. 面板锚定与浮层（client，依赖 5.2 文案与 3.x 端点）
- [x] 6.1 (P) composer 实测宽度与定位订阅
  - 以 `[data-composer-card]` 的 `getBoundingClientRect()` 为唯一宽度来源，`ResizeObserver` + `resize`/`scroll` 重测；同一帧内 `requestAnimationFrame` 合并回调
  - 两级降级：改读 `--dsh-composer-card-max-width`（与视口宽取小）→ 退到聊天内容区宽度并加 `max-width`；节点缺失不抛错
  - 可观察完成：`tests/client/behaviors/panel-anchor.spec.ts` 覆盖实测、降级、退订三例，`RC=0`
  - _Boundary: client/behaviors/panel-anchor_
  - _Depends: 1.1, 1.2_
  - _Requirements: 1.2, 1.3_

- [x] 6.2 浮层外壳、几何与面板状态
  - portal 到 `document.body`；下边缘贴 composer 上边缘（间距 8px）、宽度与实测宽一致（误差 ≤2 px）、水平对齐
  - 内容超高时内部滚动，不遮挡输入框、不超出视口；`role="dialog"` 且带可读名称
  - 面板开合与筛选状态落 `client/behaviors/panel-state.ts`（极小订阅，非缓存层），配 `tests/client/behaviors/panel-state.spec.ts` 覆盖开合与筛选切换
  - 可观察完成：组件测试断言 portal 目标为 body、宽度取自锚定值、`role="dialog"` 与 `aria-label` 存在；`panel-state` 用例 `RC=0`
  - _Boundary: client/panels/prompt-hub-panel, client/behaviors/panel-state_
  - _Depends: 6.1_
  - _Requirements: 1.1, 1.2, 1.3, 1.6_

- [x] 6.3 焦点与关闭语义
  - 打开时焦点落搜索框；Tab/Shift+Tab 在浮层内循环；Esc 关闭并回焦输入框；浮层外点击与按钮二次点击关闭
  - 任何关闭路径都不改动草稿
  - 回焦入口以**必填** prop `onReturnFocus` 提供：装配点漏传必须在 `tsc -b` 期报错（可选参数会让「回焦」静默失效）；绑定落 7.1
  - 可观察完成：`tests/client/components/panels/prompt-hub-panel.spec.tsx` 覆盖 Esc、外点、二次点击三条路径，均断言草稿快照前后一致；用例输出落盘 `task-back/impl-6.3.log`，`RC=0`
  - _Boundary: client/panels/prompt-hub-panel_
  - _Depends: 6.2_
  - _Requirements: 1.4, 1.5, 3.4_

- [x] 6.4 (P) 列表、搜索与标签过滤
  - 关键词对标题与正文做不区分大小写包含匹配；标签单选/多选按「同时具备」，与关键词取交集；开关标签只切换过滤条件
  - 空结果给空态 + 「清除筛选」；零条给引导态（可剪藏或新建）
  - 可观察完成：`tests/client/components/panels/filter.spec.ts` 覆盖交集、多标签 AND、大小写、空态判定，`RC=0`
  - _Boundary: client/panels/filter_
  - _Depends: 2.1, 5.2_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 6.5 条目插入与覆盖
  - 插入用 `captureInsertion()` + `insertText(text, span)` 追加（换行分隔）；返回 `false` 时重取一次 span，仍失败回落 `setDraft(现有 + '\n' + 文本)` 并提示
  - 覆盖用 `setDraft(text)`；草稿非空时先二次确认；动作完成后关闭浮层、焦点回输入框、光标落末尾
  - 不调用 `submit()`，不发送消息
  - 列表项渲染与两种空态（承接 6.4 交出的 DOM）：有条目但筛后为空 → 空态 + 「清除筛选」（走 `panel-state` 的 `clearFilter`）；本来零条 → 引导态（可剪藏或新建）。两态互斥，文案取 `empty.*` 键
  - 条目只占一行：标题在左（唯一可收缩段、超长省略号），标签与四个动作贴右，动作顺序固定为插入 / 覆盖 / 编辑 / 删除，删除在最右且用告警色；零条时「新建」在空态块（含「数据文件尚未创建」的降级块）里居中，有条目时回到列表上方工具栏，两处不同时出现
  - 可观察完成：`tests/client/components/panels/prompt-hub-panel.spec.tsx` 覆盖追加、替换、CAS 失败回落、取消四条路径，草稿与光标位置断言通过；并断言两种空态互斥、点「清除筛选」后过滤清空且列表恢复、四个动作顺序与删除末位、「新建」只出现一次且属于空态块；用例输出落盘 `task-back/impl-6.5.log`，`RC=0`
  - _Boundary: client/panels/prompt-hub-panel_
  - _Depends: 6.2, 6.3, 6.4_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 6.6 条目维护表单
  - 新增/编辑：标题、正文、标签三字段；标题或正文为空禁止保存并就地提示；保存后按更新时间排到首位
  - 删除要二次确认，确认文案写明不可恢复、不进回收站；行内删除的确认是浮层内的一层弹窗（铺满浮层的遮罩 + 居中小卡片，默认焦点「取消」，Esc 先收弹窗再收浮层，点遮罩等同取消，取消后焦点回该行删除按钮），不在条目行下再长一条确认条
  - 标签输入按逗号或空格拆分、去首尾空白、去重；超 10 个或单标签超 24 字符被拒并提示
  - 条目表单只读展示 `source`（采集时间与角色，缺角色时只显示时间），不提供编辑
  - 可观察完成：`tests/client/components/panels/entry-form.spec.tsx` 覆盖保存禁用条件、删除确认、标签超限三类拒绝、来源只读展示与一条成功路径；用例输出落盘 `task-back/impl-6.6.log`，`RC=0`
  - _Boundary: client/panels/entry-form_
  - _Depends: 2.1, 3.2_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.3_

- [x] 6.7 client 取数适配与降级
  - 列表项的标签 chip 渲染（承接需求 2.2 漏网的 DOM 面）：每个条目的标签渲染为可点 chip，点击走 `panel-state` 的 `toggleTag`，再点取消；6.5 只交了条目正文渲染，`entry.tags` 此前无消费方
  - 同源相对路径 `fetch` 调词库四个端点（集合 `GET`/`POST`、单条 `PATCH`/`DELETE`）；润色端点已随润色面移除。错误统一归一为可读分类（网络、守卫、损坏、写失败）
  - 缺文件/损坏时面板显示引导态或只读提示并带文件路径
  - 可观察完成：`tests/client/behaviors/api.spec.ts` 覆盖 200/400/403/404/500 与网络异常映射，`RC=0`
  - _Boundary: client/behaviors/api_
  - _Depends: 3.1, 3.2_
  - _Requirements: 8.3, 8.4, 8.6, 8.7_

- [x] 7. 按钮与开关挂摘
- [x] 7.1 提示词按钮
  - 注册 `conversation.input.left`，`id` 唯一、`order` 取 12；点击开合面板，状态经 `panel-state` 与面板同源
  - 把 6.3 提供的必填 `onReturnFocus` 接到宿主输入面 `SessionInput.focus()`（经 `ctx.conversation.input.for(actx)`），关闭浮层后焦点回输入框
  - 可观察完成：`tests/client/components/panels/prompt-hub-launcher.spec.tsx` 断言注册元数据（name/id/order）、点击后浮层出现、关闭后焦点回到输入框；用例输出落盘 `task-back/impl-7.1.log`，`RC=0`
  - _Boundary: client/panels/prompt-hub-launcher_
  - _Depends: 6.2_
  - _Requirements: 3.1, 7.2, 9.1_

- [x] 7.2 润色按钮与结果三态 —— 已取消（2026-11-23，润色面移除）
  - **已取消（2026-11-23，润色面移除）**：本票不再执行，组件、字典键与测试已删除；以下票面保留为历史记录。
  - 点击后读当前草稿、发起请求、进行中禁用重复触发并可取消；结果给「替换 / 复制 / 放弃」，只有替换才 `setDraft`；「复制」复用 `@deepseek-ai/dsh-client-ui-primitives` 的 `writeClipboard`，不另写剪贴板包装
  - 关闭结果面板等于放弃，草稿不变；不发送消息
  - 可观察完成：`tests/client/components/panels/polish-action.spec.tsx` 覆盖进行中禁用、取消丢弃、替换生效、放弃不变四条路径；用例输出落盘 `task-back/impl-7.2.log`，`RC=0`
  - _Boundary: client/panels/polish-action_
  - _Depends: 3.3, 4.3, 5.4_
  - _Requirements: 6.1, 6.2, 6.6, 6.7, 7.3_

- [x] 7.3 润色按钮的空草稿与无模型提示 —— 已取消（2026-11-23，润色面移除）
  - **已取消（2026-11-23，润色面移除）**：本票不再执行，组件、字典键与测试已删除；以下票面保留为历史记录。
  - 草稿为空/仅空白：提示「草稿为空」，不发请求
  - 未选模型或模型不可用：提示去设置卡，按钮仍可用
  - 可观察完成：`tests/client/components/panels/polish-action.spec.tsx` 断言两条提示文案取自字典键、且无请求发出（本限定只适用于 6.3 空草稿路径；6.4 的无模型路径按 design 由宿主 422 判定，会先发一次不触发模型调用的本地请求）；用例输出落盘 `task-back/impl-7.3.log`，`RC=0`
  - _Boundary: client/panels/polish-action_
  - _Depends: 7.2_
  - _Requirements: 6.3, 6.4_

- [x] 7.4 按钮开关的实时挂摘
  - 开关关闭即不注册槽位（`ctx.effect` + 设置面订阅重同步），重新打开即挂回；无需刷新
  - 开关关闭时设置卡仍在（独立的 effect），可随时从卡里恢复
  - 可观察完成：`tests/client/index.spec.ts` 断言开关切换后注册/注销各一次，且槽位数量随之变化；用例输出落盘 `task-back/impl-7.4.log`，`RC=0`
  - _Boundary: client/index, client/settings_
  - _Depends: 5.4, 7.1_
  - _Requirements: 7.2, 7.3, 7.4, 7.5_

- [x] 8. 选中文本剪藏
- [x] 8.1 选区监听与浮标
  - 监听 `selectionchange`（含 `scroll` 重算），以 `[data-conversation-scroll]` 判根，排除 composer 区与插件自身 portal 节点
  - 选区非空时在选区矩形旁渲染浮标（portal 到 body）；无选区不出现
  - 可观察完成：`tests/client/components/panels/clip-action.spec.ts` 覆盖「根内选中出浮标」「composer 内选中不出」「空选区不出」三例
  - _Boundary: client/panels/clip-action_
  - _Requirements: 5.1, 5.2_

- [x] 8.2 剪藏建档与反馈
  - 点浮标即以选中文本建条目，预填标题（首行 ≤40 字符）待确认保存；成功 toast，不打开词库面板、不改草稿
  - 浮标点击须在 `mousedown` 阶段 `preventDefault`：真浏览器里 mousedown 会先折叠选区，click 到达前浮标可能已被摘掉（8.1 评审 F-4；本环境无头浏览器起不来，未取证，同时列入 9.3 人工项）
  - 顺带补 8.1 评审 F-1/F-2：`dispose` 移除监听的用例（删掉 `removeEventListener` 两行必须变红）、`collapsed`/`rangeCount` 冗余判据二选一或各给突变理由
  - 写 `source.capturedAt`；角色可从消息容器判定时写 `role`，判不出则只写时间，不伪造
  - 超 8000 字符截前 8000 并提示已截断；保存后清选区并关浮标
  - 可观察完成：`tests/client/components/panels/clip-action.spec.tsx` 覆盖建档载荷（含 `source`）、截断提示、清选区三个断言；用例输出落盘 `task-back/impl-8.2.log`，`RC=0`
  - _Boundary: client/panels/clip-action_
  - _Depends: 3.2, 8.1_
  - _Requirements: 5.1, 5.3, 5.4, 5.5_

## Integration

- [x] 9. 集成收口
- [x] 9.1 六面接线与注册点自检
  - host 侧装配 routes 与两个服务（存储面 + 词库服务）；client 侧注册字典、两处槽位（一个 `conversation.input.left` 项、剪藏浮标）与设置卡；剪藏的成功/截断提示面（`clip-action-toast.tsx` 的 `ClipToast`，8.2 交付时零消费者）必须一并挂上，否则需求 5.4/5.5 的提示落空（8.2 评审 F-1）
  - 不建用不到的 `tools/`、`commands/`，不留悬空入口
  - 把 `EntryForm` 挂到面板（新增/编辑入口），编辑中的条目由 `panel-state` 持有（design 已定，此前无落点票）；`onSave` 按 6.7 的异步签名接线，挂载时用 `key={entry?.id ?? 'new'}` 隔离 `entry` 变更
  - 设置卡只接一行「提示词」开关：与按钮挂摘读同一份 scope，卡内不自建状态、不发请求；模型枚举与两段选择已随润色面移除
  - 可观察完成：整包 `typecheck` + `test` + `build` 均 `RC=0`；`packages/dsh-prompt-hub/src/client` 内两处槽注册均经共享常量 `CONVERSATION_INPUT_LEFT_SLOT`（字面量 `rg` 的命中会落在注释上，故以注册调用点计数为准，9.1 评审 S8）；并断言 `EntryForm` 能从面板打开、编辑中条目由 `panel-state` 承载
  - _Requirements: 8.7, 9.4_

- [x] 9.2 与上游并存的行为核对
  - 清点本包「提示词」按钮的 `order`（12）与上游（10/11），确认工具栏上不重叠、不互相遮挡
  - 确认输入框内无 `#` 类全局拦截、无侧边栏菜单入口
  - 可观察完成：并存环境实测截图或 DOM 断言记录落盘，附本包与上游的 order 取值
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 9.3 整包门禁与人工可验证项清单
  - 跑一次整包门禁（`typecheck` / `test` / `build` / `lint` / `fmt:check`），结果落盘
  - 列出宿主侧无法单测的人工项：同宽贴合、焦点循环、剪藏、按钮挂摘、并存不重叠
  - 可观察完成：门禁 `RC=0` 且人工项清单写入 `task-back/`，每项标注对应需求 ID
  - _Requirements: 1.1, 1.4, 5.1, 7.2, 9.1_

## Validation

- [x] 10. 收尾：特性级校验
- [x] 10.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4, 5.5, 7.1, 7.2, 7.3, 7.4, 7.5, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.1, 9.2, 9.3, 9.4_

- [x] 10.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 10.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## 评审记录

> 2026-11-23：以下为润色面移除前的历史评审记录，其中 3.3 / 4.1–4.5 / 7.2 / 7.3 等票已取消，保留仅供追溯；当前实现以本文件票面与 `design.md` 为准。

- **任务计划评审门（主上下文，第 1 轮）**：通过——52 个需求 ID 逐票覆盖无漏；每张可执行票至少一条可观察完成；收尾三票 10.1/10.2/10.3 为普通 `- [ ]`、无 `(P)`、无 `- [ ]*`、未合并。
- **任务图合理性评审（`independent`，第 1 轮）**：`NEEDS_FIXES`，12 条已整改（润色端点跨组依赖、同文件并行重复标 `(P)`、`_Depends` 缺失、i18n 票次序、`tools/` 与 `commands/` 表述、`panel-state` 落点缺票、design 概览与测试路径、requirements 5.3 收窄、10.1 缺 `_Requirements`、4.2 过大拆票）。
- **任务图合理性评审（`independent`，第 2 轮）**：`NEEDS_FIXES`，3 条依赖声明类问题已落实（2.2 去 `(P)` + `_Depends: 2.1`；3.3 收窄为「错误码 → 状态码」映射并补 `_Depends: 4.4`；6.2 去 `(P)` + `_Depends: 6.1`）。
- **第 3 轮意见（人工裁决下发，7 条）已全部落实**：① 3.3 的 `_Requirements` 收窄为 `6.5` 并在票面标注「仅状态码层」；② 6.4 补 `_Depends: 2.1, 5.2`；③ 6.5 补 `_Depends: 6.3`（关闭语义与焦点回传由 6.3 提供）；④ 4.1 票面写明「provider/model 由调用方传入、不引 `shared/config`」，故不依赖 5.1；⑤ 3.2 补 `_Depends: 3.1`（`tests/routes/prompts.spec.ts` 不再双认领）；⑥ 测试落点逐票补齐（3.3 → `tests/routes/polish.spec.ts`；6.3/6.5 → `tests/client/components/panels/prompt-hub-panel.spec.tsx`；6.6 → `entry-form.spec.tsx`；7.1 → `prompt-hub-launcher.spec.tsx`；7.2/7.3 → `polish-action.spec.tsx`；7.4 → `tests/client/index.spec.ts`；8.2 → `clip-action.spec.tsx`；1.1 补 `.gitignore`），`design.md` 的 tests 镜像同步；⑦ 13 张票的可观察完成逐条补 `RC=0` 与落盘路径 `task-back/impl-<票号>.log`。
- **机械自检（本次整改后实跑，脚本核对）**：需求覆盖 52/52 无漏；每条 `(P)` 的跨块依赖均有 `_Depends`；无同一测试文件被两张顺序不相邻的票认领；每张可执行票至少一条「可观察完成」；收尾三票 10.1/10.2/10.3 保持普通 `- [ ]`、无 `(P)`、无 `- [ ]*`、未合并。为此还把 5 张首块 `(P)` 票（2.1 / 4.1 / 5.1 / 5.2 / 6.1）补齐 `_Depends: 1.1(, 1.2)`，使「每条 `(P)` 都有显式依赖」成立；判据计算时把本「评审记录」节排除在票面之外（它只是元信息）。据此按独立复评结论把 `approvals.tasks.approved` 置 `true`，`ready_for_implementation` 置 `true`。
- **跨规格评审 5 条（本 spec 承接的部分）已落地**：
  ① 新增前置共享面票 **1.3**（`slot-names.ts` 增 `conversation.input.left` / `conversation.chat.text-interaction` 两条常量 + shared 导出面与钉值 spec 同步 + `R-1-CL-SLOT-1` 零字面量校验），design 的 `This Spec Owns` 与 `Out of Boundary` 已改写为「接管的共享例外」，文件面清单补三处 shared 改动；
  ② 路由族全改 `/api/dsh-prompt-hub/prompts|polish`（`R-1-HS-ROUTE-2`），常量仍集中 `shared/protocol.ts`，设计端点表与票 3.2/3.3 同步；
  ③ 新增前置 spike 票 **4.1**（LLM 调用面取证，结论落 `task-back/spike-llm.md`：可用则接、不可用则润色整体降级为不可用提示、不留半截实现），原 4.1–4.4 顺延为 4.2–4.5 并同步 3.3、7.2 的 `_Depends`；design 增「LLM 只经宿主 `ctx.llm`、不自建 client 侧适配层」声明；
  ④ 「复制」改复用 `@deepseek-ai/dsh-client-ui-primitives` 的 `writeClipboard`（design 依赖面与票 7.2 同步）；
  ⑤ 根 `README.md` 改为**包名锚点定位插入、不写行号**，并要求该行单独提交且早于另两份 spec 的 README 改动。

## Implementation Notes

> 2026-11-23：以下为历史实现记录；涉及润色、模型解析与 `ctx.llm` 的条目随润色面移除已失效，不再构成当前实现约束。

- 守卫流水线落点按 `R-2-CM-PKG-7` 收在 `src/routes/shared/route-face.ts`（该子目录不得有 `index.ts`），`src/routes/index.ts` 只是导出 `makeRoutes: []` 的清单骨架。3.2 建 `routes/prompts.ts` 等动作文件时同批把动作加进清单，不要把守卫或信封逻辑写回 `index.ts`。
- 路由面日志接缝 `GuardedRouteSpec.logError` 只收 `path` / `stage` / 错误类名（`cause instanceof Error ? cause.name : typeof cause`）：异常原文既不进响应也不进日志（design §Monitoring）。3.2 把接缝接到 `ctx.logger` 时，消息里补 `code=internal` 对齐措辞，并补一条正向断言（空消息也须被 `logError` 调到）。
- 验证证据纪律：`RC=$?` 必须与命令输出一起写进 `task-back/impl-<票号>.log`。3.1 两轮整改的 `echo RC` 只落在 stdout，log 里零 `RC=` 行，导致评审需自行复跑 typecheck 与 `check:repo` 补证——后续票照落盘形态写，别只写进回执。
- 源码注释里不许写裸章节坐标：4.3 把取证文档的节号（`§3`、`§6`、`§8`、`§9`）照抄进 `behaviors/polish.ts` 的注释，被 `R-1-CM-DOC-2` 的 `dsh(no-plan-coordinate)` 拦在 pre-commit（`check:all` 1/9 失败）。引用取证结论时写「取证的五步序列」「取证记录的版本漂移」这类现规则表述，或让同句带上 `.md` 文件指向；测试的 `describe` / `it` 标题同受此约束。
- 取消的 `signal` 传导要在装配票收口：3.3 的路由依赖面 `PolishRouteDeps.polish` 只收 `{ text }`，没有 `provider` / `model` / `signal` 位（design 把 `signal` 传导归 Routes）。装配票（9.1）必须把请求中止传到 `polish()`，并补一条「取消分支不写日志」的用例（现在只有代码路径保证，`tests/routes/polish.spec.ts` 没注入 `logError` spy 钉零调用）。
- 6.2 留下的三处几何缺口，6.4 之前或之中消化：① `measure()` 返回 `null` 时用 `left:50%` + `width:auto`，shrink-to-fit 实际封顶约 50vw，`max-width: calc(100vw−32px)` 永不生效（空内容约 18px 宽），需改成显式兜底宽度并回灌设计歧义；② 降级哨兵判据 `rect.top >= 视口高` 会同时命中「实测卡片滚出视口」，后者丢掉了可用的 `left`/`width`，应收紧为精确相等或让 6.1 加显式降级标记；③ `maxHeight` 在 `rect.top < 16` 时被 `Math.max(0, …)` 归零、面板不可见，且宽度夹取 / 左缘夹取 / 高度归零三条分支无用例（删掉夹取现有用例仍绿）。
- 6.4 评审裁决（2026-11-14）：两种空态的 DOM 归 **6.5**（与 6.5 同为 `client/panels/prompt-hub-panel` 面，且 6.5 本就要渲染列表才能点条目插入），6.4 只交付纯过滤与空态判定。另：`measure()` 返回 `null` 时 design 已定「按聊天内容区宽度渲染并附 `max-width`」——优先读 `--dsh-chat-content-width`，变量缺失才退「视口宽 − 32px」；6.2/6.4 直接取「视口宽 − 32px」属实现偏离设计，需对齐。降级哨兵改显式标记（`PanelAnchorRect` 带降级位）归 6.5，届时 `panel-anchor.ts` 契约同步。

- 6.5 评审裁决（2026-11-14）：**追加回落路径不关浮层**——design 要求回落时给提示，而面板内是唯一提示通道，关掉浮层提示就没人看；成功路径与覆盖路径仍按票面关闭。另：需求 2.2「点击标签过滤」此前无 DOM 承载者（`entry.tags` 零消费、`toggleTag` 无调用方），已归 **6.7**（把真实条目接进面板的票），6.5 只交了条目正文渲染。6.5 的 `notice` / `pendingOverwrite` 未随开合复位（重开面板会残留上一次的回落提示与展开的确认条），归 6.6 的同一组件改动顺手清掉。

- 6.6 评审裁决（2026-11-14）：`EntryForm` 此前**零消费者**（design 要求编辑中条目由 `panel-state` 持有，但任务图里没有任何票给它挂载点），归 **9.1**——已写进 9.1 票面（挂面板、`panel-state` 持有编辑态、`key={entry?.id ?? 'new'}` 隔离、`onSave` 走 6.7 的异步签名）。同一票还须补：需求 2.2 的标签 chip（已归 6.7）。

- 6.7 评审留下的四条，9.1 接线时必须消化（都不阻塞 6.7）：① `EntrySaveResult` 的失败分支只有 `errors: readonly PromptFieldError[]`，`api` 的 `write-failed` / `network` 没有字段错误可表达——若 9.1 映射成 `errors: []`，写失败时表单不渲染任何提示，需求 8.6「可读错误反馈」半条落空（「不丢编辑内容」已满足）；② `decodeLibrary` 静默丢弃缺字段行，全行被丢时仍回 `ok: true` + 空数组，表现为「空词库 + 引导态」，与「不伪造数据」有张力（单行丢弃有用例辩护）；③ `entry-form.tsx` 的 `void (async () => …)()` 没有 `catch`，`onSave` 若 reject 会成为未处理拒绝（当前 api 层不 reject，故现在不是缺陷）；④ `invalid` 族与 `guard` 的区分零用例（`invalid-entry` / `empty-draft` 在 `api.spec.ts` 零出现），这条互斥边没有机械保护。

- 7.2 评审裁决（2026-11-14，APPROVED）：四条必需路径已由行为断言钉住（摘 `disabled` / 摘 `setDraft` / 抽空 `abandon` 三处突变均变红）。顺带项留给后续票：① `polishPlacement` 用数值哨兵忽略 `source`，与 `panel-anchor.ts` 的显式降级标记裁决相悖且 fallback 分支零用例 → **9.1** 接线时对齐；②「复制失败」分支零用例、错误三元组另抄了一份映射 → **7.3/9.1** 就近补；③ 序号闸门无实际作用（真实机制是 `startPolishRun.settled` 的守卫），`impl-7.2.md` 的归因不准，不作为缺陷但要避免据此推理。**边界登记**：`tests/stubs/ui-primitives.ts` 补 `writeClipboard` 属正当测试支撑（别名整块替换，缺导出会解析失败），越出 7.2 的 `_Boundary` 但无实现绕过。

- 7.3 评审裁决（2026-11-14，APPROVED）：无 Critical / Important。① 未选模型走宿主 422 后提示——需求 6.4 原文只约束提示行为、design 明文把判定派给宿主 422，属可接受取舍，票面「无请求发出」随之限定到 6.3；② 空草稿复用 error 面板带一个无意义的重试按钮，零请求已由替身计数钉住，非 6.3 退化；③ 无模型提示为纯文本、无跳到设置卡的动作，design 未要求动作；④ 复制失败文案复用 `error.unknown` 语义偏泛，design 允许「同一错误提示语义」。

- 7.4 评审裁决（2026-11-14，APPROVED）：F-1 Important——向 `packages/dsh-plugin-shared` 的 `PLUGINS_SETTINGS_CARD_ORDER` 增 `prompt-hub` 一行并同步其钉值 spec，既越出 7.4 的 `_Boundary`，也撞 design 原 Out of Boundary 文字。机械依据：零新增导出、零签名变化、既有 9 键逐字不变，且标准 `2-client-设置卡与面板形态.md` 禁止包内写卡 `order` 字面量、9/9 既有包全在该表加键、无包内替代。**已由控制器就地修订 design 的 Out of Boundary 与 Modified Files**（增「设置卡席位登记」例外口径），不是实现者自决。其余：F-2 `settings/switches.ts` 自造快照契约 shadow 了 shared 的 `SettingsScopeFace`/`SnapshotFace` → **9.1** 对齐；F-3 provider/model 枚举缺位 → 已就地补进 9.1 票面；F-4 design 的「effect 依赖开关值」在宿主 API 下无 deps 可用，改为订阅 + 去重属等价实现；F-5 fail-open 会先挂后摘一次，不构成泄漏；F-6 RED 卸载例已补前后置断言；F-7 卡 `meta` 无 label thunk。

- 8.1 评审裁决（2026-11-14，APPROVED）：无 Critical/Important。F-1 `dispose` 的 `removeEventListener` 无用例保护（删两行仍 10/10 绿）→ 转 **8.2** 补断言；F-2 `collapsed`/`rangeCount` 两判据冗余、突变不红（行为由 trim 兜住）→ 转 **8.2** 二选一；F-3 design 的 `[data-conversation-seat]` 在宿主零命中、实现改用真实的 `[data-composer-seat]` → **已由控制器就地改 design**；F-4 mousedown 折叠选区导致 click 前浮标被摘（无头环境未能取证）→ 已写进 8.2 票面并列入 9.3 人工项；F-5 翻转/夹取与 `BADGE_HEIGHT` 估算零用例 → **9.1/9.3**；F-6 插件自身 portal 的属性标记尚未挂到两个既有浮层 → **9.1**；F-7 design 的文件名与依赖面 → 已就地同步为 `panels/clip-action.ts`。

- 8.2 评审裁决（2026-11-14，APPROVED）：F-1 Important——`ClipToast` 零消费者、9.1 票面原只写「剪藏浮标」未点名提示挂载 → **已就地补进 9.1 票面**；F-2 design 的「按钮 `disabled` 防抖」与实现（inflight 去重）口径不符 → 已就地改 design 的并发策略句；F-3「不开面板/不改草稿」的零调用断言在替身无可达通道前无鉴别力 → **9.1** 接真实通道后补鉴别力；F-4 兜底色 `#d6a03d` 与既有 `#e8a33d` 不一致、F-5 提示 `z-index:60` 低于面板 `990`（面板开着时提示被盖）→ **9.1** 接线时按标准取同一兜底值并统一层级；F-6 码点截断已有三处就地实现，**不抽公共 util**（本仓反对为简单需求加抽象层），改由 9.3 人工项核对口径一致；F-7 `void save()` 无 `catch` → **9.1** 与 6.7 同类问题合并处理；F-8 需求 5.1「确认后保存」与 design「即建即存」的既存张力属已定取舍，本轮不动。

- 9.1 评审裁决（2026-11-14，三轮：REJECTED → REJECTED → APPROVED）：① 第 1 轮 C1 Critical——`readDraft = () => ''` 让润色恒 `empty-draft`（需求 6.1/6.3 不可达），非空草稿覆盖无确认（3.3）、追加无换行分隔（3.1）同落空；改为两槽位消费 `useInput(s => s.draft)` 并补三条行为用例。② I1 删除成功后表单停在已删条目（再保存会向已删 id 发 PATCH）且失败零反馈 → 成功 `setForm(null)`、失败走同一可读错误通道。③ I2 abort 触发源、I3 `key` 用例、I4 `registerClipAction` 无生产调用方、I5 client cancel 不 abort（design:258「请求带 AbortSignal，取消/卸载时中止」）均已收口。④ 第 2 轮只剩 lint 四条（三处 `it` 标题带评审编号撞 `dsh(no-plan-coordinate)`、一处 `no-unsafe-optional-chaining`）。⑤ 规格侧同批同步：端点表补 `GET /providers`、routes 目录树与文件清单、`panel-state` 的快照口径（client 只持一份、权威仍在 host store）、票面 `rg` 验收命令改为按注册调用点计数。留 **9.3**：`tests/client/index.spec.ts` 的 `:462`/`:552` 两个 `describe` 仍带历史坐标（lint 不报）。

- 9.2 评审裁决（2026-11-14，APPROVED）：无 Critical/Important。证据可复核性判「合格（有折扣）」——上游 `prompt-library` 的 `order: 10/11`（`@sunjuntao/dsh-prompt-library@0.17.3` 的 `lib/client.js:14685/14697`，sourcemap 还原 `src/client/utils/index.ts:153/167`）、本包 12/13（`prompt-hub-launcher.tsx:51` / `polish-action.tsx:67`）、宿主排序真源（宿主 `lib/index.js:122`）、两条 rg 0 命中，评审全部独立复现。**未做真机并存截图**：本 worktree 的包未装载进运行 profile，按票面允许的第二条路走 DOM 断言 + 静态核对，已在记录里如实标注。折扣点：唯一一次宿主真实排序读数只在不入库的 `.log` 里。Suggestion 级瑕疵留 **10.3** 校正：① 并存用例的序列断言依赖测试自写 sort（实质鉴别力来自 `min>max` 与 id 互异两处，非循环论证）；② 上游替身的 `registered===1` 恒真无齿；③ probe log 含 `<upstream>` 占位、第 2 节无命令与退出码，且把实挂 `conversation.input.dock` 的 `prompt-library-recommend` 并排列出未标槽名（后两条已在 `impl-9.2.md` 就地补注）；④ 上游 10/11 属 0.17.3 快照字面量，上游升级后需重核。

- 9.3 评审裁决（2026-11-14，APPROVED）：无 Critical/Important。`pnpm check:all` **RC=0、9/9 全绿**（test 4147 passed / 本包 709、typecheck 10 包、build 9 包、lint 0 违规、fmt:check 637 文件 0 差异、check:repo/standards/gate/git 各 0）。证据 `task-back/verify-full.md` 是本 feature 的**唯一全量证据**，10.1/10.2/10.3 只读不重跑（重跑唯一成立条件是此后代码有改动）。人工项清单 `task-back/manual-verify.md` 覆盖票面六项 + 两条已知人工项（真浏览器 `mousedown` 折叠选区、真机并存截图），每项带复核步骤与需求 ID；码点口径三处（12000 / 8000 / 40）核对一致。F-1 保留两处 `describe` 标题改写（把评审编号移出测试标题，方向正确），**同包剩余 7 处同类标题与一处注释另开清理票**，不在本 feature 扩面；F-2 已就地修正 `manual-verify.md` 的行号引用。

- 10.1 评审裁决（2026-11-14，三轮后 APPROVED）：**结论 `MANUAL_VERIFY_REQUIRED`**。本地整改项全部清零——D1（`PanelAnchorRect.source` 接口块补进 design）、D2（目录树补齐，评审自跑脚本比对 `树 37 / 实际 37 / 遗漏 0 / 幽灵 0`）、D3（`ClipAction` 三文件落点与对应表）、B1（`docs/todo` 入 Modified Files）；无具体失败可驱动 NO-GO。剩余**仅两类必需校验无法完成**：① 本 worktree 的包未装载进运行 profile，真机浏览器交互（浮标同宽贴合、焦点循环、`mousedown` 折叠选区）无法取证；② 未与上游同装，真机并存截图无法取证。两项已登记 `task-back/manual-verify.md`，属环境前置而非本地缺陷。**全量证据 `verify-full.md` 早于 10.1 新增的 keydown 用例，已过期，须在 10.3 收口重跑 `pnpm check:all`**，故 10.2 不得报 `FEATURE_GO`。评审覆盖度如实记为 **28/34**（缺 1.1/1.2/1.3/2.1/2.2/2.3 六票的独立评审，其中 1.1/1.2 连 impl 记录也没有），报告已声明覆盖度降级约 82%；2.2（需求 8.5 原子落盘）与 2.3（需求 4.2–4.4）经补核判真实满足。另：`polish-action.tsx` 的 document 级 `keydown` 边界（Esc 拦、普通键不拦）已补用例并经变异证明鉴别力。

- 10.2 评审裁决（2026-11-14，APPROVED）：结论 `MANUAL_VERIFY_REQUIRED`，五要件全合格——全量 `check:all` RC=0（4148 passed / 0 failed / 206 文件，本包 710 / 23；评审独立求和复算一致）；运行时冒烟 6/6 步 RC=0、9 包真实启动，且写明「证明到哪一步、没证明什么」，未以测试顶替；需求覆盖 52 条矩阵逐行命中；跨任务集成四组契约（13 码满键、取消无 `error`、码点 12000/8000/40、`PanelAnchorRect.source`）实现位抽读全中；设计对齐 37/37 独立复核。缺件与 10.1 同源，补齐前置为「装进 profile」与「与上游同装」。已就地修正证据文档两处：`ok` 行区间 `876-882` → `872-880`；复核命令改为 `grep -E 'Tests\s+[0-9]+ passed'`（原 `^\s*Tests` 命中 0 行，因行首带包名前缀），并实测新命令命中 10 行。

- 10.3 评审裁决（2026-11-14，APPROVED）：证据链闭合——`tasks.md` 末尾 `## 验证证据` 为单 hunk 纯追加（+9 行），5 个路径全部存在，`verify-full.log` 883 行、首行命令与末行 `RC=0` 齐备。**同一份证据**成立：30 份 `review-*.md` 中恰 3 份（9.3/10.1/10.2）引全量，其余 27 份不引；4147（前版，早于 10.1 新增的 keydown 用例，10.1 已自判过期）与 4148（10.2 收口重跑）属历史快照 vs 当前证据，非「各跑一次」。**复跑判定**：票面「能按该路径复跑得到相同退出码」是能力性要求——命令逐字一致、代码面同源（`99cb962` 只改 5 个 `.md`，无 `src/**`/`tests/**`）、期望 RC 与证据 RC 一致，且本仓新鲜判据「无改动不得重跑」使此刻真跑反而不成立，故判满足；「未真跑」已在文档中以「期望」如实标注。两条 Suggestion 已就地修：`verify-full.md` 的复核命令由 `^\s*Tests`（命中 0 行）改为 `Tests\s+[0-9]+ passed`；`impl-10.3.md` 的溯源谓词由 `rg 'check:all'` 改为 `rg 'verify-full'`。

## 验证证据

- 全量证据：`task-back/verify-full.md`（原始输出 `task-back/verify-full.log`：883 行、首行命令、末行 `RC=0`；`.log` 按纪律不入库）
- 特性校验（V1）：`task-back/validate-full.md` → `MANUAL_VERIFY_REQUIRED`
- 完成断言（V2）：`task-back/verify-feature.md` → `MANUAL_VERIFY_REQUIRED`
- 人工复核清单：`task-back/manual-verify.md`
- 同一证据溯源：V1 / V2 / 逐任务评审读同一路径 `task-back/verify-full.*`，不存在第二份全量证据；内容版本分两段——V1 与 `review-9.3` / `review-10.1` 读被 10.1 判过期的前版（4147），10.2 收口重跑并就地覆盖后由 V2 与 `review-10.2` 引用（4148），其余 27 份 `review-*.md` 只用单包/单项证据、未引用全量
- 复跑：`pnpm check:all`（同 `verify-full.md` 的 `COMMAND`，期望 `RC=0`；证据产生于干净工作区的 `HEAD=9c59987`，其后唯一提交 `99cb962` 只增 `task-back/*.md` 与 `tasks.md`，未动 `src/**`、`tests/**`）
