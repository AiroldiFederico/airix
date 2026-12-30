import type { IMarker, Terminal } from "@xterm/xterm";
import { osservaTema, schemaCorrente } from "./temi";
import { linguaCorrente, t } from "./lingua";

const colori = (riuscito: boolean) =>
  riuscito
    ? schemaCorrente().scuro
      ? "#3fb950"
      : "#1a7f37"
    : schemaCorrente().scuro
      ? "#f85149"
      : "#cf222e";

/**
 * I comandi di un terminale, dai segnali della shell (OSC 133): dove inizia
 * ogni prompt e con quale codice finisce il comando scritto lì. Ogni comando
 * finito ha accanto un segno verde o rosso, ripetuto nel righello a destra.
 */
export class Comandi {
  /** L'inizio di ogni prompt, dal più vecchio. */
  private readonly prompt: IMarker[] = [];
  private readonly ignoraTema: () => void;
  private readonly segni: Segno[] = [];
  /** Quando è partito il comando del prompt attuale: il primo Invio dopo il prompt. */
  private inizio?: number;

  /** Dove comincia, dopo il prompt, il comando che si sta scrivendo. */
  private scritto?: { marker: IMarker; colonna: number };
  /** Il testo del comando in corso, letto dopo il suo Invio. */
  private testo?: string;

  /**
   * `allaFine` riceve il codice d'uscita di ogni comando che finisce e la riga
   * in cui era scritto, prompt compreso; `alComando` il comando che parte, e
   * niente quando torna il prompt.
   */
  constructor(
    private readonly terminale: Terminal,
    allaFine: (codice: number, riga: string) => void = () => {},
    private readonly alComando: (comando?: string) => void = () => {},
  ) {
    terminale.parser.registerOscHandler(133, (dati) => {
      const [tipo, codice] = dati.split(";");
      if (tipo === "A") this.inizioPrompt();
      else if (tipo === "D") {
        const numero = Number(codice ?? 0);
        this.fineComando(numero);
        allaFine(numero, this.rigaUltimoPrompt());
      }
      return true;
    });
    terminale.onWriteParsed(() => this.leggiComando());
    this.ignoraTema = osservaTema(() => {
      for (const segno of this.segni) if (segno.elemento) disegna(segno.elemento, segno);
    });
  }

  /** Da chiamare prima di mandare alla shell ciò che si scrive. */
  scrive(): void {
    if (!this.alPrompt || this.scritto) return;
    // Il prompt è già comparso: il comando comincia dove sta il cursore.
    const marker = this.terminale.registerMarker(0);
    if (marker) this.scritto = { marker, colonna: this.terminale.buffer.active.cursorX };
  }

  /** Il comando in esecuzione; nulla al prompt o se non si è potuto leggere. */
  get inCorso(): string | undefined {
    return this.inizio === undefined ? undefined : this.testo;
  }

  /** Da chiamare a ogni Invio mandato alla shell: segna l'avvio del comando. */
  invio(): void {
    this.inizio ??= Date.now();
  }

  /**
   * Vero se la shell aspetta un comando: il prompt è comparso e nessun Invio
   * l'ha ancora seguito. Falso anche se la shell non segnala i suoi prompt.
   */
  get alPrompt(): boolean {
    return this.prompt.length > 0 && this.inizio === undefined;
  }

  /** Scorre lo storico fino al prompt precedente (-1) o successivo (1). */
  vai(verso: -1 | 1): void {
    const vivi = this.prompt.filter((marker) => !marker.isDisposed);
    const inCima = this.terminale.buffer.active.viewportY;
    const meta =
      verso < 0
        ? vivi.findLast((marker) => marker.line < inCima)
        : vivi.find((marker) => marker.line > inCima);
    if (meta) this.terminale.scrollToLine(meta.line);
    else if (verso > 0) this.terminale.scrollToBottom();
  }

