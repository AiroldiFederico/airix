import { mostraMenu } from "./menu";
import {
  aggiungiGruppo,
  chiediSegnalibro,
  eliminaGruppo,
  eliminaSegnalibro,
  gruppi,
  osservaSegnalibri,
  rinominaGruppo,
  salvaSegnalibro,
  segnoDi,
  spostaSegnalibro,
  tutti,
  type Segnalibro,
} from "./segnalibri";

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
const TIPO_TRASCINATO = "application/x-airix-segnalibro";

/**
 * I segnalibri nella barra laterale, divisi in gruppi richiudibili: clic per
 * usarli, doppio clic per rinominarli, clic destro per le altre azioni,
 * trascinamento per spostarli.
 */
export class BarraSegnalibri {
  readonly elemento = document.createElement("section");
  private readonly elenco = document.createElement("div");
  private chiusi = new Set<string>(leggiChiusi());

  constructor(private readonly azioni: Azioni) {
    this.elemento.className = "segnalibri-barra";
    const intestazione = document.createElement("header");
    const titolo = document.createElement("span");
    titolo.textContent = "Segnalibri";
    const piu = document.createElement("button");
    piu.className = "piu";
    piu.textContent = "+";
    piu.title = "Nuovo segnalibro o gruppo";
    piu.onmousedown = (evento) => evento.preventDefault();
    piu.onclick = (evento) =>
      mostraMenu(evento.clientX, evento.clientY, [
        { nome: "Nuovo segnalibro", attiva: true, azione: () => this.nuovo() },
        { nome: "Nuovo gruppo", attiva: true, azione: () => this.nuovoGruppo() },
      ]);
    intestazione.append(titolo, piu);
    this.elenco.className = "elenco-segnalibri";
    this.elemento.append(intestazione, this.elenco);
    osservaSegnalibri(() => this.mostra());
    this.mostra();
  }

