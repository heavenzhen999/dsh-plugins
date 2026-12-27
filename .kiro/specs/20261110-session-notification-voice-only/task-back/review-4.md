---
STATUS: APPROVED
TASK: 4
RC: 0
EVIDENCE: task-back/review-4.md
---

## 变更摘要

**复评（第二轮）APPROVED**：上一轮唯一阻塞项已修复——`custom-audio.ts:16-17` 两行改后为「get 读到非 mp3 存量记录 → 视作无上传、继续内置语音单链」与「get reject → 视作无上传、继续内置语音单链；上传音频解码或播放失败 → 静默跳过本次播放」，与 `sounds.ts:197-211` 实现及 design.md「错误处理」表一致，同文件两行不再自相矛盾。复核 `git diff -U0 HEAD -- src`：非注释改动行仍只有 `src/version.ts:13` 一行版本字面量。门禁复跑（代码有改动，重跑成立）：TC_RC=0 / TEST_RC=0（13 文件 213 例）/ FMT_RC=0（645 文件）。

- 版本 lockstep 齐：`package.json` / `src/version.ts` / 包 `README.md`（头 + yaml 注释）/ `docs/limits`（头）四处 0.6.0；`tests/version.spec.ts:27`、`tests/package-assets.spec.ts:24-25` 仅改字面量，行为断言未动。全仓残留 `0.5.2` 均为历史沿革（README v0.5.1→v0.5.2 与 v0.5.2→v0.6.0 条目、docs/limits 「v0.5.2 起装配层按世代归一」）或 spec 自身文本。
- 文档口径与终态一致：每事件开关 + 上传 mp3 覆盖 + 语音不可用即无声；七选一/音色下拉说明已删。README 配置表与 `CONFIG_DEFAULTS`（volume 80 + 四行 enabled:true）逐项吻合，示例无 `sound` 字段。
- 三处注释改动零可执行变动：`git diff -U0 -- src` 的非注释改动行只有 `src/version.ts:13` 一行版本字面量。
- 三条门禁可复现：typecheck RC=0 / test RC=0（13 文件 213 例）/ oxfmt RC=0（645 文件）。
- ~~阻塞项（Important）~~ 已修复：`custom-audio.ts:17` 曾把「get 错误」与「解码失败」并列写成「静默跳过本次播放」，与实现及 design 相悖；第二轮已按 REMEDIATION 拆分措辞并复评通过。

## 证据明细

### 1. 版本 lockstep

```
$ grep -rn '0\.5\.2' packages/dsh-session-notification docs/limits/session-notification.md README.md | grep -v node_modules
README.md:39  v0.5.1 → v0.5.2 迁移条目（历史）
README.md:41  v0.5.2 → v0.6.0 迁移条目（历史边界）
docs/limits/session-notification.md:16  「v0.5.2 起装配层按世代归一」（历史教训）
```

`0.6.0` 命中点位：`package.json:3`、`src/version.ts:13`、`README.md:3`、`README.md:125`（yaml 注释）、`docs/limits:3`、两个 spec 的字面量断言。

### 2. 阻塞项原文与反证

`custom-audio.ts:16-17`（改后）：

```
* - get 读到非 mp3 存量记录 → best-effort 删除并返回 null（删除失败吞掉，播放路径回退内置音）。
* - put 只存不校验：get 错误与解码失败都由播放路径静默跳过本次播放（sounds.ts 内处理）。
```

- 实现：`sounds.ts:197-206` — `getCustomAudio` reject → `stored = null` → `playVoice(kind)`，即**仍播内置语音**，不是「跳过本次播放」；只有 `playStoredBlob` 失败（`sounds.ts:207-211`）才跳过。
- design.md「错误处理」表：`IndexedDB 不可用 | 静默，回退内置语音`。
- 同文件第 16 行（get 路径的另一分支）自己写着「回退内置音」，与第 17 行自相矛盾，读者会得到相反结论。

### 3. 门禁复现

```
$ pnpm -C packages/dsh-session-notification typecheck   # TC_RC=0
$ pnpm -C packages/dsh-session-notification test        # TEST_RC=0, Test Files 13 passed, Tests 213 passed
$ pnpm exec oxfmt --check packages scripts              # FMT_RC=0, 645 files
```

### 4. 其余机械检查

- 占位标记：`TBD/FIXME/HACK/XXX` 在 9 个改动文件中 0 命中。
- 密钥：改动面为文档与版本字面量，无凭据模式。
- 边界：`git status --porcelain` 恰为报备的 9 文件，无越界。
- RED 阶段：N/A（任务 4 无行为变更）。

### 5. 非阻塞备注

- Suggestion：任务 4 的可观察完成写「全仓 grep『音色/七选一』表述零命中」，字面上未达成——现存 5 处「音色」均为否定/历史语境（README:41/66/134、docs/limits:9、README:73「没有合成音备选」），且需求 2.1 正文本身就用「音色选择」。建议把判据改为「不得出现主张存在音色选择的表述」。
- FYI：README/`docs/limits` 的 settings 命名空间写作 `dsh-session-notification`，design.md「数据模型」写作 `heavenzhen999-dsh-session-notification`（= profile 条目 id，见 `src/index.ts:9` 注释）。属既有偏差，不在本任务 diff 内，未计入门禁。
