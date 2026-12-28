//! Le password nel Gestore credenziali di Windows, che le cifra per l'utente.
//! Il WebView ne conosce solo i nomi: la password salvata passa da qui alla
//! shell senza tornare all'interfaccia.

use std::ptr::null_mut;
use std::slice;

use tauri::{AppHandle, State};
use windows_sys::Win32::Foundation::{GetLastError, ERROR_NOT_FOUND};
use windows_sys::Win32::Security::Credentials::{
    CredDeleteW, CredEnumerateW, CredFree, CredReadW, CredWriteW, CREDENTIALW,
    CRED_MAX_CREDENTIAL_BLOB_SIZE, CRED_PERSIST_LOCAL_MACHINE, CRED_TYPE_GENERIC,
};

use crate::lingua::testo as tradotto;
use crate::terminale::Terminali;

/// Come cominciano i nomi delle credenziali: "Airix/", o "Airix sviluppo/" per
/// la versione di sviluppo, che così non tocca quelle dell'app installata.
fn prefisso(app: &AppHandle) -> String {
    let nome = app.config().product_name.as_deref().unwrap_or("Airix");
    format!("{nome}/")
}

/// I nomi delle password salvate, in ordine alfabetico.
#[tauri::command]
pub fn elenca_password(app: AppHandle) -> Result<Vec<String>, String> {
    elenca(&prefisso(&app))
}

/// Salva una password; se il nome c'è già la sostituisce.
#[tauri::command]
pub fn salva_password(app: AppHandle, nome: String, password: String) -> Result<(), String> {
    salva(&prefisso(&app), &nome, &password)
}

#[tauri::command]
pub fn elimina_password(app: AppHandle, nome: String) -> Result<(), String> {
    elimina(&prefisso(&app), &nome)
}

/// Scrive la password nel terminale `id`, senza Invio.
#[tauri::command]
pub fn inserisci_password(
    app: AppHandle,
    terminali: State<Terminali>,
    id: u32,
    nome: String,
) -> Result<(), String> {
    let password = leggi(&prefisso(&app), &nome)?;
    terminali.scrivi(id, password.into_bytes());
    Ok(())
}

fn elenca(prefisso: &str) -> Result<Vec<String>, String> {
    let filtro = utf16(&format!("{prefisso}*"));
    let mut quante = 0;
    let mut credenziali: *mut *mut CREDENTIALW = null_mut();
    if unsafe { CredEnumerateW(filtro.as_ptr(), 0, &mut quante, &mut credenziali) } == 0 {
        return match unsafe { GetLastError() } {
            ERROR_NOT_FOUND => Ok(Vec::new()),
            codice => Err(errore(codice)),
        };
    }
    let mut nomi: Vec<String> = unsafe { slice::from_raw_parts(credenziali, quante as usize) }
        .iter()
        .map(|&credenziale| unsafe { &*credenziale })
        .filter(|credenziale| credenziale.Type == CRED_TYPE_GENERIC)
        .filter_map(|credenziale| {
            let nome = unsafe { testo(credenziale.TargetName) };
            nome.strip_prefix(prefisso).map(str::to_owned)
        })
        .collect();
    unsafe { CredFree(credenziali.cast()) };
    nomi.sort_by_key(|nome| nome.to_lowercase());
    Ok(nomi)
}

fn salva(prefisso: &str, nome: &str, password: &str) -> Result<(), String> {
    if nome.is_empty() || password.is_empty() {
        return Err(tradotto([
            "servono un nome e una password",
            "a name and a password are required",
            "il faut un nom et un mot de passe",
            "se necesitan un nombre y una contraseña",
        ])
        .into());
    }
    // Un a capo la eseguirebbe come comando; gli altri sono tasti, come Ctrl+C.
    if nome.chars().chain(password.chars()).any(char::is_control) {
        return Err(tradotto([
            "non può contenere a capo o altri caratteri di controllo",
            "it cannot contain line breaks or other control characters",
            "il ne peut pas contenir de sauts de ligne ni d'autres caractères de contrôle",
            "no puede contener saltos de línea ni otros caracteres de control",
        ])
        .into());
    }
    // In UTF-16, come fanno Windows e gli altri programmi.
    let mut byte: Vec<u8> = password
        .encode_utf16()
        .flat_map(|unita| unita.to_le_bytes())
        .collect();
    if byte.len() > CRED_MAX_CREDENTIAL_BLOB_SIZE as usize {
        return Err(tradotto([
            "la password è troppo lunga per il Gestore credenziali",
            "the password is too long for Credential Manager",
            "le mot de passe est trop long pour le Gestionnaire d'identification",
            "la contraseña es demasiado larga para el Administrador de credenciales",
        ])
        .into());
    }
    let mut destinazione = utf16(&format!("{prefisso}{nome}"));
    let mut utente = utf16(nome);
    let credenziale = CREDENTIALW {
        Type: CRED_TYPE_GENERIC,
        TargetName: destinazione.as_mut_ptr(),
        CredentialBlobSize: byte.len() as u32,
        CredentialBlob: byte.as_mut_ptr(),
        // Resta su questo computer, senza seguire i profili di dominio.
        Persist: CRED_PERSIST_LOCAL_MACHINE,
        UserName: utente.as_mut_ptr(),
        ..Default::default()
    };
    esito(unsafe { CredWriteW(&credenziale, 0) })
}

