//! Gli appunti di Windows. Passano di qui e non dal WebView, che tratta la
//! pagina come un sito: chiede il permesso per leggerli e non sempre li scrive.

use std::fs::{self, File};
use std::io::BufWriter;
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use arboard::{Clipboard, ImageData};
use tauri::AppHandle;
use tauri_plugin_clipboard_manager::ClipboardExt;

use crate::lingua::testo;
use crate::profili::Profilo;

/// Dopo quanto si eliminano le immagini incollate.
const DURATA_IMMAGINI: Duration = Duration::from_secs(7 * 24 * 60 * 60);

#[tauri::command]
pub fn copia(app: AppHandle, testo: String) -> Result<(), String> {
    app.clipboard()
        .write_text(testo)
        .map_err(|errore| errore.to_string())
}

/// Ciò che va scritto nella shell di `profilo` per incollare gli appunti: il
/// testo o, se non c'è, i percorsi dei file copiati, o quello di un PNG in cui
/// si salva l'immagine. Un terminale trasporta solo testo, ma programmi come
/// Claude Code dal percorso allegano l'immagine. Vuoto se non c'è nulla.
// In un altro thread: salvare un'immagine grande non deve fermare la finestra.
#[tauri::command(async)]
pub fn incolla(app: AppHandle, profilo: Profilo) -> Result<String, String> {
    match app.clipboard().read_text() {
        Ok(testo) if !testo.is_empty() => return Ok(testo),
        _ => {}
    }
    let mut appunti = Clipboard::new().map_err(|errore| errore.to_string())?;
    let copiati = appunti.get().file_list().unwrap_or_default();
    let immagine = if copiati.is_empty() {
        appunti.get_image().ok()
    } else {
        None
    };
    if copiati.is_empty() && immagine.is_none() {
        return Ok(String::new());
    }
    if matches!(profilo, Profilo::Docker { .. }) {
        return Err(testo([
            "il container non vede i file di Windows",
            "the container cannot see Windows files",
            "le conteneur ne voit pas les fichiers de Windows",
            "el contenedor no ve los archivos de Windows",
        ])
        .into());
    }
    let file = match immagine {
        Some(immagine) => {
            vec![salva(&immagine).map_err(|errore| {
                format!(
                    "{}, {errore}",
                    testo([
                        "immagine non salvata",
                        "image not saved",
                        "image non enregistrée",
                        "imagen no guardada"
                    ])
                )
            })?]
        }
        None => copiati,
    };
    let percorsi: Vec<String> = file
        .iter()
        .map(|file| per_la_shell(&file.to_string_lossy(), &profilo))
        .collect();
    Ok(percorsi.join(" "))
}

/// Salva l'immagine in un PNG nella cartella temporanea, da cui toglie le
/// immagini vecchie.
fn salva(immagine: &ImageData) -> Result<PathBuf, Box<dyn std::error::Error>> {
    let cartella = std::env::temp_dir().join("Airix");
    fs::create_dir_all(&cartella)?;
    elimina_vecchie(&cartella);
    let adesso = SystemTime::now().duration_since(UNIX_EPOCH)?.as_millis();
    let percorso = cartella.join(format!("immagine-{adesso}.png"));
    let file = BufWriter::new(File::create_new(&percorso)?);
    let mut png = png::Encoder::new(file, immagine.width as u32, immagine.height as u32);
    png.set_color(png::ColorType::Rgba);
    png.set_depth(png::BitDepth::Eight);
    png.set_compression(png::Compression::Fast);
    let mut scrittore = png.write_header()?;
    scrittore.write_image_data(&immagine.bytes)?;
    scrittore.finish()?;
    Ok(percorso)
}

/// Solo quelle salvate da Airix; se una non si può eliminare, resta.
fn elimina_vecchie(cartella: &Path) {
    for file in fs::read_dir(cartella).into_iter().flatten().flatten() {
        let nome = file.file_name();
        let nome = nome.to_string_lossy();
        let vecchia = file
            .metadata()
            .and_then(|dati| dati.modified())
            .is_ok_and(|data| data.elapsed().is_ok_and(|eta| eta > DURATA_IMMAGINI));
        if vecchia && nome.starts_with("immagine-") && nome.ends_with(".png") {
            let _ = fs::remove_file(file.path());
        }
    }
}

/// Il percorso come lo vede la shell, tra apici se ha spazi o simboli.
fn per_la_shell(percorso: &str, profilo: &Profilo) -> String {
    let (percorso, apice) = match profilo {
        Profilo::PowerShell | Profilo::PowerShell7 | Profilo::Amministratore { .. } => {
            (percorso.to_owned(), "''")
        }
        Profilo::Wsl { distribuzione } | Profilo::Docker { distribuzione, .. } => {
            (in_linux(percorso, distribuzione), r"'\''")
        }
    };
    let semplice = |c: char| c.is_alphanumeric() || r"\/:._-~".contains(c);
    if percorso.chars().all(semplice) {
        percorso
    } else {
        format!("'{}'", percorso.replace('\'', apice))
    }
}

/// `C:\cartella` diventa `/mnt/c/cartella`, e i file della distribuzione
/// (`\\wsl.localhost\Ubuntu\home`) il loro percorso; gli altri restano così.
fn in_linux(percorso: &str, distribuzione: &str) -> String {
    for radice in [r"\\wsl.localhost\", r"\\wsl$\"] {
        let interno = percorso
            .strip_prefix(radice)
            .and_then(|resto| resto.strip_prefix(distribuzione))
            .filter(|resto| resto.starts_with('\\'));
        if let Some(interno) = interno {
            return interno.replace('\\', "/");
        }
    }
    match percorso.split_once(r":\") {
        Some((disco, resto)) if disco.len() == 1 => {
            let disco = disco.to_lowercase();
            format!("/mnt/{disco}/{}", resto.replace('\\', "/"))
        }
        _ => percorso.to_owned(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn percorsi_per_ogni_shell() {
        let wsl = Profilo::Wsl {
            distribuzione: "Ubuntu".into(),
        };
        for (percorso, powershell, linux) in [
            (r"C:\a\b.png", r"C:\a\b.png", "/mnt/c/a/b.png"),
            (
                r"D:\l'a b.png",
                r"'D:\l''a b.png'",
                r"'/mnt/d/l'\''a b.png'",
            ),
            (r"C:\$x;y", r"'C:\$x;y'", "'/mnt/c/$x;y'"),
        ] {
            assert_eq!(per_la_shell(percorso, &Profilo::PowerShell), powershell);
            assert_eq!(per_la_shell(percorso, &wsl), linux);
        }
        let interno = r"\\wsl.localhost\Ubuntu\home\fede\a.png";
        assert_eq!(per_la_shell(interno, &wsl), "/home/fede/a.png");
        let altra = r"\\wsl.localhost\Ubuntu-22\a";
        assert_eq!(in_linux(altra, "Ubuntu"), altra);
    }
}
