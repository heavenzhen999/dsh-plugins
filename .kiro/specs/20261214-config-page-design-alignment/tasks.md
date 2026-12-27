# 实现计划

- [x] 1. Foundation：环境就位与基线
- [x] 1.1 安装依赖并跑基线门禁
  - 在 worktree 内执行 `pnpm install --frozen-lockfile`
  - 跑一次 `pnpm check:all` 与 `node scripts/check-repo.mjs`，全文落盘 `task-back/baseline.log`，只回退出码与尾部
  - 可观察完成：两份日志首行 `RC=0`，失败清单为空（基线记录供收尾对照）
  - _Requirements: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12_

- [x] 1.2 构建八包并装载到 web profile（3081 实例）
  - `dsh-plugin-shared` 的 exports 直接指向 `src/*.ts`、无 build 脚本，无需构建（可用 `pnpm --filter @heavenzhen999/dsh-plugin-shared typecheck` 作门禁）；逐包 `pnpm --filter @heavenzhen999/dsh-<pkg> build`，按现有流程 `dsh plugin --profile web add ./packages/<pkg>`（八包：figma-mcp、open-design-mcp、session-notification、ui-plus、open-in-editor、prompt-hub、git-worktree、cost-panel）
  - 重启或热载后确认插件页可见
  - 可观察完成：3081 实例的插件列表出现八包，且无装载报错
  - _Requirements: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12_

- [x] 2. Core A：共享层形态契约（八页共用）
- [x] 2.1 (P) 配置页包装补「配置」节标题
  - `packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx` 在 `view === 'page'` 时于字段区之前渲染一行「配置」标题；没有可显示配置项时不渲染该标题
  - 标题档位与同页「包含的组件」「来源信息」小节标题一致（14px/500），样式取共享层既有类，不新建抽象
  - 可观察完成：任一插件详情页的配置区首节点即该标题，且无配置项时不渲染该节
  - _Boundary: 配置页包装_
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 2.2 (P) 字段行布尔壳：开关右缘对齐
  - `settings-field-row.tsx` / `.module.css`：堆叠布局下开关 `align-self` 取末端，右缘与同行「恢复默认」一致
  - 字段禁用时位置不变、只改可用性
  - 可观察完成：六页布尔行的开关右缘与复位按钮右缘落在同一 x（DOM 读数相等）
  - _Boundary: 字段行布尔壳_
  - _Requirements: 2.1, 2.2, 2.3_

- [x] 2.3 (P) 动作行：按钮在行首、说明在右、无标题
  - `action-row.tsx` / `.module.css`：`title` 不再进入渲染树；按钮放在行首、固定说明放在同行右侧；结果句（可带状态档）渲染为动作行下方独立一行
  - 动作按钮用宿主 `Button` 的 `outline` 变体（宿主无 `secondary`），共享动作行给按钮补次要色文字；判定：透明底 + hairline 描边 + 次要色文字；禁用只改可用性
  - 可观察完成：动作行 DOM 中无标题节点、按钮为其首个子节点、说明在同级右侧
  - _Boundary: 动作行_
  - _Requirements: 3.1, 3.2, 3.3, 5.1, 5.3, 5.4_

- [x] 2.4 共享层单测
  - 新增/更新：配置页包装在有配置项时出标题、无可显示配置项时不出标题（对应需求 1.2）；布尔壳对齐属性；动作行断言四项——无标题节点（5.3）、按钮在行首（3.2）、固定说明同行、结果句渲染为动作行下方独立一行（5.4）
  - 可观察完成：`pnpm -C packages/dsh-plugin-shared test` 通过，六项断言（出标题、布尔壳对齐、动作行无标题、按钮在行首、固定说明同行、结果句独立一行）各有对应用例
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 5.3, 5.4_

