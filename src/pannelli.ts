import { nomeCartella } from "./attivita";
import { chiediBadge, mostraBadge } from "./badge";
import { confermaChiusura, type Viva } from "./conferma";
import { connessione } from "./connessioni";
import { usaGuida } from "./guida";
import type { Disposizione } from "./layout";
import { osservaPreferenze, preferenze } from "./preferenze";
import {
  computer,
  daProporre,
  disponibile,
  elencaProfili,
  nomeProfilo,
  scegliProfilo,
  uguali,
  type Profilo,
} from "./profili";
import { Sincronia } from "./sincronia";
import { inCorso, inserimenti, scritture, usaTerminale } from "./terminale";
import { etichetta, t } from "./lingua";

export type Direzione = "riga" | "colonna";

/** Ciò che il menu del clic destro chiede di fare a un pannello. */
export type Azione = Direzione | "chiudi" | "badge";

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
  /** La cartella corrente di ogni pannello, quando la shell la comunica. */
  private readonly cartelle = new Map<HTMLElement, Cartella>();
  /** Il badge scelto per ogni pannello che ne ha uno. */
  private readonly badge = new Map<HTMLElement, string>();
  /** Per i pannelli su un'altra macchina, per esempio via ssh: `utente@macchina`. */
  private readonly remoti = new Map<HTMLElement, string>();
  /** Cosa sta eseguendo la shell di ogni pannello che non è al prompt. */
  private readonly attivita = new Map<HTMLElement, string>();
  /** Per i pannelli di un layout, il comando da eseguire appena c'è la shell. */
  private readonly iniziali = new Map<HTMLElement, string>();
  private readonly osservatori = new Set<() => void>();
  private readonly ignoraPreferenze: () => void;
  /** I pannelli che mostrano la guida invece di una shell. */
  private readonly guide = new Set<HTMLElement>();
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
    // Dal menu del clic destro: agisce sul pannello in cui si è cliccato.
    radice.addEventListener("airix:pannello", (evento) => {
      const pannello = (evento.target as Element).closest<HTMLElement>(".pannello");
      if (!pannello || !this.aperti.has(pannello)) return;
      const azione = (evento as CustomEvent<Azione>).detail;
      this.attivo = pannello;
      if (azione === "chiudi") void this.chiediChiudi(pannello);
      else if (azione === "badge") void this.cambiaBadge(pannello);
      else this.dividi(azione);
    });
    this.attivo = radice.querySelector<HTMLElement>(".pannello")!;
    // Il badge automatico si accende e si spegne dalle preferenze.
    this.ignoraPreferenze = osservaPreferenze(() => {
      for (const pannello of this.aperti.keys()) this.aggiornaBadge(pannello);
    });
  }

  /**
   * Dove si trova `pannello`: la macchina remota se è su un'altra, altrimenti
   * il nome della shell; niente per la guida o finché la shell non è scelta.
   */
  ambiente(pannello = this.attivo): string | undefined {
    const profilo = this.profili.get(pannello);
    if (this.guide.has(pannello) || !profilo) return undefined;
    return this.remoti.get(pannello) ?? nomeProfilo(profilo);
  }

  /**
   * Un titolo per il pannello attivo: ciò che sta eseguendo, altrimenti dove si
   * trova, cioè la macchina remota, il container o la cartella. Nella cartella
   * personale, il nome della shell.
   */
  titolo(): string | undefined {
    const pannello = this.attivo;
    const profilo = this.profili.get(pannello);
    if (this.guide.has(pannello) || !profilo) return undefined;
    const remoto = this.remoti.get(pannello);
    const attivita = this.attivita.get(pannello);
    // Dopo un `ssh server`, il nome del server dice più del comando.
    if (remoto) {
      const macchina = remoto.slice(remoto.indexOf("@") + 1);
      return attivita && !connessione(attivita) ? attivita : macchina;
    }
    if (attivita) return attivita;
    const cartella = profilo.tipo === "docker" ? undefined : this.cartelle.get(pannello);
    return (cartella && nomeCartella(cartella.percorso)) ?? nomeProfilo(profilo);
  }

  /** Vero se almeno un pannello ha una shell da amministratore. */
  get amministratore(): boolean {
    return [...this.profili.values()].some(({ tipo }) => tipo === "amministratore");
  }

  /** Avvisa quando cambia l'ambiente o il titolo del pannello attivo. */
  osservaAmbiente(osservatore: () => void): void {
    this.osservatori.add(osservatore);
  }

  /** Ridisegna il badge di `pannello` e, se è l'attivo, avvisa chi osserva. */
  private cambiato(pannello: HTMLElement): void {
    this.aggiornaBadge(pannello);
    if (pannello === this.attivo) for (const osservatore of this.osservatori) osservatore();
  }

  /** La pillola: il badge scelto e, se le preferenze lo vogliono, l'ambiente. */
  private aggiornaBadge(pannello: HTMLElement): void {
    const ambiente = preferenze().badgeAutomatico ? this.ambiente(pannello) : undefined;
    mostraBadge(pannello, this.badge.get(pannello), ambiente);
  }

  mettiAFuoco(pannello = this.attivo): void {
    pannello
      .querySelector<HTMLElement>(
        'textarea, [role="tab"][aria-selected="true"], button:not(.chiudi-pannello)',
      )
      ?.focus();
  }

  dividi(direzione: Direzione): void {
    const divisione = creaDivisione(direzione);
    this.attivo.replaceWith(divisione);
    // Il nuovo pannello prende il fuoco da solo quando mostra il suo contenuto,
    // e si apre nella cartella di quello attivo se ha la stessa shell.
    divisione.append(
      this.attivo,
      creaBordo(divisione, direzione),
      this.creaPannello(null, true, this.cartelle.get(this.attivo)),
    );
  }

  /** Le shell ancora vive, di tutti i pannelli o solo di quelli indicati. */
  vive(pannelli: Iterable<HTMLElement> = this.aperti.keys()): Viva[] {
    return [...pannelli].flatMap((pannello) => {
      const comando = inCorso.get(pannello);
      return comando ? { comando: comando() } : [];
    });
  }

  /** Chiude `pannello` su richiesta di chi usa Airix, che prima conferma. */
  async chiediChiudi(pannello = this.attivo): Promise<void> {
    if (await confermaChiusura(t("Chiudere il pannello?"), this.vive([pannello])))
      this.chiudi(pannello);
    else if (this.aperti.has(pannello)) this.mettiAFuoco(pannello);
  }

  /** Chiude `pannello` senza chiedere, per esempio perché la shell è finita. */
  private chiudi(pannello: HTMLElement): void {
    const fermo = this.aperti.get(pannello);
    if (!fermo) return;
    this.aperti.delete(pannello);
    this.profili.delete(pannello);
    this.cartelle.delete(pannello);
    this.badge.delete(pannello);
    this.remoti.delete(pannello);
    this.attivita.delete(pannello);
    this.guide.delete(pannello);
    this.iniziali.delete(pannello);
    fermo.abort();

    if (this.aperti.size === 0) {
      this.ignoraPreferenze();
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
    this.cambiato(this.attivo);
    this.mettiAFuoco();
  }

  /** Scrive nella shell del pannello attivo; falso se non ne ha una. */
  scriviNellAttivo(dati: string): boolean {
    const scrivi = scritture.get(this.attivo);
    scrivi?.(dati);
    return scrivi !== undefined;
  }

  /**
   * Come inserire una password salvata nella shell del pannello attivo; nulla
   * se non ha una shell. Vale per quel pannello, anche se poi cambia l'attivo.
   */
  inserimentoNellAttivo(): ((nome: string) => Promise<void>) | undefined {
    return inserimenti.get(this.attivo);
  }

  /** La cartella in cui si trova il pannello attivo, se la shell l'ha detta. */
  cartellaAttiva(): string | undefined {
    return this.cartelle.get(this.attivo)?.percorso;
  }

  /** Chiede il badge di `pannello` e lo mostra; poi il fuoco torna lì. */
  private async cambiaBadge(pannello: HTMLElement): Promise<void> {
    const testo = await chiediBadge(this.badge.get(pannello) ?? "");
    if (testo !== null && this.aperti.has(pannello)) this.impostaBadge(pannello, testo);
    this.mettiAFuoco(pannello);
  }

  private impostaBadge(pannello: HTMLElement, testo: string): void {
    if (testo) this.badge.set(pannello, testo);
    else this.badge.delete(pannello);
    this.aggiornaBadge(pannello);
  }

  /** Chiude tutti i pannelli, e con l'ultimo la sessione. */
  chiudiTutti(): void {
    for (const pannello of [...this.aperti.keys()]) this.chiudi(pannello);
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
    if (this.guide.has(parte)) return { guida: true };
    // Una shell da amministratore si apre solo chiedendola: il layout la fa scegliere.
    if (this.profili.get(parte)?.tipo === "amministratore")
      return { profilo: null, badge: this.badge.get(parte) };
    if (parte.matches(".pannello"))
      return {
        profilo: this.profili.get(parte) ?? null,
        cartella: this.cartelle.get(parte)?.percorso,
        badge: this.badge.get(parte),
        // Di ciò che è in esecuzione, solo le connessioni si rilanciano da sole.
        comando: connessione(inCorso.get(parte)?.() ?? "") ?? this.iniziali.get(parte),
      };
    const [prima, , seconda] = parte.children as unknown as HTMLElement[];
    return {
      direzione: parte.classList.contains("riga") ? "riga" : "colonna",
      quota: Number(parte.dataset.quota ?? 0.5),
      parti: [this.descrivi(prima), this.descrivi(seconda)],
    };
  }

  /** Crea i pannelli di `disposizione`; `fuoco` va al primo. */
  private costruisci(disposizione: Disposizione, fuoco: boolean): HTMLElement {
    if ("guida" in disposizione) return this.creaPannello(null, fuoco, undefined, true);
    if ("profilo" in disposizione) {
      const { profilo, cartella, badge, comando } = disposizione;
      const pannello = this.creaPannello(
        profilo,
        fuoco,
        profilo && cartella ? { profilo, percorso: cartella } : undefined,
      );
      if (badge) this.impostaBadge(pannello, badge);
      if (profilo && comando) this.iniziali.set(pannello, comando);
      return pannello;
    }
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

  /**
   * Senza `profilo` fa scegliere la shell; se è quella di `cartella`, la avvia
   * in quella cartella. Con `guida` mostra la guida invece di una shell.
   */
  private creaPannello(
    profilo: Profilo | null,
    fuoco: boolean,
    cartella?: Cartella,
    guida = false,
  ): HTMLElement {
    const pannello = document.createElement("div");
    pannello.className = "pannello";
    pannello.tabIndex = -1;
    pannello.addEventListener("focusin", (evento) => {
      const nuovo = this.attivo !== pannello;
      this.attivo = pannello;
      if (nuovo) this.cambiato(pannello);
      // Clic su una zona vuota: la tastiera va comunque al contenuto.
      if (evento.target === pannello) this.mettiAFuoco();
    });

    pannello.append(this.creaManiglia(pannello), this.creaChiudi(pannello));
    // La pillola copre l'angolo del testo: con il mouse vicino si fa da parte.
    pannello.addEventListener("mousemove", (evento) => {
      const pillola = pannello.querySelector<HTMLElement>(":scope > .pillola");
      if (!pillola) return;
      const area = pillola.getBoundingClientRect();
      const vicino = evento.clientX > area.left - 24 && evento.clientY < area.bottom + 24;
      pillola.classList.toggle("scostata", vicino);
    });
    pannello.addEventListener("mouseleave", () =>
      pannello.querySelector(":scope > .pillola")?.classList.remove("scostata"),
    );

    const fermo = new AbortController();
    this.aperti.set(pannello, fermo);
    if (guida) this.guide.add(pannello);
    const contenuto = guida
      ? usaGuida(pannello, fuoco, fermo.signal)
      : this.riempi(pannello, profilo, cartella, fuoco, fermo.signal);
    contenuto
      .catch(console.error)
      .finally(() => this.chiudi(pannello));
    return pannello;
  }

  /** Il pulsante in alto a destra che chiude `pannello`, come dal menu. */
  private creaChiudi(pannello: HTMLElement): HTMLElement {
    const chiudi = document.createElement("button");
    chiudi.className = "chiudi-pannello";
    chiudi.textContent = "\uE8BB";
    etichetta(chiudi, {
      title: "Chiudi pannello (Ctrl+Shift+W)",
      "aria-label": "Chiudi pannello",
    });
    chiudi.tabIndex = -1;
    // Il fuoco resta al terminale, e il clic non arriva ai suoi programmi.
    chiudi.onmousedown = (evento) => {
      evento.preventDefault();
      evento.stopPropagation();
    };
    chiudi.onclick = () => void this.chiediChiudi(pannello);
    return chiudi;
  }

  /**
   * La maniglia per trascinare `pannello` su un altro: vicino a un bordo ci va
   * accanto da quel lato, al centro si scambiano di posto.
   */
  private creaManiglia(pannello: HTMLElement): HTMLElement {
    const maniglia = document.createElement("div");
    maniglia.className = "maniglia";
    etichetta(maniglia, { title: "Trascina per spostare il pannello" });
    let anteprima: HTMLElement | undefined;
    let meta: { bersaglio: HTMLElement; zona: Zona } | undefined;

    const finisci = () => {
      anteprima?.remove();
      anteprima = meta = undefined;
      pannello.classList.remove("trascinato");
    };

    // Il fuoco resta al terminale.
    maniglia.onmousedown = (evento) => evento.preventDefault();
    maniglia.onpointerdown = (evento) => {
      if (evento.button !== 0) return;
      maniglia.setPointerCapture(evento.pointerId);
      pannello.classList.add("trascinato");
      anteprima = document.createElement("div");
      anteprima.className = "anteprima";
      anteprima.hidden = true;
      document.body.append(anteprima);
    };
    maniglia.onpointermove = (evento) => {
      if (!anteprima || !maniglia.hasPointerCapture(evento.pointerId)) return;
      const bersaglio = document
        .elementFromPoint(evento.clientX, evento.clientY)
        ?.closest<HTMLElement>(".pannello");
      if (!bersaglio || bersaglio === pannello || !this.aperti.has(bersaglio)) {
        anteprima.hidden = true;
        meta = undefined;
        return;
      }
      const area = bersaglio.getBoundingClientRect();
      const zona = zonaDi(
        (evento.clientX - area.x) / area.width,
        (evento.clientY - area.y) / area.height,
      );
      meta = { bersaglio, zona };
      const [x, y, larghezza, altezza] = {
        centro: [0, 0, 1, 1],
        sinistra: [0, 0, 0.5, 1],
        destra: [0.5, 0, 0.5, 1],
        sopra: [0, 0, 1, 0.5],
        sotto: [0, 0.5, 1, 0.5],
      }[zona];
      Object.assign(anteprima.style, {
        left: `${area.x + x * area.width}px`,
        top: `${area.y + y * area.height}px`,
        width: `${larghezza * area.width}px`,
        height: `${altezza * area.height}px`,
      });
      anteprima.hidden = false;
    };
    maniglia.onpointerup = () => {
      if (meta) this.sposta(pannello, meta.bersaglio, meta.zona);
      finisci();
    };
    maniglia.onpointercancel = finisci;
    return maniglia;
  }

  /** Mette `pannello` nella `zona` di `bersaglio`. */
  private sposta(pannello: HTMLElement, bersaglio: HTMLElement, zona: Zona): void {
    if (zona === "centro") {
      const segnaposto = document.createComment("");
      pannello.replaceWith(segnaposto);
      bersaglio.replaceWith(pannello);
      segnaposto.replaceWith(bersaglio);
    } else {
      // Toglie il pannello: la sua divisione lascia il posto all'altra parte.
      const vecchia = pannello.parentElement!;
      const vicino = [...vecchia.children].find(
        (parte) => parte !== pannello && !parte.matches(".bordo"),
      )!;
      vecchia.replaceWith(vicino);

      const direzione: Direzione =
        zona === "sinistra" || zona === "destra" ? "riga" : "colonna";
      const prima = zona === "sinistra" || zona === "sopra";
      const divisione = creaDivisione(direzione);
      bersaglio.replaceWith(divisione);
      divisione.append(
        prima ? pannello : bersaglio,
        creaBordo(divisione, direzione),
        prima ? bersaglio : pannello,
      );
    }
    // Spostare un elemento nel DOM gli toglie il fuoco: va ridato.
    this.attivo = pannello;
    this.mettiAFuoco();
  }

  /** Usa la shell finché non termina. */
  private async riempi(
    pannello: HTMLElement,
    preferito: Profilo | null,
    cartella: Cartella | undefined,
    fuoco: boolean,
    fermo: AbortSignal,
  ): Promise<void> {
    const profili = await elencaProfili();
    // Una distribuzione WSL salvata in un layout può non esserci più, un
    // container può essere fermo.
    const salvato = preferito && (await disponibile(preferito, profili)) ? preferito : null;
    const proposti = daProporre(profili, cartella?.profilo);
    // Se c'è solo PowerShell è inutile chiedere.
    const profilo =
      salvato ??
      (proposti.length > 1 ? await scegliProfilo(pannello, proposti, fuoco) : proposti[0]);
    this.profili.set(pannello, profilo);
    if (fermo.aborted) return;
    this.cambiato(pannello);
    const locale = await computer;
    // Un percorso di Windows non vale in WSL, e viceversa.
    // Con un'altra shell il comando potrebbe voler dire altro.
    const comando = salvato ? this.iniziali.get(pannello) : undefined;
    this.iniziali.delete(pannello);
    const stessaShell = cartella && uguali(cartella.profilo, profilo);
    await usaTerminale(pannello, {
      profilo,
      comando,
      cartella: stessaShell ? cartella.percorso : null,
      sincronia: this.sincronia,
      fuoco,
      fermo,
      allaCartella: (percorso) => {
        const prima = this.cartelle.get(pannello)?.percorso;
        this.cartelle.set(pannello, { profilo, percorso });
        if (percorso !== prima) this.cambiato(pannello);
      },
      allAttivita: (attivita) => {
        if (attivita) this.attivita.set(pannello, attivita);
        else this.attivita.delete(pannello);
        this.cambiato(pannello);
      },
      allaMacchina: (utente, macchina) => {
        // WSL ha di solito lo stesso nome di Windows: è ancora questo computer.
        // Un container si chiama con un id: conta il suo nome, già noto.
        const remoto =
          locale && profilo.tipo !== "docker" && macchina.toLowerCase() !== locale;
        const prima = this.remoti.get(pannello);
        if (remoto) this.remoti.set(pannello, `${utente}@${macchina}`);
        else this.remoti.delete(pannello);
        if (this.remoti.get(pannello) !== prima) this.cambiato(pannello);
      },
    });
  }
}

/** Una cartella e la shell in cui vale il suo percorso. */
interface Cartella {
  profilo: Profilo;
  percorso: string;
}

type Zona = "centro" | "sinistra" | "destra" | "sopra" | "sotto";

/** La zona di un pannello in cui cade il punto (`x`, `y`), in frazioni da 0 a 1. */
function zonaDi(x: number, y: number): Zona {
  const daiLati = Math.min(x, 1 - x);
  const daSopraOSotto = Math.min(y, 1 - y);
  if (daiLati > 0.25 && daSopraOSotto > 0.25) return "centro";
  if (daiLati < daSopraOSotto) return x < 0.5 ? "sinistra" : "destra";
  return y < 0.5 ? "sopra" : "sotto";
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
