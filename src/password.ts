import { invoke } from "@tauri-apps/api/core";
import { finestrella } from "./finestrella";
import { t } from "./lingua";

/**
 * L'elenco delle password salvate nel Gestore credenziali di Windows, filtrato
 * da quello che si scrive in alto. Restituisce il nome di quella da inserire:
 * la password resta in Rust, che la scrive da sé nella shell.
 */
export async function scegliPassword(): Promise<string | null> {
  for (;;) {
    const nomi = await invoke<string[]>("elenca_password");
    const scelta = await elenco(nomi);
    if (!scelta || "nome" in scelta) return scelta?.nome ?? null;
    await nuovaPassword(nomi);
  }
}

type Scelta = { nome: string } | { nuova: true };

function elenco(nomi: string[]): Promise<Scelta | null> {
  return finestrella<Scelta>(t("Password"), (finestra, fine) => {
    const filtro = document.createElement("input");
    filtro.type = "text";
    filtro.placeholder = t("Cerca…");
    filtro.spellcheck = false;
    filtro.setAttribute("aria-label", t("Cerca nelle password"));
    const lista = document.createElement("div");
    lista.className = "elenco";
    const nuova = document.createElement("button");
    nuova.className = "nuovo";
    nuova.textContent = t("+ Nuova password");
    nuova.onclick = () => fine({ nuova: true });
    const nota = document.createElement("p");
    finestra.append(filtro, lista, nuova, nota);

    let visibili: string[] = [];
    let scelta = 0;
    /** La password di cui si è chiesta l'eliminazione, da confermare. */
    let daEliminare: string | undefined;
    const mostra = () => {
      const cerca = filtro.value.trim().toLowerCase();
      visibili = nomi.filter((nome) => nome.toLowerCase().includes(cerca));
      scelta = Math.min(scelta, Math.max(visibili.length - 1, 0));
      lista.replaceChildren(
        ...visibili.map((nome, indice) => {
          const voce = document.createElement("button");
          voce.className = "segnalibro";
          voce.ariaSelected = String(indice === scelta);
          voce.textContent = nome;
          voce.onmousedown = (evento) => evento.preventDefault();
          voce.onclick = () => fine({ nome });
          return voce;
        }),
      );
      lista.children[scelta]?.scrollIntoView({ block: "nearest" });
      nota.textContent = daEliminare
        ? t('Premi ancora Canc per eliminare "{nome}".', { nome: daEliminare })
        : nomi.length
          ? t("Invio inserisce, senza eseguire · Canc elimina · Ctrl+N nuova")
          : t("Nessuna password: Ctrl+N o il pulsante qui sopra per aggiungerne una.");
    };

    const elimina = async (nome: string) => {
      try {
        await invoke("elimina_password", { nome });
        nomi = nomi.filter((altro) => altro !== nome);
        mostra();
      } catch (errore) {
        nota.textContent = t("Non eliminata: {errore}.", { errore: String(errore) });
      }
    };

    filtro.oninput = () => {
      scelta = 0;
      daEliminare = undefined;
      mostra();
    };
    filtro.onkeydown = (evento) => {
      const passo = { ArrowDown: 1, ArrowUp: -1 }[evento.key];
      const nome = visibili[scelta];
      if (passo && nome) {
        evento.preventDefault();
        scelta = (scelta + passo + visibili.length) % visibili.length;
        daEliminare = undefined;
        mostra();
      } else if (evento.key === "Enter" && nome) {
        evento.preventDefault();
        if (!evento.repeat) fine({ nome });
      } else if (evento.key === "Delete" && nome && !filtro.value) {
        // Con del testo nel campo, Canc cancella il testo.
        evento.preventDefault();
        if (evento.repeat) return;
        // Una password eliminata non si recupera: serve una conferma.
        const confermata = daEliminare === nome;
        daEliminare = confermata ? undefined : nome;
        if (confermata) void elimina(nome);
        else mostra();
      } else if (evento.key === "n" && evento.ctrlKey) {
        evento.preventDefault();
        fine({ nuova: true });
      }
    };
    mostra();
    filtro.focus();
  });
}

/** Il modulo per una password nuova, che si salva da sé; `nomi` sono le altre. */
function nuovaPassword(nomi: string[]): Promise<true | null> {
  return finestrella<true>(t("Nuova password"), (finestra, fine) => {
    const nome = campo(t("Nome"), "text", t("Per esempio: root di server-web"));
    nome.maxLength = 100;
    const password = campo(t("Password"), "password", "");
    const nota = document.createElement("p");
    nota.textContent =
      t("Si salva cifrata nel Gestore credenziali di Windows. Invio salva · Esc annulla");
    finestra.append(nome.parentElement!, password.parentElement!, nota);

    /** Il nome già in uso che si è avvisati di stare per sostituire. */
    let daSostituire: string | undefined;
    let salvataggio = false;
    finestra.addEventListener("keydown", async (evento) => {
      if (evento.key !== "Enter") return;
      evento.preventDefault();
      if (evento.repeat || salvataggio) return;
      const scelto = nome.value.trim();
      if (!scelto) return nome.focus();
      if (!password.value) return password.focus();
      // Per Windows maiuscole e minuscole nel nome non contano.
      const uguale = nomi.find((altro) => altro.toLowerCase() === scelto.toLowerCase());
      if (uguale && daSostituire !== uguale) {
        daSostituire = uguale;
        nota.textContent = t("\"{nome}\" c'è già: premi ancora Invio per sostituirla.", { nome: uguale });
        return;
      }
      salvataggio = true;
      try {
        await invoke("salva_password", { nome: scelto, password: password.value });
        fine(true);
      } catch (errore) {
        nota.textContent = t("Non salvata: {errore}.", { errore: String(errore) });
      } finally {
        salvataggio = false;
      }
    });
    nome.focus();
  });
}

function campo(titolo: string, tipo: string, suggerimento: string): HTMLInputElement {
  const etichetta = document.createElement("label");
  etichetta.textContent = titolo;
  const input = document.createElement("input");
  input.type = tipo;
  input.spellcheck = false;
  input.autocomplete = "off";
  input.placeholder = suggerimento;
  etichetta.append(input);
  return input;
}
