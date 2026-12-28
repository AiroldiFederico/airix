import type { IDecoration, IMarker, Terminal } from "@xterm/xterm";
import { t } from "./lingua";

/** Quante righe lasciare sopra a quella fissata, quando ci si torna. */
const MARGINE = 2;

interface Puntina {
  marker: IMarker;
  decorazione?: IDecoration;
}

/**
 * Le righe fissate di un terminale. Restano evidenziate, e quando escono dalla
 * vista delle freccette in basso a destra ci riportano: una sale alla riga
 * fissata più vicina, l'altra scende alla prossima o torna in fondo.
 */
export class Puntine {
  private puntine: Puntina[] = [];
  private readonly frecce = document.createElement("div");
  private readonly su: HTMLButtonElement;
  private readonly giu: HTMLButtonElement;

  constructor(
    private readonly terminale: Terminal,
    contenitore: HTMLElement,
  ) {
    this.frecce.className = "frecce-puntine";
    this.frecce.hidden = true;
    this.su = this.freccia("\uE70E", () => this.vai(-1));
    this.giu = this.freccia("\uE70D", () => this.vai(1));
    this.frecce.append(this.su, this.giu);
    contenitore.append(this.frecce);
    // A ogni ridisegno: l'output scorre, o si scorre a mano.
    terminale.onRender(() => this.aggiorna());
  }

  /** La riga del terminale sotto il punto `y` della finestra; nulla se non si può fissare. */
  rigaA(y: number): number | undefined {
    const { type, viewportY, length } = this.terminale.buffer.active;
    const area = this.terminale.element?.querySelector(".xterm-screen")?.getBoundingClientRect();
    // vim, htop e simili disegnano lo schermo: non ha uno storico.
    if (type !== "normal" || !area || y < area.top || y >= area.bottom) return undefined;
    const riga = viewportY + Math.floor(((y - area.top) / area.height) * this.terminale.rows);
    return riga < length ? riga : undefined;
  }

  fissata(riga: number): boolean {
    return this.puntine.some(({ marker }) => marker.line === riga);
  }

  /** Fissa la riga o, se lo è già, la libera. */
  alterna(riga: number): void {
    const puntina = this.puntine.find(({ marker }) => marker.line === riga);
    if (puntina) puntina.marker.dispose();
    else this.fissa(riga);
    this.aggiorna();
  }

  get qualcuna(): boolean {
    return this.puntine.length > 0;
  }

  togliTutte(): void {
    for (const { marker } of [...this.puntine]) marker.dispose();
    this.aggiorna();
  }

  dispose(): void {
    this.frecce.remove();
  }

  private fissa(riga: number): void {
    const { baseY, cursorY } = this.terminale.buffer.active;
    const marker = this.terminale.registerMarker(riga - baseY - cursorY);
    if (!marker) return;
    const puntina: Puntina = { marker };
    puntina.decorazione = this.terminale.registerDecoration({
      marker,
      width: this.terminale.cols,
      overviewRulerOptions: { color: "#e3b341", position: "full" },
    });
    puntina.decorazione?.onRender((elemento) => elemento.classList.add("riga-fissata"));
    this.puntine.push(puntina);
    // Succede anche quando la riga esce dallo storico.
    marker.onDispose(() => {
      this.puntine = this.puntine.filter((altra) => altra !== puntina);
      this.aggiorna();
    });
  }

  /** Le righe fissate sopra (-1) o sotto (1) quelle che si vedono. */
  private fuori(verso: -1 | 1): number[] {
    const { viewportY } = this.terminale.buffer.active;
    return this.puntine
      .map(({ marker }) => marker.line)
      .filter((riga) => (verso < 0 ? riga < viewportY : riga >= viewportY + this.terminale.rows))
      .sort((a, b) => a - b);
  }

  private vai(verso: -1 | 1): void {
    const riga = verso < 0 ? this.fuori(-1).at(-1) : this.fuori(1)[0];
    if (riga !== undefined) this.terminale.scrollToLine(Math.max(riga - MARGINE, 0));
    else if (verso > 0) this.terminale.scrollToBottom();
    this.terminale.focus();
  }

  private aggiorna(): void {
    const { type, viewportY, baseY } = this.terminale.buffer.active;
    const attive = type === "normal" && this.qualcuna;
    const sotto = this.fuori(1).length;
    this.su.hidden = !this.fuori(-1).length;
    this.giu.hidden = !sotto && viewportY >= baseY;
    this.su.title = t("Vai alla riga fissata più in alto");
    this.giu.title = sotto ? t("Vai alla riga fissata più in basso") : t("Torna in fondo");
    this.frecce.hidden = !attive || (this.su.hidden && this.giu.hidden);
  }

  private freccia(icona: string, azione: () => void): HTMLButtonElement {
    const pulsante = document.createElement("button");
    pulsante.textContent = icona;
    pulsante.tabIndex = -1;
    // Il fuoco resta al terminale.
    pulsante.onmousedown = (evento) => evento.preventDefault();
    pulsante.onclick = azione;
    return pulsante;
  }
}
