---
STATUS: DONE
VERDICT: APPROVED
TASK: 2.7 open-design 状态段渲染色载体
RC: 0
EVIDENCE: task-back/review-2.7.md
---

## 1. 机械读数

| 项 | 命令 / 判据 | 读数 | 判定 |
| --- | --- | --- | --- |
| 单包测试 | `pnpm -C packages/dsh-open-design-mcp test` | RC=0，21 files / 264 tests 全绿（与基线同数；变异复原后复跑同一读数） | PASS |
| 类型检查 | `pnpm -C packages/dsh-open-design-mcp typecheck` | RC=0 | PASS |
| lint | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-open-design-mcp` | RC=0，0 problem | PASS |
| 占位标记 | `TBD\|TODO\|FIXME\|HACK\|XXX`（src + tests） | 0 命中 | CLEAN |
| 聚焦标记 | `.only\|.skip\|it.todo\|describe.todo\|test.todo`（src + tests） | 0 命中 | CLEAN |
| 密钥形态 | `sk-…` / `-----BEGIN` / password 赋值（src + tests） | 0 命中 | CLEAN |
| RED 证据 | `logs/impl-2.7-red.log` | `3 failed / 14 failed tests`，失败项全为 2.7 面（6 渲染 + 4 归并档位 + 2 说明句 + 2 CSS） | VERIFIED |
| 边界 | 本票文件面 | 仅 `packages/dsh-open-design-mcp/**`；`docs/**`、`shared/**` 无本票改动 | WITHIN |

## 2. 判据 → 实现位 → 用例

| 判据 | 实现位 | 用例（实跑全绿） |
| --- | --- | --- |
| 9.5 每个渲染分支归四档 | `card-model.ts:91-141`：`BadgeTone` 五名闭集、`StatusTier` 四档、`TIER_OF_TONE` 穷尽 Record、`tierOf` 唯一读法；`badgeOf` 五 case（idle 按 `hasConfig` 分两支）覆盖六形态 | `status-tone.spec.ts` 4 条（归并表 / 只归出四档 / 四档载体 / 每分支归档）；变异 M4/M6 |
| 9.6 徽章 = 宿主 `Tag`、状态点 = 宿主 `StateDot`，同档同色 | `open-design-mcp-settings-card.tsx:327-329`：`<Tag tone={TAG_TONE_OF_TIER[tier]}>` + `<StateDot state={DOT_STATE_OF_TIER[tier]}>`；`module.css` 已无 `.badge`/`.dot`/`data-tone` 色规则 | `settings-card.spec.tsx` 2.7 组 6 条（每形态一条，断言 `data-tier` / `Tag.data-tone` / `StateDot.data-state` 三处同列）；`probe-result-css.spec.ts` 2 条 |
| 9.7 徽章取状态句首个分句 | 字典双键、`badgeOf` 直接取徽章键（未新增/未改写徽章键）；卡内只渲染徽章文本 | `status-tone.spec.ts` 2 条 + 渲染 1 条（分隔符禁入、非空、说明在右） |
| 9.7 说明句给出下一步动作 | `summaryOf:208-222` 逐支取词；`connecting`/`connected` 补 `statusConnectingHint`/`statusConnectedHint`，缺命令时不再落到「未配置」 | `status-tone.spec.ts` 2 条（逐支动作词 + 回退不落 statusIdle）；变异 M5/M7 |
| 11.1 文案取字典（zh/en 双写） | `i18n/index.ts:151,158,160 / 230,237,239` 三条取值双侧同步；键集未变（`satisfies Record<KEY,string>` 锁住） | `i18n/locales.spec.ts` 全绿；`settings-card.spec.tsx` 换字典用例 |

宿主契约已核：`@deepseek-ai/dsh-client-ui-primitives` 的 `TagTone` 含 `neutral/success/warning/danger`、`StateDotState` 含 `idle/done/warning/error`，运行期实现确实输出 `data-tone` / `data-state` / `aria-hidden`（lib/index.js:3059-3092、3290-3293）；测试替身只镜像这三处（`tests/stubs/ui-primitives.ts:420-461`）。

## 3. 五支 → 四档核对

| 渲染形态 | 内部命名 | 四档 | `Tag` tone | `StateDot` state | 需求 9.5 归类 |
| --- | --- | --- | --- | --- | --- |
| idle + 从未配置 | `idle` | 灰 | `neutral` | `idle` | 未配置 → 灰 ✓ |
| idle + 已配置停用 | `off` | 灰 | `neutral` | `idle` | 已停用 → 灰 ✓ |
| unparsed ×4 原因 | `warn` | 黄 | `warning` | `warning` | 用户可自修故障 → 黄 ✓（非「读数未知」） |
| connecting | `idle`（复用） | 灰 | `neutral` | `idle` | 连接中 → 灰，不取绿 ✓ |
| connected | `ok` | 绿 | `success` | `done` | 能用 → 绿 ✓ |
| failed | `fail` | 红 | `danger` | `error` | 需先动环境 → 红 ✓ |

- 六形态恰好覆盖四档：灰 3、绿 1、黄 1、红 1；不存在第五档。
- 「读数未知」没有独立渲染分支：状态联合是五态闭集，回拉失败保留上一份快照（`refreshStatus` 的 catch），首帧未回拉即「未配置」灰——不会被染成彩档。
- unparsed 判黄与条款一致：`R-2-CL-CFG-20` 分档判据「改本页配置可取黄」+ 上一 spec SC-02 核对要点⑤「配置无法解析时状态取黄档」；design「状态档位」亦写 `warn` 取黄。
- 连接中取灰（非绿）、内部名复用 `idle` 与 HEAD 既有读法一致；状态点取静态中性灰 `idle` 而非 `ongoing`，与设计稿静态 `.dot` 相符，9.5 只看档位色，不构成偏离。

## 4. 变异自证（只在本包内改，`cp` 回 + md5 比对一致）

| # | 变异 | 读数 | 判别力 |
| --- | --- | --- | --- |
| M1 | `badgeOf` connecting 的 tone `idle`→`ok` | 2 red（渲染 connecting 列 / 分支归档） | 真：连接中取绿会被抓 |
| M2 | `TAG_TONE_OF_TIER.yellow` `warning`→`success`（黄改绿） | 2 red（渲染 unparsed 列 `data-tone` / 四档表 `toEqual`） | 真：不是只断言 `data-tier` |
| M3 | `DOT_STATE_OF_TIER.red` `error`→`idle`（红点改灰） | 2 red（渲染 failed 列 `data-state` / 四档表） | 真：状态点有独立绑定 |
| M4 | `badgeOf` unparsed 塞未映射 tone `'unknown' as BadgeTone` | 2 red（渲染列 + 「无档可归」用例） | 真：未映射 tone 不能静默出第五色 |
| M5 | `connecting` 缺命令回退改回 `statusIdle` | 2 red（动作 / 回退不落未配置） | 真 |
| M6 | `RegistrationState` 加未归类 `'mystery'` | tsc RC=2，TS2366 精确指向 `badgeOf`(:181) 与 `summaryOf`(:208) | 真：新增状态不归类在编译期被拦，运行期无无档分支 |
| M7 | 删 `statusDisabledHint` 的动作（字典值改回「不再出现在工具列表里」） | 1 red（动作断言独立于字典等值） | 真 |

复原后最终复跑：全包 264 全绿、typecheck RC=0。`status-tone.spec.ts:223`「首个分句」用例在 RED 期即通过（同分隔符用例），断言按 `${badge}：${summary}` 自造句子、恒真——见第 6 节建议。

## 5. 边界与越界审计

- 2.7 语义增量（tier 表 / `tierOf` / `summaryOf` 回退 / 宿主 `Tag` `StateDot` / 删 CSS / 三条字典值）全部在包内；设计稿「状态档位」段与 HEAD 逐字相同，`tasks.md` 无 2.7 内容，`docs/**` 与 `shared/**` 无本票改动。
- 四个测试夹具补 `field` 一行：共享 1.7 的必填契约（`ConfigCardState.field`）导致的本包适配，与 2.11 顺带项重叠但同属包内、无语义扩展。
- worktree 是多任务并行累积，`git status` 里他包的 `M` 无法按票归属；本评审只按内容面判归属，未据此认定越界。

## 6. 必修项

**阻断：无。**

**承接（控制器 / 后续票）**

1. 规则面收口登记（`docs/**` 不在本票边界，实现者正确未改；其 CONCERN ① 只报了一处，实为三处）：`R-2-CL-CFG-20` 立据核查（2-client-配置页形态.md:258）仍引用已删的 `.badge`/`.dot` 行号与色值规则；`R-2-CL-CFG-21` 派生约束（:266）仍写「说明句取 `status.command ?? t(KEY.statusIdle)`」；`R-2-CL-CFG-22` 立据核查（:284）仍把 `statusDisabledHint` 旧值当反例，并称 `statusConnectingHint`/`statusConnectedHint`「在 src 面零渲染，不在判面」。
2. 2.11 去重：本包四夹具的 `field` 成员已由 2.7 补齐，2.11 的对应项记已完成，不要二次添加。
3. SC-02 人工核对（特性收尾）确认两点：状态点现为 `Tag` 的兄弟节点（设计稿把 `.dot` 嵌在 `.badge` 内）；灰档在宿主里的实际观感（`Tag neutral` + `StateDot idle`）。

**非阻断建议**

- `status-tone.spec.ts:223` 的「首个分句」用例是自造句子的恒真断言，建议改名为「徽章键不含分隔符」，或按真实源句切分核对（若可得）。行为本身合 `R-2-CL-CFG-21` 的双键口径。
- CONCERN ②（命令分支）：`R-2-CL-CFG-22` 明写命令即执行形态、豁免动作判定；缺命令回退已补动作键。9.7 在条款真源下成立，实现不需改；若要自然语言动作属规则面改动。
- CONCERN ④（`ongoing`）：`idle` 静态灰点与 9.5/CFG-20 及设计稿一致，本条关闭。
- FYI：2.6 回执称 typecheck RC=0，而 2.7 开工时四个夹具因 1.7 的 `field` 必填报 7 条错，两处证据的时序不可追溯；当前 tsc RC=0，不影响本票判定。
