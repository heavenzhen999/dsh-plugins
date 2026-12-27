STATUS: complete
VERDICT: NEEDS_FIXES
MODE: independent

# 任务图合理性评审（轻量 · 五项）

只查：隐藏前置/缺失搭建、依赖与 `(P)` 排序、边界归属、粒度与可验证交付物、需求-设计-任务矛盾。未修改 requirements / design / tasks 任何一行。

## 1 波 3「无文件交集」不成立：standards 同一文件被多车道写
- 问题：任务 5/8/9/10 的回填与任务 13 的条款改写都落在 `docs/standards/1-host-配置与设置.md`（CFG-3/4/5 同文件），波 3 却声明「与波 1、波 2 无文件交集，可最先做」；任务 8 与 13 同改 CFG-3 的判定方式行且互无依赖。
- 证据：tasks.md:14、:62、:89、:98、:108、:137；该文件同时承载 `R-1-HS-CFG-3/4/5/6`（grep 实测），故车道③（任务 8）与波 3（任务 13）必然撞同一段文字。
- 建议：条款回填收敛为一条串行任务（或挂在任务 13 之后），给 5/8/9/10 与 13 之间补 `_Depends:`，删掉「无文件交集」这一句。

## 2 `docs/门禁规范.md` §1 的 RS- 与 CFG- 承载描述没有任务承接
- 问题：design 的 Modified Files 把 §1 中 `R-1-CM-RS-`、`R-1-HS-CFG-`、`R-1-CM-DOC-6` 三处文字列为需求 1/2/10/11 的落点，但任务 13 只写 CFG-3 口径行与 DOC-6 行（并明说状态列不改）；A1/A2/A4/A5/A9/A10 落地后行内「组合入口 / 间接出境 / 跨函数捕获 / 单一常量 …不判」的描述全部陈旧，无任务改。
- 证据：design.md:146；docs/门禁规范.md:21（RS- 行）、:23（CFG- 行，现文写「CFG-5 的组合入口、CFG-6 的间接出境不判」）；tasks.md:139。
- 建议：单列一条「归属表行同步」任务（逐行列出要改的四行），或并入任务 13 并写明逐行范围与状态列是否改。

## 3 回填面超出 design 的 This Spec Owns / File Structure Plan
- 问题：任务 2、6 写 `docs/standards/1-common-规则集承载.md`，任务 3 写 `2-common-插件包骨架.md`，任务 7 写 `1-common-命名与目录.md`，任务 5/8/9/10 写 `1-host-配置与设置.md`；design 只把两份 standards 文件列为己方所有，任务面比 design 声明的边界大。
- 证据：design.md:35（Owns 只列 1-host-配置与设置 + 1-common-注释与文档）、:131-132、:144-145；tasks.md:38、:46、:62、:80、:89。
- 建议：在 design 的 Owns 与 Modified Files 补这四行文件（或在 tasks 侧收窄 12.1/12.2 的回填范围），否则逐任务评审会按越界判红。

## 4 任务 10 跨两条车道却不是显式集成任务
- 问题：任务 10 同时动 `scripts/check-repo.mjs` 与 `scripts/lib/cfg-ast.mjs`（新增 `defaultTokensOf`），两条边界分属车道④与③，与「四条并行车道，文件面互斥」矛盾；任务卡形态是普通实现任务，不是集成任务。
- 证据：tasks.md:110（`_Boundary: CheckRepoConfigDefaults, CfgAstSchemaDefaults_`）、:111（`_Depends: 8, 9`）、:17-22（车道定义）。
- 建议：把 `defaultTokensOf` 原语放进任务 8（同文件、同车道），任务 10 只留 check-repo.mjs 的判定；或显式标为跨边界集成任务并写明只读原语的契约。

## 5 任务 12 的判法比需求宽，会误报裸包名
- 问题：任务 12 只写「首段命中 `^dsh-[a-z0-9-]+$` 即按形态违规报」，丢了 design 的「token 须以已知扩展名收尾」收窄与需求 8.3 的「包名形态不判」；照此实现，注释里裸写 `dsh-figma-mcp` 也会被报，判据宽于条款。
- 证据：tasks.md:125 vs requirements.md:126（8.1 要求 `dsh-<包>/src/…` 形态）、requirements.md:128（8.3 包名形态不判）、design.md:666（收窄理由）。
- 建议：任务卡补「token 须形如 `dsh-<包>/<路径>` 且以已知扩展名收尾」，并把 8.3 的不判清单逐项对应到实现分支上。

## 6 任务 4 粒度过大，与 15.1 的逐组件核对不齐
- 问题：一个任务含 design 两个组件（`isSinkCall()` 出口形态 + `secretEgressHits()` 派生绑定三条路径），外加 `SINK_NAMES` 扩面与三例负例；15.1 要「逐组件核落点」，任务层却无法单独勾选这两个组件。
- 证据：tasks.md:51-56；design.md:407-441（两节）、:438（明确「先补出口，再改数据流」）。
- 建议：拆成「出口形态」与「派生绑定」两条任务，保留现有先后顺序依赖，各自一例可重放负例。

## 7 边界命名与 design 组件名不对应，一个标签覆盖两个组件
- 问题：`_Boundary` 全用自造名（StandardsS5 / SrcScanRoutes / CfgAstEgress / CheckRepoDocs …），与 design 组件名不同名；`CheckRepoConfigDefaults` 同时用在任务 9（`defaultConfig` 组合入口）与任务 10（回退同源放行）两个不同组件上，按标签核边界重叠会得出错的结论。
- 证据：tasks.md:100、:110；design.md:257-269（组件表 11 行）；tasks.md:162 又写「13 个组件」，与表行数不一致。
- 建议：边界名改用 design 组件名；任务 10 用独立边界名；15.1 的组件计数口径统一（表 11 行 vs 逐组件小节 13 节）二选一。

## 已核对无问题项
需求 ID 全覆盖（12 组、各分项均至少出现在一个任务里）；design 11 个组件均有任务承接；A9 与 A15① 的存量前置顺序正确（任务 1→5、11→12，与 design 的「先清存量再落判据」一致）；收尾三票形态合规（非可选、非并行、V1 结论三选一、V3 首行 RC 末行退出码）。
