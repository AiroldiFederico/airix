// Evita la finestra di console aggiuntiva nella versione finale.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod notifiche;
mod profili;
mod tendina;
mod terminale;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .manage(terminale::Terminali::default())
        .manage(tendina::Tendina::default())
        .invoke_handler(tauri::generate_handler![
            notifiche::notifica,
            profili::elenca_profili,
            terminale::apri_terminale,
            terminale::scrivi_terminale,
            terminale::ridimensiona_terminale,
            terminale::chiudi_terminale,
            tendina::imposta_tendina,
        ])
        .run(tauri::generate_context!())
        .expect("errore durante l'avvio di Airix");
}
