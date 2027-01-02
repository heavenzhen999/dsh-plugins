# dsh-prompt-hub

[简体中文](README.md) | English

A **host + client** prompt library plugin: it provides a "Prompt" button on the left side of the composer that opens an input-area overlay panel (host `conversation.input.overlay` slot; search, tag
filtering, entry list and empty states; create / edit / delete entries and insert or overwrite them into the current draft), and it can clip text selected in conversation messages as prompts: on
desktop a "Save as prompt" entry appears in the context menu of selected chat text, and on the web a "Save as prompt" action appears in the host quote selection pill's secondary actions area (the host
decides the selection and provides the pill). Library data is persisted with the local profile, and the browser side reads and writes only through this package's own client API without touching the file
system directly; it coexists with the upstream `@sunjuntao/dsh-prompt-library`, does not take over the keyboard and adds no sidebar entry. The polish surface (button, polish entry, model enumeration
and the provider / model settings) has been removed as a whole and is now handled by another plugin; this package no longer calls `ctx.llm`.

This plugin is an unofficial community project, not affiliated with DeepSeek, Figma, Open Design, or the products and editors mentioned; all names and trademarks belong to their respective owners. Third-party notices and asset provenance are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); full compliance guidance is in the same-named file at the repository root.

## Installation

### Local mode

The first time this package is installed into a profile, `dsh web` must be restarted once (bundles are composed into the cordis graph at startup).

Prerequisites: Node `^24.22.3 || >=26.13.1` (`package.json` `engines`), pnpm 11.x, dsh CLI `>=0.4.0-rc.1 <0.5.0` (`engines.dsh`).

```sh
# 仓库根
pnpm install

# 构建并装入 dsh web profile（需 dsh CLI `>=0.4.0-rc.1 <0.5.0`）
pnpm -C packages/dsh-prompt-hub build
dsh plugin --profile web add ./packages/dsh-prompt-hub
```

### npm mode

After the plugin package is published to npm, run this from any directory (no local clone or build needed):

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-prompt-hub
```

Uninstall:

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-prompt-hub
```

## Features

- **Composer-side button**: opens the prompt panel (one slot item, offset from the upstream button).
- **Input-area overlay panel**: mounted through the host input overlay slot `conversation.input.overlay` and rendered in place inside the slot; inside the host slot anchor, the panel CSS anchors it above the
  composer card with the same width. The host `useAnchoredMaxHeight` hook caps the panel height to the space between the card top and the viewport top, and overflowing content scrolls only inside the panel content area. It keeps
  dialog semantics and the existing search/filter/list/empty-state and insert/overwrite behaviors, renders unconditionally, and requires no separate measurement or cross-container mounting.
- **Delete confirmation**: deleting an entry first opens a host `Modal` (headless host for the existing body and card layout; the overlay, focus trap and Esc belong to the host, initial focus is on
  "Cancel"), with the copy and button order unchanged; once confirmed, deletion cannot be undone.
- **Library management**: create / edit / delete entries; when the library file is missing or corrupt, the library opens in a readable empty state and shows the path.
- **Clip selected text**: both environments share the existing save flow, the 8000-character truncation notice, and the behavior of not opening the library overlay or changing the draft after a
  save; a failed save shows a readable error and keeps the entry and selection for retry without creating a fake entry.
  - **Desktop**: right-clicking non-empty text selected in a chat message shows the "Save as prompt" entry; clicking saves and, on success, clears the selection and closes the entry; no web quote-pill
    action or independent selection entry is mounted; the entry does not appear with no selection, a selection spanning multiple sources, or a selection outside chat message content; when the message
    role cannot be determined, only the capture time is recorded and no role is fabricated.
  - **Web**: a "Save as prompt" action appears in the host quote selection pill's secondary actions area, alongside the quote action and any other secondary actions; it appears only when the host
    presents the quote pill and accepts the current selection. Selection admission/exclusion, pill layout/layering, failure retention and dismissal (cancelling the selection, Esc, outside click,
    scrolling or host invalidation) are owned by the host; when the host provides no pill or secondary-action slot the action is silently absent without throwing. No right-click clip entry is offered
    and this package draws no independent selection entry. When the message role cannot be determined, only the capture time is recorded and no role is fabricated.
- **Settings card**: two configuration items (the "Prompt" button switch and the clip entry switch), each with a label, a hint and a persistent "Restore default" text button (disabled when the value
  equals the default; no "overridden" badge); both rows appear on both desktop and web. The clip entry switch attaches and removes the current environment's clip entry in real time (a context-menu
  entry on desktop or a quote-pill action on the web; turning it off makes a visible entry disappear, and turning it on restores it immediately) and is independent of the "Prompt" button switch
  (turning the button switch off removes the button and overlay and collapses any open overlay). Editing only changes the draft, and the single save entry is the action row at the bottom of the host
  configuration page.

## Configuration

Settings page → plugin configuration area "Prompt Library" card, or edit the `heavenzhen999-dsh-prompt-hub` namespace in `$DSH_HOME/settings.yaml` (`$DSH_HOME` defaults to `~/.dsh`; when a custom
`DSH_HOME` is set the path follows it):

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `promptButtonEnabled` | boolean | `true` | Whether to show the "Prompt" button beside the composer; when off you can reopen it from this card |
| `clipButtonEnabled` | boolean | `true` | Whether to offer the clip entry for selected chat text (a context-menu item on desktop, a "Save as prompt" action inside the host quote pill on the web); independent of the "Prompt" button switch |

The card renders two rows (two switches; the label sits above the control with a persistent "Restore default" text button on the right, disabled when the value equals the default); editing only changes
the draft, and the single save entry is the action row at the bottom of the host configuration page. Legacy keys left in old settings do not block loading and no longer
affect any visible behavior.
