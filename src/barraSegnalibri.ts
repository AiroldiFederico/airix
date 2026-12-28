import { mostraMenu, type Voce } from "./menu";
import { rinominaInLinea } from "./rinomina";
import { esporta, importa } from "./scambio";
import {
  SEPARATORE,
  aggiungiGruppo,
  chiediSegnalibro,
  compagni,
  dentro,
  eliminaGruppo,
  eliminaSegnalibro,
  gruppi,
  nomeGruppo,
  ordinaGruppo,
  ordinaSegnalibro,
  osservaSegnalibri,
  padreDi,
  rinominaGruppo,
  salvaSegnalibro,
  segnoDi,
  sottogruppi,
  spostaGruppo,
  spostaSegnalibro,
  tutti,
  type Segnalibro,
} from "./segnalibri";
import { etichetta as traduci, osservaLingua, t } from "./lingua";

export interface Azioni {
  /** Usa il segnalibro nel pannello attivo; `esegui` falso lo scrive soltanto. */
  usa(segnalibro: Segnalibro, esegui: boolean): void;
  /** La cartella del pannello attivo, da proporre per un segnalibro nuovo. */
  cartella(): string | undefined;
  /** Ridà la tastiera al terminale. */
  torna(): void;
}

const CHIAVE_CHIUSI = "airix.gruppiChiusi";
/** Il tempo per distinguere un clic da un doppio clic. */
const DOPPIO_CLIC = 250;
const TIPO_SEGNALIBRO = "application/x-airix-segnalibro";
const TIPO_GRUPPO = "application/x-airix-gruppo";

/**
 * I segnalibri nella barra laterale, in un albero di gruppi richiudibili, anche
 * uno dentro l'altro: clic per usarli, doppio clic per rinominarli, clic destro
 * per le altre azioni, trascinamento per spostare segnalibri e gruppi.
 */
export class BarraSegnalibri {
  readonly elemento = document.createElement("section");
  private readonly elenco = document.createElement("div");
  /** I percorsi dei gruppi chiusi. */
  private chiusi = new Set<string>(leggiChiusi());

  constructor(private readonly azioni: Azioni) {
    this.elemento.className = "segnalibri-barra";
    const intestazione = document.createElement("header");
    const titolo = document.createElement("span");
    traduci(titolo, { testo: "Segnalibri" });
    const piu = document.createElement("button");
    piu.className = "piu";
    piu.textContent = "+";
    traduci(piu, { title: "Nuovo segnalibro o gruppo, importa, esporta" });
    piu.onmousedown = (evento) => evento.preventDefault();
    piu.onclick = (evento) =>
      mostraMenu(evento.clientX, evento.clientY, [
        { nome: t("Nuovo segnalibro"), attiva: true, azione: () => this.nuovo() },
        { nome: t("Nuovo gruppo"), attiva: true, azione: () => this.nuovoGruppo() },
        null,
        { nome: t("Importa…"), attiva: true, azione: importa },
        {
          nome: t("Esporta…"),
          attiva: tutti().length > 0 || gruppi().length > 0,
          azione: () => void esporta().finally(() => this.azioni.torna()),
        },
      ]);
    intestazione.append(titolo, piu);
    this.elenco.className = "elenco-segnalibri";
    this.elemento.append(intestazione, this.elenco);
    osservaSegnalibri(() => this.mostra());
    osservaLingua(() => this.mostra());
    this.mostra();
  }

  private mostra(): void {
    const segnalibri = tutti();
    const parti: HTMLElement[] = [];
    // Quelli senza gruppo stanno in cima, e lì si trascina per toglierli da un
    // gruppo, o per riportare un gruppo al primo livello.
    const sciolti = document.createElement("div");
    sciolti.className = "voci sciolti";
    sciolti.dataset.vuoto = t("Lascia qui per portarlo fuori dai gruppi");
    sciolti.append(...segnalibri.filter((s) => !s.gruppo).map((s) => this.voce(s)));
    this.bersaglio(sciolti, undefined);
    parti.push(sciolti);
    parti.push(...sottogruppi().map((percorso) => this.gruppo(percorso, segnalibri)));

    if (segnalibri.length === 0 && gruppi().length === 0) {
      const vuoto = document.createElement("p");
      vuoto.className = "vuoto";
      vuoto.textContent = t("Nessun segnalibro: + per aggiungerne uno.");
      parti.push(vuoto);
    }
    this.elenco.replaceChildren(...parti);
  }

