# dsh-prompt-hub

[简体中文](README.md) | English

A **host + client** prompt library plugin: it provides a "Prompt" button on the left side of the composer that opens an input-area overlay panel (host `conversation.input.overlay` slot; search, tag
filtering, entry list and empty states; create / edit / delete entries and insert or overwrite them into the current draft), and it can clip text selected in conversation messages as prompts: on
desktop a "Save as prompt" entry appears in the context menu of selected chat text, and on the web a clip badge appears beside the selection (its anchor direction can be set to up / down / left /
right, falling back to the opposite side when the preferred side does not fit in the viewport, or clamping back into the viewport when neither fits). Library data is persisted with the local
profile, and the browser side reads and writes only through this package's own client API without touching the file system directly; it coexists with the upstream `@sunjuntao/dsh-prompt-library`,
does not take over the keyboard and adds no sidebar entry. The polish surface (button, polish entry, model enumeration and the provider / model settings) has been removed as a whole and is now
handled by another plugin; this package no longer calls `ctx.llm`.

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
- **Input-area overlay panel**: mounted through the host input overlay slot `conversation.input.overlay`; measures width and position from a probe element rendered by the slot entry, placed above the
  composer card with the same width and following container, window and scroll changes; it does not render when the probe cannot produce valid geometry. The panel portals to `document.body`, is not
  clipped by the composer and keeps dialog semantics; it contains search, tag filtering, list and empty states, and entries can be inserted into or overwrite the current draft (overwrite asks for
  confirmation and is undoable once).
- **Delete confirmation**: deleting an entry first opens a host `Modal` (headless host for the existing body and card layout; the overlay, focus trap and Esc belong to the host, initial focus is on
  "Cancel"), with the copy and button order unchanged; once confirmed, deletion cannot be undone.
- **Library management**: create / edit / delete entries; when the library file is missing or corrupt, the library opens in a readable empty state and shows the path.
- **Clip selected text**: both environments share the existing save flow, the 8000-character truncation notice, and the behavior of not opening the library overlay or changing the draft after a
  save; a failed save shows a readable error and keeps the entry and selection for retry without creating a fake entry.
  - **Desktop**: right-clicking non-empty text selected in a chat message shows the "Save as prompt" entry; clicking saves and, on success, clears the selection and closes the entry; no web badge
    is shown; the entry does not appear with no selection, a selection spanning multiple sources, or a selection outside chat message content; when the message role cannot be determined, only
    the capture time is recorded and no role is fabricated.
  - **Web**: selecting non-empty text in a chat message shows the "Save as prompt" badge anchored relative to the selection according to the anchor direction (up / down / left / right, default down);
    when the preferred side does not fit in the viewport the badge flips to the opposite side, and when neither fits it is clamped back into the viewport and stays fully visible; no right-click
    clip entry is offered; selections inside the composer (input card, library overlay or delete confirmation modal) do not show the badge.
- **Settings card**: three configuration items (the "Prompt" button switch, the clip entry switch and an anchor-direction select), each with a label, a hint and a persistent "Restore default" text
  button (disabled when the value equals the default; no "overridden" badge); all three rows appear on both desktop and web. The anchor direction only affects the web badge position, while desktop
  keeps the value without visible effect; the clip entry switch attaches and removes the current environment's clip entry in real time (turning it off makes a visible badge / right-click entry
  disappear, and turning it on restores it immediately) and is independent of the "Prompt" button switch (turning the button switch off removes the button and overlay and collapses any open
  overlay). Editing only changes the draft, and the single save entry is the action row at the bottom of the host configuration page.

## Configuration

Settings page → plugin configuration area "Prompt Library" card, or edit the `heavenzhen999-dsh-prompt-hub` namespace in `$DSH_HOME/settings.yaml` (`$DSH_HOME` defaults to `~/.dsh`; when a custom
`DSH_HOME` is set the path follows it):

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `promptButtonEnabled` | boolean | `true` | Whether to show the "Prompt" button beside the composer; when off you can reopen it from this card |
| `clipButtonEnabled` | boolean | `true` | Whether to offer the clip entry for selected chat text (a context-menu item on desktop, a badge beside the selection on the web); independent of the "Prompt" button switch |
| `clipAnchorDirection` | enum (`up` / `down` / `left` / `right`) | `down` | Where the web clip badge appears relative to the selection; desktop keeps the value without changing visible behavior |

The card renders three rows (two switches and one four-direction select; the label sits above the control with a persistent "Restore default" text button on the right, disabled when the value
equals the default); editing only changes the draft, and the single save entry is the action row at the bottom of the host configuration page.
