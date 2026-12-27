---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

# 4.2 四处举例逐条实测

复核日期：**2026-12-02**（`date +%Y-%m-%d` 实测值；四处同一天）。执行目录：worktree `auto-08f60795`（每条命令均带该绝对 workdir，日志首行 `pwd` 留证）。四条均**真改文件、真跑门禁、真读到报错**，然后逐文件 `git checkout -- <该文件>` 还原并重跑到零命中。

判据来源与命令对照：

| 处 | 条款编号 | 门禁命令 | 判据实现 |
|---|---|---|---|
| A | `R-2-CM-SHARE-2` | `pnpm check:repo` | `scripts/check-repo.mjs:2174` `checkSharedMirrors()` + `scripts/lib/share-scan.mjs:140` `mirrorGroups()` |
| B | `R-1-CL-I18N-2` | `pnpm check:repo` | `scripts/check-repo.mjs:2727` `checkLocaleKeySets()` |
| C | `R-1-CL-I18N-5` | `pnpm lint` | `.oxlintrc.json` → `dsh/no-inline-style` |
| D | `R-2-CM-PKG-8` | `pnpm check:repo` | `scripts/check-repo.mjs:268` `checkNodeSideForm()` |

---

## A. `2-common-跨包共享与复制.md:36`（`R-2-CM-SHARE-2`）

**复核日期**：2026-12-02

**注入的字节级改动**：把座位文件整体替换为卡常量模块的字节内容（使两者逐字相同，保留「卡常量模块」那一侧的语义）。

```
cp packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts \
   packages/dsh-cost-panel/src/client/contracts/slot-contract.ts
```

- 改前：figma-mcp `md5=137e2eb57cb2e7e632f861da788dbe12`（779 B）、cost-panel `md5=c8e8d9342009ad4d394864ecb4c64662`（2092 B）。
- 改后：两者同为 `137e2eb57cb2e7e632f861da788dbe12`（cost-panel 变为 779 B，内容 = figma-mcp 的 `SETTINGS_CARD_ID` / `SETTINGS_CARD_ORDER` / `SETTINGS_CARD_SLOT` 三段）。
- `git status --porcelain -- packages` → ` M packages/dsh-cost-panel/src/client/contracts/slot-contract.ts`。

**所用命令原文**：

```
pnpm check:repo
```

**命中消息原文（逐字，退出码 1）**：

```
packages/dsh-cost-panel/src/client/contracts/slot-contract.ts: R-2-CM-SHARE-2: slot-seat 伴随断言不成立：未从共享包 client 入口取 SETTINGS_PLUGIN_ITEM_SLOT
packages/dsh-cost-panel/src/client/contracts/slot-contract.ts: R-2-CM-SHARE-2: slot-seat 伴随断言不成立：未从共享包 client 入口取 SettingsPluginItemOwnerProps
packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts: R-2-CM-SHARE-2: slot-seat 伴随断言不成立：未从共享包 client 入口取 SETTINGS_PLUGIN_ITEM_SLOT
packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts: R-2-CM-SHARE-2: slot-seat 伴随断言不成立：未从共享包 client 入口取 SettingsPluginItemOwnerProps
packages/dsh-plugin-shared/README.md: R-2-CM-SHARE-4: 导出「SETTINGS_PLUGIN_ITEM_SLOT」的使用方清单登记为「dsh-cost-panel、dsh-git-worktree、dsh-open-in-editor、dsh-session-notification」，实际导入为「dsh-git-worktree、dsh-open-in-editor、dsh-session-notification」
packages/dsh-plugin-shared/README.md: R-2-CM-SHARE-4: 导出「PLUGINS_SETTINGS_ITEM_SLOT」的使用方清单登记为「dsh-figma-mcp、dsh-git-worktree、dsh-open-design-mcp、dsh-open-in-editor、dsh-prompt-hub、dsh-session-notification、dsh-ui-plus」，实际导入为「dsh-cost-panel、dsh-figma-mcp、dsh-git-worktree、dsh-open-design-mcp、dsh-open-in-editor、dsh-prompt-hub、dsh-session-notification、dsh-ui-plus」
packages/dsh-cost-panel/src/client/contracts/slot-contract.ts:4: R-1-CM-DOC-3: @module 取值 dsh-figma-mcp/client/contracts/slot-contract 与目录布局不符，应为 dsh-cost-panel/client/contracts/slot-contract
check:repo失败（7 处）
[ELIFECYCLE] Command failed with exit code 1.
```

