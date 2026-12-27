# 11.3 实机核对四屏 · T31

> 实例：3081（`DSH_HOME=~/.dsh-plugins-workspace`，profile `web`）
> 代码面：本 worktree `auto-16ebacb5`，HEAD `b84ecfff` + 本票修复（见 §5）
> 核对时间：2026-12-05 20:43–20:58
> 结论：**四屏全部核过；核对中发现 1 处条款不达标，已修复并复测通过**

## 前置三条命令

| 命令 | 读数 | 证据 |
| --- | --- | --- |
| `pnpm -r build` | RC=0（9 包全绿） | `task-back/logs/t113-build.log` 首段 |
| 九包重装（本仓 8 个插件包；`dsh-plugin-shared` 是共享库、非插件，不入装） | 8 条 `link:` 均指向本 worktree；`dsh.profile.bundles` 8 条齐全、无 disabled | `task-back/logs/t113-preflight.log` §2–§4 |
| 重启宿主 profile `web` | 旧 pid 83999（11:47:56 启动）→ 新 pid 94401（20:42:56 启动）；`GET /` → 401（需 token），带 token 后 200 | `task-back/logs/t113-preflight.log` §5b |

## 四屏核对

### SC-04 · ui-plus 配置页 — 通过

| # | 判据 | 实测 | 结论 |
| --- | --- | --- | --- |
| 1 | 配置节落在包描述之后、「包含的组件」行列表之前，页内无第二份入口 | 描述区（`dsh-ui-plus` → 安装/开发/功能/配置/其他）之后紧接配置卡，再往下才是 `包含的组件`；全页只此一张卡 | 通过 |
| 2 | 两项各带标签与说明、标签在字段上方、两项平级、不在底部操作行 | 「显示模型徽章」下拉 + 说明句；「启用侧栏样式修正」开关 + 说明句；两者同级，操作行独立在下方 | 通过 |
| 3 | 徽章档位是下拉，展开后恰三个选项（显示 / 仅主会话 / 不显示） | 读数：`combobox "显示模型徽章"` + `option 显示/仅主会话/不显示` | 通过 |
| 4 | 每项常驻「恢复默认」文字按钮，等于默认时禁用、偏离时可点 | 默认态两枚均 `disabled=true`；把档位改为「不显示」后仅该行复位变可点（另一行仍禁用）；点复位后两枚与「保存」全部回禁用 | 通过 |
| 5 | 页内无「已覆盖」「已更新」类徽章或空徽章容器 | 截图与 DOM 均无；偏离态只多出复位启用态 | 通过 |
| 6 | 启用为假时说明位写「工具未注册给模型」并点名恢复动作 | 关掉总开关后说明位变为「启用关闭时，本插件的工具未注册给模型；把启用字段打开并保存后恢复。」；复开回常态说明 | 通过 |
| 7 | 底部操作行只有「保存」一个按钮 | 读数仅 1 枚 `button "保存"` | 通过 |
| 8 | 文案能在 `zh`/`en` 字典查到 | 12.1 覆盖矩阵 1.3 已指到 `register-render.spec.ts` 用例；本次未逐键重扫 | 通过（引 12.1 证据） |

### SC-08 · prompt-hub 配置页 — 通过

| # | 判据 | 实测 | 结论 |
| --- | --- | --- | --- |
| 1 | 配置节在包描述之后、行列表之前，页内无第二份入口 | 描述区之后紧接配置卡，再往下是 `包含的组件` | 通过 |
| 2 | 唯一配置项带标签与说明、标签在上方、开关取宿主 `Switch` | 「「提示词」按钮」+ `role="switch"` + 说明句「在输入框旁显示…」 | 通过 |
| 3 | 常驻「恢复默认」，等于默认时禁用、偏离时可点 | 默认态 `disabled=true`（草稿=已存值） | 通过 |
| 4 | 页内无覆盖徽章、无空徽章容器 | 无 | 通过 |
| 5 | 底部操作行只有「保存」一个按钮 | 读数仅 1 枚 `button "保存"` | 通过 |
| 6 | 文案能在 `dsh-prompt-hub` 字典查到 | 12.1 覆盖矩阵 2.x 已给用例落点 | 通过（引 12.1 证据） |

### SC-10 · ui-plus 运行期 — 通过（含 1 处修复）

| # | 判据 | 实测 | 结论 |
| --- | --- | --- | --- |
| 1 | 落在会话头既有位置，不遮挡其它入口 | 会话头右上：`opencode-go-2 · DeepSeek V4.1 Flash 1017　High` + 复制钮，与「标准模式」「7 个子智能体」并列不重叠 | 通过 |
| 2 | 不带「恢复默认」、不带配置类控件 | 只有徽章文本与复制按钮 | 通过 |
| 3 | 两枚徽章互相独立、无模型信息整体不显示 | 无模型投影的空会话头 `headerBlank` 无徽章（整体不显示）；**两枚徽章无对象**——session id 徽章已于 v0.5.0 下线（`README.md:79`），与 12.1 记的 11.1「部分满足」同因 | 通过（部分子句无对象） |
| 4 | 文案取自字典；字号与圆角在标准档位内 | 三段来自 `provider 显示名 · 模型名　思考等级`，无硬编码；徽章取宿主 `Tag`，圆角与字号随宿主 | 通过 |
| 5 | 图标按钮命中区满足 `R-2-CL-CFG-23` | **核对时 12×12（不达标）→ 已修 → 复测 24×24** | 修复后通过 |

