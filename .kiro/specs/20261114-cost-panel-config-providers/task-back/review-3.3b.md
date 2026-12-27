---
VERDICT: REJECTED
TASK: 3.3
RC: 0
EVIDENCE: task-back/review-3.3b.log
---

## 结论摘要

1. **I1 已落实**：`instance-ops.ts` 的 `panelChannelOf` 现为纯成员判据（`instance-ops.ts:102-104`），`HARNESS_TO_PANEL` 的 import 与查询已删（`grep -rn HARNESS_TO_PANEL src/routes` 零命中），模块头「投影真源」类表述零命中，`opencode` 的不兼容挂自身理由（`instance-ops.ts:11-14`），并有正式用例 `instances.spec.ts:282`。
2. **I2 已落实且判别力真实**：三条用例改名为「…端点单次写、失败即报 500，无半写」并加 `store.writes` 长度断言（`instances.spec.ts:357` / `:555` / `:659`）；`config-write.ts:29-35` 写清回滚由宿主 `config-editor.edit` 保证并附 `index.ts:143-150`（行号与宿主源码实测一致）。**变异 C 自己复现成功**：单项面伪回滚 → `RC=1, 2 failed`，与实现者回执逐字一致；整改前的 `RC=0` 对照成立。
3. **I3 部分不实（唯一必需整改）**：`docs/limits/cost-panel.md:41` 三条影响面齐全，「client 侧 store 是否自动重读**未证实**」是诚实标注，值得肯定；但末句「确认由集成任务（实例管理端点的集成测试）接管」把未覆盖项指向 3.4，而 `tasks.md:61-65` 的 3.4 范围只有「状态视图出现新实例 / 只有目标实例变化 / 列表缩短 + 四类错误信封 + 失败分支断言错误码」，**不含重挂验证**——3.4 不会验证 scheduler 重启、路由重注册与 client 重读。这句话把已登记的缺口重新包装成闭环，属本轮 I1/I2 同一病根（自我确认式论证）。
4. **S1/S2 已落实**：`apply.spec.ts:11` 已写「四条 REST 路由按序注册」，与 `routes/index.ts:46-49` 的四条一致；`instance-collection.ts:30-31` 标「不可达保护」并写明不造用例的理由。
5. 变异 A 如实拆分两形态：纯跨域查表（`return HARNESS_TO_PANEL[kind]`）→ 5 failed，但转红机理是功能破损（连 `deepseek` 自身也判不兼容），不是「跨域」这条论证被针对性钉住；带恒等回落的等价形态 → 34 passed。**I1 的完成判据取代码事实而非该变异**：查表若仍在，import 不会消失。新增 `opencode` 用例对「放行 opencode」有判别力（变异 D → 1 failed），对「给 opencode 挂到别的通道」（变异 A3）无判别力，不影响本条结论。

## 证据明细

命令原始输出见 `task-back/review-3.3b.log`。

### 基线（还原态）

| 命令 | RC | 结果 |
| --- | --- | --- |
| `typecheck` | 0 | — |
| `test` | 0 | 40 files / 993 passed |
| `build` | 0 | — |

`git diff --stat HEAD -- packages/dsh-cost-panel/src` → `4 files changed, 147 insertions(+), 13 deletions(-)`（`instance-*` / `config-write` 为 untracked，与新文件状态一致）。

### 变异（每次改完原样还原）

| 变异 | 改法 | 结果 |
| --- | --- | --- |
| A | `panelChannelOf` → `HARNESS_TO_PANEL[kind]` | `RC=1, 5 failed`；首个断言 `expected 400 to be 200` |
| A2 | `HARNESS_TO_PANEL[kind] ?? (成员判据)`（上轮的等价语义） | `RC=0, 34 passed`（等价物本不该被拒，不作 I1 未落实的证据） |
| A3 | `kind === 'opencode' → 'opencode-go'` | `RC=0, 34 passed`（用例以 `deepseek` 为 source，捕捉不到） |
| D | `isCompatiblePair` 追加 `|| kind === 'opencode'` | `RC=1, 1 failed`（新增 `opencode` 用例转红） |
| B | 单/集合面 `persist` 失败后再写一遍（增删改三条全改） | `RC=1, 3 failed`（三条「单次写」用例全红） |
| C | 单项面失败后再写旧值（伪回滚） | `RC=1, 2 failed`（更新 / 删除两条转红，与实现者回执一致） |

### 还原证明

- `grep -rn MUTATION packages/dsh-cost-panel/src | wc -l` → `0`
- 三文件 md5 与开工备份逐字节相同：`instance-ops.ts` `03ffdc54…`、`instance-item.ts` `30ba2629…`、`instance-collection.ts` `87a670ed…`
- `git diff --stat HEAD -- packages/dsh-cost-panel/src` → `4 files changed, 147 insertions(+), 13 deletions(-)`，与基线一致
- `git status --porcelain -uall` → 与开工同一组 15 行（7 改 + 8 新），零残留

### 必需整改（1 条）

**I3 措辞**：`docs/limits/cost-panel.md:41` 末句「确认由集成任务（实例管理端点的集成测试）接管」不实。二选一：

- (a) 改为如实陈述——「3.4 的现有范围（`tasks.md:61-65`）不含重挂验证，本条登记为重挂路径的无测试缺口，不以 3.4 作为覆盖承诺」；或
- (b) 把「重挂后 scheduler 重启 / 路由重注册 / client 是否重读」补进 `tasks.md` 3.4 的验收项（改任务卡属规格修订，需控制器裁决，不应由实现者单方改）。

两条都只改文档，不触碰代码。其余整改项（I1/I2/S1/S2）本轮核实通过，无需返工。
