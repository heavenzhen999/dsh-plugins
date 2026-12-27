# 实现计划

## 1. Foundation：执行期前置与文案面

- [x] 1. Foundation: 执行期前置与文案面
  - 开工第一步在 worktree 内跑 `pnpm install --frozen-lockfile`，确认包级用例基线可跑（worktree 内默认无依赖；AGENTS.md 验证节）
- [x] 1.1 (P) 新增显示方式三个选项的文案键并改写模型行说明
  - 中文与英文各一套：新增三个选项键，并改写模型徽章那一行的说明文案（不再提 session id）
  - 键集用编译期锁保证两侧对齐，不留未翻译键名
  - 可观察完成：i18n 用例全绿，中英键集完全一致，模型行说明文案已更新
  - _Boundary: BadgeSwitches_
  - _Requirements: 5.1, 5.3_

- [x] 1.2 (P) 扩展本包测试替身
  - 替身补三选一控件与模型目录快照的同形实现，供设置卡与徽章用例驱动
  - 可观察完成：现有用例不受影响，新替身可被 badge 与 settings 用例导入且不触网
  - _Boundary: ModelBadge, SettingsCard_
  - _Requirements: 4.5, 4.7_

- [x] 1.3 模型徽章配置三值化并改造设置卡模型行
  - 值面与 schema 面把模型徽章那个布尔键换成三值键（显示 / 仅主会话 / 不显示，默认「显示」），默认值引用值面常量；session id 的配置键本票**不动**
  - 设置卡只改模型行：换成三选一控件并带该行说明文案，拨动即写该字段；session id 行与总开关行保持原样
  - 单测覆盖：默认值为「显示」、三个取值往返、非法值被 schema 拒绝、三选一写入的字段与取值、卡内三行仍在且顺序不变
  - 可观察完成：配置与设置卡用例全绿，切换后写入的是显示方式字段，卡内仍是三行
  - _Boundary: BadgeSwitches, SettingsCard_
  - _Depends: 1.1, 1.2_
  - _Requirements: 3.1, 3.5, 5.1, 5.2, 5.4_

## 2. Core：取值与拼装

- [x] 2. Core: 取值与拼装纯函数
- [x] 2.1 目录查表规则与 provider 兜底接线
  - 声明模型目录的只读结构面（分组 → 模型 → 思考等级），用本地结构声明，不新增包名依赖
  - 查表：按 provider 与模型取出两者显示名；未命中返回空且不抛错
  - 两条路径不重叠：目录命中即用目录名称、不再问兜底链；目录未命中或服务缺失时，只有 provider 名交给既有兜底链异步解析，模型名与思考等级显示名退回标识与原始值
  - 思考等级：生效值取「投影值优先、目录默认值兜底」；显示名取目录中同 id 的名称，缺名时退化为大写原值；两者皆无返回空
  - 单测覆盖：命中、未命中、投影缺失走默认值、目录无该等级、目录读取抛错、provider 兜底链接管路径
  - 可观察完成：查表与兜底两类用例全绿，未命中路径返回空对象而非抛错，且模型名回退为去前缀标识
  - _Boundary: CatalogLookup, ProviderDisplay_
  - _Requirements: 1.3, 1.4, 1.5, 2.2_

- [x] 2.2 三段行与两行复制文本
  - 三段行由 provider 显示名、模型显示名、思考等级可读名组成，缺项整段省略且不留尾随分隔
  - 两行复制文本：第一行为三项显示名、第二行为对应标识，行内以斜杠分隔；缺思考等级时两行都省该段
  - 单测覆盖：三段齐、缺等级无尾随分隔、两端皆空只剩等级段、两行结构与斜杠、第二行用标识而非名称
  - 可观察完成：拼装用例全绿，两行文本恒为恰好两行且无空段
  - _Boundary: CatalogLookup_
  - _Requirements: 1.2, 1.6, 1.7, 4.2, 4.3, 4.4_

## 3. Core：徽章渲染

- [x] 3. Core: 徽章渲染
- [x] 3.1 徽章样式补复制位与三段宽度
  - 容器保留插件标记锚点；最右复制按钮位与隐藏播报位的规则恢复可用；三段行放宽容器上限
  - 零 `!important`，不复制共享 chrome，不改设置卡样式表
  - 可观察完成：样式表通过仓门禁的 `styles` 段判定，且构建产物包含本表
  - _Boundary: ModelBadge_
  - _Requirements: 4.1_

