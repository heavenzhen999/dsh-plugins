STATUS: DONE / TASK: 3.2 / RC: 0

# 3.2 复核 GIT 与宿主配置族（2 + 6 条）· 实现回执

## 0 落点、提交与门禁

- 规则面提交：`e896d026 docs(standards): GIT 与宿主配置族 8 条复核完毕`
  （6 文件：`1-common-GIT.md`、`1-host-配置与设置.md`、`docs/门禁规范.md`、`docs/todo/…`
  §12、`scripts/check-git.mjs`、`scripts/check-repo.mjs`）。
- spec 产物提交：`6546702e docs(standards-enforcement): 回填 GIT/HS-CFG 清点行`（`inventory.md`）。
- 两笔提交前各跑一次 `pnpm check:all`，均 9 项 ok / RC=0；提交后独立复跑一次，RC=0（见 §4）。
- 8 条的首句全部为 `机械判定。`（都有命令且实测退出码 1），没有一条落人工判定，故不存在保留立据核查的条款。
- 改动面：只动两个条款文件、`docs/门禁规范.md` §1 的 GIT/CFG 两行、`scripts/check-git.mjs`、
  `scripts/check-repo.mjs` 的 `config` 段、`inventory.md` 的 GIT/HS-CFG 行、`docs/todo` 追加。
  `1-common-类型与依赖.md`、TYPE 族、`locales` 段（I18N-1）与其余族零改动。
- 注入过的源文件全部还原，收尾 `git status --porcelain` 只剩未跟踪回执（`impl-3.1.md` 按指示未动，
  新增 `impl-3.2.md`）。GIT-2 改过的 `.git/config` 与 `.githooks/` 已逐项核对（见 §1）。

## 1 八条逐条实测

通用手法：改真实文件（或真实 git 状态）→ 跑该条判据命令 → 抄消息段 → `git checkout -- <文件>` /
还原 git 配置 → 复跑同一命令确认零命中。CFG 族一律用 `node scripts/check-repo.mjs config`
（只跑该段，避免 `locales` 段的 I18N-1 抢报 CFG-4）。消息段按 §1.4-4 抄「条款编号: 消息」，不含文件前缀与位置列。

