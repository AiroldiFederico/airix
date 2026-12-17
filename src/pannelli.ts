import { getCurrentWindow } from "@tauri-apps/api/window";
import { elencaProfili, scegliProfilo } from "./profili";
import { usaTerminale } from "./terminale";

// L'albero dei pannelli è il DOM stesso: una `.divisione` ha sempre due figli,
// ognuno un'altra divisione oppure un `.pannello`.

type Direzione = "riga" | "colonna";

const AZIONI: Record<string, () => void> = {
  "Ctrl+Alt+KeyR": () => dividi("riga"),
  "Ctrl+Alt+KeyD": () => dividi("colonna"),
  "Ctrl+Shift+KeyW": () => chiudi(attivo),
  "Alt+ArrowLeft": () => spostati(-1, 0),
  "Alt+ArrowRight": () => spostati(1, 0),
  "Alt+ArrowUp": () => spostati(0, -1),
  "Alt+ArrowDown": () => spostati(0, 1),
};

/** Per ogni pannello aperto, ciò che ne ferma il terminale. */
const aperti = new Map<HTMLElement, AbortController>();
let attivo: HTMLElement;

/** Riempie `radice` con un primo pannello e ascolta le scorciatoie. */
export function avviaPannelli(radice: HTMLElement): void {
  attivo = creaPannello();
  radice.append(attivo);

  // In cattura, così le scorciatoie non arrivano anche alla shell.
  window.addEventListener(
    "keydown",
    (evento) => {
      // Con AltGr si scrivono caratteri, anche se Windows lo vede come Ctrl+Alt.
      if (evento.getModifierState("AltGraph")) return;
      const azione = AZIONI[combinazione(evento)];
      if (!azione) return;
      evento.preventDefault();
      evento.stopPropagation();
      if (!evento.repeat) azione();
    },
    { capture: true },
  );
}

const combinazione = (evento: KeyboardEvent) =>
  [
    evento.ctrlKey && "Ctrl",
    evento.altKey && "Alt",
    evento.shiftKey && "Shift",
    evento.code,
  ]
    .filter(Boolean)
    .join("+");

function creaPannello(): HTMLElement {
  const pannello = document.createElement("div");
  pannello.className = "pannello";
  pannello.tabIndex = -1;
  pannello.addEventListener("focusin", (evento) => {
    attivo = pannello;
    // Clic su una zona vuota: la tastiera va comunque al contenuto.
    if (evento.target === pannello) mettiAFuoco(pannello);
  });

  const fermo = new AbortController();
  aperti.set(pannello, fermo);
  riempi(pannello, fermo.signal)
    .catch(console.error)
    .finally(() => chiudi(pannello));
  return pannello;
}

/** Fa scegliere la shell e la usa finché non termina. */
async function riempi(pannello: HTMLElement, fermo: AbortSignal): Promise<void> {
  const profili = await elencaProfili();
  // Senza WSL c'è solo PowerShell: inutile chiedere.
  const profilo =
    profili.length > 1 ? await scegliProfilo(pannello, profili) : profili[0];
  if (!fermo.aborted) await usaTerminale(pannello, profilo, fermo);
}

function mettiAFuoco(pannello: HTMLElement): void {
  pannello.querySelector<HTMLElement>("textarea, button")?.focus();
}

function dividi(direzione: Direzione): void {
  const divisione = document.createElement("div");
  divisione.className = `divisione ${direzione}`;
  attivo.replaceWith(divisione);
  // Il nuovo pannello prende il fuoco da solo quando mostra il suo contenuto.
  divisione.append(attivo, creaPannello());
}

function chiudi(pannello: HTMLElement): void {
  const fermo = aperti.get(pannello);
  if (!fermo) return;
  aperti.delete(pannello);
  fermo.abort();

  // Come in Tilix, chiudendo l'ultimo pannello si chiude la finestra.
  if (aperti.size === 0) {
    getCurrentWindow().close();
    return;
  }

  const divisione = pannello.parentElement!;
  pannello.remove();
  const vicino = divisione.firstElementChild as HTMLElement;
  // Spostare un elemento nel DOM gli toglie il fuoco: va sempre ridato.
  divisione.replaceWith(vicino);
  if (pannello === attivo) {
    attivo = vicino.matches(".pannello")
      ? vicino
      : vicino.querySelector<HTMLElement>(".pannello")!;
  }
  mettiAFuoco(attivo);
}

/** Passa al pannello che sta oltre il bordo di quello attivo. */
function spostati(x: number, y: number): void {
  const bordo = attivo.getBoundingClientRect();
  const oltre = 10;
  const puntoX = bordo.x + bordo.width / 2 + x * (bordo.width / 2 + oltre);
  const puntoY = bordo.y + bordo.height / 2 + y * (bordo.height / 2 + oltre);
  // Il centro può cadere sulla linea tra due pannelli: si prova anche accanto.
  for (const scarto of [0, -oltre]) {
    const vicino = document
      .elementFromPoint(puntoX + (x ? 0 : scarto), puntoY + (y ? 0 : scarto))
      ?.closest<HTMLElement>(".pannello");
    if (vicino) return mettiAFuoco(vicino);
  }
}
