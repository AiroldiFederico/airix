import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  chiediNome,
  leggiLayout,
  salvaLayout,
  scegliLayout,
  type Disposizione,
} from "./layout";
import { avvisa } from "./menu";
import { Pannelli } from "./pannelli";
import { BarraSegnalibri } from "./barraSegnalibri";
import { osservaSchede, schedeCorrenti, type Schede } from "./schede";
import { rinominaInLinea } from "./rinomina";
import { scegliSegnalibro, testoDa } from "./segnalibri";
import { creaTitolo, type Titolo } from "./titolo";

interface Sessione {
  nome: string;
  area: HTMLElement;
  /** Il suo pulsante nella barra laterale. */
  voce: HTMLElement;
  /** La sua scheda in alto, nella barra del titolo. */
  scheda: HTMLElement;
  pannelli: Pannelli;
}

/**
 * Le sessioni aperte, una visibile alla volta: le altre restano in esecuzione.
 * Si vedono come schede in alto, come voci nella barra laterale a sinistra, o
 * per niente, secondo la scelta in `schede.ts`.
 */
export class Sessioni {
  private readonly aperte: Sessione[] = [];
  private readonly barra = document.createElement("nav");
  /** Nella barra laterale: le sessioni, visibili solo con le schede a sinistra. */
  private readonly elencoSessioni = document.createElement("div");
  private readonly corpo = document.createElement("div");
  private readonly titolo: Titolo;
  private corrente!: Sessione;
  private create = 0;
  /** La sessione della guida, se è stata aperta. */
  private guida?: Sessione;

  constructor(private readonly radice: HTMLElement) {
    this.titolo = creaTitolo({
      alternaBarra: () => this.alternaBarra(),
      nuova: () => this.nuova(),
    });
    this.barra.className = "barra";
    this.elencoSessioni.className = "sessioni";
    const segnalibri = new BarraSegnalibri({
      usa: (segnalibro, esegui) => {
        if (!this.pannelli.scriviNellAttivo(testoDa(segnalibro, esegui)))
          avvisa("Il pannello attivo non ha una shell: scegline una e riprova.");
        this.pannelli.mettiAFuoco();
      },
      cartella: () => this.pannelli.cartellaAttiva(),
      torna: () => this.pannelli.mettiAFuoco(),
    });
    this.barra.append(this.elencoSessioni, segnalibri.elemento);
    // Senza schede, si rinomina dal nome al centro della barra del titolo.
    this.titolo.nome.ondblclick = () => this.chiediNome(this.corrente, this.titolo.nome);
    this.corpo.className = "corpo";
    this.corpo.append(this.barra);
    radice.append(this.titolo.elemento, this.corpo);
    this.applicaSchede(schedeCorrenti());
    osservaSchede((modo) => this.applicaSchede(modo));
    // Dal menu del clic destro di un pannello.
    addEventListener("airix:guida", () => this.apriGuida());
    addEventListener("airix:segnalibri", () => (this.barra.hidden = false));
    addEventListener("airix:cerca-segnalibri", () =>
      void this.apriSegnalibri().catch(console.error),
    );
    this.nuova();
  }

  get pannelli(): Pannelli {
    return this.corrente.pannelli;
  }

  /** Apre una sessione con un pannello, o con i pannelli di `disposizione`. */
  nuova(disposizione?: Disposizione, nome = `Sessione ${++this.create}`): void {
    const area = document.createElement("div");
    area.className = "sessione";
    this.corpo.append(area);

    const voce = document.createElement("button");
    const scheda = document.createElement("div");
    scheda.className = "scheda";
    scheda.role = "tab";
    const etichetta = document.createElement("span");
    const chiudi = document.createElement("button");
    chiudi.className = "chiudi-scheda";
    chiudi.textContent = "\uE8BB";
    chiudi.title = "Chiudi la sessione";
    scheda.append(etichetta, chiudi);
    // Il fuoco resta al terminale.
    for (const elemento of [voce, scheda])
      elemento.onmousedown = (evento) => evento.preventDefault();
    this.elencoSessioni.append(voce);
    this.titolo.schede.append(scheda);

    const sessione: Sessione = {
      nome,
      area,
      voce,
      scheda,
      pannelli: new Pannelli(area, () => this.elimina(sessione), disposizione),
    };
    this.rinomina(sessione, nome);
    voce.onclick = scheda.onclick = () => this.mostra(sessione);
    // Doppio clic sul nome: si rinomina, come i segnalibri.
    voce.ondblclick = () => this.chiediNome(sessione, voce);
    scheda.ondblclick = (evento) => {
      if (evento.target !== chiudi) this.chiediNome(sessione, etichetta);
    };
    // Clic con la rotella su una scheda: la chiude, come nei browser.
    scheda.onauxclick = (evento) => {
      if (evento.button === 1) sessione.pannelli.chiudiTutti();
    };
    chiudi.onclick = (evento) => {
      evento.stopPropagation();
      sessione.pannelli.chiudiTutti();
    };
    // Si accende dalla scorciatoia o dal menu di un pannello: qui si mostra.
    sessione.pannelli.sincronia.osserva((qualcuna) => {
      for (const elemento of [voce, scheda]) {
        elemento.classList.toggle("sincronizzata", qualcuna);
        elemento.title = qualcuna ? "Pannelli sincronizzati" : "";
      }
    });
    this.aperte.push(sessione);
    // A sinistra, con la seconda sessione la barra diventa utile.
    if (this.aperte.length === 2 && schedeCorrenti() === "sinistra")
      this.barra.hidden = false;
    this.mostra(sessione);
  }

