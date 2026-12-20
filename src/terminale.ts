import { Channel, invoke } from "@tauri-apps/api/core";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { mostraMenu } from "./menu";
import type { Profilo } from "./profili";
import { Ricerca } from "./ricerca";

/**
 * Apre un terminale che riempie `contenitore` e ne segue le dimensioni. Finisce
 * quando la shell esce senza errori o quando `fermo` scatta. Se invece la shell
 * segnala un errore aspetta Invio, così resta il tempo di leggere.
 */
export async function usaTerminale(
  contenitore: HTMLElement,
  profilo: Profilo,
  fermo: AbortSignal,
): Promise<void> {
  const terminale = new Terminal({
    fontFamily: '"Cascadia Mono", Consolas, monospace',
    fontSize: 14,
    cursorBlink: true,
    theme: { background: "#1e1e1e", foreground: "#d4d4d4" },
    // La prima build di Windows 11: basta per far riadattare le righe lunghe.
    windowsPty: { backend: "conpty", buildNumber: 22000 },
    // Serve alla ricerca per evidenziare i risultati.
    allowProposedApi: true,
  });
  const adatta = new FitAddon();
  terminale.loadAddon(adatta);
  terminale.open(contenitore);
  adatta.fit();
  const ricerca = new Ricerca(contenitore, terminale);

  let chiudi!: () => void;
  const chiuso = new Promise<void>((risolvi) => (chiudi = risolvi));
  fermo.addEventListener("abort", chiudi);
  let terminata = false;
  const termina = (messaggio: string) => {
    terminata = true;
    terminale.write(`\r\n[${messaggio}: premi Invio per chiudere]\r\n`);
  };

  const output = new Channel<ArrayBuffer | number>();
  output.onmessage = (dati) => {
    if (dati instanceof ArrayBuffer) terminale.write(new Uint8Array(dati));
    else if (dati === 0) chiudi();
    else termina(`processo terminato con codice ${dati}`);
  };

  const id = invoke<number>("apri_terminale", {
    profilo,
    colonne: terminale.cols,
    righe: terminale.rows,
    output,
  });
  id.catch((errore) => termina(`impossibile avviare la shell, ${errore}`));

  // Un comando alla volta, dopo l'apertura: i tasti arrivano sempre in ordine.
  let coda: Promise<unknown> = id;
  const invia = (comando: string, argomenti: Record<string, unknown>) => {
    coda = coda
      .then(async () => invoke(comando, { id: await id, ...argomenti }))
      .catch(console.error);
  };
  terminale.onData((dati) => {
    if (!terminata) invia("scrivi_terminale", { dati });
    else if (dati === "\r") chiudi();
  });
  const copia = () =>
    navigator.clipboard.writeText(terminale.getSelection()).catch(console.error);
  const incolla = async () => terminale.paste(await navigator.clipboard.readText());

  contenitore.addEventListener("contextmenu", (evento) =>
    mostraMenu(evento.clientX, evento.clientY, [
      { nome: "Copia", attiva: terminale.hasSelection(), azione: copia },
      {
        nome: "Incolla",
        attiva: !terminata,
        azione: () => incolla().catch(console.error),
      },
      { nome: "Cerca", attiva: true, azione: () => ricerca.apri() },
    ]),
  );

  // Ctrl+C resta alla shell, per interrompere i comandi.
  terminale.attachCustomKeyEventHandler((evento) => {
    if (!evento.ctrlKey || !evento.shiftKey || evento.altKey) return true;
    switch (evento.code) {
      case "KeyC":
        evento.preventDefault();
        if (evento.type === "keydown" && terminale.hasSelection()) {
          copia();
        }
        return false;
      case "KeyV":
        // Incolla il WebView: xterm.js riceve il testo e lo manda alla shell.
        return false;
      case "KeyF":
        evento.preventDefault();
        if (evento.type === "keydown") ricerca.apri();
        return false;
      default:
        return true;
    }
  });
  terminale.onResize(({ cols, rows }) =>
    invia("ridimensiona_terminale", { colonne: cols, righe: rows }),
  );

  const osservatore = new ResizeObserver(() => {
    // Con la finestra ridotta a icona lo spazio può essere zero.
    if (contenitore.clientWidth > 0 && contenitore.clientHeight > 0) adatta.fit();
  });
  osservatore.observe(contenitore);

  terminale.focus();

  await chiuso;
  output.onmessage = () => {};
  invia("chiudi_terminale", {});
  osservatore.disconnect();
  terminale.dispose();
}