退出码 **1**。`R-2-CM-SHARE-2` 共 4 条（同一镜像组两个成员各 2 条，顺序为 cost-panel 在前、figma-mcp 在后）。另 3 条是同一注入的连带命中（两条 `R-2-CM-SHARE-4` 因座位文件不再从共享包取该常量、一条 `R-1-CM-DOC-3` 因文件头 `@module` 随内容一起搬了过去），不是 SHARE-2。

**还原后零命中的实测读数**：

```
git checkout -- packages/dsh-cost-panel/src/client/contracts/slot-contract.ts
post md5: figma=137e2eb57cb2e7e632f861da788dbe12 cost=c8e8d9342009ad4d394864ecb4c64662   # 双回到原值
git status --porcelain -- packages → 空
pnpm check:repo → check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））；RC=0
```

判据同源读数（还原后 `mirrorGroups()`）：`src/client/contracts/slot-contract.ts => dsh-cost-panel, dsh-git-worktree, dsh-open-in-editor, dsh-session-notification` —— **figma-mcp 不在组内**，与条款「不构成镜像组」一致。

---

## B. `1-client-locales与样式.md:28`（`R-1-CL-I18N-2`）

**复核日期**：2026-12-02

**注入的字节级改动**：删 `packages/dsh-ui-plus/src/client/i18n/index.ts` 第 67 行（`zh` 字典里的一行，`en` 侧同名条目保留）。

```
-  [KEY.enabledLabel]: '启用侧栏样式修正',
```

- 改前 `md5=b54db0dfeee253f5c2cd3a86eb4918e0`，删后 `md5=23fce2396a486936256bd7858678ef5f`。
- `git status --porcelain -- packages` → ` M packages/dsh-ui-plus/src/client/i18n/index.ts`。

**所用命令原文**：

```
pnpm check:repo
```

**命中消息原文（逐字，退出码 1）**：

```
packages/dsh-ui-plus/src/client/i18n/index.ts: R-1-CL-I18N-2: en 有而 zh 缺的键：settings.enabledLabel
check:repo失败（1 处）
[ELIFECYCLE] Command failed with exit code 1.
```

退出码 **1**，全部命中仅 1 条。**与条款 :28 写的期望消息逐字一致**（含「en 有而 zh 缺」的方向词与 `settings.enabledLabel` 键名）→ 条款此处**不需要就地校正**：4.1 的静态推导经实跑证实，改前猜测 = 改后实测。故本任务对 `docs/standards/**` 的字节改动为 **0**。

**还原后零命中的实测读数**：

```
git checkout -- packages/dsh-ui-plus/src/client/i18n/index.ts
post md5: b54db0dfeee253f5c2cd3a86eb4918e0
git status --porcelain -- packages → 空
pnpm check:repo → check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））；RC=0
```

---

## C. `1-client-locales与样式.md:58`（`R-1-CL-I18N-5`）

**复核日期**：2026-12-02

**注入的字节级改动**：把 `packages/dsh-plugin-shared/src/client/components/base/select.tsx:152` 的变量引用换成行内对象字面量（属性值全为字面量，与该常量定义逐项相同）。

```
-          <span style={LABEL_STYLE}>{selected?.label ?? props.placeholder ?? ''}</span>
+          <span style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'left' }}>{selected?.label ?? props.placeholder ?? ''}</span>
```

- 改前 `md5=df3e508f411718e9f407e1dbbf24b0ec`，改后 `md5=6a5f751ffc8115872768f85903dddd3c`。
- `git status --porcelain -- packages` → ` M packages/dsh-plugin-shared/src/client/components/base/select.tsx`。

基线反证（同一文件、未注入时）：`pnpm lint` 零输出、**RC=0** —— `style={LABEL_STYLE}` 这种变量引用确实不在判定面内。

**所用命令原文**：

```
pnpm lint
```

**命中消息原文（逐字，退出码 1）**：

```
packages/dsh-plugin-shared/src/client/components/base/select.tsx:88:7: Variable 'LABEL_STYLE' is declared but never used. Unused variables should start with a '_'. [Error/eslint(no-unused-vars)]
packages/dsh-plugin-shared/src/client/components/base/select.tsx:152:17: 行内 style 的属性值全为字面量，属静态样式，移入同名 .module.css（R-1-CL-I18N-5） [Error/dsh(no-inline-style)]

2 problems
[ELIFECYCLE] Command failed with exit code 1.
```