- [x] 3.2 徽章组件：三段展示、主会话判定与复制
  - 三段按 2.1 的结果呈现：目录命中时两段都是显示名，未命中时模型段为标识、provider 段由兜底链接管；思考等级按兜底规则呈现
  - 「仅主会话」时，会话行带父会话标识即不渲染；任一前置门未通过都返回空且零占位
  - 复制写两行文本；成功切对勾并在一千五百毫秒后回默认；失败只播报、图标不变；在途忽略重复点击；播报对辅助技术可见
  - 单测覆盖：三段渲染与显示名替换、缺项省略、目录不可用时三种回落形态、父会话不渲染、复制成功回退、失败同路、连点一次、切会话不残留
  - 可观察完成：组件用例全绿，父会话行渲染结果为 null，连点两次只触发一次剪贴板写入
  - _Boundary: ModelBadge_
  - _Depends: 2.1, 2.2, 3.1_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.3, 3.2, 3.3, 4.1, 4.5, 4.6, 4.7, 4.8_

## 4. Integration：接入会话头并下线 session id

- [x] 4. Integration: 接入会话头并下线 session id
- [x] 4.1 入口接入模型目录注入与三值门控
  - 模型目录服务走依赖作用域注入：服务缺失时徽章不挂，样式修正与设置卡照常
  - 门控取「总开关开且显示方式不为不显示」；摘挂只在取值真正翻转时发生；入口给徽章传入目录读取器与目录变化订阅器
  - 单测覆盖：默认值挂载、不显示时不注册、总闸关闭不挂且翻回按原值重挂、目录缺失时样式与设置卡仍在、三种显示方式在槽内的注册结果
  - 可观察完成：入口用例断言槽内条目 id 集合随显示方式变化，且缺目录服务时不抛错
  - _Boundary: BadgeSlotGate_
  - _Depends: 1.3, 3.2_
  - _Requirements: 1.1, 2.3, 3.1, 3.4, 3.6, 5.2_

- [x] 4.2 下线 session id 能力（跨三处集成票）
  - 一次删到位：槽内注册项与组件导入、徽章组件文件、组件用例、配置键、设置卡该行与它的两对文案键
  - 本票跨槽编排、配置面、设置卡三处，按显式集成任务单列；删除顺序不成问题，因为 1.3 保留着该配置键
  - 可观察完成：包内对 session id 徽章组件、配置键与文案键的引用零命中，设置卡只剩模型行与总开关行两行
  - _Boundary: BadgeSlotGate, BadgeSwitches, SettingsCard_
  - _Depends: 4.1_
  - _Requirements: 6.1, 6.2_

## 5. Integration：版本与文档口径

- [x] 5. 升版到 0.5.0 并同步文档口径（跨边界集成票）
  - 版本真源改 0.5.0，版本常量与版本用例同值；包 README 与限制文档的当前版本行跟随同值；样式表头部版本注释同步
  - 限制文档把配置面口径改为「一个三值显示方式加总开关」并去掉 session id 徽章条目，登记模型目录为非公开依赖契约；包 README 与根 README 的本包描述改为单枚模型徽章
  - 根 README 以包表中的包名锚点定位，不写行号；文档口径无门禁段覆盖（`check-standards` 只判 `docs/standards/` 索引），由本票的 grep 判据与人读核验承接
  - 本票无独立需求条款：版本号属发布口径；文档口径改写服务于需求 6.2 的下线陈述，故只映射 6.2 一个 ID，不重复挂靠已由 1.1 / 1.3 承接的条目
  - 可观察完成：包 README 与限制文档的当前版本行均为 0.5.0，且 `grep -rn '0\.4\.0' packages/dsh-ui-plus/src packages/dsh-ui-plus/tests packages/dsh-ui-plus/package.json` 零命中（README 沿革行不在判据内）
  - _Boundary: 文档口径_
  - _Depends: 4.2_
  - _Requirements: 6.2_

## 6. Validation：包级门禁与仓门禁

- [x] 6. 跑一次门禁并产出验证证据
  - 日志路径固定为 `.kiro/specs/20261113-ui-plus-session-info/task-back/gate.log`（相对仓根；目录已存在，`*.log` 命中 .gitignore 属预期）
  - 证据文件路径固定为 `.kiro/specs/20261113-ui-plus-session-info/task-back/verify-full.md`：首行给 `RC` 与失败清单，末行为退出码
  - 命令形态（照抄，不现场发明；先 `LOG=.kiro/specs/20261113-ui-plus-session-info/task-back/gate.log`，六条命令一律 `>> "$LOG" 2>&1; echo RC=$?`）：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1`、`pnpm -C packages/dsh-ui-plus typecheck`、`pnpm -C packages/dsh-ui-plus build`、`pnpm lint`、`pnpm fmt:check`、`node scripts/check-repo.mjs`
  - 六项覆盖本 feature 的改动面：单测、类型、构建产物、lint（新 `.module.css` 与 tsx）、格式、仓级结构判定
  - 可观察完成：日志与证据文件两个文件均存在、六项 `RC=0`、失败清单为空，回显不超过四十行
  - _Boundary: BadgeSlotGate, ModelBadge, SettingsCard, 文档口径_

## 7. 收尾：特性级校验

- [x] 7. 收尾：特性级校验
- [x] 7.1 全量套件与覆盖矩阵
  - 读 6 产出的验证证据，不重跑（同一 feature 生命周期内全量套件只跑一次）
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处表述无矛盾
  - 设计端到端对齐核对：design 的组件与契约在代码中均有落点
  - 可观察完成：`.kiro/specs/20261113-ui-plus-session-info/task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2_

