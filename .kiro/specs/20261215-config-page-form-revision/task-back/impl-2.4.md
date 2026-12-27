---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
EVIDENCE: task-back/impl-2.4.log
---

## 变更摘要

- `packages/dsh-plugin-shared/src/client/index.ts` 补齐本层新增公开类型：`SliderFieldSpec`（滑块字段具名类型）与 `SavePreparation` / `SavePreparer`（保存前准备入口）；既有 `ActionRowProps`（含 `split` 判别分支）、`ActionRowAction`、`ConfigFieldKind` / `ConfigFieldSpec` / `BundleConfigPageOptions` / `PluginConfigPageProps` 导出路径保持不变。
- 共享导出面测试补充类型签名校验：`SliderFieldSpec` 可赋给 `ConfigFieldSpec`、split `ActionRowProps` 可用、`prepareSave` 在 `BundleConfigPageOptions` 与 `PluginConfigPageProps` 上均为 `SavePreparer | undefined`；并校验动作行 / 字段行 / 配置页包装三个运行期入口可取出。
- 配置页包装测试补充 `prepareSave` 抛错路径：抛错跳过宿主保存（mutate 0 次）且可再次尝试，补齐 2.3 失败跳过分支断言。
- 2.1–2.3 既有断言复核：动作行 split 与默认 inline、滑块规格解析 / 范围输入 / 读数 / 复位 / 禁用、保存前准备成功 / 失败跳过 / 无入口回归均有对应用例；未改其它组件实现、其它包、`tasks.md`，未创建提交。

## 证据明细

- 最终 RC：typecheck RC=0；test RC=0（23 files / 330 tests passed）。
- RED 证据：`pnpm -C packages/dsh-plugin-shared typecheck` RC=2（`SliderFieldSpec` / `SavePreparation` / `SavePreparer` 从 `src/client/index.ts` 缺失）；当时运行期测试 23 files / 330 tests passed（类型导出缺失只在编译期可见）。RED 日志：`task-back/impl-2.4-red.log`。
- 测试命令：`pnpm -C packages/dsh-plugin-shared typecheck`、`pnpm -C packages/dsh-plugin-shared test`；失败条数 0。完整日志：`task-back/impl-2.4.log`。
- 改动文件：
  - `packages/dsh-plugin-shared/src/client/index.ts`
  - `packages/dsh-plugin-shared/tests/client/behaviors/plugins-config-slot.spec.ts`
  - `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx`
