import { alternaPin } from "./pin";
import { mostraPreferenze, zoom } from "./preferenze";
import type { Sessioni } from "./sessioni";

const AZIONI: Record<string, (sessioni: Sessioni) => void> = {
  "Ctrl+Alt+KeyR": ({ pannelli }) => pannelli.dividi("riga"),
  "Ctrl+Alt+KeyD": ({ pannelli }) => pannelli.dividi("colonna"),
  "Ctrl+Shift+KeyW": ({ pannelli }) => void pannelli.chiediChiudi(),
  "Ctrl+Alt+KeyS": ({ pannelli }) => pannelli.sincronia.alternaTutte(),
  "Ctrl+Alt+KeyP": () => void alternaPin(),
  "Alt+ArrowLeft": ({ pannelli }) => pannelli.spostati(-1, 0),
  "Alt+ArrowRight": ({ pannelli }) => pannelli.spostati(1, 0),
  "Alt+ArrowUp": ({ pannelli }) => pannelli.spostati(0, -1),
  "Alt+ArrowDown": ({ pannelli }) => pannelli.spostati(0, 1),
  "Ctrl+Shift+KeyT": (sessioni) => sessioni.nuova(),
  "Ctrl+Shift+KeyS": (sessioni) => void sessioni.salvaLayout().catch(console.error),
  "Ctrl+Shift+KeyO": (sessioni) => void sessioni.apriLayout().catch(console.error),
  "Ctrl+PageUp": (sessioni) => sessioni.scorri(-1),
  "Ctrl+PageDown": (sessioni) => sessioni.scorri(1),
  F12: (sessioni) => sessioni.alternaBarra(),
  F1: (sessioni) => sessioni.apriGuida(),
  "Ctrl+Comma": (sessioni) =>
    void mostraPreferenze().finally(() => sessioni.pannelli.mettiAFuoco()),
  "Ctrl+Digit0": () => zoom(0),
  "Ctrl+NumpadAdd": () => zoom(1),
  "Ctrl+NumpadSubtract": () => zoom(-1),
  "Ctrl+Shift+KeyP": (sessioni) => void sessioni.apriPassword(),
  "Ctrl+Shift+KeyB": (sessioni) => void sessioni.apriSegnalibri().catch(console.error),
};

export function ascoltaScorciatoie(sessioni: Sessioni): void {
  // Il menu del WebView offre anche "Aggiorna", che chiuderebbe tutti i
  // terminali: al suo posto c'è quello dei pannelli.
  window.addEventListener("contextmenu", (evento) => evento.preventDefault());

  // Ctrl+rotella cambia la dimensione del testo, invece di ingrandire la pagina.
  window.addEventListener(
    "wheel",
    (evento) => {
      if (!evento.ctrlKey) return;
      evento.preventDefault();
      evento.stopPropagation();
      if (evento.deltaY) zoom(evento.deltaY < 0 ? 1 : -1);
    },
    { capture: true, passive: false },
  );

  // In cattura, così le scorciatoie non arrivano anche alla shell.
  window.addEventListener(
    "keydown",
    (evento) => {
      // Con AltGr si scrivono caratteri, anche se Windows lo vede come Ctrl+Alt.
      if (evento.getModifierState("AltGraph")) return;
      const azione = AZIONI[combinazione(evento)];
      if (!azione) {
        // Fuori dal terminale i tasti del WebView (F5, Ctrl+R, Ctrl+P...) non
        // servono, e alcuni ricaricherebbero la pagina chiudendo le shell.
        if (
          !terminale(evento) &&
          !modificaTesto(evento) &&
          (evento.ctrlKey || /^F\d+$/.test(evento.key))
        )
          evento.preventDefault();
        return;
      }
      evento.preventDefault();
      evento.stopPropagation();
      if (!evento.repeat) azione(sessioni);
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

/** Vero se il tasto è diretto a un terminale, che lo gestisce da sé. */
const terminale = (evento: KeyboardEvent) =>
  (evento.target as Element).matches?.(".xterm-helper-textarea") ?? false;

/** Tasti con cui si modifica il testo di un campo, come quello di ricerca. */
const TASTI_DI_MODIFICA = /^(Key[ACVXYZ]|Backspace|Delete|Arrow(Left|Right)|Home|End)$/;

/** Vero se il tasto modifica il testo di un campo, che lo gestisce da sé. */
const modificaTesto = (evento: KeyboardEvent) =>
  ((evento.target as Element).matches?.("input") ?? false) &&
  !evento.altKey &&
  TASTI_DI_MODIFICA.test(evento.code);