  /** Passa alla sessione successiva (1) o precedente (-1), in circolo. */
  scorri(passo: 1 | -1): void {
    const indice = this.aperte.indexOf(this.corrente) + passo;
    this.mostra(this.aperte.at(indice % this.aperte.length)!);
  }

  /** Salva con un nome il layout della sessione visibile, che prende quel nome. */
  async salvaLayout(): Promise<void> {
    const sessione = this.corrente;
    const nome = await chiediNome(sessione.nome);
    if (nome) {
      salvaLayout(nome, sessione.pannelli.descrivi());
      this.rinomina(sessione, nome);
    }
    this.pannelli.mettiAFuoco();
  }

  /** Fa scegliere un layout salvato e lo apre in una nuova sessione. */
  async apriLayout(): Promise<void> {
    const nome = await scegliLayout();
    const disposizione = nome === null ? undefined : leggiLayout(nome);
    if (disposizione) this.nuova(disposizione, nome!);
    else this.pannelli.mettiAFuoco();
  }

  /** Fa scegliere un segnalibro e lo usa nel pannello attivo. */
  async apriSegnalibri(): Promise<void> {
    const pannelli = this.pannelli;
    const scelta = await scegliSegnalibro(pannelli.cartellaAttiva());
    if (scelta) {
      const testo = testoDa(scelta.segnalibro, scelta.esegui);
      if (!pannelli.scriviNellAttivo(testo))
        avvisa("Il pannello attivo non ha una shell: scegline una e riprova.");
    }
    pannelli.mettiAFuoco();
  }

  /** Mostra la guida in una sessione sua, o passa a quella se è già aperta. */
  apriGuida(): void {
    const aperta = this.aperte.find((sessione) => sessione === this.guida);
    if (aperta) this.mostra(aperta);
    else {
      this.nuova({ guida: true }, "Guida");
      this.guida = this.aperte.at(-1);
    }
  }

  alternaBarra(): void {
    this.barra.hidden = !this.barra.hidden;
  }

  /** Mostra le schede in alto, la barra a sinistra o nessuna delle due. */
  private applicaSchede(modo: Schede): void {
    this.radice.dataset.schede = modo;
    // La barra laterale si apre comunque con F12 o con il suo pulsante.
    this.barra.hidden = modo !== "sinistra" || this.aperte.length < 2;
  }

  /** Trasforma `etichetta` in un campo per dare un nome nuovo alla sessione. */
  private chiediNome(sessione: Sessione, etichetta: HTMLElement): void {
    rinominaInLinea(
      etichetta,
      sessione.nome,
      (nome) => this.rinomina(sessione, nome),
      () => this.pannelli.mettiAFuoco(),
    );
  }

  private rinomina(sessione: Sessione, nome: string): void {
    sessione.nome = nome;
    sessione.voce.textContent = nome;
    sessione.scheda.firstElementChild!.textContent = nome;
    sessione.scheda.setAttribute("aria-label", nome);
    if (sessione === this.corrente) this.titolo.nome.textContent = nome;
  }

  private mostra(sessione: Sessione): void {
    this.corrente = sessione;
    for (const { area, voce, scheda } of this.aperte) {
      area.hidden = area !== sessione.area;
      voce.ariaCurrent = String(voce === sessione.voce);
      scheda.ariaSelected = String(scheda === sessione.scheda);
    }
    this.titolo.nome.textContent = sessione.nome;
    sessione.voce.scrollIntoView({ block: "nearest" });
    sessione.scheda.scrollIntoView({ inline: "nearest" });
    sessione.pannelli.mettiAFuoco();
  }

  private elimina(sessione: Sessione): void {
    const indice = this.aperte.indexOf(sessione);
    this.aperte.splice(indice, 1);
    sessione.area.remove();
    sessione.voce.remove();
    sessione.scheda.remove();

    // Come in Tilix, chiudendo l'ultima sessione si chiude la finestra.
    if (this.aperte.length === 0) getCurrentWindow().close();
    else if (sessione === this.corrente)
      this.mostra(this.aperte[Math.max(indice - 1, 0)]);
  }
}
