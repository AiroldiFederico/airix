<img src="src-tauri/icon.svg" alt="Logo di Airix" width="96">

# Airix

Terminale a pannelli per Windows, ispirato a [Tilix](https://github.com/gnunn1/tilix).

> **Stato:** inizio sviluppo. Pannelli con PowerShell o WSL, divisibili e
> ridimensionabili, raccolti in sessioni. Per il resto vedi la [roadmap](ROADMAP.md).

## Obiettivo

Portare su Windows il modo di lavorare di Tilix: pannelli affiancati, sessioni
nella barra laterale, input sincronizzato e layout salvati, con PowerShell e WSL.

## Uso

Scorciatoie e comandi sono nella [guida](docs/guida.md).

## Tecnologie

- **Rust** e **Tauri 2** per l'applicazione
- **portable-pty** (ConPTY) per i processi
- **xterm.js** per l'emulazione del terminale
- **TypeScript** per l'interfaccia

Il perché di queste scelte è in [docs/architettura.md](docs/architettura.md).

## Sviluppo

Servono Windows 11, [Node.js](https://nodejs.org), [Rust](https://rustup.rs) e gli
strumenti C++ di Visual Studio Build Tools.

```powershell
npm install
npm run tauri dev                          # avvia con aggiornamento automatico
npm run tauri build -- --debug --no-bundle # crea solo l'eseguibile di prova
```

## Rapporto con Tilix

Airix è un progetto indipendente, non affiliato a Tilix. È scritto da capo e non
ne contiene codice.

## Licenza

[MIT](LICENSE)
