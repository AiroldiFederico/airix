//! Le shell che si possono aprire: PowerShell e le distribuzioni WSL.

use std::path::Path;

use base64::prelude::{Engine, BASE64_STANDARD};
use portable_pty::CommandBuilder;
use serde::{Deserialize, Serialize};
use winreg::{enums::HKEY_CURRENT_USER, RegKey};

#[derive(Serialize, Deserialize)]
#[serde(tag = "tipo", rename_all = "lowercase")]
pub enum Profilo {
    PowerShell,
    Wsl { distribuzione: String },
}

/// Aggiunto al prompt di PowerShell, dopo il profilo dell'utente. A ogni prompt
/// comunica, come in Windows Terminal, il codice d'uscita del comando appena
/// finito (OSC 133;D), la cartella corrente (OSC 9;9), il titolo
/// `utente@computer: cartella` (OSC 2), che dopo un `ssh` dice ad Airix di
/// essere tornati su questo computer, e l'inizio del prompt (OSC 133;A). Un Invio a vuoto non aggiunge nulla allo storico: lì non è
/// finito nessun comando.
const INTEGRAZIONE_POWERSHELL: &str = r#"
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
/// esegue un comando.
const INTEGRAZIONE_BASH: &str = concat!(
    r#"__airix_esito=$?; "#,
    r#"if [ "$HISTCMD" != "${__airix_storia-}" ]; then "#,
    r#"[ -n "${__airix_storia-}" ] && printf '\033]133;D;%s\033\\' "$__airix_esito"; "#,
    r#"__airix_storia=$HISTCMD; fi; "#,
    r#"printf '\033]7;file://%s%s\033\\\033]2;%s@%s: %s\033\\\033]133;A\033\\' "#,
    r#""$HOSTNAME" "$PWD" "$USER" "$HOSTNAME" "$PWD""#,
);

impl Profilo {
    /// Il comando che avvia la shell in `cartella`, se c'è, altrimenti in
    /// `casa`, la cartella personale dell'utente su Windows.
    pub fn comando(&self, casa: Option<&Path>, cartella: Option<&str>) -> CommandBuilder {
        match self {
            Profilo::PowerShell => {
                let mut comando = CommandBuilder::new("powershell.exe");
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
                // WSLENV dice quali variabili di Windows passare a Linux.
                let wslenv = match std::env::var("WSLENV") {
                    Ok(altre) if !altre.is_empty() => format!("{altre}:PROMPT_COMMAND/u"),
                    _ => "PROMPT_COMMAND/u".into(),
                };
                comando.env("WSLENV", wslenv);
                comando.env("PROMPT_COMMAND", INTEGRAZIONE_BASH);
                if let Some(casa) = casa {
                    comando.cwd(casa);
                }
                comando
            }
        }
    }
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
    std::iter::once(Profilo::PowerShell).chain(wsl).collect()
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
