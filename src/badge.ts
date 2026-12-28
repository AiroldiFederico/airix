import { finestrella } from "./finestrella";
import { t } from "./lingua";

/**
 * La pillola in alto a destra di `pannello`: il badge scelto, in evidenza, per
 * esempio "PRODUZIONE", e dove si trova la shell, come "Ubuntu" o
 * "root@server". Senza nessuno dei due la pillola sparisce.
 */
export function mostraBadge(pannello: HTMLElement, badge?: string, ambiente?: string): void {
  let pillola = pannello.querySelector<HTMLElement>(":scope > .pillola");
  if (!badge && !ambiente) return pillola?.remove();
  if (!pillola) {
    pillola = document.createElement("div");
    pillola.className = "pillola";
    pannello.append(pillola);
  }
  const parti: HTMLElement[] = [];
  if (badge) {
    const scelto = document.createElement("span");
    scelto.className = "badge";
    scelto.textContent = badge;
    parti.push(scelto);
  }
  if (ambiente) {
    const dove = document.createElement("span");
    dove.className = "dove";
    dove.textContent = ambiente;
    parti.push(dove);
  }
  pillola.replaceChildren(...parti);
  pillola.title = [badge, ambiente].filter(Boolean).join(" · ");
}

/** Chiede il testo del badge; `null` se si annulla, vuoto per toglierlo. */
export function chiediBadge(attuale: string): Promise<string | null> {
  return finestrella(t("Badge del pannello"), (finestra, fine) => {
    const campo = document.createElement("input");
    campo.type = "text";
    campo.value = attuale;
    campo.maxLength = 40;
    campo.spellcheck = false;
    campo.placeholder = t("PRODUZIONE");
    campo.setAttribute("aria-label", t("Testo del badge"));
    const nota = document.createElement("p");
    nota.textContent = t("Invio conferma · vuoto toglie il badge · Esc annulla");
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
