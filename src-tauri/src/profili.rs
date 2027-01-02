//! Le shell che si possono aprire: PowerShell e le distribuzioni WSL.

use std::path::{Path, PathBuf};

use crate::sudo;
use base64::prelude::{Engine, BASE64_STANDARD};
use portable_pty::CommandBuilder;
use serde::{Deserialize, Serialize};
use winreg::{enums::HKEY_CURRENT_USER, RegKey};

#[derive(Serialize, Deserialize)]
#[serde(tag = "tipo", rename_all = "lowercase")]
pub enum Profilo {
    /// Windows PowerShell 5.1, che c'è in ogni Windows.
    PowerShell,
    /// PowerShell 7, da installare a parte: suggerisce i comandi della cronologia.
    PowerShell7,
    /// PowerShell, 7 o 5.1, con i permessi di amministratore.
    Amministratore {
        sette: bool,
    },
    Wsl {
        distribuzione: String,
    },
    /// Un container Docker attivo, raggiunto dal `docker` di una distribuzione WSL.
    Docker {
        distribuzione: String,
        contenitore: String,
    },
}

/// Va nella cartella `$1`, se c'è ancora, e avvia bash se il container lo ha,
/// altrimenti sh: le immagini alpine hanno solo sh.
const SHELL_CONTAINER: &str = r#"[ -n "$1" ] && cd -- "$1" 2>/dev/null; if command -v bash >/dev/null 2>&1; then exec bash; else exec sh; fi"#;

/// Senza finestra di console: Airix è un'applicazione grafica.
const SENZA_CONSOLE: u32 = 0x0800_0000;

