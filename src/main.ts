import "@xterm/xterm/css/xterm.css";
import { controllaAllAvvio } from "./aggiornamenti";
import { aggiornaIcona, ascoltaIcona, daIcona } from "./icona";
import { ascoltaScorciatoie } from "./scorciatoie";
import { Sessioni } from "./sessioni";
import { fermaRilasci } from "./rilasci";

// Aperta da un segnalibro dell'icona, la finestra parte da quello.
const iniziali = await daIcona();
const sessioni = new Sessioni(document.querySelector<HTMLElement>("#app")!, iniziali);
ascoltaScorciatoie(sessioni);
fermaRilasci();

// Al primo avvio la guida si apre da sola, una volta.
const GUIDA_VISTA = "airix.guidaVista";
if (!localStorage.getItem(GUIDA_VISTA)) {
  localStorage.setItem(GUIDA_VISTA, "sì");
  sessioni.apriGuida();
}

aggiornaIcona();
ascoltaIcona(({ disposizione, nome }) => sessioni.nuova(disposizione, nome)).catch(console.error);
controllaAllAvvio();
