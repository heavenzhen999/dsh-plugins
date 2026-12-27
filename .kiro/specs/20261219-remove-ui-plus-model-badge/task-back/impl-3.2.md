---
STATUS: READY_FOR_REVIEW
TASK: 3.2 仓库文档收口与残留检索
RC: 1（`node scripts/check-repo.mjs shared docs limits`；失败 2 处 = 已裁决不入本任务的 R-PKG-31×2）；残留检索：非 tests/ 面零命中
EVIDENCE: task-back/impl-3.2.log；`rg` 六键检索六份改动文件零命中；`shared` 段 R-PKG-33(trimmedText) 已由红转绿
---

## 变更摘要

- `docs/projects/内部契约-ui-plus.md`：删整个第 2 节徽章契约（装配/展示/取值/复制，2.1–2.3）；第 1 节总控只留 `enabled`；原第 3/4 节重写为「2 配置内部契约」「3 源码与测试布局」（host schema 单键、字段表一项、读值口径按当前 `client/index.ts` 实测、历史键段只写 `enabled` 并声明旧键不参与读取/不阻断/不迁移/不改写；源码与测试目录条目删去徽章路径、替身只余 `ui-primitives.ts`）。定位行同步去掉徽章。
- `docs/projects/配置页整包配置槽契约.md`：`enabled` 说明去掉「模型徽章挂载」语义，只决定侧栏展开态样式修正。
- 根 `README.md` / `README.en.md`：`dsh-ui-plus` 一行改为纯样式修正插件（收紧侧栏垂直占用 + 脚部动作槽「一插件一排」，设置卡只有样式修正总开关）。
- `packages/dsh-plugin-shared/README.md` / `README.en.md`：`CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 消费文件列 `dsh-ui-plus/src/client/index.ts` → `tests/smoke.spec.ts`、计数 4 → 3；`trimmedText` 消费包列删 `dsh-ui-plus`、计数 5 → 4（余 `dsh-cost-panel`、`dsh-open-in-editor`）。两份 README 同改。
- 六份文件经 `oxfmt --write` 规整（表列对齐），未改共享包源码/测试、规则面、历史 spec 与 `docs/todo/**`。

## 证据明细

### 1. RED（改动前，已落盘 `impl-3.2.log` 首段）

`node scripts/check-repo.mjs shared` → `check:repo失败（3 处）`：

- `packages/dsh-plugin-shared/README.md: R-PKG-33: 导出「trimmedText」的使用方清单登记为「dsh-cost-panel、dsh-open-in-editor、dsh-ui-plus」，实际导入为「dsh-cost-panel、dsh-open-in-editor」`
- `R-PKG-31` 两条（figma-mcp 与 ui-plus 的 `src/host/behaviors/config.ts` 逐字镜像）——控制器已裁决不属本任务。

残留检索 RED：根 `README.md:15`、`README.en.md:15`、`docs/projects/配置页整包配置槽契约.md:32`、`docs/projects/内部契约-ui-plus.md`（定位行、§2 全节、§1 总控行、§3 schema/字段表/读值/历史键、§4 源码与测试条目共 10 行）命中。

### 2. 实际导入核实（决定清单列与计数）

```
rg -l 'CONVERSATION_SESSION_HEADER_ACTIONS_SLOT'（排除 shared/node_modules/lib/docs）
  packages/dsh-git-worktree/src/client/index.ts
  packages/dsh-git-worktree/tests/client/client-index.spec.ts
  packages/dsh-ui-plus/tests/smoke.spec.ts          ← 零注入反断言仍导入，故消费包集合仍含 dsh-ui-plus
rg -l 'trimmedText'（同上排除）
  packages/dsh-cost-panel/src/host/behaviors/amr-config.ts
  packages/dsh-cost-panel/src/host/behaviors/open-design.ts
  packages/dsh-open-in-editor/src/client/behaviors/session-path.ts
  packages/dsh-open-in-editor/src/shared/text.ts    ← ui-plus 已无任何导入
```

计数口径按本仓既有惯例（表列「等 N 处」= 含该 import 的消费文件数）；实测 `amr-config.ts`、`session-path.ts` 仅列两处 + 「等 N 处」的写法与其余行一致。

### 3. GREEN（改动后，已落盘 `impl-3.2.log`）

```
node scripts/check-repo.mjs shared docs limits   → RC=1，仅余 R-PKG-31×2（已知、控制器裁决）
  packages/dsh-figma-mcp/src/host/behaviors/config.ts: R-PKG-31: …
  packages/dsh-ui-plus/src/host/behaviors/config.ts:  R-PKG-31: …
（R-PKG-33 trimmedText 已消失；docs 段与 limits 段零失败）
node scripts/check-repo.mjs（全段，参考）        → 仍 2 处，同为 R-PKG-31×2，其余全段零失败
```

残留检索（六键：`modelBadge` / `model-badge` / `模型徽章` / `ModelBadge` / `显示模型徽章` / `model badge`，排除 `node_modules`、`.git`、`lib/`、`.kiro/specs/**`、`.kiro/steering/**`、`docs/todo/**`、`docs/standards/07-客户端运行时与界面.md` 的 1 处举例）：命中只剩 `packages/dsh-ui-plus/tests/**` 5 个文件 29 行，全部属 Implementation Notes 允许面——

- `tests/host/behaviors/config.spec.ts`：残留旧键兼容用例（三历史取值 / 任意非法值 / 不改写输入）。
- `tests/client/i18n/locales.spec.ts`：`modelBadge|badgeCopy` 键集守卫 + 文案禁词断言。
- `tests/client/settings/ui-plus-fields.spec.ts`：`FIELDS_CODE` 禁词守卫。
- `tests/client/settings/ui-plus-settings-card.spec.tsx`：「显示模型徽章」禁词断言。
- `tests/smoke.spec.ts`：`RETIRED_REGISTRATION_IDS = ['model-badge']` 未注册守卫与注释。

六份改动文件本身对该六键零命中（直接 `rg` 六文件无输出）。

### 4. 改动文件

```
README.md                                        | 22 +++---
README.en.md                                     | 22 +++---
docs/projects/内部契约-ui-plus.md                 | 46 +----（77 → 49 行）
docs/projects/配置页整包配置槽契约.md              |  2 +-
packages/dsh-plugin-shared/README.md             |  4 +-
packages/dsh-plugin-shared/README.en.md          |  4 +-
```

`oxfmt --check` 六文件：All matched files use the correct format。未创建任何 git 提交，未改 `tasks.md`。

### 5. CONCERNS（需评审注意）

1. **任务原文与 design.md 的「仅 `dsh-git-worktree`」与判据冲突**：`packages/dsh-ui-plus/tests/smoke.spec.ts` 仍值导入 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 做「零注入」反断言，`shareConsumerFiles()` 把各包 `tests/` 计入消费面，`R-PKG-33` 按「清单消费包列 == 实际 import 包集合」单向等集判定。若照原文删成仅 `dsh-git-worktree`，R-PKG-33 必红。按控制器裁决取「保留两包、只更新消费文件列与计数」。要真正只剩一个消费包，须改 `tests/smoke.spec.ts`（不在本任务边界：本任务只许改 6 份文档）。
2. **`trimmedText` 计数由 5 修正为 4**：既有登记为陈旧计数（实际 4 个消费文件），本次按实测收敛；表列「等 N 处」不参与门禁判定（`docs/standards/02-包与发布.md` R-PKG-33 说明位）。
3. **R-PKG-31×2 未处理**：figma-mcp 与 ui-plus 的 `src/host/behaviors/config.ts` 逐字镜像未登记，按控制器裁决不属本任务，未改规则面、未改 `config.ts` schema、未做任何规避。`node scripts/check-repo.mjs shared` 因此仍 RC=1。
4. **根 README 表对齐**：一句话变短后 oxfmt 重排了整张表（各行只是 padding 变化，内容未变），diff 行数因此大于实际语义改动。
5. 文档事实按当前源码核对（`src/client/index.ts:53-54` 的 apply 期一次快照读取、`src/host/behaviors/config.ts:10-12` 单键 schema、`src/client/settings/ui-plus-fields.ts` 单字段表），未沿用旧文档的 `readBadgeSwitches` / `status === 'ready'` 三态口径（该函数已随 2.x 删除）。
