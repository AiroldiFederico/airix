# Architettura

Progetto iniziale: da aggiornare man mano che il codice prende forma.

```
shell (PowerShell, WSL)
   ↕ byte
ConPTY (portable-pty)
   ↕
backend Rust: crea, ridimensiona e chiude i terminali
   ↕ canali e comandi Tauri
interfaccia TypeScript: pannelli, sessioni, scorciatoie
   ↕
xterm.js: interpreta le sequenze e disegna
```

## Principi

- Il backend trasporta byte e non interpreta le sequenze di escape.
- I pannelli di una sessione sono un albero: ogni nodo è una divisione
  (orizzontale o verticale) oppure un terminale. Lo stesso albero si salva come
  JSON per i layout.

- I testi dell'interfaccia si scrivono in italiano e `t` li traduce: le altre lingue
  stanno in `src/testi.ts`, in `src/guide/` e, per il menu dell'icona e gli errori di
  Rust, accanto al testo con `lingua::testo`. TypeScript rifiuta un testo senza
  traduzione. La lingua scelta sta nel registro, nel valore scritto dall'installer.

## Decisioni

| Scelta | Motivo | Scartato |
|---|---|---|
| Riscrittura | Tilix dipende da GTK e VTE, pensati per Unix | Porting |
| xterm.js | Emulatore maturo, usato da VS Code | Emulatore proprio |
| Tauri 2 | Usa il WebView2 di Windows | Electron, interfaccia nativa con wgpu |
| MIT | Semplice e permissiva | MPL 2.0, GPL 3.0 |

## Costi accettati

Il WebView usa più memoria di un'interfaccia nativa.
