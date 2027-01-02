import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  chiediNome,
  leggiLayout,
  nomiLayout,
  salvaLayout,
  scegliLayout,
  type Disposizione,
} from "./layout";
import { confermaChiusura } from "./conferma";
import { amministratorePronto } from "./amministratore";
import { avvisa, mostraMenu } from "./menu";
import { Pannelli } from "./pannelli";
import { preferenze } from "./preferenze";
import { elencaProfili, nomeProfilo, type Profilo } from "./profili";
import type { DaAprire } from "./icona";
import { BarraSegnalibri } from "./barraSegnalibri";
import { creaBordoBarra } from "./larghezzaBarra";
import { osservaSchede, schedeCorrenti, type Schede } from "./schede";
import { rinominaInLinea } from "./rinomina";
import { scegliSegnalibro, testoDa } from "./segnalibri";
import { scegliPassword } from "./password";
import { creaTitolo, type Titolo } from "./titolo";
import { etichetta as traduci, osservaLingua, t } from "./lingua";

function creaAmbiente(): HTMLElement {
  const ambiente = document.createElement("small");
  ambiente.className = "ambiente";
  return ambiente;
}

interface Sessione {
  /** Il nome scelto; senza, si mostra il titolo del pannello attivo. */
  nome?: string;
  /** Dove si legge il nome: nella voce e nella scheda. */
  etichette: HTMLElement[];
  area: HTMLElement;
  /** Il suo pulsante nella barra laterale. */
  voce: HTMLElement;
  /** La sua scheda in alto, nella barra del titolo. */
  scheda: HTMLElement;
  pannelli: Pannelli;
}