| 条款 | 注入点 | 命令 | RC | 抄下的消息段原文 | 还原后复跑 |
| --- | --- | --- | --- | --- | --- |
| R-1-CM-GIT-1 | 空提交首行 `minor fix` | `pnpm check:git` | 1 | `R-1-CM-GIT-1: 提交首行不是 <type>(<scope>): <subject> 形态：minor fix` | RC=0，零命中 |
| R-1-CM-GIT-1 | 空提交首行 `feat(规范维护): probe chinese scope` | `pnpm check:git` | 1 | `R-1-CM-GIT-1: 提交首行不是 <type>(<scope>): <subject> 形态：feat(规范维护): probe chinese scope` | RC=0，零命中 |
| R-1-CM-GIT-1 | 空提交首行 `feature(repo): probe bad type` | `pnpm check:git` | 1 | `R-1-CM-GIT-1: 提交 type「feature」不在允许集内` | RC=0，零命中 |
| R-1-CM-GIT-2 | 删 `.githooks/pre-commit` | `pnpm check:git` | 1 | `R-1-CM-GIT-2: 缺少该钩子` | RC=0，零命中（`ls .githooks/` 两钩子俱在） |
| R-1-CM-GIT-2 | `git config core.hooksPath /tmp/nowhere` | `pnpm check:git` | 1 | `R-1-CM-GIT-2: core.hooksPath 指向 /tmp/nowhere，应为 .githooks` | RC=0，零命中（值回 `.githooks`） |
| R-1-CM-GIT-2 | `git config --unset core.hooksPath` | `pnpm check:git` | 1 | `R-1-CM-GIT-2: core.hooksPath 未装载（应为 .githooks）` | RC=0，零命中（值回 `.githooks`） |
| R-1-CM-GIT-2 | 根 `package.json` 的 `prepare` 改 `echo no-hooks` | `pnpm check:git` | 1 | `` R-1-CM-GIT-2: `prepare` 脚本未装载钩子（缺 `git config core.hooksPath .githooks`） `` | RC=0，零命中（`prepare` 回原值） |
| R-1-HS-CFG-1 | ① 落点：`figma-mcp` 的 `src/client/index.ts` 追加 `z.object(` | `node scripts/check-repo.mjs config` | 1 | `R-1-HS-CFG-1: 配置 schema 未落在 src/behaviors/config.ts（落点）` | RC=0，零命中 |
| R-1-HS-CFG-1 | ② 纯度：`figma-mcp` 的 `src/shared/config.ts` 加 schemastery 值导入 | 同上 | 1 | `R-1-HS-CFG-1: 出 @deepseek-ai/schemastery 的 import 语句（纯度）` | RC=0，零命中 |
| R-1-HS-CFG-1 | ③ 转出残留：`shared/config.ts` 追加 `export * from './defaults.ts'` | 同上 | 1 | `R-1-HS-CFG-1: 仍转出 ./defaults.ts（转出残留）` | RC=0，零命中 |
| R-1-HS-CFG-1 | ④ 内联：`src/index.ts` 追加 `z.object(` | 同上 | 1 | `R-1-HS-CFG-1: 模块根内联了配置 schema（内联）` | RC=0，零命中 |
| R-1-HS-CFG-1 | ⑤ 导出形态：改 `Config as ConfigAlias` | 同上 | 1 | `` R-1-HS-CFG-1: `Config` 不得带 `as` 别名导出（导出形态） `` | RC=0，零命中 |
| R-1-HS-CFG-1 | ⑥ 存在性：值导出改 `export *` | 同上 | 1 | `` R-1-HS-CFG-1: 模块根以 `export *` 裸转出，不算 `Config` 原样再导出（导出形态） `` | RC=0，零命中 |
| R-1-HS-CFG-2 | 布尔漏标：`session-notification` 的 `eventRow.enabled` 去 `.volatile()` | 同上 | 1 | `` R-1-HS-CFG-2: 布尔字段 enabled 缺 `.volatile()`，不进设置表单 `` | RC=0，零命中 |
| R-1-HS-CFG-2 | 设置卡写入口漏标：`birthday` 去 `.volatile()` | 同上 | 1 | `` R-1-HS-CFG-2: 设置卡写入字段 birthday 缺 `.volatile()`，宿主不把它投影进表单 `` | RC=0，零命中 |
| R-1-HS-CFG-2 | 反向误标：`git-worktree` 的 `dirName` 加 `.volatile()` | 同上 | 1 | `` R-1-HS-CFG-2: 字段 dirName 标了 `.volatile()` 却不在设置面消费（进程级常量不进表单） `` | RC=0，零命中 |
| R-1-HS-CFG-3 | `cost-panel` 的 `src/index.ts` 追加 `const cfgSnapshotProbe = readConfigValues(cfg)` | 同上 | 1 | `` R-1-HS-CFG-3: `readConfigValues()` 的结果绑定为整份快照（现值应逐次现取） `` | RC=0，零命中 |
| R-1-HS-CFG-4 | `figma-mcp` 的 `ENTRY_ID` 改成 `heavenzhen999-dsh-figma-bridge` | 同上 | 1 | `R-1-HS-CFG-4: 命名空间「heavenzhen999-dsh-figma-bridge」与 patch 条目 id「heavenzhen999-dsh-figma-mcp」不一致` | RC=0，零命中 |
| R-1-HS-CFG-5 | 回退字面量：`cost-panel` 的 `index.ts` 追加 `readConfigValues(cfg).refreshMs ?? 60000` | 同上 | 1 | `R-1-HS-CFG-5: 字段 refreshMs 在 schema 外再写回退字面量` | RC=0，零命中 |
| R-1-HS-CFG-5 | `defaultConfig` 越界取用：追加 `const cfFiveDefault = defaultConfig.refreshMs` | 同上 | 1 | `` R-1-HS-CFG-5: `defaultConfig` 被当作默认值直接取用（未流入 schema 解析） `` | RC=0，零命中 |
| R-1-HS-CFG-6 | 凭据出境：`cost-panel` 的 `index.ts` 追加 `ctx.logger.info('probe', cfg.providers.deepseek.apiKey)` | 同上 | 1 | `R-1-HS-CFG-6: 凭据字段 apiKey 进入日志 / 错误信封 / 落盘出口` | RC=0，零命中 |

