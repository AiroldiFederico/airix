/**
 * Trasforma `etichetta` in un campo per rinominare: Invio o un clic altrove
 * confermano, Esc annulla. Un nome vuoto non cambia nulla, a meno di `vuoto`.
 */
export function rinominaInLinea(
  etichetta: HTMLElement,
  attuale: string,
  conferma: (nuovo: string) => void,
  dopo: () => void,
  vuoto = false,
): void {
  const campo = document.createElement("input");
  campo.type = "text";
  campo.className = "rinomina";
  campo.value = attuale;
  campo.spellcheck = false;
  let finito = false;
  const fine = (salva: boolean) => {
    if (finito) return;
    finito = true;
    const nuovo = campo.value.trim();
    campo.replaceWith(etichetta);
    if (salva && (nuovo || vuoto) && nuovo !== attuale) conferma(nuovo);
    // Dopo il tasto, non durante: Invio arriverebbe anche al terminale.
    setTimeout(dopo);
  };
  campo.onkeydown = (evento) => {
    evento.stopPropagation();
    if (evento.key !== "Enter" && evento.key !== "Escape") return;
    evento.preventDefault();
    if (evento.key === "Enter") fine(true);
    else if (evento.key === "Escape") fine(false);
  };
  campo.onblur = () => fine(true);
  campo.onclick = (evento) => evento.stopPropagation();
  etichetta.replaceWith(campo);
  campo.focus();
  campo.select();
}
