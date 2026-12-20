import { elencaProfili, scegliProfilo } from "./profili";
import { Sincronia } from "./sincronia";
import { usaTerminale } from "./terminale";

type Direzione = "riga" | "colonna";

/** Trascinando un bordo, nessuna parte scende sotto questi pixel. */
const MINIMO = 60;

/**
 * I pannelli di una sessione. L'albero è il DOM stesso: una `.divisione`
 * contiene due parti separate da un `.bordo`, e ogni parte è un'altra divisione
 * o un `.pannello`.
 */
export class Pannelli {
  /** Per ogni pannello aperto, ciò che ne ferma il terminale. */
  private readonly aperti = new Map<HTMLElement, AbortController>();
  private attivo: HTMLElement;
  readonly sincronia = new Sincronia();

  /** Riempie `radice` con un primo pannello; `alTermine` segue l'ultimo. */
  constructor(
    radice: HTMLElement,
    private readonly alTermine: () => void,
  ) {
    this.attivo = this.creaPannello();
    radice.append(this.attivo);
  }

  mettiAFuoco(pannello = this.attivo): void {
    pannello.querySelector<HTMLElement>("textarea, button")?.focus();
  }

  dividi(direzione: Direzione): void {
    const divisione = document.createElement("div");
    divisione.className = `divisione ${direzione}`;
    this.attivo.replaceWith(divisione);
    // Il nuovo pannello prende il fuoco da solo quando mostra il suo contenuto.
    divisione.append(
      this.attivo,
      creaBordo(divisione, direzione),
      this.creaPannello(),
    );
  }

  chiudi(pannello = this.attivo): void {
    const fermo = this.aperti.get(pannello);
    if (!fermo) return;
    this.aperti.delete(pannello);
    fermo.abort();

    if (this.aperti.size === 0) {
      this.alTermine();
      return;
    }

    const divisione = pannello.parentElement!;
    const vicino = [...divisione.children].find(
      (parte) => parte !== pannello && !parte.matches(".bordo"),
    ) as HTMLElement;
    // Spostare un elemento nel DOM gli toglie il fuoco: va sempre ridato.
    divisione.replaceWith(vicino);
    if (pannello === this.attivo) {
      this.attivo = vicino.matches(".pannello")
        ? vicino
        : vicino.querySelector<HTMLElement>(".pannello")!;
    }
    this.mettiAFuoco();
  }

  /** Passa al pannello che sta oltre il bordo di quello attivo. */
  spostati(x: number, y: number): void {
    const area = this.attivo.getBoundingClientRect();
    const oltre = 10;
    const puntoX = area.x + area.width / 2 + x * (area.width / 2 + oltre);
    const puntoY = area.y + area.height / 2 + y * (area.height / 2 + oltre);
    // Il centro può cadere sulla linea tra due pannelli: si prova anche accanto.
    for (const scarto of [0, -oltre]) {
      const vicino = document
        .elementFromPoint(puntoX + (x ? 0 : scarto), puntoY + (y ? 0 : scarto))
        ?.closest<HTMLElement>(".pannello");
      if (vicino) return this.mettiAFuoco(vicino);
    }
  }

  private creaPannello(): HTMLElement {
    const pannello = document.createElement("div");
    pannello.className = "pannello";
    pannello.tabIndex = -1;
    pannello.addEventListener("focusin", (evento) => {
      this.attivo = pannello;
      // Clic su una zona vuota: la tastiera va comunque al contenuto.
      if (evento.target === pannello) this.mettiAFuoco();
    });

    const fermo = new AbortController();
    this.aperti.set(pannello, fermo);
    riempi(pannello, this.sincronia, fermo.signal)
      .catch(console.error)
      .finally(() => this.chiudi(pannello));
    return pannello;
  }
}

/** Fa scegliere la shell e la usa finché non termina. */
async function riempi(
  pannello: HTMLElement,
  sincronia: Sincronia,
  fermo: AbortSignal,
): Promise<void> {
  const profili = await elencaProfili();
  // Senza WSL c'è solo PowerShell: inutile chiedere.
  const profilo =
    profili.length > 1 ? await scegliProfilo(pannello, profili) : profili[0];
  if (!fermo.aborted) await usaTerminale(pannello, profilo, sincronia, fermo);
}

/** Il bordo si trascina per ridimensionare; il doppio clic torna a metà. */
function creaBordo(divisione: HTMLElement, direzione: Direzione): HTMLElement {
  const bordo = document.createElement("div");
  bordo.className = "bordo";

  const ripartisci = (quota: number) => {
    divisione.style.setProperty("--prima", `${quota * 100}fr`);
    divisione.style.setProperty("--seconda", `${(1 - quota) * 100}fr`);
  };

  // Il fuoco resta al terminale.
  bordo.onmousedown = (evento) => evento.preventDefault();
  bordo.onpointerdown = (evento) => {
    if (evento.button === 0) bordo.setPointerCapture(evento.pointerId);
  };
  bordo.onpointermove = (evento) => {
    if (!bordo.hasPointerCapture(evento.pointerId)) return;
    const area = divisione.getBoundingClientRect();
    const [posizione, totale] =
      direzione === "riga"
        ? [evento.clientX - area.x, area.width]
        : [evento.clientY - area.y, area.height];
    const minima = Math.min(MINIMO / totale, 0.5);
    ripartisci(Math.min(Math.max(posizione / totale, minima), 1 - minima));
  };
  bordo.ondblclick = () => ripartisci(0.5);
  return bordo;
}
