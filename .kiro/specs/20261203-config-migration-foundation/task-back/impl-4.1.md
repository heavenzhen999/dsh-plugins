# 任务 4.1 实现回执 · 成本面板配置页与运行期断言

- 任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 4.1 节（_Requirements: 3.1, 7.3, 7.5, 10.2, 12.1_；_Depends: 2.1–2.4_）
- 工作目录：`.dsh/worktree/worktree/auto-2f21200b`
- 状态：完成（未提交、未推送）

## 1. 结论

四组断言全部有落点，且**每组的判据都在渲染树上取读数**（不是数调用次数的空转断言）。四处承接：

| 任务要求的这组 | 本包/共享面的落点 |
| --- | --- |
| 停用态快照非空、字段取值等于已保存值、非启用字段可编辑 | 共享面 `plugin-config-page.spec.tsx:300`（启用字段为假仍按已保存取值成页）、`:317`（**停用态 `writable` 仍为真**：非启用字段不被锁成只读）、`:543`（不可用分支仍可编辑）；本包 `settings.spec.tsx:1238`（G2d 停用态：已保存 `refreshMs=900_000` 与默认 300_000 刻意不同，读数证明读的是已保存值而非默认值，且控件未禁用）、`:1188`（G2 不可用回退成页） |
| 行关且启用字段为真时的禁用与就地提示（桩喂「行关」） | 见 §3 CONCERNS 1：本包配置项里**没有启用字段**（`config-fields.ts` 只有 `refreshMs`），该形态在本包无承载对象；组件级断言落在 `dsh-open-design-mcp` 的 `parameters-section.spec.tsx:319–363` 与共享面 `settings-field-row.spec.tsx:383`（行级 `disabled` 同时作用到控件与复位键） |
| 两处弹窗均由宿主弹窗组件承载、且不在配置条目子树内 | 实例详情：`tests/client/components/panels/instance-dialog.spec.tsx:664`（M1 `aria-modal` + portal 到 `body` + className 透传）、`:677`（M2 在 `[data-plugin-config]` 里渲染时仍门户到条目之外）、`:697`（M3 Esc 单次关闭）、`:708`（M4 遮罩点击只关一次）；新增实例：`tests/client/components/settings/add-provider-dialog.spec.tsx:723`（M1 宿主弹窗节点、自绘遮罩根 `[data-add-dialog]` 退场）、`:734`（M2 挂在 `[data-plugin-config]` 里仍门户到条目之外）、`:748`（M3 Esc 单次关闭）、`:755`（M4 点卡片内部不关） |
| 凭据字段默认遮蔽并可切换 | 本包**没有凭据输入面**（`docs/limits/cost-panel.md` 明写设置卡不提供凭据输入）；该能力在共享字段行里判：`settings-field-row.spec.tsx:707`（`apiKey` 只靠字段名也遮蔽并可切换）、`:684`（已保存值与草稿文本任一侧命中都遮蔽）、`:781`（只读项遮蔽且切换不触发 `onEdit`） |

## 2. 读数

- `pnpm -C packages/dsh-cost-panel test` → `Test Files 81 passed (81)`、`Tests 2040 passed (2040)`
- `pnpm -C packages/dsh-plugin-shared test` → `Test Files 23 passed (23)`、`Tests 323 passed (323)`
- `pnpm -C packages/dsh-cost-panel typecheck` → 退出码 0

## 3. CONCERNS

1. **行关形态在本包无承载对象**：成本面板的配置项只有刷新频率（无启用开关），「行关且启用字段为真」这一条无法在本包落成组件级断言。处置：判据落在 open-design 与共享面（见 §1 表第二行），本包这一半在 4.5 的差异登记里记「无承载对象」，不虚构一条假用例。
2. **两处弹窗的「宿主承载」判据依赖替身**：`@deepseek-ai/dsh-client-ui-primitives` 的弹窗在测试里由 `tests/stubs/ui-primitives.ts` 承接，M1/M2 读的是替身落下的 `aria-modal` / portal 位置；真机形态由 4.5 的人工对照兜。
3. **凭据面判据在共享包**：4.1 的这条要求在本包里只能以「无凭据输入面」的方式满足（零 `type="password"` 控件），遮蔽能力由共享字段行的 spec 咬住，不重复造一份。
