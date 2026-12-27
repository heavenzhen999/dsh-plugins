---
STATUS: DONE
TASK: 7.3
RC: 0
EVIDENCE: task-back/verify-smoke.log
---

## 任务输出

- 在隔离临时 `DSH_HOME`（`profile=smoke`、`--port 0 --no-open`）用真实宿主 CLI 0.2.2-rc.5 构建并三次启动宿主 Web 运行时，确认 `@heavenzhen999/dsh-open-in-editor@0.18.0` 装载（API 200、UI 请求到 `client.js`、无降级告警）。
- 实际请求 `/api/dsh-open-in-editor/editors`：5 项已装应用按名册顺序列出，字段恰为 `id/name/resolved/default/icon`，初始全 `false`，图标均内联 PNG data URI；构造图标失败条目得到 `icon:null` 且仍返回 200；带认证请求旧 `/icon/<id>` 路径为 404，UI 资源无旧图标请求；profile 预置旧键 `showWorkspaceEditorRows:false` 被忽略，运行时设置 schema 仅两项。
- 实际以 `finder` 成功打开（200，真实 `open -a Finder`）并验证默认项写入隔离 `DSH_HOME/storages/open_in_editor.json`；结束宿主并重启后列表仍以 `default:true` 呈现 `finder`。
- 结论：`GO`（无未验证阻断项）；完整报告 `task-back/verify-smoke.md`，日志 `task-back/verify-smoke.log`；临时目录已清理；未改产品源码/测试/配置/文档，未提交。
