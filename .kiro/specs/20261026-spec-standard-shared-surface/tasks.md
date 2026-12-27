# 实现计划：spec-standard-shared-surface

> **提交切分**以 `design.md` → §Modified Files 的三条链为准，**一条链一次提交**：**SS-B1** 共享包槽名常量表 → **SS-B2** 九包消费点改造 → **SS-B3** 两包命名空间统一 → **SS-B4** 半区越界消除 → **SS-B5** 限制文档后果登记，共 5 次提交。SS-B0 是全仓取证（不单独提交），SS-B6 是收尾复核（不单独提交）。批号一律带 `SS-` 前缀，与 `spec-standard-comments` 的 `C-B*`、`spec-standard-types` 的 `T-B*` 区分——三处禁止只写 `B1`。
>
> **回滚粒度（与「一条链一次提交」配套读）**：一条链可单独回滚，**但 SS-B2 与 SS-B3 必须成对回滚**——`dsh-open-in-editor/src/client/index.ts` 同时被链 A（`NATIVE_WS_ROW_MENU_SLOT` 的 re-export 换源）与链 B（删 `OPEN_IN_EDITOR_NS`、`LocaleNamespaceMap` 键改名）改，只回滚其中一条会让该文件的常量来源与命名空间取值错配。
>
> **`(P)` 的准确含义**：本 spec 的 `(P)` 只表示「**编辑与只读验收**可与其他 `(P)` 任务并发」——这些任务落在不同包、文件不相交、验收命令只读。`git commit` 是共享可变资源，**不由 `(P)` 任务执行**：每条链的全部改动由该链最后一个完成任务串行提交一次（提交说明模板见下）。因此 `(P)` 任务一律不含提交动作。
>
> **顺序**：SS-B0 → SS-B1 严格串行（SS-B1 是全部消费任务的前置；`2.3` 落地后 `3.1`–`3.5` 才可开工）。**SS-B2 与 SS-B3 不并行**：`3.1`/`3.2` 与 `4.1`/`4.2` 改同一批文件（`dsh-git-worktree` 与 `dsh-open-in-editor` 的 `client/index.ts` 及 `tests/client/client-index.spec.ts`），故 `4.1`/`4.2` 的 `_Depends` 指向 `3.1`/`3.2`。**SS-B4 与 SS-B2/SS-B3 不共享文件，但共用同一段读数命令**（验收 ⑤ 的 `client->host` 计数），故仍排在 SS-B3 之后。SS-B5 依赖 SS-B3（`6.1`←`4.1`、`6.2`←`4.2`）。`4.3` 与 `3.4` 同包但不同文件，不构成依赖。
>
> **退出码口径**：本 spec 进行期间 `node scripts/check-repo.mjs` 恒返回 1（其它族的存量未清：`TYPE-4` 37、`RT-3` 11、`RT-5` 10、`RT-4` 9、`RT-14` 2、`NAME-5` 2、`DEP-2` 1 等）。**本 spec 的判定口径是三段的命中条数下降**，不是 `check:repo` 退出码 0。唯一要求退出码 0 的是每包 `pnpm -C packages/<pkg> typecheck` 与 `pnpm -C packages/<pkg> test`。
>
> **验收命令形态**（`docs/门禁规范.md` §2/§4 + roadmap Constraints）：每条命令输出 ≤ 40 行且以退出码结尾；门禁类把全文落 `logs/`，终端只回退出码与尾部 10 行；清单类只回条数。根 `.gitignore` 只忽略 `*.log`（不忽略 `logs/` 目录本身），故落盘一律用 `.log` 后缀，且关键读数必须写进提交说明。
>
> **前置**：上游 `spec-standard-config-base`、`spec-standard-structure`、`spec-standard-comments`、`spec-standard-types` 已落地。若未落地仍可推进（本 spec 与注释/类型写法无交集），但必须先在任务 1.1 重采基线，且任务卡里的文件清单要按实际树重算（`design.md` 的清单是生成期读数，不是验收数字）。
>
> **安装与构建**：本 spec 不改依赖、不改配置，**全程不跑** `pnpm install`、`pnpm build`、全量 `pnpm test`；逐包 `pnpm -C packages/<pkg> typecheck` / `test` 可以跑。
>
> **判据先于执行**：每处槽名引用的处置按 `design.md` → §C1 的「共存规则」三条判：**注册点与类型位置改常量；`declare module` 的合并键保留字面量；测试里的字面量保留作钉值**。类型位置要含**双引号形态**（见 `dsh-cost-panel/src/client/components/panels/balance-footer-card.tsx:99`）。拿不准时先读该文件上下文再决定；改槽的 `id`/`order`/`locale`/`kind`/`scope` 一律视为越界（需求 6.1）。
>
> **硬边界（每批都查）**：只改「槽名引用形态」「命名空间常量与其取用点」「跨半区取值路径」三件事；出现业务逻辑、注册顺序、条件分支、文案取值、槽 id/order 变更即回滚该处。
>
> **提交说明模板（四段，固定）**：
> `① 批次与包名（SS-B<n> · <pkg 或 shared>）` / `② 前 → 后读数：SLOT <a>→<b>；I18N <c>→<d>；TYPE6 <e>→<f>（另记 `imports` 段读数 <g>→<h>，其中 `TYPE-4` 归 types）；其余十一段逐段与基线比对结论` / `③ 逐处改动：<文件>:<行> 原形态 → 新形态（注册点 / 类型位置 / 合并键保留 / 命名空间 / 越界）` / `④ 边界声明：未跑 install/build/全量 test；残留清单条目：<编号或「无」>；check:repo 其余段上升：<无 或 段名+条数>`。

