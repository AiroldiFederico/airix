import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { opzioniTerminale, osservaPreferenze } from "./preferenze";
import { osservaTema, schemaCorrente, type Schema } from "./temi";

// Colori ANSI: seguono il tema, come l'output dei programmi.
const titolo = (testo: string) => `\x1b[1;34m${testo}\x1b[0m`;
const tasto = (testo: string) => `\x1b[33m${testo}\x1b[0m`;
const tenue = (testo: string) => `\x1b[90m${testo}\x1b[0m`;
const accento = (testo: string) => `\x1b[36m${testo}\x1b[0m`;
const verde = (testo: string) => `\x1b[32m${testo}\x1b[0m`;
const rosso = (testo: string) => `\x1b[31m${testo}\x1b[0m`;

/** Una riga con il tasto incolonnato e la sua spiegazione. */
const riga = (tasti: string, effetto: string) => `  ${tasto(tasti.padEnd(26))}${effetto}`;

/**
 * Il testo della guida, al massimo 78 colonne. Aggiornarlo insieme a
 * docs/guida.md quando cambiano i comandi.
 */
const GUIDA = [
  "",
  accento("     _    ___ ____  _____  __"),
  accento("    / \\  |_ _|  _ \\|_ _\\ \\/ /"),
  accento("   / _ \\  | || |_) || | \\  /    ") + "terminale a pannelli per Windows",
  accento("  / ___ \\ | ||  _ < | | /  \\    ") + tenue("ispirato a Tilix"),
  accento(" /_/   \\_\\___|_| \\_\\___/_/\\_\\"),
  "",
  `  ${tenue("Scorri con la rotella o con")} ${tasto("↑ ↓")}${tenue(", chiudi con")} ${tasto("q")} ${tenue("o")} ${tasto("Esc")}${tenue(".")}`,
  `  ${tenue("Riaprila quando vuoi con")} ${tasto("F1")} ${tenue("o con il clic destro → Come funziona.")}`,
  "",
  titolo("  PANNELLI"),
  "",
  `  ┌───────────┬───────────┐   Ogni sessione si divide in pannelli, ciascuno`,
  `  │           │     2     │   con la sua shell. Quello attivo ha il bordo`,
  `  │     1     ├───────────┤   ${accento("azzurro")}.`,
  `  │           │     3     │`,
  `  └───────────┴───────────┘`,
  "",
  riga("Ctrl+Alt+R", "divide a destra"),
  riga("Ctrl+Alt+D", "divide in basso"),
  riga("Alt+frecce", "passa al pannello vicino"),
  riga("Ctrl+Shift+W", "chiude il pannello (anche exit)"),
  riga("trascinare un bordo", "ridimensiona; doppio clic: torna a metà"),
  riga("✕ in alto a destra", "chiude il pannello"),
  riga("trascinare la maniglia ═", "sposta il pannello: a un lato o al centro"),
  riga("clic destro → Badge…", "etichetta del pannello, es. PRODUZIONE"),
  "",
  `  ${tenue("In alto a destra una pillola dice dove sei: la shell, il container")}`,
  `  ${tenue("o, dopo un ssh, utente@server, con il badge se c'è. Col mouse vicino")}`,
  `  ${tenue("sbiadisce. La scheda e la barra del titolo ripetono dove sei.")}`,
  "",
  `  ${tenue("Il nuovo pannello parte nella cartella di quello attivo, se scegli la")}`,
  `  ${tenue("stessa shell. La maniglia compare in alto al centro con più pannelli.")}`,
  "",
  titolo("  SESSIONI E SCHEDE"),
  "",
  `  ┌─────┬─────────────┬───────────────┬─────┬─────────────────┐`,
  `  │ [≡] │ PowerShell  │ ${accento("server-web  x")} │  +  │       _  []  x  │`,
  `  └─────┴─────────────┴───────────────┴─────┴─────────────────┘`,
  tenue(`     ↑                ↑                  ↑            ↑`),
  tenue(`   barra            schede             nuova      finestra`),
  "",
  riga("Ctrl+Shift+T  o  +", "nuova sessione"),
  riga("Ctrl+PagSu  Ctrl+PagGiù", "sessione precedente o successiva"),
  riga("nome della sessione", "la macchina o la shell, finché non la rinomini"),
  riga("doppio clic sul nome", "rinomina la sessione (scheda, barra o titolo)"),
  riga("x sulla scheda", "chiude la sessione con i suoi pannelli"),
  riga("clic con la rotella", "sulla scheda: la chiude, come nei browser"),
  riga("F12  o  [≡]", "mostra o nasconde la barra laterale"),
  riga("Preferenze → Schede", "schede in alto, a sinistra o nessuna"),
  "",
  `  ${tenue("Le sessioni nascoste restano in esecuzione. Trascina la barra in alto")}`,
  `  ${tenue("per spostare la finestra; doppio clic per ingrandirla.")}`,
  "",
  titolo("  LAYOUT SALVATI"),
  "",
  riga("Ctrl+Shift+S", "salva divisioni, shell, cartelle e ssh in corso"),
  riga("Ctrl+Shift+O", "riapre un layout in una nuova sessione"),
  riga("Canc nell'elenco", "elimina il layout selezionato"),
  "",
  titolo("  SEGNALIBRI"),
  "",
  `  ┌─ SEGNALIBRI ─────────── + ┐   Nella barra laterale (F12):`,
  `  │ ▸ Progetto Airix          │   cartelle, comandi e connessioni`,
  `  │ ▾ Lavoro                2 │   che usi spesso, divisi in gruppi.`,
  `  │   ${accento("$ Log in tempo reale")}    │`,
  `  │   ⇄ Server di prova       │`,
  `  └───────────────────────────┘`,
  "",
  riga("clic", "va nella cartella o esegue il comando"),
  riga("Maiusc+clic", "scrive il comando senza eseguirlo"),
  riga("{?} nel comando", "non lo esegue: il cursore va lì, per completarlo"),
  riga("doppio clic", "rinomina il segnalibro o il gruppo"),
  riga("trascinare", "sposta in un altro gruppo o posizione"),
  riga("trascinare un gruppo", "lo mette dentro un altro: gruppi annidati"),
  riga("clic destro", "usa, rinomina, modifica, sposta, elimina"),
  riga("+ in cima", "nuovo segnalibro o gruppo, importa, esporta"),
  riga("clic destro su un gruppo", "nuovo sottogruppo, rinomina, sposta, elimina"),
  riga("Ctrl+Shift+B", "ricerca veloce da tastiera"),
  "",
  titolo("  PASSWORD"),
  "",
  `  [sudo] password di fede: ${accento("█")}     ${tenue("Quando un programma la chiede,")}`,
  `                                 ${tenue("la prendi dal Gestore credenziali.")}`,
  "",
  riga("Ctrl+Shift+P", "sceglie una password e la inserisce"),
  riga("Invio", "la scrive nel pannello; poi confermi tu con Invio"),
  riga("Ctrl+N", "nuova password, salvata cifrata da Windows"),
  riga("Canc due volte", "elimina la password selezionata"),
  "",
  titolo("  TRIGGER"),
  "",
  `  ${rosso("ERROR: connessione rifiutata")}       ${tenue("Quando nell'output compare un testo,")}`,
  `  tutto ok                           ${tenue("la riga si colora o arriva una")}`,
  `  ${verde("Build completata in 42 s")}           ${tenue("notifica di Windows.")}`,
  "",
  riga("clic destro → Trigger…", "elenco delle regole; Ctrl+N nuova, Canc elimina"),
  riga("testo semplice", "error   (maiuscole e minuscole non contano)"),
  riga("tra barre", "/err(or)?\\b/   espressione regolare"),
  "",
  titolo("  INPUT SINCRONIZZATO"),
  "",
  `  ┌───────────┬───────────┐`,
  `  │ ${accento("> dir")}     │ ${accento("> dir")}     │   Ciò che scrivi in un pannello`,
  `  ├───────────┼───────────┤   sincronizzato arriva agli altri`,
  `  │ ${accento("> dir")}     │ ${accento("> dir")}     │   sincronizzati: bordo \x1b[33marancione\x1b[0m.`,
  `  └───────────┴───────────┘`,
  "",
  riga("clic destro → Sincronizza", "sincronizza solo questo pannello"),
  riga("Ctrl+Alt+S", "sincronizza o stacca tutti i pannelli"),
  "",
  titolo("  ICONA ACCANTO ALL'OROLOGIO"),
  "",
  riga("clic destro", "i segnalibri: ognuno apre una sessione nuova"),
  riga("clic", "porta Airix in primo piano o lo riapre"),
  riga("clic destro → Esci", "chiude del tutto: la X lascia l'icona"),
  "",
  titolo("  TESTO E STORICO"),
  "",
  riga("Ctrl+C  o  Ctrl+Shift+C", "copia la selezione (doppio clic: una parola)"),
  riga("Ctrl+V  o  Ctrl+Shift+V", "incolla"),
  riga("clic con la rotella", "incolla, dentro un pannello"),
  riga("Ctrl+V con un'immagine", "la salva e incolla il percorso, es. per Claude Code"),
  riga("Ctrl+C senza selezione", "interrompe il comando in corso"),
  riga("clic destro → Fissa riga", "la segna; la freccetta in basso ci riporta"),
  riga("Ctrl+Shift+F", "cerca nello storico (Invio, Maiusc+Invio, Esc)"),
  riga("Ctrl+Shift+↑  ↓", "salta al comando precedente o successivo"),
  riga("clic destro", "dividi, copia, incolla e tutte le altre voci"),
  "",
  `  ${verde("▌")} PS C:\\> echo ciao       ${tenue("Ogni comando finito ha accanto un segno:")}`,
  `  ${rosso("▌")} PS C:\\> dir /nonesiste  ${verde("verde")} ${tenue("se è riuscito,")} ${rosso("rosso")} ${tenue("se è fallito.")}`,
  `                             ${tenue("Col mouse sopra: ora di avvio e durata.")}`,
  "",
  titolo("  ASPETTO E FINESTRA"),
  "",
  riga("Ctrl+,", "preferenze: carattere, dimensione, cursore, storico"),
  riga("Ctrl+rotella", "ingrandisce o rimpicciolisce il testo"),
  riga("Ctrl+0", "torna alla dimensione normale"),
  riga("Preferenze → Tema", "18 temi: Airix, Solarized, Dracula, Nord…"),
  riga("Preferenze → Schema", "colori del solo terminale, da un altro tema"),
  riga("Ctrl+Alt+P  o  puntina", "tiene la finestra sempre in primo piano"),
  riga("Preferenze → Tendina", "finestra a tendina in alto, stile Quake"),
  riga("Win+\\", "mostra o nasconde la tendina, da ogni programma"),
  riga("Preferenze → Notifiche", "avvisa a fine comando, se Airix è dietro"),
  riga("all'avvio", "propone le versioni nuove: Aggiorna ora o Più tardi"),
  "",
  `  ${tenue("Un comando di almeno 10 secondi che finisce mentre Airix non è in primo")}`,
  `  ${tenue("piano manda una notifica di Windows con l'esito e la durata.")}`,
  "",
  titolo("  SHELL"),
  "",
  `  ${tenue("Ogni pannello chiede la shell: PowerShell o una distribuzione WSL.")}`,
  `  ${tenue("Con")} ${tasto("↑ ↓")} ${tenue("e")} ${tasto("Invio")} ${tenue("scegli; senza WSL parte subito PowerShell.")}`,
  "",
  `    PowerShell`,
  `    Ubuntu`,
  `      ▾ localenv          ${tenue("I container Docker attivi stanno sotto")}`,
  `          nginx-proxy     ${tenue("la loro distribuzione, per progetto")}`,
  `          www-web3        ${tenue("compose: si apre subito la loro shell.")}`,
  "",
  riga("→  ←", "apre o chiude un gruppo di container"),
  "",
  `  ${tenue("Buon lavoro!")}`,
  "",
];

