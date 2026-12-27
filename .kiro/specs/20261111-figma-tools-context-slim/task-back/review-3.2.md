---
VERDICT: APPROVED
TASK: 3.2
---

## 结论
APPROVED。独立复跑 `pnpm -C packages/dsh-figma-mcp test` RC=0（18 文件 / **443 用例**）、`typecheck` RC=0；`git diff` 仅三个测试文件（+84/−4），`src/**` 与 `tasks.md` 零改动、未提交；RED 证据 `red-3.2.log` 实存（RC=1，26 failed / 252 passed），与回执数字一致。

## 发现
1. 失败路径独立复核（变异探针，非采信回执）：临时把 `figma_edit` / `figma_read` / `figma_files.action` 文案改写，并在 `mapCall` 末尾加 `return { ok: true, calls: [] }`（旧名静默成功）→ 三 spec RC=1、15 失败，其中恰含 3.2 新增的全部 6 例（`tool-map.spec.ts` 四例 + `tool-registry.spec.ts:330` + `tool-registry.spec.ts:320` 连带），其余为文案改写的连带既有用例。探针用 `git checkout` 撤回后 `shasum -a 256` 与探针前逐字节相同（`2852577…2764`），`git status --porcelain` 仍仅三个 spec + 两个 task-back 文件，无残留。
2. 恒真式确已消除：`tool-registry.spec.ts:99` 的 `get` 改为「已注册的名字才查得到」，`:326` 以 `figma_read` 为正例对照，故 `:327` 的 `undefined` 不是替身空转；`tool-map.spec.ts:160` 原 `typeof … toBeDefined()` 恒真式已被 `:158-167` 的运行期断言替换（`ok` 不可为真，且落空或 `upstream-error`）。
3. 三条回归断言均逐字钉死：`:583` 未知 kind 整对象 `toEqual`（`errorCode` + 文案同时钉）；`:592` `figma_read` 同一闭集码 + 文案前缀 + 兜底文案；`:602` / `:611` 必填缺失整对象 `toEqual` 且 `not.toThrow()`。6.1 的 74/31/8 集合计数断言仍在（`tool-map.spec.ts:398/303/359`）。
4. [Suggestion] 旧名映射强度两处不一致：`tool-registry.spec.ts:330` 要求严格 `undefined`，`tool-map.spec.ts:166` 允许 `undefined` 或 `upstream-error`。当前生产行为下均绿；若将来改成显式拒绝，一处红一处绿。建议统一口径（不阻塞）。
5. [Suggestion] `behaviors/index.spec.ts:264` 的正例循环遍历 `h.definitions`，属自引用（注册全空时循环零次）；「注册恰 5 名」由同文件 `:243-245` 兄弟用例覆盖，故非恒真，若要自足可加 `expect(h.definitions).toHaveLength(5)`。
6. [边界] 只触及 `tests/**` 三个文件（常量真源 / 注册装配 / 宿主行为），与任务文本「测试同步」一致，WITHIN；无 `TBD/TODO/FIXME/HACK/XXX`、无密钥、无注释掉的断言与临时开关，`vi.mock` 仅既有 `behaviors` spec 原本就有。
