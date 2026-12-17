import type { Sessioni } from "./sessioni";

const AZIONI: Record<string, (sessioni: Sessioni) => void> = {
  "Ctrl+Alt+KeyR": ({ pannelli }) => pannelli.dividi("riga"),
  "Ctrl+Alt+KeyD": ({ pannelli }) => pannelli.dividi("colonna"),
  "Ctrl+Shift+KeyW": ({ pannelli }) => pannelli.chiudi(),
  "Alt+ArrowLeft": ({ pannelli }) => pannelli.spostati(-1, 0),
  "Alt+ArrowRight": ({ pannelli }) => pannelli.spostati(1, 0),
  "Alt+ArrowUp": ({ pannelli }) => pannelli.spostati(0, -1),
  "Alt+ArrowDown": ({ pannelli }) => pannelli.spostati(0, 1),
  "Ctrl+Shift+KeyT": (sessioni) => sessioni.nuova(),
  "Ctrl+PageUp": (sessioni) => sessioni.scorri(-1),
  "Ctrl+PageDown": (sessioni) => sessioni.scorri(1),
  F12: (sessioni) => sessioni.alternaBarra(),
};

export function ascoltaScorciatoie(sessioni: Sessioni): void {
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