/** Della guida contano solo carattere, dimensione e interlinea. */
const carattere = () => {
  const { fontFamily, fontSize, lineHeight } = opzioniTerminale();
  return { fontFamily, fontSize, lineHeight };
};

const colori = ({ terminale }: Schema) => ({
  ...terminale,
  overviewRulerBorder: terminale.background,
});

/**
 * Mostra la guida in `contenitore`, in un terminale senza shell. Finisce con
 * `q` o `Esc`, o quando `fermo` scatta.
 */
export async function usaGuida(
  contenitore: HTMLElement,
  fuoco: boolean,
  fermo: AbortSignal,
): Promise<void> {
  const terminale = new Terminal({
    ...carattere(),
    cursorInactiveStyle: "none",
    cursorStyle: "bar",
    cursorWidth: 1,
    disableStdin: false,
    theme: colori(schemaCorrente()),
  });
  const adatta = new FitAddon();
  terminale.loadAddon(adatta);
  terminale.open(contenitore);
  adatta.fit();
  // Il cursore non serve: la guida si legge soltanto.
  terminale.write("\x1b[?25l");
  terminale.write(GUIDA.join("\r\n"), () => terminale.scrollToTop());

  let chiudi!: () => void;
  const chiusa = new Promise<void>((risolvi) => (chiudi = risolvi));
  fermo.addEventListener("abort", chiudi);
  terminale.attachCustomKeyEventHandler((evento) => {
    if (evento.type !== "keydown" || evento.ctrlKey || evento.altKey) return true;
    const righe = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[evento.key];
    if (righe) terminale.scrollLines(righe);
    else if (evento.key === "Home") terminale.scrollToTop();
    else if (evento.key === "End") terminale.scrollToBottom();
    else if (evento.key === "q" || evento.key === "Escape") chiudi();
    return false;
  });
  const ignoraTema = osservaTema(() => (terminale.options.theme = colori(schemaCorrente())));
  const ignoraPreferenze = osservaPreferenze(() => {
    Object.assign(terminale.options, carattere());
    adatta.fit();
  });
  const osservatore = new ResizeObserver(() => {
    if (contenitore.clientWidth > 0 && contenitore.clientHeight > 0) adatta.fit();
  });
  osservatore.observe(contenitore);
  if (fuoco) terminale.focus();

  await chiusa;
  ignoraTema();
  ignoraPreferenze();
  osservatore.disconnect();
  terminale.dispose();
}
