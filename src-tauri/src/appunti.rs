//! Gli appunti di Windows. Passano di qui e non dal WebView, che tratta la
//! pagina come un sito: chiede il permesso per leggerli e non sempre li scrive.

use tauri::AppHandle;
use tauri_plugin_clipboard_manager::ClipboardExt;

#[tauri::command]
pub fn copia(app: AppHandle, testo: String) -> Result<(), String> {
    app.clipboard()
        .write_text(testo)
        .map_err(|errore| errore.to_string())
}

/// Il testo negli appunti; vuoto se contengono altro, come un'immagine.
#[tauri::command]
pub fn incolla(app: AppHandle) -> String {
    app.clipboard().read_text().unwrap_or_default()
}
