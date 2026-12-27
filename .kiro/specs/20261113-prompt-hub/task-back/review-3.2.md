---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.md
---

# 票 3.2 评审 · 词库四个端点

- 评审协议：`~/.agents/skills/kiro-review/SKILL.md`（机械检查 1–6、判断检查 7–12、严重级别、输出格式）
- 覆盖层：`kiro-heaven-custom`（规格整读口径、证据不重复跑全量）
- 工作区：`.../worktree/auto-a0091012`（未碰主仓）
- **结论：APPROVED**（第一轮 REJECTED 的唯一 Important 已整改，第 2 轮独立复验通过；其余 Suggestion/FYI 维持原判）

## 一、复评（第 2 轮）· 独立核实

复核时刻 2026-11-13 22:11–22:13。只跑定向最小集，不重复全量（`impl-3.2.log` 已含 7 files/114 全量）。

### 重点 1：`fmt:check` 是否真的整仓绿 → **是**

```text
$ pnpm exec oxfmt --check packages scripts        # 在工作区根执行
Checking formatting...
All matched files use the correct format.
Finished in 23ms on 597 files using 12 threads.
FMT_RC=0
```

与第一轮同一判据、同一范围（597 文件），本轮 RC=0；上一轮唯一命中 `packages/dsh-prompt-hub/tests/routes/prompts.spec.ts` 已消失。另跑定向 `pnpm exec oxlint --config ../../.oxlintrc.json --deny-warnings src/routes tests/routes/prompts.spec.ts` → **LINT_RC=0**。

### 重点 2：重写后的 log 是否满足证据纪律 → **是（含两处轻微瑕疵，不阻塞）**

`task-back/impl-3.2.log`（28 行）：

| 命令回显 | RC | 与源改动时序 |
|---|---|---|
| `$ pnpm -C packages/dsh-prompt-hub test` | `RC=0`（7 files / 114 tests，`Start at 22:10:43`） | 晚于末次源改动 |
| `$ pnpm check:repo` | `RC=0`（18 段 / 10 包） | 同上 |
| `$ pnpm exec tsc -b packages/dsh-prompt-hub` | `RC=0`（无输出） | 同上 |
| `$ pnpm exec oxfmt --check packages scripts` | `RC=0`（597 文件） | 同上 |

- **一条 `RC=` 对一条命令回显**：4 对 4，不再有第一轮那种「末行孤零零 `RC=0` 无命令归属」。
- **时序**（`stat` 实测 mtime）：`tests/routes/prompts.spec.ts` 22:08:42（oxfmt 换行）、`src/routes/prompts.ts` 22:09:16（变异还原写回）、`src/routes/index.ts` 21:54:47、`route-face.ts` 21:54:54；`impl-3.2.log` 22:10:46，其中 test 的 `Start at 22:10:43`。**全部 GREEN 证据晚于全部源文件末次改动**（22:10:43 > 22:09:16），符合「新鲜」判据。
- **改坏即红、还原即绿**：`impl-3.2-mutation.log`（31 行）两次变异各带命令回显（变异脚本一行 + `$ pnpm -C … exec vitest run tests/routes/prompts.spec.ts` + 还原 `cp`），两次均 `Tests 2 failed | 28 passed (30)` + `RC=1`，失败消息与第一轮一致（`expected 500 to be 404`；`expected { error: { …(2) } } to deeply equal { error: { code: 'body-invalid' } }` / `expected 200 to be 400`），末尾 `diff -q` → `RESTORED=identical`。「还原即绿」的独立证据：mutation log 与 `prompts.ts` mtime 同为 22:09:16（还原写回），其后 22:10:43 的全量 114 全绿；本轮我另跑 `pnpm exec vitest run --maxWorkers=1 tests/routes/prompts.spec.ts` → **TEST_RC=0，30/30**。
- 回执 `impl-3.2.md` 的 GREEN 段已补格式门结果（`:57-59` 的 `oxfmt --check` + `RC=0`），与 log 逐条一致；格式门整改说明在 `:62`。

