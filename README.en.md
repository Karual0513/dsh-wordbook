# dsh-wordbook · Selection reading and vocabulary for DeepSeek Harness

Select an English word or phrase in DeepSeek Harness — in a chat reply, a code block, or a selectable sidebar document preview — then right-click to:

- **Read aloud** through DSH's configured built-in speech provider and voice (`ctx.textToSpeech`);
- **Translate in context** with the profile's current default DSH model (`ctx.llm` + `ctx.agentDefaultModel`);
- **Save to Vocabulary**, an editable local library shown in the sidebar above Workspaces.

The library shows the Chinese contextual meaning, the time it was saved, a read-aloud button, and an inline editor for corrections. Entries can be searched, sorted, refreshed, and deleted with a second confirmation.

## Why a new plugin

The built-in read-aloud feature only reads completed assistant replies. Community options cover parts of the workflow (hover dictionaries, selection translators, English practice widgets, system-wide capture tools), but at the time of research none documented this exact combination: a DSH-native right-click on any selectable text in chat, code, and sidebar previews, built-in DSH speech, contextual default-model translation, and a top-level editable vocabulary panel. See [alternatives](docs/ALTERNATIVES.md). The implementation is original; no third-party plugin code was copied.

## Install

Repository: [Karual0513/dsh-wordbook](https://github.com/Karual0513/dsh-wordbook)

In DSH **Plugins → Add plugin**, enter:

```text
github:Karual0513/dsh-wordbook
```

Enable `dsh-wordbook`. There are no runtime dependencies and no build step. Version `0.2.1` is tested with DSH `0.4.0-rc.1` on Windows Desktop.

## Requirements

- DSH `^0.4.0-rc.1`;
- DSH's built-in read-aloud / `textToSpeech` provider configured and signed in (the current machine uses `deepseek-tts`, voice `stella`);
- A working default model in DSH.

No API key or model name is configured in this plugin. It uses DSH's live services, including the voice selected in DSH's read-aloud settings. The vocabulary panel shows whether speech is ready and which model is being used, with actionable classified errors when a provider fails.

## Behavior and limits

- Selection support is format-agnostic: anything selectable in the page's DOM works. Text locked inside images, Canvas-only PDFs, or scanned pages is not read (no OCR).
- Right-click handling is skipped inside inputs, textareas, and editable regions, preserving their native menus.
- Terms and translations are capped at 600 characters for storing/translation; speech accepts up to 5000 characters (and the provider's own limit).
- Speech is synthesized as a complete WAV before playback (not streamed); this favors short words and phrases.
- Terms are stored locally at `$DSH_HOME/wordbook/vocabulary.json` (default `~/.dsh/wordbook/vocabulary.json`). Re-adding a case-insensitive duplicate checks the library before calling the model, shows the existing sense in a “Already in Vocabulary” card, and never overwrites manual edits.
- The selected text (and up to 2400 characters of surrounding DOM text) goes only to the configured translation model; the selected text goes to the configured speech provider. No session events or agent context are added.
- The runtime UI is Simplified Chinese in `0.2.1`; the English locale covers Plugin Manager metadata only.
- Currently verified only on Windows Desktop DSH `0.4.0-rc.1`, in the dark theme. Light theme was token-reviewed only; macOS/Linux and older releases are untested. `0.2.1` raises the minimum supported DSH version from `^0.4.0-alpha.1` to `^0.4.0-rc.1`; `0.2.0` already loaded on rc.1, and the runtime logic did not need changes for 0.4.
- Contextual translation still follows the primary default model (`agentDefaultModel`). The 0.4 `auxiliaryModel` task preferences are not yet bound by this plugin.

For full Chinese documentation, architecture, tests, and privacy notes see [README.md](README.md). For UI verification details see [docs/VERIFICATION.md](docs/VERIFICATION.md). License: [MIT](LICENSE).
