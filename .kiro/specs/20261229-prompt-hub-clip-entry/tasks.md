# 实现计划

> 本 spec 不触及屏级界面结构（`ui_design.required = false`），无屏 ID 与 `_UI:` 标注。
> 并行标记仅用于边界互不重叠、无共享可变文件且不依赖前置评审的任务；其余任务按顺序或 `_Depends:` 执行。
> 仓内任务回执与证据落盘约定：每任务完成后在 `task-back/` 落盘 `impl-<任务号>.md` 与命令原始输出 `impl-<任务号>.log`；回执只记录结论与路径；`.log` 不提交。
> 规格文本与命令输出纪律：验收/门禁命令输出落盘后只回退出码与尾部（≤40 行）；单包测试用 `pnpm -C packages/dsh-prompt-hub test`（`-- <name>` 过滤不生效，恒跑全包）。
> 中间任务承接说明：1.2 起新增共享导出使用、2.4 起新增共享槽常量使用，但共享 README 与内部契约使用方清单由 3.2 同批收口；中间任务只以包测试/typecheck 验收，`node scripts/check-repo.mjs` 的共享使用方相关报错为预期承接，提交按仓库中间任务规则注明。

- [x] 1. 基础：配置面与设置卡
- [x] 1.1 执行期前置与基线确认
  - worktree 首次开工执行 `pnpm install --frozen-lockfile`；核对 `spec.json` 的 phase 与四项审批状态
  - 跑一次基线 `pnpm -C packages/dsh-prompt-hub typecheck` 与 `pnpm -C packages/dsh-prompt-hub test`，输出落盘 `task-back/baseline.log`，只回退出码与尾部（≤40 行）；记录实现起点提交 SHA
  - 可观察完成：安装与基线命令均已执行并记录退出码；`task-back/baseline.log` 存在且含退出码、失败信息与起点 SHA；若基线非 0，逐条记明既有失败归属与后续承接任务，不把既有失败计为本任务引入
  - _Boundary: 环境与基线_
  - _Requirements: 6.1, 6.2_
- [x] 1.2 配置面与设置卡：三项配置、默认值、字段行与双语文案
  - 将配置值面扩为 `promptButtonEnabled`、`clipButtonEnabled`（均默认 true）与 `clipAnchorDirection`（上/下/左/右，默认 down）；默认值、枚举与守卫集中在共享值面，host schema 同步且叶子保持 volatile
  - 设置字段表扩为三项（两 boolean + 一 select），设置卡改用共享 `SettingsFieldRow` 与 `booleanOnlyFieldRowLabels` 渲染，按 boolean/select 转换编辑值，保留每项常驻「恢复默认」且不显示「已覆盖」；不修改共享包源码
  - 新增配置项标签、说明与四向选项的 zh/en 文案，键集与既有分区一致
  - 同步调整 host 配置、字段表、设置卡、注册渲染与 i18n 测试：默认键值、schema 接受四向并拒绝非法值、设置卡三行渲染/编辑转换/单字段复位/只读禁用、中英文一致
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub typecheck` 与 `pnpm -C packages/dsh-prompt-hub test` 退出码为 0；设置卡实际渲染三项且每项可复位；共享使用方清单登记留待 3.2 收口
  - _Boundary: PromptHubConfig, SettingsCard, FIELDS, i18n_
  - _Requirements: 1.1, 1.2, 1.3, 1.5, 5.1, 5.4, 6.3_
- [x] 1.3 配置读取面与非法值回落
  - 修改既有 `packages/dsh-prompt-hub/src/client/components/settings/switches.ts`（不迁移路径、不改现有导入），新增 `readPromptHubConfig(scope): ConfigValues` 读取三项：scope 未就绪、抛错或值缺失时回落默认值，方向非四向时回落 down；旧 `readButtonSwitches` 暂保留并委托同一读取逻辑，供 2.5 接管前保持编译与既有调用
  - 测试覆盖 ready/未 ready/抛错/缺值/非法枚举回落与合法四向；对 scope 读取不修改配置、不触发写入；同步更新该模块既有测试与新读取测例
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub typecheck` 与 `pnpm -C packages/dsh-prompt-hub test` 退出码为 0；缺值/非法方向场景有可复现断言
  - _Boundary: ConfigReader_
  - _Requirements: 1.5, 4.5, 5.2, 5.3_