- [x] 7.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、包级入口冒烟用例结果、需求覆盖、跨任务集成、设计对齐
  - 真机验收（三段齐全且为可读名、仅主会话生效、复制两行可用、总闸关闭后按原值恢复、会话头与设置卡均无 session id 残留）属人工项，记录路径 `.kiro/specs/20261113-ui-plus-session-info/task-back/smoke-manual.md`；该文件缺失时断言结论最高为 `MANUAL_VERIFY_REQUIRED`，不得降级为 GO
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 7.3 证据落盘与复核
  - 首行给 `RC` 与失败清单、末行为退出码；逐段与逐条款计数按需附上
  - 确认 7.1、7.2 与逐任务评审读的是同一份证据（均由 6 产出的 `task-back/verify-full.md` 与 `task-back/gate.log` 派生），没有各跑一次
  - 可观察完成：证据文件路径写回 spec.json 或本文件末尾，且能按该路径复跑得到相同退出码

---

验证证据路径：

- 门禁证据：`task-back/verify-full.md`（原始输出 `task-back/gate.log`，六项 RC=0，191 例）
- 特性级校验：`task-back/validate-full.md`（DECISION: `MANUAL_VERIFY_REQUIRED`，覆盖 30/30，阻塞 0）
- 完成断言：`MANUAL_VERIFY_REQUIRED` — 缺 `task-back/smoke-manual.md`（真机验收），本机无 dsh CLI 无法跑 `pnpm smoke`

## Implementation Notes

- 1.1 引入的三键平台值为 `settings.modelBadge.option*`（与同族 `settings.showModelBadge.*` 前缀不同族），评审记为非阻塞建议；若后续统一需同步改 KEY 值面与 i18n mirror 断言。
- 1.3 收口后 `packages/dsh-ui-plus/README.md:88,102` 与 `docs/limits/ui-plus.md:23` 仍含旧布尔键 `showModelBadge`：任务 5 需改成三值口径，并把旧键纳入零命中判据。
- 1.3 收口后 `tests/smoke.spec.ts:204-268` 的用例编号仍是旧 5.x，任务 4.1 重写该文件时一并刷新。
- 2.1 落地后 `BadgeNames.providerLabel` 是**非可选**字段：3.2 判断「目录命中」不许拿空串当未命中，按 design 的命中口径取。
- 2.2 收口后 `model-badge.tsx:120` 的 `toUpperCase()` 属临时归一，`buildModelCopyText` 尚无生产调用点：3.2 接线时删掉该归一、把复制文本接进点击路径。
- 3.1 评审留两条：徽章样式表头注释仍把 session id 徽章写成现状（与 6.1 冲突，任务 5 同步版本注释时一并改）；`:focus-visible` 焦点环会被容器 `overflow:hidden` 裁切，3.2 若加按钮需确认可见。
- 3.2 评审留一条：切会话时的定时器清理只有代码证据、缺用例断言；4.1 重写入口用例时若顺手可补一条，不单独开票。
- 4.1 评审记一条非阻断缺陷：入口的 store 订阅 disposer 未释放。落在 4.2 的 `BadgeSlotGate` 边界内，由 4.2 一并修并给证据。
- 4.2 评审留一条发布隐患：`lib/types/client/badge/session-id-badge.d.ts` 是增量构建残留，`package.json` 的 `files` 含 `lib`，残留会被发出去。任务 6 的 build 必须先清 `lib`（或确认脚本自带清理），并把「lib 内零命中」纳入判据。
- 收尾观察项（均非阻断，LOCAL）：① 需求 1.7 字面（只呈现能得到的段）与 design Error Handling「投影缺失即为空」在「两段标识皆空、仅等级可得」这一子情形下口径不一致——实现按 design，需求侧口径待用户裁定后修 requirements.md；② 需求 5.2 的「即时生效」真机前提（宿主配置推送后是否重渲染槽）只能人工验收；③ 3.1 的焦点环裁切风险需真机键盘 Tab 目视；④ vitest 的 React `act(...)` 警告指向 `model-badge.tsx:104`，非失败，未处理；⑤ `gate.log` 未落 `RC=` 行（`echo RC` 走了 stdout），退出码改由 `verify-full.md` 逐项承接。

