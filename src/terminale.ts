import { Channel, invoke } from "@tauri-apps/api/core";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { Attivita } from "./attivita";
import { Comandi } from "./comandi";
import { avvisa, mostraMenu } from "./menu";
import { notificaFine } from "./notifiche";
import type { Azione } from "./pannelli";
import type { Profilo } from "./profili";
import { Puntine } from "./puntine";
import { mostraPreferenze, opzioniTerminale, osservaPreferenze } from "./preferenze";
import { Ricerca } from "./ricerca";
import { fermaVista } from "./scorrimento";
import { tastiPer } from "./segnalibri";
import { Trigger, gestisciTrigger } from "./trigger";
import type { Sincronia } from "./sincronia";
import { osservaTema, schemaCorrente, type Schema } from "./temi";
import { Link } from "./link";
import { t } from "./lingua";

/** I colori del tema per xterm.js; il righello a destra non ha il bordo. */
const coloriXterm = ({ terminale }: Schema) => ({
  ...terminale,
  overviewRulerBorder: terminale.background,
});

/**
 * Per ogni pannello con una shell, come scriverle come da tastiera: con
 * l'input sincronizzato acceso arriva anche agli altri pannelli.
 */
export const scritture = new WeakMap<HTMLElement, (dati: string) => void>();

/**
 * Per ogni pannello con una shell, come scriverle una password salvata, dato il
 * nome. Va solo a quella shell, anche con l'input sincronizzato, e senza Invio.
 */
export const inserimenti = new WeakMap<HTMLElement, (nome: string) => Promise<void>>();

/** Per ogni pannello con una shell viva, il comando che sta eseguendo, se si conosce. */
export const inCorso = new WeakMap<HTMLElement, () => string | undefined>();

export interface Opzioni {
  profilo: Profilo;
  /** Da eseguire appena la shell è pronta, come `ssh utente@server`. */
  comando?: string;
  /** Dove avviare la shell; senza, nella cartella personale. */
  cartella: string | null;
  /** Ciò che si scrive passa di qui, che può mandarlo anche agli altri pannelli. */
  sincronia: Sincronia;
  /** Se il terminale prende subito la tastiera. */
  fuoco: boolean;
  fermo: AbortSignal;
  /** Chiamata quando la shell comunica la sua cartella corrente. */
  allaCartella: (cartella: string) => void;
  /**
   * Chiamata quando il titolo dice su quale macchina si trova la shell, come
   * `utente@server`: lo mandano bash (anche via ssh) e PowerShell con Airix.
   */
  allaMacchina: (utente: string, macchina: string) => void;
  /** Chiamata con ciò che la shell sta eseguendo; senza nulla, è al prompt. */
  allAttivita: (attivita?: string) => void;
}

/**
 * Apre un terminale che riempie `contenitore` e ne segue le dimensioni. Finisce
 * quando la shell esce senza errori o quando `fermo` scatta. Se invece la shell
 * segnala un errore aspetta Invio, così resta il tempo di leggere.
 */
