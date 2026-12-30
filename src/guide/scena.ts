import { etichetta, type Testo } from "../lingua";
import { TESTI } from "../testi";

/** Aspetta dei millisecondi, che non scorrono in pausa o a guida nascosta. */
export type Attesa = (ms: number) => Promise<void>;

/** Un comando mostrato dalla scena: dei tasti da premere o un gesto del mouse. */
export interface Passo {
  tasti?: string[];
  gesto?: Testo;
  testo: Testo;
  /** Porta il disegno a come sta prima del comando, da qualunque altro passo. */
  prepara: () => void;
  /** Mostra l'effetto del comando. */
  esegui: (attesa: Attesa) => void | Promise<void>;
}

export interface Scena {
  titolo: Testo;
  introduzione: Testo;
  disegno: HTMLElement;
  passi: Passo[];
}

/** Quanto dura ogni momento di un passo. */
const PRIMA = 900;
const DOPO = 2100;

/** Un elemento con la sua classe, e il testo se non si traduce. */
export function crea<Nome extends keyof HTMLElementTagNameMap>(
  nome: Nome,
  classe = "",
  testo = "",
): HTMLElementTagNameMap[Nome] {
  const elemento = document.createElement(nome);
  elemento.className = classe;
  elemento.textContent = testo;
  return elemento;
}

/**
 * Mostra `scena` in `contenitore` finché `fermo` non scatta: i passi si
 * ripetono da soli, e un clic su uno riparte da lì. Se Windows ha le animazioni
 * spente, ogni passo mostra subito il suo effetto e si va avanti con i clic.
 * Restituisce come mettere in pausa e riprendere.
 */
export function mostraScena(
  contenitore: HTMLElement,
  scena: Scena,
  fermo: AbortSignal,
): () => void {
  const senzaAnimazioni = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let inPausa = false;
  let giro = new AbortController();
  fermo.addEventListener("abort", () => giro.abort());

  const titolo = crea("h2");
  etichetta(titolo, { testo: scena.titolo });
  const introduzione = crea("p", "introduzione");
  etichetta(introduzione, { testo: scena.introduzione });

  const comando = crea("div", "comando");
  const pausa = crea("button", "pausa");
  pausa.hidden = senzaAnimazioni;
  const palco = crea("div", "palco");
  // Il disegno si muove di continuo: a chi ascolta bastano i passi.
  scena.disegno.setAttribute("aria-hidden", "true");
  comando.setAttribute("aria-hidden", "true");
  const sotto = crea("div", "sotto");
  sotto.append(comando, pausa);
  palco.append(scena.disegno, sotto);

  const elenco = crea("ol", "passi");
  const pulsanti = scena.passi.map((passo, indice) => {
    const pulsante = crea("button");
    const testo = crea("span");
    etichetta(testo, { testo: passo.testo });
    pulsante.append(creaComando(passo), testo);
    pulsante.onclick = () => {
      metti(false);
      void suona(indice);
    };
    const voce = crea("li");
    voce.append(pulsante);
    elenco.append(voce);
    return pulsante;
  });

  const metti = (ferma: boolean) => {
    inPausa = ferma;
    // I segni di riproduzione e pausa di Segoe Fluent Icons.
    pausa.textContent = ferma ? "\uE768" : "\uE769";
    const nome: Testo = ferma ? "Riprendi l'animazione" : "Metti in pausa l'animazione";
    etichetta(pausa, { title: nome, "aria-label": nome });
  };
  const alterna = () => metti(!inPausa);
  pausa.onclick = alterna;
  metti(false);

  async function suona(da: number): Promise<void> {
    giro.abort();
    if (fermo.aborted) return;
    giro = new AbortController();
    const { signal } = giro;
    const attesa: Attesa = async (ms) => {
      for (let resto = senzaAnimazioni ? 0 : ms; resto > 0; ) {
        const tratto = Math.min(resto, 100);
        await new Promise((risolvi) => setTimeout(risolvi, tratto));
        signal.throwIfAborted();
        if (!inPausa && !document.hidden && palco.checkVisibility()) resto -= tratto;
      }
    };
    try {
      for (let indice = da; ; indice = (indice + 1) % scena.passi.length) {
        const passo = scena.passi[indice];
        pulsanti.forEach((pulsante, altro) => {
          if (altro === indice) pulsante.setAttribute("aria-current", "step");
          else pulsante.removeAttribute("aria-current");
        });
        comando.replaceChildren(creaComando(passo));
        comando.classList.remove("premuto");
        passo.prepara();
        await attesa(PRIMA);
        comando.classList.add("premuto");
        await attesa(200);
        await passo.esegui(attesa);
        await attesa(300);
        comando.classList.remove("premuto");
        if (senzaAnimazioni) return;
        await attesa(DOPO);
      }
    } catch (errore) {
      if (!signal.aborted) throw errore;
    }
  }

  const corpo = crea("div", "corpo-scena");
  corpo.append(palco, elenco);
  contenitore.append(titolo, introduzione, corpo);
  void suona(0);
  return alterna;
}

/** I tasti, ciascuno nel suo riquadro, o il nome del gesto. */
function creaComando({ tasti, gesto }: Passo): HTMLElement {
  const comando = crea("span", "tasti");
  for (const tasto of tasti ?? []) {
    const nome = crea("kbd", "", tasto);
    // Alcuni tasti, come PagSu, cambiano nome con la lingua.
    if (tasto in TESTI) etichetta(nome, { testo: tasto as Testo });
    comando.append(nome);
  }
  if (gesto) {
    const nome = crea("kbd", "gesto");
    etichetta(nome, { testo: gesto });
    comando.append(nome);
  }
  return comando;
}