  /** Un gruppo: la testa e, sotto, i suoi sottogruppi e poi i suoi segnalibri. */
  private gruppo(percorso: string, segnalibri: Segnalibro[]): HTMLElement {
    const gruppo = document.createElement("div");
    gruppo.className = "gruppo";
    const chiuso = this.chiusi.has(percorso);
    const testa = document.createElement("div");
    testa.className = "testa-gruppo";
    testa.tabIndex = -1;
    testa.draggable = true;
    testa.title = percorso.replaceAll(SEPARATORE, " › ");
    const freccia = document.createElement("span");
    freccia.className = "freccia";
    freccia.textContent = chiuso ? "▸" : "▾";
    const etichetta = document.createElement("span");
    etichetta.className = "nome";
    etichetta.textContent = nomeGruppo(percorso);
    // Il numero conta anche i segnalibri dei sottogruppi.
    const conta = document.createElement("small");
    conta.textContent = String(
      segnalibri.filter((s) => s.gruppo && dentro(s.gruppo, percorso)).length,
    );
    testa.append(freccia, etichetta, conta);

    const rinomina = () =>
      rinominaInLinea(
        etichetta,
        nomeGruppo(percorso),
        (nome) => this.rinominaChiusi(percorso, rinominaGruppo(percorso, nome)),
        () => this.azioni.torna(),
      );
    // Il clic aspetta un attimo: se diventa un doppio clic, si rinomina.
    let attesa: number | undefined;
    testa.onclick = (evento) => {
      if ((evento.target as Element).matches("input")) return;
      clearTimeout(attesa);
      attesa = setTimeout(() => {
        this.alterna(percorso);
        this.azioni.torna();
      }, DOPPIO_CLIC);
    };
    testa.ondblclick = () => {
      clearTimeout(attesa);
      rinomina();
    };
    testa.oncontextmenu = (evento) => {
      evento.preventDefault();
      evento.stopPropagation();
      mostraMenu(evento.clientX, evento.clientY, [
        {
          nome: t("Nuovo segnalibro nel gruppo"),
          attiva: true,
          azione: () => this.nuovo(percorso),
        },
        { nome: t("Nuovo sottogruppo"), attiva: true, azione: () => this.nuovoGruppo(percorso) },
        null,
        { nome: t("Rinomina gruppo"), attiva: true, azione: rinomina },
        {
          nome: t("Sposta in…"),
          attiva: true,
          azione: () => this.spostaGruppoIn(percorso, evento.clientX, evento.clientY),
        },
        ...vociOrdine(sottogruppi(padreDi(percorso)), percorso, (passo) =>
          ordinaGruppo(percorso, passo),
        ),
        null,
        {
          nome: t("Elimina gruppo (il contenuto resta)"),
          attiva: true,
          azione: () => this.elimina(percorso),
        },
      ]);
    };
    testa.ondragstart = (evento) => {
      evento.dataTransfer?.setData(TIPO_GRUPPO, percorso);
      evento.dataTransfer!.effectAllowed = "move";
      this.inizia(gruppo);
    };
    testa.ondragend = () => {
      gruppo.classList.remove("trascinato");
      this.elemento.classList.remove("trascinando");
    };
    this.bersaglio(testa, percorso);

    const voci = document.createElement("div");
    voci.className = "voci";
    voci.hidden = chiuso;
    voci.append(
      ...sottogruppi(percorso).map((figlio) => this.gruppo(figlio, segnalibri)),
      ...segnalibri.filter((s) => s.gruppo === percorso).map((s) => this.voce(s)),
    );
    this.bersaglio(voci, percorso);
    gruppo.append(testa, voci);
    return gruppo;
  }

