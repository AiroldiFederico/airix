import type { Disposizione } from "./layout";
import { elencaProfili, scegliProfilo, type Profilo } from "./profili";
import { Sincronia } from "./sincronia";
import { usaTerminale } from "./terminale";

export type Direzione = "riga" | "colonna";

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
  /** La shell di ogni pannello, una volta scelta. */
  private readonly profili = new Map<HTMLElement, Profilo>();
  private attivo: HTMLElement;
  readonly sincronia = new Sincronia();

  /**
   * Riempie `radice` con un pannello, o con quelli di `disposizione`;
   * `alTermine` segue la chiusura dell'ultimo.
   */
  constructor(
    private readonly radice: HTMLElement,
    private readonly alTermine: () => void,
    disposizione: Disposizione = { profilo: null },
  ) {
    radice.append(this.costruisci(disposizione, true));
    this.attivo = radice.querySelector<HTMLElement>(".pannello")!;
  }

  mettiAFuoco(pannello = this.attivo): void {
    pannello.querySelector<HTMLElement>("textarea, button")?.focus();
  }

  dividi(direzione: Direzione): void {
    const divisione = creaDivisione(direzione);
    this.attivo.replaceWith(divisione);
    // Il nuovo pannello prende il fuoco da solo quando mostra il suo contenuto.
    divisione.append(
      this.attivo,
      creaBordo(divisione, direzione),
      this.creaPannello(null, true),
    );
  }

  chiudi(pannello = this.attivo): void {
    const fermo = this.aperti.get(pannello);
    if (!fermo) return;
    this.aperti.delete(pannello);
    this.profili.delete(pannello);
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

  /** Come sono disposti i pannelli e quale shell ha ciascuno. */
  descrivi(parte = this.radice.firstElementChild as HTMLElement): Disposizione {
    if (parte.matches(".pannello"))
      return { profilo: this.profili.get(parte) ?? null };
    const [prima, , seconda] = parte.children as unknown as HTMLElement[];
    return {
      direzione: parte.classList.contains("riga") ? "riga" : "colonna",
      quota: Number(parte.dataset.quota ?? 0.5),
      parti: [this.descrivi(prima), this.descrivi(seconda)],
    };
  }

  /** Crea i pannelli di `disposizione`; `fuoco` va al primo. */
  private costruisci(disposizione: Disposizione, fuoco: boolean): HTMLElement {
    if ("profilo" in disposizione)
      return this.creaPannello(disposizione.profilo, fuoco);
    const { direzione, quota, parti } = disposizione;
    const divisione = creaDivisione(direzione);
    divisione.append(
      this.costruisci(parti[0], fuoco),
      creaBordo(divisione, direzione),
      this.costruisci(parti[1], false),
    );
    ripartisci(divisione, quota);
    return divisione;
  }

  /** Senza `profilo` fa scegliere la shell. */
  private creaPannello(profilo: Profilo | null, fuoco: boolean): HTMLElement {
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
    this.riempi(pannello, profilo, fuoco, fermo.signal)
      .catch(console.error)
      .finally(() => this.chiudi(pannello));
    return pannello;
  }

  /** Usa la shell finché non termina. */
  private async riempi(
    pannello: HTMLElement,
    preferito: Profilo | null,
    fuoco: boolean,
    fermo: AbortSignal,
  ): Promise<void> {
    const profili = await elencaProfili();
    // Una distribuzione WSL salvata in un layout può non esserci più.
    const salvato = profili.find(
      (profilo) => JSON.stringify(profilo) === JSON.stringify(preferito),
    );
    // Senza WSL c'è solo PowerShell: inutile chiedere.
    const profilo =
      salvato ??
      (profili.length > 1 ? await scegliProfilo(pannello, profili, fuoco) : profili[0]);
    this.profili.set(pannello, profilo);
    if (!fermo.aborted)
      await usaTerminale(pannello, profilo, this.sincronia, fuoco, fermo);
  }
}

function creaDivisione(direzione: Direzione): HTMLElement {
  const divisione = document.createElement("div");
  divisione.className = `divisione ${direzione}`;
  return divisione;
}

/** Dà alla prima parte di `divisione` la frazione `quota` dello spazio. */
function ripartisci(divisione: HTMLElement, quota: number): void {
  divisione.dataset.quota = String(quota);
  divisione.style.setProperty("--prima", `${quota * 100}fr`);
  divisione.style.setProperty("--seconda", `${(1 - quota) * 100}fr`);
}

/** Il bordo si trascina per ridimensionare; il doppio clic torna a metà. */
function creaBordo(divisione: HTMLElement, direzione: Direzione): HTMLElement {
  const bordo = document.createElement("div");
  bordo.className = "bordo";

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
    ripartisci(divisione, Math.min(Math.max(posizione / totale, minima), 1 - minima));
  };
  bordo.ondblclick = () => ripartisci(divisione, 0.5);
  return bordo;
}
