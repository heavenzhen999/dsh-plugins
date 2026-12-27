---
VERDICT: APPROVED
TASK: 5
RC: 0
EVIDENCE: task-back/review-5.log
---

## 结论摘要

- **通过（复议）**。两处定点整改均**准确**，回归门全绿：`test` RC=0（15 文件 / 238 用例）、`fmt:check` RC=0（569 files）、`oxlint` RC=0（37 files / 0 warning 0 error）、tracked 文件旧版本 `0.7.1` **0 命中**、版本落点仍 8 值 / 6 文件未被本轮破坏。
- **delta ①（根 README:10）判为在边界内，不判越界**：`_Boundary:_` 字面写的 `README.md` 未带路径前缀（对照同行的 `docs/limits/session-notification.md` 是全路径），且需求 5.1 的「使用者阅读插件说明文档」覆盖根 README 的包清单格；改动仅该包一格语义（`主会话停下` → `整棵会话树停稳`），无版本位、未动兄弟行。
- **delta ②（limits:23）可达路径确实收窄且说对了**：我按代码复核——`status-frame.ts:74-79` 列表行缺失 → `unknown`；`engine.ts:109-112` `shouldPlay` 对非 `main` 直接 false（故 `unknown` 静默）；`engine.ts:206-213` `rootOf` 在 `parentOf` 无该行时返回自身（自成根）。因此「列表行在 + 来源 `main` + 缺 `parentId` → 自成根 → 与真实父树并存时可能多响」是可达到且唯一可达的路径，并明确标注「结构性推断，无用例覆盖」，与既有的「父从未出现则各自成根」（`limits:17`）不矛盾。
- 残留均在**边界外且不属本票义务**：`tests/client/e2e-playback.spec.ts:18,419` 仍写「主会话停下」（测试文件，票 3.2 已收口）；`历史计划归档` 属历史计划。
- 无越界、无新占位标记。

## 证据明细

### 1) delta ① 根 README:10

| 项 | 结论 |
| --- | --- |
| 语义 | `会话事件声音提醒：整棵会话树停稳 / 向你提问 / 请求授权时播放提示音` — 与包 README:5、功能表 `completed` 行口径一致 |
| 范围 | 仅该包一格；其余 8 行与「包清单」标题未动语义（`git diff` 余下为表格列宽重排 + `:123-127` 列表缩进重排，见 §4） |
| 版本位 | 无 |
| 边界裁决 | 在边界内。判据：`_Boundary:_` 写 `README.md`（无路径前缀 vs 同条 `docs/limits/...` 全路径），需求 5.1 「使用者阅读插件说明文档」覆盖该格；若判定越界，则 `:10` 与 `:123` 的包清单/契约段落将永远无人负责，与 5.1 的目的相悖 |

### 2) delta ② `docs/limits/session-notification.md:23`（待交互快照失效后果）

现文本：`… 列表行缺失 → 来源落 unknown、本就静默；列表行在、来源为 main 但缺 parentId → 该行自成根，与真实父树并存时可能多响（结构性推断，无用例覆盖）`

逐条对照代码：

| 文档断言 | 代码位 | 判定 |
| --- | --- | --- |
| 列表行缺失 → 来源 `unknown` | `status-frame.ts:74-79`（`hasOwnProperty` 不成立 → `unknown`） | 准确 |
| `unknown` 本就静默 | `engine.ts:109-112`（`origin !== 'main'` 即 false） | 准确 |
| 列表行在、来源 `main`、缺 `parentId` → 自成根 | `engine.ts:206-213`（`parent` 为 `undefined` 或无该条目 → 返回自身）；`parentIdOf` 对缺失/空串返回 `undefined` | 准确 |
| 与真实父树并存时可能多响 | 伪根与真实根各自计时、各自 `dispatch`，两棵树都可各响一次；`main` 来源放行 | 准确；已标「结构性推断，无用例覆盖」 |
| 未把推断写成实测 | 无「实测/已验证」措辞，且限定词齐全 | 合规 |

补充：该格同时保留原有的「引擎不启动 / 字段改名永不发声」两条静默后果，与 `limits:13`、`limits:34` 口径一致，无新旧并存。

### 3) 旧口径清零（自行跑，不采信自述）

`git grep '主会话停下\|只按主会话\|从不参与判定\|只取主会话行\|删除树级等待\|不做树级等待\|子代理会话一律静默'`（tracked `*.md/*.ts/*.tsx`，排 `历史计划归档`、`.kiro/**`）→ 仅 3 条命中，全部在边界外：

- `packages/dsh-session-notification/tests/client/e2e-playback.spec.ts:18,419` —— 测试注释/用例名「主会话停下响一声」（票 3.2 已收口，不属票 5；语义上「单根主会话停下 = 整树停稳」仍成立，不构成错误口径）
- `历史计划文档` —— 历史计划文档

文档面（根 README / 包 README / limits）该词组 **0 命中**。

### 4) 版本互等未被破坏

tracked `0.7.2` 落点：`package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、`tests/package-assets.spec.ts:25,26`、`README.md:3`、`README.md:124`、`docs/limits/session-notification.md:3` = **8 值 / 6 文件**，与整改前一致。tracked `0.7.1` → **0 命中**。

（另：`packages/dsh-session-notification/lib/{client.js,client.js.map}` 仍含 `0.7.1`，但 `lib/` 被包内 `.gitignore:2` 忽略、属构建产物，`files` 发布前由构建重生成——不构成点位，也不在本票边界；提示发布链路别用陈旧产物。）

### 5) 回归门（本轮实跑）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-session-notification test` | RC=0，15 files / **238 passed (238)** |
| `pnpm fmt:check` | RC=0，`All matched files use the correct format`（569 files） |
| `node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-session-notification` | RC=0，0 warning / 0 error（37 files / 108 rules） |

### 6) 越界与残留

- 改动面 = 边界内 6 文件 + 根 `README.md`（本轮新增，已判在边界内）+ `task-back/impl-5.md`；未触 `tasks.md`、未触 `src/client/**` 判定逻辑、未改其它测试。
- 占位标记：改动面 0 命中。

### 7) 遗留建议（非阻塞）

1. **[Suggestion]** 根 `README.md` 本轮 diff 为 13/13 行：除 `:10` 一格外，含表格列宽重排与 `:123-127`「卡壳」契约段两条续行被 oxfmt 改成嵌套列表项（内容逐字未变，但视觉上多出一个子项）。根 README 不在 `fmt:check`（`oxfmt --check packages scripts`）覆盖面内，故此重排非门禁所迫；若要严格对齐「只动该包那一格」，可还原 `:123-127`。
2. **[FYI]** `tests/client/e2e-playback.spec.ts` 的「主会话停下」措辞保留正确（单根场景语义仍成立）；若票 6.1 要求全仓措辞统一，可在测试注释层面单独评估。
