//! Le shell che si possono aprire: PowerShell e le distribuzioni WSL.

use std::path::Path;

use portable_pty::CommandBuilder;
use serde::{Deserialize, Serialize};
use winreg::{enums::HKEY_CURRENT_USER, RegKey};

#[derive(Serialize, Deserialize)]
#[serde(tag = "tipo", rename_all = "lowercase")]
pub enum Profilo {
    PowerShell,
    Wsl { distribuzione: String },
}

impl Profilo {
    /// Il comando che avvia la shell nella cartella personale dell'utente.
    pub fn comando(&self, cartella: Option<&Path>) -> CommandBuilder {
        let mut comando = match self {
            Profilo::PowerShell => {
                let mut comando = CommandBuilder::new("powershell.exe");
                comando.arg("-NoLogo");
                comando
            }
            Profilo::Wsl { distribuzione } => {
                let mut comando = CommandBuilder::new("wsl.exe");
                comando.args(["--distribution", distribuzione, "--cd", "~"]);
                comando
            }
        };
        if let Some(cartella) = cartella {
            comando.cwd(cartella);
        }
        comando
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
