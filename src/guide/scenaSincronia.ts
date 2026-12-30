import { creaFinestra, creaTesto, prompt, scrivi, uscita, type Area } from "./finestra";
import { crea, type Scena } from "./scena";

const AREE: Area[] = [
  [0, 0, 50, 100],
  [50, 0, 50, 50],
  [50, 50, 50, 50],
];
const DURATE = ["up 41 days", "up 12 days", "up 3 days"];

/** Tre server a cui scrivere insieme. */
export function scenaSincronia(): Scena {
  const finestra = creaFinestra();

  /**
   * I tre pannelli: `sincronizzati` dice quali lo sono, `fatti` quali hanno già
   * eseguito il primo comando. Restituisce i loro elementi.
   */
  const mostra = (sincronizzati: boolean[], fatti = false) => {
    finestra.pulisci();
    const [scheda] = finestra.schede(["server"]);
    scheda.classList.toggle("sincronizzata", sincronizzati.includes(true));
    return finestra.pannelli(
      AREE.map((area, indice) => {
        const luogo = `dev@web-${indice + 1}:~$`;
        const prima = fatti ? [prompt(luogo, "uptime -p"), uscita(DURATE[indice])] : [];
        return {
          area,
          attivo: indice === 0,
          sincronizzato: sincronizzati[indice],
          righe: [...prima, prompt(luogo, "", true)],
        };
      }),
    );
  };
  /** Dove si scrive in ogni pannello: l'ultima riga. */
  const righe = (pannelli: HTMLElement[]) =>
    pannelli.map((pannello) => [...pannello.querySelectorAll(".comando-finto")].at(-1)!);

  const NESSUNO = [false, false, false];
  const TUTTI = [true, true, true];
  const DUE = [true, true, false];
  let pannelli: HTMLElement[] = [];

  return {
    titolo: "Input sincronizzato",
    introduzione:
      "Scrivi una volta sola in più pannelli. Quelli sincronizzati hanno il bordo di un altro colore.",
    disegno: finestra.disegno,
    passi: [
      {
        tasti: ["Ctrl", "Alt", "S"],
        testo: "Sincronizza tutti i pannelli della sessione, o li stacca",
        prepara: () => mostra(NESSUNO),
        esegui: () => void mostra(TUTTI),
      },
      {
        gesto: "Scrivi",
        testo: "Ciò che scrivi in un pannello arriva a tutti quelli sincronizzati",
        prepara: () => (pannelli = mostra(TUTTI)),
        esegui: async (attesa) => {
          await scrivi(righe(pannelli), "uptime -p", attesa);
          await attesa(400);
          mostra(TUTTI, true);
        },
      },
      {
        gesto: "Clic destro",
        testo: "Sincronizza o stacca solo il pannello in cui fai clic",
        prepara: () => {
          mostra(TUTTI, true);
          finestra.mostraPuntatore(() => finestra.punta(60, 76));
        },
        esegui: async (attesa) => {
          await finestra.clic(attesa);
          const menu = crea("div", "menu-finto");
          menu.style.cssText = "left: 61%; top: 78%";
          const voce = creaTesto("div", "Sincronizza questo pannello");
          menu.append(voce);
          finestra.sopra(menu);
          await attesa(500);
          finestra.puntaSu(voce);
          await attesa(500);
          voce.classList.add("scelta");
          await finestra.clic(attesa);
          await attesa(200);
          mostra(DUE, true);
        },
      },
      {
        gesto: "Scrivi",
        testo: "I pannelli staccati restano indipendenti",
        prepara: () => (pannelli = mostra(DUE, true)),
        esegui: (attesa) => scrivi(righe(pannelli).slice(0, 2), "git pull", attesa),
      },
    ],
  };
}