- [x] 3. Core B：包内形态与元数据
- [x] 3.1 (P) figma 配置卡：启用说明、使用前置提示块、状态句、动作行
  - `figma-mcp-settings-card.tsx` + `i18n/index.ts`：启用字段补 `hint`；使用前置整块换为提示块（标题与正文两档，新增 `figma-mcp-settings-card.module.css` 承载样式）；状态句与徽章同行且用说明档；动作行交给 2.3 的新 `ActionRow`
  - 动作行结果说明：测试结束返回结果时，结果句由 `ActionRow` 作为动作行下方的独立一行显示（说明档，可带状态档），不挤在按钮同行（对应需求 5.4）
  - 可观察完成：figma 页启用字段下有说明、使用前置为独立块、状态徽章与说明同行、动作行无标题且按钮在左、结果句在动作行下方
  - _Boundary: figma 配置卡_
  - _Depends: 2.3_
  - _Requirements: 4.1, 4.2, 4.3, 5.4_

- [x] 3.2 (P) open-design 配置卡：去卡壳、去卡级标题、动作行
  - 删除 `open-design-mcp-settings-card.module.css` 的外层卡壳类与 `h3` 卡级标题；配置项直接排在页面底上
  - 动作行按钮在行首、说明同行（交由 2.3 的 `ActionRow`）
  - 动作行结果说明：同步或测试结束后，结果句由 `ActionRow` 作为动作行下方的独立一行显示（说明档），不挤在按钮同行（对应需求 5.4）
  - 可观察完成：配置区无外层描边容器、无插件名标题节点、动作行无标题节点、结果句在动作行下方
  - _Boundary: open-design 配置卡_
  - _Depends: 2.3_
  - _Requirements: 5.2, 5.3, 5.4, 6.1, 6.2, 6.3_

- [x] 3.3 (P) 声音提醒：音量试听与事件行动作
  - `notifications-section.tsx`：音量行加「试听」，按当前输入框草稿音量播放一次；事件行的「试听 / 上传」改为同行文字按钮组、行首排布
  - 两条试听都读当次草稿音量（`volumeDraft.text`），不读已保存值
  - 可观察完成：改音量未保存时点试听按新音量发声；事件行动作在同一行且从左起排
  - _Boundary: 声音提醒配置段_
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 3.4 (P) 界面增强：字段顺序对调
  - `ui-plus-fields.ts` 两项声明对调（启用在前、徽章在后）
  - 关闭总开关时保留徽章取值，重开按原值生效
  - 可观察完成：配置卡两行顺序与稿面一致
  - _Boundary: ui-plus 字段表_
  - _Requirements: 8.1, 8.2_

- [x] 3.5 八包展示名与描述元数据（跨包集成任务）
  - 逐包补 `locale/zh.json` 的 `meta.title` / `meta.description`：dsh-figma-mcp、dsh-open-design-mcp、dsh-session-notification、dsh-ui-plus、dsh-open-in-editor、dsh-prompt-hub、dsh-git-worktree、dsh-cost-panel（文案取稿面页头；描述缺失时不写空串）
  - 因跨八个包的清单文件，按显式集成任务执行，不并行
  - 可观察完成：八包详情页标题显示展示名而非包名，描述与稿面一致
  - _Boundary: 包清单元数据（八包）_
  - _Depends: 1.2_
  - _Requirements: 12.1, 12.2, 12.3_

- [x] 3.6 包级测试对齐（四包）
  - 为 figma/open-design/声音提醒/界面增强各补或改断言（形态读数与文案键）
  - locale 断言随需求 12 延后（见 Out of Boundary），本票不做
  - 可观察完成：四包 `pnpm -C packages/<pkg> test` 全通过，形态读数与文案键断言各有一例
  - _Requirements: 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 8.1, 8.2_

