# 完成断言 · dsh-whale-on-desk 下线（任务 5.2）

**结论：`FEATURE_GO`**（本 feature 可交付）

- 用例：`FEATURE_GO` —— 全量套件、运行时冒烟等价证据、需求覆盖、跨任务集成、设计对齐五要件全部成立
- 断言对象：spec `20261202-remove-whale-on-desk`，HEAD `ff978919`，三提交 `3d6550c6`（C1 删包）/ `a299f8f4`（C2 历史清零）/ `ff978919`（C3 规则面 + 计数重校 + 本 spec 面）
- 执行目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-08f60795`
- 新鲜证据：以下读数产生于工作区最后状态（`design.md:234` 措辞订正、`impl-3.2.md` CONCERNS 2/8 事实改写、`validate-full.md` 结论段收口之后）；此后再无代码面改动，仅本回执、`tasks.md` 勾选、证据日志末段落盘，并由同一份证据文件的末段「收尾收口复跑」再证绿

## 要件一 · 全量套件结果

`pnpm check:all` → **9 项全过、`EXITCODE=0`**（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）；`test` 段 **251 个测试文件 / 5290 个用例**全部通过，9 包无失败。

一线证据：`task-back/validate-full.log` 末段「收尾收口复跑」的 `test` 段与 `EXITCODE=0`。

## 要件二 · 运行时冒烟（等价证据）

本 spec 的交付物是**仓库形态**（删包与资产、座位注册表删键、文档与条款面清零），没有运行期行为面，按 `tasks.md` 5.2 的等价口径取两读数：

- 唯一被改代码的包 `packages/dsh-plugin-shared`（`plugins-settings-seat.ts:26/:63` 删键 + 断言同步）全量套件：`pnpm -C packages/dsh-plugin-shared test` → **Test Files 17 passed (17) / Tests 179 passed (179)**，RC=0
- `pnpm install --frozen-lockfile` → **RC=0**（`Scope: all 10 workspace projects`，锁文件与 `package.json` 一致，删包后无悬空依赖）

一线证据：`task-back/validate-full.log` 首段 install 读数与本段 shared 套件读数；收尾时 `git status --porcelain` 的未提交命中全在 `.kiro/**`（spec 面与 steering），`packages/**`、`docs/**` 无未提交改动。

## 要件三 · 需求覆盖

25 条需求（1.1–6.3）**全部满足**，未满足 0 条，不适用 0 条；逐条的实现位与测试位见 `task-back/validate-full.md` ② 覆盖矩阵。

其中 6.3（收尾残留检索）以三层读数关闭（本回执写作时复跑，排除 `node_modules` / `.git` / `lib` / `logs` / 本 spec 目录 / 锁文件）：

- L1 原始：**1 行**，唯一命中是 `.kiro/steering/roadmap.md:193` 的 Specs 登记行，`whale` 只出现在目录名字符串内部
- L2 `grep -v 20261202-remove-whale-on-desk` 整行过滤：**空**（rc=1）
- L3 `sed 's/20261202-remove-whale-on-desk//g'` 再 `grep -i whale`：**空**（rc=1）——剥离字符串而非整行，排除「整行过滤吃掉真命中」

一线证据：`task-back/validate-full.md` ② 与 ⑥ 复评 C 的三层读数。

## 要件四 · 跨任务集成

同一契约在实现、测试、文档三处无矛盾，逐项见 `task-back/validate-full.md` ③：

- 设置卡包数五处自洽 **8 / 7 / 8 / 8**（`README.md:122`、`docs/limits/plugin-shared.md`、`docs/limits/ui-plus.md`、两处枚举项）
- 座位表：`PLUGINS_SETTINGS_CARD_ORDER` 与两处计数注释（`plugins-settings-seat.ts:26`/`:63`）、`settings-card.spec.tsx` 断言同改，无第二套计数
- 条款举例 4 处已改为存活对象，负例复验 4 条各带日期与命中消息（`impl-4.2.md`）
- 提交边界：C3 `ff978919` 共 **24 个文件**，按 `-c core.quotePath=false` 复算全部落在需求 6.2 的三面内（规则面 `docs/standards/**` 3 + `docs/limits/**` 2 + `docs/规范维护.md`；计数重校面根 `README.md:122`；本 spec 面 `.kiro/specs/20261202-remove-whale-on-desk/**` + `.kiro/steering/roadmap.md`），面外命中 **0**，`packages/**`、`历史计划归档`、`docs/todo/**` 均无

一线证据：`git -c core.quotePath=false show --name-only --format='' ff978919` 的 24 行清单与面外过滤 rc=1。

## 要件五 · 设计对齐

`design.md` 的 C1–C8 组件与契约在仓库中均有落点，逐条见 `task-back/validate-full.md` ④：C1 包与资产删除（`packages/dsh-whale-on-desk` 不存在、`scripts/whale-*.mjs` 不存在、`docs/limits/whale-on-desk.md` 不存在）、C2 座位注册表、C3 文档计数面、C4 六处注释指向、C5 条款举例与复验、C6 规则面计数与记录、C7 历史面清零、C8 门禁与三次提交编排。

一线证据：三次提交各自的 `pnpm check:all` 均 RC=0（1.1 基线、2.5 C1、3.3 C2、4.4 C3 四次读数见各回执），C8 的提交编排与 `design.md` 的组件表一一对应。

## 未满足项与提醒

- 未满足要件：**无**，故不适用 `MANUAL_VERIFY_REQUIRED`
- 首评结论 NO-GO 的唯一失败项 6.3 已由判据修订（`requirements.md:77` 等四处）+ `roadmap.md:181` 去包名 + 三层复算关闭，判定不依赖「测试通过」代替其余要件
- 本 spec 面之外的两条事实提醒（不影响判定，已登记于 `known-residuals.md`）：`roadmap.md:181` 正文的「鲸鱼桌宠」是中文表述，不属 `grep -i whale` 的命中对象；`packages/dsh-figma-mcp/src/client/i18n/index.ts:129` 的「与 ui-plus 同款」不实，与本 spec 无关，留待另条文档清理
