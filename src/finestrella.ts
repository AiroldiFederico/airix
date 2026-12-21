let chiudiAperta: (() => void) | undefined;

/**
 * Una finestrella in alto al centro con `titolo` e il contenuto che `riempi`
 * aggiunge; si chiude con `fine(valore)`, con Esc o con un clic fuori (`null`).
 */
export function finestrella<T>(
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
