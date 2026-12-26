import type { Terminal } from "@xterm/xterm";

/** Quante righe in cima alla vista bastano a riconoscere il punto di lettura. */
const RIGHE = 5;
/** Dopo quanto un ridisegno si considera finito, in millisecondi. */
const ATTESA = 1000;

/** Il punto dello storico che si sta leggendo. */
interface Punto {
  riga: number;
  testi: string[];
}

/**
 * Tiene ferma la vista mentre si legge lo storico. Alcuni programmi, come
 * Claude Code, per ridisegnarsi cancellano tutto lo storico e lo riscrivono:
 * xterm.js porterebbe la vista in cima, con il testo che si riscrive davanti a
 * chi legge. Qui invece si ritrova lo stesso testo e si torna lì; se non c'è
 * più, la vista resta in fondo.
 */
export function fermaVista(terminale: Terminal, contenitore: HTMLElement): void {
  const buffer = () => terminale.buffer.active;
  const testo = (riga: number) => buffer().getLine(riga)?.translateToString(true);

  /** Il punto preso all'ultima cancellazione dello schermo. */
  let visto: Punto | undefined;
  /** Il punto da ritrovare mentre il programma riscrive lo storico. */
  let cercato: Punto | undefined;
  let scadenza: number | undefined;

  const punto = (): Punto | undefined => {
    const { type, viewportY, baseY } = buffer();
    // In fondo allo storico la vista segue già l'output.
    if (type !== "normal" || viewportY >= baseY) return undefined;
    return {
      riga: viewportY,
      testi: Array.from({ length: RIGHE }, (_, indice) => testo(viewportY + indice) ?? ""),
    };
  };
  const smetti = () => {
    clearTimeout(scadenza);
    cercato = undefined;
  };

  terminale.parser.registerCsiHandler({ final: "J" }, ([tipo]) => {
    // Di solito lo schermo si cancella (2) subito prima dello storico (3): il
    // testo va letto prima di entrambi.
    if (tipo === 2) visto = punto();
    else if (tipo === 3 && buffer().type === "normal") {
      const nuovo = visto ?? punto();
      if (nuovo) {
        smetti();
        cercato = nuovo;
        scadenza = setTimeout(smetti, ATTESA);
        terminale.scrollToBottom();
      }
    }
    // La cancellazione la esegue xterm.js.
    return false;
  });

  terminale.onWriteParsed(() => {
    visto = undefined;
    if (!cercato || buffer().type !== "normal") return;
    const { riga, testi } = cercato;
    // Tra più punti uguali, il più vicino a dov'era.
    let trovata: number | undefined;
    for (let prova = 0; prova < buffer().baseY; prova++) {
      if (trovata !== undefined && Math.abs(prova - riga) >= Math.abs(trovata - riga)) continue;
      if (testi.every((atteso, indice) => testo(prova + indice) === atteso)) trovata = prova;
    }
    if (trovata === undefined) return;
    smetti();
    terminale.scrollToLine(trovata);
  });

  // Se intanto si scorre a mano, decide chi scorre.
  contenitore.addEventListener("wheel", smetti, { capture: true, passive: true });

  // Ridimensionando mentre si legge lo storico, xterm.js 6.0 sposta la vista ma
  // non la barra, e la rotella dopo fa un salto. Andando in cima e tornando la
  // barra si riallinea; tutto prima che si disegni, quindi non si vede.
  let richiesta: number | undefined;
  terminale.onResize(() => {
    if (richiesta !== undefined) return;
    richiesta = requestAnimationFrame(() => {
      // Al fotogramma dopo, quando xterm.js conosce le nuove dimensioni.
      richiesta = requestAnimationFrame(() => {
        richiesta = undefined;
        const { type, viewportY, baseY } = buffer();
        if (type !== "normal" || viewportY >= baseY) return;
        terminale.scrollToTop();
        terminale.scrollToLine(viewportY);
      });
    });
  });
}
