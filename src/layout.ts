import type { Direzione } from "./pannelli";
import type { Profilo } from "./profili";

/**
 * Come sono disposti i pannelli di una sessione: un pannello con la sua shell
 * (`null` se va scelta all'apertura) e la cartella in cui era, la guida, o una
 * divisione in due parti, la prima delle quali occupa la frazione `quota` dello
 * spazio.
 */
export type Disposizione =
  | { profilo: Profilo | null; cartella?: string }
  | { guida: true }
  | { direzione: Direzione; quota: number; parti: [Disposizione, Disposizione] };

const CHIAVE = "airix.layout";

const tutti = (): Record<string, Disposizione> =>
  JSON.parse(localStorage.getItem(CHIAVE) ?? "{}");

const scrivi = (layout: Record<string, Disposizione>) =>
  localStorage.setItem(CHIAVE, JSON.stringify(layout));

export const leggiLayout = (nome: string): Disposizione | undefined => tutti()[nome];

/** Salva `disposizione` come `nome`, sostituendo un layout con lo stesso nome. */
export function salvaLayout(nome: string, disposizione: Disposizione): void {
  scrivi({ ...tutti(), [nome]: disposizione });
}

function eliminaLayout(nome: string): void {
  const layout = tutti();
  delete layout[nome];
  scrivi(layout);
}

/** Chiede il nome con cui salvare un layout; `null` se si annulla. */
export function chiediNome(proposto: string): Promise<string | null> {
  return finestrella("Salva il layout della sessione", (finestra, fine) => {
    const campo = document.createElement("input");
    campo.type = "text";
    campo.value = proposto;
    campo.spellcheck = false;
    campo.setAttribute("aria-label", "Nome del layout");
    const nota = document.createElement("p");
    const aggiorna = () =>
      (nota.textContent =
        leggiLayout(campo.value.trim()) !== undefined
          ? "Invio sostituisce il layout con questo nome · Esc annulla"
          : "Invio salva · Esc annulla");
    campo.oninput = aggiorna;
    campo.onkeydown = (evento) => {
      if (evento.key !== "Enter" || !campo.value.trim()) return;
      evento.preventDefault();
      fine(campo.value.trim());
    };
    aggiorna();
    finestra.append(campo, nota);
    campo.focus();
    campo.select();
  });
}

/** Mostra i layout salvati e restituisce il nome di quello scelto, o `null`. */
export function scegliLayout(): Promise<string | null> {
  return finestrella("Apri un layout", (finestra, fine) => {
    const elenco = document.createElement("div");
    elenco.className = "elenco";
    const nota = document.createElement("p");
    finestra.append(elenco, nota);

    const mostra = (attivo = 0) => {
      const nomi = Object.keys(tutti()).sort((a, b) => a.localeCompare(b));
      nota.textContent = nomi.length
        ? "Invio apre · Canc elimina · Esc annulla"
        : "Nessun layout salvato: Ctrl+Shift+S salva quello della sessione.";
      const pulsanti = nomi.map((nome) => {
        const pulsante = document.createElement("button");
        pulsante.textContent = nome;
        pulsante.onclick = () => fine(nome);
        pulsante.onkeydown = (evento) => {
          if (evento.key !== "Delete") return;
          evento.preventDefault();
          eliminaLayout(nome);
          mostra(Math.min(nomi.indexOf(nome), nomi.length - 2));
        };
        return pulsante;
      });
      elenco.replaceChildren(...pulsanti);
      elenco.onkeydown = (evento) => {
        const passo = { ArrowDown: 1, ArrowUp: -1 }[evento.key];
        if (!passo) return;
        evento.preventDefault();
        const attuale = pulsanti.indexOf(document.activeElement as HTMLButtonElement);
        pulsanti.at((attuale + passo) % pulsanti.length)?.focus();
      };
      // Senza layout il fuoco resta alla finestrella, così Esc funziona.
      (pulsanti[Math.max(attivo, 0)] ?? finestra).focus();
    };
    mostra();
  });
}

let chiudiAperta: (() => void) | undefined;

/**
 * Una finestrella in alto al centro con `titolo` e il contenuto che `riempi`
 * aggiunge; si chiude con `fine(valore)`, con Esc o con un clic fuori (`null`).
 */
function finestrella<T>(
  titolo: string,
  riempi: (finestra: HTMLElement, fine: (valore: T | null) => void) => void,
): Promise<T | null> {
  chiudiAperta?.();
  return new Promise((risolvi) => {
    const finestra = document.createElement("div");
    finestra.className = "finestrella";
    finestra.role = "dialog";
    finestra.tabIndex = -1;
    const intestazione = document.createElement("h2");
    intestazione.textContent = titolo;
    finestra.append(intestazione);

    const fuori = (evento: Event) => {
      if (!finestra.contains(evento.target as Node)) fine(null);
    };
    function fine(valore: T | null) {
      finestra.remove();
      removeEventListener("pointerdown", fuori, true);
      chiudiAperta = undefined;
      risolvi(valore);
    }
    finestra.addEventListener("keydown", (evento) => {
      if (evento.key !== "Escape") return;
      evento.preventDefault();
      fine(null);
    });
    addEventListener("pointerdown", fuori, true);
    chiudiAperta = () => fine(null);

    document.body.append(finestra);
    riempi(finestra, fine);
  });
}