退出码 **1**，`2 problems`。条款命中的那条是第二行（`:152:17`、`[Error/dsh(no-inline-style)]`、消息以 `（R-1-CL-I18N-5）` 收尾，**逐字**）。第一行是注入的副作用——`LABEL_STYLE` 失去唯一引用，被 `eslint(no-unused-vars)` 判为未使用；不是条款判据。条款 :58 那句是边界说明、不含期望消息文本，故**不需要就地校正**。

**还原后零命中的实测读数**：

```
git checkout -- packages/dsh-plugin-shared/src/client/components/base/select.tsx
post md5: df3e508f411718e9f407e1dbbf24b0ec
git status --porcelain -- packages → 空
pnpm lint → 零输出；RC=0
```

---

## D. `2-common-插件包骨架.md:131`（`R-2-CM-PKG-8`）

**复核日期**：2026-12-02

**注入的字节级改动**：删 `packages/dsh-session-notification/package.json` 的 `dsh.client` 整块（:81–91），保留 `src/client/` 目录与 `exports["./client"]`。

```
-    "bundle": {
-      "patch": "./cordis.patch.yml"
-    },
-    "client": {
-      "inject": [
-        "@deepseek-ai/dsh-client-locale",
-        "@deepseek-ai/dsh-client-runtime",
-        "@deepseek-ai/dsh-client-ui-primitives",
-        "@deepseek-ai/dsh-client-ui-conversation",
-        "@deepseek-ai/dsh-client-ui-settings",
-        "@deepseek-ai/dsh-client-ui-settings-plugins"
-      ],
-      "platform": "web"
-    }
+    "bundle": {
+      "patch": "./cordis.patch.yml"
+    }
```

- 改前 `md5=f9117d9234c0f8784f391eff1954f5e3`，改后 `md5=2e22c378845d6ad500878da7eeef6e92`。
- 注入后核对：`dsh.client` = `undefined`；`src/client/` 目录 = `exists`；`exports["./client"]` = `{"types":"./lib/types/client/index.d.ts","default":"./lib/client.js"}`（三处形态按预期错位）。
- `git status --porcelain -- packages` → ` M packages/dsh-session-notification/package.json`。

**所用命令原文**：

```
pnpm check:repo
```

**命中消息原文（逐字，退出码 1）**：

```
packages/dsh-session-notification: R-2-CM-PKG-8: 纯 Node 侧包（无 `dsh.client`）出现浏览器侧产物：存在 `src/client/` 目录、`exports` 存在 `./client` 键；真因是声明与目录/导出键不同侧
packages/dsh-session-notification/tsdown.config.ts: R-1-CM-RT-4: 纯 Node 侧包未传 `client: false`（缺省按双端产出浏览器半区）
check:repo失败（2 处）
[ELIFECYCLE] Command failed with exit code 1.
```

退出码 **1**，**共 2 条命中**：

- `R-2-CM-PKG-8` 一条消息里合并两处（`存在 src/client/ 目录` + `exports 存在 ./client 键`），与条款 :131 引用的消息**逐字一致**，「一次合并报出两处」字面成立。
- `R-1-CM-RT-4` 一条是**连带命中**（4.1 的 CONCERN 3 静态预测成立）：删掉 `dsh.client` 后该包按「纯 Node 侧包」入档，而它的 `tsdown.config.ts` 没传 `client: false`。条款 :131 的负例复验没有提到这一条——见 CONCERNS。

**还原后零命中的实测读数**：

```
git checkout -- packages/dsh-session-notification/package.json
post md5: f9117d9234c0f8784f391eff1954f5e3
post dsh.client: {"inject":["@deepseek-ai/dsh-client-loca...   # 六项 inject + platform:web 回到原值
git status --porcelain -- packages → 空
pnpm check:repo → check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））；RC=0
```

---

## 收工门禁与指纹

- `pnpm check:all`（worktree 内）：**RC=0**，尾部——

```
ok   lint
ok   fmt:check
ok   check:repo
ok   check:standards
ok   check:gate
ok   check:git
ok   typecheck
ok   test
ok   build

check:all 通过（9 项）
```

- 指纹（开工前 / 收工后，命令同任务卡，`shasum -a 256`）：`5861fc2d2699271a6e7bf00296c85cc69996c79246d913ffe53ba4f2f5910fe9` / `5861fc2d2699271a6e7bf00296c85cc69996c79246d913ffe53ba4f2f5910fe9`，**一致**。本任务对 `docs/**`、`.kiro/specs/**/design.md`、`tasks.md`、`.kiro/steering/roadmap.md` 的字节改动为 **0**（四处举例均无需就地校正）。
- `git status --porcelain -- packages`：**空**（四次注入痕迹零残留）。
- 日志自检（`impl-4.2.log`）：worktree 绝对路径出现 **1** 次；主检出绝对路径**单独出现 0 次**（原始子串 1 次，全部是 worktree 路径的前缀，已按「排除 `/.dsh/worktree/` 前缀」口径复核）。

