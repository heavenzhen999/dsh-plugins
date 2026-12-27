# Task Brief · 4.2 图标三平台取用

- **边界**：`IconStore`（`src/behaviors/core/icons.ts`）。不改名册、定位器、路由、`tasks.md` / `design.md`、`spec.json`；不建 git 提交。
- **权威签名**（design.md:566-575，逐字）：`IconPayload { bytes: Buffer; contentType: 'image/png' | 'image/svg+xml' }`、`load(editorId: string): Promise<IconPayload | null>`。
- **取图入口**：4.1 的 `EditorRuntime.iconSourceOf(editorId): Promise<IconSource | null>`（design.md:542）。`IconSource` 三态 `app-bundle(p) / executable(p) / desktop(desktopId)` 定义在 `src/shared/editor-catalog.ts:51-54`，由定位器 `iconOf()` 给出。
- **三平台分支**：
  - darwin：`app-bundle` → `plutil -convert json -o - <bundle>/Contents/Info.plist` 取 `CFBundleIconFile`（缺失扫 `Contents/Resources/*.icns`，按名排序取首个）→ `sips -s format png -Z 128` → PNG。**沿用既有转换**，只把取 bundle 的方式从「反查 detect().resolved」换成 `iconSourceOf`。
  - win32：`executable` → PowerShell `[System.Drawing.Icon]::ExtractAssociatedIcon(<exe>).ToBitmap().Save(<tmp>, Png)` → 读回 PNG。
  - linux：`desktop` → XDG 数据目录 `applications/<desktopId>` → `parseDesktopEntry` 的 `Icon=`；绝对路径直读，否则按 `icons/hicolor/<size>/apps/<name>.<ext>` 查找；PNG / SVG **原样**返回，不转格式。
- **后置条件**：`bytes` 非空且媒体类型与实际字节一致 → 用 PNG 魔数 / SVG 根元素判定，不看扩展名、不信命令成功。
- **失败语义**：来源 `null`、平台不支持、包内无 `.icns`、转换失败、启动项/`Icon=`/主题内图标缺失、命令非零退出一律 `null`，不抛。
- **不变量**：同一 id 每进程至多提取一次（成功与失败都缓存，并发共享同一 promise）。
- **临时产物**：临时目录现建现删（`finally`），字节只在内存。
- **注入面**：`platform` / `run` / `fs` / `env`。本票扩展 `IconFs.exists`（同步，linux 候选存在判定）与 `IconInternals.env`（XDG / HOME 来源）。真命令与真读盘只在缺省适配器 `defaultRun` / `defaultFs`（与 4.1 同形），其余全经注入面。
- **验证命令**：`pnpm -C packages/dsh-open-in-editor test`（恒跑全包，`--maxWorkers=1`）、`pnpm -C packages/dsh-open-in-editor typecheck`、单文件 `CI=true npx vitest run tests/behaviors/icons.spec.ts --maxWorkers=1`、`pnpm fmt:check`。
- **中间态**：4.1 后包级 `test` = 39 failed、`typecheck` = 13 条；本票负责清零 `icons.spec.ts:95,224`（实测另清零同文件 :46 与 `icons.ts:159,163`），不引入本票边界外的新红点；契约变更导致的路由侧 typecheck 由 5.1 承接（`tasks.md:96` 已明示）。
