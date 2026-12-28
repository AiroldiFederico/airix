<img src="src-tauri/icon.svg" alt="Logo di Airix" width="96">

# Airix

Terminale a pannelli per Windows, ispirato a [Tilix](https://github.com/gnunn1/tilix).

[English](README.md) · Italiano

> **Stato:** versione 1.8. Pannelli e sessioni con PowerShell o WSL, input
> sincronizzato, layout, segnalibri, trigger, temi e finestra a tendina. Le idee
> per il futuro sono nella [roadmap](ROADMAP.md).

## Installazione

Scarica `Airix_<versione>_x64-setup.exe` dall'ultima
[release](https://github.com/AiroldiFederico/airix/releases/latest) e aprilo.
Airix si installa solo per il tuo utente, senza permessi da amministratore, e
compare nel menu Start; la lingua (italiano, inglese, francese o spagnolo) si sceglie
all'installazione e si cambia nelle preferenze. Si disinstalla da Impostazioni → App. Serve Windows 11
(o Windows 10 con WebView2). Dalla versione 1.1 Airix propone da solo gli
aggiornamenti all'avvio.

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
npm run app          # avvia con aggiornamento automatico
npm run app:prova    # crea solo l'eseguibile di prova
npm run tauri build  # crea l'installer in src-tauri/target/release/bundle/nsis
```

I primi due usano `src-tauri/tauri.dev.conf.json`: un identificativo diverso, quindi
preferenze, segnalibri e layout separati da quelli dell'Airix installato.

### Pubblicare una versione

Gli aggiornamenti automatici accettano solo installer firmati con la chiave di
Airix. La chiave privata **non** sta nel repository: è in `~/.tauri/airix.key`,
e senza di lei le versioni installate non riceveranno più aggiornamenti; la
pubblica è in `src-tauri/tauri.conf.json`.

1. Aggiorna la versione in `package.json`, `src-tauri/Cargo.toml` e
   `src-tauri/tauri.conf.json`, e scrivi la sua sezione nel changelog.
2. Compila con la chiave e prepara `latest.json`:

   ```powershell
   $env:TAURI_SIGNING_PRIVATE_KEY = Get-Content -Raw ~/.tauri/airix.key
   $env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ""
   npm run tauri build
   node scripts/latest.mjs
   ```

3. Crea la release `vX.Y.Z` su GitHub e allega da
   `src-tauri/target/release/bundle/nsis` l'installer, la sua firma `.sig` e
   `latest.json`. Airix legge `latest.json` dall'ultima release.

## Rapporto con Tilix

Airix è un progetto indipendente, non affiliato a Tilix. È scritto da capo e non
ne contiene codice.

## Licenza

[MIT](LICENSE)
