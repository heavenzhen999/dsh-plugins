# README 规则负例注入矩阵

- 日期：2026-12-17
- 任务：3.1 双语成对与一致性负例复验
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-859df9d7`
- 完整过程日志：`task-back/impl-3.1-inject.log`（每项注入、命令、退出码、完整输出与还原后验证逐条落盘）
- 共同注入/还原口径：仅临时创建或修改 README 文件（先备份原 `README.md` 内容并在每项结束后立即还原、删除临时 `README.en.md`）；不修改 `scripts/**`、`docs/**`、`packages/**` 源码、`package.json` 与 `tasks.md`。每项注入后立即还原并执行 `node scripts/check-repo.mjs docs` 复核，27 项还原后全部退出码 0、零条目。
- 临时包夹具：`packages/dsh-cost-panel` 的中文/英文最小目标骨架夹具（临时替换/创建，测试后还原），含顶部切换行、`> 当前版本：**v0.16.0**` / `> Current version: **v0.16.0**`、标题深度序列 `1,2,2,3,2,2`、3 个围栏代码块（`sh` / `text` / `sh`）与 `docs/limits/cost-panel.md` 相对链接。
- 根 README 注入：只临时创建/改写根 `README.en.md`（以既有根 `README.md` 为底稿镜像并在首个二级标题前插入英文切换行），不改动根 `README.md`。
- 说明：以下每项「实测输出」均为命令的真实逐字输出；`check:repo失败（N 处）` 为报告末行。

## 3.1 双语成对与一致性

### 注入基线

#### P0 包成对基线（临时目标骨架夹具）

- 注入配方：临时将 `packages/dsh-cost-panel/README.md` 替换为最小目标骨架夹具，创建 `packages/dsh-cost-panel/README.en.md`（顶部切换行、`> Current version: **v0.16.0**`、标题深度序列与 3 个围栏代码块一致）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：成对夹具在目标骨架、顶部切换行、标题深度序列、3 个围栏代码块与英文版本上全部通过，退出码 0、零条目。夹具仅作临时注入，不落入最终改动。

### 缺默认中文 README（需求 1.1–1.2）

#### P1 缺默认中文 README（仅 README.en.md）

- 注入配方：临时移走包 `README.md`（原文件已备份），仅保留 `packages/dsh-cost-panel/README.en.md`（英文夹具）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
docs/limits/cost-panel.md:5: R-1-CM-DOC-8: 死链：../../packages/dsh-cost-panel/README.md
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: README.en.md 存在但缺少默认中文 README.md
packages/dsh-cost-panel/README.en.md:5: R-1-CM-DOC-8: 死链：README.md
check:repo失败（3 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：预期主命中为 `packages/dsh-cost-panel/README.en.md` 的 `R-1-CM-DOC-10: README.en.md 存在但缺少默认中文 README.md`（无行号，因缺中文文件时不比较两份文本）。附加命中 2 条 `R-1-CM-DOC-8` 死链：既有 `docs/limits/cost-panel.md:5` 指向被移走的 `README.md`，以及英文夹具切换行指向被移走的 `README.md`；属既有死链判据对被删文件的正确反应，如实记录。

### 顶部切换行缺失 / 指向错误 / 方向写反 / 位置错误（需求 1.3–1.5）

#### P2a 顶部切换行缺失（英文）

- 注入配方：英文夹具删除顶部切换行 `[简体中文](README.md) | English`，中文保持 `简体中文 | [English](README.en.md)`
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：[简体中文](README.md) | English）
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文删除切换行命中 `R-1-CM-DOC-10` 并指向 `README.en.md`，无行号（前言中已无含 `|` 的切换链接候选）。

#### P2b 顶部切换行指向错误（英文）

- 注入配方：英文夹具把切换行改为 `[简体中文](README.zh.md) | English`（链接目标错误）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：[简体中文](README.md) | English）
packages/dsh-cost-panel/README.en.md:5: R-1-CM-DOC-8: 死链：README.zh.md
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文切换行指向错误 `README.zh.md` 仍命中 `R-1-CM-DOC-10` 并给出期望精确文本；同时既有 `R-1-CM-DOC-8` 对不存在目标 `README.zh.md` 报死链，如实记录。

#### P2c 顶部切换行方向写反（中英互换）

- 注入配方：中文夹具改为英文侧文本 `[简体中文](README.md) | English`，英文夹具改为中文侧文本 `简体中文 | [English](README.en.md)`（方向写反）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md:5: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
packages/dsh-cost-panel/README.en.md:5: R-1-CM-DOC-10: 缺少切换行（期望精确文本：[简体中文](README.md) | English）
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英切换行方向写反时两个文件各命中 1 条 `R-1-CM-DOC-10`，分别指向 `packages/dsh-cost-panel/README.md:5` 与 `packages/dsh-cost-panel/README.en.md:5`。

#### P2d 顶部切换行缺失（中文）

- 注入配方：中文夹具删除顶部切换行 `简体中文 | [English](README.en.md)`，英文保持 `[简体中文](README.md) | English`
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中文删除切换行命中 `R-1-CM-DOC-10` 并指向 `README.md`；消息给出期望中文侧精确文本。

#### P2e 顶部切换行位置错误（移至首个二级标题之后）

- 注入配方：英文夹具把切换行 `[简体中文](README.md) | English` 移到 `## Installation` 之后（首个二级标题之后）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：[简体中文](README.md) | English）
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文切换行文本存在但移至首个二级标题 `## Installation` 之后，因不在前言区仍命中 `R-1-CM-DOC-10`，证明位置判定为「首个二级标题之前」。

### 标题层级序列不一致（需求 2.1–2.2）

#### P3a 标题层级序列不一致：英文多一个标题

- 注入配方：英文夹具在 `### Quota bar` 后新增 `### Extra section`（多一个三级标题）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:20: R-1-CM-DOC-10: README.en.md 的标题层级序列与 README.md 不一致
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文多一个 `### Extra section`，命中 `R-1-CM-DOC-10`，行号 20 指向英文新增标题行。

#### P3b 标题层级序列不一致：英文少一个标题

- 注入配方：英文夹具删除 `### Quota bar` 标题行（少一个三级标题）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:24: R-1-CM-DOC-10: README.en.md 的标题层级序列与 README.md 不一致
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文少一个标题，命中 `R-1-CM-DOC-10`，行号 24 指向英文首个不一致标题行。

#### P3c 标题层级序列不一致：层级不同

- 注入配方：英文夹具把 `### Quota bar` 改为 `#### Quota bar`（深度 3 → 4）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:18: R-1-CM-DOC-10: README.en.md 的标题层级序列与 README.md 不一致
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文把 `###` 改为 `####`，命中 `R-1-CM-DOC-10`，行号 18 指向该标题行。

#### P3d 标题层级序列不一致：顺序不同

- 注入配方：英文夹具把 `## Features` 与 `### Quota bar` 顺序对调（深度序列由 `2→3` 变为 `3→2`；本规则只比较深度序列）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:16: R-1-CM-DOC-10: README.en.md 的标题层级序列与 README.md 不一致
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：按 design 契约只比较 1–6 级标题深度序列（不比较标题文字）；将 `## Features` 与 `### Quota bar` 顺序对调使深度序列变化，命中 `R-1-CM-DOC-10`，行号 16 指向英文首个不一致标题行。

### 围栏代码块不一致与围栏内 `#` 行（需求 2.3–2.4）

#### P4a 围栏代码块不一致：语言标记不同

- 注入配方：英文夹具把首个围栏的语言标记 `sh` 改为 `bash`（正文不变）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:11: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文首个围栏语言标记 `sh`→`bash`，命中 `R-1-CM-DOC-10`，行号 11 指向英文围栏开行。

#### P4b 围栏代码块不一致：内容不同

- 注入配方：英文夹具把首个 `sh` 代码块内 `pnpm -C packages/dsh-cost-panel build` 改为 `pnpm -C packages/dsh-cost-panel run build`
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:11: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文首个围栏内容改变，命中 `R-1-CM-DOC-10`，行号 11 指向英文围栏开行。

#### P4c 围栏代码块不一致：顺序不同

- 注入配方：英文夹具将首个 `sh` 代码块与随后的 `text` 代码块整体互换（代码块顺序与语言标记序列改变）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:11: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文互换首个 `sh` 围栏与随后 `text` 围栏，命中 `R-1-CM-DOC-10`，行号 11 指向英文围栏开行。

#### P4d 围栏代码块内 `#` 行不当作标题

- 注入配方：英文夹具在首个 `sh` 围栏内新增 `# fake heading` 行（内容不同）；若解析器把围栏内 `#` 当标题会同时报标题层级不一致
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:11: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文围栏内新增 `# fake heading` 行：仅命中 `R-1-CM-DOC-10` 围栏代码块不一致，未出现标题层级序列不一致，证明围栏内 `#` 行不当作标题。

### 英文版本 blockquote 与版本分工（需求 2.5–2.6）

#### P5a 英文版本 blockquote 缺失

- 注入配方：英文夹具删除 `> Current version: **v0.16.0**` 行
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: README.en.md 缺少英文版本 blockquote（期望格式：> Current version: **vX**）
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文版本 blockquote 缺失，命中 `R-1-CM-DOC-10`（无行号，消息含期望格式 `> Current version: **vX**`）。

#### P5b 英文版本 blockquote 格式错误

- 注入配方：英文夹具把 `> Current version: **v0.16.0**` 改为 `> Current version: v0.16.0`（缺加粗星号）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:3: R-1-CM-DOC-10: README.en.md 的英文版本 blockquote 格式不符（期望格式：> Current version: **vX**）
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文版本 blockquote 格式错误，命中 `R-1-CM-DOC-10`，行号 3 指向该行。

#### P5c 英文版本 blockquote 与中文不一致

- 注入配方：英文夹具把版本改为 `> Current version: **v9.9.9**`，中文保持 `> 当前版本：**v0.16.0**`
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:3: R-1-CM-DOC-10: README.en.md 的版本 blockquote 与 README.md 不一致（英文 v9.9.9，中文 v0.16.0）
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文版本 `v9.9.9` 与中文 `v0.16.0` 不一致，命中 `R-1-CM-DOC-10`，行号 3，消息含英文/中文版本值。

#### P5d 中文版本改错且英文与中文一致：R-2-CM-DEP-2 分工

- 注入配方：把中文夹具版本改为 `> 当前版本：**v9.9.9**`，英文夹具同步为 `> Current version: **v9.9.9**`（中英一致但与 `package.json` 的 0.16.0 不一致）；分别运行 `docs` 与 `deps`
- 复现命令与退出码：
  - `node scripts/check-repo.mjs docs` → 退出码 `0`
  - `node scripts/check-repo.mjs deps` → 退出码 `1`
- 实测输出：

`node scripts/check-repo.mjs docs`：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

`node scripts/check-repo.mjs deps`：

```text
packages/dsh-cost-panel/README.md: R-2-CM-DEP-2: README 的版本 blockquote 与 0.16.0 不一致
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中文版本改为 `v9.9.9` 且英文与中文一致时：`docs` 段退出码 0、零条目（`R-1-CM-DOC-10` 不重复报中文/`package.json` 版本违规）；`deps` 段退出码 1，仅既有 `R-2-CM-DEP-2` 指向 `packages/dsh-cost-panel/README.md` 报「README 的版本 blockquote 与 0.16.0 不一致」。版本分工符合设计。

#### P5e 中文版本 blockquote 缺失：R-2-CM-DEP-2 分工

- 注入配方：删除中文夹具的 `> 当前版本：**v0.16.0**` 行，英文夹具保持 `> Current version: **v0.16.0**`；分别运行 `docs` 与 `deps`
- 复现命令与退出码：
  - `node scripts/check-repo.mjs docs` → 退出码 `0`
  - `node scripts/check-repo.mjs deps` → 退出码 `1`
- 实测输出：

`node scripts/check-repo.mjs docs`：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

`node scripts/check-repo.mjs deps`：

```text
packages/dsh-cost-panel/README.md: R-2-CM-DEP-2: README 缺少版本 blockquote（判定无法执行：首段写 > 当前版本：**v0.16.0**）
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中文版本 blockquote 缺失、英文正确时：`docs` 段退出码 0、零条目（本规则不重复报中文缺失）；`deps` 段退出码 1，仅既有 `R-2-CM-DEP-2` 指向 `packages/dsh-cost-panel/README.md` 报「README 缺少版本 blockquote（判定无法执行：首段写 > 当前版本：**v0.16.0**）」——注意该输出中的 `**v0.16.0**` 为既有 `R-2-CM-DEP-2` 消息原文。

### 根 README 成对的结构一致性 / 标题层级 / 代码块 / 切换行（需求 1.3–1.5、2.1–2.4、2.7–2.9、4.6）

#### R0 根 README 成对基线（临时英文镜像，不改根 README.md）

- 注入配方：临时创建根 `README.en.md`：以既有 `README.md` 为底稿镜像（标题深度序列与全部围栏逐字一致），在首个二级标题前插入英文切换行 `[简体中文](README.md) | English`；不修改根 `README.md`
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:56: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:99: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（5 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：根临时 `README.en.md` 镜像（结构/标题深度序列/围栏与既有根 `README.md` 一致、含英文切换行）下：未出现 `R-1-CM-DOC-5`（根自定义二级标题不套包骨架），也未出现标题层级或围栏代码块不一致。既有根 `README.md` 尚未迁移，故缺中文侧切换行命中 1 条 `R-1-CM-DOC-10`；既有 `sh` 代码块首行历史文案 `# 仓库根：装进隔离环境`（行 54 块）与 `# 仓库根（递归全量）`（行 97 块）在根成对后按 `R-1-CM-DOC-8` 对中英两份命中（镜像对应行 56/99），属 design.md Implementation Notes 已登记的既有风险，按要求不修改根 README。

#### R1 根成对：英文切换行缺失

- 注入配方：根临时 `README.en.md` 镜像删除英文切换行 `[简体中文](README.md) | English`（根 `README.md` 未改动）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.en.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：[简体中文](README.md) | English）
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（6 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：删除根临时英文镜像切换行后，`README.en.md` 命中 `R-1-CM-DOC-10`（无行号，给出期望英文侧精确文本）；`README.md` 缺中文侧切换行及两份 `sh` 首行历史文案的 `R-1-CM-DOC-8` 命中为根成对既有命中，如实记录。

#### R2 根成对：英文切换行指向错误

- 注入配方：根临时 `README.en.md` 镜像把切换行改为 `[简体中文](README.zh.md) | English`（链接目标错误）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.en.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：[简体中文](README.md) | English）
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:3: R-1-CM-DOC-8: 死链：README.zh.md
README.en.md:56: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:99: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（7 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文切换行改为不存在的 `README.zh.md` 后，`README.en.md` 命中 `R-1-CM-DOC-10`；同时新增 `README.en.md:3: R-1-CM-DOC-8: 死链：README.zh.md`（既有死链检查对错误链接目标的正确反应），其余为根成对既有的 `README.md` 缺切换行与 `sh` 首行命中。

#### R3 根成对：英文切换行方向写反

- 注入配方：根临时 `README.en.md` 镜像把切换行改为 `简体中文 | [English](README.en.md)`（方向写反）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.en.md:3: R-1-CM-DOC-10: 缺少切换行（期望精确文本：[简体中文](README.md) | English）
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:56: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:99: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（6 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文切换行方向写反为 `简体中文 | [English](README.en.md)`，命中 `R-1-CM-DOC-10`，行号 3 指向英文切换行；另有根成对既有的 `README.md` 缺切换行与 `sh` 首行命中。

#### R4 根成对：标题层级不一致

- 注入配方：根临时 `README.en.md` 镜像把首个二级标题 `## 包清单` 改为 `### 包清单`（层级不同）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.en.md:7: R-1-CM-DOC-10: README.en.md 的标题层级序列与 README.md 不一致
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:56: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:99: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（6 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文镜像首个二级标题 `## 包清单` 改为 `### 包清单`，命中 `R-1-CM-DOC-10`，行号 7 指向 `README.en.md`；无 `R-1-CM-DOC-5` 骨架违规（根 README 不套包骨架）。其余为根成对既有命中。

#### R5a 根成对：围栏代码块语言标记不一致

- 注入配方：根临时 `README.en.md` 镜像把首个围栏代码块的语言标记 `sh` 改为 `bash`
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.en.md:30: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:56: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:99: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（6 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文镜像首个围栏语言标记 `sh`→`bash`，命中 `R-1-CM-DOC-10`，行号 30 指向 `README.en.md`；其余为根成对既有命中。

#### R5b 根成对：围栏代码块内容不一致

- 注入配方：根临时 `README.en.md` 镜像把首个 `sh` 代码块内 `# 重启 dsh web 后打开 http://127.0.0.1:3080` 改为 `# changed line`
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.en.md:30: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:56: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:99: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（6 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：英文镜像首个 `sh` 围栏内容改动，命中 `R-1-CM-DOC-10`，行号 30 指向 `README.en.md`；其余为根成对既有命中。

### 汇总

| 项 | 命令 | 退出码 | 关键命中（文件路径与条款） |
| --- | --- | --- | --- |
| P0 包成对基线（临时目标骨架夹具） | `node scripts/check-repo.mjs docs` | 0 | 零条目 |
| P1 缺默认中文 README（仅 README.en.md） | `node scripts/check-repo.mjs docs` | 1 | docs/limits/cost-panel.md:5 (R-1-CM-DOC-8)；packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-10)；packages/dsh-cost-panel/README.en.md:5 (R-1-CM-DOC-8) |
| P2a 顶部切换行缺失（英文） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-10) |
| P2b 顶部切换行指向错误（英文） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-10)；packages/dsh-cost-panel/README.en.md:5 (R-1-CM-DOC-8) |
| P2c 顶部切换行方向写反（中英互换） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md:5 (R-1-CM-DOC-10)；packages/dsh-cost-panel/README.en.md:5 (R-1-CM-DOC-10) |
| P2d 顶部切换行缺失（中文） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md (R-1-CM-DOC-10) |
| P2e 顶部切换行位置错误（移至首个二级标题之后） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-10) |
| P3a 标题层级序列不一致：英文多一个标题 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:20 (R-1-CM-DOC-10) |
| P3b 标题层级序列不一致：英文少一个标题 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:24 (R-1-CM-DOC-10) |
| P3c 标题层级序列不一致：层级不同 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:18 (R-1-CM-DOC-10) |
| P3d 标题层级序列不一致：顺序不同 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:16 (R-1-CM-DOC-10) |
| P4a 围栏代码块不一致：语言标记不同 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:11 (R-1-CM-DOC-10) |
| P4b 围栏代码块不一致：内容不同 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:11 (R-1-CM-DOC-10) |
| P4c 围栏代码块不一致：顺序不同 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:11 (R-1-CM-DOC-10) |
| P4d 围栏代码块内 `#` 行不当作标题 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:11 (R-1-CM-DOC-10) |
| P5a 英文版本 blockquote 缺失 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-10) |
| P5b 英文版本 blockquote 格式错误 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:3 (R-1-CM-DOC-10) |
| P5c 英文版本 blockquote 与中文不一致 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:3 (R-1-CM-DOC-10) |
| P5d 中文版本改错且英文与中文一致：R-2-CM-DEP-2 分工 | `node scripts/check-repo.mjs docs` + `node scripts/check-repo.mjs deps` | 0 / 1 | packages/dsh-cost-panel/README.md (R-2-CM-DEP-2) |
| P5e 中文版本 blockquote 缺失：R-2-CM-DEP-2 分工 | `node scripts/check-repo.mjs docs` + `node scripts/check-repo.mjs deps` | 0 / 1 | packages/dsh-cost-panel/README.md (R-2-CM-DEP-2) |
| R0 根 README 成对基线（临时英文镜像，不改根 README.md） | `node scripts/check-repo.mjs docs` | 1 | README.md (R-1-CM-DOC-10)；README.md:54 (R-1-CM-DOC-8)；README.md:97 (R-1-CM-DOC-8)；README.en.md:56 (R-1-CM-DOC-8)；README.en.md:99 (R-1-CM-DOC-8) |
| R1 根成对：英文切换行缺失 | `node scripts/check-repo.mjs docs` | 1 | README.md (R-1-CM-DOC-10)；README.en.md (R-1-CM-DOC-10)；README.md:54 (R-1-CM-DOC-8)；README.md:97 (R-1-CM-DOC-8)；README.en.md:54 (R-1-CM-DOC-8)；README.en.md:97 (R-1-CM-DOC-8) |
| R2 根成对：英文切换行指向错误 | `node scripts/check-repo.mjs docs` | 1 | README.md (R-1-CM-DOC-10)；README.en.md (R-1-CM-DOC-10)；README.md:54 (R-1-CM-DOC-8)；README.md:97 (R-1-CM-DOC-8)；README.en.md:3 (R-1-CM-DOC-8)；README.en.md:56 (R-1-CM-DOC-8)；README.en.md:99 (R-1-CM-DOC-8) |
| R3 根成对：英文切换行方向写反 | `node scripts/check-repo.mjs docs` | 1 | README.md (R-1-CM-DOC-10)；README.en.md:3 (R-1-CM-DOC-10)；README.md:54 (R-1-CM-DOC-8)；README.md:97 (R-1-CM-DOC-8)；README.en.md:56 (R-1-CM-DOC-8)；README.en.md:99 (R-1-CM-DOC-8) |
| R4 根成对：标题层级不一致 | `node scripts/check-repo.mjs docs` | 1 | README.md (R-1-CM-DOC-10)；README.en.md:7 (R-1-CM-DOC-10)；README.md:54 (R-1-CM-DOC-8)；README.md:97 (R-1-CM-DOC-8)；README.en.md:56 (R-1-CM-DOC-8)；README.en.md:99 (R-1-CM-DOC-8) |
| R5a 根成对：围栏代码块语言标记不一致 | `node scripts/check-repo.mjs docs` | 1 | README.md (R-1-CM-DOC-10)；README.en.md:30 (R-1-CM-DOC-10)；README.md:54 (R-1-CM-DOC-8)；README.md:97 (R-1-CM-DOC-8)；README.en.md:56 (R-1-CM-DOC-8)；README.en.md:99 (R-1-CM-DOC-8) |
| R5b 根成对：围栏代码块内容不一致 | `node scripts/check-repo.mjs docs` | 1 | README.md (R-1-CM-DOC-10)；README.en.md:30 (R-1-CM-DOC-10)；README.md:54 (R-1-CM-DOC-8)；README.md:97 (R-1-CM-DOC-8)；README.en.md:56 (R-1-CM-DOC-8)；README.en.md:99 (R-1-CM-DOC-8) |

### 结论

- 27 项注入全部按预期命中对应条款（`R-1-CM-DOC-10` 或既有 `R-1-CM-DOC-8` / `R-2-CM-DEP-2`）并指向实际文件；每项还原后 `node scripts/check-repo.mjs docs` 均为退出码 0、零条目，无临时 `README.en.md` 或 README 改动残留。
- 未发现消息缺失、错误归属、应报未报或误报的实现偏差；版本分工符合设计（中文/`package.json` 版本违规只由 `deps` 段 `R-2-CM-DEP-2` 报，`R-1-CM-DOC-10` 不重复报）。
- 根 README 成对时，既有根 `README.md` 的 `sh` 首行历史文案（`# 仓库根：装进隔离环境`、`# 仓库根（递归全量）`）按 `R-1-CM-DOC-8` 命中，属 design.md Implementation Notes 已登记的既有风险；按任务边界未修改根 README。根 README 成对时也未出现 `R-1-CM-DOC-5`（自定义二级标题不套包骨架）。


## 3.2 目标骨架与存量兼容

- 任务：3.2 目标骨架与存量兼容负例复验
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-859df9d7`
- 完整过程日志：`task-back/impl-3.2-inject.log`（每项注入、命令、退出码、完整输出与还原后验证逐条落盘）
- 共同注入/还原口径：仅临时创建或修改 README 文件（先备份根与 `dsh-cost-panel` / `dsh-plugin-shared` / `dsh-prompt-hub` 的 `README.md`，每项结束后立即还原并删除临时 `README.en.md`）；不修改 `scripts/**`、`docs/**`、`packages/**` 源码、`package.json` 与 `tasks.md`。每项注入后立即执行还原并再次运行 `node scripts/check-repo.mjs docs`，29 项用例还原后全部退出码 0、零条目；全部用例结束后核对无 `README.en.md` 残留、四份原 `README.md` 与备份逐字一致。
- 执行前基线：无任何注入时 `node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 说明：以下每项「实测输出」均为命令的真实逐字输出；`check:repo失败（N 处）` 为报告末行。

### 夹具说明（临时，不落库）

插件包夹具（`packages/dsh-cost-panel`，P0 / P0b 与 P1–P8 的基线底稿；各用例在此基础上做后文所列改动）：

```text
# dsh-cost-panel

简体中文 | [English](README.en.md)

> 当前版本：**v0.16.0**

最小定位段。

## 安装

测试安装段。

## 功能

测试功能段。

## 配置

测试配置段。

## 已知限制

见[已知限制](../../docs/limits/cost-panel.md)。

## 开发

测试开发段。

## 其他

测试其他段。
```

英文镜像：

```text
# dsh-cost-panel

[简体中文](README.md) | English

> Current version: **v0.16.0**

Minimal positioning paragraph.

## Installation

Test installation section.

## Features

Test features section.

## Configuration

Test configuration section.

## Known limitations

See [known limitations](../../docs/limits/cost-panel.md).

## Development

Test development section.

## Other

Test other section.
```

共享库夹具（`packages/dsh-plugin-shared`，SH0 / SH0b 与 SH1–SH6 的基线底稿）：

```text
# dsh-plugin-shared

简体中文 | [English](README.en.md)

> 当前版本：**v0.16.0**

共享库定位段。

## 安装

共享安装段。

## 功能

共享功能段。

## 消费方式

共享消费方式段。

## 设计约束

共享设计约束段。

## 已知限制

见[已知限制](../../docs/limits/plugin-shared.md)。

## 开发

共享开发段。

## 其他

共享其他段。
```

英文镜像：

```text
# dsh-plugin-shared

[简体中文](README.md) | English

> Current version: **v0.16.0**

Shared library positioning paragraph.

## Installation

Shared installation section.

## Features

Shared features section.

## Usage

Shared usage section.

## Design constraints

Shared design constraints section.

## Known limitations

See [known limitations](../../docs/limits/plugin-shared.md).

## Development

Shared development section.

## Other

Shared other section.
```

根 README 注入：不修改根 `README.md`，只临时创建根 `README.en.md`（底稿为根 `README.md`；R-A 在一级标题后插入英文切换行并保留定位段，R-B 在前言仅保留一级标题与英文切换行，两者均把二级标题改为自定义英文标题，自首个二级标题起其余正文、标题深度序列与围栏代码块保持与根 `README.md` 一致）。存量兼容用例仅改 `packages/dsh-prompt-hub/README.md` 或临时加其英文镜像。

### 插件包 README 目标骨架（packages/dsh-cost-panel）

#### P0 插件包目标骨架成对基线（含全部扩展节）

- 注入配方：临时将 packages/dsh-cost-panel/README.md 与 README.en.md 替换为最小目标骨架夹具：中文 6 节（安装/功能/配置/已知限制/开发/其他）、英文 6 节（Installation/Features/Configuration/Known limitations/Development/Other），顶部切换行、版本 blockquote、定位段、已知限制节指向 ../../docs/limits/cost-panel.md 的相对链接齐全
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：成对目标骨架 6 节齐全时 `docs` 零条目、退出码 0，夹具自身不触发任何条款。

#### P0b 插件包目标骨架成对基线（省略可选节）

- 注入配方：同上夹具，但中英均省略可选节 配置/Configuration 与 其他/Other（仅保留 安装/功能/已知限制/开发 与 Installation/Features/Known limitations/Development）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英同步省略可选的 `配置` / `Configuration` 与 `其他` / `Other` 后仍零条目、退出码 0，验证可省略节缺省不报。

#### P1 定位段缺失（成对文件）

- 注入配方：插件夹具中英两份前言删除版本 blockquote 与定位段，仅保留一级标题、语言切换行与空行（首个二级标题前无任何非切换非空行）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: README.en.md 缺少英文版本 blockquote（期望格式：> Current version: **vX**）
packages/dsh-cost-panel/README.md:5: R-1-CM-DOC-5: 首个二级标题前缺少定位段（除语言切换行外至少一段非空正文）
packages/dsh-cost-panel/README.en.md:5: R-1-CM-DOC-5: 首个二级标题前缺少定位段（除语言切换行外至少一段非空正文）
check:repo失败（3 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自命中 `R-1-CM-DOC-5`「首个二级标题前缺少定位段」（行 5 指向各自首个二级标题）；因注入同时移除了前言里的版本 blockquote，英文另命中既有 `R-1-CM-DOC-10`「缺少英文版本 blockquote」（无行号），如实记录。还原后零条目。

#### P2 首个二级标题前缺一级标题（成对文件）

- 注入配方：插件夹具中英两份删除一级标题 `# dsh-cost-panel`，保留切换行、版本 blockquote 与定位段（两份标题深度序列均从二级标题起）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md:7: R-1-CM-DOC-5: 首个二级标题前缺少一级标题
packages/dsh-cost-panel/README.en.md:7: R-1-CM-DOC-5: 首个二级标题前缺少一级标题
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自命中 `R-1-CM-DOC-5`「首个二级标题前缺少一级标题」（行 7 指向各自首个二级标题）；两份标题深度序列均从 H2 起、彼此一致，无 `R-1-CM-DOC-10` 标题层级命中。

#### P3a 缺必备二级节：安装 / Installation

- 注入配方：插件夹具中英两份各删除 `## 安装` / `## Installation` 整节（标题与正文）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md: R-1-CM-DOC-5: 缺必备二级节「## 安装」
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Installation」
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自命中缺必备节消息并给出对应节名（`## 安装` / `## Installation`）；无其他命中。

#### P3b 缺必备二级节：功能 / Features

- 注入配方：插件夹具中英两份各删除 `## 功能` / `## Features` 整节（标题与正文）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md: R-1-CM-DOC-5: 缺必备二级节「## 功能」
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Features」
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自命中缺必备节消息并给出对应节名（`## 功能` / `## Features`）；无其他命中。

#### P3c 缺必备二级节：已知限制 / Known limitations

- 注入配方：插件夹具中英两份各删除 `## 已知限制` / `## Known limitations` 整节（标题与正文）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md: R-1-CM-DOC-5: 缺必备二级节「## 已知限制」
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Known limitations」
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自命中缺必备节消息并给出对应节名（`## 已知限制` / `## Known limitations`）；因节被删除，不再进入该节 limits 链接判定，无额外链接消息。

#### P3d 缺必备二级节：开发 / Development

- 注入配方：插件夹具中英两份各删除 `## 开发` / `## Development` 整节（标题与正文）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md: R-1-CM-DOC-5: 缺必备二级节「## 开发」
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Development」
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自命中缺必备节消息并给出对应节名（`## 开发` / `## Development`）；无其他命中。

#### P4 额外二级节：/host 说明 / Host notes

- 注入配方：插件夹具中英两份在 `## 其他` / `## Other` 之后各追加一节 `## /host 说明` / `## Host notes`（标题深度序列两份同步 +1 个 H2）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md:33: R-1-CM-DOC-5: 骨架外二级标题「## /host 说明」
packages/dsh-cost-panel/README.en.md:33: R-1-CM-DOC-5: 骨架外二级标题「## Host notes」
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自在追加标题行（33）命中 `R-1-CM-DOC-5`「骨架外二级标题」，分别给出 `## /host 说明` 与 `## Host notes`；其余必备节与顺序不受影响。

#### P5 二级节乱序：功能与安装对调 / Features 与 Installation 对调

- 注入配方：插件夹具中英两份将首两节对调：中文顺序改为 功能→安装→配置→已知限制→开发→其他，英文改为 Features→Installation→Configuration→Known limitations→Development→Other
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md:13: R-1-CM-DOC-5: 二级标题顺序不符：「## 安装」应位于「## 功能」之前
packages/dsh-cost-panel/README.en.md:13: R-1-CM-DOC-5: 二级标题顺序不符：「## Installation」应位于「## Features」之前
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自在第二个标题 `## 安装` / `## Installation`（行 13）命中 `R-1-CM-DOC-5` 顺序不符消息，期望其位于前一个标题 `## 功能` / `## Features` 之前；无缺节或额外节消息。

#### P6 英文标题映射错误：Features → Capabilities

- 注入配方：插件夹具英文把 `## Features` 改为 `## Capabilities`（中文保持 `## 功能`；两份标题深度序列不变）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:13: R-1-CM-DOC-5: 骨架外二级标题「## Capabilities」
packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Features」
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：仅英文命中：行 13 报 `骨架外二级标题「## Capabilities」`，并报 `缺必备二级节「## Features」`（无行号）；中文不受影响。证明英文标题映射错误按目标骨架判出。

#### P7a 中文已知限制节缺 limits 链接

- 注入配方：插件夹具仅中文把 `## 已知限制` 节内链接替换为无链接文本「限制说明见本章正文。」；英文保持正确链接
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md:21: R-1-CM-DOC-5: 「## 已知限制」节内缺少指向 docs/limits/cost-panel.md 的相对链接
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：仅中文在 `## 已知限制` 标题行（21）命中「节内缺少指向 docs/limits/cost-panel.md 的相对链接」；英文链接正确不报。

#### P7b 英文 Known limitations 节缺 limits 链接

- 注入配方：插件夹具仅英文把 `## Known limitations` 节内链接替换为无链接文本「See the limits document in this section.」；中文保持正确链接
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:21: R-1-CM-DOC-5: 「## Known limitations」节内缺少指向 docs/limits/cost-panel.md 的相对链接
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：仅英文在 `## Known limitations` 标题行（21）命中对应英文消息，期望路径为 `docs/limits/cost-panel.md`；中文链接正确不报。

#### P7c limits 链接不在已知限制节内（移至其他节）

- 注入配方：插件夹具仅中文把 limits 链接从 `## 已知限制` 移到 `## 其他`，`## 已知限制` 节内改为无链接文本「本章无链接。」；英文保持正确
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md:21: R-1-CM-DOC-5: 「## 已知限制」节内缺少指向 docs/limits/cost-panel.md 的相对链接
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中文虽在 `## 其他` 节保留了指向 `../../docs/limits/cost-panel.md` 的链接，但 `## 已知限制` 节正文内无该链接，仍在行 21 命中缺失消息；证明判定按已知限制节正文解析而非全文字符串包含。英文保持正确不报。

#### P8 limits 链接目标错误（中英均指向 prompt-hub.md）

- 注入配方：插件夹具中英两份把已知限制节内的相对链接目标由 `../../docs/limits/cost-panel.md` 改为 `../../docs/limits/prompt-hub.md`（目标文件存在，仅路径不等于期望的 docs/limits/cost-panel.md）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.md:21: R-1-CM-DOC-5: 「## 已知限制」节内缺少指向 docs/limits/cost-panel.md 的相对链接
packages/dsh-cost-panel/README.en.md:21: R-1-CM-DOC-5: 「## Known limitations」节内缺少指向 docs/limits/cost-panel.md 的相对链接
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份均把链接目标改为 `../../docs/limits/prompt-hub.md`（该目标文件真实存在，故不报 `R-1-CM-DOC-8` 死链）；中英分别在行 21 命中缺少指向 `docs/limits/cost-panel.md` 的相对链接（规范化后不等于期望路径），证明校验的是解析后的目标路径而非「存在任一 limits 链接」。

### 共享库 README 目标骨架（packages/dsh-plugin-shared）

#### SH0 共享库目标骨架成对基线（含其他节）

- 注入配方：临时将 packages/dsh-plugin-shared/README.md 与 README.en.md 替换为共享库最小目标骨架夹具：中文 7 节（安装/功能/消费方式/设计约束/已知限制/开发/其他）、英文 7 节（Installation/Features/Usage/Design constraints/Known limitations/Development/Other），已知限制节链接 ../../docs/limits/plugin-shared.md
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：共享库目标骨架 7 节齐全时 `docs` 零条目、退出码 0。

#### SH0b 共享库目标骨架成对基线（省略可选节其他）

- 注入配方：共享库夹具中英两份省略可选节 `## 其他` / `## Other`，保留 安装/功能/消费方式/设计约束/已知限制/开发 与对应英文六节
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英同步省略可选 `其他` / `Other` 后仍零条目、退出码 0，验证共享库可省略节缺省不报、且 `其他` 非必备。

#### SH1 缺必备二级节：消费方式 / Usage

- 注入配方：共享库夹具中英两份各删除 `## 消费方式` / `## Usage` 整节
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-plugin-shared/README.md: R-1-CM-DOC-5: 缺必备二级节「## 消费方式」
packages/dsh-plugin-shared/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Usage」
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自命中缺必备节消息并给出 `## 消费方式` / `## Usage`；无其他命中，确认共享库专属必备节。

#### SH2 缺必备二级节：设计约束 / Design constraints

- 注入配方：共享库夹具中英两份各删除 `## 设计约束` / `## Design constraints` 整节
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-plugin-shared/README.md: R-1-CM-DOC-5: 缺必备二级节「## 设计约束」
packages/dsh-plugin-shared/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Design constraints」
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自命中缺必备节消息并给出 `## 设计约束` / `## Design constraints`；无其他命中，确认共享库专属必备节。

#### SH3 二级节乱序：消费方式与设计约束对调 / Usage 与 Design constraints 对调

- 注入配方：共享库夹具中英两份对调 消费方式 与 设计约束（英文对调 Usage 与 Design constraints）：中文顺序变为 安装→功能→设计约束→消费方式→已知限制→开发→其他
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-plugin-shared/README.md:21: R-1-CM-DOC-5: 二级标题顺序不符：「## 消费方式」应位于「## 设计约束」之前
packages/dsh-plugin-shared/README.en.md:21: R-1-CM-DOC-5: 二级标题顺序不符：「## Usage」应位于「## Design constraints」之前
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自在 `## 消费方式` / `## Usage` 标题行（21）命中顺序不符消息，期望其位于 `## 设计约束` / `## Design constraints` 之前；无缺节或额外节消息。

#### SH4 已知限制 / Known limitations 节缺 docs/limits/plugin-shared.md 链接

- 注入配方：共享库夹具中英两份把已知限制节内链接替换为无链接文本（中文「限制说明见本节。」，英文「See the limits document in this section.」）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-plugin-shared/README.md:25: R-1-CM-DOC-5: 「## 已知限制」节内缺少指向 docs/limits/plugin-shared.md 的相对链接
packages/dsh-plugin-shared/README.en.md:25: R-1-CM-DOC-5: 「## Known limitations」节内缺少指向 docs/limits/plugin-shared.md 的相对链接
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英两份各自在已知限制节标题行（25）命中缺少指向 `docs/limits/plugin-shared.md` 的相对链接消息，分别给出 `## 已知限制` 与 `## Known limitations` 节名。

#### SH5 英文标题映射错误：Usage → How to use

- 注入配方：共享库夹具英文把 `## Usage` 改为 `## How to use`（中文保持 `## 消费方式`；标题深度序列不变）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-plugin-shared/README.en.md:17: R-1-CM-DOC-5: 骨架外二级标题「## How to use」
packages/dsh-plugin-shared/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Usage」
check:repo失败（2 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：仅英文命中：行 17 报 `骨架外二级标题「## How to use」`，并报 `缺必备二级节「## Usage」`（无行号）；中文不受影响。证明共享库英文标题映射错误被识别。

#### SH6 缺多个必备二级节：安装/功能/已知限制/开发 与 Installation/Features/Known limitations/Development

- 注入配方：共享库夹具中英两份仅保留 消费方式/设计约束 与 Usage/Design constraints，删除 安装、功能、已知限制、开发 及其英文对应节（标题深度序列两份仍一致）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-plugin-shared/README.md: R-1-CM-DOC-5: 缺必备二级节「## 安装」
packages/dsh-plugin-shared/README.md: R-1-CM-DOC-5: 缺必备二级节「## 功能」
packages/dsh-plugin-shared/README.md: R-1-CM-DOC-5: 缺必备二级节「## 已知限制」
packages/dsh-plugin-shared/README.md: R-1-CM-DOC-5: 缺必备二级节「## 开发」
packages/dsh-plugin-shared/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Installation」
packages/dsh-plugin-shared/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Features」
packages/dsh-plugin-shared/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Known limitations」
packages/dsh-plugin-shared/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Development」
check:repo失败（8 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：中英各报 4 条缺必备节（中文为 安装、功能、已知限制、开发；英文为 Installation、Features、Known limitations、Development），共 8 处；与 `SHARED_README_SKELETON.required` 一致，证明共享库六个必备节全部逐项校验。

### 根 README 成对边界（不改根 README.md）

#### R-A 根 README 成对：自定义二级标题不报 R-1-CM-DOC-5

- 注入配方：不改根 README.md；临时创建根 README.en.md：以根 README.md 为底稿，在一级标题后插入英文切换行 `[简体中文](README.md) | English`，并把全部二级标题改为自定义英文标题（Package list / Setup / Local development / Cross-package config slot contract / Environment），标题深度序列与围栏代码块保持与根 README.md 一致
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:57: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:100: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（5 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：根 `README.md` 未改动；临时根 `README.en.md` 使用自定义英文二级标题（`Package list` 等）且保留定位段。输出中没有 `R-1-CM-DOC-5`（根自定义二级标题不套插件包/共享库骨架），亦无标题层级/围栏代码块不一致；命中的 `README.md: R-1-CM-DOC-10: 缺少切换行` 是根 README 尚未迁移（未含中文切换行）的既有状态，4 条 `R-1-CM-DOC-8` 是根成对后既有 `sh` 代码块首行历史文案 `# 仓库根：装进隔离环境`（中文行 54 / 英文行 57）与 `# 仓库根（递归全量）`（中文行 97 / 英文行 100）的命中，属 design.md Implementation Notes 已登记的既有风险，按边界不修改根 README，如实记录。

#### R-B 根 README 成对：无定位段也不报 R-1-CM-DOC-5（不做根定位段判定）

- 注入配方：不改根 README.md；临时创建根 README.en.md：在一级标题后仅保留英文切换行 `[简体中文](README.md) | English` 与空行，删除原定位段，二级标题改为同 R-A 的自定义英文标题，自首个二级标题起其余正文与根 README.md 一致（标题深度序列与围栏代码块一致）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（5 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：根 `README.md` 未改动；临时根 `README.en.md` 前言仅保留一级标题与英文切换行（删除定位段），二级标题仍为自定义英文标题，标题深度序列与围栏代码块与根 `README.md` 一致。输出仍无 `R-1-CM-DOC-5`，且无缺失定位段或骨架违规消息，证明根 README 成对时不做定位段判定与包骨架判定；其余命中同 R-A（英文镜像行号因少一行定位段而为 54/97）。

### 存量兼容与 5.3 单包选择器观察

#### L0 存量兼容基线：无英文镜像的 9 包（8 插件包 + 共享库）

- 注入配方：无任何注入（全部包仅 README.md，无 README.en.md）；运行 `node scripts/check-repo.mjs docs`
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：无英文镜像时全部 9 包（8 插件包 + 共享库）走存量单语分支，`docs` 退出码 0、零条目，确认现有旧四节/limits 存量 README 兼容通过。

#### L1 存量兼容：单包成对且中英均保留旧四节旧骨架（同时观察 5.3 单包进入成对分支）

- 注入配方：仅对 packages/dsh-prompt-hub 临时加英文镜像：中文 README.md 插入顶部切换行 `简体中文 | [English](README.en.md)`；创建 README.en.md 为同文镜像（英文切换行、`> Current version: **v0.16.0**`、旧四节英文标题 Installation/Development/Features/Other，其余正文与中文一致）；其余 8 包保持无英文镜像
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-prompt-hub/README.md:36: R-1-CM-DOC-5: 二级标题顺序不符：「## 功能」应位于「## 开发」之前
packages/dsh-prompt-hub/README.md: R-1-CM-DOC-5: 缺必备二级节「## 已知限制」
packages/dsh-prompt-hub/README.en.md:36: R-1-CM-DOC-5: 二级标题顺序不符：「## Features」应位于「## Development」之前
packages/dsh-prompt-hub/README.en.md: R-1-CM-DOC-5: 缺必备二级节「## Known limitations」
check:repo失败（4 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：仅临时给 `packages/dsh-prompt-hub` 加英文镜像（中英均保留旧四节旧骨架），`docs` 退出码 1：`R-1-CM-DOC-5` 命中两份文件——中文命中顺序不符（行 36：`## 功能` 应位于 `## 开发` 之前）与缺 `## 已知限制`，英文命中顺序不符（行 36：`## Features` 应位于 `## Development` 之前）与缺 `## Known limitations`；无 `R-1-CM-DOC-10` 等其它命中。证明存在 `README.en.md` 后只按目标骨架判、不再回退旧四节兼容放行（5.2）。同时输出只出现 `packages/dsh-prompt-hub/README.md` 与 `packages/dsh-prompt-hub/README.en.md` 路径，其余 8 个无英文镜像的旧骨架包零条目，说明仅该包进入成对分支、其他包仍走存量分支（5.3）。还原后零条目。

#### L2 存量兼容：无英文镜像单语包临时删除 `## 安装` 节

- 注入配方：仅修改 packages/dsh-prompt-hub/README.md（不创建 README.en.md）：删除 `## 安装` 标题行（第 9 行，保留其余内容）；其余包不变
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-prompt-hub/README.md: R-1-CM-DOC-5: 缺「## 安装」节
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：无英文镜像的单语包仅删除 `## 安装` 标题行（原第 9 行）后，按既有存量分支消息原文命中 `packages/dsh-prompt-hub/README.md: R-1-CM-DOC-5: 缺「## 安装」节`（无行号），退出码 1；未触发任何成对/目标骨架检查（无 `R-1-CM-DOC-10`）。还原后零条目。

#### L3 存量兼容：无英文镜像单语包临时删除 limits 链接

- 注入配方：仅修改 packages/dsh-prompt-hub/README.md（不创建 README.en.md）：删除 `## 其他` 节内含 `docs/limits/prompt-hub.md` 链接的整条 bullet（原第 46 行）；其余包不变
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-prompt-hub/README.md: R-1-CM-DOC-5: 「其他」节未链接 docs/limits/prompt-hub.md
check:repo失败（1 处）
```

- 还原后结果：`node scripts/check-repo.mjs docs` → 退出码 `0`，零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：无英文镜像的单语包仅删除 `## 其他` 节内含 `docs/limits/prompt-hub.md` 链接的整条 bullet（原第 46 行）后，按既有存量分支消息原文命中 `packages/dsh-prompt-hub/README.md: R-1-CM-DOC-5: 「其他」节未链接 docs/limits/prompt-hub.md`（无行号），退出码 1。还原后零条目。

### 5.3 静态豁免列表核对（源码核对）

- 选择器源码：`scripts/check-repo.mjs` 的 `checkDocs()`（第 4480–4519 行）。根路径分支只在 `rootEnExists = fileExists(join(REPO_ROOT, 'README.en.md'))`（4484）为真时调用 `checkReadmePair({ kind: 'root', ... })`（4485–4487）并对两份根 README 调用 `checkDocRefs`（4488–4491），根 README 不进入 `checkPluginSkeleton` / `checkSharedSkeleton` / `checkReadmePreamble`；包循环对每一包计算 `enPath = ${base}/README.en.md`（4495）、`zhExists`（4496）与 `enExists = fileExists(join(REPO_ROOT, enPath))`（4497）：`if (enExists)` 时调用 `checkReadmePair`（4499）并在中文存在时按 `pkg.isShared` 分流 `checkSharedSkeleton` / `checkPluginSkeleton`（4500–4505）；`else if (zhExists)` 时走存量旧四节分支——`README_SECTIONS = ['安装', '开发', '功能', '其他']`（3790）逐节检查（4508–4512）并检查全文包含 `docs/limits/${pkg.short}.md`（4513–4514）。分支条件仅为 `README.en.md` 是否存在，没有按包名、生效日期或包数量维护的豁免列表。
- 包形态来源：`pkg.isShared` 来自 `scripts/lib/repo.mjs` 的 `listPackages()`（第 99–114 行，`isShared: dir === 'dsh-plugin-shared'`，第 111 行），只用于区分插件包与共享库两种目标骨架，不承担兼容豁免。全脚本内 `README.en.md` 出现位置核对：`scripts/check-repo.mjs` 仅见于 `files` 允许集（383）、`ROOT_ALLOWED_FILES`（1951）、双语消息/常量（4130、4241、4245、4255、4268、4280、4288）、`checkDocs()` 分支调用（4484、4486、4490、4495、4497、4517）与坐标判定目标列表（5496）；未见按包名、生效日期或包数量列出的静态豁免表。
- 行为核对：L1 仅给单个包 `dsh-prompt-hub` 临时加英文镜像时，`docs` 输出只出现 `packages/dsh-prompt-hub/README.md` 与 `packages/dsh-prompt-hub/README.en.md` 的 `R-1-CM-DOC-5` 条目，其余 8 个无英文镜像的旧骨架包零条目（仍走存量分支）；P0 / SH0 等单包成对用例也只对目标包触发成对检查。结论：选择器只依赖 `README.en.md` 是否存在，未发现按包名、生效日期或包数量维护的静态豁免列表。

### 汇总

| 项 | 命令 | 退出码 | 关键命中（文件路径与条款） |
| --- | --- | --- | --- |
| P0 插件包目标骨架成对基线（含全部扩展节） | `node scripts/check-repo.mjs docs` | 0 | 零条目 |
| P0b 插件包目标骨架成对基线（省略可选节） | `node scripts/check-repo.mjs docs` | 0 | 零条目 |
| P1 定位段缺失（成对文件） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md:5 (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md:5 (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-10) |
| P2 首个二级标题前缺一级标题（成对文件） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md:7 (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md:7 (R-1-CM-DOC-5) |
| P3a 缺必备二级节：安装 / Installation | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-5) |
| P3b 缺必备二级节：功能 / Features | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-5) |
| P3c 缺必备二级节：已知限制 / Known limitations | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-5) |
| P3d 缺必备二级节：开发 / Development | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-5) |
| P4 额外二级节：/host 说明 / Host notes | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md:33 (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md:33 (R-1-CM-DOC-5) |
| P5 二级节乱序：功能与安装对调 / Features 与 Installation 对调 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md:13 (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md:13 (R-1-CM-DOC-5) |
| P6 英文标题映射错误：Features → Capabilities | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:13 (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md (R-1-CM-DOC-5) |
| P7a 中文已知限制节缺 limits 链接 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md:21 (R-1-CM-DOC-5) |
| P7b 英文 Known limitations 节缺 limits 链接 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.en.md:21 (R-1-CM-DOC-5) |
| P7c limits 链接不在已知限制节内（移至其他节） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md:21 (R-1-CM-DOC-5) |
| P8 limits 链接目标错误（中英均指向 prompt-hub.md） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-cost-panel/README.md:21 (R-1-CM-DOC-5)；packages/dsh-cost-panel/README.en.md:21 (R-1-CM-DOC-5) |
| SH0 共享库目标骨架成对基线（含其他节） | `node scripts/check-repo.mjs docs` | 0 | 零条目 |
| SH0b 共享库目标骨架成对基线（省略可选节其他） | `node scripts/check-repo.mjs docs` | 0 | 零条目 |
| SH1 缺必备二级节：消费方式 / Usage | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-plugin-shared/README.md (R-1-CM-DOC-5)；packages/dsh-plugin-shared/README.en.md (R-1-CM-DOC-5) |
| SH2 缺必备二级节：设计约束 / Design constraints | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-plugin-shared/README.md (R-1-CM-DOC-5)；packages/dsh-plugin-shared/README.en.md (R-1-CM-DOC-5) |
| SH3 二级节乱序：消费方式与设计约束对调 / Usage 与 Design constraints 对调 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-plugin-shared/README.md:21 (R-1-CM-DOC-5)；packages/dsh-plugin-shared/README.en.md:21 (R-1-CM-DOC-5) |
| SH4 已知限制 / Known limitations 节缺 docs/limits/plugin-shared.md 链接 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-plugin-shared/README.md:25 (R-1-CM-DOC-5)；packages/dsh-plugin-shared/README.en.md:25 (R-1-CM-DOC-5) |
| SH5 英文标题映射错误：Usage → How to use | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-plugin-shared/README.en.md:17 (R-1-CM-DOC-5)；packages/dsh-plugin-shared/README.en.md (R-1-CM-DOC-5) |
| SH6 缺多个必备二级节：安装/功能/已知限制/开发 与 Installation/Features/Known limitations/Development | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-plugin-shared/README.md (R-1-CM-DOC-5)×4；packages/dsh-plugin-shared/README.en.md (R-1-CM-DOC-5)×4 |
| R-A 根 README 成对：自定义二级标题不报 R-1-CM-DOC-5 | `node scripts/check-repo.mjs docs` | 1 | README.md (R-1-CM-DOC-10)；README.md:54/97 (R-1-CM-DOC-8)；README.en.md:57/100 (R-1-CM-DOC-8)；无 R-1-CM-DOC-5 |
| R-B 根 README 成对：无定位段也不报 R-1-CM-DOC-5（不做根定位段判定） | `node scripts/check-repo.mjs docs` | 1 | README.md (R-1-CM-DOC-10)；README.md:54/97 (R-1-CM-DOC-8)；README.en.md:54/97 (R-1-CM-DOC-8)；无 R-1-CM-DOC-5 |
| L0 存量兼容基线：无英文镜像的 9 包（8 插件包 + 共享库） | `node scripts/check-repo.mjs docs` | 0 | 零条目 |
| L1 存量兼容：单包成对且中英均保留旧四节旧骨架（同时观察 5.3 单包进入成对分支） | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-prompt-hub/README.md:36 (R-1-CM-DOC-5)；packages/dsh-prompt-hub/README.md (R-1-CM-DOC-5)；packages/dsh-prompt-hub/README.en.md:36 (R-1-CM-DOC-5)；packages/dsh-prompt-hub/README.en.md (R-1-CM-DOC-5) |
| L2 存量兼容：无英文镜像单语包临时删除 `## 安装` 节 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-prompt-hub/README.md (R-1-CM-DOC-5) |
| L3 存量兼容：无英文镜像单语包临时删除 limits 链接 | `node scripts/check-repo.mjs docs` | 1 | packages/dsh-prompt-hub/README.md (R-1-CM-DOC-5) |

### 结论

- 目标骨架判定（`R-1-CM-DOC-5`）对插件包与共享库均按中文/英文两份分别校验：缺定位段、缺一级标题、缺必备节（插件包 4 个必备节与共享库 6 个必备节均已覆盖）、骨架外二级标题、顺序不符、英文标题映射错误、已知限制节缺 limits 链接、链接目标错误与链接不在已知限制节内均按预期命中对应文件与行号；可选节缺省不报。
- 根 README 成对时自定义二级标题与无定位段均未触发 `R-1-CM-DOC-5`；根成对后既有 `R-1-CM-DOC-10` 缺中文切换行与既有 `sh` 代码块首行历史文案 `R-1-CM-DOC-8` 命中属 design.md Implementation Notes 已登记的既有风险，按要求未改根 README，如实记录。
- 存量兼容：无英文镜像时全部 9 包 `docs` 退出码 0、零条目；成对后旧四节旧骨架命中 `R-1-CM-DOC-5` 不回退兼容；单语包缺 `## 安装` 或缺 limits 链接仍按既有 `R-1-CM-DOC-5` 消息原文命中；每项还原后均退出码 0、零条目，无临时 `README.en.md` 或 README 改动残留。
- 5.3：选择器只依赖 `README.en.md` 是否存在（`checkDocs()` 第 4484–4514 行），无按包名、生效日期或包数量维护的静态豁免列表；单包成对用例输出只出现该包路径，其余无英文镜像包仍走存量分支。
- 未发现实现与规格不符；消息形态均为 `<文件>[:<行>]: R-1-CM-DOC-5: <消息>`（`R-1-CM-DOC-10`/`R-1-CM-DOC-8` 附加命中亦为既有形态），注入态退出码 1、还原态退出码 0。

## 3.3 文档引用、坐标与机器解析表单源

- 任务：3.3 文档引用、坐标与机器解析表单源复验
- 完整过程日志：`task-back/impl-3.3-inject.log`（每项注入、命令、退出码、完整输出与还原后验证逐条落盘）；`pnpm lint` / `pnpm fmt:check` 日志：`task-back/impl-3.3-lint.log`、`task-back/impl-3.3-fmt.log`
- 共同注入/还原口径：仅临时创建或修改 README 文件（先备份原 `README.md`，每项结束后立即还原并删除临时 `README.en.md`）；不修改 `scripts/**`、`docs/**`、`packages/**` 源码/`package.json` 与 `tasks.md`。
- 说明：以下「实测输出」均为命令的真实逐字输出；`check:repo失败（N 处）` 为报告末行。

### 基线（还原态）

| 复现命令 | 退出码 | 实测输出 |
| --- | --- | --- |
| `node scripts/check-repo.mjs docs` | `0` | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs coordinates` | `0` | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs packages` | `0` | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs shared` | `0` | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））` |

### 文档引用与坐标（需求 2.7、2.8、2.9）

#### A 包成对英文 README：坏链 / 裸路径 / `sh` 缺工作目录 / 计划期坐标

- 注入配方：临时将 `packages/dsh-cost-panel/README.md` 替换为目标骨架中文夹具（6 节、版本 `v0.16.0`、无围栏代码块）；创建 `packages/dsh-cost-panel/README.en.md` 为对应目标骨架英文夹具（顶部切换行、英文版本 blockquote、6 节齐全、已知限制节链接 `../../docs/limits/cost-panel.md`），并在英文夹具中注入 4 处违规：
  - 第 17 行：`See [broken link](./missing-doc.md).`（坏链）
  - 第 19 行：`Bare path reference: docs/limits/cost-panel.md is mentioned here.`（裸路径引用）
  - 第 21–23 行：` ```sh ` + `pnpm -C packages/dsh-cost-panel build` + ` ``` `（`sh` 代码块首行未声明工作目录）
  - 第 25 行：`Plan coordinate: 计划期坐标：见 00 §3.3。`（计划期坐标）
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:21: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致
packages/dsh-cost-panel/README.en.md:17: R-1-CM-DOC-8: 死链：./missing-doc.md
packages/dsh-cost-panel/README.en.md:19: R-1-CM-DOC-8: 裸路径引用：docs/limits/cost-panel.md
packages/dsh-cost-panel/README.en.md:21: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（4 处）
```

- 复现命令：`node scripts/check-repo.mjs coordinates`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/README.en.md:25: R-1-CM-DOC-2: 计划期坐标：Plan coordinate: 计划期坐标：见 00 §3.3。
check:repo失败（1 处）
```

- 判定/备注：`R-1-CM-DOC-8` 的死链、裸路径、`sh` 首行三条消息与 `R-1-CM-DOC-2` 均指向实际违规文件 `packages/dsh-cost-panel/README.en.md` 及实际行号（17/19/21/25）；英文夹具按目标骨架写齐，未出现 `R-1-CM-DOC-5`；`R-1-CM-DOC-10` 围栏代码块不一致为英文夹具多出注入 `sh` 块所致的附加命中，如实记录。
- 还原后结果：恢复 `packages/dsh-cost-panel/README.md` 原文并删除 `packages/dsh-cost-panel/README.en.md`；`node scripts/check-repo.mjs docs` → 退出码 `0`、零条目；`node scripts/check-repo.mjs coordinates` → 退出码 `0`、零条目（实测输出均为 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。

#### B 根 README.en.md：坏链 / `sh` 缺工作目录 / 计划期坐标（不改根 README.md）

- 注入配方：以根 `README.md` 为底稿创建临时根 `README.en.md`，在一级标题后前言插入英文切换行 `[简体中文](README.md) | English`，标题深度序列与既有围栏代码块保持与 `README.md` 一致；在文末追加坏链 `- [broken link](./missing-root-doc.md)`（第 140 行）、计划期坐标行 `Plan coordinate: 计划期坐标：见 00 §3.3。`（第 142 行）与首行为 `pnpm -C packages/dsh-cost-panel build` 的 `sh` 代码块（第 144 行起）；不改根 `README.md`。
- 复现命令：`node scripts/check-repo.mjs docs`
- 退出码：`1`
- 实测输出：

```text
README.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）
README.en.md:144: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致
README.md:54: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.md:97: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:140: R-1-CM-DOC-8: 死链：./missing-root-doc.md
README.en.md:56: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:99: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
README.en.md:144: R-1-CM-DOC-8: sh 代码块首行未声明工作目录
check:repo失败（8 处）
```

- 复现命令：`node scripts/check-repo.mjs coordinates`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 判定/备注：`R-1-CM-DOC-8` 在根 `README.en.md` 实际命中死链（第 140 行）与 `sh` 首行工作目录（第 144 行；第 56、99 行为镜像既有历史 `sh` 块），符合需求 2.7。根 `README.md:54`/`97` 的 `R-1-CM-DOC-8` 为既有历史 `sh` 块命中，`README.md` 的 `R-1-CM-DOC-10: 缺少切换行（期望精确文本：简体中文 | [English](README.en.md)）` 为根 `README.md` 未含中文切换行（本任务不改根 `README.md`），两者均属 3.1 已登记风险，如实记录；`README.en.md:144` 的 `R-1-CM-DOC-10` 围栏代码块不一致为注入额外 `sh` 块所致的附加命中。根 `README.en.md` 内的计划期坐标行未产生任何 `R-1-CM-DOC-2`（`coordinates` 退出码 `0`、零条目），确认根 README 不进入坐标判定面。
- 还原后结果：删除临时根 `README.en.md`；`node scripts/check-repo.mjs docs` → 退出码 `0`、零条目；`node scripts/check-repo.mjs coordinates` → 退出码 `0`、零条目（实测输出均为 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。

### 机器解析表单源（需求 6.1–6.5）

#### C1 根 README.en.md（仅英文镜像）写入错误包清单行

- 注入配方：以根 `README.md` 为底稿创建临时根 `README.en.md`（插入英文切换行 `[简体中文](README.md) | English`），将包清单表中 `[packages/dsh-cost-panel](packages/dsh-cost-panel/README.md)` 行替换为不存在的 `[packages/dsh-ghost](packages/dsh-ghost/README.md)` 行（英文表缺真实包 `dsh-cost-panel`、多出 `dsh-ghost`，若被解析应触发两条 `R-2-CM-PKG-4`）；不改根 `README.md`。
- 表形态核对（按 `readmePackageDirs()` 同款表行正则从 `README.en.md` 提取包目录）：
  - 复现命令：`node -e "const fs=require('fs');const t=fs.readFileSync('README.en.md','utf8');console.log([...t.matchAll(/^\|[ \t]*\[packages\/([\w.-]+)\]\(/gm)].map(m=>m[1]).sort().join(','))"`
  - 退出码：`0`
  - 实测输出：

```text
dsh-figma-mcp,dsh-ghost,dsh-git-worktree,dsh-open-design-mcp,dsh-open-in-editor,dsh-plugin-shared,dsh-prompt-hub,dsh-session-notification,dsh-ui-plus
```

- 复现命令：`node scripts/check-repo.mjs packages`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 判定/备注：英文镜像表行实际命中解析表形态（提取到 9 个目录，含 `dsh-ghost`、缺 `dsh-cost-panel`），但 `packages` 段输出与基线逐字一致（零条目、退出码 0），英文镜像不进入解析面。
- 还原后结果：删除临时根 `README.en.md`；`node scripts/check-repo.mjs packages` → 退出码 `0`、零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。

#### C2 共享库 README.en.md 写入错误导出使用方表行

- 注入配方：创建临时 `packages/dsh-plugin-shared/README.en.md`，含解析表形态表头 `| 导出 | 消费包 | 消费文件 |` 与两行错误数据：`ActionRow` 的消费包错写为 `dsh-prompt-hub`；新增不存在的 `GhostExport` 行（若被解析应触发 `R-2-CM-SHARE-4`）；不改中文 `README.md`。
- 注入表行核对（`grep -n '^|' packages/dsh-plugin-shared/README.en.md`，退出码 `0`）：

```text
7:| 导出 | 消费包 | 消费文件 |
8:| --- | --- | --- |
9:| `ActionRow` | `dsh-prompt-hub` | `packages/dsh-prompt-hub/src/client/index.ts` |
10:| `GhostExport` | 无 | — |
```

- 复现命令：`node scripts/check-repo.mjs shared`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 判定/备注：英文镜像含可被 `parseShareRegistry()` 识别的 `| 导出 |` 表头与错误使用方行，但 `shared` 段输出与基线逐字一致（零条目、退出码 0），英文镜像不进入解析面。
- 还原后结果：删除临时 `packages/dsh-plugin-shared/README.en.md`；`node scripts/check-repo.mjs shared` → 退出码 `0`、零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。

#### C3 破坏中文根 README.md 包清单表行（`R-2-CM-PKG-4` 仍报）

- 注入配方：将根 `README.md` 包清单表中的 `[packages/dsh-cost-panel](packages/dsh-cost-panel/README.md)` 行替换为不存在的 `[packages/dsh-ghost](packages/dsh-ghost/README.md)` 行（缺真实包 + 多出不存在包）。
- 复现命令：`node scripts/check-repo.mjs packages`
- 退出码：`1`
- 实测输出：

```text
README.md: R-2-CM-PKG-4: 包清单表缺 packages/dsh-cost-panel（新增或改名包须同批登记根 README 与 docs/limits）
README.md: R-2-CM-PKG-4: 包清单表登记的 packages/dsh-ghost 不存在
check:repo失败（2 处）
```

- 还原后结果：恢复根 `README.md` 原文；`node scripts/check-repo.mjs packages` → 退出码 `0`、零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。

#### C4 根 README.md 包清单表解析不出任何包行（`R-2-CM-PKG-4` 判定无法执行仍报）

- 注入配方：删除根 `README.md` 包清单表中全部以 `| [packages/<目录>](packages/<目录>/README.md)` 开头的表行（9 行；表头与分隔行保留），使解析不到任何包行。
- 复现命令：`node scripts/check-repo.mjs packages`
- 退出码：`1`
- 实测输出：

```text
README.md: R-2-CM-PKG-4: 包清单表解析不到任何包行（判定无法执行：表行须写成 `| [packages/<目录>](packages/<目录>/README.md) |`）
check:repo失败（1 处）
```

- 还原后结果：恢复根 `README.md` 原文；`node scripts/check-repo.mjs packages` → 退出码 `0`、零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。

#### C5 破坏共享库中文 README.md 导出使用方清单表（`R-2-CM-SHARE-4` 仍报）

- 注入配方：将 `packages/dsh-plugin-shared/README.md` 导出使用方清单表的 `ActionRow` 行消费包改为 `dsh-prompt-hub`，并在其后插入不存在的 `GhostExport` 行（`| \`GhostExport\` | 无 | — |`）。
- 复现命令：`node scripts/check-repo.mjs shared`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-plugin-shared/README.md: R-2-CM-SHARE-4: 导出「ActionRow」的使用方清单登记为「dsh-prompt-hub」，实际导入为「dsh-cost-panel、dsh-figma-mcp、dsh-open-design-mcp」
packages/dsh-plugin-shared/README.md: R-2-CM-SHARE-4: 使用方清单登记的「GhostExport」不在共享包导出面内
check:repo失败（2 处）
```

- 还原后结果：恢复 `packages/dsh-plugin-shared/README.md` 原文；`node scripts/check-repo.mjs shared` → 退出码 `0`、零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。

### 汇总

| 项 | 命令 | 退出码 | 关键命中 / 结果 |
| --- | --- | --- | --- |
| 基线 `docs` / `coordinates` / `packages` / `shared` | 各对应命令 | 0 | 零条目 |
| A 包成对英文 README 注入坏链、裸路径、缺工作目录 `sh`、计划期坐标 | `docs` / `coordinates` | 1 / 1 | packages/dsh-cost-panel/README.en.md:17/19/21（`R-1-CM-DOC-8`）、:21（`R-1-CM-DOC-10` 附加）、:25（`R-1-CM-DOC-2`） |
| B 根 README.en.md 注入坏链、缺工作目录 `sh`、计划期坐标 | `docs` / `coordinates` | 1 / 0 | README.en.md:140/144（`R-1-CM-DOC-8`）、:144（`R-1-CM-DOC-10` 附加）；根无 `R-1-CM-DOC-2`（coordinates 零条目） |
| C1 根 README.en.md 错误包清单行 | `packages` | 0 | 零条目，与基线一致 |
| C2 共享库 README.en.md 错误导出使用方行 | `shared` | 0 | 零条目，与基线一致 |
| C3 根 README.md 包清单表行破坏 | `packages` | 1 | README.md（`R-2-CM-PKG-4`）2 条 |
| C4 根 README.md 包清单表解析不到任何包行 | `packages` | 1 | README.md（`R-2-CM-PKG-4`）1 条 |
| C5 共享库 README.md 导出使用方表破坏 | `shared` | 1 | packages/dsh-plugin-shared/README.md（`R-2-CM-SHARE-4`）2 条 |
| 还原后合并校验 | `node scripts/check-repo.mjs docs coordinates packages shared` | 0 | 零条目（`check:repo通过（扫描 4 段 / 9 包（插件包 8 + 源码直出共享库 1））`） |

### 结论

- 文档引用与坐标：成对包英文 README 的坏链、裸路径引用、`sh` 首行工作目录（`R-1-CM-DOC-8`）与计划期坐标（`R-1-CM-DOC-2`）均指向 `packages/dsh-cost-panel/README.en.md` 的实际行号；英文夹具无 `R-1-CM-DOC-5` 附加命中，`R-1-CM-DOC-10` 附加命中由多出的注入围栏代码块导致。根 README 成对时 `R-1-CM-DOC-8` 命中根 `README.en.md` 的坏链与 `sh` 块，根 `README.md` 既有历史 `sh` 命中与缺中文切换行（3.1 已登记风险）如实记录；根 `README.en.md` 的计划期坐标不产生 `R-1-CM-DOC-2`，确认根 README 不进入坐标判定面。
- 机器解析表单源：仅英文镜像（根 `README.en.md` 错误包清单行/表、共享库 `README.en.md` 错误导出使用方表行）变化时，`packages` / `shared` 输出与基线逐字一致（退出码 0、零条目）；破坏中文源表时，`R-2-CM-PKG-4`（包清单缺包、登记不存在包、解析不到任何包行）与 `R-2-CM-SHARE-4`（使用方登记与实况不一致、登记不存在导出）仍按既有消息报错（退出码 1）。各用例还原后均回到基线（退出码 0、零条目）。
- 最终工作区：无临时 `README.en.md` 或 README 注入改动残留（`git status --porcelain` 仅 `negative-matrix.md` 修改与 `impl-3.3.md` 新增）；`node scripts/check-repo.mjs docs coordinates packages shared` 退出码 0；`pnpm lint` 退出码 0、`pnpm fmt:check` 退出码 0。未发现实现与规格不符。

## 3.4 文件白名单

- 任务：3.4 文件白名单注入复验
- 完整过程日志：`task-back/impl-3.4-inject.log`（基线、每项注入、命令、退出码、完整输出、还原与 `cmp` 结果逐条落盘）；`pnpm lint` / `pnpm fmt:check` 日志：`task-back/impl-3.4-lint.log`、`task-back/impl-3.4-fmt.log`
- 共同注入/还原口径：只临时创建根 `README.en.md`、根未允许探测文件/目录与临时修改单个包 `packages/dsh-cost-panel/package.json` 的 `files` 数组；`package.json` 先备份原字节（sha256 `a1c4f6df901d0bb77d68b714fdcefa346c8221c608495381b9beba8ae80e883b`），每项结束后从备份还原并以 `cmp` 确认逐字节一致；不修改 `scripts/**`、`docs/**`、包源码、`tasks.md` 与其他包清单。
- 说明：以下「实测输出」均为命令的真实逐字输出；`check:repo失败（N 处）` 为报告末行。

### 基线（还原态）

| 复现命令 | 退出码 | 实测输出 |
| --- | --- | --- |
| `node scripts/check-repo.mjs root` | `0` | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs package-json` | `0` | `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））` |

### 根目录白名单（需求 8.1、8.2）

#### A 根 `README.en.md` 放行（`R-1-CM-RT-11` 零条目）

- 注入配方：在仓库根创建 `README.en.md`，内容为单行 `# Probe README.en.md`。
- 复现命令：`node scripts/check-repo.mjs root`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 还原后结果：删除根 `README.en.md`；`node scripts/check-repo.mjs root` → 退出码 `0`、零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：根 `README.en.md` 不报 `R-1-CM-RT-11`，退出码 0、零条目。

#### B 根未允许文件与一级目录命中（`R-1-CM-RT-11` 现行消息）

- 注入配方：在仓库根创建未允许文件 `rt11-probe-file.txt`（内容单行 `probe`）与未允许一级目录 `rt11-probe-dir/a.txt`（内容单行 `probe`）。
- 复现命令：`node scripts/check-repo.mjs root`
- 退出码：`1`
- 实测输出：

```text
rt11-probe-dir/: R-1-CM-RT-11: 仓库根出现白名单之外的目录
rt11-probe-file.txt: R-1-CM-RT-11: 仓库根出现白名单之外的条目
check:repo失败（2 处）
```

- 分项核对：
  - 仅保留未允许目录（先删除 `rt11-probe-file.txt`）：`node scripts/check-repo.mjs root` → 退出码 `1`

```text
rt11-probe-dir/: R-1-CM-RT-11: 仓库根出现白名单之外的目录
check:repo失败（1 处）
```

  - 删除 `rt11-probe-dir` 后：`node scripts/check-repo.mjs root` → 退出码 `0`、零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 还原后结果：已删除 `rt11-probe-file.txt` 与 `rt11-probe-dir/`；根目录 `ls -1` 核对无 `rt11-probe*` 与 `README.en.md` 残留；`node scripts/check-repo.mjs root` 退出码 `0`、零条目。

### 包 `files` 白名单（需求 8.3、8.4）

#### C 包 `files` 加入 `README.en.md` 放行（`R-1-CM-RT-10` 零条目）

- 注入配方：备份 `packages/dsh-cost-panel/package.json` 原字节（sha256 `a1c4f6df901d0bb77d68b714fdcefa346c8221c608495381b9beba8ae80e883b`）后，在其 `files` 数组的 `"README.md"` 后插入 `"README.en.md"`；注入后 `files` 为 `["lib", "locale", "cordis.patch.yml", "README.md", "README.en.md"]`。
- 复现命令：`node scripts/check-repo.mjs package-json`
- 退出码：`0`
- 实测输出：

```text
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
```

- 还原后结果：从备份还原 `packages/dsh-cost-panel/package.json`，`cmp` 与原备份逐字节一致（`IDENTICAL`），还原后 sha256 仍为 `a1c4f6df901d0bb77d68b714fdcefa346c8221c608495381b9beba8ae80e883b`；`node scripts/check-repo.mjs package-json` → 退出码 `0`、零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- 判定/备注：`files` 含 `README.en.md` 不报 `R-1-CM-RT-10`，退出码 0、零条目。

#### D 包 `files` 注入未允许条目 `src` 命中（`R-1-CM-RT-10` 现行消息）

- 注入配方：在同一包 `packages/dsh-cost-panel/package.json` 的 `files` 数组同时加入 `"README.en.md"` 与未允许条目 `"src"`（`"README.md"` 后依次插入）；注入后 `files` 为 `["lib", "locale", "cordis.patch.yml", "README.md", "README.en.md", "src"]`。
- 复现命令：`node scripts/check-repo.mjs package-json`
- 退出码：`1`
- 实测输出：

```text
packages/dsh-cost-panel/package.json: R-1-CM-RT-10: `files` 出现不允许的条目 src
check:repo失败（1 处）
```

- 判定/备注：双向判定清晰——同一 `files` 中 `README.en.md` 放行不报条目，仅未允许条目 `src` 命中现行消息「`files` 出现不允许的条目 src」，报告文件为 `packages/dsh-cost-panel/package.json`、退出码 1。
- 还原后结果：从备份还原 `packages/dsh-cost-panel/package.json`，`cmp` 与原备份逐字节一致（`IDENTICAL`），还原后 sha256 仍为 `a1c4f6df901d0bb77d68b714fdcefa346c8221c608495381b9beba8ae80e883b`；`node scripts/check-repo.mjs package-json` → 退出码 `0`、零条目（`check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。

### 汇总

| 项 | 命令 | 退出码 | 关键命中 / 结果 |
| --- | --- | --- | --- |
| 基线 `root` / `package-json` | 各对应命令 | 0 / 0 | 零条目 |
| A 根 `README.en.md` | `root` | 0 | 零条目，不报 `R-1-CM-RT-11` |
| B 根 `rt11-probe-file.txt` + `rt11-probe-dir/a.txt` | `root` | 1 | 2 条：`rt11-probe-dir/`「仓库根出现白名单之外的目录」、`rt11-probe-file.txt`「仓库根出现白名单之外的条目」 |
| B 仅 `rt11-probe-dir/a.txt` | `root` | 1 | 1 条：`rt11-probe-dir/`「仓库根出现白名单之外的目录」 |
| C 包 `files` 含 `README.en.md` | `package-json` | 0 | 零条目，不报 `R-1-CM-RT-10` |
| D 包 `files` 含 `README.en.md` + `src` | `package-json` | 1 | 1 条：`packages/dsh-cost-panel/package.json`「`files` 出现不允许的条目 src」 |
| 还原后合并校验 | `node scripts/check-repo.mjs root package-json` | 0 | 零条目（`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`） |

### 结论

- 根目录白名单：根存在 `README.en.md` 时 `R-1-CM-RT-11` 零条目、退出码 0；根出现未允许文件 `rt11-probe-file.txt` 与未允许一级目录 `rt11-probe-dir/` 时分别按现行消息「仓库根出现白名单之外的条目」与「仓库根出现白名单之外的目录」命中、退出码 1，删除后回到零条目、退出码 0，无残留。
- 包 `files` 白名单：`packages/dsh-cost-panel/package.json` 的 `files` 含 `README.en.md` 时 `R-1-CM-RT-10` 零条目、退出码 0；同一次注入同时含 `README.en.md` 与 `src` 时仅 `src` 按现行消息「`files` 出现不允许的条目 src」命中、退出码 1，`README.en.md` 不报条目；每次还原均与备份 `cmp` 逐字节一致（sha256 复原为 `a1c4f6df901d0bb77d68b714fdcefa346c8221c608495381b9beba8ae80e883b`）。
- 最终工作区：根无探测文件/目录或 `README.en.md` 残留；`node scripts/check-repo.mjs root package-json` 退出码 0、零条目；`pnpm lint` 退出码 0、`pnpm fmt:check` 退出码 0；`git status --porcelain` 仅 `negative-matrix.md` 修改与 `impl-3.4.md` 新增（`.log` 被忽略不列）。未发现实现与规格不符。
