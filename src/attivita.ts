/** Un comando più breve di così non dà il nome alla sessione: lampeggerebbe. */
const ATTESA = 1000;

/**
 * Cosa sta facendo una shell, in poche parole: il titolo che si dà il programma
 * in esecuzione, come fanno Claude Code o vim, oppure il comando; niente al
 * prompt. `alCambio` lo riceve solo quando cambia.
 */
export class Attivita {
  private programma?: string;
  private comando?: string;
  private detta?: string;
  private timer?: number;

  constructor(private readonly alCambio: (attivita?: string) => void) {}

  /** Il titolo scelto dal programma in esecuzione. */
  titolo(testo: string): void {
    // Windows ci mette il percorso del programma: il comando dice di più.
    if (/\.exe\b/i.test(testo)) return;
    // Claude Code e altri animano un simbolo davanti: il nome resta fermo.
    this.programma = testo.replace(/^[^\p{L}\p{N}~/.]+/u, "").trim() || undefined;
    this.avvisa();
  }

  /** È partito `comando`; senza, la shell è tornata al prompt. */
  parte(comando?: string): void {
    clearTimeout(this.timer);
    this.programma = this.comando = undefined;
    if (comando)
      this.timer = setTimeout(() => {
        this.comando = comando;
        this.avvisa();
      }, ATTESA);
    this.avvisa();
  }

  /** È comparso un prompt, anche di un'altra macchina: il programma è finito. */
  prompt(): void {
    this.programma = undefined;
    this.avvisa();
  }

  dispose(): void {
    clearTimeout(this.timer);
  }

  private avvisa(): void {
    const nuova = this.programma ?? this.comando;
    if (nuova === this.detta) return;
    this.detta = nuova;
    this.alCambio(nuova);
  }
}

/** Il nome della cartella `percorso`; niente per quella personale. */
export function nomeCartella(percorso: string): string | undefined {
  const pulito = percorso.replace(/(?<=[^:])[\\/]+$/, "");
  if (/^([a-z]:\\Users\\[^\\]+|\/home\/[^/]+|\/root)$/i.test(pulito)) return undefined;
  return pulito.split(/[\\/]/).at(-1) || pulito;
}
