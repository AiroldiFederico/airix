import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  chiediNome,
  leggiLayout,
  salvaLayout,
  scegliLayout,
  type Disposizione,
} from "./layout";
import { Pannelli } from "./pannelli";

interface Sessione {
  area: HTMLElement;
  /** Il suo pulsante nella barra laterale. */
  voce: HTMLElement;
  pannelli: Pannelli;
}

/** Le sessioni aperte, una visibile alla volta: le altre restano in esecuzione. */
export class Sessioni {
  private readonly aperte: Sessione[] = [];
  private readonly barra = document.createElement("nav");
  private corrente!: Sessione;
  private create = 0;

  constructor(private readonly radice: HTMLElement) {
    this.barra.className = "barra";
    this.barra.hidden = true;
    radice.append(this.barra);
    this.nuova();
  }

  get pannelli(): Pannelli {
    return this.corrente.pannelli;
  }

  /** Apre una sessione con un pannello, o con i pannelli di `disposizione`. */
  nuova(disposizione?: Disposizione, nome = `Sessione ${++this.create}`): void {
    const area = document.createElement("div");
    area.className = "sessione";
    this.radice.append(area);

    const voce = document.createElement("button");
    voce.textContent = nome;
    // Il fuoco resta al terminale.
    voce.onmousedown = (evento) => evento.preventDefault();
    this.barra.append(voce);

    const sessione: Sessione = {
      area,
      voce,
      pannelli: new Pannelli(area, () => this.elimina(sessione), disposizione),
    };
    voce.onclick = () => this.mostra(sessione);
    // Si accende dalla scorciatoia o dal menu di un pannello: qui si mostra.
    sessione.pannelli.sincronia.osserva((accesa) => {
      area.classList.toggle("sincronizzata", accesa);
      voce.classList.toggle("sincronizzata", accesa);
      voce.title = accesa ? "Input sincronizzato" : "";
    });
    this.aperte.push(sessione);
    // Con la seconda sessione la barra diventa utile.
    if (this.aperte.length === 2) this.barra.hidden = false;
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
    const nome = await chiediNome(sessione.voce.textContent ?? "");
    if (nome) {
      salvaLayout(nome, sessione.pannelli.descrivi());
      sessione.voce.textContent = nome;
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

  alternaBarra(): void {
    this.barra.hidden = !this.barra.hidden;
  }

  private mostra(sessione: Sessione): void {
    this.corrente = sessione;
    for (const { area, voce } of this.aperte) {
      area.hidden = area !== sessione.area;
      voce.ariaCurrent = String(voce === sessione.voce);
    }
    sessione.voce.scrollIntoView({ block: "nearest" });
    sessione.pannelli.mettiAFuoco();
  }

  private elimina(sessione: Sessione): void {
    const indice = this.aperte.indexOf(sessione);
    this.aperte.splice(indice, 1);
    sessione.area.remove();
    sessione.voce.remove();

    // Come in Tilix, chiudendo l'ultima sessione si chiude la finestra.
    if (this.aperte.length === 0) getCurrentWindow().close();
    else if (sessione === this.corrente)
      this.mostra(this.aperte[Math.max(indice - 1, 0)]);
  }
}
