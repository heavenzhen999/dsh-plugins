---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.md
---

# 6.1 限制文档、能力降级登记与版本 lockstep 收口

## 变更摘要

- `docs/limits/cost-panel.md`：就地改掉本 spec 负责的存储/重挂条目（原文 46–47 两条），无新旧两套口径。
  - 实例/路由唯一真源 = `cost_panel` 领域（版本 1、单表 `state`、键 `current`、记录字段 `configProviders` / `route`，字段缺失 ≠ 空数组）；写入经 zod 校验后异步落库，成功后立即可读，**不再重挂插件**、不重启调度器与路由注册；失败（未就绪 / 形状非法 / 后端失败）原样上抛 → `500 write-failed`，不覆盖旧数据；存量记录非法时 `open` 拒绝。
  - 仅「导入成功后清旧配置键」触发一次宿主重载（`configEditor.edit` 走 loader 收敛）；清键失败只告警、领域仍为唯一真源，下次启动或下一次成功写入后重试；该 `edit` 的持久化与回滚归宿主，本包不持配置副本。
  - 新增服务缺席条目：`ctx.get('storageDomain')` 缺失时读回落旧配置投影、写一律失败（`500 write-failed`），服务迟到可用后惰性打开并恢复读写。
  - 新增旧 `providers` 行只读 + 回退版本口径：旧行不迁移不退役；`configProviders` 字段缺失时旧行迁移仍生效，字段存在（含空数组）即停止生成；回退旧版本看不到领域数据（数据保留，重升级恢复），不回写旧键避免双源。
  - 原「client 删除后自动重读」条目保留，去掉指向已删除「未证实」条目的尾句。
  - 节标题改为 `## 实例化的已知限制（v0.8.0 起；v0.17.0 改为持久化领域）`（该节原有条目不变）。
  - 删除的过期表述：「实例增删改会触发插件重挂（每次写入都重挂）」「实例写入是否真的触发插件重挂载 = 仍未证实」「写后是否可见取决于重挂」。
- `packages/dsh-cost-panel/README.md`：`## 配置` 节改写为 `## 配置与存储`，与迁移后事实一致：领域是唯一真源、写入不重挂、失败 `500 write-failed`、服务缺席只读降级；插件配置只剩升级期旧键（`configProviders` / `route`，导入成功后清除，清键失败可重试）与 `providers.<id>` 旧行、`refreshMs`。原单表拆为两张：领域记录字段表（含新增 `route` 行）与插件配置键表（明细逐条保留，只改口径）；默认值来源补 `src/behaviors/storage-domain.ts` 的 schema。插件配置键表 `route` 行的默认单元格写明「键缺省 = schema 默认空路由（原始键缺失即不导入）」，与 `src/behaviors/config.ts` 的 `routeSchema.default(...)` 及本文件领域字段表「字段缺失 = 取默认路由」一致。
- `docs/standards/2-common-能力降级.md`：只改登记数据行、条款正文未动。
  - 新增 `cost-panel-storage-domain` 行：`ctx-get` / `packages/dsh-cost-panel/src/index.ts:191` / `tests/behaviors/storage-domain.spec.ts`（该文件 `:253` 已有紧贴用例的 `// degrade: cost-panel-storage-domain`）。
  - 更新 `cost-panel-config-editor` 行：代码位置 `src/index.ts:172` → `:210`（配置编辑读取口现只在迁移清键路径），覆盖用例 `config-write.spec.ts` → `tests/behaviors/storage-migration.spec.ts`（该文件 `:440` 已有 `// degrade: cost-panel-config-editor`）。
- 版本 lockstep：五处已一致为 `0.17.0`（未改动，仅核实）。

## 证据明细

修改文件（`git status --short`，共 3 个，均在边界内）：

```
 M docs/limits/cost-panel.md
 M docs/standards/2-common-能力降级.md
 M packages/dsh-cost-panel/README.md
```

验证命令与结果：

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））`；原唯一红点 `src/index.ts:191 R-2-CM-DEGRADE-2` 已消除 |
| `pnpm check:all`（日志 `task-back/impl-6.1.log`） | 0 | 9/9 通过：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 88 个测试文件、2004 例全绿 |
| `git diff --stat -- packages/dsh-plugin-shared` | 0 | 空输出（共享包未触碰） |

版本五处（均 `0.17.0`）：`packages/dsh-cost-panel/package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:27`、`README.md:3`、`docs/limits/cost-panel.md:3`。

过程说明：首轮 `pnpm check:all` 仅 `fmt:check` 红（`packages/dsh-cost-panel/README.md` 表格对齐），用 `pnpm exec oxfmt packages/dsh-cost-panel/README.md` 格式化后复跑转 9/9；无边界外红点。

评审第 1 轮整改（唯一一处）：`packages/dsh-cost-panel/README.md:198` 插件配置键表 `route` 行默认单元格由「无」改为「键缺省 = schema 默认空路由（原始键缺失即不导入）」，对齐 `src/behaviors/config.ts` 的 `routeSchema.default(...)`、领域字段表 `route` 行与本表下方默认值来源说明；未改表格结构、未新增段落，未顺带处理 `tests/behaviors/config-write.spec.ts:152` 与 `src/routes/shared/route-face.ts:63`（归 6.2）。整改后复跑：`pnpm check:all` RC=0（9/9，日志已重写为本次结果）、`node scripts/check-repo.mjs` RC=0、`git diff --stat -- packages/dsh-plugin-shared` 空输出。

## CONCERNS

- `packages/dsh-cost-panel/tests/behaviors/config-write.spec.ts:152` 仍带 `// degrade: cost-panel-config-editor` 标记，但该文件当前断言的是「写面只依赖 store」（标记语义已过期）。`check:repo` 只校验登记行登记的 spec 文件是否含标记，不扫描多余标记，故不影响 RC；按 6.1「不改测试文件」保留，建议 6.2 的残留清理一并处理（删标记或改指向）。
- `storage-migration.spec.ts` 无需补标记：`:440` 已有 `// degrade: cost-panel-config-editor`，本任务未改测试文件。