**偏差记录**：8 条的判据全部是脚本，不存在 `tsc` 参与，故没有「诊断时报 2」这类退码偏差；每次命中都是
单条 RC=1、还原后 RC=0。唯一需要说明的是注入技巧：CFG-4 的注入点选 `src/shared/config.ts` 的
`ENTRY_ID` 而不是 `src/client/i18n/index.ts` 的 `NS`，因为后者会同时被 `locales` 段的 I18N-1 抢报
（本次只跑 `config` 段，故未发生抢报；若跑全量 `check:repo`，同一注入会出 I18N-1 + CFG-4 两条，
I18N-1 不是本条载体，本条判别力仍由 CFG-4 自己的断言给出）。

**判据补建（本任务新增）**：
- `scripts/check-git.mjs`（GIT-2）：原判据只在 `hooksPath` 非空且不等于 `.githooks` 时报，
  「未装载」与「`prepare` 缺装载命令」两个分支缺失，本次补齐（条款原文两条都在）。
- `scripts/check-repo.mjs` 的 `config` 段：CFG-2～6 原本无判据（`inventory.md` 已登记 5 条缺口），
  本次按条款判定方式补建：CFG-2 布尔字段 + 设置卡 `commit('<字段>'` 键漏标、volatile 字段不被
  `src/client/**` 引用（反向代理）；CFG-3 `readConfigValues()` 整份快照绑定；CFG-4 `src/**`
  命名空间字面量 ⇄ 条目 id（`locales` 段的 I18N-1 判据未动）；CFG-5 schema 外回退字面量 +
  `defaultConfig` 成员读取 / 展开；CFG-6 `role('secret')` 字段与日志 / 信封 / 落盘标记同行共现。
  未新增门禁步骤（`STEPS` 仍 9 项）。

## 2 GIT-1 的生效时点（实证结论）

实验序列（提交 A = `e896d026` 为当时 HEAD）：

1. `pnpm check:git` @A → 通过，RC=0。
2. 不带 `--no-verify` 造坏提交 `minor fix`：**pre-commit 读的是 A（好提交）→ 全部通过 → 提交成功**，
   HEAD 变成 `32789a1d`。⇒ 坏提交不会被自己拦住（时点 = 下一次提交之前）。
3. 此时 `pnpm check:git` → `R-1-CM-GIT-1: 提交首行不是 …：minor fix`，RC=1。
4. 下一次正常提交（不带 `--no-verify`）：pre-commit → `check:git` 读 HEAD=坏提交 → 失败 →
   `check:all 失败（1/9 项）`，提交被拦，HEAD 未动。
5. `git commit --amend -m 'docs(standards): probe amend'`（不带 `--no-verify`）：pre-commit 读的仍是
   坏提交 → 同样被拦 → **自锁成立**。
6. `git commit --amend --allow-empty --no-verify -m 'chore(repo): probe amend fixed'` → 成功；
   `pnpm check:git` RC=0（`--no-verify` 破锁）。
7. `git reset --soft A` 清掉探测提交；HEAD 回 `e896d026`，工作区干净，`pnpm check:git` RC=0。

**结论**：任务原文的时点描述**成立**（当次不拦、下一次炸、改它要过 pre-commit 而 pre-commit 又判这条旧消息 → 自锁）。
补两点原文未写的坑：① 破锁只给 `--no-verify` 不够——把坏消息改好后该空提交会变空，git 直接拒绝 amend，
必须同时给 `--allow-empty`；② 第 2 步能通过的前提是「坏提交本身是空提交」——若坏提交带真实文件改动，
pre-commit 仍然读旧 HEAD、依然通过，结论不变。

## 3 形式收敛

- 8 条判定方式各加首句 `机械判定。`（其余文字逐字保留，按需求 2.4）。
- 8 条负例复验全部收敛为单行 `已复核——2026-11-29：<消息段…>`；CFG-1 的六类以大段实测记录
  原样保留的旧形态已替换为一行六段（`；` 分隔，每类只留报错文案原文，丢行号与注入细节）。
- GIT/CFG 两族原本没有独立「立据核查」段，故无删除动作；CFG-1 旧的「上轮回执」长段随负例复验替换一并移除。
- `docs/门禁规范.md` §1：GIT 行与 CFG 行的承载载体写实到本次实现的判据面，状态仍为「已落地」（括注差异）。
- `docs/todo/20261026-规范落地差距.md` 追加 §12（5 条判据面差额 + 裁法建议），旧条目一条未删。

