# 调研与设计决策

## 概要

- **功能**：`20261215-locale-meta-gates`
- **调研范围**：扩展（既有 `package-json` 门禁段的判据与两条框架层条款）
- **关键发现**：
  - `scripts/check-repo.mjs` 的 `checkPackageJson()` 用 `hasClientHalf()` 分档出产物键，再用 `expectedKeys` 判必齐键与多余键；`./locale/*.json` 是资源键而非产物键，不能混入 `types` / `default` 双键循环。
  - `files` 允许集在 `checkPackageJson()` 末尾硬编码，追加 `locale` 即可；该段只判允许集，不判完整性。
  - 宿主读取插件展示名的唯一入口是包导出的 `locale/*.json`（`meta.title` / `meta.description`），并要求 locale 文件进入发布包的 `files`；契约路径固定为 `./locale/*.json`。

## 调研日志

### 既有 package-json 门禁段
- **背景**：需要在不改变既有 exports 键集分档与输出形态的前提下放行 locale 资源键。
- **参考来源**：`scripts/check-repo.mjs` 的 `checkPackageJson()`、`SEGMENTS['package-json']`；`scripts/lib/repo.mjs` 的 `listPackages()` / `hasClientHalf()` / `dirExists()`。
- **发现**：`pkg.isShared` 走单独分支；非共享包按 `hasClientHalf()` 得出 `productKeys`，`expectedKeys = [...productKeys, './src/*', './package.json']`；随后对 `productKeys` 判 `types` / `default` 双键与产物指向。`files` 白名单是 `lib / cordis.patch.yml / README.md / assets / SKILL.md`。
- **影响**：在同一个函数里把「必齐键」与「允许键」拆开：允许键增加 `./locale/*.json`，`./locale/*.json` 只做目标值校验与 `locale/` 目录存在时的必齐检查，不进入产物键循环。

### 规则修订与门禁元断言
- **背景**：两条条款都是框架层不变量档，改动必须同时满足 `docs/规范维护.md` 与 `check-standards` 的元断言。
- **参考来源**：`docs/规范维护.md` §2.4（修订既有条款）；`docs/门禁规范.md` §1 的 `R-1-CM-RT-` 归属行；`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-2` / `-10` 条目。
- **发现**：修订不新增条款编号，语义变更保留修订说明与原口径括注；条款必须带「机械判定。」首句、判定方式与负例复验；归属表已有 `package-json` 段承载，无需新增门禁步骤或改动归属命令。
- **影响**：只改这两条条款的正文、判定方式、负例复验，并在同一提交改判据；不新增条款、不改 `docs/门禁规范.md` 的归属表。

### 宿主 locale 元数据契约
- **背景**：确认 `./locale/*.json` 的键名与目标路径是宿主固定约定。
- **参考来源**：DSH 已安装文档 `host-plugin.md`（Display metadata 节）；旧 spec `20261214-config-page-design-alignment` 的设计与阻断记录。
- **发现**：插件详情页读取导出的 `locale/*.json`；推荐 `locale/en.json` 为入口并补 `locale/zh.json`；`files` 中保留 locale 文件；缺少展示元数据时回落包名。旧 spec 任务 3.5 的阻塞正是两条门禁不允许该导出键与 `files` 项。
- **影响**：允许键只认 `./locale/*.json`，目标值必须为 `./locale/*.json`；不引入其他键名、不校验 JSON 内容。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 扩展既有 `checkPackageJson()`（选定） | 在现有 package-json 段内加 locale 键的允许集、目标校验与条件必齐 | 改动面最小，输出与分档逻辑沿用既有实现 | 同函数内分支略增，需小心不与产物键循环混淆 | 符合最小实现与本仓判据所在段 |
| 新增独立 locale 检查段 | 新段独立遍历包检查 locale | 隔离好 | 新增段要接 `SEGMENTS`、门禁归属与调用面，超出需求 | 否决 |
| 新增通用资源键机制 | 把所有静态资源键抽象成表 | 未来可扩展 | 当前只有 `./locale/*.json` 一个需求，属推测性抽象 | 否决 |

