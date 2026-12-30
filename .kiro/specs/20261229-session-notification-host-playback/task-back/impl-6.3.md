# 6.3 旧行为回归与测试迁移 — 实现报告

## 结论

`STATUS: READY_FOR_REVIEW`。旧客户端引擎/状态差分用例中仍有效的规则已迁入宿主判定测试；旧配置键、音量、三事件开关、试听/上传、语音缓存与自定义音频路径经既有用例复核后给出证据，未重复编写。生产代码零改动。

## 一、规则来源与覆盖对照

规则来源：`git show 428a63a^:packages/dsh-session-notification/tests/client/behaviors/engine.spec.ts`（566 行）与同目录 `status-frame.spec.ts`（221 行）。退场文件由 4.3（commit 428a63a）删除，本次不恢复旧实现。

| 旧用例 | 规则 | 现宿主覆盖 | 处置 |
| --- | --- | --- | --- |
| E1 首帧只基线 | 首帧运行/挂起都不发声 | `reminder-engine.spec.ts:407` | 已覆盖 |
| E2/E3 值不变不重发、完成边只响一次 | 同一段空闲一次完成提醒 | `:229`、`:263` | 已覆盖 |
| E4/E5 两轮 turn、跑→停→停→跑→停 | 新的运行-空闲段重新计时再响 | 新增 `:242` | 迁移 |
| E6 挂起即时/同键不重发/新键再发 | key 去重与替换 | `:600`、`:653` 段 | 已覆盖 |
| E7/E17/E18/E20 已播记忆窗口 | 撤下后同 key 重现静默、10 条环形淘汰 | 无 | 不迁移：design 的去重口径只覆盖「挂起期间同 key 重复上报」，不保存已处理键的记忆窗口；宿主 approval id / tool call id 不复用，retire 后同 key 只可能是新请求 |
| E8 kind 更替同 key 再发 | 同 key 换 kind 再响 | 无 | 不迁移：design 以 key 标识请求，同 key 即同一请求，kind 变化按同请求去重；宿主侧不存在该形态 |
| E9 plan-review 归一 | 归一后的 question 照常响 | 归一在 `signal-source.ts` | 不适用（不在引擎） |
| E10/E11 子代理、未知来源静默 | 非主会话来源不响 | `:419`、`:600` 段、新增 `:493` | 已覆盖 / 迁移补齐 |
| E12 开关关闭静默 | 该类别零输出、其余不受影响 | 输出门禁段（`:730` 起） | 已覆盖 |
| E13 派发形状只传 volume | 播放帧取当前音量 | `dispatcher.spec.ts:222`、`sounds.spec.ts:320` | 已覆盖（音量改由分派器读，引擎只出决定） |
| E14 停止幂等 | 重复 stop 不抛、挂起计时清空 | dispose 用例、`dispatcher.spec.ts:345` | 已覆盖 |
| E15 订阅失败上抛 | — | 引擎无订阅，订阅在 `signal-source.ts` | 不适用 |
| E16a/E16b 会话容量 2048 淘汰 | 内存上限淘汰 | 无 | 不迁移：旧实现的内存上限细节，design 未要求 |
| T1 多子代理逐个停、整树一声 | 整树完成只响一次 | 新增 `:431` | 迁移 |
| T2 最后停的是子代理由根发声 | 子代理停下即响 | 无 | 不迁移：与需求 2.2「只有子 Agent 自身运行态变化时保持静默」冲突（旧用例早于该规则），新引擎的 `armed` 门禁要求根自身跑过 |
| T3 子代理单独停而整树仍忙 | 整树忙边界零声 | 新增 `:454` | 迁移 |
| T4 根来源非主会话 | 非 main 树不响 | 新增 `:493` | 迁移 |
| T5/T7/T8/T10 帧缺席、根 id 漂移 | 帧差分语义 | 无 | 不适用：事件驱动引擎没有「行本帧缺席」形态 |
| T6 父从未出现自身为根 | main 即自身根 | `rootOf` 既有语义 | 不单列（与 origin=main 判据同源） |
| T9 父子成环 | 环收敛到同一根 | 无 | 不单列：数据自相矛盾，design 未定；`withinRoot` 有 visited 收敛兜底 |
| T11 两棵主会话树并行 | 各自停稳各一声 | 新增 `:467` | 迁移 |
| W1/W2 250ms / 1200ms | 稳定窗口两种口径 | `:161` 段 | 已覆盖 |
| W3 窗口内变忙取消 | 本段空闲不响、再停稳才响 | `:201` | 已覆盖 |
| W4 根行窗口期缺席 | 帧差分语义 | 无 | 不适用 |
| W5 停止清全部挂起计时 | dispose 清空 | dispose 用例 | 已覆盖 |
| P1/P2 挂起通道 | 挂起与整树忙闲无关 | `:470` 段 | 已覆盖 |
| （整树去重的补充形态） | 关闭等待时主会话先响、子 Agent 随后结束不补发 | 新增 `:290` | 迁移 |

