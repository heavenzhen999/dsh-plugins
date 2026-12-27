## Verdict
NEEDS_WORK

## 硬伤（必须改）
- `docs/standards/2-client-配置项形态.md:30` — 实测依据与现场不符：该句称 `grep -rn "heaven\.plugins\.settings\.item" packages --include=*.ts` 的 41 行命中「分布在共享包常量 `PLUGINS_SETTINGS_ITEM_SLOT`（`.../slot-names.ts`）、聚合注册函数 `registerPluginsSettingsCard`（`.../behaviors/plugins-settings-seat.ts`）与各包的注册点」。实测该 seat 文件对该 grep **零命中**（该文件里的字面量是 `heaven-plugins`，`heaven.plugins.settings.item` 只经常量导入）；且 41 行的实际构成是 `src/**` 16 行 + `tests/**` 17 行 + `lib/types/**` 8 行，句中「各包的注册点」把测试断言与编译产物一并算成注册点。证据句描述了命令输出里没有的分布，属「实测依据与现场不符」。
  - 建议改法：拆成两句事实——「命中集中在共享包常量 `PLUGINS_SETTINGS_ITEM_SLOT`（`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:15`）与各包 `src/client` 的注册点（另有 `tests/**` 断言与 `lib/types/**` 产物中的同名字面量）；聚合注册函数 `registerPluginsSettingsCard` 定义在 `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:217`，其调用方即上述注册点」；「聚合 Tab 与自有 list 子槽仍在用，属待迁移现状」的结论可保留（由各包 `src/client` 注册点支撑，与现场一致）。

## 建议（可不改，说明理由）
1. `2-client-配置项形态.md:30` 的「41 行命中」属 `../规范维护.md` §6.7 所说的现状计数：迁移推进即漂移，且没有断言守它。建议去掉数字（写成「多个包仍在使用」）或显式标注为带日期的基线读数。**不按硬伤计**的理由：`docs/standards/1-client-locales与样式.md:50` 已有「基线读数：…5 条」的同类先例，§6.7 也给「阶段性读数」留了口子；但请与硬伤那句一并改，否则数字与错误的分布描述捆在一起。
2. `2-client-配置项形态.md:18` CFG-1 判定方式把扫描对象写成「槽名字面量与 key 构造」，而 CFG-2（:28）写的是「字面量与常量」。若后续按包槽改走共享常量（如 `PLUGINS_BUNDLE_CONFIG_SLOT`），纯字面量扫描会漏判。建议与 CFG-2 对齐为「字面量与常量」。理由：现在仓内两处槽名零使用，实时无漏判，属预防性对齐。
3. `2-client-配置项形态.md:26`/`:28` CFG-2 的条款与判定方式以「共享包聚合注册点 / 聚合注册函数」为判据，未点名 `registerPluginsSettingsCard`；静态扫描段据此无法直接落成断言（点名只出现在实测依据里）。理由：3.3 会改写 `R-2-CL-SURFACE-1′` 并统一叫法，若届时在同一批把符号名落到 SURFACE 侧，本条可不改；若 3.3 前就要补 `check-repo` 扫描段，则需点名。
4. `2-client-配置项形态.md:26` 写「注册入口走哪由 `2-client-设置卡与面板形态.md` 的 `R-2-CL-SURFACE-` 族判」，设计原文是同 `R-2-CL-SURFACE-1′` 口径。写族名可接受（现 SURFACE-1 尚未按 ′ 改写，指名 1′ 会成悬空引用），不改。
5. 需求 15.1 的「门禁归属」按族级抬头落（第 8 行指向 `../门禁规范.md` §1 的 `R-2-CL-CFG-` 行，该行由 3.1 补），与样板一致，不逐条重复，不改。
6. `R-2-CL-CFG-23` 引用核对结论（非硬伤）：设计 CFG-23「两层启用开关与保存不碰启用」的第三条正是「插件行关闭而启用字段为真时，启用字段呈禁用态并在字段内就地提示需先在插件列表启用」，且设计 CFG-3 明文把该影响委托给 CFG-23，与本条括注逐点对应；CFG-23 尚未落（F 组），属同批前向引用。

