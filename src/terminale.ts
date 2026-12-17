import { Channel, invoke } from "@tauri-apps/api/core";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import type { Profilo } from "./profili";

/**
 * Apre un terminale che riempie `contenitore` e ne segue le dimensioni. Finisce
 * quando la shell è terminata e si preme Invio, così resta il tempo di leggere.
 */
export async function usaTerminale(
  contenitore: HTMLElement,
  profilo: Profilo,
): Promise<void> {
  const terminale = new Terminal({
    fontFamily: '"Cascadia Mono", Consolas, monospace',
    fontSize: 14,
    cursorBlink: true,
    theme: { background: "#1e1e1e", foreground: "#d4d4d4" },
    // La prima build di Windows 11: basta per far riadattare le righe lunghe.
    windowsPty: { backend: "conpty", buildNumber: 22000 },
  });
  const adatta = new FitAddon();
  terminale.loadAddon(adatta);
  terminale.open(contenitore);
  adatta.fit();

  let chiudi!: () => void;
  const chiuso = new Promise<void>((risolvi) => (chiudi = risolvi));
  let terminata = false;
  const termina = (messaggio: string) => {
    terminata = true;
    terminale.write(`\r\n[${messaggio}: premi Invio per continuare]\r\n`);
  };

  const output = new Channel<ArrayBuffer>();
  output.onmessage = (dati) => {
    if (dati.byteLength > 0) terminale.write(new Uint8Array(dati));
    else termina("processo terminato");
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
  osservatore.disconnect();
  terminale.dispose();
}