## 验收命令口径（所有任务卡复用这七组）

**① 三段读数（批前 / 批后）**

```sh
# 仓库根
node scripts/check-repo.mjs slots locales imports > logs/ss-3seg-<批号>.log 2>&1; echo "exit=$?"
for c in R-1-CL-SLOT-1 R-1-CL-I18N-1 R-1-CM-TYPE-6; do
  printf "%s=%s " "$c" "$(grep -c "$c" logs/ss-3seg-<批号>.log)"; done; echo
```

尾部只回这三个数字：`SLOT` = `slots` 段读数（3）、`I18N` = `locales` 段读数（2）、`TYPE6` = **`imports` 段中 `R-1-CM-TYPE-6` 的条数**（3）——它不是 `imports` 段的段读数（段读数 40 = `TYPE-6` 3 + `TYPE-4` 37，后者归 `spec-standard-types` 的第七类）。基线 `SLOT=3 I18N=2 TYPE6=3`；收尾（SS-B6）应为 `0 0 0`，此时 `imports` 段读数已由开工的 40 降到 1（唯一 `TYPE-4` 登记例外，归 types）。

**② 单包 typecheck（只回退出码）**

```sh
pnpm -C packages/<pkg> typecheck > logs/ss-tc-<pkg>.log 2>&1; echo "exit=$?"; tail -5 logs/ss-tc-<pkg>.log
```

**③ 单包测试（只回退出码与用例数）**

```sh
pnpm -C packages/<pkg> test > logs/ss-test-<pkg>.log 2>&1; echo "exit=$?"; grep -E 'Tests +[0-9]+' logs/ss-test-<pkg>.log | tail -1
```

**④ 槽名残留扫描（判定器盲区补充）**

判定器（验收 ① 的 `slots` 段）只认 4 条槽名且**会剥离注释**；下面这条补上另外 5 条、引号三形态与注释剥离。**期望值**：实测基线 `hits=23`；SS-B1 后 `hits=20`（迁出的 3 条自有槽字面量进了被排除的 `slot-names.ts`）；SS-B2 后 `hits=1`（只剩 `panels/register.ts` 里合并键那一行）。新文件 `slot-names.ts` 与 `slot-contract.ts` 整文件豁免。

```sh
# 仓库根
grep -rnE "[\"'\`](settings\.plugin\.item|heaven\.plugins\.settings\.item|settings\.plugins\.tab|conversation\.session\.header\.utilities|conversation\.session\.header\.actions|conversation\.view|conversation\.chat\.node|sidebar\.footer\.action|sidebar\.workspaces\.row\-menu)[\"'\`]" packages/*/src --include=*.ts --include=*.tsx --exclude-dir=lib --exclude-dir=node_modules \
  | grep -v slot-contract.ts \
  | grep -v 'client/slot-names.ts' \
  | grep -vE ':[0-9]+:[[:space:]]*(\*|/\*|//)' \
  | tee logs/ss-slot-residue-<批号>.log
echo "hits=$(wc -l < logs/ss-slot-residue-<批号>.log | tr -d ' ')"
```

尾部只回 `hits=` 一行；`hits>0` 时逐行列白名单核对。

**⑤ 半区越界扫描（只数 import 行）**

`packages/dsh-git-worktree/src/client/fork-entry-actions.ts:221` 是**注释**里提到 `.../host/service.ts`，不算越界；故本条只数 import 语句行。

```sh
printf "client->host=%s host->client=%s\n" \
  "$(grep -rnE "^\s*import\b.*\.\./host/" packages/*/src/client --include=*.ts --include=*.tsx --exclude-dir=lib | wc -l | tr -d ' ')" \
  "$(grep -rnE "^\s*import\b.*\.\./client/" packages/*/src/host --include=*.ts --include=*.tsx --exclude-dir=lib | wc -l | tr -d ' ')"
```

基线 `client->host=3 host->client=0`；SS-B4 完成后应为 `0 0`。

**⑥ 包内别名残留扫描（该批必须为 0）**

```sh
grep -rnE "\b(OPEN_MENU_SLOT|NATIVE_WS_ROW_MENU_SLOT|ASSISTANT_STEP_SLOT)\b" packages/*/src --exclude-dir=lib | wc -l
```