## 我实测的证据
- `git status --porcelain` → 仅 2 个未跟踪项：新标准文件、`task-back/impl-2.1.md`；`git status --porcelain -- docs/standards/README.md docs/门禁规范.md` 输出为空（两文件未动）；`git diff --stat HEAD` 为空（无 tracked 改动）。`git check-ignore -v logs/standards-2-1.log` → 命中 `.git/info/exclude:11:logs/`（日志确未入库）。
- `diff <(sed -n '1,9p' 样板 | sed 's/R-2-CL-SURFACE-/R-2-CL-CFG-/g') <(sed -n '1,9p' 新文件)` → 仅 3 行差异（标题、定位、判定方式口径），层级 / 条款前缀 / 强制力 / 门禁归属四行逐字一致；`grep -c '^> '` = 6（抬头恰好六行，无缺行、无并写）。
- `grep -nE '^## R-2-CL-CFG-'` → 14 / 24 / 34 三条，序号 1、2、3 连续，均带 ` · `；每条的 `**条款**` / `**判定方式**` / `**实测依据**` 各 1 段且顺序为 16/18/20、26/28/30、36/38/40；组标题仅 `### A 落点与注册`（:12），低于条款标题。
- `grep -nE '\.kiro|tasks\.md|design\.md|需求 ?[0-9]|_Requirements|按设计|按 spec'` → RC=1，零命中（条款正文无规划坐标）。
- `grep -rn "plugins\.bundle\.config\|plugins\.row\.config" packages scripts --include=*.ts` → RC=1、零命中（CFG-1 / CFG-3 的「已核」读数与现场一致）。
- `grep -rn "heaven\.plugins\.settings\.item" packages --include=*.ts | wc -l` → 41（数字与条款一致）；`grep -c` 于 `plugins-settings-seat.ts` → 0（分布描述与此不符）；按目录分：`src/**` 16、`tests/**` 17、`lib/types/**` 8。
- `grep -rn "settings\.plugins\.tab"` → 宿主槽名真实存在（`SETTINGS_PLUGINS_TAB_SLOT = 'settings.plugins.tab'`，`slot-names.ts:18`），CFG-2 判定方式引用的槽名非杜撰；`PLUGINS_SETTINGS_ITEM_SLOT` 位于 `slot-names.ts:15`，`registerPluginsSettingsCard` 位于 `plugins-settings-seat.ts:217`，与实测依据的路径指认一致。
- 条款 ↔ 设计对照：CFG-1（:16/:18）与设计 CFG-1 的槽位、key 形态、「同一配置项不得两处并存」、「详情页之外不再开口」、位置由宿主决定逐点一致，无改窄/改宽；CFG-2（:26/:28）与设计 CFG-2 的三条禁令一致，判定方式多出的「设置弹窗面扫描」服务的是同一禁令（`不得提供跨插件配置页`），非新增强制项；CFG-3（:36/:38）与设计 CFG-3 的「非空 / 非整页只读 / 取到已保存值 / 其余字段可编辑」一致，`enabled` 影响按设计委托 CFG-23。需求 1.1 / 1.2 / 1.3 / 1.4 分别落在 CFG-1 / CFG-2 / CFG-1 行槽 / CFG-3，需求 15.1 的载体为本文档 + 族级抬头。
- `pnpm check:standards` → RC=1，唯一失败项 `docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记`（`check:standards失败（1 处）`），无前缀不一致、无序号不连续、无区间末位不符；与回执一致，登记仍待 3.1。
- `pnpm check:repo` → RC=0（`扫描 18 段 / 10 包`），docs 段对新文件零违规。
- 版式尾部：文件 40 行、UTF-8、末行即 CFG-3 的实测依据；与样板一致（样板亦不以 `---` 收尾，条款间以 `---` 分隔）。
