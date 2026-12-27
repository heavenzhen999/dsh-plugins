---
VERDICT: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/review-4.1b.log
---

## 结论摘要

1. **F1 已真修**：`store.spec.ts:546` 用 `dirname(fileURLToPath(import.meta.url))` + `resolve` 锚定 `src/client/behaviors/store.ts`；两个 cwd 均绿（仓库根 `ROOT_RC=0` 25 例；包目录 `PKG_CWD_RC=0` 25 例）。全文无 `try/catch`、无 `existsSync` 早退，失败面靠 `readFileSync` 直接抛 + `expect(start).toBeGreaterThanOrEqual(0)`，是硬断言不是软化写法。注释写明了不用 `new URL(相对路径, import.meta.url)` 的 jsdom/vite 理由。
2. **F2 已改名**：`src` + `tests` 面 `deleteInstance` 零命中；仓库代码面亦零命中（其余命中全在 task-back 历史回执里引用旧名，属既有存档不回改）。接口声明 `api.ts:122`、实现 `api.ts:421`、`store.spec.ts:57` 三处一致为 `removeInstance`，与 `design.md:141` 追溯表对齐；无旧名别名。
3. **非阻塞 1 成立**：`isQuotaThresholds` 对 `THRESHOLD_KEYS` 三键逐键做 `typeof === 'number' && Number.isFinite` 校验，`isInstanceStateView` 已接入；`store.spec.ts:337` 新用例构造缺键（`withoutThresholds`）、缺两窗口、`NaN`、字符串 `'10'` 四种坏行，断言只剩 `inst-ok`，有判别力。
4. **非阻塞 2 成立**：`store.ts:16-18` 头部注释写明写面不在本模块落 state、由需求 7.2「一次刷新内反映增删」承接、落点属后续设置卡与一致性任务（10.x）；`store.ts` 内除该注释外无 `createInstance`/`updateInstance`/`removeInstance` 调用，未新增写后回填入口，未越界到 7.2。
5. **变异实测**：删掉 `isInstanceStateView` 内的 `isQuotaThresholds(row.thresholds)` → `MUT_RC=1`，恰好 1 红（`normalizeStateView: 实例行缺 thresholds / 阈值非有限数 → 丢弃（不补默认值）`），其余 24 例仍绿，证明判别力来自该用例本身。
6. **还原干净**：`api.ts` 变异前后 `md5` 一致（`MD5_SAME=yes`），`isQuotaThresholds(row.thresholds)` 计数回到 1；`git status --porcelain -uall` 仅剩本任务既有产物 6 条（4 个改动文件 + 2 个 task-back 新文件），无变异残留。
7. 本轮只复验四点，上轮已判成立的部分未重验；TC / TEST(1014) / ROOT 全 RC=0。
8. 无新增 Critical / Important；4.1 可接受。

## 证据明细

**两 cwd 结果**

```
TC_RC=0
TEST_RC=0            Test Files 41 passed, Tests 1014 passed
ROOT_RC=0            （仓库根：node_modules/.bin/vitest run --root packages/dsh-cost-panel tests/client/behaviors/store.spec.ts）
                     Test Files 1 passed, Tests 25 passed
PKG_CWD_RC=0         （包目录：cd packages/dsh-cost-panel && ../../node_modules/.bin/vitest run tests/client/behaviors/store.spec.ts --maxWorkers=1）
                     Test Files 1 passed, Tests 25 passed
```

**变异结果**

```
删 api.ts 中 "    isQuotaThresholds(row.thresholds) &&\n"（唯一命中，assert 前置校验）
MUT_RC=1
× normalizeStateView: 实例行缺 thresholds / 阈值非有限数 → 丢弃（不补默认值） 4ms
FAIL tests/client/behaviors/store.spec.ts > 04 · v0.2.0 数据桥：/state 归一化与降级 > …
Tests  1 failed | 24 passed (25)
```

**还原证明**

```
md5 before/after: 一致（MD5_SAME=yes）
grep -c 'isQuotaThresholds(row.thresholds)' → 1
git diff --stat HEAD -- packages/dsh-cost-panel/src
 .../dsh-cost-panel/src/client/behaviors/api.ts     | 90 +++++++++++++++++++++-
 .../dsh-cost-panel/src/client/behaviors/store.ts   | 17 +++-
 2 files changed, 103 insertions(+), 4 deletions(-)
git status --porcelain -uall
 M packages/dsh-cost-panel/src/client/behaviors/api.ts
 M packages/dsh-cost-panel/src/client/behaviors/store.ts
 M packages/dsh-cost-panel/tests/client/behaviors/api.spec.ts
 M packages/dsh-cost-panel/tests/client/behaviors/store.spec.ts
?? .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-4.1.md
?? .kiro/specs/20261114-cost-panel-config-providers/task-back/review-4.1.md
```

上述 6 条均为任务 4.1 自身的未提交产物（4 个改动文件 + 本任务两份回执），非本次变异引入。

**F1 源码位置**：`tests/client/behaviors/store.spec.ts:540-554`，路径锚点 `:546-547`。

**F2 位置**：`api.ts:122`（接口声明）/ `api.ts:421`（实现）/ `store.spec.ts:57`（桩）/ `api.spec.ts:252,294`（用例名）；`design.md:141` 点名 `api.removeInstance`。

**非阻塞 1**：`api.ts:196-199`（`isQuotaThresholds`）、`api.ts:217`（接入点）、`store.spec.ts:337-360`（新用例）。

**非阻塞 2**：`store.ts:16-18`（头部注释）。
