---
STATUS: DONE
TASK: 5
RC: 0
EVIDENCE: .kiro/specs/20261117-session-notification-tree-idle-completion/task-back/impl-5.log
---

## 变更摘要

- 版本 0.7.1 → 0.7.2，实测命中 8 处 / 6 文件：`package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、`tests/package-assets.spec.ts:25,26`、`README.md:3` 与 `:124`（配置片段首行注释）、`docs/limits/session-notification.md:3`。
- `docs/limits`：删掉「删除树级等待 / 子代理从不参与判定」整条，就地改写为「整树空闲经稳定窗口判定」——无后代的根 `SETTLE_MS = 250`、有后代的根 `TREE_SETTLE_MS = 1200`，与 `engine.ts` 实际常量逐值一致。
- `docs/limits`：同一处登记窗口的设计代价——任务中途空闲超过窗口（如子代理换轮间隙够久）会被判为整树停稳而提前响，随后重新变忙不收回；并注明两个取值取自 v0.2.0、未在真实 GUI 按轮次间隙实测。
- `docs/limits`：状态表淘汰就地改写——`MAX_SESSIONS = 2048` 按插入序淘汰，帧现在含子代理与历史行故淘汰路径可达，父子映射与状态表同寿命；判重改 `MAX_PLAY_MEMORY = 10`，完成音去重明确由「同一根的同一空闲段最多一声」承担。
- `docs/limits` 依赖表：待交互快照「成帧时只取主会话行」→「取全部会话行并按 `parentId` 带父标识」，失效后果补「缺 `parentId` → 各自成根、可能多响」。
- `README.md`：抬头一句话、功能表 `completed` 行、子代理段、发声判定三条（判据来源 / 完成音 / 挂起通道静默）、已知限制摘要，全部就地改为整树空闲口径。
- RED 先行：先改两条版本断言跑出 2 红，再改实现位与文档收敛到 0 红。

## 证据明细

### 1) 命中清单 → 改 / 不改与理由

| 命中 | 处置 | 理由 |
| --- | --- | --- |
| `package.json:3`、`src/version.ts:13`、`README.md:3`、`docs/limits/session-notification.md:3` | 改 | 身份位四处，互等即需求 5.2 |
| `tests/version.spec.ts:27`、`tests/package-assets.spec.ts:25,26` | 改 | 字面量回归断言与用例名（用例名含版本串，不改会自我矛盾） |
| `README.md:124` 配置片段首行注释 | 改 | 本仓 `dsh-open-in-editor` 先例把该位置计入版本点位（同一 README，不增文件数） |
| `README.md:43`「v0.6.0 → v0.7.0」沿革段、`:134`「v0.4.0 起」、`:136`「v0.2.0 下线」 | 不改 | 沿革叙述，随版本号改会篡改历史 |
| `历史计划归档` 内的 0.7.1 / 旧口径引文 | 不改 | 历史计划文档，不在本票边界；记于日志 §8/§9 的 0 命中结论已排除该目录 |

### 2) 命令与结果（原文见 `impl-5.log`）

- 开工前盘点：`git grep -n '0\.7\.1' HEAD -- ...` → 8 处 / 6 文件（日志 §0）；旧口径 `git grep` → 日志 §1。
- 常量真源：`engine.ts` → `MAX_SESSIONS = 2048`（:51）、`MAX_PLAY_MEMORY = 10`（:54）、`SETTLE_MS = 250`（:57）、`TREE_SETTLE_MS = 1200`（:60），与 design.md 逐值一致，文档照代码写。
- RED：`pnpm -C packages/dsh-session-notification test` → `RC=1`，`Tests 2 failed | 236 passed (238)`，仅 `package.json.version = 0.7.2` 与 `版本字面量回归` 两条红（`AssertionError: expected '0.7.1' to be '0.7.2'`）。
- GREEN：同命令 → `RC=0`，`Tests 238 passed (238)`。
- `pnpm exec oxfmt <6 个改动文件>` → `RC=0`（3 张 markdown 表由 oxfmt 重新对齐）。
- `pnpm fmt:check` → `RC=0`，`All matched files use the correct format`（569 files）。
- 收尾核验：`git grep '0\.7\.2'` → 8 处 / 6 文件（日志 §7）；`git grep '0\.7\.1'` → 0 命中（§8）；旧口径七词组 → 0 命中（§9）；`git status --porcelain -uall` → 仅本票 6 个文件（§10）。

### 3) 逐条对照本票判据

- 需求 5.1（只描述整树空闲一种口径）：`docs/limits` 两条旧口径就地改写、`README` 五处口径改写；`只按主会话 / 子代理从不参与 / 先于子代理 / 子代理会话一律静默 / 删除树级等待 / 不做树级等待 / 512 条` 两文件 0 命中。
- 需求 5.2（一致为 0.7.2）：六文件互等成立，版本断言两条真跑通过（见 GREEN 的 238 全绿，其中含 `tests/version.spec.ts` 与 `tests/package-assets.spec.ts` 全用例）。
- 稳定窗口与状态表淘汰语义：数字取自 `engine.ts` 常量（250 / 1200 / 2048 / 10），未沿用 HANDOFF 转述。
- 未触碰：`tasks.md`、`src/client/**`、其它测试、`历史计划归档`；未建提交。

### 4) CONCERNS

- 「换轮间隙 > 1200 ms 会提前响」已如实登记为稳定窗口的设计代价，但该数值仍未在真实 GUI 按轮次间隙实测（票 4 冒烟项）。
- `docs/limits` 新增的失效后果已收窄为可达路径「列表行在、来源 `main`、缺 `parentId` → 该行自成根 → 可能多响」，并就地标注「结构性推断，无用例覆盖」（依据 `status-frame.ts` 的父标识透传与 `engine.ts` 的「父从未出现则自身为根」）。订正：首轮报告写作「列表行缺 `parentId`」有误——列表行缺失时来源落 `unknown`、本就静默，不构成多响路径。
- `README.md:124` 配置片段注释计入版本点位是本仓既有惯例（open-in-editor 先例）；若评审认为该位置属示例而非身份位，回退一行即可。

## 评审后定点整改（评审 APPROVED 的两条 FYI，均触碰需求 5.1）

### 整改 1 · 根仓 `README.md:10` 索引行

- 判定属票 5 的 `README.md` 边界：这是使用者从仓库首页读到的第一种口径，与包内 README 抬头不一致即违反需求 5.1「文档只描述一种口径」。
- before：`会话事件声音提醒：主会话停下 / 向你提问 / 请求授权时播放提示音`
- after：`会话事件声音提醒：整棵会话树停稳 / 向你提问 / 请求授权时播放提示音`
- 只动本包这一格；同一表格内其它包文案未动。

### 整改 2 · `docs/limits/session-notification.md:23`「待交互快照」失效后果

- 判定同属需求 5.1：旧写法把两因并作一句，读起来像「列表行缺失也会多响」，与判定面实际行为相反。
- before：`列表行或缺 parentId → 每个会话各自成根，整树判定退化成逐会话判定（可能多响）`
- after：`列表行缺失 → 来源落 unknown、本就静默；列表行在、来源为 main 但缺 parentId → 该行自成根，与真实父树并存时可能多响（结构性推断，无用例覆盖）`
- 收窄依据：列表行缺失时 `status-frame.ts` 的 `originOf` 把来源判 `unknown`，判定面 origin 判据使其静默，不构成多响路径；可达的只有「列表行在、来源 `main`、缺 `parentId`」这一条。

### 复核轮命令与结果

- `pnpm exec oxfmt README.md docs/limits/session-notification.md` → `FMT1=0`。
- `pnpm fmt:check` → `RC=0`，`All matched files use the correct format`（569 files）。
- `pnpm -C packages/dsh-session-notification test` → `RC=0`，`Test Files 15 passed (15)`、`Tests 238 passed (238)`。
- `grep -rn '主会话停下' README.md docs/limits packages/dsh-session-notification/README.md` → 0 命中；同类旧口径扫描（`主会话自身` / `主会话的 running` / `主会话先`）→ 0 命中。
- 改动面：`git status --porcelain -uall` → 7 个文件（较首轮新增根仓 `README.md`，其余 6 个不变）。