/** Il nome scelto o, senza, ciò che fa o dove si trova il pannello attivo. */
const nomeDi = ({ nome, pannelli }: Sessione): string =>
  nome ?? pannelli.titolo() ?? t("Nuova");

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
  /** La sessione della guida, se è stata aperta. */
  private guida?: Sessione;

  /** Apre le sessioni `iniziali` o, se non ce ne sono, una con la scelta della shell. */
  constructor(
    private readonly radice: HTMLElement,
    iniziali: DaAprire[] = [],
  ) {
    this.titolo = creaTitolo({
      alternaBarra: () => this.alternaBarra(),
      nuova: () => this.nuova(),
      scegliShell: (x, y) => void this.menuShell(x, y).catch(console.error),
      dividi: (direzione) => this.pannelli.dividi(direzione),
      layout: (x, y) => this.menuLayout(x, y),
    });
    this.barra.className = "barra";
    this.elencoSessioni.className = "sessioni";
    const segnalibri = new BarraSegnalibri({
      usa: (segnalibro, esegui) => {
        if (!this.pannelli.scriviNellAttivo(testoDa(segnalibro, esegui)))
          avvisa(t("Il pannello attivo non ha una shell: scegline una e riprova."));
        this.pannelli.mettiAFuoco();
      },
      cartella: () => this.pannelli.cartellaAttiva(),
      torna: () => this.pannelli.mettiAFuoco(),
    });
    this.barra.append(this.elencoSessioni, segnalibri.elemento);
    // Senza schede, si rinomina dal nome al centro della barra del titolo.
    this.titolo.nome.ondblclick = () => this.chiediNome(this.corrente, this.titolo.nome);
    this.corpo.className = "corpo";
    this.corpo.append(this.barra, creaBordoBarra(this.barra));
    radice.append(this.titolo.elemento, this.corpo);
    this.applicaSchede(schedeCorrenti());
    osservaSchede((modo) => this.applicaSchede(modo));
    osservaLingua(() => {
      for (const sessione of this.aperte) this.mostraNome(sessione);
    });
    // Dal menu del clic destro di un pannello.
    addEventListener("airix:guida", () => this.apriGuida());
    addEventListener("airix:segnalibri", () => (this.barra.hidden = false));
    addEventListener("airix:password", () => void this.apriPassword());
    addEventListener("airix:cerca-segnalibri", () =>
      void this.apriSegnalibri().catch(console.error),
    );
    // La X, Alt+F4 o la barra delle applicazioni: tutte passano di qui.
    void getCurrentWindow()
      .onCloseRequested(async (evento) => {
        if (!(await this.confermaUscita())) evento.preventDefault();
      })
      .catch(console.error);
    if (!iniziali.length) this.nuova();
    for (const { disposizione, nome } of iniziali) this.nuova(disposizione, nome);
  }

  get pannelli(): Pannelli {
    return this.corrente.pannelli;
  }

  /** Apre una sessione con un pannello, o con i pannelli di `disposizione`. */
  nuova(disposizione?: Disposizione, nome?: string): void {
    const area = document.createElement("div");
    area.className = "sessione";
    this.corpo.append(area);

    // Nella voce e nella scheda: il nome, poi tenue l'ambiente del pannello attivo.
    const voce = document.createElement("button");
    const nomeVoce = document.createElement("span");
    nomeVoce.className = "nome";
    voce.append(nomeVoce, creaAmbiente());
    const scheda = document.createElement("div");
    scheda.className = "scheda";
    scheda.role = "tab";
    const etichetta = document.createElement("span");
    etichetta.className = "nome";
    const chiudi = document.createElement("button");
    chiudi.className = "chiudi-scheda";
    chiudi.textContent = "\uE8BB";
    traduci(chiudi, { title: "Chiudi la sessione" });
    scheda.append(etichetta, creaAmbiente(), chiudi);
    // Il fuoco resta al terminale.
    for (const elemento of [voce, scheda])
      elemento.onmousedown = (evento) => evento.preventDefault();
    this.elencoSessioni.append(voce);
    this.titolo.schede.append(scheda);

    const sessione: Sessione = {
      nome,
      etichette: [nomeVoce, etichetta],
      area,
      voce,
      scheda,
      pannelli: new Pannelli(area, () => this.elimina(sessione), disposizione),
    };
    this.mostraNome(sessione);
    voce.onclick = scheda.onclick = () => this.mostra(sessione);
    // Doppio clic sul nome: si rinomina, come i segnalibri.
    voce.ondblclick = () => this.chiediNome(sessione, nomeVoce);
    scheda.ondblclick = (evento) => {
      if (evento.target !== chiudi) this.chiediNome(sessione, etichetta);
    };
    sessione.pannelli.osservaAmbiente(() => this.mostraNome(sessione));
    // Clic con la rotella su una scheda: la chiude, come nei browser.
    scheda.onauxclick = (evento) => {
      if (evento.button === 1) void this.chiediChiudi(sessione);
    };
    chiudi.onclick = (evento) => {
      evento.stopPropagation();
      void this.chiediChiudi(sessione);
    };
    // Si accende dalla scorciatoia o dal menu di un pannello: qui si mostra.
    sessione.pannelli.sincronia.osserva((qualcuna) => {
      for (const elemento of [voce, scheda]) elemento.classList.toggle("sincronizzata", qualcuna);
      this.mostraNome(sessione);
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
    const nome = await chiediNome(nomeDi(sessione));
    if (nome) {
      salvaLayout(nome, sessione.pannelli.descrivi());
      this.rinomina(sessione, nome);
    }
    this.pannelli.mettiAFuoco();
  }

  /** Il menu del `+`: le shell, e PowerShell anche da amministratore. */
  private async menuShell(x: number, y: number): Promise<void> {
    const profili = await elencaProfili();
    const voce = (profilo: Profilo, pronto = async () => true) => ({
      nome: nomeProfilo(profilo),
      attiva: true,
      azione: () =>
        void pronto()
          .then((pronto) => {
            if (pronto) this.nuova({ profilo });
            else this.pannelli.mettiAFuoco();
          })
          .catch(console.error),
    });
    const daAmministratore = profili.flatMap(({ tipo }): Profilo[] =>
      tipo === "powershell" || tipo === "powershell7"
        ? [{ tipo: "amministratore", sette: tipo === "powershell7" }]
        : [],
    );
    mostraMenu(x, y, [
      ...profili.map((profilo) => voce(profilo)),
      null,
      ...daAmministratore.map((profilo) => voce(profilo, amministratorePronto)),
    ]);
  }

  /** Il menu del pulsante dei layout: quelli salvati, da aprire con un clic. */
  private menuLayout(x: number, y: number): void {
    const nomi = nomiLayout();
    mostraMenu(x, y, [
      ...(nomi.length
        ? nomi.map((nome) => ({
            nome,
            attiva: true,
            azione: () => this.nuova(leggiLayout(nome), nome),
          }))
        : [{ nome: t("Nessun layout salvato"), attiva: false, azione: () => {} }]),
      null,
      {
        nome: t("Salva questo layout…"),
        scorciatoia: "Ctrl+Shift+S",
        attiva: true,
        azione: () => void this.salvaLayout().catch(console.error),
      },
      {
        nome: t("Cerca o elimina…"),
        scorciatoia: "Ctrl+Shift+O",
        attiva: nomi.length > 0,
        azione: () => void this.apriLayout().catch(console.error),
      },
    ]);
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
        avvisa(t("Il pannello attivo non ha una shell: scegline una e riprova."));
    }
    pannelli.mettiAFuoco();
  }

  /** Fa scegliere una password salvata e la scrive nel pannello attivo. */
  async apriPassword(): Promise<void> {
    const pannelli = this.pannelli;
    const inserisci = pannelli.inserimentoNellAttivo();
    try {
      const nome = await scegliPassword();
      if (nome === null) return;
      if (inserisci) await inserisci(nome);
      else avvisa(t("Il pannello attivo non ha una shell: scegline una e riprova."));
    } catch (errore) {
      avvisa(t("Password non inserita: {errore}.", { errore: String(errore) }));
    } finally {
      pannelli.mettiAFuoco();
    }
  }

  /** Mostra la guida in una sessione sua, o passa a quella se è già aperta. */
  apriGuida(): void {
    const aperta = this.aperte.find((sessione) => sessione === this.guida);
    if (aperta) this.mostra(aperta);
    else {
      this.nuova({ guida: true }, t("Guida"));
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
      nomeDi(sessione),
      (nome) => this.rinomina(sessione, nome),
      () => this.pannelli.mettiAFuoco(),
      true,
    );
  }

  /** Con un nome vuoto torna quello automatico. */
  private rinomina(sessione: Sessione, nome: string): void {
    sessione.nome = nome || undefined;
    this.mostraNome(sessione);
  }

  /**
   * Il nome della sessione e, se non lo dice già, accanto l'ambiente del
   * pannello attivo: la shell, o la macchina remota dopo un ssh. Lo dice anche
   * la finestra di Windows.
   */
  private mostraNome(sessione: Sessione): void {
    const nome = nomeDi(sessione);
    const completo = sessione.pannelli.ambiente() ?? "";
    // Dopo un ssh il nome automatico è il server: `utente@server` lo ripete.
    const ripete = !sessione.nome && (completo === nome || completo.endsWith(`@${nome}`));
    const ambiente = ripete ? "" : completo;
    for (const etichetta of sessione.etichette) etichetta.textContent = nome;
    for (const elemento of [sessione.voce, sessione.scheda]) {
      elemento.querySelector(".ambiente")!.textContent = ambiente;
      // Lo scudo resta anche se il programma in esecuzione cambia il titolo.
      elemento.classList.toggle("amministratore", sessione.pannelli.amministratore);
      const sincronizzata = elemento.classList.contains("sincronizzata");
      elemento.title = [nome === completo ? "" : nome, completo, sincronizzata && t("Pannelli sincronizzati")]
        .filter(Boolean)
        .join(" · ");
    }
    sessione.scheda.setAttribute("aria-label", nome);
    if (sessione !== this.corrente) return;
    this.titolo.nome.textContent = nome;
    this.titolo.ambiente.textContent = ambiente;
    document.title = ambiente ? `${nome} · ${ambiente} - Airix` : `${nome} - Airix`;
  }

  private mostra(sessione: Sessione): void {
    this.corrente = sessione;
    for (const { area, voce, scheda } of this.aperte) {
      area.hidden = area !== sessione.area;
      voce.ariaCurrent = String(voce === sessione.voce);
      scheda.ariaSelected = String(scheda === sessione.scheda);
    }
    this.mostraNome(sessione);
    sessione.voce.scrollIntoView({ block: "nearest" });
    sessione.scheda.scrollIntoView({ inline: "nearest" });
    sessione.pannelli.mettiAFuoco();
  }

  /** Chiude `sessione` con i suoi pannelli, dopo la conferma. */
  private async chiediChiudi(sessione: Sessione): Promise<void> {
    const titolo = t('Chiudere la sessione "{nome}"?', { nome: nomeDi(sessione) });
    if (await confermaChiusura(titolo, sessione.pannelli.vive())) sessione.pannelli.chiudiTutti();
    else this.pannelli.mettiAFuoco();
  }

  /** Chiede conferma prima di chiudere la finestra con tutte le sue shell. */
  private async confermaUscita(): Promise<boolean> {
    const vive = this.aperte.flatMap(({ pannelli }) => pannelli.vive());
    if (vive.length && preferenze().confermaChiusura) {
      // Dalla barra delle applicazioni si chiude anche ridotta a icona: la
      // domanda si deve vedere.
      const finestra = getCurrentWindow();
      await finestra.unminimize().catch(console.error);
      await finestra.setFocus().catch(console.error);
    }
    if (await confermaChiusura(t("Chiudere la finestra di Airix?"), vive)) return true;
    if (this.aperte.length) this.pannelli.mettiAFuoco();
    return false;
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
