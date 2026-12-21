import type { IMarker, Terminal } from "@xterm/xterm";
import { osservaTema, schemaCorrente } from "./temi";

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
  private readonly segni: { marker: IMarker; riuscito: boolean; elemento?: HTMLElement }[] =
    [];

  /**
   * `allaFine` riceve il codice d'uscita di ogni comando che finisce e la riga
   * in cui era scritto, prompt compreso.
   */
  constructor(
    private readonly terminale: Terminal,
    allaFine: (codice: number, riga: string) => void = () => {},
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
    this.ignoraTema = osservaTema(() => {
      for (const segno of this.segni)
        if (segno.elemento) colora(segno.elemento, segno.riuscito);
    });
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
    // Il cursore è all'inizio del prompt che sta per comparire.
    const marker = this.terminale.registerMarker(0);
    if (marker) this.prompt.push(marker);
  }

  /** Il comando finito è quello scritto nell'ultimo prompt. */
  private fineComando(codice: number): void {
    const marker = this.prompt.at(-1);
    if (!marker || marker.isDisposed) return;
    const riuscito = codice === 0;
    const segno: (typeof this.segni)[number] = { marker, riuscito };
    const decorazione = this.terminale.registerDecoration({
      marker,
      overviewRulerOptions: { color: colori(riuscito), position: "left" },
    });
    decorazione?.onRender((elemento) => {
      segno.elemento = elemento;
      colora(elemento, riuscito);
    });
    this.segni.push(segno);
    marker.onDispose(() => this.segni.splice(this.segni.indexOf(segno), 1));
  }
}

/** Una barretta nel margine a sinistra della riga, fuori dal testo. */
function colora(elemento: HTMLElement, riuscito: boolean): void {
  elemento.style.boxShadow = `-4px 0 0 ${colori(riuscito)}`;
  elemento.title = riuscito ? "Comando riuscito" : "Comando non riuscito";
}