- [x] 2. 核心：桌面与网页剪藏入口
- [x] 2.1 环境判定模块
  - 新增纯函数环境判定：仅按宿主 preload 注入的桌面标记判定桌面端，缺省为网页端；不读写属性值，`.tsx` 组件不读取全局
  - 测试覆盖标记存在/缺失与注入 host 对象，不改写全局
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub test` 与 typecheck 退出码为 0；环境判定模块不从组件读取全局
  - _Boundary: EnvironmentProbe_
  - _Requirements: 3.7, 5.2, 5.3_
- [x] 2.2 网页端锚点四向定位、视口回退与渲染测量
  - 扩展锚点定位为四向落点：默认向下；首选方向放不下时先尝试对侧，仍放不下时夹回视口并保持完整可见；支持注入视口与浮标尺寸
  - 在浮标渲染处读取元素实测宽高并传入定位计算，测量为 0/不可用时使用本地回退宽高常量；保持既有选区排除、方向默认值、浮标挂载与渲染调用兼容
  - 测试覆盖四向落点、对侧回退、夹取、渲染时实际测量入参与位置断言，以及既有定位回归
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub typecheck` 与 `pnpm -C packages/dsh-prompt-hub test` 退出码为 0；四向、回退与渲染测量断言通过
  - _Boundary: ClipPosition, WebClipEntry_
  - _Requirements: 4.2, 4.3_
- [x] 2.3 网页端方向读取与建档入参泛化
  - 剪藏动作共享面增加方向读取入口并贯穿网页挂载；将建档入参收窄为文本与来源角色的公共形态 `ClipTextSelection`，`ClipSelectionState` 扩展它并保留矩形；`buildClipCapture` / `createClipCapture.save` 接受该形态，既有网页调用兼容
  - 保持既有选区排除、8000 字符截断、来源角色/采集时间、成功失败提示与保存刷新行为；暂保留既有 `registerClipAction` 生命周期包装供当前装配编译，由 2.5 接管并移除
  - 测试覆盖方向读取默认/切换、文本+角色入参、方向重算与既有剪藏手势/排除/截断回归
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub typecheck` 与 `pnpm -C packages/dsh-prompt-hub test` 退出码为 0；既有剪藏行为测试与新增方向断言通过
  - _Boundary: WebClipEntry, ClipCapture_
  - _Requirements: 4.1, 4.4, 4.7, 6.2_
- [x] 2.4 (P) 桌面端文本交互注册与剪藏操作面
  - 扩展槽注册窄接口以支持 keyed `conversation.chat.text-interaction` 注册，并同步其类型/测试；新增桌面注册模块：向宿主文本交互注册固定 id 的右键消费者，并通过共享槽常量注册匹配 key 的 keyed surface；仅当触发为右键且 `readText()` 非空时阻止默认并打开；无选区、跨来源或非右键不打开；`uiConversation` 缺失、`interactions` 缺失或 `interactions.register` 非函数时均返回 noop、不抛错、不注册槽
  - 新增 surface 组件与本地样式：渲染既有「存为提示词」文案操作项；阻止指针按下导致选区丢失；点击时读取文本、busy 守卫、调用注入的 `onClip`，仅成功时调用宿主 `clearSelection` 与 `dismiss`，失败保持打开；成功收尾仅由 surface 执行，注册层不创建或传入清理回调；组件不读全局/`ctx`、不重复注册关闭监听
  - 测试使用 fake 宿主交互/槽：匹配 id/key、触发与选区守卫、三类缺服务 fail-open、不注册槽、disposer 幂等；surface 测试成功清理/关闭、失败保留、空文本关闭、busy 防重、指针阻止默认与中英文取词
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub typecheck` 与 `pnpm -C packages/dsh-prompt-hub test` 退出码为 0；测试验证入口仅右键打开、keyed 槽与固定 id 匹配、缺服务 fail-open 且成功才由 surface 收尾
  - _Boundary: DesktopClipInteraction, PromptHubClipAction, PromptHubSlotRegistry_
  - _Requirements: 3.1, 3.2, 3.3, 3.5, 3.6, 3.8_
- [x] 2.5 组合根集成：环境分流、开关门控与方向热更新
  - 组合根改用三项配置读取；提示词按钮仍只读 `promptButtonEnabled` 并保持既有挂摘行为
  - 按环境只挂一条剪藏路径：桌面端读取可选 `uiConversation`、创建提示渲染器与剪藏引擎（传入 no-op 的 `clearSelection`/`dismiss`，由 surface 唯一收尾），`saveClipText` 以选中文本调 `capture.save({ text, role: null })` 并注册桌面入口；网页端挂载自绘浮标、读取方向并在 scope 变化时调用已挂载浮标重算；桌面端不挂网页浮标，网页端不注册桌面入口
  - `clipButtonEnabled` 关闭时立即摘除当前环境入口（正在显示的 surface/浮标一并消失），重新打开立即恢复，且与提示词按钮开关互不影响；移除旧 `readButtonSwitches` 与 `registerClipAction` 调用/导出，把 `tests/client/components/panels/clip-action.spec.ts` 中依赖 `registerClipAction` 的两条生命周期用例改为 `mountClipAction`/组合根门控并同步装配测试
  - 显式更新实际装配测试 `tests/index.spec.ts`：设置/清理桌面标记，覆盖双路径互斥、开关实时摘挂、方向热更新、提示词按钮不受影响、缺失宿主服务不抛错；断言桌面点击保存的 `create` 载荷为选中文本且 `source.role` 为 `null`、标题/截断/成功提示沿用既有流程、草稿不变、词库浮层不打开、选区与 surface 仅收尾一次
  - 可观察完成：`pnpm -C packages/dsh-prompt-hub typecheck` 与 `pnpm -C packages/dsh-prompt-hub test` 退出码为 0；桌面/网页分支、开关门控与桌面保存集成断言在 jsdom 装配测试中可复现
  - _Depends: 1.3, 2.1, 2.2, 2.3, 2.4_
  - _Boundary: ClientCompositionRoot, WebClipEntry, ConfigReader, ClipPosition_
  - _Requirements: 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 3.2, 3.4, 3.7, 3.8, 4.1, 4.4, 4.6, 5.2, 5.3, 6.1_