## 4 收尾复跑

- 规则面提交前 `pnpm check:all`：9 项 ok，RC=0。
- spec 产物提交前 `pnpm check:all`：9 项 ok，RC=0。
- 全部改动落库后独立复跑 `pnpm check:all`：`check:all 通过（9 项）`，RC=0。
- `node scripts/check-repo.mjs config` RC=0；`pnpm check:git` RC=0（最近提交 `6546702e`）；
  `pnpm check:standards` RC=0（19 族 / 143 条 / 20 条规则）。
- `git status --porcelain`：只剩未跟踪的 `task-back/impl-3.1.md`（按指示未动）与本次回执 `impl-3.2.md`。

## 5 CONCERNS

1. **判据面窄于条款集合（最重要一条，已登记 `docs/todo` §12）**：CFG-2 的「进程级常量不得 volatile」
   与「非布尔、非设置卡写入口的用户可编辑字段」、CFG-3 的「该用 `readConfigValues()` 而未用」正向面、
   CFG-5 的「第二份默认值常量」、CFG-6 的间接出境面，判据都判不到（理由与补法在 §12）。按需求 2.4
   「加首句时判定方式其余文字逐字保留」，我没有把这些差额写进条款，只写进 todo；请收口时决定是否
   改条款口径或补静态真源。
2. **`docs/门禁规范.md` §2 与需求 8.3 的冲突**：§2 说「复核发现断言没覆盖条款写明的判据 → 状态改
   `部分落地`」，需求 8.3 说范围内族状态列不得留「部分落地 / 待落地」。本次按需求 8.3 保留「已落地」
   （括注判据面 + 指向 todo §12）。若收口按 §2 判，CFG 行应改「部分落地」——这是口径裁决，非本任务能自裁。
3. **GIT-1 判据未改**（按指示）：`scope` 的允许集判据是 `[a-z0-9-]+` 形态集，条款正文写的是
   「包短名或 `repo`」枚举。实仓提交大量使用主题名 `standards` / `standards-enforcement` /
   `maintenance` / `web`，按枚举落地会判掉现存提交并自锁，故只登记差额（todo §12 第 1 行）。
4. **CFG-5 的条款违规示例与三包现状冲突**：条款点名「额外导出 `defaultConfig` 并在组合入口套用」为违规，
   而 `dsh-cost-panel` / `dsh-figma-mcp` 现状正是该形态（`defaultConfig` 指向
   `CONFIG_DEFAULTS`，只作 `ConfigSchema(defaultConfig)` 入参）。判据只判「当值取用」，未判常量存在性；
   若按示例逐字判，需改三包组合入口（越本任务 Boundary），已在 todo §12 登记裁决建议。
5. **单行形态接近可读性上限**：CFG-1 六类并列（约 400 字符）与 GIT-1 三条并列（约 300 字符）已是单行
   可读性上限，再增加类别会不可读。建议收口时议一次多类条款的负例复验形态（例如多类是否允许按类分行、
   分行是否违背「单行实证」），本任务不自创新形态。
6. **CFG-1 的六类是在单包（`dsh-figma-mcp`）逐类注入**：同一段代码路径、同一分支，未逐包重复注入；
   承继说明：六类全部本次实测，无一条照抄 2026-11-03 的旧回执。
7. **CFG-2 的反向代理口径**：用「volatile 字段是否被 `src/client/**` 引用」代理「是否进设置表单」，
   当前 9 个包全部成立（零命中）。若将来出现「只被 host 消费但确实需要 volatile」的字段，会被误报——
   这是代理口径的已知代价，已在 todo §12 记录。
8. **`docs/todo` 未结项**：GIT/CFG 两族在 §12 新增的 5 条待裁项未结（§9.1.1 与 §10.4 的 CFG-1 落点旧条目
   仍是历史结论，不需再动）。`pnpm check:all` 的 9 项里没有任何一项会因这 5 条待裁而红。
9. **一处过程事故（不留在 diff）**：GIT-1 的首次注入用 `git reset --hard` 还原时误清了当时未提交的
   `check-repo.mjs` / `check-git.mjs` 改动，随后全部重做并重新逐条实测（本回执表格里的 CFG 族消息段
   均来自重做后的输出）；事故未进入任何提交，脚本现状 = 已在 `e896d026` 落库的版本。