> `\b` 在 `_` 前不成边界，故 `OPEN_MENU_SLOT_ID` / `OPEN_MENU_SLOT_ORDER` 不计数。

**⑦ 命名空间取用点核对（SS-B3 专用）**

```sh
printf "NS行=%s OPEN_IN_EDITOR_NS=%s SETTINGS_ENTRY_ID=%s locale字面量=%s\n" \
  "$(grep -c "export const NS = 'heavenzhen999-dsh" packages/dsh-git-worktree/src/client/locales.ts packages/dsh-open-in-editor/src/client/locales.ts | awk -F: '{s+=$2} END {print s+0}')" \
  "$(grep -rn "OPEN_IN_EDITOR_NS" packages/dsh-open-in-editor --exclude-dir=lib --exclude-dir=node_modules | wc -l | tr -d ' ')" \
  "$(grep -rn "SETTINGS_ENTRY_ID" packages/dsh-git-worktree --exclude-dir=lib --exclude-dir=node_modules | wc -l | tr -d ' ')" \
  "$(grep -rnE "locale: 'open-in-editor'" packages/dsh-open-in-editor/src | wc -l | tr -d ' ')"
```

基线（改造前）：`NS行=0 OPEN_IN_EDITOR_NS=8 SETTINGS_ENTRY_ID=7 locale字面量=2`；SS-B3 完成后期望：`NS行=2 OPEN_IN_EDITOR_NS=0 SETTINGS_ENTRY_ID=0 locale字面量=0`。`--exclude-dir=lib` 必须有：插件包有 `lib/` 构建产物，不过滤会把产物里的常量一起数进去。

## 任务

- [x] 1. 取证与口径预演（SS-B0，不单独提交）
- [x] 1.1 重采三段基线、全量 14 段读数与逐包 typecheck/test 基线
  - 落盘 `logs/ss-3seg-B0.log`、`logs/ss-all-B0.log`，并保存**脏树基线**：`git status --porcelain > logs/ss-dirty-baseline.log`（`.gitignore` 只忽略 `*.log`，故基线文件必须用 `.log` 后缀；本 worktree 开工前已有存量未提交改动，后续要能区分「我的改动」与「既有改动」）；同时记录 `grep -c "静默失效" docs/limits/git-worktree.md docs/limits/open-in-editor.md docs/limits/plugin-shared.md` 三个行数，作为 2.6 / 6.1 / 6.2 的「至少多 1」比对基准；把三个数（`3 / 2 / 3`——分别指 `slots` 段读数、`locales` 段读数、`R-1-CM-TYPE-6` 条数）、`imports` 段的段读数（开工 40；若 `spec-standard-types` 已落地则为 4）、验收 ⑤ 的两个数（`3 / 0`）与其余十一段的条数写进工作记忆，作为后续每批「其余段不得上升」的比对基准；同时把 `pnpm lint` 的 `dsh(no-plan-coordinate)` 与 `dsh(no-change-history)` 两个计数落 `logs/ss-lint-B0.log`（需求 6.6 的基准）。
  - 逐包跑 `pnpm -C packages/<pkg> typecheck` 与 `test`，记录退出码与用例数；任一包基线非 0 则先报告，不得在本 spec 内顺手修。
  - 完成条件：`logs/` 下有两个基线文件；实测 `SLOT=3 I18N=2 TYPE6=3`（`imports` 段读数 40 或 4，按上游是否落地）、`client->host=3 host->client=0`；注释两族两个计数已落盘。
  - _Requirements: 5.4_
- [x] 1.2 预演风险 R1：共享包自引用可解析性
  - 在 `packages/dsh-plugin-shared/src/client/settings-card-shell.tsx` **临时**加一行 `import type { fmt } from '@heavenzhen999/dsh-plugin-shared'`，跑验收 ②（`pkg=dsh-plugin-shared`）。
  - 同一次预演还要覆盖 **vitest 解析**：跑 `pnpm -C packages/dsh-plugin-shared test -- client/settings-card-shell`（或该包全量 test）确认 vite 侧也能解析自引用（任务 5.1 的 ③ 依赖它）。两道都过才算「自引用可用」。
  - 退出码 0 → 记录「自引用可用（tsc + vitest）」，删除该临时行后继续；退出码非 0 且报 `TS2307` → 记录错误原文并**停止整条链 C（5.1）**，按 `design.md` → R1 的停止条件报告（不得改 `R-2-CM-PKG-1`、不得新增出口、不得把函数放进 `src/shared/**`）。
  - 完成条件：日志里有该次 typecheck 的退出码；临时行已删除（`git diff -- packages/dsh-plugin-shared` 为空）。
  - _Requirements: 4.6_
