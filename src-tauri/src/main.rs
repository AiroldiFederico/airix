// Evita la finestra di console aggiuntiva nella versione finale.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod aggiornamenti;
mod appunti;
mod caratteri;
mod notifiche;
mod password;
mod profili;
mod tendina;
mod terminale;

fn main() {
    // Chi avvia Airix può avergli passato "ignora Ctrl+C", che le shell
    // erediterebbero: Ctrl+C non interromperebbe più i programmi.
    unsafe { windows_sys::Win32::System::Console::SetConsoleCtrlHandler(None, 0) };

    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_notification::init())
        .manage(terminale::Terminali::default())
        .manage(tendina::Tendina::default())
        .invoke_handler(tauri::generate_handler![
            aggiornamenti::cerca_aggiornamento,
            aggiornamenti::installa_aggiornamento,
            appunti::copia,
            appunti::incolla,
            caratteri::caratteri_installati,
            notifiche::notifica,
            password::elenca_password,
            password::salva_password,
            password::elimina_password,
            password::inserisci_password,
            profili::elenca_profili,
            profili::elenca_contenitori,
            profili::nome_computer,
            terminale::apri_terminale,
            terminale::scrivi_terminale,
            terminale::ridimensiona_terminale,
            terminale::chiudi_terminale,
            tendina::imposta_tendina,
        ])
        .run(tauri::generate_context!())
        .expect("errore durante l'avvio di Airix");
}