  /** Dopo l'Invio, appena il cursore lascia il comando: poi potrebbe sparire. */
  private leggiComando(): void {
    if (!this.scritto || this.inizio === undefined || this.testo !== undefined) return;
    const { marker, colonna } = this.scritto;
    const buffer = this.terminale.buffer.active;
    if (marker.isDisposed || buffer.type !== "normal") return;
    let riga = marker.line;
    let testo = buffer.getLine(riga)?.translateToString(true, colonna) ?? "";
    while (buffer.getLine(riga + 1)?.isWrapped)
      testo += buffer.getLine(++riga)!.translateToString(true);
    if (buffer.baseY + buffer.cursorY <= riga) return;
    this.testo = testo.trim();
    this.alComando(this.testo);
  }

  /** Il testo della riga dell'ultimo prompt, con il comando scritto lì. */
  private rigaUltimoPrompt(): string {
    const marker = this.prompt.at(-1);
    if (!marker || marker.isDisposed) return "";
    return this.terminale.buffer.active.getLine(marker.line)?.translateToString(true) ?? "";
  }

  dispose(): void {
    this.ignoraTema();
  }

  private inizioPrompt(): void {
    // Un programma chiuso male, o un ssh caduto, può lasciare acceso il mouse:
    // rotella e clic scriverebbero caratteri nel prompt. Al prompt non serve.
    const { mouseTrackingMode, sendFocusMode } = this.terminale.modes;
    if (mouseTrackingMode !== "none" || sendFocusMode)
      this.terminale.write("\x1b[?9;1000;1002;1003;1004;1006;1016l");
    // Il cursore è all'inizio del prompt che sta per comparire.
    const marker = this.terminale.registerMarker(0);
    if (marker) this.prompt.push(marker);
    this.inizio = undefined;
    this.scritto?.marker.dispose();
    this.scritto = this.testo = undefined;
    this.alComando();
  }

  /** Il comando finito è quello scritto nell'ultimo prompt. */
  private fineComando(codice: number): void {
    const marker = this.prompt.at(-1);
    if (!marker || marker.isDisposed) return;
    const fine = Date.now();
    const segno: Segno = { marker, codice, inizio: this.inizio ?? fine, fine };
    const decorazione = this.terminale.registerDecoration({
      marker,
      overviewRulerOptions: { color: colori(codice === 0), position: "left" },
    });
    decorazione?.onRender((elemento) => {
      segno.elemento = elemento;
      disegna(elemento, segno);
    });
    this.segni.push(segno);
    marker.onDispose(() => this.segni.splice(this.segni.indexOf(segno), 1));
  }
}

interface Segno {
  marker: IMarker;
  codice: number;
  /** Quando il comando è partito e quando è finito, in millisecondi. */
  inizio: number;
  fine: number;
  elemento?: HTMLElement;
}

/**
 * Una barretta nel margine a sinistra della riga, fuori dal testo: passandoci
 * sopra con il mouse dice esito, ora di avvio e di fine e durata.
 */
function disegna(elemento: HTMLElement, { codice, inizio, fine }: Segno): void {
  // La decorazione copre la prima lettera del prompt: i clic vanno al testo.
  elemento.style.pointerEvents = "none";
  let barretta = elemento.querySelector<HTMLElement>(".barretta");
  if (!barretta) {
    barretta = document.createElement("div");
    barretta.className = "barretta";
    elemento.append(barretta);
  }
  barretta.style.background = colori(codice === 0);
  barretta.title = [
    codice === 0 ? t("Comando riuscito") : t("Comando non riuscito (codice {codice})", { codice }),
    t("Avviato alle {ora}", { ora: ora(inizio) }),
    t("Finito alle {ora}", { ora: ora(fine) }),
    t("Durata: {durata}", { durata: durata(fine - inizio) }),
  ].join("\n");
}

const ora = (istante: number) => new Date(istante).toLocaleTimeString(linguaCorrente());

/** Come "0,4 s", "12 s", "3 min 05 s" o "1 h 02 min". */
export function durata(millisecondi: number): string {
  const secondi = Math.round(millisecondi / 1000);
  if (millisecondi < 10_000)
    return `${(millisecondi / 1000).toLocaleString(linguaCorrente(), { maximumFractionDigits: 1 })} s`;
  if (secondi < 60) return `${secondi} s`;
  const minuti = Math.floor(secondi / 60);
  if (minuti < 60) return `${minuti} min ${String(secondi % 60).padStart(2, "0")} s`;
  return `${Math.floor(minuti / 60)} h ${String(minuti % 60).padStart(2, "0")} min`;
}