/// Aggiunto al prompt di PowerShell, dopo il profilo dell'utente. A ogni prompt
/// comunica, come in Windows Terminal, il codice d'uscita del comando appena
/// finito (OSC 133;D), la cartella corrente (OSC 9;9), il titolo
/// `utente@computer: cartella` (OSC 2), che dopo un `ssh` dice ad Airix di
/// essere tornati su questo computer, e l'inizio del prompt (OSC 133;A). Un Invio a vuoto non aggiunge nulla allo storico: lì non è
/// finito nessun comando.
///
/// Tab mostra l'elenco dei suggerimenti invece di provarli uno alla volta, se il
/// profilo non gli ha già dato un altro compito.
const INTEGRAZIONE_POWERSHELL: &str = r#"
if (Get-Command Set-PSReadLineKeyHandler -ErrorAction Ignore) {
  $tab = Get-PSReadLineKeyHandler | Where-Object { $_.Key -eq 'Tab' }
  if ($tab.Function -eq 'TabCompleteNext') { Set-PSReadLineKeyHandler -Key Tab -Function MenuComplete }
  Remove-Variable tab
}
$global:__AirixPrompt = $function:prompt
$global:__AirixStoria = $null
function global:prompt {
  $riuscito = $?
  $codice = if ($riuscito) { 0 } elseif ($global:LASTEXITCODE) { $global:LASTEXITCODE } else { 1 }
  $e = [char]27
  $segnale = ''
  $ultimo = (Get-History -Count 1).Id
  if ($null -ne $ultimo -and $ultimo -ne $global:__AirixStoria) {
    $segnale += "$e]133;D;$codice$e\"
  }
  $global:__AirixStoria = $ultimo
  $cartella = $executionContext.SessionState.Path.CurrentLocation
  if ($cartella.Provider.Name -eq 'FileSystem') {
    $segnale += "$e]9;9;`"$($cartella.ProviderPath)`"$e\"
  }
  $segnale += "$e]2;$env:USERNAME@$env:COMPUTERNAME`: $cartella$e\"
  $segnale += "$e]133;A$e\"
  $segnale + (& $global:__AirixPrompt)
}
"#;

/// Lo stesso per bash, in `PROMPT_COMMAND`: codice d'uscita (OSC 133;D), cartella
/// (OSC 7), titolo (OSC 2) e inizio del prompt (OSC 133;A). `HISTCMD` cambia solo quando si
/// esegue un comando. La prima volta Tab impara a mostrare l'elenco dei suggerimenti
/// e a scorrerlo, se `.inputrc` o `.bashrc` non gli hanno dato un altro compito.
const INTEGRAZIONE_BASH: &str = concat!(
    r#"__airix_esito=$?; "#,
    r#"if [ "$HISTCMD" != "${__airix_storia-}" ]; then "#,
    r#"[ -n "${__airix_storia-}" ] && printf '\033]133;D;%s\033\\' "$__airix_esito"; "#,
    r#"__airix_storia=$HISTCMD; fi; "#,
    r#"if [ -z "${__airix_tab-}" ]; then __airix_tab=1; "#,
    r#"case "$(bind -p 2>/dev/null)" in *'"\C-i": complete'$'\n'*) "#,
    r#"bind 'set show-all-if-ambiguous on'; bind 'set menu-complete-display-prefix on'; "#,
    r#"bind 'set colored-stats on'; bind 'TAB: menu-complete'; "#,
    r#"bind '"\e[Z": menu-complete-backward' ;; esac 2>/dev/null; fi; "#,
    r#"printf '\033]7;file://%s%s\033\\\033]2;%s@%s: %s\033\\\033]133;A\033\\' "#,
    r#""$HOSTNAME" "$PWD" "$USER" "$HOSTNAME" "$PWD""#,
);

impl Profilo {
    /// Il comando che avvia la shell in `cartella`, se c'è, altrimenti in
    /// `casa`, la cartella personale dell'utente su Windows.
    pub fn comando(&self, casa: Option<&Path>, cartella: Option<&str>) -> CommandBuilder {
        match self {
            Profilo::PowerShell | Profilo::PowerShell7 | Profilo::Amministratore { .. } => {
                let sette = matches!(
                    self,
                    Profilo::PowerShell7 | Profilo::Amministratore { sette: true }
                );
                let programma = if sette {
                    powershell7().unwrap_or("pwsh.exe".into())
                } else {
                    sudo::sistema(r"WindowsPowerShell\v1.0\powershell.exe")
                };
                let mut comando = if let Profilo::Amministratore { .. } = self {
                    // Windows chiede conferma, poi la shell usa questo terminale.
                    let mut comando = CommandBuilder::new(sudo::programma());
                    comando.arg("--inline");
                    comando.arg(programma);
                    comando
                } else {
                    CommandBuilder::new(programma)
                };
                // In base64, UTF-16: le virgolette dello script non passano intatte
                // sulla riga di comando di Windows.
                let script: Vec<u8> = INTEGRAZIONE_POWERSHELL
                    .encode_utf16()
                    .flat_map(u16::to_le_bytes)
                    .collect();
                let script = BASE64_STANDARD.encode(script);
                comando.args(["-NoLogo", "-NoExit", "-EncodedCommand", &script]);
                // Una cartella salvata in un layout può non esserci più.
                match cartella.map(Path::new).filter(|cartella| cartella.is_dir()) {
                    Some(cartella) => comando.cwd(cartella),
                    None => casa.into_iter().for_each(|casa| comando.cwd(casa)),
                }
                comando
            }
            Profilo::Wsl { distribuzione } => {
                let mut comando = CommandBuilder::new("wsl.exe");
                comando.args([
                    "--distribution",
                    distribuzione,
                    "--cd",
                    cartella.unwrap_or("~"),
                ]);
                passa_integrazione(&mut comando);
                if let Some(casa) = casa {
                    comando.cwd(casa);
                }
                comando
            }
            Profilo::Docker {
                distribuzione,
                contenitore,
            } => {
                let mut comando = CommandBuilder::new("wsl.exe");
                // `--exec` passa gli argomenti a docker senza una shell in mezzo.
                comando.args(["--distribution", distribuzione, "--exec", "docker", "exec"]);
                // `-e` senza valore copia la variabile da Linux, che la ha da WSLENV.
                comando.args(["--interactive", "--tty", "--env", "PROMPT_COMMAND"]);
                comando.args([contenitore.as_str(), "sh", "-c", SHELL_CONTAINER, "sh"]);
                comando.arg(cartella.unwrap_or_default());
                passa_integrazione(&mut comando);
                if let Some(casa) = casa {
                    comando.cwd(casa);
                }
                comando
            }
        }
    }
}

/// Passa a Linux l'integrazione con bash: WSLENV dice quali variabili di
/// Windows arrivano di là.
fn passa_integrazione(comando: &mut CommandBuilder) {
    let wslenv = match std::env::var("WSLENV") {
        Ok(altre) if !altre.is_empty() => format!("{altre}:PROMPT_COMMAND/u"),
        _ => "PROMPT_COMMAND/u".into(),
    };
    comando.env("WSLENV", wslenv);
    comando.env("PROMPT_COMMAND", INTEGRAZIONE_BASH);
}

/// Un container attivo, come lo mostra la scelta della shell.
#[derive(Serialize)]
pub struct Contenitore {
    nome: String,
    immagine: String,
    /// Il progetto di docker compose, se il container ne fa parte.
    progetto: Option<String>,
    stato: String,
}

/// I container attivi di ogni distribuzione WSL già avviata, a partire da
/// `docker ps`. Le distribuzioni spente non si avviano solo per guardarci
/// dentro, e quelle senza Docker non ne hanno.
#[tauri::command]
pub async fn elenca_contenitori() -> Vec<(String, Vec<Contenitore>)> {
    tauri::async_runtime::spawn_blocking(|| {
        let accese = distribuzioni_accese();
        distribuzioni_wsl()
            .into_iter()
            .filter(|distribuzione| accese.contains(distribuzione))
            .map(|distribuzione| {
                let contenitori = contenitori_di(&distribuzione);
                (distribuzione, contenitori)
            })
            .filter(|(_, contenitori)| !contenitori.is_empty())
            .collect()
    })
    .await
    .unwrap_or_default()
}

fn esegui(programma: &str, argomenti: &[&str]) -> Option<Vec<u8>> {
    use std::os::windows::process::CommandExt;
    let uscita = std::process::Command::new(programma)
        .args(argomenti)
        .creation_flags(SENZA_CONSOLE)
        .stdin(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .output()
        .ok()?;
    uscita.status.success().then_some(uscita.stdout)
}

/// Le distribuzioni in esecuzione. wsl.exe scrive in UTF-16.
fn distribuzioni_accese() -> Vec<String> {
    let Some(byte) = esegui("wsl.exe", &["--list", "--running", "--quiet"]) else {
        return Vec::new();
    };
    let caratteri: Vec<u16> = byte
        .as_chunks::<2>()
        .0
        .iter()
        .map(|coppia| u16::from_le_bytes(*coppia))
        .collect();
    String::from_utf16_lossy(&caratteri)
        .lines()
        .map(|riga| {
            riga.trim_matches(|c: char| c.is_whitespace() || c == '\0')
                .to_string()
        })
        .filter(|riga| !riga.is_empty())
        .collect()
}

fn contenitori_di(distribuzione: &str) -> Vec<Contenitore> {
    let argomenti = [
        "--distribution",
        distribuzione,
        "--exec",
        "docker",
        "ps",
        "--format",
        "{{json .}}",
    ];
    let Some(byte) = esegui("wsl.exe", &argomenti) else {
        return Vec::new();
    };
    let mut contenitori: Vec<Contenitore> = String::from_utf8_lossy(&byte)
        .lines()
        .filter_map(|riga| serde_json::from_str::<serde_json::Value>(riga).ok())
        .filter_map(|dati| {
            let testo = |chiave: &str| dati.get(chiave)?.as_str().map(str::to_string);
            // Le etichette arrivano come "chiave=valore,chiave=valore".
            let progetto = testo("Labels").and_then(|etichette| {
                etichette.split(',').find_map(|etichetta| {
                    etichetta
                        .strip_prefix("com.docker.compose.project=")
                        .map(str::to_string)
                })
            });
            Some(Contenitore {
                nome: testo("Names")?,
                immagine: testo("Image").unwrap_or_default(),
                progetto,
                stato: testo("Status").unwrap_or_default(),
            })
        })
        .collect();
    contenitori.sort_by(|a, b| (&a.progetto, &a.nome).cmp(&(&b.progetto, &b.nome)));
    contenitori
}

/// Il nome di questo computer: una shell su un altro nome è su un'altra macchina.
#[tauri::command]
pub fn nome_computer() -> String {
    std::env::var("COMPUTERNAME").unwrap_or_default()
}

#[tauri::command]
pub fn elenca_profili() -> Vec<Profilo> {
    let wsl = distribuzioni_wsl()
        .into_iter()
        .map(|distribuzione| Profilo::Wsl { distribuzione });
    let sette = powershell7().map(|_| Profilo::PowerShell7);
    sette
        .into_iter()
        .chain([Profilo::PowerShell])
        .chain(wsl)
        .collect()
}

/// Dove sta PowerShell 7, se è installato: nel PATH o nella cartella del suo
/// installer. Quello del Microsoft Store è un alias, che `exists` non vede
/// perché prova a seguirlo.
fn powershell7() -> Option<PathBuf> {
    let path = std::env::var_os("PATH").unwrap_or_default();
    let installer = std::env::var_os("ProgramFiles")
        .map(|programmi| Path::new(&programmi).join(r"PowerShell\7"));
    std::env::split_paths(&path)
        .chain(installer)
        .map(|cartella| cartella.join("pwsh.exe"))
        .find(|programma| programma.is_absolute() && programma.symlink_metadata().is_ok())
}

/// Si leggono dal registro perché `wsl.exe --list` è lento. Senza WSL la chiave
/// non esiste e l'elenco è vuoto.
fn distribuzioni_wsl() -> Vec<String> {
    const CHIAVE: &str = r"Software\Microsoft\Windows\CurrentVersion\Lxss";
    let Ok(lxss) = RegKey::predef(HKEY_CURRENT_USER).open_subkey(CHIAVE) else {
        return Vec::new();
    };
    let mut nomi: Vec<String> = lxss
        .enum_keys()
        .flatten()
        .filter_map(|id| {
            lxss.open_subkey(id)
                .ok()?
                .get_value("DistributionName")
                .ok()
        })
        // Quelle interne di Docker Desktop non hanno una shell da usare.
        .filter(|nome: &String| !nome.starts_with("docker-desktop"))
        .collect();
    nomi.sort();
    nomi
}
