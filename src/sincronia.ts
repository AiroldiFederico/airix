type Scrivi = (dati: string) => void;

interface Shell {
  attiva: boolean;
  /** Avvisa il pannello quando la sua sincronia cambia. */
  allaCambio: (attiva: boolean) => void;
}

/**
 * L'input sincronizzato di una sessione, pannello per pannello: ciò che si
 * scrive in un pannello sincronizzato arriva a tutti i pannelli sincronizzati
 * della sessione; quelli staccati restano indipendenti.
 */
export class Sincronia {
  private readonly shell = new Map<Scrivi, Shell>();
  private readonly osservatori = new Set<(qualcuna: boolean) => void>();

  /** Vero se almeno un pannello della sessione è sincronizzato. */
  get qualcuna(): boolean {
    return [...this.shell.values()].some(({ attiva }) => attiva);
  }

  attiva(scrivi: Scrivi): boolean {
    return this.shell.get(scrivi)?.attiva ?? false;
  }

  /** Accende o spegne la sincronia di un pannello. */
  alterna(scrivi: Scrivi): void {
    const shell = this.shell.get(scrivi);
    if (shell) this.imposta(shell, !shell.attiva);
    this.avvisa();
  }

  /** Se non sono tutti sincronizzati li sincronizza tutti, altrimenti li stacca. */
  alternaTutte(): void {
    const tutte = [...this.shell.values()];
    const accendi = !tutte.every(({ attiva }) => attiva);
    for (const shell of tutte) this.imposta(shell, accendi);
    this.avvisa();
  }

  /** Avvisa quando cambia se c'è almeno un pannello sincronizzato. */
  osserva(osservatore: (qualcuna: boolean) => void): void {
    this.osservatori.add(osservatore);
  }

  /** Iscrive la shell di un pannello, staccata; la funzione restituita la toglie. */
  iscrivi(scrivi: Scrivi, allaCambio: (attiva: boolean) => void): () => void {
    this.shell.set(scrivi, { attiva: false, allaCambio });
    return () => {
      this.shell.delete(scrivi);
      this.avvisa();
    };
  }

  /** Da un pannello sincronizzato arriva a tutti quelli sincronizzati. */
  invia(dati: string, propria: Scrivi): void {
    if (!this.attiva(propria)) return propria(dati);
    for (const [scrivi, { attiva }] of this.shell) if (attiva) scrivi(dati);
  }

  private imposta(shell: Shell, attiva: boolean): void {
    shell.attiva = attiva;
    shell.allaCambio(attiva);
  }

  private avvisa(): void {
    for (const osservatore of this.osservatori) osservatore(this.qualcuna);
  }
}
