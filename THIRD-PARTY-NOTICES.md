# 第三方声明与合规提醒

> 定位：本仓库第三方许可声明、来源登记与开发期合规提醒的单一入口；由 [AGENTS.md](AGENTS.md) 与 [README.md](README.md) 引用。本文件不是条款载体，条款与门禁见 [docs/standards/README.md](docs/standards/README.md)。最后核对：2026-12-27。

## 0 已识别风险与处置

- `.kiro/settings/**` 的 cc-sdd 归属：§1.1 已保留 MIT 声明；继续改动时保留声明，不得改成本仓自有版权。
- DeepSeek 官方镜像代码/数据：§1.2 已登记，并随各插件包与共享库的 `THIRD-PARTY-NOTICES.md` 分发；新增镜像前先登记并同步对应包的声明文件。
- Qwen-TTS 内置语音：§1.5 已登记来源与协议依据；更换生成服务、模型或音色前重新核对再分发许可与 AI 标识要求。
- Open Design 兼容字段：仅互操作接口数据，不复制源码或文档正文；保留本文件说明。
- 商标、截图与产品名：各 README 已附非官方声明与商标归属说明；不打包第三方品牌图标，不暗示官方关联或背书。
- 本机绝对路径：文档与 spec 统一写 `~/...` 或仓内路径；提交前不得再引入本机绝对路径。

## 1 第三方许可声明

### 1.1 gotalab/cc-sdd（MIT）

来源：<https://github.com/gotalab/cc-sdd>

范围：`.kiro/settings/rules/` 下除 `ui-design-gate.md` 外的 12 个规则文件，以及 `.kiro/settings/templates/` 下全部 16 个模板文件，均由上游规则/模板翻译或改编而来；`rules/ui-design-gate.md` 与 `templates/specs/ui-design.md` 为本仓自研。

```text
MIT License

Copyright (c) 2025 gotalab

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 1.2 DeepSeek Harness（MIT）

来源：DeepSeek Harness 官方源码（MIT）。

范围（本仓中取自、镜像或改写自官方实现的部分，以及构建期内联进各插件发布产物的共享内容）：

- `packages/dsh-open-in-editor/src/shared/editor-catalog.ts`：官方 `open-in-app` 的 34 项应用名册、顺序与定位配置（本包在末位追加 `qoder`）。
- `packages/dsh-open-in-editor/src/client/i18n/index.ts` 与对应测试：`app.*` 产品名与应用显示名取自官方 `ui-open-in-app` 字典。
- `packages/dsh-plugin-shared/src/client/components/base/setting-row.module.css`：行视觉数值取自官方 `ui-settings-plugins/PluginCard.module.css`；该上游模块不在 0.4.0-rc.1 基线内，数值由本仓自持。
- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`：12 条官方槽名的字面量登记（只登记槽名，不含座位类型）。
- `packages/dsh-cost-panel/src/client/components/settings/settings-card.module.css`、`packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css`：官方 token 与菜单几何的镜像。
- 其他源码注释中标明「官方 / 上游镜像、逐字取自」的接口数据与样式数值。

```text
MIT License

Copyright (c) 2026 DeepSeek

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 1.3 @figwright/mcp（MIT）

来源：<https://github.com/awdr74100/figwright>（`@figwright/mcp` 0.6.0，MIT）。

范围：`packages/dsh-figma-mcp/src/host/tools/tool-map.ts` 等处的上游工具名与参数名取自上游 `tools/list`；包运行时把 `@figwright/mcp` 作为外部依赖解析，不内联其实现。

```text
MIT License

Copyright (c) 2026-present Roya

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 1.4 Open Design 兼容字段

`packages/dsh-open-design-mcp/src/host/behaviors/autodetect.ts` 使用 Open Design 本地安装信息与 sidecar 端点的兼容性字段（stamp 五键与端点公式），仅作互操作数据，不复制其源码或文档正文。新增或修改这些字段前核对来源与许可，并保持本条说明。

### 1.5 内置语音（Qwen-TTS 生成）

`packages/dsh-session-notification/assets/voice/{zh,en}/{approval,completed,question}.mp3` 由 Qwen-TTS（阿里云百炼）生成，音色：`zh` 用 `Cherry`、`en` 用 `Ethan`（旧 README 记录于提交 `e1ae2b0b`）。

许可依据：《阿里云百炼服务协议》第 7.5 条约定由平台模型服务合成的内容知识产权归属于用户，维护者据此按 MIT 许可随包分发。协议地址：<https://terms.alicdn.com/legal-agreement/terms/common_platform_service/20230728213935489/20230728213935489.html>。若实际调用走的是其他单独协议（例如阿里云智能语音交互商业版），以该协议为准；新增或替换语音前重新核对。

### 1.6 插件市场展示截图（Open Design 生成）

`packages/*/assets/screenshots/overview.png` 为插件市场展示用示意图，由 Open Design（agent `amr`，模型 `deepseek-v4.1-flash`）按各插件真实实现生成 1280×800 自包含 HTML 截图源后，以本机 Google Chrome 无头渲染为 PNG；`2026-12-28` 首次生成，`2026-12-30` 更新 `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus` 七张。内容为本项目原创示意界面，随仓库按 MIT 许可分发，不打包第三方品牌图标。

## 2 商标与非官方声明

本仓库及其插件是**非官方社区项目**，与 DeepSeek、Figma、Figwright、Open Design、Cursor、VS Code、Windsurf、Zed、JetBrains 等产品及公司没有关联、赞助或背书关系。README、截图中出现的产品名、编辑器名与品牌名仅用于说明兼容对象或界面用途，相关名称与商标归各自权利人所有。

插件图标（`packages/*/icon.svg`）与 `dsh-open-in-editor` 的兜底线稿为本项目自制图形；`dsh-open-in-editor` 的运行期应用图标从本机已安装应用读取，不随仓库打包第三方品牌图标。

## 3 合规场景与开发提醒

改动以下场景前先对照本节；命中即按对应动作处理，并在本文件登记新来源。

- **复制或改写第三方源码、接口类型、样式数值、规则/模板、文档正文**：先确认许可证与署名要求；保留版权行与完整许可文本，写入本文件并同步到受影响发布包的 `THIRD-PARTY-NOTICES.md`（该文件已列入各包 `files` 随发布物分发）。许可证不明或禁止再分发的代码/正文不得入库。
- **新增或替换音频、图标、截图、AI 生成素材**：记录来源、生成服务/模型/音色、日期与授权依据；确认可再分发并满足适用的人工智能生成内容标识要求；不得直接收录未授权素材，也不得打包官方产品图标。
- **涉及产品名、品牌、兼容性菜单或截图**：只作事实性指称，不暗示官方关联或背书；保留非官方声明，不把第三方商标当作项目自身标识。
- **修改 `.kiro/settings/**` 或 `.kiro/specs/**`**：保留 cc-sdd 声明；文档不写本机绝对路径（统一写 `~/...` 或仓内相对路径），不写密钥、令牌或个人信息。
- **新增包或变更发布面**：插件包保留 `license: MIT` 与 `files` 中的 `LICENSE`、`THIRD-PARTY-NOTICES.md`；补充第三方衍生内容时同步对应包的 `THIRD-PARTY-NOTICES.md`；共享库增删文件时同步 `docs/项目结构.md` 与 `.repo-lint.yaml`。
- **构建与依赖**：第三方 npm 代码通过依赖声明外部化；若必须内联进产物，补对应许可证声明并登记，不引入未声明的第三方素材或代码。