  private voce(segnalibro: Segnalibro): HTMLElement {
    const voce = document.createElement("div");
    voce.className = "voce-segnalibro";
    voce.draggable = true;
    voce.title = segnalibro.valore;
    const segno = document.createElement("span");
    segno.className = "segno";
    segno.textContent = segnoDi(segnalibro.tipo);
    const nome = document.createElement("span");
    nome.className = "nome";
    nome.textContent = segnalibro.nome;
    voce.append(segno, nome);

    const rinomina = () =>
      rinominaInLinea(
        nome,
        segnalibro.nome,
        (nuovo) => {
          if (!tutti().some((s) => s.nome === nuovo))
            salvaSegnalibro({ ...segnalibro, nome: nuovo }, segnalibro.nome);
        },
        () => this.azioni.torna(),
      );
    // Il clic aspetta un attimo: se diventa un doppio clic, si rinomina.
    // Niente preventDefault sul mousedown: impedirebbe il trascinamento. Il
    // fuoco torna al terminale quando si usa il segnalibro.
    let attesa: number | undefined;
    voce.onclick = (evento) => {
      if ((evento.target as Element).matches("input")) return;
      clearTimeout(attesa);
      const esegui = !evento.shiftKey;
      attesa = setTimeout(() => this.azioni.usa(segnalibro, esegui), DOPPIO_CLIC);
    };
    voce.ondblclick = () => {
      clearTimeout(attesa);
      rinomina();
    };
    voce.oncontextmenu = (evento) => {
      evento.preventDefault();
      evento.stopPropagation();
      mostraMenu(evento.clientX, evento.clientY, [
        { nome: t("Usa"), attiva: true, azione: () => this.azioni.usa(segnalibro, true) },
        {
          nome: t("Scrivi senza eseguire"),
          attiva: true,
          azione: () => this.azioni.usa(segnalibro, false),
        },
        null,
        { nome: t("Rinomina"), attiva: true, azione: rinomina },
        { nome: t("Modifica…"), attiva: true, azione: () => this.modifica(segnalibro) },
        {
          nome: t("Sposta in…"),
          attiva: true,
          azione: () => this.sposta(segnalibro, evento.clientX, evento.clientY),
        },
        ...vociOrdine(
          compagni(segnalibro).map(({ nome }) => nome),
          segnalibro.nome,
          (passo) => ordinaSegnalibro(segnalibro.nome, passo),
        ),
        null,
        {
          nome: t("Elimina"),
          attiva: true,
          azione: () => eliminaSegnalibro(segnalibro.nome),
        },
      ]);
    };
    voce.ondragstart = (evento) => {
      evento.stopPropagation();
      evento.dataTransfer?.setData(TIPO_SEGNALIBRO, segnalibro.nome);
      evento.dataTransfer!.effectAllowed = "move";
      this.inizia(voce);
    };
    voce.ondragend = () => {
      voce.classList.remove("trascinato");
      this.elemento.classList.remove("trascinando");
    };
    // Lasciato sopra un altro segnalibro, si mette prima di lui.
    this.bersaglio(voce, segnalibro.gruppo, segnalibro.nome);
    return voce;
  }

  /**
   * Segna `elemento` come trascinato e apre la zona in cima. Un attimo dopo:
   * se le voci si spostano mentre il trascinamento comincia, il WebView lo annulla.
   */
  private inizia(elemento: HTMLElement): void {
    setTimeout(() => {
      elemento.classList.add("trascinato");
      this.elemento.classList.add("trascinando");
    });
  }

  /**
   * Dove si può lasciare un segnalibro o un gruppo trascinato: finisce in
   * `gruppo` (al primo livello senza), un segnalibro prima di `prima`.
   */
  private bersaglio(elemento: HTMLElement, gruppo?: string, prima?: string): void {
    const accetta = (evento: DragEvent) =>
      [TIPO_SEGNALIBRO, TIPO_GRUPPO].some((tipo) => evento.dataTransfer?.types.includes(tipo));
    elemento.addEventListener("dragover", (evento) => {
      if (!accetta(evento)) return;
      evento.preventDefault();
      evento.stopPropagation();
      elemento.classList.add("sopra");
    });
    elemento.addEventListener("dragleave", () => elemento.classList.remove("sopra"));
    elemento.addEventListener("drop", (evento) => {
      elemento.classList.remove("sopra");
      const segnalibro = evento.dataTransfer?.getData(TIPO_SEGNALIBRO);
      const trascinato = evento.dataTransfer?.getData(TIPO_GRUPPO);
      if (!segnalibro && !trascinato) return;
      evento.preventDefault();
      evento.stopPropagation();
      this.elemento.classList.remove("trascinando");
      if (gruppo) this.apri(gruppo);
      if (segnalibro) spostaSegnalibro(segnalibro, gruppo, prima);
      else if (trascinato) this.rinominaChiusi(trascinato, spostaGruppo(trascinato, gruppo));
    });
  }

  private alterna(gruppo: string): void {
    if (!this.chiusi.delete(gruppo)) this.chiusi.add(gruppo);
    this.salvaChiusi();
    this.mostra();
  }

  /** Apre `gruppo` e i gruppi che lo contengono. */
  private apri(gruppo: string): void {
    let cambiato = false;
    for (let percorso: string | undefined = gruppo; percorso; percorso = padreDi(percorso))
      cambiato = this.chiusi.delete(percorso) || cambiato;
    if (cambiato) {
      this.salvaChiusi();
      this.mostra();
    }
  }

  /** Dopo un cambio di percorso, i gruppi chiusi restano chiusi. */
  private rinominaChiusi(vecchio: string, nuovo: string | undefined): void {
    if (!nuovo) return;
    this.chiusi = new Set(
      [...this.chiusi].map((percorso) =>
        dentro(percorso, vecchio) ? nuovo + percorso.slice(vecchio.length) : percorso,
      ),
    );
    this.salvaChiusi();
    this.mostra();
  }

