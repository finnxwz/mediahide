# Mediahide

**Mediahide** is a lightweight Obsidian plugin for Desktop and Mobile that hides non-note files (photos, videos, GIFs, audio, PDFs, and other attachments) from the **File Explorer** as soon as the plugin is enabled.

Search, Quick Switcher, Graph View, and embedded media inside your notes remain completely unaffected.

## Features

- **Instant whitelist filtering:** Once Mediahide is enabled, only note files (`.md`, `.canvas`, `.base` by default) and folders stay visible in the File Explorer. Disable the plugin to immediately show all files again.
- **Customizable whitelist:** Add or remove visible file extensions in the plugin settings (for example, add `pdf` if you want PDFs visible). If the input is cleared, the defaults remain active so your notes never disappear by accident.
- **Optional pure-media folder hiding:** Optionally hide folders that recursively contain only hidden files (such as an `Attachments` folder), while always keeping genuinely empty or newly created folders visible.
- **Zero UI clutter:** No extra ribbon buttons, header icons, or commands.
- **Multi-language settings:** Built-in language selector supporting **English (Default)**, **Deutsch**, **Français**, and **Español**.
- **Desktop & Mobile ready:** Uses clean, scoped CSS with full cleanup on unload.

## Installation

### From Community Plugins (once approved)

1. Open **Settings → Community plugins** in Obsidian.
2. Search for **Mediahide** and click **Install**, then **Enable**.

### Manual Installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/finnxwz/mediahide/releases/latest).
2. Copy those three files into `<your-vault>/.obsidian/plugins/mediahide/`.
3. Reload Obsidian and enable **Mediahide** under **Settings → Community plugins**.

## Development

```bash
npm install
npm run dev      # Watch mode (rebuilds main.js on changes)
npm run build    # Type-check and production build
npm test         # Run unit tests
```
