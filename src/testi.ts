/**
 * I testi dell'interfaccia: la chiave è l'italiano, seguono inglese, francese e
 * spagnolo. Le parti tra graffe, come `{nome}`, restano uguali in ogni lingua.
 * La guida sta in `guide/`, i testi di Rust in src-tauri/src/lingua.rs.
 */
export const TESTI = {
  // Parole usate in più punti
  "Chiudi": ["Close", "Fermer", "Cerrar"],
  "Cerca": ["Find", "Rechercher", "Buscar"],
  "Cerca…": ["Search…", "Rechercher…", "Buscar…"],
  "Nome": ["Name", "Nom", "Nombre"],
  "Password": ["Password", "Mot de passe", "Contraseña"],
  "Segnalibri": ["Bookmarks", "Favoris", "Marcadores"],
  "Nuovo segnalibro": ["New bookmark", "Nouveau favori", "Nuevo marcador"],
  "Invio salva · Esc annulla": ["Enter saves · Esc cancels", "Entrée enregistre · Échap annule", "Intro guarda · Esc cancela"],
  "Il pannello attivo non ha una shell: scegline una e riprova.": [
    "The active pane has no shell: choose one and try again.",
    "Le panneau actif n'a pas de shell : choisissez-en un et réessayez.",
    "El panel activo no tiene shell: elige una e inténtalo de nuevo.",
  ],
  "Sposta su": ["Move up", "Monter", "Subir"],
  "Sposta giù": ["Move down", "Descendre", "Bajar"],

  // Conferma di chiusura
  "Annulla": ["Cancel", "Annuler", "Cancelar"],
  "Chiudere il pannello?": ["Close the pane?", "Fermer le panneau ?", "¿Cerrar el panel?"],
  'Chiudere la sessione "{nome}"?': [
    'Close the session "{nome}"?',
    "Fermer la session « {nome} » ?",
    '¿Cerrar la sesión "{nome}"?',
  ],
  "Chiudere la finestra di Airix?": ["Close the Airix window?", "Fermer la fenêtre d'Airix ?", "¿Cerrar la ventana de Airix?"],
  "Shell aperte: {numero}": ["Open shells: {numero}", "Shells ouverts : {numero}", "Shells abiertas: {numero}"],
  "In esecuzione:": ["Running:", "En cours d'exécution :", "En ejecución:"],
  "Ciò che è in esecuzione si interrompe.": [
    "Anything still running will be stopped.",
    "Tout ce qui est en cours d'exécution sera interrompu.",
    "Lo que esté en ejecución se interrumpirá.",
  ],

  // Aggiornamenti
  "Hai già l'ultima versione, Airix {versione}.": [
    "You already have the latest version, Airix {versione}.",
    "Vous avez déjà la dernière version, Airix {versione}.",
    "Ya tienes la última versión, Airix {versione}.",
  ],
  "Impossibile cercare aggiornamenti: {errore}": [
    "Could not check for updates: {errore}",
    "Impossible de rechercher les mises à jour : {errore}",
    "No se han podido buscar actualizaciones: {errore}",
  ],
  "Aggiornamento disponibile": ["Update available", "Mise à jour disponible", "Actualización disponible"],
  "È disponibile Airix {versione}; ora hai la {attuale}.": [
    "Airix {versione} is available; you have {attuale}.",
    "Airix {versione} est disponible ; vous avez la {attuale}.",
    "Airix {versione} está disponible; ahora tienes la {attuale}.",
  ],
  "Airix si chiude, installa la versione nuova e si riapre: le shell aperte si chiudono.": [
    "Airix closes, installs the new version and reopens: open shells will be closed.",
    "Airix se ferme, installe la nouvelle version et se rouvre : les shells ouverts seront fermés.",
    "Airix se cierra, instala la nueva versión y vuelve a abrirse: las shells abiertas se cerrarán.",
  ],
  "Più tardi": ["Later", "Plus tard", "Más tarde"],
  "Aggiorna ora": ["Update now", "Mettre à jour", "Actualizar ahora"],
  "Scarico e installo…": ["Downloading and installing…", "Téléchargement et installation…", "Descargando e instalando…"],
  "Riprova": ["Try again", "Réessayer", "Reintentar"],
  "Aggiornamento non riuscito: {errore}": ["Update failed: {errore}", "Échec de la mise à jour : {errore}", "Error al actualizar: {errore}"],

  // Badge
  "Badge del pannello": ["Pane badge", "Badge du panneau", "Etiqueta del panel"],
  "PRODUZIONE": ["PRODUCTION", "PRODUCTION", "PRODUCCIÓN"],
  "Testo del badge": ["Badge text", "Texte du badge", "Texto de la etiqueta"],
  "Invio conferma · vuoto toglie il badge · Esc annulla": [
    "Enter confirms · empty removes the badge · Esc cancels",
    "Entrée confirme · vide retire le badge · Échap annule",
    "Intro confirma · vacío quita la etiqueta · Esc cancela",
  ],

  // Segnalibri nella barra
  "Nuovo segnalibro o gruppo, importa, esporta": [
    "New bookmark or group, import, export",
    "Nouveau favori ou groupe, importer, exporter",
    "Nuevo marcador o grupo, importar, exportar",
  ],
  "Nuovo gruppo": ["New group", "Nouveau groupe", "Nuevo grupo"],
  "Importa…": ["Import…", "Importer…", "Importar…"],
  "Esporta…": ["Export…", "Exporter…", "Exportar…"],
  "Lascia qui per portarlo fuori dai gruppi": [
    "Drop here to take it out of its group",
    "Déposez ici pour le sortir des groupes",
    "Suelta aquí para sacarlo de los grupos",
  ],
  "Nessun segnalibro: + per aggiungerne uno.": [
    "No bookmarks: use + to add one.",
    "Aucun favori : + pour en ajouter un.",
    "No hay marcadores: + para añadir uno.",
  ],
  "Nuovo segnalibro nel gruppo": ["New bookmark in group", "Nouveau favori dans le groupe", "Nuevo marcador en el grupo"],
  "Nuovo sottogruppo": ["New subgroup", "Nouveau sous-groupe", "Nuevo subgrupo"],
  "Rinomina gruppo": ["Rename group", "Renommer le groupe", "Renombrar grupo"],
  "Sposta in…": ["Move to…", "Déplacer vers…", "Mover a…"],
  "Elimina gruppo (il contenuto resta)": [
    "Delete group (keeps its contents)",
    "Supprimer le groupe (le contenu reste)",
    "Eliminar grupo (el contenido se conserva)",
  ],
  "Usa": ["Use", "Utiliser", "Usar"],
  "Scrivi senza eseguire": ["Type without running", "Écrire sans exécuter", "Escribir sin ejecutar"],
  "Rinomina": ["Rename", "Renommer", "Renombrar"],
  "Modifica…": ["Edit…", "Modifier…", "Editar…"],
  "Elimina": ["Delete", "Supprimer", "Eliminar"],
  "Fuori dai gruppi": ["Outside groups", "Hors des groupes", "Fuera de los grupos"],

  // Elenco e modulo dei segnalibri
  "Cartella": ["Folder", "Dossier", "Carpeta"],
  "Comando": ["Command", "Commande", "Comando"],
  "Connessione": ["Connection", "Connexion", "Conexión"],
  "ssh utente@server": ["ssh user@server", "ssh utilisateur@serveur", "ssh usuario@servidor"],
  "Cerca nei segnalibri": ["Search bookmarks", "Rechercher dans les favoris", "Buscar en los marcadores"],
  "+ Nuovo segnalibro": ["+ New bookmark", "+ Nouveau favori", "+ Nuevo marcador"],
  "Invio usa · Maiusc+Invio scrive senza eseguire · Canc elimina · Ctrl+N nuovo": [
    "Enter uses · Shift+Enter types without running · Del deletes · Ctrl+N new",
    "Entrée utilise · Maj+Entrée écrit sans exécuter · Suppr supprime · Ctrl+N nouveau",
    "Intro usa · Mayús+Intro escribe sin ejecutar · Supr elimina · Ctrl+N nuevo",
  ],
  "Nessun segnalibro: Ctrl+N o il pulsante qui sopra per aggiungerne uno.": [
    "No bookmarks: press Ctrl+N or the button above to add one.",
    "Aucun favori : Ctrl+N ou le bouton ci-dessus pour en ajouter un.",
    "No hay marcadores: Ctrl+N o el botón de arriba para añadir uno.",
  ],
  "Modifica segnalibro": ["Edit bookmark", "Modifier le favori", "Editar marcador"],
  "Come lo cercherai": ["What you will search for", "Comment vous le chercherez", "Cómo lo buscarás"],
  "Valore": ["Value", "Valeur", "Valor"],
  "Gruppo": ["Group", "Groupe", "Grupo"],
  "Facoltativo: per esempio Lavoro o Lavoro/Clienti": [
    "Optional: for example Work or Work/Clients",
    "Facultatif : par exemple Travail ou Travail/Clients",
    "Opcional: por ejemplo Trabajo o Trabajo/Clientes",
  ],
  "Invio salva · Esc annulla · Tab passa al campo successivo": [
    "Enter saves · Esc cancels · Tab moves to the next field",
    "Entrée enregistre · Échap annule · Tab passe au champ suivant",
    "Intro guarda · Esc cancela · Tab pasa al campo siguiente",
  ],
  "Con {segnaposto} nel valore il comando non parte da solo: il cursore si ferma lì e lo completi tu.": [
    "With {segnaposto} in the value the command does not run by itself: the cursor stops there for you to complete it.",
    "Avec {segnaposto} dans la valeur, la commande ne part pas toute seule : le curseur s'arrête là et vous la complétez.",
    "Con {segnaposto} en el valor el comando no se ejecuta solo: el cursor se detiene ahí para que lo completes.",
  ],
  "C'è già un segnalibro con questo nome: scegline un altro.": [
    "There is already a bookmark with this name: choose another.",
    "Un favori porte déjà ce nom : choisissez-en un autre.",
    "Ya hay un marcador con este nombre: elige otro.",
  ],

  // Esporta e importa
  "Segnalibri esportati in {percorso}": ["Bookmarks exported to {percorso}", "Favoris exportés dans {percorso}", "Marcadores exportados a {percorso}"],
  "Segnalibri non esportati: {errore}.": ["Bookmarks not exported: {errore}.", "Favoris non exportés : {errore}.", "Marcadores no exportados: {errore}."],
  "{file} non è un file di segnalibri di Airix.": [
    "{file} is not an Airix bookmarks file.",
    "{file} n'est pas un fichier de favoris d'Airix.",
    "{file} no es un archivo de marcadores de Airix.",
  ],
  "Segnalibri importati: {numero}": ["Bookmarks imported: {numero}", "Favoris importés : {numero}", "Marcadores importados: {numero}"],
  "già presenti: {numero}": ["already there: {numero}", "déjà présents : {numero}", "ya presentes: {numero}"],
  "non validi: {numero}": ["not valid: {numero}", "non valides : {numero}", "no válidos: {numero}"],

  // Segni accanto ai comandi e notifiche
  "Comando riuscito": ["Command succeeded", "Commande réussie", "Comando completado"],
  "Comando non riuscito (codice {codice})": ["Command failed (code {codice})", "Échec de la commande (code {codice})", "Error en el comando (código {codice})"],
  "Avviato alle {ora}": ["Started at {ora}", "Démarrée à {ora}", "Iniciado a las {ora}"],
  "Finito alle {ora}": ["Finished at {ora}", "Terminée à {ora}", "Terminado a las {ora}"],
  "Durata: {durata}": ["Duration: {durata}", "Durée : {durata}", "Duración: {durata}"],
  "Comando finito": ["Command finished", "Commande terminée", "Comando terminado"],

  // Layout
  "Salva il layout della sessione": ["Save the session layout", "Enregistrer la disposition de la session", "Guardar la disposición de la sesión"],
  "Nome del layout": ["Layout name", "Nom de la disposition", "Nombre de la disposición"],
  "Invio sostituisce il layout con questo nome · Esc annulla": [
    "Enter replaces the layout with this name · Esc cancels",
    "Entrée remplace la disposition de ce nom · Échap annule",
    "Intro sustituye la disposición con este nombre · Esc cancela",
  ],
  "Apri un layout": ["Open a layout", "Ouvrir une disposition", "Abrir una disposición"],
  "Invio apre · Canc elimina · Esc annulla": ["Enter opens · Del deletes · Esc cancels", "Entrée ouvre · Suppr supprime · Échap annule", "Intro abre · Supr elimina · Esc cancela"],
  "Nessun layout salvato: Ctrl+Shift+S salva quello della sessione.": [
    "No saved layouts: Ctrl+Shift+S saves this session's.",
    "Aucune disposition enregistrée : Ctrl+Shift+S enregistre celle de la session.",
    "No hay disposiciones guardadas: Ctrl+Shift+S guarda la de la sesión.",
  ],
  "Nessun layout salvato": ["No saved layouts", "Aucune disposition enregistrée", "No hay disposiciones guardadas"],
  "Salva questo layout…": ["Save this layout…", "Enregistrer cette disposition…", "Guardar esta disposición…"],
  "Cerca o elimina…": ["Find or delete…", "Rechercher ou supprimer…", "Buscar o eliminar…"],

  // Pannelli e barre
  "Chiudi pannello": ["Close pane", "Fermer le panneau", "Cerrar panel"],
  "Chiudi pannello (Ctrl+Shift+W)": ["Close pane (Ctrl+Shift+W)", "Fermer le panneau (Ctrl+Shift+W)", "Cerrar panel (Ctrl+Shift+W)"],
  "Trascina per spostare il pannello": ["Drag to move the pane", "Glissez pour déplacer le panneau", "Arrastra para mover el panel"],
  "Trascina per allargare la barra; doppio clic per la larghezza predefinita": [
    "Drag to resize the sidebar; double-click for the default width",
    "Glissez pour élargir la barre ; double-clic pour la largeur par défaut",
    "Arrastra para ensanchar la barra; doble clic para el ancho predeterminado",
  ],
  "Vai alla riga fissata più in alto": ["Go to the pinned line above", "Aller à la ligne épinglée plus haut", "Ir a la línea fijada más arriba"],
  "Vai alla riga fissata più in basso": ["Go to the pinned line below", "Aller à la ligne épinglée plus bas", "Ir a la línea fijada más abajo"],
  "Torna in fondo": ["Back to the bottom", "Revenir en bas", "Volver al final"],

  // Password
  "Cerca nelle password": ["Search passwords", "Rechercher dans les mots de passe", "Buscar en las contraseñas"],
  "+ Nuova password": ["+ New password", "+ Nouveau mot de passe", "+ Nueva contraseña"],
  "Nuova password": ["New password", "Nouveau mot de passe", "Nueva contraseña"],
  'Premi ancora Canc per eliminare "{nome}".': [
    'Press Del again to delete "{nome}".',
    "Appuyez encore sur Suppr pour supprimer « {nome} ».",
    'Pulsa Supr otra vez para eliminar "{nome}".',
  ],
  "Invio inserisce, senza eseguire · Canc elimina · Ctrl+N nuova": [
    "Enter inserts, without running · Del deletes · Ctrl+N new",
    "Entrée insère, sans exécuter · Suppr supprime · Ctrl+N nouveau",
    "Intro inserta, sin ejecutar · Supr elimina · Ctrl+N nueva",
  ],
  "Nessuna password: Ctrl+N o il pulsante qui sopra per aggiungerne una.": [
    "No passwords: press Ctrl+N or the button above to add one.",
    "Aucun mot de passe : Ctrl+N ou le bouton ci-dessus pour en ajouter un.",
    "No hay contraseñas: Ctrl+N o el botón de arriba para añadir una.",
  ],
  "Non eliminata: {errore}.": ["Not deleted: {errore}.", "Non supprimé : {errore}.", "No eliminada: {errore}."],
  "Per esempio: root di server-web": ["For example: root on web-server", "Par exemple : root de serveur-web", "Por ejemplo: root de servidor-web"],
  "Si salva cifrata nel Gestore credenziali di Windows. Invio salva · Esc annulla": [
    "Stored encrypted in Windows Credential Manager. Enter saves · Esc cancels",
    "Enregistré chiffré dans le Gestionnaire d'identification de Windows. Entrée enregistre · Échap annule",
    "Se guarda cifrada en el Administrador de credenciales de Windows. Intro guarda · Esc cancela",
  ],
  "\"{nome}\" c'è già: premi ancora Invio per sostituirla.": [
    '"{nome}" already exists: press Enter again to replace it.',
    "« {nome} » existe déjà : appuyez encore sur Entrée pour le remplacer.",
    '"{nome}" ya existe: pulsa Intro otra vez para sustituirla.',
  ],
  "Non salvata: {errore}.": ["Not saved: {errore}.", "Non enregistré : {errore}.", "No guardada: {errore}."],
  "Password non inserita: {errore}.": ["Password not inserted: {errore}.", "Mot de passe non inséré : {errore}.", "Contraseña no insertada: {errore}."],
  "la shell aspetta un comando, non una password: si leggerebbe in chiaro": [
    "the shell is waiting for a command, not a password: it would be readable",
    "le shell attend une commande, pas un mot de passe : il serait lisible en clair",
    "la shell espera un comando, no una contraseña: se leería en claro",
  ],

  // Preferenze
  "Preferenze": ["Preferences", "Préférences", "Preferencias"],
  "Lingua": ["Language", "Langue", "Idioma"],
  "Lingua non cambiata: {errore}.": ["Language not changed: {errore}.", "Langue non modifiée : {errore}.", "Idioma no cambiado: {errore}."],
  "Blocco": ["Block", "Bloc", "Bloque"],
  "Barra": ["Bar", "Barre", "Barra"],
  "Sottolineato": ["Underline", "Souligné", "Subrayado"],
  "Carattere": ["Font", "Police", "Fuente"],
  "{nome} (non installato)": ["{nome} (not installed)", "{nome} (non installée)", "{nome} (no instalada)"],
  "{nome} (non installata)": ["{nome} (not installed)", "{nome} (non installé)", "{nome} (no instalada)"],
  "Dimensione del testo": ["Text size", "Taille du texte", "Tamaño del texto"],
  "Interlinea": ["Line height", "Interligne", "Interlineado"],
  "Cursore": ["Cursor", "Curseur", "Cursor"],
  "Cursore lampeggiante": ["Blinking cursor", "Curseur clignotant", "Cursor parpadeante"],
  "Righe di storico": ["Scrollback lines", "Lignes d'historique", "Líneas de historial"],
  "Mostra la shell o la macchina nel pannello": ["Show the shell or machine in the pane", "Afficher le shell ou la machine dans le panneau", "Mostrar la shell o la máquina en el panel"],
  "Tema": ["Theme", "Thème", "Tema"],
  "Schema colori del terminale": ["Terminal color scheme", "Palette de couleurs du terminal", "Esquema de colores del terminal"],
  "Come il tema": ["Same as theme", "Comme le thème", "Igual que el tema"],
  "Schede": ["Tabs", "Onglets", "Pestañas"],
  "Nessuna scheda": ["No tabs", "Aucun onglet", "Sin pestañas"],
  "Schede in alto": ["Tabs on top", "Onglets en haut", "Pestañas arriba"],
  "Schede a sinistra": ["Tabs on the left", "Onglets à gauche", "Pestañas a la izquierda"],
  "Shell dei segnalibri aperti dall'icona": ["Shell for bookmarks opened from the tray icon", "Shell des favoris ouverts depuis l'icône", "Shell de los marcadores abiertos desde el icono"],
  "Sempre in primo piano (Ctrl+Alt+P)": ["Always on top (Ctrl+Alt+P)", "Toujours au premier plan (Ctrl+Alt+P)", "Siempre visible (Ctrl+Alt+P)"],
  "Finestra a tendina (Win+\\)": ["Drop-down window (Win+\\)", "Fenêtre déroulante (Win+\\)", "Ventana desplegable (Win+\\)"],
  "Notifiche a fine comando": ["Notify when a command finishes", "Notifier la fin des commandes", "Notificar al terminar un comando"],
  "Chiedi conferma prima di chiudere": ["Ask before closing", "Demander confirmation avant de fermer", "Pedir confirmación antes de cerrar"],
  "Ripristina carattere, cursore e storico": ["Reset font, cursor and scrollback", "Réinitialiser police, curseur et historique", "Restablecer fuente, cursor e historial"],
  "Le modifiche si vedono subito · Esc chiude · Ctrl+rotella cambia la dimensione": [
    "Changes apply immediately · Esc closes · Ctrl+wheel changes the size",
    "Les changements sont immédiats · Échap ferme · Ctrl+molette change la taille",
    "Los cambios se ven al instante · Esc cierra · Ctrl+rueda cambia el tamaño",
  ],
  "Cerca aggiornamenti all'avvio": ["Check for updates at startup", "Rechercher les mises à jour au démarrage", "Buscar actualizaciones al iniciar"],
  "Cerca aggiornamenti ora": ["Check for updates now", "Rechercher les mises à jour maintenant", "Buscar actualizaciones ahora"],

  // Temi con un nome italiano
  "Airix scuro": ["Airix Dark", "Airix sombre", "Airix oscuro"],
  "Airix notte": ["Airix Night", "Airix nuit", "Airix noche"],
  "Airix chiaro": ["Airix Light", "Airix clair", "Airix claro"],
  "Solarized scuro": ["Solarized Dark", "Solarized sombre", "Solarized oscuro"],
  "Solarized chiaro": ["Solarized Light", "Solarized clair", "Solarized claro"],
  "Gruvbox scuro": ["Gruvbox Dark", "Gruvbox sombre", "Gruvbox oscuro"],
  "Ayu scuro": ["Ayu Dark", "Ayu sombre", "Ayu oscuro"],
  "Everforest scuro": ["Everforest Dark", "Everforest sombre", "Everforest oscuro"],
  "GitHub chiaro": ["GitHub Light", "GitHub clair", "GitHub claro"],

  // Finestra
  "Impossibile fissare la finestra: {errore}.": ["Could not pin the window: {errore}.", "Impossible d'épingler la fenêtre : {errore}.", "No se ha podido fijar la ventana: {errore}."],
  "Finestra a tendina: Win+\\ la mostra e la nasconde.": [
    "Drop-down window: Win+\\ shows and hides it.",
    "Fenêtre déroulante : Win+\\ l'affiche et la masque.",
    "Ventana desplegable: Win+\\ la muestra y la oculta.",
  ],
  "Finestra a tendina non disponibile: {errore}.": ["Drop-down window not available: {errore}.", "Fenêtre déroulante indisponible : {errore}.", "Ventana desplegable no disponible: {errore}."],
  "Layout salvati": ["Saved layouts", "Dispositions enregistrées", "Disposiciones guardadas"],
  "Doppio clic per rinominare la sessione": ["Double-click to rename the session", "Double-clic pour renommer la session", "Doble clic para renombrar la sesión"],
  "Ingrandisci": ["Maximize", "Agrandir", "Maximizar"],
  "Ripristina": ["Restore", "Restaurer", "Restaurar"],
  "Riduci a icona": ["Minimize", "Réduire", "Minimizar"],
  "Tieni sempre in primo piano (Ctrl+Alt+P)": ["Keep always on top (Ctrl+Alt+P)", "Garder au premier plan (Ctrl+Alt+P)", "Mantener siempre visible (Ctrl+Alt+P)"],
  "Non tenere sempre in primo piano (Ctrl+Alt+P)": ["Stop keeping on top (Ctrl+Alt+P)", "Ne plus garder au premier plan (Ctrl+Alt+P)", "Dejar de mantener visible (Ctrl+Alt+P)"],
  "Sempre in primo piano": ["Always on top", "Toujours au premier plan", "Siempre visible"],
  "Barra laterale (F12)": ["Sidebar (F12)", "Barre latérale (F12)", "Barra lateral (F12)"],
  "Dividi a destra (Ctrl+Alt+R)": ["Split right (Ctrl+Alt+R)", "Diviser à droite (Ctrl+Alt+R)", "Dividir a la derecha (Ctrl+Alt+R)"],
  "Dividi in basso (Ctrl+Alt+D)": ["Split down (Ctrl+Alt+D)", "Diviser en bas (Ctrl+Alt+D)", "Dividir abajo (Ctrl+Alt+D)"],
  "Nuova sessione (Ctrl+Shift+T)": ["New session (Ctrl+Shift+T)", "Nouvelle session (Ctrl+Shift+T)", "Nueva sesión (Ctrl+Shift+T)"],

  // Scelta della shell
  "Container Docker in {distribuzione}": ["Docker containers in {distribuzione}", "Conteneurs Docker dans {distribuzione}", "Contenedores Docker en {distribuzione}"],
  "Container": ["Containers", "Conteneurs", "Contenedores"],
  "Altri container": ["Other containers", "Autres conteneurs", "Otros contenedores"],
  'Container del progetto docker compose "{progetto}" in {distribuzione}': [
    'Containers of the docker compose project "{progetto}" in {distribuzione}',
    "Conteneurs du projet docker compose « {progetto} » dans {distribuzione}",
    'Contenedores del proyecto docker compose "{progetto}" en {distribuzione}',
  ],
  "Container in {distribuzione}": ["Containers in {distribuzione}", "Conteneurs dans {distribuzione}", "Contenedores en {distribuzione}"],

  // Ricerca nello storico
  "Cerca nello storico": ["Search the scrollback", "Rechercher dans l'historique", "Buscar en el historial"],
  "Precedente (Invio)": ["Previous (Enter)", "Précédent (Entrée)", "Anterior (Intro)"],
  "Successivo (Maiusc+Invio)": ["Next (Shift+Enter)", "Suivant (Maj+Entrée)", "Siguiente (Mayús+Intro)"],
  "Chiudi (Esc)": ["Close (Esc)", "Fermer (Échap)", "Cerrar (Esc)"],
  "nessuno": ["none", "aucun", "ninguno"],
  "{indice} di {totale}": ["{indice} of {totale}", "{indice} sur {totale}", "{indice} de {totale}"],

  // Sessioni
  "Nuova": ["New", "Nouvelle", "Nueva"],
  "Chiudi la sessione": ["Close the session", "Fermer la session", "Cerrar la sesión"],
  "Guida": ["Guide", "Guide", "Guía"],
  "Pannelli sincronizzati": ["Synchronized panes", "Panneaux synchronisés", "Paneles sincronizados"],

  // Terminale e suo menu
  "premi Invio per chiudere": ["press Enter to close", "appuyez sur Entrée pour fermer", "pulsa Intro para cerrar"],
  "processo terminato con codice {codice}": ["process exited with code {codice}", "processus terminé avec le code {codice}", "proceso terminado con código {codice}"],
  "impossibile avviare la shell, {errore}": ["could not start the shell, {errore}", "impossible de démarrer le shell, {errore}", "no se ha podido iniciar la shell, {errore}"],
  "Non incollato: {errore}.": ["Not pasted: {errore}.", "Non collé : {errore}.", "No pegado: {errore}."],
  "Dividi a destra": ["Split right", "Diviser à droite", "Dividir a la derecha"],
  "Dividi in basso": ["Split down", "Diviser en bas", "Dividir abajo"],
  "Badge…": ["Badge…", "Badge…", "Etiqueta…"],
  "Copia": ["Copy", "Copier", "Copiar"],
  "Incolla": ["Paste", "Coller", "Pegar"],
  "Libera questa riga": ["Unpin this line", "Détacher cette ligne", "Soltar esta línea"],
  "Fissa questa riga": ["Pin this line", "Épingler cette ligne", "Fijar esta línea"],
  "Libera tutte le righe": ["Unpin all lines", "Détacher toutes les lignes", "Soltar todas las líneas"],
  "Sincronizza questo pannello": ["Synchronize this pane", "Synchroniser ce panneau", "Sincronizar este panel"],
  "Stacca tutti i pannelli": ["Unsync all panes", "Désynchroniser tous les panneaux", "Desincronizar todos los paneles"],
  "Sincronizza tutti i pannelli": ["Synchronize all panes", "Synchroniser tous les panneaux", "Sincronizar todos los paneles"],
  "Segnalibri nella barra": ["Bookmarks in the sidebar", "Favoris dans la barre", "Marcadores en la barra"],
  "Cerca segnalibro": ["Find bookmark", "Rechercher un favori", "Buscar marcador"],
  "Password…": ["Password…", "Mot de passe…", "Contraseña…"],
  "Trigger…": ["Triggers…", "Déclencheurs…", "Disparadores…"],
  "Preferenze…": ["Preferences…", "Préférences…", "Preferencias…"],
  "Come funziona": ["How it works", "Comment ça marche", "Cómo funciona"],

  // Trigger
  "Trigger": ["Triggers", "Déclencheurs", "Disparadores"],
  "Trigger: {testo}": ["Trigger: {testo}", "Déclencheur : {testo}", "Disparador: {testo}"],
  "Rosso": ["Red", "Rouge", "Rojo"],
  "Giallo": ["Yellow", "Jaune", "Amarillo"],
  "Verde": ["Green", "Vert", "Verde"],
  "Blu": ["Blue", "Bleu", "Azul"],
  "Notifica": ["Notification", "Notification", "Notificación"],
  "+ Nuovo trigger": ["+ New trigger", "+ Nouveau déclencheur", "+ Nuevo disparador"],
  "Nuovo trigger": ["New trigger", "Nouveau déclencheur", "Nuevo disparador"],
  "evidenzia in {colore}": ["highlights in {colore}", "surligne en {colore}", "resalta en {colore}"],
  "notifica di Windows": ["Windows notification", "notification Windows", "notificación de Windows"],
  "espressione non valida": ["invalid expression", "expression non valide", "expresión no válida"],
  "↑ ↓ scelgono · Canc elimina · Ctrl+N nuovo · Esc chiude": [
    "↑ ↓ select · Del deletes · Ctrl+N new · Esc closes",
    "↑ ↓ choisissent · Suppr supprime · Ctrl+N nouveau · Échap ferme",
    "↑ ↓ eligen · Supr elimina · Ctrl+N nuevo · Esc cierra",
  ],
  "Nessun trigger: Ctrl+N o il pulsante qui sopra per aggiungerne uno.": [
    "No triggers: press Ctrl+N or the button above to add one.",
    "Aucun déclencheur : Ctrl+N ou le bouton ci-dessus pour en ajouter un.",
    "No hay disparadores: Ctrl+N o el botón de arriba para añadir uno.",
  ],
  "Quando nell'output compare": ["When the output contains", "Quand la sortie contient", "Cuando en la salida aparece"],
  "error   oppure   /err(or)?\\b/": ["error   or   /err(or)?\\b/", "error   ou   /err(or)?\\b/", "error   o   /err(or)?\\b/"],
  "Maiuscole e minuscole non contano. Tra barre è un'espressione regolare. Invio salva · Esc annulla": [
    "Case does not matter. Between slashes it is a regular expression. Enter saves · Esc cancels",
    "La casse ne compte pas. Entre barres obliques, c'est une expression régulière. Entrée enregistre · Échap annule",
    "No distingue mayúsculas y minúsculas. Entre barras es una expresión regular. Intro guarda · Esc cancela",
  ],
  "Espressione regolare non valida: correggila o togli le barre.": [
    "Invalid regular expression: fix it or remove the slashes.",
    "Expression régulière non valide : corrigez-la ou retirez les barres.",
    "Expresión regular no válida: corrígela o quita las barras.",
  ],
} satisfies Record<string, readonly [en: string, fr: string, es: string]>;