  /** Elimina il gruppo; i sottogruppi chiusi, saliti di un livello, restano chiusi. */
  private elimina(percorso: string): void {
    const padre = padreDi(percorso);
    eliminaGruppo(percorso);
    this.chiusi = new Set(
      [...this.chiusi]
        .filter((chiuso) => chiuso !== percorso)
        .map((chiuso) =>
          dentro(chiuso, percorso)
            ? [padre, chiuso.slice(percorso.length + 1)].filter(Boolean).join(SEPARATORE)
            : chiuso,
        ),
    );
    this.salvaChiusi();
    this.mostra();
  }

  private salvaChiusi(): void {
    localStorage.setItem(CHIAVE_CHIUSI, JSON.stringify([...this.chiusi]));
  }

  private async nuovo(gruppo?: string): Promise<void> {
    const segnalibro = await chiediSegnalibro({ cartella: this.azioni.cartella(), gruppo });
    if (segnalibro) {
      if (segnalibro.gruppo) this.apri(segnalibro.gruppo);
      salvaSegnalibro(segnalibro);
    }
    this.azioni.torna();
  }

  /** Un gruppo nuovo, dentro `padre` o al primo livello, da rinominare subito. */
  private nuovoGruppo(padre?: string): void {
    const percorsoDi = (nome: string) => (padre ? `${padre}${SEPARATORE}${nome}` : nome);
    let nome = t("Nuovo gruppo");
    for (let numero = 2; gruppi().includes(percorsoDi(nome)); numero++)
      nome = `${t("Nuovo gruppo")} ${numero}`;
    const percorso = percorsoDi(nome);
    if (padre) this.apri(padre);
    aggiungiGruppo(percorso);
    const etichetta = [...this.elenco.querySelectorAll<HTMLElement>(".testa-gruppo")]
      .find((testa) => testa.title === percorso.replaceAll(SEPARATORE, " › "))
      ?.querySelector<HTMLElement>(".nome");
    if (etichetta)
      rinominaInLinea(
        etichetta,
        nome,
        (nuovo) => this.rinominaChiusi(percorso, rinominaGruppo(percorso, nuovo)),
        () => this.azioni.torna(),
      );
  }

  private async modifica(segnalibro: Segnalibro): Promise<void> {
    const nuovo = await chiediSegnalibro({ iniziale: segnalibro });
    if (nuovo) salvaSegnalibro(nuovo, segnalibro.nome);
    this.azioni.torna();
  }

  /** Le voci di un menu con tutti i gruppi, rientrati secondo il livello. */
  private vociGruppi(attuale: string | undefined, scegli: (gruppo?: string) => void, escluso?: string) {
    return [
      {
        nome: `${attuale ? "\u2003" : "✓ "}${t("Fuori dai gruppi")}`,
        attiva: true,
        azione: () => scegli(undefined),
      },
      ...gruppi()
        .filter((percorso) => !escluso || !dentro(percorso, escluso))
        .map((percorso) => ({
          nome: `${attuale === percorso ? "✓ " : "\u2003"}${"\u2003".repeat(
            percorso.split(SEPARATORE).length - 1,
          )}${nomeGruppo(percorso)}`,
          attiva: true,
          azione: () => scegli(percorso),
        })),
    ];
  }

  private sposta(segnalibro: Segnalibro, x: number, y: number): void {
    mostraMenu(
      x,
      y,
      this.vociGruppi(segnalibro.gruppo, (gruppo) => {
        if (gruppo) this.apri(gruppo);
        spostaSegnalibro(segnalibro.nome, gruppo);
      }),
    );
  }

  /** Un gruppo si sposta in un altro, ma non in sé stesso o nei suoi sottogruppi. */
  private spostaGruppoIn(percorso: string, x: number, y: number): void {
    mostraMenu(
      x,
      y,
      this.vociGruppi(
        padreDi(percorso),
        (padre) => {
          if (padre) this.apri(padre);
          this.rinominaChiusi(percorso, spostaGruppo(percorso, padre));
        },
        percorso,
      ),
    );
  }
}

/** "Sposta su" e "Sposta giù" per `voce`, spente se è già la prima o l'ultima. */
function vociOrdine(elenco: string[], voce: string, ordina: (passo: -1 | 1) => void): Voce[] {
  const posto = elenco.indexOf(voce);
  return [
    { nome: t("Sposta su"), attiva: posto > 0, azione: () => ordina(-1) },
    { nome: t("Sposta giù"), attiva: posto < elenco.length - 1, azione: () => ordina(1) },
  ];
}

function leggiChiusi(): string[] {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE_CHIUSI) ?? "[]");
  } catch {
    return [];
  }
}
