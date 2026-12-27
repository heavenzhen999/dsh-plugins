---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.log
---

## 变更摘要
- 版本 lockstep 到 0.4.3：8 个落点
- `package.json:3`、`src/version.ts:19-20`、`src/behaviors/bridge-client.ts:69`（CLIENT_INFO）、`tests/version.spec.ts:30`、README:3 与 README:166、`docs/limits/figma-mcp.md:3`
- 根 README 无静态版本位（卡头取 `PLUGIN_VERSION.version` 动态渲染）
- 455 用例通过；typecheck RC=0

## 证据明细
- RED：`version.spec.ts` 期望改 0.4.3 后 1 failed（expected '0.4.2' to be '0.4.3'）
- GREEN：`pnpm -C packages/dsh-figma-mcp test` RC=0（18 文件 / 455 用例）；typecheck RC=0
- 残留：`lib/**` 仍是旧构建产物（`.gitignore` 忽略、build 重建更新），源码/文档/测试面零残留
- 评审：APPROVED（review-6.1.md）
