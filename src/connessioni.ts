/** Le opzioni di ssh seguite da un valore, da non scambiare per il server. */
const OPZIONI_SSH = /^-[46AaCfGgKkMNnqsTtVvXxYy]*[BbcDEeFIiJLlmOoPpQRSWw]$/;

/** Una shell interattiva, senza un comando da eseguire. */
const SHELL = /^(\S*\/)?(ba|z|fi|a|da|k)?sh( -[il]+| --login)*$/;

/**
 * `riga` se è una connessione che apre una shell altrove e che un layout può
 * rilanciare da solo: ssh, mosh, telnet, o una shell in un container o in WSL.
 * Tutto il resto no, compreso un `ssh server comando`: rieseguirlo potrebbe
 * cambiare qualcosa.
 */
export function connessione(riga: string): string | undefined {
  const comando = riga.trim();
  // Più comandi in uno, o testo che la shell trasformerebbe.
  if (/[;|&<>`\n]|\$\(/.test(comando)) return undefined;
  const [programma, ...argomenti] = comando.match(/(?:"[^"]*"|'[^']*'|[^\s"'])+/g) ?? [];
  const nome = programma?.replace(/\.exe$/i, "").toLowerCase();
  const valido = {
    ssh: () => entra(argomenti),
    mosh: () => entra(argomenti),
    telnet: () => argomenti.length > 0,
    docker: () => /^(compose .*)?exec /.test(argomenti.join(" ")) && finisceConShell(argomenti),
    kubectl: () => argomenti.includes("exec") && finisceConShell(argomenti),
    wsl: () => /^((-d|--distribution|-u|--user|--cd) \S+ ?|~ ?)*$/.test(argomenti.join(" ")),
  }[nome ?? ""];
  return valido?.() ? comando : undefined;
}

/** Vero se gli argomenti di ssh aprono una shell, o tmux e simili, sul server. */
function entra(argomenti: string[]): boolean {
  let indice = 0;
  let server = false;
  while (indice < argomenti.length) {
    const argomento = argomenti[indice];
    if (argomento.startsWith("-")) indice += OPZIONI_SSH.test(argomento) ? 2 : 1;
    else if (!server) {
      server = true;
      indice++;
    } else break;
  }
  const remoto = argomenti.slice(indice).join(" ").replace(/^(["'])(.*)\1$/, "$2");
  return server && (!remoto || SHELL.test(remoto) || /^(tmux|screen|byobu)( [\w -]*)?$/.test(remoto));
}

/** Vero se l'unica cosa eseguita nel container è una shell. */
function finisceConShell(argomenti: string[]): boolean {
  const inizio = argomenti.findIndex((argomento) => /^(\S*\/)?(ba|z|fi|a|da|k)?sh$/.test(argomento));
  if (inizio < 0) return false;
  // Prima della shell ci sono opzioni e il container, non un altro programma.
  const prima = argomenti.slice(argomenti.indexOf("exec") + 1, inizio);
  const senzaOpzioni = prima.filter(
    (argomento, indice) =>
      !argomento.startsWith("-") &&
      !/^(-[a-z]*[ucnwe]|--(user|workdir|env|container|namespace|index|context))$/.test(
        prima[indice - 1] ?? "",
      ),
  );
  return senzaOpzioni.length === 1 && SHELL.test(argomenti.slice(inizio).join(" "));
}
