import { etichetta, type Testo } from "../lingua";
import { crea, type Attesa } from "./scena";

/** Posizione e misure in percentuale dell'area: x, y, larghezza, altezza. */
export type Area = [number, number, number, number];

/** Un pannello disegnato: dove sta e le righe che mostra. */
export interface PannelloFinto {
  area: Area;
  righe: HTMLElement[];
  attivo?: boolean;
  sincronizzato?: boolean;
}

/** Quanto dura un trascinamento; è anche in guida.css. */
export const TRASCINAMENTO = 1100;

/** Lo spazio della barra del titolo finta, con la sua linea. */
const BARRA = 27;

export const TUTTA: Area = [0, 0, 100, 100];

export function colloca(elemento: HTMLElement, [x, y, larghezza, altezza]: Area): void {
  Object.assign(elemento.style, {
    left: `${x}%`,
    top: `${y}%`,
    width: `${larghezza}%`,
    height: `${altezza}%`,
  });
}

/** Cambia `elemento` senza animare lo spostamento. */
export function subito(elemento: HTMLElement, cambia: () => void): void {
  elemento.style.transition = "none";
  cambia();
  void elemento.offsetWidth;
  elemento.style.transition = "";
}

/** Un elemento con un testo dell'interfaccia, che segue la lingua. */
export function creaTesto(nome: "div" | "span" | "b", testo: Testo, classe = ""): HTMLElement {
  const elemento = crea(nome, classe);
  etichetta(elemento, { testo });
  return elemento;
}

/** Una riga con il prompt e il comando; `cursore` lo mette in fondo. */
export function prompt(luogo: string, comando = "", cursore = false): HTMLElement {
  const riga = crea("div");
  riga.append(crea("b", "", `${luogo} `), crea("span", "comando-finto", comando));
  if (cursore) riga.append(crea("span", "cursore"));
  return riga;
}

export const uscita = (testo: string): HTMLElement => crea("div", "uscita", testo);

/** Scrive `testo` un carattere alla volta in tutti gli `elementi`. */
export async function scrivi(
  elementi: Element[],
  testo: string,
  attesa: Attesa,
): Promise<void> {
  for (const carattere of testo) {
    for (const elemento of elementi) elemento.append(carattere);
    await attesa(80);
  }
}

/** Una finestrella di Airix, con il titolo e il contenuto. */
export function finestrellaFinta(titolo: Testo, ...contenuto: HTMLElement[]): HTMLElement {
  const finestrella = crea("div", "finestrella-finta");
  finestrella.append(creaTesto("b", titolo), ...contenuto);
  return finestrella;
}

/** L'elenco di una finestrella, con la voce `scelta` in evidenza. */
export function elencoFinto(voci: string[], scelta = 0): HTMLElement {
  const elenco = crea("div");
  elenco.append(
    ...voci.map((voce, indice) => crea("div", indice === scelta ? "voce scelta" : "voce", voce)),
  );
  return elenco;
}

/** Una piccola finestra di Airix da animare. */
export function creaFinestra() {
  const disegno = crea("div", "finestra-finta");
  const barra = crea("div", "barra-finta");
  const schede = crea("div", "schede-finte");
  barra.append(schede, crea("i", "", "\uE921\uE922\uE8BB"));
  const corpo = crea("div", "corpo-finto");
  const laterale = crea("div", "laterale-finta");
  const area = crea("div", "area-finta");
  corpo.append(laterale, area);
  const puntatore = crea("div", "puntatore");
  disegno.append(barra, corpo, puntatore);
  let sopra: HTMLElement | undefined;

  const finestra = {
    disegno,
    area,
    laterale,

    /** Le schede, con quella attiva; restituisce i loro elementi. */
    schede(nomi: string[], attiva = 0): HTMLElement[] {
      const elementi = nomi.map((nome, indice) =>
        crea("span", indice === attiva ? "attiva" : "", nome),
      );
      schede.replaceChildren(...elementi);
      return elementi;
    },

    /** Sostituisce i pannelli; restituisce i loro elementi. */
    pannelli(elenco: PannelloFinto[]): HTMLElement[] {
      const elementi = elenco.map(({ area: posto, righe, attivo, sincronizzato }) => {
        const pannello = crea("div", "pannello-finto");
        pannello.classList.toggle("attivo", !!attivo && elenco.length > 1);
        pannello.classList.toggle("sincronizzato", !!sincronizzato);
        const testo = crea("div", "righe");
        testo.append(...righe);
        pannello.append(testo);
        colloca(pannello, posto);
        return pannello;
      });
      area.replaceChildren(...elementi);
      return elementi;
    },

    /** Mette una finestrella o un menu sopra ai pannelli, o la toglie. */
    sopra(elemento?: HTMLElement): void {
      sopra?.remove();
      sopra = elemento;
      if (elemento) disegno.append(elemento);
    },

    /** Porta il puntatore in un punto dell'area, in percentuale. */
    punta(x: number, y: number): void {
      puntatore.style.left = `${x}%`;
      puntatore.style.top = `calc(${BARRA}px + (100% - ${BARRA}px) * ${y / 100})`;
    },

    /** Porta il puntatore su `elemento`. */
    puntaSu(elemento: HTMLElement): void {
      const { left, top, width, height } = elemento.getBoundingClientRect();
      const base = disegno.getBoundingClientRect();
      if (!base.width) return;
      const x = left + Math.min(width / 2, 60) - base.left;
      puntatore.style.left = `${(x / base.width) * 100}%`;
      puntatore.style.top = `${((top + height / 2 - base.top) / base.height) * 100}%`;
    },

    /** Fa comparire il puntatore già in posizione. */
    mostraPuntatore(posiziona: () => void): void {
      subito(puntatore, posiziona);
      puntatore.classList.add("visibile");
    },

    /** Trascina finché non si chiama `lascia`: tutto si muove con il mouse. */
    trascina(): void {
      disegno.classList.add("trascina");
    },

    lascia(): void {
      disegno.classList.remove("trascina");
    },

    /** Un clic nel punto in cui si trova il puntatore. */
    async clic(attesa: Attesa): Promise<void> {
      puntatore.classList.add("clic");
      await attesa(250);
      puntatore.classList.remove("clic");
    },

    /** Toglie puntatore, finestrelle e resti di un passo interrotto. */
    pulisci(): void {
      finestra.lascia();
      finestra.sopra();
      disegno.classList.remove("dietro");
      puntatore.classList.remove("visibile", "clic");
    },
  };
  return finestra;
}
