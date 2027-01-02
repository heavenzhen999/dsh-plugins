---
'@heavenzhen999/dsh-prompt-hub': patch
---

修复词库浮层的定位与降级行为：浮层继续留在 `conversation.input.overlay`，改用宿主槽的 CSS 锚定与 `useAnchoredMaxHeight`，删除探针、`ResizeObserver`、portal 与「无降级面板」分支；浮层打开后始终渲染，输入卡片尺寸变化时重算高度上限，避免顶部越出视口。
