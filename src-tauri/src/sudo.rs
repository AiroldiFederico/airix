//! Il `sudo` di Windows 11, con cui un pannello può avere una shell da
//! amministratore anche se Airix non lo è. Va acceso nelle impostazioni di
//! Windows: qui si legge soltanto se lo è.

use std::path::PathBuf;
use std::ptr::{null, null_mut};

use serde::Serialize;
use windows_sys::w;
use windows_sys::Win32::UI::Shell::ShellExecuteW;
use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;
use winreg::{enums::HKEY_LOCAL_MACHINE, RegKey};

/// La modalità "Inline": la shell resta nel terminale da cui parte `sudo`. Le
/// altre aprono una finestra nuova (1) o non lasciano scrivere (2).
const INLINE: u32 = 3;

#[derive(Serialize)]
#[serde(rename_all = "lowercase")]
pub enum StatoSudo {
    Pronto,
    /// Spento, o acceso in una modalità che non resta nel pannello.
    Spento,
    /// Questa versione di Windows non lo ha.
    Assente,
}

/// Il percorso intero: una copia in un'altra cartella del PATH non va avviata.
pub fn programma() -> PathBuf {
    sistema("sudo.exe")
}

/// Un programma nella cartella di sistema di Windows.
pub fn sistema(nome: &str) -> PathBuf {
    let windows = std::env::var_os("SystemRoot").unwrap_or(r"C:\Windows".into());
    PathBuf::from(windows).join("System32").join(nome)
}

#[tauri::command]
pub fn stato_sudo() -> StatoSudo {
    if !programma().is_file() {
        return StatoSudo::Assente;
    }
    let valore = |chiave: &str| {
        RegKey::predef(HKEY_LOCAL_MACHINE)
            .open_subkey(chiave)
            .and_then(|chiave| chiave.get_value::<u32, _>("Enabled"))
            .ok()
    };
    let scelta = valore(r"SOFTWARE\Microsoft\Windows\CurrentVersion\Sudo").unwrap_or(0);
    // Un'azienda può limitarlo con un criterio.
    let limite = valore(r"SOFTWARE\Policies\Microsoft\Windows\Sudo").unwrap_or(INLINE);
    if scelta.min(limite) == INLINE {
        StatoSudo::Pronto
    } else {
        StatoSudo::Spento
    }
}

/// Apre la pagina delle impostazioni di Windows in cui si accende `sudo`.
#[tauri::command]
pub fn apri_impostazioni_sudo() {
    unsafe {
        ShellExecuteW(
            null_mut(),
            null(),
            w!("ms-settings:developers"),
            null(),
            null(),
            SW_SHOWNORMAL,
        );
    }
}
