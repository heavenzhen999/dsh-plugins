---
STATUS: READY_FOR_REVIEW
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.log
---

## 变更摘要

- `src/shared/types.ts`：`ConfigProviderKind = PanelProviderId | 'opencode'`（由既有标识派生，六项齐全且不产生第二份 provider 清单）+ 运行时成员表 `CONFIG_PROVIDER_KINDS`；`ConfigProviderInstance`（`id`/`label`/`sourceProviderId`/`kind`/`credentialRef`/`thresholds`，阈值复用 `ProviderQuotaConfig`）；`Config` 加可选 `configProviders`。**未改** `PANEL_PROVIDERS` / `PROVIDER_KINDS` / `PROVIDER_LABELS`。
- `src/shared/config.ts`：`CONFIG_DEFAULTS.configProviders = []`、`DEFAULT_INSTANCE_LABEL = ''`；host 面 `Config` 加 `configProviders?`，`readConfigValues()` 逐元素浅拷贝投影（实例子树不标 volatile）。
- `src/behaviors/config.ts`：`instanceThresholdsSchema` + `instanceSchema`（四键必填 `id`/`sourceProviderId`/`kind`/`credentialRef`；`label` 默认空串、`thresholds` 默认 `DEFAULT_QUOTA_CONFIG`）；`Config.configProviders = z.array(instanceSchema).default(CONFIG_DEFAULTS.configProviders)`；`defaultConfig` 加 `configProviders: []`。枚举均由 `PANEL_PROVIDERS` / `CONFIG_PROVIDER_KINDS` 派生。
- **整改 1（build TS2742）**：给 `instanceThresholdsSchema` / `instanceSchema` 补显式 `: z` 注解（同文件 `providerRow(): z` 写法），使 d.ts 可命名推断类型；`Config` 本身仍**不加**注解。注释就地写明这条理由。
- **整改 2（fmt:check）**：`oxfmt` 仅格式化 `src/behaviors/config.ts` 与 `tests/behaviors/config.spec.ts` 两个文件，未触碰无关文件。
- 测试：`tests/shared/types.spec.ts` 追加 4 条、`tests/behaviors/config.spec.ts` 追加 C11 共 9 条；`tests/behaviors/scaffold.spec.ts` 的 schema 键集钉值随新增顶层键同步（原断言必然转红，属同步更新非行为改动）。
- 未做迁移（归 1.2 / 1.3）；未改 client / routes / tools / credentials / balance / harness-providers；未改 tasks.md，未提交。
- **整改后四条验收 RC 全 0**：TC_RC=0 / TEST_RC=0 / BUILD_RC=0 / FMT_RC=0。

## 证据明细

- `pnpm -C packages/dsh-cost-panel typecheck` → RC=0
- `pnpm -C packages/dsh-cost-panel test` → RC=0，30 文件 / 871 用例全过
- `pnpm -C packages/dsh-cost-panel build` → RC=0（tsc 声明产出 + tsdown；TS2742 已消）
- `pnpm fmt:check` → RC=0（All matched files use the correct format.）
- RED 阶段（实现前，src 三文件已 `git stash`）：目标两文件 9 失败 / 52 通过，RC=1
- GREEN 阶段（实现后同两文件）：61 通过，RC=0
- .log 路径：`task-back/impl-1.1.log`（按序记录 RED / GREEN / 两次中间失败 / 整改前两条失败 / 整改后四条验收）
