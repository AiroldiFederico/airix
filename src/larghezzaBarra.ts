import { etichetta } from "./lingua";

const CHIAVE = "airix.larghezzaBarra";
const PREDEFINITA = 210;
const MINIMA = 140;
/** Ciò che resta sempre ai terminali, anche nella finestra più stretta. */
const RESTO = 200;

/**
 * Il bordo destro di `barra`: trascinandolo la si allarga o la si stringe, il
 * doppio clic torna alla larghezza predefinita. La scelta resta alle aperture
 * successive.
 */
export function creaBordoBarra(barra: HTMLElement): HTMLElement {
  const bordo = document.createElement("div");
  bordo.className = "bordo bordo-barra";
  etichetta(bordo, {
    title: "Trascina per allargare la barra; doppio clic per la larghezza predefinita",
  });

  let larghezza = Number(localStorage.getItem(CHIAVE)) || PREDEFINITA;
  const applica = (nuova: number) => {
    const massima = Math.max(innerWidth - RESTO, MINIMA);
    larghezza = Math.round(Math.min(Math.max(nuova, MINIMA), massima));
    barra.style.flexBasis = `${larghezza}px`;
  };
  const ricorda = () => localStorage.setItem(CHIAVE, String(larghezza));
  // Se la finestra è più stretta di quando si è scelto, ci pensa il CSS.
  barra.style.flexBasis = `${larghezza}px`;

  // Il fuoco resta al terminale.
  bordo.onmousedown = (evento) => evento.preventDefault();
  bordo.onpointerdown = (evento) => {
    if (evento.button === 0) bordo.setPointerCapture(evento.pointerId);
  };
  bordo.onpointermove = (evento) => {
    if (bordo.hasPointerCapture(evento.pointerId))
      applica(evento.clientX - barra.getBoundingClientRect().left);
  };
  bordo.onlostpointercapture = ricorda;
  bordo.ondblclick = () => {
    applica(PREDEFINITA);
    ricorda();
  };
  return bordo;
}
