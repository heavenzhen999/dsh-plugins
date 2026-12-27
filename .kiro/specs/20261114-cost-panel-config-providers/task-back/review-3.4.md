---
VERDICT: APPROVED
TASK: 3.4
RC: 0
EVIDENCE: task-back/review-3.4.log
---

## 结论摘要

- 边界干净：`git diff --stat HEAD` 为空（无跟踪文件改动），`git status --porcelain -uall` 仅新增 `tests/routes/instances-integration.spec.ts` 与 `impl-3.4.md`；`tasks.md` 3.4 仍为 `- [ ]`。
- 五条门禁自跑全 RC=0：typecheck / test（41 files、1002 passed，本文件 9 例）/ build / `pnpm lint` / `oxfmt --check` + `check:repo`。
- 确为集成而非 3.3 重写：变异 G2（`/state` 冻结实例集合）下本文件 3 例转红、`instances.spec.ts` 34 例全绿——判别力落在 `/state` 组装点，3.3 覆盖不到。
- 两次指定变异自复现成功：A（创建回显旧状态）→ 创建联动例红；B（删除删错实例）→ 删除联动例红；均 `git checkout --` 还原，零残留（spec 文件 md5 前后一致）。
- 五类失败各断言具体 code 字符串：`incompatible-kind`、`instance-not-found`（更新/删除各一次）、`immutable-field`（`sourceProviderId` / `kind` 各一次）、`write-failed`（创建/删除）。
- 「`/state` 未动」非恒真：变异 E2（失败前先落半份）打红 `writes.length===0`；变异 F（替身回滚失败）打红逐字节比对。
- 删空例（:424）走 `[]` 写入路径且抓得住闸门重开：变异 C（写面 unset 键）→ 该例红，收到 `legacy-deepseek`。
- 三条 Suggestion 不阻塞（见证据明细 S1–S3）。

## 证据明细

### 自跑门禁

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 无输出错误 |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 41 files / 1002 passed |
| 单文件 `vitest run tests/routes/instances-integration.spec.ts` | 0 | 1 file / 9 passed |
| `pnpm -C packages/dsh-cost-panel build` | 0 | — |
| `pnpm lint` / `oxfmt --check packages scripts` / `check-repo.mjs` | 0 | 0 warnings；591 files 格式合规 |

### 变异清单（改完即 `git checkout --` 还原）

| 变异 | 手法 | 结果 |
| --- | --- | --- |
| A（指定） | `instance-collection.ts` 落盘后回 `next.slice(0,-1)` | `MUT_A_RC=1`，创建联动例红（`expected [Array(1)] to have a length of 2`） |
| B（指定） | `instance-item.ts` 删除改 `current.slice(1)`（删第一个而非目标） | `MUT_B_RC=1`，删除联动例红 |
| C | `config-write.ts` 删空时 `delete nextRaw['configProviders']` | 红：`expected [ { id: 'legacy-deepseek', … } ] to deeply equal []` |
| D | 写面落盘后再抛错（模拟半写） | 4 例联动红（`expected 500 to be 200`） |
| E2 | 创建校验失败前先写一条伪实例 | 红：`incompatible-kind` 例的 `writes` 长度 1 ≠ 0 |
| F | 替身回滚失败（先落盘再抛） | 红：`write-failed` 例的 `/state` 逐字节比对失配 |
| G2 | `/state` 首次读后冻结集合 | 本文件 3 例红；**同一变异下 `instances.spec.ts` 34 例全绿** |
| H | 替身落盘但不回灌配置引用 | 4 例联动红 |
| I | `applyPatch` 悄悄改写 `kind` | 本文件 9 例**全绿**，仅 3.3 单测 2 例红（见 S2） |

还原后：`git diff --stat HEAD -- packages/dsh-cost-panel/src` 空；`git status --porcelain -uall` 仅两条 untracked（新 spec + impl 回执）；spec md5 `fbcfa0ef…202d` 改动前后一致。

### 逐条对照评审重点

1. **集成 vs 3.3**：创建例断言「响应回声新实例 + 非目标实例逐字节不变 + 随后 `/state` 与响应体 `JSON.stringify` 逐字节相等」；更新/删除同构。变异 G2 是决定性证据（新文件红、3.3 绿）。
2. **五类失败 vs 具体码**：均用 `errorCode()` 解信封取 `error.code` 精确比对字符串，不是 `ok===false` 或仅状态码；`instance-not-found` 与 `immutable-field` 的两条分支各覆盖一次。
3. **失败路径「未动」的判别力**：靠 `writes.length===0`（变异 E2 打红）+ `/state` 与失败前快照逐字节比对（变异 F 打红），两者都不是恒真。写失败例不主张回滚本身（回滚真源在宿主），符合 `config-write.ts` 模块头的边界声明。
4. **两次指定变异**：已独立复现并还原（见上表 A/B）。
5. **删空例**：断言顺序为「`/state.instances` 深等于 `[]`」→「写面载荷 `Array.isArray===true` 且 `===[]`」；变异 C 证明它能抓到「整键 unset → 闸门重开」。只读一次 `/state` 在投影无状态的前提下等效，见 S1。
6. **边界**：只新增一个测试文件；`src/**`、既有测试、`tasks.md` 均零改动。

### 发现（均 Suggestion，不阻塞）

- **S1**：`instances-integration.spec.ts:433-438` 删空例只读一次 `/state`。变异 C 表明单次读取已能抓到闸门重开，但显式再读一次并比对两次结果，能把「第二次读仍 0 条」写成用例断言，成本一行。建议补。
- **S2**：`instances-integration.spec.ts:380-396` 更新例对目标实例用 `toMatchObject`，未断言 `sourceProviderId` / `kind` 更新后不变。变异 I 证实本文件对此无判别力（该缺口由 3.3 单测兜住）。建议补两行断言，避免「集成文件看起来覆盖了不可变字段」的错觉。
- **S3**：`instances-integration.spec.ts:393` 对字符串再 `JSON.stringify` 比对（`text(after.instances?.[0]?.id)`）属冗余写法，与同文件其它字节比对的语义层级不一致；可直接 `toBe`。

### 宿主持久化替身的边界（接受）

`configEditor.edit` 替身只复刻「`change(current)` 产出 → 落键/落值 → 插件读到新值」与「抛错 → 配置原样」两半；重挂、原子写、`reconcileProfilePatches` 回写均不模拟，文件头与回执均明确声明不主张。这条与本任务票面的范围外声明一致，不构成越界主张。
