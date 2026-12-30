import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { linguaCorrente, osservaLingua, type Lingua } from "../lingua";
import { opzioniTerminale, osservaPreferenze } from "../preferenze";
import { osservaTema, schemaCorrente, type Schema } from "../temi";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";

/** L'elenco dei comandi in ogni lingua. */
const ELENCHI: Record<Lingua, string[]> = { it, en, fr, es };

/** Dell'elenco contano solo carattere, dimensione e interlinea. */
const carattere = () => {
  const { fontFamily, fontSize, lineHeight } = opzioniTerminale();
  return { fontFamily, fontSize, lineHeight };
};

const colori = ({ terminale }: Schema) => ({
  ...terminale,
  overviewRulerBorder: terminale.background,
});

/**
 * Mostra tutti i comandi in `contenitore`, in un terminale senza shell, finché
 * `fermo` non scatta. Con `q` o `Esc` chiama `chiudi`, con `←` `torna`.
 * Restituisce come dargli il fuoco.
 */
export function mostraElenco(
  contenitore: HTMLElement,
  fermo: AbortSignal,
  chiudi: () => void,
  torna: () => void,
): () => void {
  const terminale = new Terminal({
    ...carattere(),
    cursorInactiveStyle: "none",
    cursorStyle: "bar",
    cursorWidth: 1,
    disableStdin: false,
    theme: colori(schemaCorrente()),
  });
  const adatta = new FitAddon();
  terminale.loadAddon(adatta);
  terminale.open(contenitore);
  adatta.fit();
  const mostra = () => {
    terminale.reset();
    // Il cursore non serve: l'elenco si legge soltanto.
    terminale.write("\x1b[?25l");
    terminale.write(ELENCHI[linguaCorrente()].join("\r\n"), () => terminale.scrollToTop());
  };
  mostra();

  terminale.attachCustomKeyEventHandler((evento) => {
    if (evento.type !== "keydown" || evento.ctrlKey || evento.altKey) return true;
    const righe = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[evento.key];
    if (righe) terminale.scrollLines(righe);
    else if (evento.key === "Home") terminale.scrollToTop();
    else if (evento.key === "End") terminale.scrollToBottom();
    else if (evento.key === "ArrowLeft") torna();
    else if (evento.key === "q" || evento.key === "Escape") chiudi();
    return false;
  });

  const ignoraLingua = osservaLingua(mostra);
  const ignoraTema = osservaTema(() => (terminale.options.theme = colori(schemaCorrente())));
  const ignoraPreferenze = osservaPreferenze(() => {
    Object.assign(terminale.options, carattere());
    adatta.fit();
  });
  const osservatore = new ResizeObserver(() => {
    if (contenitore.clientWidth > 0 && contenitore.clientHeight > 0) adatta.fit();
  });
  osservatore.observe(contenitore);
  fermo.addEventListener("abort", () => {
    ignoraLingua();
    ignoraTema();
    ignoraPreferenze();
    osservatore.disconnect();
    terminale.dispose();
  });
  return () => terminale.focus();
}