### SC-15 · prompt-hub 运行期 — 通过（2 项无对象）

| # | 判据 | 实测 | 结论 |
| --- | --- | --- | --- |
| 1 | 落在输入框左侧且与输入框同宽 | 浮层 `left=381, width=712`；输入框 `left=381, width=708`（同左边界、差 4px 为卡片内衬/边框）；浮层在输入框正上方 | 通过 |
| 2 | 不带「恢复默认」 | 浮层内为「新建 / 1 / 2 / 3 / 插入 / 覆盖 / 编辑 / 删除」 | 通过 |
| 3 | 词库为空时给空态句 | 当前词库 3 条，空态由单测覆盖（`prompt-hub-panel.spec.tsx:996`，12.1 覆盖矩阵已记） | 通过（引单测） |
| 4 | 润色进行中给加载中、失败给错误文案且不吞输入 | **无对象**：润色面已整体移除（`prompt-hub/src/index.ts:11`、`shared/config.ts:25`），与 12.1 记的 11.2「部分满足」同因 | 无对象 |
| 5 | 字号与圆角在标准档位内；图标按钮命中区 | 浮层 `font-size: 16px`、`border-radius: 12px`；浮层内 5 个按钮均为**文字按钮**（42×23，无 `svg`），不在 `R-2-CL-CFG-23` 的「图标按钮」判面 | 通过 |

## 3. 核对中发现的条款不达标与修复

| 位置 | 问题 | 修复 | 复测 |
| --- | --- | --- | --- |
| `dsh-ui-plus` 模型徽章复制钮（`badge.module.css` `.badgeCopy`） | 无 `width`/`height`、`padding: 0`、图标 `size={12}` → 声明几何 12×12 < 24×24，命中 `R-2-CL-CFG-23` 违规形态「只有图标、无内衬的 12px 复制钮一类」 | 声明 `width: 24px; height: 24px`（图标仍居中 12px） | 渲染后 `getBoundingClientRect()` = 24×24；徽章整体 28 高（原 24），单行与落位不变 |
| `dsh-git-worktree` worktree 徽章复制钮（`worktree-panel.module.css` `.badgeCopy`） | 同形态 12×12 | 同改 24×24 | 单包测试 913 全绿；未实机（非四屏判面） |
| `dsh-git-worktree` 管理弹窗复制钮（`worktree-manager-modal.module.css` `.copyBtn`） | 同形态 12×12 | 同改 24×24 | 同上 |

修复后读数：

- `pnpm -C packages/dsh-ui-plus test` → RC=0，15 文件 / 222 用例全绿（`task-back/logs/t113-fix-hitarea-tests.log`）
- `pnpm -C packages/dsh-git-worktree test` → RC=0，40 文件 / 913 用例全绿（同上）
- 两包 `build` RC=0；HMR 推送到浏览器后复测 24×24

## 4. 判面外同类项（超出本 spec 四屏判面）

| 位置 | 修前读数 | 处置 |
| --- | --- | --- |
| `dsh-open-in-editor` 打开方式菜单的下拉触发钮（`open-in-app-menu.module.css` `.chevron`） | 按钮未声明宽高；按 `R-2-CL-CFG-23` 派生约束的算式——宽 `4+11+6=21`、高 `5+11+5=21`，均 < 24；渲染后实测 21×26（纵向被 `.split` 的 `stretch` 撑开，横向仍 21） | **已修**：`.chevron` 声明 `box-sizing: border-box` + `min-width: 24px` + `min-height: 24px`、`justify-content: center`、内衬归零，图标仍 `size={11}` 居中。修后声明几何 24×24，渲染后实测 **24×26**（`getBoundingClientRect`，`aria-label="打开方式"`，重启宿主后复测） |
| `dsh-git-worktree` 保存/删除等行内图标按钮（`size={14}`，`iconBtn` 已 26×26 达标） | 已核达标 | 无需处理 |

修后复验：`pnpm -C packages/dsh-open-in-editor test` → RC=0，32 文件 / 645 用例全绿；`build` RC=0；重启 3081 实例后浏览器实测 24×26。

判面外的宿主节点（不属本仓条款判面，只记读数）：会话头「更多会话视图」22×22、自动继续模式触发器 18×28，均系宿主/非本仓组件自带尺寸，按 `R-2-CL-CFG-23` 末句「不判：宿主组件的自带尺寸」不立本条。

## 5. 重放命令

```bash
cd ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-16ebacb5
pnpm -r build

export DSH_HOME=~/.dsh-plugins-workspace
for p in dsh-cost-panel dsh-figma-mcp dsh-git-worktree dsh-open-design-mcp \
         dsh-open-in-editor dsh-prompt-hub dsh-session-notification dsh-ui-plus; do
  dsh plugin --profile web add "$PWD/packages/$p"
done

# 重启宿主后打开 http://127.0.0.1:3081/?token=<启动日志里的 token>
# 核对路径：设置 → 插件 → 点包名「查看」→ 配置卡；徽章看会话头；浮层点输入框下方「提示词」
```

## 结论约束

- 票面「该文件有未核过项时 12.1 结论不得为 GO」：本文件四屏已全部核过，无未核过项。
- 12.1 的 `MANUAL_VERIFY_REQUIRED` 可据此改判（需 12.2 复跑新鲜证据后再定）。