**两处轻微瑕疵（不阻塞，不另开整改）**：
1. 回执 mtime 22:10:09 早于 log 完成时刻 22:10:46（相差 34 秒）——回执先写、log 后落盘；结论本身正确且证据现已在位。
2. mutation log 的 heredoc 回显不闭合（第 4、18 行只有 `$ python3 - <<'PY'` 与注释，变异 2 那处缺 `PY` 收尾行），实际替换内容靠行首说明定位，可读但不完整。

### 其余已核事实（第 1 轮结论，本轮无变化）

- 换行改动零语义：`tests/routes/prompts.spec.ts:495-499` 现为四行对象字面量（`title` / `body` / `tags` 三个键逐行），`expect` 断言与 `payload` 收窄语句一字未动；用例数仍 30。
- `git status --porcelain` 范围与第 1 轮一致（新增本评审文件）：` M src/routes/index.ts`、` M src/routes/shared/route-face.ts`、` M tests/routes/prompts.spec.ts`、`?? src/routes/prompts.ts`、`?? task-back/{impl-3.2.md,review-3.2.md,handoff.md}`。未出现 `tasks.md` / `design.md` / `package.json` / `pnpm-lock.yaml` / client 半区改动。
- 两端 `routes/index.ts`、`route-face.ts` 未在整改中被再碰（mtime 仍为 21:54:47 / 21:54:54），即整改只动了测试文件的换行。

## 二、逐条核实（第 1 轮，全部维持）

### 范围观察（`git status --porcelain`，第 1 轮实测）

```text
 M packages/dsh-prompt-hub/src/routes/index.ts             # Implementation Notes 第 1 条：建动作文件同批进清单
 M packages/dsh-prompt-hub/src/routes/shared/route-face.ts  # Implementation Notes 第 2 条：日志补 code=internal
 M packages/dsh-prompt-hub/tests/routes/prompts.spec.ts      # 票面指定测试落点
?? packages/dsh-prompt-hub/src/routes/prompts.ts            # 本票边界物（_Boundary: routes/prompts）
```

`git log --oneline -3`：`546eddb`（3.1）/ `66a5c5c`（2.3）/ `b0538e0`（2.2）——本票未提交。

### 1. RED 成色 → 装配级（Suggestion，维持）

`impl-3.2-red.log` 的 11 条失败全部止于同一条前置断言（`expect(route).toBeDefined()`，消息「…未进 routes 清单」），属**断言级但只等价于「端点未实现」**，未证明任何行为断言敏感度；协议 §5 的驳回条件（缺失/为空/无关）不成立故不驳回，行为敏感度由变异自检补足。

### 2. 变异自检 → 可信（404 / 400 各有独立用例）

变异 1 转红 `PATCH 未知 id`（`spec:575`）与 `DELETE 未知 id`（`spec:628`），各自独立断言 `404` + 信封全等 + `saveCalls()===0`；变异 2 转红 `POST 缺 body`（`spec:507`，被**错误码**断言抓住：短路后掉到 `invalid-entry`）与 `PATCH title 非字符串`（`spec:592`，`expected 200 to be 400`）。不是一条用例兼判。还原已按 git 现状 + 本轮 30/30 绿独立确认。

### 3. 写失败 500 且不吞用户内容 → 真验了磁盘未变

`spec:519-550`：真 `createPromptStore` + 临时目录，`chmod 0o500` 后 `POST`，断言 `status===500`、`code==='store-write-failed'`、`detail.path===dataFile`、`JSON.stringify(payload)` 不含用户正文、`readFile(dataFile)===before`（逐字）。`finally` 回滚权限。

### 4. `degraded` 分类 → 与 design `:426` 逐字一致

