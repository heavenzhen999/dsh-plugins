---
STATUS: READY_FOR_REVIEW
TASK: 3.3 构建产物核查与概览截图重拍替换
RC: 0（`pnpm -C packages/dsh-ui-plus build`；`node scripts/check-repo.mjs packages` 含 R-PKG-17 截图清单段）
EVIDENCE: task-back/impl-3.3.log；lib 无徽章残产（13 文件、徽章目录与引用 0 命中）；`assets/screenshots/overview.png` 已替换为 1280x800 真实宿主截图（sha256 2dacee71…）；`screenshots.json` 未改且门禁通过
---

## 变更摘要

- 先记录 RED/前态：清理前 `lib/types/client/badge/{model-badge,contracts,provider-display}.d.ts` 三份残产 + `lib/client.js`（73684 B）残留 `modelBadge`/`model-badge` 字符串，属旧构建遗留。
- `rm -rf packages/dsh-ui-plus/lib` 后 `pnpm -C packages/dsh-ui-plus build` → RC=0；新 `lib` 13 个文件，`*badge*` 0 个，`model-badge|modelBadge|ModelBadge|displayModelBadge|显示模型徽章` 0 命中，`client.js` 73684 → 51096 B，`CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` token 0 次。
- 隔离宿主实测：`DSH_HOME=/tmp/dsh-iso-uiplus33 pnpm install:local --profile web` RC=0（8 插件入 profile「web」），`dsh --profile web --no-open --port 47831` 起实例，记录 URL 后已关闭（端口无监听）；未触碰 `~/.dsh`。
- 宿主界面核对：插件页 → 界面增强 包详情页 → 配置区只有一行「启用侧栏样式修正」（含恢复默认/保存）；无「显示模型徽章」行、无三选一段控件；会话视图 DOM 中 `model-badge*` 节点 0 个，仅核心「预览版」角标类名含 badge。
- 截图：`packages/dsh-ui-plus/assets/screenshots/overview.png` 由旧设计营销稿（251686 B）替换为真实宿主 1280x800 PNG（139246 B，浅色主题，配置卡单行入画）；`screenshots.json` 未改（条数 1、路径不变）。
- 唯一受版本控制文件改动 = `overview.png`；`lib/` 为 gitignore 构建产物，未提交。

## 证据明细

### 1. RED/前态（已落盘 `impl-3.3.log` 首段）

```
packages/dsh-ui-plus/lib/types/client/badge/model-badge.d.ts
packages/dsh-ui-plus/lib/types/client/badge/contracts.d.ts
packages/dsh-ui-plus/lib/types/client/badge/provider-display.d.ts      ← 清理前残留
grep -rlE 'model-badge|modelBadge|ModelBadge' lib → client.js / client.js.map / index.js / 5 份 d.ts
client.js 73684 bytes
overview.png 251686 bytes sha256 44bde365d3aaad51e87b3c6b007aca91bfb6a10384be16a208dfabca64547ad0
  （出处 Git f4a1de41；画面为设计源营销稿 08/08，含会话头「DeepSeek · deepseek-v4.1-flash 高」徽章与「显示模型徽章」三选一行）
```

### 2. 清理 + 构建（GREEN）

```
$ rm -rf packages/dsh-ui-plus/lib && pnpm -C packages/dsh-ui-plus build   → BUILD_RC=0
新 lib 文件清单（13）：lib/{client.js,client.js.map,index.js} + types/**（含 shared/config、host/behaviors/config、
  client/{index,behaviors/styles,settings/{register,ui-plus-fields,ui-plus-settings-card},i18n/index}、version）
$ find lib -name '*badge*'                                    → 无输出
$ grep -rlE 'model-badge|modelBadge|ModelBadge|displayModelBadge|显示模型徽章' lib → 无输出（GREP_HITS=0）
$ grep -c 'CONVERSATION_SESSION_HEADER_ACTIONS_SLOT' lib/client.js → 0
$ wc -c lib/client.js → 51096（前 73684）
$ grep -c '启用侧栏样式修正' lib/client.js → 2（新单行卡文案在产物内）
```

### 3. 隔离宿主安装与启动

```
$ DSH_HOME=/tmp/dsh-iso-uiplus33 CI=1 pnpm install:local --profile web
  → RC=1（脚本探测 dsh CLI 得 ENOENT；dsh 不在 PATH）—— 命令与报错原文落盘日志，脚本未改
$ DSH_HOME=/tmp/dsh-iso-uiplus33 CI=1 PATH='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin':$PATH \
    pnpm install:local --profile web
  → RC=0；profile「web」装入 8 个插件；@heavenzhen999/dsh-ui-plus 0.17.0 link 到本 worktree
$ DSH_HOME=/tmp/dsh-iso-uiplus33 dsh --profile web --no-open --port 47831
  → dsh web: http://127.0.0.1:47831/?token=<已隐藏>
实例信息：设置页页脚「当前版本 0.2.2-rc.5」；包详情「当前版本 0.17.0」「包含的组件 共 1 个 · 1 运行中」
关闭：kill 95665 → curl http://127.0.0.1:47831/ 返回 000（无监听）
```

