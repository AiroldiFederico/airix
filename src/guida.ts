import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { en } from "./guide/en";
import { es } from "./guide/es";
import { fr } from "./guide/fr";
import { it } from "./guide/it";
import { linguaCorrente, osservaLingua, type Lingua } from "./lingua";
import { opzioniTerminale, osservaPreferenze } from "./preferenze";
import { osservaTema, schemaCorrente, type Schema } from "./temi";

/** Il testo della guida in ogni lingua. */
const GUIDE: Record<Lingua, string[]> = { it, en, fr, es };

/** Della guida contano solo carattere, dimensione e interlinea. */
const carattere = () => {
  const { fontFamily, fontSize, lineHeight } = opzioniTerminale();
  return { fontFamily, fontSize, lineHeight };
};

const colori = ({ terminale }: Schema) => ({
  ...terminale,
  overviewRulerBorder: terminale.background,
});

/**
 * Mostra la guida in `contenitore`, in un terminale senza shell. Finisce con
 * `q` o `Esc`, o quando `fermo` scatta.
 */
export async function usaGuida(
  contenitore: HTMLElement,
  fuoco: boolean,
  fermo: AbortSignal,
): Promise<void> {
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
    // Il cursore non serve: la guida si legge soltanto.
    terminale.write("\x1b[?25l");
    terminale.write(GUIDE[linguaCorrente()].join("\r\n"), () => terminale.scrollToTop());
  };
  mostra();
  const ignoraLingua = osservaLingua(mostra);

  let chiudi!: () => void;
  const chiusa = new Promise<void>((risolvi) => (chiudi = risolvi));
  fermo.addEventListener("abort", chiudi);
  terminale.attachCustomKeyEventHandler((evento) => {
    if (evento.type !== "keydown" || evento.ctrlKey || evento.altKey) return true;
    const righe = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[evento.key];
    if (righe) terminale.scrollLines(righe);
    else if (evento.key === "Home") terminale.scrollToTop();
    else if (evento.key === "End") terminale.scrollToBottom();
    else if (evento.key === "q" || evento.key === "Escape") chiudi();
    return false;
  });
  const ignoraTema = osservaTema(() => (terminale.options.theme = colori(schemaCorrente())));
  const ignoraPreferenze = osservaPreferenze(() => {
    Object.assign(terminale.options, carattere());
    adatta.fit();
  });
  const osservatore = new ResizeObserver(() => {
    if (contenitore.clientWidth > 0 && contenitore.clientHeight > 0) adatta.fit();
  });
  osservatore.observe(contenitore);
  if (fuoco) terminale.focus();

  await chiusa;
  ignoraLingua();
  ignoraTema();
  ignoraPreferenze();
  osservatore.disconnect();
  terminale.dispose();
}
