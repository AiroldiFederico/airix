import { Channel, invoke } from "@tauri-apps/api/core";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { Comandi } from "./comandi";
import { mostraMenu } from "./menu";
import { alternaNotifiche, notificaFine, notificheAttive } from "./notifiche";
import type { Profilo } from "./profili";
import { MODI, scegliSchede, schedeCorrenti } from "./schede";
import { mostraPreferenze, opzioniTerminale, osservaPreferenze } from "./preferenze";
import { Ricerca } from "./ricerca";
import { Trigger, gestisciTrigger } from "./trigger";
import type { Sincronia } from "./sincronia";
import { impostaTendina, tendinaAttiva } from "./tendina";
import {
  TEMI,
  osservaTema,
  schemaCorrente,
  scegliTema,
  temaCorrente,
  type Schema,
} from "./temi";

/** I colori del tema per xterm.js; il righello a destra non ha il bordo. */
const coloriXterm = ({ terminale }: Schema) => ({
  ...terminale,
  overviewRulerBorder: terminale.background,
});

/** L'elenco dei temi, con il segno su quello in uso. */
const mostraTemi = (x: number, y: number) =>
  mostraMenu(
    x,
    y,
    TEMI.map((tema) => ({
      nome: `${tema.nome === temaCorrente().nome ? "✓ " : "\u2003"}${tema.nome}`,
      attiva: true,
      azione: () => scegliTema(tema),
    })),
  );

/** Dove si vedono le sessioni, con il segno sulla scelta in uso. */
const mostraSchede = (x: number, y: number) =>
  mostraMenu(
    x,
    y,
    MODI.map(({ modo, nome }) => ({
      nome: `${modo === schedeCorrenti() ? "✓ " : "\u2003"}${nome}`,
      attiva: true,
      azione: () => scegliSchede(modo),
    })),
  );

/**
 * Per ogni pannello con una shell, come scriverle come da tastiera: con
 * l'input sincronizzato acceso arriva anche agli altri pannelli.
 */
export const scritture = new WeakMap<HTMLElement, (dati: string) => void>();

export interface Opzioni {
  profilo: Profilo;
  /** Dove avviare la shell; senza, nella cartella personale. */
  cartella: string | null;
  /** Ciò che si scrive passa di qui, che può mandarlo anche agli altri pannelli. */
  sincronia: Sincronia;
  /** Se il terminale prende subito la tastiera. */
  fuoco: boolean;
  fermo: AbortSignal;
  /** Chiamata quando la shell comunica la sua cartella corrente. */
  allaCartella: (cartella: string) => void;
}

/**
 * Apre un terminale che riempie `contenitore` e ne segue le dimensioni. Finisce
 * quando la shell esce senza errori o quando `fermo` scatta. Se invece la shell
 * segnala un errore aspetta Invio, così resta il tempo di leggere.
 */
