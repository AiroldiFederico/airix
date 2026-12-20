type Scrivi = (dati: string) => void;

/**
 * L'input sincronizzato di una sessione: quando è attivo, ciò che si scrive in
 * un pannello arriva alle shell di tutti i pannelli della sessione.
 */
export class Sincronia {
  private attiva = false;
  private readonly shell = new Set<Scrivi>();
  private readonly osservatori = new Set<(attiva: boolean) => void>();

  get accesa(): boolean {
    return this.attiva;
  }

  alterna(): void {
    this.attiva = !this.attiva;
    for (const osservatore of this.osservatori) osservatore(this.attiva);
  }

  /** Avvisa a ogni cambio di stato. */
  osserva(osservatore: (attiva: boolean) => void): void {
    this.osservatori.add(osservatore);
  }

  /** Iscrive la shell di un pannello; la funzione restituita la toglie. */
  iscrivi(scrivi: Scrivi): () => void {
    this.shell.add(scrivi);
    return () => this.shell.delete(scrivi);
  }

  /** Manda `dati` a tutte le shell se è attiva, altrimenti solo a `propria`. */
  invia(dati: string, propria: Scrivi): void {
    for (const scrivi of this.attiva ? this.shell : [propria]) scrivi(dati);
  }
}
