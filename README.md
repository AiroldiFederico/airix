<img src="src-tauri/icon.svg" alt="Airix logo" width="96">

# Airix

A tiling terminal for Windows, inspired by [Tilix](https://github.com/gnunn1/tilix).

English · [Italiano](README.it.md)

- **Panes and sessions** with PowerShell, WSL and running Docker containers
- **Saved layouts** that remember splits, folders and `ssh` connections
- **Bookmarks** for folders, commands and connections, in nested groups
- **Synchronized input**, pane by pane
- **Triggers** that color a line or notify you when a text appears in the output
- **Passwords** kept in Windows Credential Manager and inserted when you need them
- **18 themes**, a Quake-style drop-down window, notifications when long commands finish
- **English, Italian, French and Spanish** interface

## Installation

Download `Airix_<version>_x64-setup.exe` from the latest
[release](https://github.com/AiroldiFederico/airix/releases/latest) and open it.
Airix installs for your user only, without administrator rights, and appears in the
Start menu. You choose the language during installation and can change it later in
Preferences. Uninstall it from Settings → Apps.

It needs Windows 11, or Windows 10 with WebView2. Airix offers new versions by itself at
startup.

## Usage

Press `F1` inside Airix for the illustrated guide. The essentials:

| Shortcut | Action |
|---|---|
| `Ctrl+Alt+R` / `Ctrl+Alt+D` | split right / down |
| `Alt+arrows` | move to the neighbouring pane |
| `Ctrl+Shift+T` | new session |
| `Ctrl+Shift+S` / `Ctrl+Shift+O` | save / open a layout |
| `Ctrl+Shift+B` | search bookmarks |
| `Ctrl+Alt+S` | synchronize all panes |
| `F12` | show or hide the sidebar |
| `Ctrl+,` | preferences |

The [complete guide](docs/guida.md), the [changelog](CHANGELOG.md) and the
[roadmap](ROADMAP.md) are in Italian for now.

## Technology

- **Rust** and **Tauri 2** for the application
- **portable-pty** (ConPTY) for the processes
- **xterm.js** for terminal emulation
- **TypeScript** for the interface

The reasons for these choices are in [docs/architettura.md](docs/architettura.md)
(in Italian).

## Development

You need Windows 11, [Node.js](https://nodejs.org), [Rust](https://rustup.rs) and the C++
tools from Visual Studio Build Tools.

```powershell
npm install
npm run app          # run with live reload
npm run app:prova    # build only the test executable
npm run tauri build  # build the installer in src-tauri/target/release/bundle/nsis
```

The first two use `src-tauri/tauri.dev.conf.json`, with a different identifier, so
preferences, bookmarks and layouts stay separate from those of the installed Airix.

`npm run tauri build` also signs the update files, so it needs the private key; the release
steps are in the [Italian README](README.it.md#pubblicare-una-versione).

## Relationship with Tilix

Airix is an independent project, not affiliated with Tilix. It is written from scratch and
contains none of its code.

## License

[MIT](LICENSE)
