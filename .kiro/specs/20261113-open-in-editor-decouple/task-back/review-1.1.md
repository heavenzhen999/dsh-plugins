---
STATUS: APPROVED
VERDICT: APPROVED
TASK: 1.1
RC: 0
---

## 机械检查

| 检查 | 结果 |
|---|---|
| Tests | PASS — `pnpm -C packages/dsh-open-in-editor test` **RC=0**，`Test Files 29 passed (29)` / `Tests 501 passed (501)`（首评 498，本票新增 3 项，与新增断言数一致） |
| Typecheck | PASS — **RC=0**，`tsc --noEmit` 无输出 |
| Lint（oxlint，包级） | PASS — 65 files / 0 warnings / 0 errors |
| Format（oxfmt --check，两新文件） | PASS — `All matched files use the correct format` |
| TBD/TODO/FIXME/HACK/XXX | CLEAN — 0 matches |
| 硬编码密钥 | CLEAN — 0 matches |
| `any` / `@ts-*` / `eslint-disable` | CLEAN — 0 matches |
| Boundary（`EditorCatalog`） | WITHIN — 仍只两个新增文件；`git status --porcelain -uall` 无其它改动，`src/client/components/menu/app-labels.ts`、`protocol.ts`、host/client 面、`tasks.md` 均未触碰 |
| Boundary audit | CLEAN — 零 import / 零 require / 无 node builtin；剥注释后 CJK 文案 0 处；无 svg/viewBox；仍为纯常量面 |
| RED 阶段 | VERIFIED（沿用 `task-back/impl-1.1.log:42-56`，本轮整改未删除该证据；本轮另做了反向变异验证，见下） |

## 整改逐条复核（独立实测）

### Important 1 — 原型链泄漏：真实修复

- 代码：`editor-catalog.ts:320-323` 改为 `Object.create(null)` 的 `SPEC_TABLE` 逐键写入 + `Object.freeze`，`editorSpecOf` 保持 `EDITOR_SPECS[id]`（null-prototype 下未知键即 `undefined`，与「或 `Object.hasOwn`」二选一等价，符合我的整改口径）。
- 现场实测（临时探针，跑完即删）：`Object.getPrototypeOf(EDITOR_SPECS) === null`；`editorSpecOf('constructor' | 'toString' | '__proto__')` 全部 `undefined`。
- **反向变异验证**：临时把表退回 `Object.fromEntries`，`tests/shared/editor-catalog.spec.ts` 的 `检索表无原型链泄漏` 立即 FAIL（`Tests 2 failed | 11 passed`）；还原后 `shasum` 与备份逐字节相同、13 项全绿。断言是真断言，不是架子。

### Important 2 — qoder 死候选：真实修复

- 代码：`editor-catalog.ts:307` → `['qoder', 'qoder.exe', '/Applications/Qoder IDE.app/Contents/Resources/app/bin/qoder']`，带前导 `/`。
- 实机核对：`readlink /usr/local/bin/qoder` = `/Applications/Qoder IDE.app/Contents/Resources/app/bin/qoder`，与本候选**逐字一致**；与 `历史计划文档` 记录的形态亦一致。实现者自述「本机 bundle 不存在、软链悬空」属实（`existsSync` = false），但那是环境状态，不构成代码缺陷：候选等价于既有 CLI 软链目标，安装恢复即命中。
- **反向变异验证**：临时改回 `Qoder.app/Contents/MacOS/Qoder`，`候选一律为裸名或绝对路径` 立即 FAIL 并给出 `qoder 的候选 Qoder.app/Contents/MacOS/Qoder 既不是裸名也不是绝对路径`；还原后全绿。
- 新增的跨项结构断言（`!includes('/') || startsWith('/')`）覆盖全部 35 项 × 全部候选，能拦住 `subprocess-local`「含 `/` 且非绝对路径 → throw」这一失效模式（`packages/subprocess/subprocess-local/src/index.ts:168-186`）。

### Suggestion 3 — `filemanager` 收窄：采纳且正确

`editor-catalog.ts:121` 已收回为 `['xdg-open']`。`nautilus` / `dolphin` / `thunar` 已删除，「不新增识别能力」约束满足。

### Suggestion 4 — `xcode` 能力缺口：处理站得住

补了 `/Applications/Xcode-beta.app/Contents/MacOS/Xcode`（`editor-catalog.ts:166-172`，含注释说明与官方 `xcode-select -p` 的差异）。我方复核官方实现（`host/open-in-app/src/resolver.ts:495-505`）确认：官方确为 `xcode-select -p` → bundle → `xed` + `open -a <bundle>` 兜底。零 IO 常量面无法表达动态探测，静态近似 + 显式注释是正确取舍；自定义路径缺口属 2.x host 解析层。**遗留动作**（不属 1.1，转派发方）：该缺口需在任务 2.1 派发时写进验收面，否则无人承担。

### Suggestion 5 — 「前 34 ≡ 官方」自守断言：已加且有效