## 设计决策

### 决策：必齐键集与允许键集分离
- **背景**：有 `locale/` 目录的包必须声明导出键，无 `locale/` 的包不强制；同时未知键仍要保持拒绝。
- **考虑过的备选**：① 把 `./locale/*.json` 加入 `expectedKeys`（会让无 locale 的包全被报缺键）；② 仅在出现 `locale/` 时临时追加允许键（会让允许集随目录变化，且无 locale 的包声明该键会被误报多余）。
- **选定的做法**：必齐键集保持现有分档不变；允许键集 = 必齐键集 + `./locale/*.json`；另做两条条件判定——键存在时校验目标值，包根存在 `locale/` 目录时要求键存在。
- **理由**：同时满足 1.1–1.5 与 2.1–2.2，且不改动既有产物键校验。
- **取舍**：多出 `dirExists` 判断与一个独立校验分支，换来实现简单、不扩散抽象。
- **后续事项**：实现时用负例分别验证缺失 key、错误 target、多余未知键与产物键回归。

### 决策：`files` 只加允许项，不做完整性校验
- **背景**：需求 3.1–3.2 只要求允许 `locale` 且继续拦截 `src` / `tests` 等。
- **考虑过的备选**：① 同时检查有 `locale/` 时必须列出 `locale`；② 只加允许集。
- **选定的做法**：只把 `locale` 加入白名单 `allowed`，不新增存在性 / 完整性校验。
- **理由**：`R-1-CM-RT-10` 的职责是「禁止 src/tests」，完整性由功能面 spec 的打包断言覆盖；避免把职责扩成第二条规则。
- **取舍**：遗漏 `files` 的包不会被该条拦截，但功能面有独立验证兜底。
- **后续事项**：功能面 spec 验证打包清单包含 locale。

### 决策：条款就地修订，不新增条款
- **背景**：规则面要求改动有条款承载，且避免新增编号与维护两份事实源。
- **选定的做法**：在 `R-1-CM-RT-2` 与 `R-1-CM-RT-10` 原条目内改写条款正文、判定方式与负例复验，保留原口径括注。
- **理由**：与现有修订惯例一致，`check-standards` 只需识别既有条款，无需改索引与门禁归属。
- **取舍**：原条款文本变长，但避免出现「旧条款另有新条款」的双口径。
- **后续事项**：负例复验写实测消息段与日期。

## 风险与缓解

- 产物键校验被无意放宽 — 负例验证 `.` / `./client` 的缺 `types` / 错指向仍报 `R-1-CM-RT-2`。
- 允许集随 `expectedKeys` 一起输出导致报错消息误导 — 多余键提示的键集按允许键集列出，或分别表述；实现后核对消息段。
- 负例复验的临时改动残留 — 每次注入后立即还原，提交前确认 `git diff` 只含规则面两文件。
- 兄弟 spec 目录 `20261215-plugin-display-meta` 仅有 `brief.md` 时，`check-repo` 的 `spec` 段会报缺少 `spec.json` — 这是 discovery 阶段多 spec 分解的已知中间态；在跑全量门禁或提交规则面之前，先完成该 spec 的初始化（不属本 spec 改动面）。

## 参考资料

- `docs/standards/1-common-工程基线.md`：`R-1-CM-RT-2`、`R-1-CM-RT-10`
- `docs/规范维护.md` §2.4：修订既有条款
- `docs/门禁规范.md` §1、§2：`R-1-CM-RT-` 归属与负例要求
- `scripts/check-repo.mjs`：`checkPackageJson()`、`SEGMENTS['package-json']`
- DSH 已安装文档 `host-plugin.md`：Display metadata 节
- `.kiro/specs/20261214-config-page-design-alignment/design.md`：需求 12 延后记录
