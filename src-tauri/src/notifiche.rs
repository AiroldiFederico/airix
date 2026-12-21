//! Notifiche di Windows, per i comandi che finiscono mentre Airix è in secondo piano.

use tauri::AppHandle;
use tauri_plugin_notification::NotificationExt;

#[tauri::command]
pub fn notifica(app: AppHandle, titolo: String, testo: String) -> Result<(), String> {
    app.notification()
        .builder()
        .title(titolo)
        .body(testo)
        .show()
        .map_err(|errore| errore.to_string())
}