## 二、本次新增用例（`tests/host/behaviors/reminder-engine.spec.ts`）

1. `:242` 两轮运行与空闲各提醒一次：第二段空闲重新计时（E4/E5）
2. `:290` 关闭等待时主会话空闲先提醒，子 Agent 随后结束不再补发
3. `:431` 多个子 Agent 逐个结束、主会话最后停下时整树只提醒一次（T1）
4. `:454` 主会话仍在运行时子 Agent 停下不提醒，整树转闲只提醒一次（T3）
5. `:467` 两棵主会话树各自转闲各提醒一次，互不吞掉（T11）
6. `:493` 来源不是主会话的会话树不产生完成提醒（T4）

新增局部助手 `sessionMeta(sessionId, running, origin, parentId)`；模块综述补一行说明含迁移用例。

## 三、不重复写的既有覆盖（证据）

- 旧配置四键兼容 + 旧样例加载后用默认新增项：`tests/host/behaviors/config.spec.ts:246`（旧值原样保留、五项策略取默认）、`tests/shared/config.spec.ts:58`（并入值面补齐新键）。
- 音量：`sounds.spec.ts:320`（volume → masterGain，越界收敛）、`:247`（0 不发声）、`settings.spec.tsx:387`（滑块 0–100、默认 80、只进草稿）。
- 三事件开关：`settings.spec.tsx:448`（三行各成 group、按已保存值显示、可拨动只进草稿）+ 引擎输出门禁段（开关关闭零输出）。
- 试听 / 上传：`settings.spec.tsx:490`（试听唯一入口只传音量）、`:551`（一步式上传）、`:918`（原有试听/上传未回归）；`sounds.spec.ts:534`（试听与实播同链）。
- 语音缓存：`sounds.spec.ts:463`（同 kind+lang 第二次命中缓存、不重复 fetch）、`:447`（缓存键按语言区分）。
- 自定义音频路径：`sounds.spec.ts:291`（上传优先）、`:262`（槽缺失回内置语音）、`custom-audio.spec.ts` C1/C7（往返、mp3 与 2MB 判据）。
- 首帧基线：`reminder-engine.spec.ts:407`。

## 四、TDD / RED 证据

迁移用例写完后首次运行即绿（被守护规则由 6.1/6.2 的引擎实现已在位，属回归守护而非新功能）。为证明断言确实咬住行为，做两次定点变异，每次跑完立即复原：

- 变异 1：`applyRootActivity` 的运行边去掉 `state.armed = true` → `:242` 失败 `AssertionError: expected [ {…} ] to have a length of 2 but got 1`，`1 failed | 62 passed`。
- 变异 2：根转闲不再开稳定窗口（`if (wasRunning && state.armed)` 恒假）→ `35 failed | 28 passed`，含新增 `:290`、`:454` 等。
- 复原后 `git diff --stat -- packages/dsh-session-notification/src` 无输出，spec 63 passed。

## 五、验证

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-session-notification test` | RC=0；24 个文件 / 451 条全绿（日志 `task-back/impl-6.3.log`） |
| `pnpm -C packages/dsh-session-notification typecheck` | RC=0（`tsc --noEmit` 无输出） |
| `node scripts/check/r-test/index.mjs` | RC=0；`check:test 通过（扫描 5 项）` |

## 六、关注点

- 未迁移项均已在上表注明理由；其中 T2 与 E8 属「与现行需求/设计冲突的旧规则」，不是回归。
- 工作区里 `.kiro/specs/.../tasks.md` 的改动（补 6.4 票面）不是本任务所为，我未触碰该文件；`.research/` 未跟踪目录同理留给 6.4。
- 6.4 范围（README、shared 收口、静态门禁红）未处理。
