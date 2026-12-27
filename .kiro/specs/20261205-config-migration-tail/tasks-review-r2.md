# 任务图评审 · R2（独立复评）

复评对象：`notes/tasks-draft.md`（373 行 / 35 票）＋ 本 worktree 实测读数。R1 十一项逐条核对：十项闭环，N3 部分闭环。

## 重点核查

- 覆盖：60 条验收标准剔除 12.1 通栏后的并集 missing=`[]`、extra=`[]`（35 票逐票 `_Requirements` 比对）——齐。
- 5.3 文件面：与 R1 证据逐条对上（git-worktree 2、open-design-mcp 1、figma-mcp 2、cost-panel 1、session-notification 3）；README:141 未纳入，见 R2。
- 8.1 / 8.2 / 11.1：计数只留 8.1（票面明写「只在本票」）、8.2 只做直接断言与三调用面结果、11.1 只判注入面渲染层级且 meta 归 6.x——已不重复。
- 复核 7.4 去 `(P)` + `_Depends: 7.2`、8.1 删 `_UI`、10.2 三处字面量、10.3/10.4 补点位、11.3 三步前置、12.1 未核过不得 GO：均与 R1 建议一致。

## 剩余项

### R1 5.3 的可观察完成按 `packages/**` 判，执行时必假
- 问题：5.3（:107）要求 `packages/**` 已删符号与旧子槽名 0 命中，但本票只清五包 src/tests；其余面要到 6.1/6.2（末两包 tests）与 10.1/10.2/10.4（包 README）之后才归零，5.3 执行时仍命中。
- 证据：ui-plus `tests/client/components/settings/register.spec.ts`、`tests/smoke.spec.ts`、`README.md`；prompt-hub tests 与 src；shared `README.md:41/84/119`；session-notification `README.md:141`。
- 改法：可观察改为「本票文件面清单内 0 命中 + 五包 `src/**`、`tests/**` 0 命中」；`packages/**` 全量判据留给 11.2。

### R2 已删符号的 README 残留无票承接
- 问题：10.2 只写「聚合面描述就地改写」（无零命中可观察），10.4 新增子句只判旧子槽名；`SettingsCardShell` 等符号在 README 的命中不在任何验收面，11.2 只会回填、本轮无法归零。
- 证据：shared `README.md:41`（能力表行）、`:84`（组件映射表）、`:119`（「三份共享组件」句）；session-notification `README.md:141`。
- 改法：10.2 与 10.4 各补一条可观察项「本包 README 与 limits 内已删符号（`SettingsCardShell` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_ITEM_SLOT`）零命中」。

### R3 需求 10.1 的「结构异常」在设计与票面都没有落点
- 问题：需求要求「无响应、超时、结构异常各分类」，design 与 8.2 只有成功 / 错误信封 / 网络异常 / 非 JSON 四项；实现只分「有 error 键」与「抛错」，合法 JSON 但缺字段会原样当快照下发，没有结构异常判据。
- 证据：`requirements.md:132`；`design.md:369`；`packages/dsh-figma-mcp/src/client/components/settings/card-api.ts:58-65`。
- 改法：8.2 增「结构异常」用例并写明判据（下发或 `null`）；若判 `null` 需实现加形状校验并回写 design，否则收窄需求 10.1 的枚举。

## 结论

NEEDS_FIXES：R1/R2 为局部改写（5.3 与 10.x 各一处），R3 需回需求/设计对齐后再定 8.2 的用例面。
