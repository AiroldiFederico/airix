import { Channel, invoke } from "@tauri-apps/api/core";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";

/** Apre un terminale che riempie `contenitore` e ne segue le dimensioni. */
export function apriTerminale(contenitore: HTMLElement): void {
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

  const output = new Channel<ArrayBuffer>();
  output.onmessage = (dati) => terminale.write(new Uint8Array(dati));

  const fine = new Channel<null>();
  fine.onmessage = () => terminale.write("\r\n[processo terminato]\r\n");

  const id = invoke<number>("apri_terminale", {
    colonne: terminale.cols,
    righe: terminale.rows,
    output,
    fine,
  });
  id.catch((errore) => terminale.write(`Impossibile avviare la shell: ${errore}\r\n`));

  // Un comando alla volta, dopo l'apertura: i tasti arrivano sempre in ordine.
  let coda: Promise<unknown> = id;
  const invia = (comando: string, argomenti: Record<string, unknown>) => {
    coda = coda
      .then(async () => invoke(comando, { id: await id, ...argomenti }))
      .catch(console.error);
  };
  terminale.onData((dati) => invia("scrivi_terminale", { dati }));
  terminale.onResize(({ cols, rows }) =>
    invia("ridimensiona_terminale", { colonne: cols, righe: rows }),
  );

  new ResizeObserver(() => {
    // Con la finestra ridotta a icona lo spazio può essere zero.
    if (contenitore.clientWidth > 0 && contenitore.clientHeight > 0) adatta.fit();
  }).observe(contenitore);

  terminale.focus();
}