- [x] 2. 共享包槽名常量表（SS-B1，一次提交）
- [x] 2.1 新建 `slot-names.ts`：9 条槽名字面量的唯一落点
  - 落点 `packages/dsh-plugin-shared/src/client/slot-names.ts`；9 条 `as const` 具名常量：`SETTINGS_PLUGIN_ITEM_SLOT` / `PLUGINS_SETTINGS_ITEM_SLOT` / `SETTINGS_PLUGINS_TAB_SLOT` / `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` / `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` / `CONVERSATION_VIEW_SLOT` / `CONVERSATION_CHAT_NODE_SLOT` / `SIDEBAR_FOOTER_ACTION_SLOT` / `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`。
  - 每条带一行归属注释：声明者（本仓自有 / 官方哪个包，写包短名如 `ui-conversation`）+ 消费包；**不写 `kind` / `scope`**（`design.md` → C1 口径：上游契约不抄第二份）。
  - 该文件零 import（**注释里可以出现** `@deepseek-ai/...` 的包名，但**不得**出现 `from '@deepseek-ai` 的导入行）；**不含** `shell.overlay`（残留清单第 1 条）。
  - **文件首部 JSDoc + `@module dsh-plugin-shared/client/slot-names`**：定位句只写可核对事实（「9 条槽名字面量的唯一落点；零 import、零运行期逻辑」），不复述文件名。这是 `R-1-CM-DOC-3` 的终态（上游 `spec-standard-comments` 已把「每个 `src` 模块有首部 + `@module`」写成终态），新增文件必须同形，否则本 spec 会在注释面制造一处新缺口。
  - 完成条件：`grep -c "as const" packages/dsh-plugin-shared/src/client/slot-names.ts` 为 9；`grep -c "^import" packages/dsh-plugin-shared/src/client/slot-names.ts` 为 0；`head -20` 能看到首部 JSDoc 且 `grep -c '^ \* @module dsh-plugin-shared/client/slot-names'` 为 1。
  - _Requirements: 1.2, 5.5_
- [x] 2.2 两条自有槽常量模块改为 re-export，头注口径收窄
  - `packages/dsh-plugin-shared/src/client/settings-slot.ts`：`SETTINGS_PLUGIN_ITEM_SLOT` 的字面量迁出，改为 `export { SETTINGS_PLUGIN_ITEM_SLOT } from './slot-names.ts'`；保留 `SettingsPluginItemOwnerProps` 与「模块合并增强为何落在消费包镜像」的全文说明。
  - `packages/dsh-plugin-shared/src/client/plugins-settings-seat.ts`：`PLUGINS_SETTINGS_ITEM_SLOT` / `SETTINGS_PLUGINS_TAB_SLOT` 两条字面量迁出并 re-export；文件头的「本模块是唯一来源」一句收窄为「席位、卡 order 表与共享 NS 文案的唯一来源」。
  - 完成条件：两文件内 `_SLOT = '` 计数为 0；`grep -rln "PLUGINS_SETTINGS_ITEM_SLOT\|SETTINGS_PLUGINS_TAB_SLOT" packages/*/src` 的文件清单**除新增的 `slot-names.ts` 外**与改造前一致（对外名与出口路径不变）。
  - _Requirements: 1.3, 5.1_
- [x] 2.3 `client/index.ts` 导出 6 条官方槽名常量
  - 追加 `export { … } from './slot-names.ts'`；本仓自持常量的 3 条继续经两个原模块转出。
  - 完成条件：`grep -cE "CONVERSATION_|SIDEBAR_" packages/dsh-plugin-shared/src/client/index.ts` ≥ 6；`node -e "console.log(Object.keys(require('./packages/dsh-plugin-shared/package.json').exports).join(','))"` 输出 `. , ./client`（两键）。
  - _Requirements: 5.1, 5.2_
- [x] 2.4 钉值 spec `tests/client/slot-names.spec.ts`
  - 9 条 `expect(X_SLOT).toBe('<原文>')` + 一条「9 个值两两不同」断言。
  - 完成条件：验收 ③（`pkg=dsh-plugin-shared`）退出码 0；该 spec 用例数 ≥ 10。
  - _Requirements: 1.5_
- [x] 2.5 README 导出表与使用方清单
  - `packages/dsh-plugin-shared/README.md` 的「功能」表补 6 条常量；新增一段使用方清单（槽名 → 消费文件 → 消费包），与 `design.md` → C6 的 API Contract 表逐行一致。
  - 完成条件：README 内出现 6 个新常量名；清单里每个文件路径在仓库中存在（逐个 `ls` 通过）。
  - _Requirements: 5.2_
- [x] 2.6 `docs/limits/plugin-shared.md` 登记上游槽改名后果
  - 「依赖的非公开契约」表新增一行：上游官方槽名（表内 6 条官方条目）/ 后果 **静默失效**（`slots.inject` 永不回调 → 消费包对应入口不出现，无报错）。
  - 完成条件：验收 ①（SS-B1）三数仍为 `3 2 3`（本批不改消费包）；`node scripts/check-repo.mjs limits` 零新增命中；验收 ④（SS-B1）`hits` 由 23 降为 20。
  - _Requirements: 3.3_