export async function usaTerminale(
  contenitore: HTMLElement,
  { profilo, comando, cartella, sincronia, fuoco, fermo, allaCartella, allaMacchina, allAttivita }: Opzioni,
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
  terminale.loadAddon(new Link(contenitore));
  fermaVista(terminale, contenitore);
  const attivita = new Attivita(allAttivita);
  const comandi = new Comandi(
    terminale,
    (codice, riga) => notificaFine(codice, riga, Date.now() - ultimoInvio),
    (comando) => attivita.parte(comando),
  );
  const puntine = new Puntine(terminale, contenitore);
  inCorso.set(contenitore, () => comandi.inCorso);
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
    inCorso.delete(contenitore);
    terminale.write(`\r\n[${messaggio}: ${t("premi Invio per chiudere")}]\r\n`);
  };

  // Se il protocollo ipc fallisce una volta, Tauri passa a postMessage fino al
  // riavvio: da lì i blocchi grandi arrivano come array di numeri.
  const output = new Channel<ArrayBuffer | number[] | number>();
  output.onmessage = (dati) => {
    if (typeof dati !== "number") terminale.write(new Uint8Array(dati));
    else if (dati === 0) chiudi();
    else termina(t("processo terminato con codice {codice}", { codice: dati }));
  };

  // La cartella corrente, che PowerShell comunica con OSC 9;9 e bash con OSC 7.
  terminale.parser.registerOscHandler(9, (dati) => {
    // Gli altri OSC 9 sono notifiche: qui non servono.
    const [, percorso] = /^9;"?(.*?)"?$/.exec(dati) ?? [];
    if (!percorso) return false;
    allaCartella(percorso);
    return true;
  });
  // Il titolo di solito comincia con `utente@macchina:`, come il prompt di bash.
  terminale.onTitleChange((titolo) => {
    const [, utente, macchina] = /^([^@\s:]+)@([^\s:]+)/.exec(titolo) ?? [];
    if (macchina) {
      attivita.prompt();
      allaMacchina(utente, macchina);
    } else if (!comandi.alPrompt) attivita.titolo(titolo);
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
  id.catch((errore) => termina(t("impossibile avviare la shell, {errore}", { errore: String(errore) })));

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
    comandi.scrive();
    if (dati.includes("\r")) {
      ultimoInvio = Date.now();
      comandi.invio();
    }
    invia("scrivi_terminale", { dati });
  };
  // Il bordo arancione segna i pannelli sincronizzati.
  // Una shell da amministratore ne resta fuori: lì si scrive solo di proposito.
  const daAmministratore = profilo.tipo === "amministratore";
  const disiscrivi = daAmministratore
    ? () => {}
    : sincronia.iscrivi(scrivi, (attiva) =>
        contenitore.classList.toggle("sincronizzato", attiva),
      );
  scritture.set(contenitore, (dati) => sincronia.invia(dati, scrivi));
  inserimenti.set(contenitore, async (nome) => {
    if (terminata) return;
    // Al prompt la password comparirebbe in chiaro, e poi nella cronologia.
    if (comandi.alPrompt)
      throw t("la shell aspetta un comando, non una password: si leggerebbe in chiaro");
    const inserita = coda.then(async () =>
      invoke("inserisci_password", { id: await id, nome }),
    );
    coda = inserita.catch(() => {});
    await inserita;
  });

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
  // Gli appunti di Windows, tramite Rust: quelli del WebView chiedono permessi.
  const copia = () => {
    invoke("copia", { testo: terminale.getSelection() }).catch(console.error);
    // Come in Windows Terminal: copiato il testo, la selezione sparisce.
    terminale.clearSelection();
  };
  const incolla = async () => {
    // Al posto di un'immagine o di un file arriva il suo percorso.
    const testo = await invoke<string>("incolla", { profilo }).catch((errore) => {
      avvisa(t("Non incollato: {errore}.", { errore: String(errore) }));
      return "";
    });
    if (!testo || terminata) return;
    segna();
    terminale.paste(testo);
  };

  if (comando) void eseguiAllAvvio(comando);
  /** Aspetta il primo prompt; se intanto si scrive qualcosa, lascia stare. */
  async function eseguiAllAvvio(comando: string) {
    let toccato = false;
    const tocca = terminale.onData(() => (toccato ||= dallaTastiera));
    await id.catch(() => {});
    // Le shell come zsh non segnalano il prompt: dopo un po' si scrive comunque.
    const scadenza = Date.now() + ATTESA_PROMPT;
    while (!comandi.alPrompt && Date.now() < scadenza && !fermo.aborted) await dormi(50);
    // Il segnale arriva appena prima del prompt: il tempo di scriverlo.
    await dormi(200);
    tocca.dispose();
    if (!toccato && !fermo.aborted) scrivi(tastiPer(comando, true));
  }

  // Le azioni sui pannelli le esegue la sessione, che li conosce tutti.
  const aiPannelli = (azione: Azione) =>
    contenitore.dispatchEvent(new CustomEvent("airix:pannello", { bubbles: true, detail: azione }));
  const apri = (azione: () => Promise<unknown>) => () =>
    void azione().finally(() => terminale.focus());

  // Il clic destro è del menu e quello con la rotella incolla. I programmi che
  // usano il mouse, come Claude Code, non devono riceverli: alcuni incollano, e
  // il testo arriverebbe due volte.
  contenitore.addEventListener(
    "mousedown",
    (evento) => {
      if (evento.button !== 1 && evento.button !== 2) return;
      if (!terminale.element?.contains(evento.target as Node)) return;
      evento.preventDefault();
      evento.stopPropagation();
      terminale.focus();
      if (evento.button === 1) incolla().catch(console.error);
    },
    true,
  );
  contenitore.addEventListener("contextmenu", (evento) => {
    const sincronizzato = sincronia.attiva(scrivi);
    const riga = puntine.rigaA(evento.clientY);
    mostraMenu(evento.clientX, evento.clientY, [
      {
        nome: t("Dividi a destra"),
        scorciatoia: "Ctrl+Alt+R",
        attiva: true,
        azione: () => aiPannelli("riga"),
      },
      {
        nome: t("Dividi in basso"),
        scorciatoia: "Ctrl+Alt+D",
        attiva: true,
        azione: () => aiPannelli("colonna"),
      },
      {
        nome: t("Chiudi pannello"),
        scorciatoia: "Ctrl+Shift+W",
        attiva: true,
        azione: () => aiPannelli("chiudi"),
      },
      { nome: t("Badge…"), attiva: true, azione: () => aiPannelli("badge") },
      null,
      {
        nome: t("Copia"),
        scorciatoia: "Ctrl+C",
        attiva: terminale.hasSelection(),
        azione: copia,
      },
      {
        nome: t("Incolla"),
        scorciatoia: "Ctrl+V",
        attiva: !terminata,
        azione: () => incolla().catch(console.error),
      },
      {
        nome: riga !== undefined && puntine.fissata(riga) ? t("Libera questa riga") : t("Fissa questa riga"),
        attiva: riga !== undefined,
        azione: () => puntine.alterna(riga!),
      },
      ...(puntine.qualcuna
        ? [{ nome: t("Libera tutte le righe"), attiva: true, azione: () => puntine.togliTutte() }]
        : []),
      { nome: t("Cerca"), scorciatoia: "Ctrl+Shift+F", attiva: true, azione: () => ricerca.apri() },
      null,
      {
        nome: `${sincronizzato ? "✓ " : ""}${t("Sincronizza questo pannello")}`,
        attiva: !terminata && !daAmministratore,
        azione: () => sincronia.alterna(scrivi),
      },
      {
        nome: sincronia.qualcuna ? t("Stacca tutti i pannelli") : t("Sincronizza tutti i pannelli"),
        scorciatoia: "Ctrl+Alt+S",
        attiva: true,
        azione: () => sincronia.alternaTutte(),
      },
      {
        nome: t("Segnalibri nella barra"),
        scorciatoia: "F12",
        attiva: true,
        azione: () => dispatchEvent(new Event("airix:segnalibri")),
      },
      {
        nome: t("Cerca segnalibro"),
        scorciatoia: "Ctrl+Shift+B",
        attiva: !terminata,
        azione: () => dispatchEvent(new Event("airix:cerca-segnalibri")),
      },
      {
        nome: t("Password…"),
        scorciatoia: "Ctrl+Shift+P",
        attiva: !terminata,
        azione: () => dispatchEvent(new Event("airix:password")),
      },
      { nome: t("Trigger…"), attiva: true, azione: apri(gestisciTrigger) },
      null,
      {
        nome: t("Preferenze…"),
        scorciatoia: "Ctrl+,",
        attiva: true,
        azione: apri(mostraPreferenze),
      },
      {
        nome: t("Come funziona"),
        scorciatoia: "F1",
        attiva: true,
        azione: () => dispatchEvent(new Event("airix:guida")),
      },
    ]);
  });

  // Come in Windows Terminal: Ctrl+C copia se c'è una selezione, altrimenti
  // resta alla shell per interrompere il comando; Ctrl+V incolla.
  terminale.attachCustomKeyEventHandler((evento) => {
    if (!evento.ctrlKey || evento.altKey) return true;
    const premuto = evento.type === "keydown";
    if (!evento.shiftKey) {
      if (evento.code === "KeyC" && terminale.hasSelection()) {
        evento.preventDefault();
        if (premuto) copia();
        return false;
      }
      if (evento.code !== "KeyV") return true;
    }
    switch (evento.code) {
      case "KeyC":
        evento.preventDefault();
        if (premuto && terminale.hasSelection()) copia();
        return false;
      case "KeyV":
        // Il testo arriva da Rust: niente incolla del WebView.
        evento.preventDefault();
        // Una volta sola, anche se il tasto resta giù e Windows lo ripete.
        if (premuto && !evento.repeat) incolla().catch(console.error);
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
  inserimenti.delete(contenitore);
  inCorso.delete(contenitore);
  puntine.dispose();
  ignoraTema();
  ignoraPreferenze();
  comandi.dispose();
  attivita.dispose();
  invia("chiudi_terminale", {});
  osservatore.disconnect();
  terminale.dispose();
}

/** Quanto aspettare il primo prompt prima di scrivere comunque: WSL può doversi avviare. */
const ATTESA_PROMPT = 10_000;

const dormi = (millisecondi: number) =>
  new Promise<void>((risolvi) => setTimeout(risolvi, millisecondi));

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
