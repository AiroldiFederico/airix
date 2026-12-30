import { TRASCINAMENTO, TUTTA, colloca, creaFinestra, prompt, subito, uscita, type Area } from "./finestra";
import { crea, type Scena } from "./scena";

type Numero = 1 | 2 | 3;

/** Dove stanno i pannelli aperti, e quale è attivo. */
interface Stato {
  aree: Partial<Record<Numero, Area>>;
  attivo: Numero;
}

const UNO: Stato = { aree: { 1: TUTTA }, attivo: 1 };
const DUE: Stato = { aree: { 1: [0, 0, 50, 100], 2: [50, 0, 50, 100] }, attivo: 2 };
const TRE: Stato = {
  aree: { 1: [0, 0, 50, 100], 2: [50, 0, 50, 50], 3: [50, 50, 50, 50] },
  attivo: 3,
};
const PRIMO_ATTIVO: Stato = { ...TRE, attivo: 1 };
const ALLARGATO: Stato = {
  aree: { 1: [0, 0, 64, 100], 2: [64, 0, 36, 50], 3: [64, 50, 36, 50] },
  attivo: 1,
};
const SCAMBIATO: Stato = {
  aree: { 3: [0, 0, 64, 100], 2: [64, 0, 36, 50], 1: [64, 50, 36, 50] },
  attivo: 1,
};
const CHIUSO: Stato = { aree: { 3: [0, 0, 64, 100], 2: [64, 0, 36, 100] }, attivo: 2 };

/** Le righe finte di ogni pannello: il comando, poi ciò che ha scritto. */
const CONTENUTI: Record<Numero, [string, ...string[]]> = {
  1: ["npm run dev", "VITE ready in 312 ms", "http://localhost:5173/"],
  2: ["git status", "On branch main", "nothing to commit"],
  3: [""],
};

/** Una piccola finestra di Airix in cui i pannelli si dividono e si spostano. */
export function scenaPannelli(): Scena {
  const finestra = creaFinestra();
  const { area } = finestra;
  finestra.schede(["PowerShell"]);

  const pannelli = Object.fromEntries(
    Object.entries(CONTENUTI).map(([numero, [comando, ...righe]]) => {
      const pannello = crea("div", "pannello-finto assente");
      const testo = crea("div", "righe");
      testo.append(prompt("PS C:\\sito>", comando, !comando), ...righe.map(uscita));
      pannello.append(crea("span", "presa"), testo, crea("span", "numero", numero));
      area.append(pannello);
      return [numero, pannello];
    }),
  ) as unknown as Record<Numero, HTMLElement>;

  const anteprima = crea("div", "anteprima-finta");
  area.append(anteprima);

  const applica = ({ aree, attivo }: Stato, nascita?: Area) => {
    const soli = Object.keys(aree).length === 1;
    for (const numero of [1, 2, 3] as const) {
      const pannello = pannelli[numero];
      const nuova = aree[numero];
      if (nuova) {
        // Un pannello che si apre cresce dal bordo da cui nasce.
        if (pannello.classList.contains("assente"))
          subito(pannello, () => colloca(pannello, nascita ?? nuova));
        colloca(pannello, nuova);
      }
      pannello.classList.toggle("assente", !nuova);
      pannello.classList.toggle("attivo", numero === attivo && !soli);
    }
  };

  /** Torna a `stato`, senza resti di un trascinamento interrotto. */
  const prepara = (stato: Stato) => () => {
    finestra.pulisci();
    anteprima.classList.remove("visibile");
    for (const pannello of Object.values(pannelli)) pannello.classList.remove("preso");
    applica(stato);
  };

  /** Come `prepara`, con il puntatore pronto in (`x`, `y`). */
  const preparaMouse = (stato: Stato, x: number, y: number) => () => {
    prepara(stato)();
    finestra.mostraPuntatore(() => finestra.punta(x, y));
  };

  return {
    titolo: "Pannelli",
    introduzione:
      "Ogni sessione si divide in pannelli, ciascuno con la sua shell. Quello attivo ha il bordo colorato.",
    disegno: finestra.disegno,
    passi: [
      {
        tasti: ["Ctrl", "Alt", "R"],
        testo: "Divide a destra",
        prepara: prepara(UNO),
        esegui: () => applica(DUE, [100, 0, 0, 100]),
      },
      {
        tasti: ["Ctrl", "Alt", "D"],
        testo: "Divide in basso",
        prepara: prepara(DUE),
        esegui: () => applica(TRE, [50, 100, 50, 0]),
      },
      {
        tasti: ["Alt", "←"],
        testo: "Passa al pannello vicino, con le quattro frecce",
        prepara: prepara(TRE),
        esegui: () => applica(PRIMO_ATTIVO),
      },
      {
        gesto: "Trascina un bordo",
        testo: "Ridimensiona; il doppio clic torna a metà",
        prepara: preparaMouse(PRIMO_ATTIVO, 50, 70),
        esegui: async (attesa) => {
          finestra.trascina();
          finestra.punta(64, 70);
          applica(ALLARGATO);
          await attesa(TRASCINAMENTO);
          finestra.lascia();
        },
      },
      {
        gesto: "Trascina la maniglia",
        testo: "Sposta il pannello: al centro di un altro si scambiano, vicino a un lato ci va accanto",
        prepara: () => {
          preparaMouse(ALLARGATO, 32, 2)();
          pannelli[1].classList.add("preso");
        },
        esegui: async (attesa) => {
          finestra.trascina();
          finestra.punta(82, 75);
          await attesa(TRASCINAMENTO * 0.6);
          colloca(anteprima, ALLARGATO.aree[3]!);
          anteprima.classList.add("visibile");
          await attesa(TRASCINAMENTO * 0.4 + 400);
          prepara(SCAMBIATO)();
        },
      },
      {
        tasti: ["Ctrl", "Shift", "W"],
        testo: "Chiude il pannello, dopo una conferma",
        prepara: prepara(SCAMBIATO),
        esegui: () => applica(CHIUSO),
      },
    ],
  };
}