export async function usaTerminale(
  contenitore: HTMLElement,
  { profilo, cartella, sincronia, fuoco, fermo, allaCartella }: Opzioni,
): Promise<void> {
  const terminale = new Terminal({
    ...opzioniTerminale(),
    theme: coloriXterm(schemaCorrente()),
    // La prima build di Windows 11: basta per far riadattare le righe lunghe.
    windowsPty: { backend: "conpty", buildNumber: 22000 },
    // Serve alla ricerca per evidenziare i risultati.
    allowProposedApi: true,
    // Il righello a destra con i segni della ricerca e dei comandi.
    overviewRuler: { width: 8 },
  });
  const adatta = new FitAddon();
  terminale.loadAddon(adatta);
  terminale.open(contenitore);
  adatta.fit();
  const ricerca = new Ricerca(contenitore, terminale);
  new Trigger(terminale);
  const comandi = new Comandi(terminale, (codice, riga) =>
    notificaFine(codice, riga, Date.now() - ultimoInvio),
  );
  const ignoraTema = osservaTema(
    () => (terminale.options.theme = coloriXterm(schemaCorrente())),
  );
  const ignoraPreferenze = osservaPreferenze(() => {
    Object.assign(terminale.options, opzioniTerminale());
    adatta.fit();
  });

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

  // La cartella corrente, che PowerShell comunica con OSC 9;9 e bash con OSC 7.
  terminale.parser.registerOscHandler(9, (dati) => {
    // Gli altri OSC 9 sono notifiche: qui non servono.
    const [, percorso] = /^9;"?(.*?)"?$/.exec(dati) ?? [];
    if (!percorso) return false;
    allaCartella(percorso);
    return true;
  });
  terminale.parser.registerOscHandler(7, (dati) => {
    const percorso = percorsoDiUrl(dati);
    if (percorso) allaCartella(percorso);
    return true;
  });

  const id = invoke<number>("apri_terminale", {
    profilo,
    cartella,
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
  // Quando è partito l'ultimo comando: l'Invio, anche se arriva dalla sincronia.
  let ultimoInvio = Date.now();
  const scrivi = (dati: string) => {
    if (terminata) return;
    if (dati.includes("\r")) ultimoInvio = Date.now();
    invia("scrivi_terminale", { dati });
  };
  const disiscrivi = sincronia.iscrivi(scrivi);
  scritture.set(contenitore, (dati) => sincronia.invia(dati, scrivi));

  // Solo tasti e incolla vanno agli altri pannelli: clic del mouse e risposte
  // del terminale alle domande della shell restano a questa shell.
  let dallaTastiera = false;
  let togli: number | undefined;
  const segna = () => {
    dallaTastiera = true;
    // xterm.js produce i dati mentre gestisce l'evento, dopo questo ascoltatore:
    // il segno si toglie al giro successivo. Non con un microtask, che il
    // browser esegue appena finito questo ascoltatore, prima di xterm.js.
    clearTimeout(togli);
    togli = setTimeout(() => (dallaTastiera = false));
  };
  for (const tipo of ["keydown", "keypress", "input", "compositionend", "paste"])
    contenitore.addEventListener(tipo, segna, true);

  terminale.onData((dati) => {
    if (terminata) {
      if (dati === "\r") chiudi();
    } else if (dallaTastiera) sincronia.invia(dati, scrivi);
    else scrivi(dati);
  });
  const copia = () =>
    navigator.clipboard.writeText(terminale.getSelection()).catch(console.error);
  const incolla = async () => {
    const testo = await navigator.clipboard.readText();
    segna();
    terminale.paste(testo);
  };

  contenitore.addEventListener("contextmenu", (evento) =>
    mostraMenu(evento.clientX, evento.clientY, [
      { nome: "Copia", attiva: terminale.hasSelection(), azione: copia },
      {
        nome: "Incolla",
        attiva: !terminata,
        azione: () => incolla().catch(console.error),
      },
      { nome: "Cerca", attiva: true, azione: () => ricerca.apri() },
      {
        nome: "Segnalibri…",
        attiva: !terminata,
        azione: () => dispatchEvent(new Event("airix:segnalibri")),
      },
      {
        nome: "Trigger…",
        attiva: true,
        azione: () => void gestisciTrigger().finally(() => terminale.focus()),
      },
      {
        nome: "Come funziona",
        attiva: true,
        azione: () => dispatchEvent(new Event("airix:guida")),
      },
      {
        nome: "Tema…",
        attiva: true,
        azione: () => mostraTemi(evento.clientX, evento.clientY),
      },
      {
        nome: "Schede…",
        attiva: true,
        azione: () => mostraSchede(evento.clientX, evento.clientY),
      },
      {
        nome: "Preferenze…",
        attiva: true,
        azione: () => void mostraPreferenze().finally(() => terminale.focus()),
      },
      {
        nome: `${tendinaAttiva() ? "✓ " : ""}Finestra a tendina`,
        attiva: true,
        azione: () => impostaTendina(!tendinaAttiva()),
      },
      {
        nome: `${notificheAttive() ? "✓ " : ""}Notifiche a fine comando`,
        attiva: true,
        azione: alternaNotifiche,
      },
      {
        nome: `${sincronia.accesa ? "✓ " : ""}Input sincronizzato`,
        attiva: true,
        azione: () => sincronia.alterna(),
      },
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
      case "ArrowUp":
      case "ArrowDown":
        // Salta da un comando all'altro nello storico.
        evento.preventDefault();
        if (evento.type === "keydown") comandi.vai(evento.code === "ArrowUp" ? -1 : 1);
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

  if (fuoco) terminale.focus();

  await chiuso;
  output.onmessage = () => {};
  disiscrivi();
  scritture.delete(contenitore);
  ignoraTema();
  ignoraPreferenze();
  comandi.dispose();
  invia("chiudi_terminale", {});
  osservatore.disconnect();
  terminale.dispose();
}

/** Il percorso di un URL `file://host/percorso`, come lo manda OSC 7. */
function percorsoDiUrl(url: string): string | null {
  const [, percorso] = /^file:\/\/[^/]*(\/.*)$/.exec(url) ?? [];
  if (!percorso) return null;
  try {
    return decodeURIComponent(percorso);
  } catch {
    // bash manda il percorso così com'è: un % isolato non è una codifica.
    return percorso;
  }
}