## CONCERNS

- **A 的「改成逐字相同 → 镜像条款命中」是方向依赖的**：我实跑的方向是「座位文件 ← 卡常量模块」（保留卡常量语义），命中 4 条 `R-2-CM-SHARE-2`；反方向（`cp packages/dsh-cost-panel/src/client/contracts/slot-contract.ts packages/dsh-figma-mcp/src/client/contracts/slot-contract.ts`，即让 figma-mcp 采用座位内容）实测 **`R-2-CM-SHARE-2` 零命中**，只出 2 条 `R-2-CM-SHARE-4` + 1 条 `R-1-CM-DOC-3`，退出码 1。原因：`src/client/contracts/slot-contract.ts` 这条路径**已登记**，登记项的伴随断言是 `slot-seat`；把座位内容复制过去后伴随断言成立，于是镜像组存在但不报 SHARE-2。也就是说，SHARE-2 的命中只来自「同名同内容且共享文本不是座位文件」这一支（伴随断言失败），不是「同名同内容」本身。条款 :36 的句子只断言现状（同名不同内容），本身没说错，故未改；但若有读者反向注入会看不到 SHARE-2，建议评审决定是否在该句补一句「同内容会让镜像组按登记项的伴随断言判」。
- A 的注入连带 3 条别的条款命中（`R-2-CM-SHARE-4` ×2、`R-1-CM-DOC-3` ×1），已在上面逐字列全；它们由「座位文件内容被搬走」引起，与 SHARE-2 的判定无关，记录在此避免被读成 SHARE-2 多报。
- B 的实测消息与 4.1 静态推导**逐字一致**，条款 :28 未改（改前猜测 → 改后实测：`R-1-CL-I18N-2: en 有而 zh 缺的键：settings.enabledLabel` → `R-1-CL-I18N-2: en 有而 zh 缺的键：settings.enabledLabel`）。B 的注入还会让 `tsc` 变红（两侧 `satisfies Record<UiPlusKey, string>`），故只跑 `check:repo`，未跑 `check:all`（与 4.1 的 CONCERN 4 一致）。
- C 的注入多出 1 条 `eslint(no-unused-vars)`（`LABEL_STYLE` 失去唯一引用），所以是 `2 problems` 而不是 `1 problem`；条款那条 `R-1-CL-I18N-5` 逐字命中。条款 :58 不含期望消息，未改。
- D 实跑是 **两条命中**（PKG-8 一条含两处 + RT-4 一条）。条款 :131 的「一次合并报出两处」指 PKG-8 内部把两处浏览器侧产物并进一条消息——这句话**字面仍然成立**，故我**没有就地校正**；但读者照条款复跑会多看到一条 `R-1-CM-RT-4`，而 `R-1-CM-RT-4` 条款自身的负例复验记的是「未使用共享 tsdown 工厂」那一支，没有覆盖「纯 Node 侧包未传 `client: false`」这一支，所以读者无从从条款面预期到它。是否在 :131 补注由评审裁定。
- D 的另外两半（`dsh-open-in-editor` 的单键形态、`dsh-plugin-shared` 共享库例外零命中）是 4.1 未改写的既有文本，不在本任务复验面，**未重跑**。
- 条款 :28 与 :131 的「已复核——2026-12-01」是 4.1 的落笔日期（时间性读数），本次实测日期是 **2026-12-02**；我未改条款日期，复核日期以本回执与 `impl-4.2.log` 为准。
- 并发环境：该 worktree 里有其它任务未提交的改动（`docs/limits/**`、`docs/规范维护.md`、`.kiro/**` 文档）与 `tmp/remove-whale-on-desk/`（3.3 的产物）。我的注入只碰 `packages/` 下 4 个文件，逐条用精确路径 `git checkout -- <该文件>` 还原，未执行任何 `checkout .` / `stash` / `reset --hard` / `clean`；`tmp/` 内 3.3 的产物未动，本任务没有在 worktree 内新建临时文件（临时脚本落在 `/tmp` 且已删）。
- 日志自检脚本第一版因未把日志路径导出给 `node -e` 而报 `ERR_INVALID_ARG_TYPE`，修正后重跑；日志里两次输出都在，最终读数是上面那组（worktree 1 次 / 主检出单独 0 次）。

STATUS: DONE
