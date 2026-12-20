import type { ITheme } from "@xterm/xterm";

/** I colori dell'interfaccia attorno ai terminali; sfondo e testo sono i loro. */
interface Interfaccia {
  /** Barra laterale, menu, barra di ricerca. */
  superficie: string;
  /** Bordi e linee di divisione. */
  linea: string;
  /** Testo secondario. */
  tenue: string;
  /** Pannello attivo, fuoco, voce di menu scelta. */
  accento: string;
  /** Pannelli con l'input sincronizzato. */
  sincronia: string;
}

export interface Tema {
  nome: string;
  scuro: boolean;
  terminale: ITheme & { background: string; foreground: string };
  interfaccia: Interfaccia;
}

// Solarized di Ethan Schoonover: https://ethanschoonover.com/solarized/
const SOLARIZED = {
  base03: "#002b36",
  base02: "#073642",
  base01: "#586e75",
  base00: "#657b83",
  base0: "#839496",
  base1: "#93a1a1",
  base2: "#eee8d5",
  base3: "#fdf6e3",
  yellow: "#b58900",
  orange: "#cb4b16",
  red: "#dc322f",
  magenta: "#d33682",
  violet: "#6c71c4",
  blue: "#268bd2",
  cyan: "#2aa198",
  green: "#859900",
};

/** I 16 colori ANSI di Solarized, uguali nella versione scura e in quella chiara. */
const ANSI_SOLARIZED: ITheme = {
  black: SOLARIZED.base02,
  red: SOLARIZED.red,
  green: SOLARIZED.green,
  yellow: SOLARIZED.yellow,
  blue: SOLARIZED.blue,
  magenta: SOLARIZED.magenta,
  cyan: SOLARIZED.cyan,
  white: SOLARIZED.base2,
  // Non base03 come nell'originale: sarebbe uguale allo sfondo scuro, e
  // PowerShell usa questo colore per i suggerimenti.
  brightBlack: SOLARIZED.base01,
  brightRed: SOLARIZED.orange,
  brightGreen: SOLARIZED.green,
  brightYellow: SOLARIZED.yellow,
  brightBlue: SOLARIZED.blue,
  brightMagenta: SOLARIZED.violet,
  brightCyan: SOLARIZED.cyan,
  brightWhite: SOLARIZED.base3,
};

export const TEMI: Tema[] = [
  {
    nome: "Airix scuro",
    scuro: true,
    // Gli altri colori sono quelli predefiniti di xterm.js.
    terminale: { background: "#1e1e1e", foreground: "#d4d4d4" },
    interfaccia: {
      superficie: "#252525",
      linea: "#3c3c3c",
      tenue: "#a0a0a0",
      accento: "#3b8eea",
      sincronia: "#d7a03a",
    },
  },
  {
    nome: "Airix chiaro",
    scuro: false,
    terminale: {
      background: "#ffffff",
      foreground: "#333333",
      cursor: "#333333",
      selectionBackground: "#add6ff",
      black: "#000000",
      red: "#cd3131",
      green: "#00bc00",
      yellow: "#949800",
      blue: "#0451a5",
      magenta: "#bc05bc",
      cyan: "#0598bc",
      white: "#555555",
      brightBlack: "#666666",
      brightRed: "#cd3131",
      brightGreen: "#14ce14",
      brightYellow: "#b5ba00",
      brightBlue: "#0451a5",
      brightMagenta: "#bc05bc",
      brightCyan: "#0598bc",
      brightWhite: "#a5a5a5",
    },
    interfaccia: {
      superficie: "#f3f3f3",
      linea: "#d4d4d4",
      tenue: "#6a6a6a",
      accento: "#0a6ed1",
      sincronia: "#c47f00",
    },
  },
  {
    nome: "Solarized scuro",
    scuro: true,
    terminale: {
      ...ANSI_SOLARIZED,
      background: SOLARIZED.base03,
      foreground: SOLARIZED.base0,
      cursor: SOLARIZED.base1,
      selectionBackground: SOLARIZED.base02,
    },
    interfaccia: {
      superficie: SOLARIZED.base02,
      linea: "#0e4a57",
      tenue: SOLARIZED.base01,
      accento: SOLARIZED.blue,
      sincronia: SOLARIZED.yellow,
    },
  },
  {
    nome: "Solarized chiaro",
    scuro: false,
    terminale: {
      ...ANSI_SOLARIZED,
      background: SOLARIZED.base3,
      foreground: SOLARIZED.base00,
      cursor: SOLARIZED.base01,
      selectionBackground: SOLARIZED.base2,
    },
    interfaccia: {
      superficie: SOLARIZED.base2,
      linea: "#ddd6c1",
      tenue: SOLARIZED.base1,
      accento: SOLARIZED.blue,
      sincronia: SOLARIZED.yellow,
    },
  },
];

const CHIAVE = "airix.tema";
let corrente = TEMI.find(({ nome }) => nome === localStorage.getItem(CHIAVE)) ?? TEMI[0];
const osservatori = new Set<(tema: Tema) => void>();

export const temaCorrente = (): Tema => corrente;

/** Applica il tema a tutta l'app e lo ricorda per le prossime aperture. */
export function scegliTema(tema: Tema): void {
  corrente = tema;
  localStorage.setItem(CHIAVE, tema.nome);
  applica();
  for (const osservatore of osservatori) osservatore(tema);
}

/** Avvisa a ogni cambio di tema; la funzione restituita smette. */
export function osservaTema(osservatore: (tema: Tema) => void): () => void {
  osservatori.add(osservatore);
  return () => osservatori.delete(osservatore);
}

/** Le variabili CSS che usa style.css. */
function applica(): void {
  const { terminale, interfaccia, scuro } = corrente;
  const radice = document.documentElement.style;
  radice.colorScheme = scuro ? "dark" : "light";
  radice.setProperty("--sfondo", terminale.background);
  radice.setProperty("--testo", terminale.foreground);
  for (const [nome, valore] of Object.entries(interfaccia))
    radice.setProperty(`--${nome}`, valore);
}

applica();
