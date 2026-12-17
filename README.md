# Airix

Terminale a pannelli per Windows, ispirato a [Tilix](https://github.com/gnunn1/tilix).

> **Stato:** progettazione. Non c'è ancora nulla da eseguire: vedi la [roadmap](ROADMAP.md).

## Obiettivo

Portare su Windows il modo di lavorare di Tilix: pannelli affiancati, sessioni
nella barra laterale, input sincronizzato e layout salvati, con PowerShell e WSL.

## Tecnologie

- **Rust** e **Tauri 2** per l'applicazione
- **portable-pty** (ConPTY) per i processi
- **xterm.js** per l'emulazione del terminale
- **TypeScript** per l'interfaccia

Il perché di queste scelte è in [docs/architettura.md](docs/architettura.md).

## Rapporto con Tilix

Airix è un progetto indipendente, non affiliato a Tilix. È scritto da capo e non
ne contiene codice.

## Licenza

[MIT](LICENSE)