- [x] 4. Core C：工作树新配置键
- [x] 4.1 (P) 分叉会话继承开关
  - `src/shared/worktree-switches.ts` 增 `forkInherit`（默认 `true`）；`src/behaviors/config.ts` 补 schema；`src/index.ts` 的 `registerForkInherit` 调用按开关门控
  - 配置保存为 volatile 变更：运行期监听 `loader/volatile-update` 按新值重新挂/摘继承处理器（`src/index.ts` `syncForkInherit`）
  - 字段行与文案取稿面句（`worktree-fields.ts` + `i18n`）；不改文档面（README/limits 的同步归发布收口）
  - 可观察完成：卡内出现该开关且默认开；关闭后分叉子会话按普通会话处理
  - _Boundary: 工作树开关_
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [x] 4.2 工作树测试
  - 断言 `forkInherit` 默认 true、关闭时不注册继承、恢复默认可点；执行恢复默认后开关值回到开启（`true`），对应需求 9.4
  - 可观察完成：`pnpm -C packages/dsh-git-worktree test` 通过
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [x] 5. Core D：成本面板实例卡
- [x] 5.1 (P) 实例字段草稿语义
  - `config-provider-card.tsx`：实例名/限制模式/阈值改为受控于卡片级 `InstanceDraftState`；编辑只改草稿、点保存一次提交、复位只改草稿；越界草稿拒绝提交并保留已保存值；离开页面草稿失效；保存失败时保留草稿并在行内显示失败原因码
  - 可观察完成：编辑不写盘、保存一次批量写入、复位不写盘、越界被拒
  - _Boundary: 成本面板实例卡_
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

- [x] 5.2 (P) 删除失败提示行移位
  - `cost-panel-settings-card.tsx`：提示行渲染移到实例列表之后、`addSlot` 之前；保留 `role="alert"`、关闭按钮、不设 TTL
  - 可观察完成：DOM 顺序为实例列表 → 提示行 → 新增按钮；删除成功不显示
  - _Boundary: 成本面板配置卡_
  - _Requirements: 11.1, 11.2, 11.3_

- [x] 5.3 成本面板测试
  - 草稿语义六条与提示行位置各补断言
  - 可观察完成：`pnpm -C packages/dsh-cost-panel test` 通过
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 11.1, 11.2, 11.3_

- [x] 6. Integration：跨包集成核对
- [x] 6.1 重建八包并重载 3081
  - 实现完成后重跑八包构建（shared 由 src 直接导出，无需构建，可用 typecheck 门禁），热载/重启 3081 实例使新产物生效
  - 可观察完成：3081 上的八页加载的是本次构建产物（页面含新标题/新形态），无装载报错
  - _Requirements: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12_
- [x] 6.2 八页读数核对
  - 在 3081（或本地构建）逐页量测：开关右缘对齐、动作行无标题且按钮在左、open-design 无容器、配置节有标题、动作按钮为次级外观
  - 可观察完成：量测输出落盘，八页读数一致；差异记入 `docs/todo/<日期>-<主题>.md`
  - _Depends: 6.1_
  - _Requirements: 1.1, 2.1, 3.1, 5.1, 6.1, 6.3_

- [x] 7. 收尾：特性级校验
- [x] 7.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12_

- [x] 7.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 7.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 2.3 整改轮：共享层 `ActionRow` 契约变更（`title` 不再渲染、结果句走 `result`）后，`dsh-cost-panel` 的「刷新」行调用点无任务承接；经评审授权，`cost-panel-settings-card.tsx` 的该调用已随 2.3 整改迁到新契约（`result` / `statusTier`），其 5 条断言同步改到 `[data-action-row-result]`。`dsh-figma-mcp` / `dsh-open-design-mcp` 的旧断言仍由 3.1 / 3.2 承接。
- 每个子任务的 `.log` 证据放 `task-back/`（不入库），`.md` 回执入库。
- 3.5（需求 12.1–12.3）：原 `_Blocked:` 规则面约束已由 `20261215-locale-meta-gates` 放行（`./locale/*.json` 导出键、`files` 的 `locale` 目录项）；八包 `locale/zh.json`、`locale/en.json`、`exports` / `files` 与包级 `tests/locale-meta.spec.ts` 断言由 `20261215-plugin-display-meta` 于 2026-12-16 落地，并经用户人工复核八页展示名/描述确认（见该 spec `task-back/complete-assertion.md`、`task-back/measure-meta.md` §3.3）。3.5 据此勾选。
