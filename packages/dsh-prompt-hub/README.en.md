# dsh-prompt-hub

[简体中文](README.md) | English

A **host + client** prompt library plugin: it provides a "Prompt" button on the left side of the composer that opens an input-area overlay panel (host `conversation.input.overlay` slot; search, tag
filtering, entry list and empty states; create / edit / delete entries and insert or overwrite them into the current draft), and it can clip text selected in conversation messages as prompts. Library
data is persisted with the local profile, and the browser side reads and writes only through this package's own client API without touching the file system directly; it coexists with the upstream
`@sunjuntao/dsh-prompt-library`, does not take over the keyboard and adds no sidebar entry. The polish surface (button, polish entry, model enumeration and the provider / model settings) has been
removed as a whole and is now handled by another plugin; this package no longer calls `ctx.llm`.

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
- **Clip selected text**: select text in the conversation message area and click the "Save as prompt" badge to save it into the library; selections inside the composer (card, overlay and delete modal)
  do not show the badge; bodies over 8000 characters are truncated with a notice.
- **Settings card**: one button switch that gates both the button slot and the overlay slot (turning it off removes both entries and collapses each session's overlay; turning it on does not reopen it
  automatically), see "Configuration".

## Configuration

Settings page → plugin configuration area "Prompt Library" card, or edit the `heavenzhen999-dsh-prompt-hub` namespace in `$DSH_HOME/settings.yaml` (`$DSH_HOME` defaults to `~/.dsh`; when a custom
`DSH_HOME` is set the path follows it):

| Field                 | Type    | Default | Description                                                                                        |
| --------------------- | ------- | ------- | -------------------------------------------------------------------------------------------------- |
| `promptButtonEnabled` | boolean | `true`  | Whether to show the "Prompt" button beside the composer; when off you can reopen it from this card |

The card is a single boolean row (label above the control, a persistent "Restore default" text button on the right, disabled when the value equals the default); editing only changes the draft, and the
single save entry is the action row at the bottom of the host configuration page.
