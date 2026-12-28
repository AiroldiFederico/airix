// Colori ANSI: seguono il tema, come l'output dei programmi.
export const titolo = (testo: string) => `\x1b[1;34m${testo}\x1b[0m`;
export const tasto = (testo: string) => `\x1b[33m${testo}\x1b[0m`;
export const tenue = (testo: string) => `\x1b[90m${testo}\x1b[0m`;
export const accento = (testo: string) => `\x1b[36m${testo}\x1b[0m`;
export const verde = (testo: string) => `\x1b[32m${testo}\x1b[0m`;
export const rosso = (testo: string) => `\x1b[31m${testo}\x1b[0m`;

/** Una riga con il tasto incolonnato e la sua spiegazione. */
export const riga = (tasti: string, effetto: string) => `  ${tasto(tasti.padEnd(26))}${effetto}`;
