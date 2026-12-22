import { finestrella } from "./finestrella";

/**
 * Mostra `testo` grande e tenue sullo sfondo di `pannello`, per esempio
 * "PRODUZIONE"; con un testo vuoto lo toglie.
 */
export function mostraBadge(pannello: HTMLElement, testo: string): void {
  let badge = pannello.querySelector<HTMLElement>(":scope > .badge");
  if (!testo) return badge?.remove();
  if (!badge) {
    badge = document.createElement("div");
    badge.className = "badge";
    badge.setAttribute("aria-hidden", "true");
    pannello.append(badge);
  }
  badge.textContent = testo;
  // Il CSS rimpicciolisce le scritte larghe perché stiano nel pannello.
  badge.style.setProperty("--em", String(Math.max(larghezzaInEm(testo), 2)));
}

/** Spaziatura tra le lettere del badge, in em: uguale a style.css. */
const SPAZIATURA = 0.04;

let misuratore: CanvasRenderingContext2D | null | undefined;

/**
 * Quanto è larga la scritta del badge, in em. Si misura su un canvas, che non
 * deve essere visibile: va anche con il pannello di una sessione nascosta.
 */
function larghezzaInEm(testo: string): number {
  misuratore ??= document.createElement("canvas").getContext("2d");
  const lettere = [...testo].length;
  if (!misuratore) return lettere * 0.75;
  misuratore.font = '700 100px "Segoe UI", sans-serif';
  return misuratore.measureText(testo).width / 100 + lettere * SPAZIATURA;
}

/** Chiede il testo del badge; `null` se si annulla, vuoto per toglierlo. */
export function chiediBadge(attuale: string): Promise<string | null> {
  return finestrella("Badge del pannello", (finestra, fine) => {
    const campo = document.createElement("input");
    campo.type = "text";
    campo.value = attuale;
    campo.maxLength = 40;
    campo.spellcheck = false;
    campo.placeholder = "PRODUZIONE";
    campo.setAttribute("aria-label", "Testo del badge");
    const nota = document.createElement("p");
    nota.textContent = "Invio conferma · vuoto toglie il badge · Esc annulla";
    campo.onkeydown = (evento) => {
      if (evento.key !== "Enter") return;
      evento.preventDefault();
      fine(campo.value.trim());
    };
    finestra.append(campo, nota);
    campo.focus();
    campo.select();
  });
}