### 4. 宿主界面核对（Chrome DevTools MCP 操作 Chromium）

- **设置卡**：插件页 → 已安装插件 → 「查看 界面增强」→ 包详情页 → 配置区。a11y 快照显示配置标题下恰一行：`启用侧栏样式修正` + `恢复默认` + `保存` + 说明「开启后修正侧栏展开态的几何与槽排布（logo 行、New Session 按钮、脚部动作槽）」；无「显示模型徽章」行、无「显示 / 仅主会话 / 不显示」段控件。
- **会话界面**：新会话视图 header 文本为「默认工作区 / 标准模式 / Worktree 模式」，输入区「请选择模型」；DOM 查询 `className` 含 `model-badge|modelBadge|ModelBadge` 的节点 = 0，含 `badge` 的类名只有核心 `_8tPydW_previewBadge`（「预览版」角标）；页面文本对「显示模型徽章 / 模型徽章 / 仅主会话 / 复制模型信息 / deepseek-v4.1-flash」0 命中。
- **限制（如实记录）**：隔离 home 未配置账号/API Key，会话无模型信息可显，「有模型时也不显示徽章」无法在该实例直接复现；该结论靠两点支撑：构建产物零徽章引用 + 本插件不再注册会话头槽（token 0 次）。有模型的实机复核建议由后续人工确认承接。

### 5. 截图来源与尺寸

| 项 | 值 |
| --- | --- |
| 来源 | 真实宿主界面截图（Chrome DevTools MCP，页面 `http://127.0.0.1:47831/`，隔离 profile） |
| 视口 | `resize_page` 1280x800，devicePixelRatio=1，PNG 8-bit RGB |
| 主题/状态 | 浅色（隔离实例设置内切换）；配置区滚动至「配置」标题 y≈381，画面含单行设置卡与「包含的组件」 |
| 新图 | 1280x800，139246 B，sha256 `2dacee71ed6e951ec9bfcc8a3d6c8f189d55c4dde6e5571c198823c9d0402f24` |
| 旧图 | 1280x800，251686 B，sha256 `44bde365d3aaad51e87b3c6b007aca91bfb6a10384be16a208dfabca64547ad0` |
| 改动画 | `git diff --stat`：`overview.png | Bin 251686 -> 139246 bytes`，1 file changed |

### 6. 门禁

```
$ node scripts/check-repo.mjs packages → check:repo通过（扫描 1 段 / 9 包），RC=0
  （R-PKG-17：screenshots.json 条数 1、相对路径在包内、指向文件存在）
$ cat packages/dsh-ui-plus/screenshots.json → { "screenshots": ["assets/screenshots/overview.png"] }（未改动）
$ git status --porcelain → 仅 " M packages/dsh-ui-plus/assets/screenshots/overview.png"
  （另有未跟踪 baseline.sha，为 3.1 前置票产物，非本次改动）
```

### 7. CONCERNS（需评审注意）

1. **截图路线为「真实宿主截图」而非「设计源重出」**：旧图是设计源营销稿（08/08 版式，含标题与功能要点）；Open Design MCP 不在本会话可用，故按任务原文「在宿主界面打开设置卡与会话界面…重拍并替换」走真实界面截图，尺寸 1280x800 与旧图一致。若要求继续保持营销稿形态，需由 Open Design 重出后人工复核，本票不宣称满足该形态。
2. **「有模型时的会话头无徽章」未在实机复现**：隔离实例无模型配置（见 §4 限制）。若要求实机直证，需一个已配置模型 provider 的隔离实例（承接方：4.2 完成断言 / 设计 E2E 人工确认项）。
3. **截图内容取舍**：为使画面聚焦「单行设置卡」，截图落在包详情页配置区，因此画面含 README 安装代码块片段与「包含的组件」，不含「来源信息 / 代码来源」内部路径（该路径指向本 worktree）。会话头与会话界面另以 DOM 查询记录，未并入同一张图（宿主同一屏无法同时呈现两处）。
4. **`install:local` 首跑 RC=1 属环境 PATH 缺失**（dsh CLI 不在 PATH），补 PATH 后 RC=0；未改脚本、未改仓内安装入口。
5. **`lib/` 为 gitignore 构建产物**，清理与重建不影响版本控制；唯一入库改动是 `overview.png`。隔离 home 留在 `/tmp/dsh-iso-uiplus33`（含 `web.log`）便于复跑，`~/.dsh` 未被写入或改动。
