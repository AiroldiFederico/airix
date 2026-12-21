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

/// Aggiunto al prompt di PowerShell, dopo il profilo dell'utente: a ogni prompt
/// comunica la cartella corrente con OSC 9;9, come in Windows Terminal.
const INTEGRAZIONE_POWERSHELL: &str = r#"
$global:__AirixPrompt = $function:prompt
function global:prompt {
  $cartella = $executionContext.SessionState.Path.CurrentLocation
  $segnale = ''
  if ($cartella.Provider.Name -eq 'FileSystem') {
    $segnale = "$([char]27)]9;9;`"$($cartella.ProviderPath)`"$([char]27)\"
  }
  $segnale + (& $global:__AirixPrompt)
}
"#;

/// Per bash: a ogni prompt comunica la cartella corrente con OSC 7.
const INTEGRAZIONE_BASH: &str = r#"printf '\033]7;file://%s%s\033\\' "$HOSTNAME" "$PWD""#;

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