- [x] 3. 集成验证与文档收口
- [x] 3.1 真实宿主验证清单与结果
  - 整理可执行验证清单：两端设置卡三项可见/可编辑/可保存/可复位；桌面选中聊天文本右键入口、无浮标、无选区/跨来源/输入区不出现、点击建档与成功清理/关闭、失败可重试、Esc/外部关闭；网页浮标四向与回退、方向保存后生效、网页右键无入口；剪藏开关实时摘挂；提示词按钮与浮层回归；键盘焦点与原生右键菜单行为列为待确认项
  - 尝试在本地 DSH 真实宿主验证并逐项记录证据；宿主不可用时逐项标为待人工验证，不伪称通过；结果落盘 `task-back/host-verification-result.md`
  - 可观察完成：清单与结果文件落盘，每项有通过/失败/待人工验证结论与证据位置
  - _Boundary: 真实宿主验证_
  - _Requirements: 3.1, 3.6, 4.2, 4.3, 4.6, 5.1, 5.2, 5.3, 6.1_
- [x] 3.2 文档与共享使用方清单收口
  - 就地更新 `docs/limits/prompt-hub.md` 与 `docs/projects/internal-contracts/prompt-hub.md`：三项配置、剪藏开关、桌面文本交互依赖面与失效后果、已知限制；删除「剪藏无开关 / 设置卡只有一项」旧口径
  - 同步本包 README 中英文配置表与功能描述；同步共享包 README 中英文与 `docs/projects/internal-contracts/plugin-shared.md` 使用方清单：登记 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`、`SettingsFieldRow`、`booleanOnlyFieldRowLabels` 的 Prompt Hub 消费，移除 Prompt Hub 对 `createBooleanOnlySettingsCard` 的消费；不修改共享源码、不写本机绝对路径
  - 可观察完成：`node scripts/check-repo.mjs` 退出码为 0，docs/share 相关段无本 spec 报错；旧口径检索清零；共享使用方清单与实际 import 等集一致
  - _Boundary: docs/limits/prompt-hub.md, README, shared usage docs_
  - _Requirements: 6.4_
- [x] 4. 收尾：特性级校验
- [x] 4.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件 `pnpm check:all`，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 6.4_
- [x] 4.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件
- [x] 4.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 4.1、4.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 1.2/2.3/2.4 引入共享 `SettingsFieldRow` 与共享槽常量后，共享 README 与内部契约使用方清单由 3.2 同批更新；在 3.2 前 `node scripts/check-repo.mjs` 的共享使用方报错属预期承接，中间任务提交按仓库中间任务规则注明。
- 1.3 与 2.3 临时保留 `readButtonSwitches` / `registerClipAction` 旧出口，避免中间任务编译断裂；2.5 接管并删除旧出口及对应生命周期测试。
- 桌面端成功收尾仅由 `PromptHubClipAction` 执行；2.5 创建桌面剪藏引擎时传入 no-op `clearSelection` / `dismiss`，网页端延续既有 capture shares 收尾，不得双重清理。
- 2.4 的 fail-open 覆盖 `uiConversation` 缺失、`interactions` 缺失与 `register` 非函数三种情况；2.5 使用实际装配测试路径 `tests/index.spec.ts`，不要新建 `tests/client/index.spec.ts`。
- 3.1 真实宿主验证若当前环境不可运行，逐项标记待人工验证，不得伪称通过；键盘焦点与原生右键菜单行为按验证结果记录并在 3.2 同步已知限制。
- 1.2 评审发现：`src/client/components/settings/register.ts` 的 JSDoc 与 `settingsDescription` 仍为「单字段卡」口径，3.2 文档/文案收口时一并检查修正。

验证证据：task-back/validate-full.md ｜ RC=0 ｜ 失败清单=无

- 收尾记录：真实宿主验证项全部为待人工验证（见 `task-back/host-verification-result.md`）；`pnpm smoke` 因既有 dsh CLI/脚本路径环境失败，不能作为通过证据；`FEATURE_GO` 断言为 `MANUAL_VERIFY_REQUIRED`（见 `task-back/complete-assertion.md`）。