  private mostra(): void {
    const segnalibri = tutti();
    const parti: HTMLElement[] = [];
    // Quelli senza gruppo stanno in cima, e lì si trascina per toglierli da un gruppo.
    const sciolti = document.createElement("div");
    sciolti.className = "voci sciolti";
    sciolti.dataset.vuoto = "Lascia qui per toglierlo dal gruppo";
    sciolti.append(...segnalibri.filter((s) => !s.gruppo).map((s) => this.voce(s)));
    this.bersaglio(sciolti, undefined);
    parti.push(sciolti);

    for (const nome of gruppi()) {
      const gruppo = document.createElement("div");
      gruppo.className = "gruppo";
      const chiuso = this.chiusi.has(nome);
      const testa = document.createElement("div");
      testa.className = "testa-gruppo";
      testa.tabIndex = -1;
      const freccia = document.createElement("span");
      freccia.className = "freccia";
      freccia.textContent = chiuso ? "▸" : "▾";
      const etichetta = document.createElement("span");
      etichetta.className = "nome";
      etichetta.textContent = nome;
      const conta = document.createElement("small");
      const membri = segnalibri.filter((s) => s.gruppo === nome);
      conta.textContent = String(membri.length);
      testa.append(freccia, etichetta, conta);
      testa.onmousedown = (evento) => evento.preventDefault();
      testa.onclick = () => this.alterna(nome);
      testa.ondblclick = () =>
        rinominaInLinea(etichetta, nome, (nuovo) => rinominaGruppo(nome, nuovo), () =>
          this.azioni.torna(),
        );
      testa.oncontextmenu = (evento) => {
        evento.preventDefault();
        mostraMenu(evento.clientX, evento.clientY, [
          {
            nome: "Nuovo segnalibro nel gruppo",
            attiva: true,
            azione: () => this.nuovo(nome),
          },
          {
            nome: "Rinomina gruppo",
            attiva: true,
            azione: () =>
              rinominaInLinea(etichetta, nome, (nuovo) => rinominaGruppo(nome, nuovo), () =>
                this.azioni.torna(),
              ),
          },
          null,
          {
            nome: "Elimina gruppo (i segnalibri restano)",
            attiva: true,
            azione: () => eliminaGruppo(nome),
          },
        ]);
      };
      this.bersaglio(testa, nome);
      const voci = document.createElement("div");
      voci.className = "voci";
      voci.hidden = chiuso;
      voci.append(...membri.map((s) => this.voce(s)));
      this.bersaglio(voci, nome);
      gruppo.append(testa, voci);
      parti.push(gruppo);
    }

    if (segnalibri.length === 0 && gruppi().length === 0) {
      const vuoto = document.createElement("p");
      vuoto.className = "vuoto";
      vuoto.textContent = "Nessun segnalibro: + per aggiungerne uno.";
      parti.push(vuoto);
    }
    this.elenco.replaceChildren(...parti);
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
        { nome: "Usa", attiva: true, azione: () => this.azioni.usa(segnalibro, true) },
        {
          nome: "Scrivi senza eseguire",
          attiva: true,
          azione: () => this.azioni.usa(segnalibro, false),
        },
        null,
        { nome: "Rinomina", attiva: true, azione: rinomina },
        { nome: "Modifica…", attiva: true, azione: () => this.modifica(segnalibro) },
        {
          nome: "Sposta in…",
          attiva: true,
          azione: () => this.sposta(segnalibro, evento.clientX, evento.clientY),
        },
        null,
        {
          nome: "Elimina",
          attiva: true,
          azione: () => eliminaSegnalibro(segnalibro.nome),
        },
      ]);
    };
    voce.ondragstart = (evento) => {
      evento.dataTransfer?.setData(TIPO_TRASCINATO, segnalibro.nome);
      evento.dataTransfer!.effectAllowed = "move";
      voce.classList.add("trascinato");
      this.elemento.classList.add("trascinando");
    };
    voce.ondragend = () => {
      voce.classList.remove("trascinato");
      this.elemento.classList.remove("trascinando");
    };
    // Lasciato sopra un altro segnalibro, si mette prima di lui.
    this.bersaglio(voce, segnalibro.gruppo, segnalibro.nome);
    return voce;
  }

  /** Dove si può lasciare un segnalibro trascinato. */
  private bersaglio(elemento: HTMLElement, gruppo?: string, prima?: string): void {
    elemento.addEventListener("dragover", (evento) => {
      if (!evento.dataTransfer?.types.includes(TIPO_TRASCINATO)) return;
      evento.preventDefault();
      evento.stopPropagation();
      elemento.classList.add("sopra");
    });
    elemento.addEventListener("dragleave", () => elemento.classList.remove("sopra"));
    elemento.addEventListener("drop", (evento) => {
      const nome = evento.dataTransfer?.getData(TIPO_TRASCINATO);
      elemento.classList.remove("sopra");
      if (!nome) return;
      evento.preventDefault();
      evento.stopPropagation();
      if (gruppo) this.apri(gruppo);
      this.elemento.classList.remove("trascinando");
      spostaSegnalibro(nome, gruppo, prima);
    });
  }

  private alterna(gruppo: string): void {
    if (!this.chiusi.delete(gruppo)) this.chiusi.add(gruppo);
    localStorage.setItem(CHIAVE_CHIUSI, JSON.stringify([...this.chiusi]));
    this.mostra();
  }

  private apri(gruppo: string): void {
    if (this.chiusi.has(gruppo)) this.alterna(gruppo);
  }

  private async nuovo(gruppo?: string): Promise<void> {
    const segnalibro = await chiediSegnalibro({ cartella: this.azioni.cartella(), gruppo });
    if (segnalibro) {
      if (segnalibro.gruppo) this.apri(segnalibro.gruppo);
      salvaSegnalibro(segnalibro);
    }
    this.azioni.torna();
  }

  private nuovoGruppo(): void {
    let nome = "Nuovo gruppo";
    for (let numero = 2; gruppi().includes(nome); numero++) nome = `Nuovo gruppo ${numero}`;
    aggiungiGruppo(nome);
    // Appena creato, si rinomina subito.
    const etichette = [...this.elenco.querySelectorAll<HTMLElement>(".testa-gruppo .nome")];
    const etichetta = etichette.find((elemento) => elemento.textContent === nome);
    if (etichetta)
      rinominaInLinea(etichetta, nome, (nuovo) => rinominaGruppo(nome, nuovo), () =>
        this.azioni.torna(),
      );
  }

  private async modifica(segnalibro: Segnalibro): Promise<void> {
    const nuovo = await chiediSegnalibro({ iniziale: segnalibro });
    if (nuovo) salvaSegnalibro(nuovo, segnalibro.nome);
    this.azioni.torna();
  }

  private sposta(segnalibro: Segnalibro, x: number, y: number): void {
    mostraMenu(x, y, [
      {
        nome: `${segnalibro.gruppo ? "" : "✓ "}Senza gruppo`,
        attiva: true,
        azione: () => spostaSegnalibro(segnalibro.nome),
      },
      ...gruppi().map((gruppo) => ({
        nome: `${segnalibro.gruppo === gruppo ? "✓ " : ""}${gruppo}`,
        attiva: true,
        azione: () => {
          this.apri(gruppo);
          spostaSegnalibro(segnalibro.nome, gruppo);
        },
      })),
    ]);
  }
}

function leggiChiusi(): string[] {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE_CHIUSI) ?? "[]");
  } catch {
    return [];
  }
}

/**
 * Trasforma `etichetta` in un campo per rinominare: Invio o un clic altrove
 * confermano, Esc annulla.
 */
function rinominaInLinea(
  etichetta: HTMLElement,
  attuale: string,
  conferma: (nuovo: string) => void,
  dopo: () => void,
): void {
  const campo = document.createElement("input");
  campo.type = "text";
  campo.className = "rinomina";
  campo.value = attuale;
  campo.spellcheck = false;
  let finito = false;
  const fine = (salva: boolean) => {
    if (finito) return;
    finito = true;
    const nuovo = campo.value.trim();
    campo.replaceWith(etichetta);
    if (salva && nuovo && nuovo !== attuale) conferma(nuovo);
    // Dopo il tasto, non durante: Invio arriverebbe anche al terminale.
    setTimeout(dopo);
  };
  campo.onkeydown = (evento) => {
    evento.stopPropagation();
    if (evento.key !== "Enter" && evento.key !== "Escape") return;
    evento.preventDefault();
    if (evento.key === "Enter") fine(true);
    else if (evento.key === "Escape") fine(false);
  };
  campo.onblur = () => fine(true);
  campo.onclick = (evento) => evento.stopPropagation();
  etichetta.replaceWith(campo);
  campo.focus();
  campo.select();
}