- [x] 3. 九包消费点改造（SS-B2，一次提交；3.1–3.5 编辑与验收可并行）
- [x] 3.1 (P) `dsh-git-worktree`：2 个槽共 4 行字面量改共享常量
  - `src/client/index.ts:389/390`（`conversation.session.header.actions`）与 `:411/412`（`conversation.session.header.utilities`）的 `inject` 实参与 `name:` 改为共享常量；`id` / `order` / `locale` 一字不改。
  - 完成条件：验收 ④ 中本包这两条槽名计数为 0；② ③ 退出码 0，用例数不低于基线。
  - _Boundary: C2 消费点改造_
  - _Depends: 2.3_
  - _Requirements: 1.1, 1.3, 6.1_
- [x] 3.2 (P) `dsh-open-in-editor`：删两个包内别名，改共享常量（含类型位置）
  - `src/client/components/menu/register.ts` 删 `OPEN_MENU_SLOT`（保留 `OPEN_MENU_SLOT_ID` / `OPEN_MENU_SLOT_ORDER`），注册 meta 与 `OpenInAppMenuSlotMeta.name` 的 `typeof OPEN_MENU_SLOT` 同步改共享常量。
  - **别名的连锁断点逐处补齐**：`client/index.ts:37`（`OPEN_MENU_SLOT` 的 import）与 `:198`（`inject` 实参）；`:43`（`NATIVE_WS_ROW_MENU_SLOT` 的 import）、`:261` / `:262`（`nativeSlotPresent` / `subscribeNativeSlot` 的实参）。
  - `src/client/components/menu/open-in-app-menu.tsx:81` 的 `PropsRuntime<'…'>` 改 `PropsRuntime<typeof …>`。
  - `src/client/components/workspace-menu/mount.ts` 删 `NATIVE_WS_ROW_MENU_SLOT`，改用共享常量；`src/client/index.ts:120` 的 re-export 改为 `export { SIDEBAR_WORKSPACES_ROW_MENU_SLOT } from '@heavenzhen999/dsh-plugin-shared/client'`。
  - 跟随测试：`tests/client/client-index.spec.ts`（`:34` 的 import 源从 `workspace-menu/mount.ts` 改共享包，`:476` / `:505` 的 `slotsSpec` 计算键随之）、`tests/client/components/menu/register.spec.ts`、`tests/client/components/menu/service.spec.ts` 改常量来源；**钉值期望的字面量保留**。
  - 本包的对外导出名由 `NATIVE_WS_ROW_MENU_SLOT` 改为 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT`（`client/index.ts:120`），`tests/client/components/menu/service.spec.ts:14/138` 的导入与断言同步改名；这不是「包内别名」，是同一个共享常量换回它自己的名字。
  - 完成条件：`grep -rnE "\b(OPEN_MENU_SLOT|NATIVE_WS_ROW_MENU_SLOT)\b" packages/dsh-open-in-editor/src | wc -l` 为 0（**只数本包**；全仓 ⑥ 的总数留给 7.1）；`grep -n "SIDEBAR_WORKSPACES_ROW_MENU_SLOT" packages/dsh-open-in-editor/src/client/index.ts` 显示其 `from` 源是 `@heavenzhen999/dsh-plugin-shared/client`（不是 `./workspace-menu/mount.ts`）；三个 spec 里 `expect(<常量>).toBe('<原文>')` 仍在；② ③ 退出码 0。
  - _Boundary: C2 消费点改造_
  - _Depends: 2.3_
  - _Requirements: 1.1, 1.3, 1.4, 5.5, 6.1_
- [x] 3.3 (P) `dsh-cost-panel`：注册点 2 处与 1 处类型位置改共享常量，合并键保留字面量
  - `src/client/components/panels/register.ts:78/79` 改共享常量；`src/client/components/panels/balance-footer-card.tsx:99` 的 `PropsRuntime<"…">`（**双引号形态**）改 `PropsRuntime<typeof …>`。
  - `panels/register.ts` 里那条 `declare module` 的合并键**保留字面量**（`design.md` → C1 共存规则第 1 条；现状在 `:40`），并在其上方补一句「合并键是类型座位，不受 SLOT-1 判」——**补注释会让行号下移，行号不作验收口径**。
  - 完成条件：`grep -rn "sidebar.footer.action" packages/dsh-cost-panel/src --exclude-dir=lib | grep -vE ':[0-9]+:[[:space:]]*(\*|/\*|//)'` 只剩**合并键那一行**（`hits=1`；不看行号）；② ③ 退出码 0（`panels.spec.tsx` / `client-inject.spec.ts` 的注入断言不动）。
  - _Boundary: C2 消费点改造_
  - _Depends: 2.3_
  - _Requirements: 1.1, 1.3, 1.4, 1.6_
- [x] 4. 两包命名空间统一（SS-B3，一次提交；4.1–4.2 编辑与验收可并行）
- [x] 4.1 (P) `dsh-git-worktree`：`NS` 改长名，删 `SETTINGS_ENTRY_ID`
  - `src/client/locales.ts` 的 `NS` 改 `'heavenzhen999-dsh-git-worktree'`，头注去掉硬编码旧名。
  - `src/client/index.ts` 删 `SETTINGS_ENTRY_ID`，`scope` 取值改 `configForms?.get(NS)`；把「与 `NS` 刻意解耦」「旧命名空间已失效」的注释重写为「`NS` 即条目 id」。
  - `src/host/settings.ts` 与 `src/client/open-in-editor-entries.ts` 的注释真源指针改为 `NS` / 对方 `locales.ts`（**该文件字面量值不变**）。
  - **功能性断点（必改，否则 fork 菜单文案静默回落 key 原文）**：`src/client/fork-entry-menu.ts:78` 的 `ctx.locale.bind('dsh-git-worktree')` 改为 `ctx.locale.bind(NS)` 并 import `NS`；`:74` 注释同步。
  - 另三处注释指针同批改写：`src/client/locales.ts:4`、`src/client/fork-entry-actions.ts:58`、`src/client/worktree-api.ts:174`。
  - `tests/client/client-index.spec.ts`：去掉 `SETTINGS_ENTRY_ID` 的导入与两条断言，改为对 `NS` 钉值；`(NS = dsh-git-worktree)` 的旧标题与断言值同步更新；**`:995` 附近 fake-ctx 的 `locale.bind` 桩把旧 NS 写成硬编码判别式**（`ns === 'dsh-git-worktree' ? zhT : 恒等`），不改会让所有取词回落 key 原文、整包断言连锁失败 → 改为引用 `NS`。
  - `tests/client/fork-entry-menu.spec.tsx`：**bind 序列断言**（`expect(bound).toEqual(['dsh-git-worktree', ...])`）的期望值改为新 `NS`。
  - 完成条件：`grep -c "export const NS = 'heavenzhen999-dsh" packages/dsh-git-worktree/src/client/locales.ts` 为 1；验收 ⑦ 的 `SETTINGS_ENTRY_ID=0`；`node scripts/check-repo.mjs locales 2>&1 | grep -c "dsh-git-worktree"` 为 0（**本包口径**；全仓 `I18N=0` 留给 7.1）；`grep -rn "bind('dsh-git-worktree')" packages/dsh-git-worktree/src | wc -l` 为 0；② ③ 退出码 0。
  - _Boundary: C3 命名空间统一_
  - _Depends: 3.1_
  - _Requirements: 2.1, 2.2, 2.3, 2.6, 2.7, 6.5_
- [x] 4.2 (P) `dsh-open-in-editor`：`NS` 改长名，删 `OPEN_IN_EDITOR_NS`，同批改类型级座位键与两处 `locale` 字面量
  - `src/client/locales.ts` 的 `NS` 改 `'heavenzhen999-dsh-open-in-editor'`。
  - `src/client/index.ts` 删 `OPEN_IN_EDITOR_NS`（`binder?.get<OpenInEditorSettings>(NS)`）；**`LocaleNamespaceMap` 的接口键 `'open-in-editor'` 同批改为新原文**（判定器看不到这处，漏改不报错、只让 `bind(NS)` 的类型面退化）。
  - `src/client/components/menu/register.ts`：`OpenInAppMenuSlotMeta.locale` 的字段类型与 `openInAppMenuSlotMeta(scope, locale)` 的形参类型两处 `'open-in-editor'` 改为 `typeof NS`；`client/index.ts` 的传参处传 `NS`。
  - `src/index.ts` 与 `tests/host/config.spec.ts` 的注释指针改为 `NS`；`tests/client/client-index.spec.ts` 去掉 `OPEN_IN_EDITOR_NS` 的导入与断言，改为 `NS`。
  - 完成条件：`grep -c "export const NS = 'heavenzhen999-dsh" packages/dsh-open-in-editor/src/client/locales.ts` 为 1；验收 ⑦ 的 `OPEN_IN_EDITOR_NS=0`、`locale字面量=0`；`node scripts/check-repo.mjs locales 2>&1 | grep -c "dsh-open-in-editor"` 为 0（**本包口径**；全仓 `I18N=0` 留给 7.1）；`grep -rn "'open-in-editor'" packages/dsh-open-in-editor/src | grep -vE ':[0-9]+:[[:space:]]*(\*|/\*|//)'` 的**非注释行**只剩三处允许位——`src/index.ts` 的插件 `name`、`client/index.ts` 的卡 `id`、`client/index.ts` 的 `PLUGINS_SETTINGS_CARD_ORDER['open-in-editor']` 键；`src/client/locales.ts:4` 与 `src/client/index.ts:56` 两处头注里提到旧名的句子**同批改写**（改成新名或改成不带引号的历史说明）；② ③ 退出码 0。
  - _Boundary: C3 命名空间统一_
  - _Depends: 3.2_
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.7, 6.5_
- [x] 5. 半区越界消除（SS-B4，一次提交）
- [x] 5.1 (P) 共享包 `settings-card-shell.tsx` 改经包入口自引用
  - 两条 `../host/*` 相对 import 合并为 `import { fmt, messageOf } from '@heavenzhen999/dsh-plugin-shared'`。
  - 若任务 1.2 预演失败，本任务**不执行**，直接报告阻塞（`design.md` → R1 停止条件）。
  - 完成条件：`grep -cE "^\s*import\b.*\.\./host/" packages/dsh-plugin-shared/src/client/settings-card-shell.tsx` 为 0（**文件级口径**；验收 ⑤ 的合计归零留给 7.1）；②（`pkg=dsh-plugin-shared`）③ 退出码 0，`settings-card-shell.spec.tsx` 全绿。
  - _Boundary: C4 越界消除_
  - _Depends: 1.2_
  - _Requirements: 4.1, 4.2, 4.6_
- [x] 6. 限制文档后果登记（SS-B5，一次提交；6.1–6.2 编辑与验收可并行）
- [x] 6.1 (P) `docs/limits/git-worktree.md` 加「命名空间 = 条目 id」限制行
  - 「依赖的非公开契约」表新增一行：命名空间与条目 id 必须同值 / 后果 **静默失效**（`configForms.get` 返回 undefined → 卡按 fail-open 早退、不报错）；追加一句：v0.12.0 之前落在 `dsh-git-worktree` 下的旧配置已不再读取、回落 schema 默认值（**既有后果，非本次引入**）。
  - 完成条件：`node scripts/check-repo.mjs limits 2>&1 | grep -c "docs/limits/git-worktree.md"` 为 0（**单文件口径**，避免与 6.2 并行时互相污染）；`grep -c "静默失效" docs/limits/git-worktree.md` **比 1.1 记录的基线至少多 1**（该段基线恒为 0，只用「零命中」判据等于没有判据）；新增行里不得出现「抛错」而实现是 fail-open 的冲突表述。
  - _Boundary: C5 限制文档_
  - _Depends: 4.1_
  - _Requirements: 3.1, 3.2, 3.4_
- [x] 6.2 (P) `docs/limits/open-in-editor.md` 加同形态限制行
  - 同上形态，后果 **静默失效**（`scope === undefined` → 第 6/7/7b 步整段不执行）；定位理由与本包实现一致。
  - 完成条件：`node scripts/check-repo.mjs limits 2>&1 | grep -c "docs/limits/open-in-editor.md"` 为 0；`grep -c "静默失效" docs/limits/open-in-editor.md` **比 1.1 记录的基线至少多 1**；同样核对「文档不得写抛错、实现是 fail-open」的一致性。
  - _Boundary: C5 限制文档_
  - _Depends: 4.2_
  - _Requirements: 3.1, 3.4_
- [x] 7. 收尾复核（SS-B6，不单独提交）
- [x] 7.1 三段归零 + 全量 14 段比对 + patch id 未变
  - 跑验收 ①（批号 SS-B6），三数必须为 `0 0 0`（`imports` 段此时为 1，即 `TYPE-4` 的唯一登记例外）；跑全量 `node scripts/check-repo.mjs`（14 段）与 `logs/ss-all-B0.log` 逐段比对：其余段条数不得上升。`tests` 段**不受影响**——新增的 `tests/client/slot-names.spec.ts` 落在既有半区子目录，不命中 `R-1-CM-TEST-8`，故该段期望变化为 0。跑验收 ④（SS-B6）：`hits=1`（仅 `panels/register.ts` 里**合并键那一行**）；跑验收 ⑥（SS-B6）：全仓为 0。
  - `git diff --name-only | grep cordis.patch.yml` 必须为空（需求 2.5）。
  - 完成条件：① 三数为 `0 0 0`；⑤ 为 `0 0`；④ `hits=1` 且那 1 行是合并键（不看行号）；⑥ 为 `0`；⑦ 为 `NS行=2 OPEN_IN_EDITOR_NS=0 SETTINGS_ENTRY_ID=0 locale字面量=0`；14 段比对结论写进提交说明；`cordis.patch.yml` 零改动。
  - _Requirements: 1.7, 2.1, 2.5, 2.7, 4.5, 5.3, 5.4_
- [x] 7.2 逐包 typecheck 与 test 全绿，用例数不减
  - 对 `dsh-plugin-shared` 与九个改动包逐个跑 ② ③，与 1.1 的基线逐包比对。
  - 完成条件：十一包 typecheck / test 退出码全 0；每包用例数 ≥ 基线。
  - _Requirements: 6.2, 6.4, 6.5_
- [x] 7.3 残留清单与边界复核
  - 逐条核对 `design.md` → C1 的残留清单三条：合并键仍为字面量（8 份 `slot-contract.ts` + `panels/register.ts` 里那一行）；测试内钉值字面量保留。确认 `git diff` 未触及 8 份 `slot-contract.ts`、3 份 `css-modules.d.ts`、`scripts/check-*.mjs`、`docs/standards/**`。
  - 完成条件（**三重，缺一不可**）：① `git diff --name-only -- packages docs/limits | grep -E "slot-contract\.ts|css-modules\.d\.ts"` 为空；② `git status --porcelain | grep -E "slot-contract\.ts|css-modules\.d\.ts|scripts/check-|docs/standards/"` 与 `logs/ss-dirty-baseline.log` 的同名过滤结果**逐行相同**（多出的行即本次越界：本 worktree 开工前已有 `scripts/check-repo.mjs`、`docs/standards/*` 等存量改动，绝对为空的判据不成立，只能比对增量）；③ 残留清单核对结论写进提交说明第 ④ 段。
  - _Requirements: 1.6, 3.4, 5.3, 6.1, 6.3_
- [x] 7.4 注释面非回归门（需求 6.6）
  - 跑 `pnpm exec oxlint --config .oxlintrc.json --format=unix packages scripts > logs/ss-lint-final.log 2>&1; echo "exit=$?"`，再分别 `grep -c 'dsh(no-plan-coordinate)'` 与 `grep -c 'dsh(no-change-history)'`。
  - 两个数必须与 1.1 落的 `logs/ss-lint-B0.log` **相等**（不上升）。本 spec 改写了共享包常量表的头注（「唯一来源」口径收窄）、两个原模块的头注与若干消费点注释（`locale.bind` 的指针改写），属「在注释终态之后动注释」，故必须核一次不回落；这两族的归零归上游 `spec-standard-comments`，上升即回滚该处。
  - 完成条件：两个计数与开工值逐项相等；若上升，定位到本 spec 改动过的那条注释并回滚，不提交。
  - _Boundary: C7 不变式守卫_
  - _Depends: 7.2_
  - _Requirements: 6.6_

## Implementation Notes

> 收尾复核（SS-B6）读数：三段 `SLOT=0 I18N=0 TYPE6=0`（`imports` 段余 1 处，即 figma-mcp 的 `.mjs` 登记例外）；⑤ `client->host=0 host->client=0`；④ `hits=1`（仅 `panels/register.ts` 的合并键）；⑥ 全仓别名 `0`；⑦ `NS行=2 OPEN_IN_EDITOR_NS=0 SETTINGS_ENTRY_ID=0 locale字面量=0`；全量 `check:repo` 9 → 1，其余十三段与基线逐段相同、无上升；`cordis.patch.yml` 零改动；十包 typecheck / test 退出码全 0，逐包用例数与开工基线相等（`dsh-plugin-shared` 141 → 151，增量即新增钉值 spec 的 10 条）。

**2. `dsh-git-worktree` 的 effect label 断言必须分层替换。** 该包 `src/client/index.ts` 的 7 条 effect label 中 3 条用 `${NS}` 拼接（dictionaries / worktreeSessionLookup service / settings card），4 条用包名前缀字面量（session badge slot / manager holder / fork entry menu / hero arming injection）。首轮全量替换把后 4 条也改成 `${NS}`，导致 45 条断言连锁红。判据：**读 src 的 label 实际形态再决定断言形态**，不按「NS 改了所以全改」推。

**3. `MAX_CACHE_IDS` 下沉后不保留 re-export。** `host/routes.ts` 改为从 `shared/protocol.ts` 取值后，**不加** `export { MAX_CACHE_IDS }`：design §C4 的「出口面不变」明确指该常量从本文件导出面消失（包出口面 `src/index.ts` 本就未导出它），保留 re-export 会让该判据失去意义。测试的 import 源同批改指 `shared/protocol.ts`，`expect(MAX_CACHE_IDS).toBe(200)` 钉值保留。

**4. 三处日历偏差（不阻塞，口径以任务卡的「不看行号」为准）。** design §C1/7.3 写「3 份 `css-modules.d.ts`」，实测 9 份（structure 改造后的树）；design §C4 与任务 3.3 的行号（`:3/:4`、`:99`、`:78/:79`）与实际（`:9/:10`、`:77`、`:76/:79`）不符。判定一律按符号名与计数，不按行号。

**5. 两处测试文案的就地改写属钉值同步。** `dsh-open-in-editor/tests/client/locales.spec.ts` 的 L1 用例标题原写「NS 固定为 open-in-editor」，随 NS 改长名同步为「NS 固定为 profile 条目 id」；`dsh-plugin-shared/tests/client/plugins-settings-seat.spec.ts` 的「字面量各出现一次且只在常量定义处」改为读 `slot-names.ts` 并追加「本模块零残留」一条——断言强度只增不减，没有新增或删除任何被测行为。

**7. 未落地的建议（留待裁决，不在本 spec 内）。** 六条官方槽名不在判定器的 `SLOT_LITERALS` 内，清零靠验收 ④ 的清单类 grep 取证；若要让该族获得门禁级证据，需先扩 `check-repo.mjs` 的 `slots` 段（属「不改判据」边界外）。