`tests/shared/editor-catalog.spec.ts:21-57` 落 `OFFICIAL_ORDER_34`，`:85-90` 断言 `EDITOR_ORDER.slice(0,34)` 全等且 `slice(34)` 恰为 `[QODER_ID]`。实测对拍官方 `applications.ts` 的 `APP_LABEL_KEY`：`cat[:34] == official` 为 True。该断言不依赖 `app-labels.spec.ts`，4.1 迁移那条副本后不变量仍有人守。

## 全量独立复核（不受整改影响的部分一起重验）

- **35 项与顺序**：`EDITOR_ORDER` 长度 35、无重复、`qoder` 末位；与官方 `APP_LABEL_KEY` 前 34 项逐项相同；与 `src/client/components/menu/app-labels.ts` 的 `APP_LABEL_KEY_IDS` **35/35 顺序全等**（双份名册此刻确实一致）。
- **终端族**：8 项，与 `app-labels.ts` 的 `TERMINAL_FAMILY` 逐项相同（`ghostty, warp, iterm, kitty, windowsterminal, gitbash, gnometerminal, konsole`），不含通用 `terminal`，不含 `qoder`。
- **`vscode` 唯一替代标记**：仅 `EDITOR_SPECS.vscode.replacedByQoder === true`。
- **`EDITOR_SPECS` 键集 ≡ 名单**：`Object.keys` 35 项、顺序全等（null-prototype 不影响 `Object.keys` 插入序）。
- **`args` 含 `{path}`**：35/35 通过；`finder` / `terminal` 显式写 `{path}`，与官方「args 无 `{path}` 则把路径追加到末尾」等价。
- **bundle 内路径抽样**：`Xcode.app/Contents/MacOS/Xcode`、`Visual Studio Code.app/Contents/MacOS/Electron`（官方 `macApp` 语义，本机 bundle 实际叫 `Code`，属官方既有拼写，非本票引入）、`Ghostty.app/Contents/MacOS/ghostty` 与本机一致。

## 新发现（均非阻塞）

### 1. Suggestion — `/c/Program Files/Git/git-bash.exe` 通过了新断言但不是可用的 Windows 绝对路径

`editor-catalog.ts:292`。该串以 `/` 开头，故通过「裸名或绝对路径」断言；但它是 MSYS/Git-Bash 的盘符挂载写法。实测 `path.win32.isAbsolute('/c/...')` = **true**、`path.win32.resolve('/c/Program Files/Git/git-bash.exe')` = `\c\Program Files\Git\git-bash.exe`（落在当前盘根下的 `c\`），`subprocess-local` 走 `isAbsolute → [command] → stat`，在该机上恒 miss —— 是**静默死候选**而非抛错候选。

影响有限：同一项前面还有裸名 `git-bash.exe`，Windows 上若 PATH 含 Git 仍可命中（官方用 Uninstall 记录扫描，不依赖 PATH，差距已在 FYI 范围内并转 2.1）。建议二选一：改为 `C:/Program Files/Git/git-bash.exe`（`win32.isAbsolute` 为 true 且语义正确），或把断言的措辞从「绝对路径」收窄为「不含 `/` 或 POSIX/盘符绝对路径」，避免断言给出过度信心。

### 2. FYI — `EditorSpec` 模型无法表达官方 `shell-open` 通道

官方 `finder` / `explorer` 走 `kind: 'fixed' + launch: { kind: 'shell-open' }`，注释明确写「直接 `explorer.exe <dir>` spawn 不能可靠弹窗」（`host/open-in-app/src/catalog.ts:17-24, 181-201`）。本表只能表达 `candidates + args`，故 `explorer` 退化为 `explorer.exe <PATH>`。这是 design.md:349-367 已批准的模型限制，不是 1.1 越界；但任务 2.1 接通后 Windows 文件管理器行有可感知的行为差异，需在 2.1 的验收/冒烟里显式覆盖。

### 3. FYI — 双份名册仍并存

`app-labels.ts` 自持第二份 35 项名单，此刻与名册逐项一致；读面切换属任务 4.1 边界，本票不动是对的。仅提示在 4.1 之前改一处会漂移。

### 4. FYI — Windows 侧探测命中率低于官方

官方依赖 App Paths / Uninstall 记录 / `install-record` 扫描，本表一律退化为裸名（`Code.exe`、`studio64.exe`、`idea64.exe`…），仅当落在 PATH 才可解析。属「不新增识别能力」下的既定取舍，与首评 FYI 7 同一条，仍待 2.1 验收面承接。

## 结论

两项 Important 均已真实修复，且经反向变异证明对应断言会在缺陷复现时变红；三项 Suggestion 的处理结论（收窄 `filemanager`、静态近似 `xcode` 并入注释、补齐「前 34 ≡ 官方」自守断言）都站得住，未引入新问题，范围仍严格停在 `EditorCatalog` 的两个文件内。余下 1 项 Suggestion 与 3 项 FYI 均可留待 2.1 / 4.1 承接，不阻塞本票验收。
