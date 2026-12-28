import type { ITheme } from "@xterm/xterm";
import { t, type Testo } from "./lingua";
import { TESTI } from "./testi";

/** I colori dell'interfaccia attorno ai terminali; il testo è il loro. */
interface Interfaccia {
  /** Scheda attiva e campi di testo; senza, lo sfondo del terminale. */
  sfondo?: string;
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
    nome: "Airix notte",
    scuro: true,
    terminale: {
      background: "#070707",
      foreground: "#d5dae5",
      cursor: "#7cc4ff",
      selectionBackground: "#24324a",
      black: "#1a1e28",
      red: "#ff6b7a",
      green: "#7ddc9a",
      yellow: "#f2c879",
      blue: "#6cb2ff",
      magenta: "#c49bff",
      cyan: "#62d6d6",
      white: "#c3cad9",
      brightBlack: "#667085",
      brightRed: "#ff8c98",
      brightGreen: "#9cebb3",
      brightYellow: "#ffdc9a",
      brightBlue: "#93c8ff",
      brightMagenta: "#d8bcff",
      brightCyan: "#8beaea",
      brightWhite: "#f5f7fb",
    },
    interfaccia: {
      sfondo: "#0b0d12",
      superficie: "#11141b",
      linea: "#232936",
      tenue: "#8b94a7",
      accento: "#6cb2ff",
      sincronia: "#f2c879",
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
  // Temi di altri autori, ricavati dalle loro tavolozze pubbliche.
  daTavolozza("Dracula", true, {
    background: "#282a36",
    foreground: "#f8f8f2",
    cursor: "#f8f8f2",
    selectionBackground: "#44475a",
    black: "#21222c",
    red: "#ff5555",
    green: "#50fa7b",
    yellow: "#f1fa8c",
    blue: "#bd93f9",
    magenta: "#ff79c6",
    cyan: "#8be9fd",
    white: "#f8f8f2",
    brightBlack: "#6272a4",
    brightRed: "#ff6e6e",
    brightGreen: "#69ff94",
    brightYellow: "#ffffa5",
    brightBlue: "#d6acff",
    brightMagenta: "#ff92df",
    brightCyan: "#a4ffff",
    brightWhite: "#ffffff",
  }),
  daTavolozza("Nord", true, {
    background: "#2e3440",
    foreground: "#d8dee9",
    cursor: "#d8dee9",
    selectionBackground: "#434c5e",
    black: "#3b4252",
    red: "#bf616a",
    green: "#a3be8c",
    yellow: "#ebcb8b",
    blue: "#81a1c1",
    magenta: "#b48ead",
    cyan: "#88c0d0",
    white: "#e5e9f0",
    brightBlack: "#4c566a",
    brightRed: "#bf616a",
    brightGreen: "#a3be8c",
    brightYellow: "#ebcb8b",
    brightBlue: "#81a1c1",
    brightMagenta: "#b48ead",
    brightCyan: "#8fbcbb",
    brightWhite: "#eceff4",
  }),
  daTavolozza("Gruvbox scuro", true, {
    background: "#282828",
    foreground: "#ebdbb2",
    cursor: "#ebdbb2",
    selectionBackground: "#504945",
    black: "#282828",
    red: "#cc241d",
    green: "#98971a",
    yellow: "#d79921",
    blue: "#458588",
    magenta: "#b16286",
    cyan: "#689d6a",
    white: "#a89984",
    brightBlack: "#928374",
    brightRed: "#fb4934",
    brightGreen: "#b8bb26",
    brightYellow: "#fabd2f",
    brightBlue: "#83a598",
    brightMagenta: "#d3869b",
    brightCyan: "#8ec07c",
    brightWhite: "#ebdbb2",
  }),
  daTavolozza("One Dark", true, {
    background: "#282c34",
    foreground: "#abb2bf",
    cursor: "#528bff",
    selectionBackground: "#3e4451",
    black: "#3f4451",
    red: "#e06c75",
    green: "#98c379",
    yellow: "#e5c07b",
    blue: "#61afef",
    magenta: "#c678dd",
    cyan: "#56b6c2",
    white: "#abb2bf",
    brightBlack: "#5c6370",
    brightRed: "#ef596f",
    brightGreen: "#89ca78",
    brightYellow: "#e5c07b",
    brightBlue: "#61afef",
    brightMagenta: "#d55fde",
    brightCyan: "#2bbac5",
    brightWhite: "#ffffff",
  }),
  daTavolozza("Monokai", true, {
    background: "#272822",
    foreground: "#f8f8f2",
    cursor: "#f8f8f0",
    selectionBackground: "#49483e",
    black: "#272822",
    red: "#f92672",
    green: "#a6e22e",
    yellow: "#f4bf75",
    blue: "#66d9ef",
    magenta: "#ae81ff",
    cyan: "#a1efe4",
    white: "#f8f8f2",
    brightBlack: "#75715e",
    brightRed: "#f92672",
    brightGreen: "#a6e22e",
    brightYellow: "#f4bf75",
    brightBlue: "#66d9ef",
    brightMagenta: "#ae81ff",
    brightCyan: "#a1efe4",
    brightWhite: "#f9f8f5",
  }),
  daTavolozza("Tokyo Night", true, {
    background: "#1a1b26",
    foreground: "#c0caf5",
    cursor: "#c0caf5",
    selectionBackground: "#33467c",
    black: "#15161e",
    red: "#f7768e",
    green: "#9ece6a",
    yellow: "#e0af68",
    blue: "#7aa2f7",
    magenta: "#bb9af7",
    cyan: "#7dcfff",
    white: "#a9b1d6",
    brightBlack: "#414868",
    brightRed: "#f7768e",
    brightGreen: "#9ece6a",
    brightYellow: "#e0af68",
    brightBlue: "#7aa2f7",
    brightMagenta: "#bb9af7",
    brightCyan: "#7dcfff",
    brightWhite: "#c0caf5",
  }),
  daTavolozza("Catppuccin Mocha", true, {
    background: "#1e1e2e",
    foreground: "#cdd6f4",
    cursor: "#f5e0dc",
    selectionBackground: "#585b70",
    black: "#45475a",
    red: "#f38ba8",
    green: "#a6e3a1",
    yellow: "#f9e2af",
    blue: "#89b4fa",
    magenta: "#f5c2e7",
    cyan: "#94e2d5",
    white: "#bac2de",
    brightBlack: "#585b70",
    brightRed: "#f38ba8",
    brightGreen: "#a6e3a1",
    brightYellow: "#f9e2af",
    brightBlue: "#89b4fa",
    brightMagenta: "#f5c2e7",
    brightCyan: "#94e2d5",
    brightWhite: "#a6adc8",
  }),
  daTavolozza("Rosé Pine", true, {
    background: "#191724",
    foreground: "#e0def4",
    cursor: "#e0def4",
    selectionBackground: "#403d52",
    black: "#26233a",
    red: "#eb6f92",
    green: "#31748f",
    yellow: "#f6c177",
    blue: "#9ccfd8",
    magenta: "#c4a7e7",
    cyan: "#ebbcba",
    white: "#e0def4",
    brightBlack: "#6e6a86",
    brightRed: "#eb6f92",
    brightGreen: "#31748f",
    brightYellow: "#f6c177",
    brightBlue: "#9ccfd8",
    brightMagenta: "#c4a7e7",
    brightCyan: "#ebbcba",
    brightWhite: "#e0def4",
  }),
  daTavolozza("Kanagawa", true, {
    background: "#1f1f28",
    foreground: "#dcd7ba",
    cursor: "#c8c093",
    selectionBackground: "#2d4f67",
    black: "#16161d",
    red: "#c34043",
    green: "#76946a",
    yellow: "#c0a36e",
    blue: "#7e9cd8",
    magenta: "#957fb8",
    cyan: "#6a9589",
    white: "#c8c093",
    brightBlack: "#727169",
    brightRed: "#e82424",
    brightGreen: "#98bb6c",
    brightYellow: "#e6c384",
    brightBlue: "#7fb4ca",
    brightMagenta: "#938aa9",
    brightCyan: "#7aa89f",
    brightWhite: "#dcd7ba",
  }),
  daTavolozza("Ayu scuro", true, {
    background: "#0b0e14",
    foreground: "#bfbdb6",
    cursor: "#e6b450",
    selectionBackground: "#27425a",
    black: "#1e232b",
    red: "#ea6c73",
    green: "#7fd962",
    yellow: "#f9af4f",
    blue: "#53bdfa",
    magenta: "#cda1fa",
    cyan: "#90e1c6",
    white: "#c7c7c7",
    brightBlack: "#686868",
    brightRed: "#f07178",
    brightGreen: "#aad94c",
    brightYellow: "#ffb454",
    brightBlue: "#59c2ff",
    brightMagenta: "#d2a6ff",
    brightCyan: "#95e6cb",
    brightWhite: "#ffffff",
  }),
  daTavolozza("Everforest scuro", true, {
    background: "#2d353b",
    foreground: "#d3c6aa",
    cursor: "#d3c6aa",
    selectionBackground: "#543a48",
    black: "#475258",
    red: "#e67e80",
    green: "#a7c080",
    yellow: "#dbbc7f",
    blue: "#7fbbb3",
    magenta: "#d699b6",
    cyan: "#83c092",
    white: "#d3c6aa",
    brightBlack: "#859289",
    brightRed: "#e67e80",
    brightGreen: "#a7c080",
    brightYellow: "#dbbc7f",
    brightBlue: "#7fbbb3",
    brightMagenta: "#d699b6",
    brightCyan: "#83c092",
    brightWhite: "#d3c6aa",
  }),
  daTavolozza("Catppuccin Latte", false, {
    background: "#eff1f5",
    foreground: "#4c4f69",
    cursor: "#dc8a78",
    selectionBackground: "#acb0be",
    black: "#5c5f77",
    red: "#d20f39",
    green: "#40a02b",
    yellow: "#df8e1d",
    blue: "#1e66f5",
    magenta: "#ea76cb",
    cyan: "#179299",
    white: "#acb0be",
    brightBlack: "#6c6f85",
    brightRed: "#d20f39",
    brightGreen: "#40a02b",
    brightYellow: "#df8e1d",
    brightBlue: "#1e66f5",
    brightMagenta: "#ea76cb",
    brightCyan: "#179299",
    brightWhite: "#bcc0cc",
  }),
  daTavolozza("GitHub chiaro", false, {
    background: "#ffffff",
    foreground: "#24292f",
    cursor: "#0969da",
    selectionBackground: "#add6ff",
    black: "#24292f",
    red: "#cf222e",
    green: "#116329",
    yellow: "#4d2d00",
    blue: "#0969da",
    magenta: "#8250df",
    cyan: "#1b7c83",
    white: "#6e7781",
    brightBlack: "#57606a",
    brightRed: "#a40e26",
    brightGreen: "#1a7f37",
    brightYellow: "#633c01",
    brightBlue: "#218bff",
    brightMagenta: "#a475f9",
    brightCyan: "#3192aa",
    brightWhite: "#8c959f",
  }),
];

/** Mescola due colori `#rrggbb`: `quota` è quanto del secondo. */
function mescola(primo: string, secondo: string, quota: number): string {
  const canali = (colore: string) =>
    [1, 3, 5].map((inizio) => parseInt(colore.slice(inizio, inizio + 2), 16));
  const [a, b] = [canali(primo), canali(secondo)];
  return `#${a
    .map((valore, indice) =>
      Math.round(valore + (b[indice] - valore) * quota)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** Un tema completo da una tavolozza di terminale: l'interfaccia si ricava da lì. */
function daTavolozza(nome: string, scuro: boolean, terminale: Tema["terminale"]): Tema {
  const { background: sfondo, foreground: testo } = terminale;
  return {
    nome,
    scuro,
    terminale,
    interfaccia: {
      superficie: mescola(sfondo, scuro ? "#000000" : testo, scuro ? 0.2 : 0.05),
      linea: mescola(sfondo, testo, 0.15),
      tenue: mescola(testo, sfondo, 0.35),
      accento: terminale.blue ?? "#3b8eea",
      sincronia: terminale.yellow ?? "#d7a03a",
    },
  };
}

/** I colori del terminale: quelli del tema, o di un altro tema scelto apposta. */
export interface Schema {
  nome: string;
  scuro: boolean;
  terminale: Tema["terminale"];
}

const CHIAVE = "airix.tema";
const CHIAVE_SCHEMA = "airix.schema";
const trova = (nome: string | null) => TEMI.find((tema) => tema.nome === nome);
let corrente = trova(localStorage.getItem(CHIAVE)) ?? TEMI[0];
/** Il tema da cui prendere i colori del terminale; senza, quelli del tema. */
let schema = trova(localStorage.getItem(CHIAVE_SCHEMA));
const osservatori = new Set<() => void>();

/** Il nome da mostrare: quelli con una parola italiana si traducono. */
export const nomeTema = (nome: string): string => (nome in TESTI ? t(nome as Testo) : nome);

/** Il tema dell'interfaccia. */
export const temaCorrente = (): Tema => corrente;

/** Il nome del tema scelto per il terminale, o `null` se è quello del tema. */
export const schemaScelto = (): string | null => schema?.nome ?? null;

/** I colori effettivi del terminale. */
export function schemaCorrente(): Schema {
  const { nome, scuro, terminale } = schema ?? corrente;
  return { nome, scuro, terminale };
}

/** Applica il tema a tutta l'app e lo ricorda per le prossime aperture. */
export function scegliTema(tema: Tema): void {
  corrente = tema;
  localStorage.setItem(CHIAVE, tema.nome);
  avvisa();
}

/** Colora il terminale come il tema `nome`; `null` torna ai colori del tema. */
export function scegliSchema(nome: string | null): void {
  schema = trova(nome);
  if (schema) localStorage.setItem(CHIAVE_SCHEMA, schema.nome);
  else localStorage.removeItem(CHIAVE_SCHEMA);
  avvisa();
}

/** Avvisa a ogni cambio di tema o di schema; la funzione restituita smette. */
export function osservaTema(osservatore: () => void): () => void {
  osservatori.add(osservatore);
  return () => osservatori.delete(osservatore);
}

function avvisa(): void {
  applica();
  for (const osservatore of osservatori) osservatore();
}

/** Le variabili CSS che usa style.css. */
function applica(): void {
  const { terminale, interfaccia, scuro } = corrente;
  const radice = document.documentElement.style;
  radice.colorScheme = scuro ? "dark" : "light";
  radice.setProperty("--sfondo", terminale.background);
  radice.setProperty("--testo", terminale.foreground);
  // Dietro ai terminali, perché non si veda un bordo di un altro colore.
  radice.setProperty("--sfondo-terminale", schemaCorrente().terminale.background);
  radice.setProperty("--testo-terminale", schemaCorrente().terminale.foreground);
  for (const [nome, valore] of Object.entries(interfaccia))
    radice.setProperty(`--${nome}`, valore);
}

applica();
