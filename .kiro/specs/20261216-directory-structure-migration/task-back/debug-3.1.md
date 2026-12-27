## Debug Report
- ROOT_CAUSE: 上游规则 spec `20261216-directory-structure-rules` 的 `R-2-CM-PKG-7` 判据（`scripts/lib/src-scan.mjs:288-296` 的 `actionFiles()` 与 `scripts/check-repo.mjs:2500-2525`）把动作面目录下除 `index.ts` 与面下 `shared/**` 外的所有 `.ts` 均计为动作文件；但 `R-1-CM-NAME-6` 已禁止面内子目录，上游规则设计仍保留旧的 `shared/**` 排除口径（rules `design.md:240/315`），使迁移规格要求拍平到 `src/host/routes/route-face.ts` 的共用助手（零动作定义、且未被 `routes/index.ts` 引用）被误判为未进清单的动作文件。
- CATEGORY: SPEC_CONFLICT
- FIX_PLAN:
  1. 由上游 `20261216-directory-structure-rules` 在规则面修订 `R-2-CM-PKG-7` 的动作文件判定与条款/负例复验（使面内零动作定义的跨动作共用助手不再被强制列为动作清单，或明确其合法落点/清单口径），同步 `docs/standards/2-common-插件包骨架.md` 与 `scripts/lib/src-scan.mjs` / `scripts/check-repo.mjs`。
  2. 规则修订落库后，在保留当前迁移工作区改动的前提下复跑本批验证并完成 3.1 提交；无需改动迁移 spec 的 PathMap 与落点。
- VERIFICATION: 上游规则修订落库后运行 `node scripts/check-repo.mjs faces`（`dsh-open-design-mcp` 零 `R-2-CM-PKG-7` 命中）与 `node scripts/check-repo.mjs`，并运行 `pnpm -C packages/dsh-open-design-mcp typecheck`、`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`；同时核对其他未迁包拍平后的同类助手不再误报。
- NEXT_ACTION: STOP_FOR_HUMAN
- CONFIDENCE: HIGH
- NOTES: 已独立复现 `node scripts/check-repo.mjs faces` RC=1，唯一本包命中该条；`route-face.ts` 零动作定义且 `routes/index.ts` 注释明言「不是动作文件」。实现者停手正确：改 `scripts/**` 属规则面越界（需求 7.2/7.5）；向 `routes/index.ts` 加导入/清单条目或注释骗探针属非机械迁移并掩盖判据缺口（需求 7.1/7.3）。当前工作区迁移改动保留未提交；后续多个含 `shared/` 面助手的未迁包也会受影响，需先由人裁决上游规则修订。证据见 `.kiro/specs/20261216-directory-structure-migration/task-back/debug-3.1.md`。
