---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.md
---

# 任务 4.3 回执：宿主运行时共存与手动停用核对

## 结论

运行时冒烟结论为 `MANUAL_VERIFY_REQUIRED`：真实隔离宿主 Web 运行时启动成功，本包与官方 `open-in-app` 同时启用时两方会话入口同时可见、可展开，本包与官方动作链路均实测可执行；官方文件树、文档预览、快捷键均实测可用；手动停用官方后仅本包入口可用，且本包安装/启用未改写官方启用状态。未验证项为官方交付物文件动作按钮（隔离 profile 无真实交付回合且无模型凭据产生交付物），按要求不伪造通过，详见 `task-back/verify-smoke.md`。

## 执行摘要

- 在临时 `DSH_HOME` / `HOME` / `documentsDirectory` 中构建并安装本包（`pnpm -C packages/dsh-open-in-editor build`、`dsh plugin --profile smoke add ./packages/dsh-open-in-editor`，均 RC=0），真实宿主 CLI `0.2.2-rc.5` 启动无双半区降级告警。
- 共存：本包与官方客户端插件均进入 boot 清单；会话行菜单与会话头「更多操作」菜单同时出现「打开方式」与「在应用中打开」；两者可展开；本包打开动作 `POST /api/dsh-open-in-editor/open-editor → 200`、官方快捷键 `POST /open-in-app/open → 200`；官方文件树与文档预览按钮可见且预览正常。
- 手动停用：仅在临时 profile patch 中把 `open-in-app` 与 `ui-open-in-app` 置为 `disabled: true`；本包仍启用，菜单仅剩本包入口，官方客户端插件不在 boot 清单且 `/open-in-app/apps → 404`。
- 官方启用状态未被改写：安装前后 `--dump-config` 中官方两个条目逐字相同且无 `disabled`，profile `cordis.patch.yml` 在安装前后均无官方停用写入。
- 未修改生产源码、配置、测试、文档、版本号或 `tasks.md`；未创建提交；未触碰真实用户 profile/凭据目录。

## 证据明细

- 完整命令输出与观测记录：`task-back/impl-4.3.log`
- 冒烟报告（结论、启动与共存、手动停用、失败清单）：`task-back/verify-smoke.md`
- 隔离临时目录 `/tmp/dsh-oe-43-*` 与临时宿主/浏览器页已清理。