fn elimina(prefisso: &str, nome: &str) -> Result<(), String> {
    let destinazione = utf16(&format!("{prefisso}{nome}"));
    esito(unsafe { CredDeleteW(destinazione.as_ptr(), CRED_TYPE_GENERIC, 0) })
}

fn leggi(prefisso: &str, nome: &str) -> Result<String, String> {
    let destinazione = utf16(&format!("{prefisso}{nome}"));
    let mut trovata: *mut CREDENTIALW = null_mut();
    esito(unsafe { CredReadW(destinazione.as_ptr(), CRED_TYPE_GENERIC, 0, &mut trovata) })?;
    let credenziale = unsafe { &*trovata };
    let byte = if credenziale.CredentialBlob.is_null() {
        &[]
    } else {
        unsafe {
            slice::from_raw_parts(
                credenziale.CredentialBlob,
                credenziale.CredentialBlobSize as usize,
            )
        }
    };
    let unita: Vec<u16> = byte
        .as_chunks::<2>()
        .0
        .iter()
        .map(|&coppia| u16::from_le_bytes(coppia))
        .collect();
    unsafe { CredFree(trovata.cast()) };
    // Dal Gestore credenziali di Windows si può cambiare a mano: si ricontrolla.
    String::from_utf16(&unita)
        .ok()
        .filter(|password| !password.chars().any(char::is_control))
        .ok_or_else(|| {
            tradotto([
                "la password salvata non è un testo valido",
                "the saved password is not valid text",
                "le mot de passe enregistré n'est pas un texte valide",
                "la contraseña guardada no es un texto válido",
            ])
            .into()
        })
}

fn esito(riuscito: i32) -> Result<(), String> {
    if riuscito != 0 {
        return Ok(());
    }
    Err(errore(unsafe { GetLastError() }))
}

fn errore(codice: u32) -> String {
    match codice {
        ERROR_NOT_FOUND => tradotto([
            "la password non c'è più nel Gestore credenziali",
            "the password is no longer in Credential Manager",
            "le mot de passe n'est plus dans le Gestionnaire d'identification",
            "la contraseña ya no está en el Administrador de credenciales",
        ])
        .into(),
        _ => std::io::Error::from_raw_os_error(codice as i32).to_string(),
    }
}

/// Il testo come lo vuole Windows, con lo zero in fondo.
fn utf16(testo: &str) -> Vec<u16> {
    testo.encode_utf16().chain(Some(0)).collect()
}

/// Il testo di una stringa di Windows; vuoto se è nulla.
///
/// # Safety
/// `inizio` è nullo o punta a una stringa che finisce con uno zero.
unsafe fn testo(inizio: *const u16) -> String {
    if inizio.is_null() {
        return String::new();
    }
    let lunghezza = (0..).take_while(|&i| *inizio.add(i) != 0).count();
    String::from_utf16_lossy(slice::from_raw_parts(inizio, lunghezza))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn salva_legge_ed_elimina() {
        let prefisso = format!("Airix test {}/", std::process::id());
        assert_eq!(elenca(&prefisso).unwrap(), Vec::<String>::new());

        salva(&prefisso, "server", "prima").unwrap();
        salva(&prefisso, "server", "pàss €😀 \"$x").unwrap();
        salva(&prefisso, "Altra", "x").unwrap();
        let nomi = elenca(&prefisso);
        let letta = leggi(&prefisso, "server");
        let eliminate = [elimina(&prefisso, "server"), elimina(&prefisso, "Altra")];

        assert_eq!(nomi.unwrap(), ["Altra", "server"]);
        assert_eq!(letta.unwrap(), "pàss €😀 \"$x");
        assert!(eliminate.iter().all(Result::is_ok));
        assert!(leggi(&prefisso, "server").is_err());
    }

    #[test]
    fn rifiuta_cio_che_non_va_scritto_nella_shell() {
        for password in ["", "a\rb", "a\nb", "\x03"] {
            assert!(salva("Airix test/", "no", password).is_err());
        }
        assert!(salva("Airix test/", "no", &"a".repeat(1281)).is_err());
    }
}