`prompts.ts:169-177`：`kind==='ok'` → `{ entries }`（不写两字段）；否则 `{ entries, degraded: kind, path: snapshot.path }`。`ListPromptsResponse` 同形；三条用例（`:451`/`:466`/`:477`）分别钉 `ok` 无字段、`missing`/`corrupt` 全等响应体。

### 5. 路径零字面量（`R-1-HS-ROUTE-2`）→ 合规且强于门禁

`prompts.ts` 四条端点 `path` 全取 `PROMPT_HUB_API.prompts`；测试经 `routeFor()` 与 `promptByIdPath()` 引用常量；`grep` 复核 `src/` + `tests/` 仅剩 docblock 注释命中；`spec:353` 有一条剥注释扫描 `src/` 的持久用例。注：条款所引 `check-routes.mjs` 仓内尚不存在（标准原文「待门禁落地」）。

### 6. 落点纪律 → 干净

守卫/信封仍在 `route-face.ts`（本票只改日志消息尾巴 + 用例正向断言）；`routes/index.ts` 读全文确认只是清单，无围栏/body/信封/状态码；两处票外改动均由 `tasks.md:332-333` 明确要求。

### 7. 文件拆分 → 按条款判合规；门禁盲区建议票外登记

条款 `R-2-CM-PKG-7` 的命名规则是「路由取路径末段」→ `/api/dsh-prompt-hub/prompts` 只能是 `prompts.ts`，同路径四方法无法拆成不同文件；与 design `:304`（`routes/{index,prompts,polish}.ts`）和 `dsh-git-worktree/src/routes/` 先例同构。门禁盲区属实：`check-repo.mjs:576-607` + `src-scan.mjs:236-245` 只数「数组字面量里带顶层 `path` 的元素」，工厂装配计 0，故「一文件多路径」永不报错——本票未滥用，但该落差建议登记到票外文档（本票不改文档）。

## 三、机械检查汇总（第 2 轮实测）

| 项 | 结果 |
|---|---|
| 回归（读落盘） | `impl-3.2.log`：7 files / 114 tests 全绿，4 条命令各带 `RC=0` |
| 回归（定向复核） | `pnpm exec vitest run --maxWorkers=1 tests/routes/prompts.spec.ts` → **RC=0，30/30** |
| 格式门（整仓） | `pnpm exec oxfmt --check packages scripts` → **RC=0，597 文件全合规**（第一轮 RC=1 已消除） |
| 静态（lint） | `pnpm exec oxlint --config ../../.oxlintrc.json --deny-warnings src/routes tests/routes/prompts.spec.ts` → **RC=0** |
| 静态（类型） | 落盘 `tsc -b` RC=0；第一轮我复跑亦 RC=0 |
| 占位标记 | 零命中（`src/routes/`、`prompts.spec.ts`） |
| 密钥 | 零命中（`src/routes/`） |
| 边界 | WITHIN |
| 边界审计 | CLEAN |
| RED | VERIFIED（装配级，见 §二.1） |
| 证据时序 | GREEN 证据晚于全部源文件末次改动（22:10:43 vs 22:09:16） |

## 四、遗留（非阻塞，维持第 1 轮判定）

- Suggestion：RED 可改进为行为级首断言。
- Suggestion：`pickByMethod` 兜底令表外方法落到非破坏分支（`DELETE /prompts` 得 200 列表、`GET /prompts/:id` 得 400）；设计未定义这些方法，建议注释点名或后续收敛 405。
- Suggestion：GET 同时 `list()` 与 `store.load()`，单请求两次读盘；设计允许 Routes 注入 store，不违约。
- FYI：`faces` 段对工厂装配式路由无判别力，建议票外登记。
- FYI：`R-1-HS-ROUTE-3` 的 `dsh(loopback-first)` lint 规则仓内不存在（标准「待门禁落地」），规则落地时须复核「围栏前只有 `req.method` 取表」这一口径。
- 本轮的轻微瑕疵两处见 §一（回执早于 log 34 秒；mutation log heredoc 回显不闭合）。
