import "@xterm/xterm/css/xterm.css";
import { controllaAllAvvio } from "./aggiornamenti";
import { ascoltaScorciatoie } from "./scorciatoie";
import { Sessioni } from "./sessioni";

const sessioni = new Sessioni(document.querySelector<HTMLElement>("#app")!);
ascoltaScorciatoie(sessioni);

// Al primo avvio la guida si apre da sola, una volta.
const GUIDA_VISTA = "airix.guidaVista";
if (!localStorage.getItem(GUIDA_VISTA)) {
  localStorage.setItem(GUIDA_VISTA, "sì");
  sessioni.apriGuida();
}

controllaAllAvvio();
