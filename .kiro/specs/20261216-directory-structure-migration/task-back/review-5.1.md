## Review Verdict
- VERDICT: APPROVED
- TASK: 5.1
- MECHANICAL_RESULTS:
  - Tests: PASS（typecheck RC=0 复跑；targeted prompts.spec 33/33 RC=0；证据 test 23/565 与基线一致且无改动后重跑）；TBD/TODO: CLEAN；Secrets: CLEAN；Static: PASS（check-repo 本包 0、R-2-CM-PKG-7 全库 0、check-standards RC=0、fmt 758 见证据 log）；Boundary: WITHIN（17 文件 + 证据）；Boundary audit: CLEAN；RED: N/A
- FINDINGS:
  1. 断言同步必要且语义等价（按名排除 FACE_HELPERS + 面内平铺断言）；Suggestion：第二条断言实判子目录属 R-1-CM-NAME-6，标题仍标 NAME-5。
  2. CONCERNS ①–④ 均不属本任务必须修：通配行沿批 3–6/review-4.2 口径；标准文档行号漂移在恒等 client 面且为带日期读数（4.8 例外）；`:28` 为 2026-12-01 负例记录；`route-face.ts` 合规（形参 `path` 属装配工厂，零动作定义、条款明定不入清单，check-repo 0）。
- REMEDIATION: 无
- SUMMARY: 纯机械搬迁，路径/标签/活引用与基线一致，边界与证据真实，批内验证可复核。
