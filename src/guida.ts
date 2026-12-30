import "./guide/guida.css";
import { mostraElenco } from "./guide/elenco";
import { crea, mostraScena, type Scena } from "./guide/scena";
import { scenaLayout } from "./guide/scenaLayout";
import { scenaPannelli } from "./guide/scenaPannelli";
import { scenaSegnalibri } from "./guide/scenaSegnalibri";
import { scenaSessioni } from "./guide/scenaSessioni";
import { scenaSincronia } from "./guide/scenaSincronia";
import { scenaTrigger } from "./guide/scenaTrigger";
import { etichetta, type Testo } from "./lingua";
import { osservaTema, schemaCorrente } from "./temi";

/** Una sezione della guida, scelta dalla colonna a sinistra. */
interface Sezione {
  nome: Testo;
  /** La riempie finché `fermo` non scatta; restituisce i suoi tasti, se ne ha. */
  mostra: (contenitore: HTMLElement, fermo: AbortSignal, uscite: Uscite) => Tasti;
}

interface Uscite {
  /** Chiude la guida. */
  chiudi: () => void;
  /** Ridà il fuoco alla colonna delle sezioni. */
  torna: () => void;
}

/** Cosa fanno nella sezione i tasti premuti dalla colonna. */
interface Tasti {
  /** `Invio` o `→`. */
  entra?: () => void;
  /** `Spazio`. */
  pausa?: () => void;
}

const animata = (nome: Testo, scena: () => Scena): Sezione => ({
  nome,
  mostra: (contenitore, fermo) => ({ pausa: mostraScena(contenitore, scena(), fermo) }),
});

const SEZIONI: Sezione[] = [
  animata("Pannelli", scenaPannelli),
  animata("Sessioni", scenaSessioni),
  animata("Layout salvati", scenaLayout),
  animata("Segnalibri", scenaSegnalibri),
  animata("Input sincronizzato", scenaSincronia),
  animata("Trigger", scenaTrigger),
  {
    nome: "Tutti i comandi",
    mostra: (contenitore, fermo, { chiudi, torna }) => {
      contenitore.classList.add("elenco-comandi");
      return { entra: mostraElenco(contenitore, fermo, chiudi, torna) };
    },
  },
];

/**
 * Mostra la guida in `contenitore`: le sezioni a sinistra, accanto quella
 * scelta. Finisce con `q` o `Esc`, o quando `fermo` scatta.
 */
export async function usaGuida(
  contenitore: HTMLElement,
  fuoco: boolean,
  fermo: AbortSignal,
): Promise<void> {
  let chiudi!: () => void;
  const chiusa = new Promise<void>((risolvi) => (chiudi = risolvi));
  fermo.addEventListener("abort", chiudi);

  const guida = crea("div", "guida");
  const colonna = crea("nav");
  const elenco = crea("div", "sezioni");
  elenco.setAttribute("role", "tablist");
  const aiuto = crea("p");
  etichetta(aiuto, { testo: "↑ ↓ cambia sezione · Esc chiude" });
  colonna.append(elenco, aiuto);
  guida.append(colonna);

  let scelta = 0;
  let sezione: AbortController | undefined;
  let tasti: Tasti = {};
  const torna = () => voci[scelta].focus();
  const voci = SEZIONI.map(({ nome }, indice) => {
    // Non un pulsante: `mettiAFuoco` deve trovare la voce scelta, non la prima.
    const voce = crea("div");
    voce.setAttribute("role", "tab");
    etichetta(voce, { testo: nome });
    voce.onclick = () => {
      scegli(indice);
      torna();
    };
    elenco.append(voce);
    return voce;
  });

  function scegli(indice: number): void {
    if (sezione && indice === scelta) return;
    scelta = indice;
    voci.forEach((voce, altro) => {
      voce.setAttribute("aria-selected", String(altro === indice));
      voce.tabIndex = altro === indice ? 0 : -1;
    });
    sezione?.abort();
    sezione = new AbortController();
    guida.querySelector(":scope > .sezione-guida")?.remove();
    const spazio = crea("div", "sezione-guida");
    spazio.setAttribute("role", "tabpanel");
    guida.append(spazio);
    tasti = SEZIONI[indice].mostra(spazio, sezione.signal, { chiudi, torna });
  }

  guida.addEventListener("keydown", (evento) => {
    // L'elenco dei comandi gestisce i tasti da sé.
    if ((evento.target as Element).matches("textarea")) return;
    if (evento.ctrlKey || evento.altKey || evento.metaKey) return;
    const { key } = evento;
    if (key === "Escape" || key === "q") chiudi();
    else if (key === "ArrowDown" || key === "ArrowUp") {
      const nuova = scelta + (key === "ArrowDown" ? 1 : -1);
      if (nuova >= 0 && nuova < SEZIONI.length) scegli(nuova);
      torna();
    } else if (!(evento.target as Element).matches("[role=tab]")) return;
    else if (key === "Enter" || key === "ArrowRight") tasti.entra?.();
    else if (key === " ") tasti.pausa?.();
    else return;
    evento.preventDefault();
  });

  // Le finestre disegnate nelle scene hanno i colori del terminale.
  const colora = () => {
    const { green, foreground } = schemaCorrente().terminale;
    guida.style.setProperty("--verde-terminale", green ?? foreground);
  };
  colora();
  const ignoraTema = osservaTema(colora);

  contenitore.append(guida);
  scegli(0);
  if (fuoco) torna();

  await chiusa;
  ignoraTema();
  sezione?.abort();
  guida.remove();
}
