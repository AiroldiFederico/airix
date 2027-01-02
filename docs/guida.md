# Guida ai comandi

La stessa guida, illustrata, si apre dentro Airix con `F1` o con il clic destro →
**Come funziona**, e da sola al primo avvio. Ogni sezione mostra i suoi comandi con
un'animazione; l'ultima, **Tutti i comandi**, li elenca.

| Comando | Effetto |
|---|---|
| `↑` `↓` o clic | cambia sezione |
| `Spazio` | mette in pausa l'animazione o la riprende |
| Clic su un comando | riparte da quello |
| `→` `←` | entra nell'elenco di tutti i comandi, o ne esce |
| `q` o `Esc` | chiude la guida |

Se in Windows gli effetti di animazione sono spenti, ogni comando mostra subito il
suo effetto e si va avanti con i clic.

## Scelta della shell

Compare all'avvio, in ogni nuovo pannello e in ogni nuova sessione. Se c'è una sola shell si apre subito.

PowerShell è quella inclusa in Windows, la 5.1. PowerShell 7 compare se è installata, dal
Microsoft Store o dal suo installer: sono due programmi diversi, ciascuno con il suo
profilo e i suoi moduli. Quando c'è la 7, la 5.1 si apre con il clic destro sul `+`; nella
scelta compare solo dividendo un pannello che la usa già.

| Comando | Effetto |
|---|---|
| `↑` `↓` | scorre l'elenco |
| `→` `←` | apre o chiude un gruppo di container |
| `Invio` o clic | apre la shell |

### PowerShell come amministratore

Clic destro sul `+` → **PowerShell (amministratore)**: Windows chiede conferma ogni volta,
poi la shell si apre in una nuova sessione, con uno scudo accanto al nome. Airix e gli altri
pannelli restano senza quei permessi.

Serve il `sudo` di Windows 11 (24H2 o successivo), che va acceso una volta: Impostazioni →
Per sviluppatori → **Abilita sudo**, modalità **Inline**. Se è spento, Airix lo dice e apre
quella pagina. Tieni presente che in questa modalità un altro programma già aperto sul
computer potrebbe, in teoria, scrivere in quella shell: chiudila quando hai finito.

Una shell da amministratore resta fuori dall'input sincronizzato, e un layout salvato non la
riapre: al suo posto fa scegliere la shell.

### Container Docker

Sotto ogni distribuzione WSL già avviata compaiono i suoi container Docker
attivi, raggruppati per progetto di docker compose (gli altri stanno in "Altri
container"). Scegliendone uno si apre direttamente la shell dentro il container,
bash se c'è, altrimenti sh, come nelle immagini alpine: è come scrivere
`docker exec -it <container> bash` in Ubuntu. Con bash funzionano anche i segni
accanto ai comandi e la cartella corrente; la scheda e il badge mostrano il nome
del container. I gruppi aperti restano aperti finché Airix resta aperto.

Una distribuzione spenta non si avvia solo per cercarvi dei container: basta
aprirla una volta. I layout salvati riaprono i container nella loro cartella;
se un container nel frattempo è fermo, si sceglie di nuovo la shell.

## Pannelli

| Comando | Effetto |
|---|---|
| `Ctrl+Alt+R`, clic destro → Dividi a destra o il pulsante in alto a sinistra | divide a destra |
| `Ctrl+Alt+D`, clic destro → Dividi in basso o il pulsante in alto a sinistra | divide in basso |
| `Alt+frecce` | passa al pannello vicino |
| `Ctrl+Shift+W`, clic destro → Chiudi pannello o la ✕ in alto a destra nel pannello | chiude il pannello, dopo una conferma |
| Trascinare il bordo | ridimensiona |
| Doppio clic sul bordo | riporta i due lati a metà |
| Trascinare la maniglia in alto | sposta il pannello |
| Clic destro → Badge… | dà al pannello un'etichetta, per esempio PRODUZIONE, nella pillola in alto a destra |

Con più pannelli, passando il mouse su uno compare in alto al centro una
maniglia. Trascinandola su un altro pannello, un riquadro azzurro mostra dove
finirà: vicino a un bordo va accanto a quel pannello da quel lato, al centro i
due si scambiano di posto. Rilasciando fuori da un pannello non cambia nulla.

Il pannello attivo ha il bordo azzurro. Anche `exit` chiude il pannello; se la
shell segnala un errore, il messaggio resta visibile finché si preme `Invio`.
Chiudendo l'ultimo pannello si chiude la sessione.

Prima di chiudere un pannello, una sessione o la finestra, Airix chiede conferma
e mostra i comandi in esecuzione che conosce. `Invio` o `Esc` annullano, così un tasto
di troppo non chiude nulla. Con `exit`, o se non ci sono shell aperte, non chiede.
La domanda si spegne in Preferenze → **Chiedi conferma prima di chiudere**.

Dividendo un pannello, il nuovo si apre nella stessa cartella se si sceglie la
stessa shell: PowerShell e bash comunicano ad Airix la cartella a ogni prompt.
Altre shell, come zsh, per ora si aprono nella cartella personale.

In alto a destra, ogni pannello ha una pillola che dice dove si trova: il nome
della shell (PowerShell, Ubuntu…), del container oppure, dopo un `ssh`,
`utente@server`. Uscendo dal server torna il nome della shell. Il server viene
riconosciuto se il suo prompt scrive il titolo come `utente@server: cartella`,
come fanno Ubuntu, Debian e la maggior parte delle distribuzioni. Lo stesso compare, tenue, accanto al suo nome nella scheda, nella barra
laterale e nella barra del titolo, per il pannello attivo, e nel nome della
finestra nella barra delle applicazioni.

Il badge è un'etichetta scelta da te, per esempio "PRODUZIONE", per non
confondere i pannelli: compare nella pillola, in evidenza nel colore del tema.
Si cambia dallo stesso menu; con il campo vuoto si toglie. Segue il pannello
quando lo si sposta, ma non passa a quello nuovo quando si divide. I layout
salvati ricordano il badge di ogni pannello.

La pillola non ferma i clic: avvicinando il mouse sbiadisce, per leggere e
selezionare il testo sotto, e con la ricerca aperta si nasconde. Nelle
preferenze, **Mostra la shell o la macchina nel pannello** la lascia solo ai
pannelli con un badge.

## Sessioni

Ogni sessione ha i suoi pannelli. Quelle non visibili restano in esecuzione.

Una sessione prende da sola il titolo dal pannello attivo: il titolo che si dà il
programma in esecuzione, come Claude Code, o il comando, se dura più di un secondo;
altrimenti il server dopo un `ssh`, il container o la cartella. Nella cartella personale
c'è il nome della shell, come PowerShell o Ubuntu. Se la rinomini resta il nome che hai
scelto; cancellandolo torna quello automatico.

| Comando | Effetto |
|---|---|
| `Ctrl+Shift+T` o `+` nella barra del titolo | apre una nuova sessione |
| Clic destro sul `+` | sceglie la shell della nuova sessione, anche PowerShell come amministratore |
| `Ctrl+PagSu` `Ctrl+PagGiù` | passa alla sessione precedente o successiva |
| Clic su una scheda o su un nome nella barra laterale | passa a quella sessione |
| Doppio clic sul nome della sessione | lo rinomina: nella scheda, nella barra laterale o, senza schede, al centro della barra del titolo; `Invio` conferma, `Esc` annulla |
| ✕ sulla scheda o clic con la rotella | chiude la sessione e tutti i suoi pannelli, dopo una conferma |
| `F12` o il pulsante in alto a sinistra | mostra o nasconde la barra laterale, con i segnalibri |
| Trascinare il bordo della barra laterale | la allarga o la stringe; il doppio clic torna alla larghezza predefinita |

### Schede

Preferenze → **Schede** sceglie dove si vedono le sessioni; la scelta resta
alle aperture successive.

| Scelta | Aspetto |
|---|---|
| Schede in alto | una scheda per sessione nella barra del titolo, come nei browser (predefinita) |
| Schede a sinistra | la barra laterale, che compare da sola con la seconda sessione |
| Nessuna scheda | solo il nome della sessione al centro della barra del titolo |

La barra del titolo è di Airix, nei colori del tema: a destra ha i pulsanti per
ridurre a icona, ingrandire e chiudere. Trascinando le zone vuote si sposta la
finestra, e il doppio clic la ingrandisce. Non compare il riquadro di Windows 11
per affiancare le finestre, ma restano `Win+frecce` e il trascinamento verso i
bordi dello schermo.

### Layout salvati

| Comando | Effetto |
|---|---|
| `Ctrl+Shift+S` | salva con un nome il layout della sessione |
| `Ctrl+Shift+O` | apre un layout salvato in una nuova sessione |
| `Canc` nell'elenco | elimina il layout selezionato |
| Il pulsante dei layout, in alto a sinistra | menu con i layout salvati: un clic ne apre uno |

Il layout ricorda come sono divisi i pannelli, le loro proporzioni, la shell e
la cartella e il badge di ciascuno. Ricorda anche le connessioni in corso, e
riaprendolo le rilancia da sole: `ssh`, `mosh`, `telnet`, `wsl` e le shell aperte
con `docker exec` o `kubectl exec`. Se il server chiede la password, `Ctrl+Shift+P`
la inserisce. Gli altri comandi non ripartono, nemmeno un `ssh server comando`,
perché rieseguirli potrebbe cambiare qualcosa; e di più `ssh` uno dentro l'altro
riparte solo il primo. Serve PowerShell o bash: con altre shell, come zsh, Airix
non sa quale comando è in corso. Salvando con un nome già usato si
sostituisce quel layout, e la sessione prende il nome del layout. Se una
distribuzione WSL salvata non c'è più, all'apertura si sceglie la shell; se non
c'è più una cartella di Windows, PowerShell parte dalla cartella personale.

### Segnalibri

Cartelle, comandi e connessioni (per esempio `ssh utente@server`) che usi
spesso, salvati con un nome. Stanno nella barra laterale, che si apre con `F12`,
con il pulsante in alto a sinistra o con clic destro → Segnalibri nella barra;
con le schede a sinistra stanno sotto le sessioni.

| Comando | Effetto |
|---|---|
| Clic | usa il segnalibro nel pannello attivo |
| `Maiusc+clic` | scrive il comando senza eseguirlo |
| Doppio clic sul nome | rinomina il segnalibro o il gruppo; `Invio` conferma, `Esc` annulla |
| Trascinare un segnalibro | lo sposta in un altro gruppo, o prima di un altro segnalibro; in cima lo toglie dai gruppi |
| Trascinare un gruppo | lo mette dentro un altro gruppo, con tutto il suo contenuto; in cima lo riporta al primo livello |
| Clic sul nome di un gruppo | lo chiude o lo apre |
| Clic destro su un segnalibro | Usa, Scrivi senza eseguire, Rinomina, Modifica, Sposta in, Sposta su, Sposta giù, Elimina |
| Clic destro su un gruppo | Nuovo segnalibro nel gruppo, Nuovo sottogruppo, Rinomina gruppo, Sposta in, Sposta su, Sposta giù, Elimina gruppo |
| `+` accanto a Segnalibri | nuovo segnalibro o nuovo gruppo, Importa, Esporta |

I gruppi possono stare uno dentro l'altro, come cartelle: per esempio Lavoro →
Clienti → Rossi. Il numero accanto a un gruppo conta anche i segnalibri dei
suoi sottogruppi. Nel modulo di un segnalibro, il gruppo si scrive come
percorso, `Lavoro/Clienti`, e i gruppi che mancano si creano da soli; per
questo il nome di un gruppo non può contenere `/`.

**Sposta su** e **Sposta giù** cambiano l'ordine: un segnalibro si scambia con quello
vicino nello stesso gruppo, un gruppo con quello vicino allo stesso livello, con tutto il
suo contenuto. Lo stesso ordine vale nel menu dell'icona accanto all'orologio.

Se un comando va completato ogni volta, scrivi `{?}` nel punto in cui manca
qualcosa: per esempio `scp utente@server:/home/web/{?} C:\Scaricati`. Usandolo,
Airix scrive il comando senza eseguirlo e senza `{?}`, con il cursore in quel
punto: completi e premi `Invio`. Se i `{?}` sono più di uno, il cursore va al primo.

Esporta salva tutti i segnalibri e i gruppi in un file JSON, per portarli su un altro
computer o darli a un collega. Importa li aggiunge a quelli che ci sono: quelli
uguali non si ripetono, e uno diverso con un nome già usato prende un numero.
Importando il file di qualcun altro, guarda i comandi prima di usarli.

Una cartella porta il pannello lì con `cd`; un comando o una connessione si
eseguono. Aggiungendo una cartella, Airix propone quella del pannello attivo.
Eliminando un gruppo i suoi segnalibri e sottogruppi restano, e salgono nel
gruppo che lo conteneva. Con il pannello
sincronizzato, il segnalibro arriva a tutti i pannelli sincronizzati. Usa
percorsi di Windows per PowerShell e di Linux per WSL.

Per cercarli da tastiera c'è anche la ricerca veloce:

| Comando | Effetto |
|---|---|
| `Ctrl+Shift+B` o clic destro → Cerca segnalibro | apre l'elenco; scrivendo si filtra per nome o valore |
| `Invio` / `Maiusc+Invio` | usa il segnalibro / lo scrive senza eseguirlo |
| `Ctrl+N` | aggiunge un segnalibro |
| `Canc` | elimina il segnalibro selezionato |

### Password

Le password che servono nel terminale, per esempio per `sudo` o `ssh`, si salvano
con un nome nel Gestore credenziali di Windows, che le cifra per il tuo utente.
Quando un programma ne chiede una, `Ctrl+Shift+P` la inserisce senza scriverla.

| Comando | Effetto |
|---|---|
| `Ctrl+Shift+P` o clic destro → Password… | apre l'elenco; scrivendo si filtra per nome |
| `Invio` o clic | scrive la password nel pannello attivo, senza premere Invio |
| `Ctrl+N` | aggiunge una password; con un nome già usato la sostituisce, dopo una conferma |
| `Canc` due volte | elimina la password selezionata |

L'Invio finale resta a te, così puoi controllare che sia il pannello giusto. La
password va solo al pannello attivo, anche con l'input sincronizzato, e una volta
salvata Airix non la mostra più. Se PowerShell o bash stanno aspettando un
comando, Airix non la inserisce: si leggerebbe in chiaro e resterebbe nella
cronologia. Non può accorgersene dentro un `ssh`, un container o una shell che
non segnala i suoi prompt, come zsh: lì controlla che la password sia richiesta.

Nel Gestore credenziali di Windows stanno tra le credenziali generiche, con i nomi
che iniziano per `Airix/`. Come per ogni programma, possono leggerle anche gli
altri programmi avviati dal tuo utente.

### Trigger

Regole del tipo "quando nell'output compare questo testo, fai questo". Clic
destro → **Trigger…** mostra l'elenco: `Ctrl+N` o + Nuovo trigger ne aggiunge
una, `↑` `↓` e `Canc` la eliminano.

| Azione | Effetto |
|---|---|
| Rosso, Giallo, Verde, Blu | colora la riga, con un segno nel righello a destra |
| Notifica | notifica di Windows se Airix non è in primo piano, al massimo una ogni 5 secondi per regola |

Il testo si cerca senza badare a maiuscole e minuscole; scritto tra barre, come
`/err(or)?\b/`, è un'espressione regolare. Le regole valgono per tutti i
pannelli e controllano le righe complete dell'output; non i programmi a schermo
intero come `vim` o `htop`.

### Input sincronizzato

| Comando | Effetto |
|---|---|
| clic destro → Sincronizza questo pannello | sincronizza o stacca il pannello in cui si clicca |
| `Ctrl+Alt+S` o clic destro → Sincronizza tutti i pannelli | sincronizza tutti i pannelli della sessione, o li stacca tutti se lo sono già |

Ciò che si scrive o si incolla in un pannello sincronizzato arriva a tutti i
pannelli sincronizzati della sessione; quelli staccati restano indipendenti.
Comodo per dare lo stesso comando ad alcune shell e non ad altre. I pannelli
sincronizzati hanno il bordo arancione e la sessione ha il segno ⇄. I pannelli
nuovi nascono staccati, e i clic del mouse restano al pannello in cui si fanno.

Chiudendo l'ultima sessione si chiude la finestra.

## Suggerimenti con Tab

In PowerShell e in bash, `Tab` completa ciò che stai scrivendo e, se ci sono più
possibilità, ne mostra l'elenco: per esempio le cartelle dopo `cd`.

| Comando | Effetto |
|---|---|
| `Tab` | mostra l'elenco, poi passa al suggerimento successivo |
| `Maiusc+Tab` | torna al precedente |
| `↑` `↓` `←` `→` | si muovono nell'elenco, in PowerShell |
| `Invio` | in PowerShell conferma quello scelto, e un secondo `Invio` esegue; in bash esegue subito |

Se nel tuo profilo di PowerShell, in `.inputrc` o in `.bashrc` hai già dato a `Tab` un
altro compito, Airix non lo cambia. Dentro un `ssh` valgono le impostazioni del server.

### Suggerimenti dalla cronologia

In PowerShell 7, mentre scrivi compare in grigio il resto di un comando già usato.

| Comando | Effetto |
|---|---|
| `→` | accetta il suggerimento |
| `Ctrl+→` | ne accetta una parola |
| `F2` | passa dal testo in grigio a un elenco, e viceversa |

Li mostra PSReadLine, un componente di PowerShell: la 5.1 inclusa in Windows ne ha una
versione vecchia che non li prevede.

## Testo

| Comando | Effetto |
|---|---|
| `Ctrl+C` o `Ctrl+Shift+C` | copia il testo selezionato e toglie la selezione |
| `Ctrl+V` o `Ctrl+Shift+V` o clic con la rotella | incolla |
| `Ctrl+V` con un'immagine o un file copiato | incolla il suo percorso |
| `Ctrl+C` senza selezione | interrompe il comando in corso |
| Doppio clic | seleziona una parola, per esempio il nome di un file |
| Clic su un link | lo apre nel browser; con il mouse sopra, in basso si legge l'indirizzo |
| Clic destro | menu con dividi, copia, incolla e le altre voci, con le loro scorciatoie |
| Rotella del mouse | scorre lo storico |
| `Ctrl+Shift+↑` `Ctrl+Shift+↓` | salta al comando precedente o successivo nello storico |

Un terminale trasporta solo testo: incollando un'immagine, per esempio uno
screenshot, Airix la salva in un PNG e ne incolla il percorso. Claude Code lo
riconosce e allega l'immagine. Le immagini stanno nella cartella temporanea di
Windows, in `Airix`, e quelle più vecchie di una settimana si eliminano da sole.
Con WSL il percorso è quello di Linux, `/mnt/c/…`. Dopo un `ssh` il percorso si
incolla ma il server non può leggere il file; nei container compare un avviso.

Ogni comando finito ha accanto, a sinistra, una barretta verde se è riuscito e
rossa se è fallito, ripetuta nel righello a destra del pannello. Passandoci
sopra con il mouse compaiono l'esito (con il codice d'errore), l'ora in cui il
comando è partito, quella in cui è finito e la durata. Un Invio a vuoto non
lascia segni. Funziona con PowerShell e con bash; con altre shell,
come zsh, non compaiono segni.

### Righe fissate

| Comando | Effetto |
|---|---|
| Clic destro su una riga → Fissa questa riga | la evidenzia in giallo; la stessa voce la libera |
| Freccetta in basso a destra | torna alla riga fissata più vicina, quando è scorsa via |
| Seconda freccetta | scende alla riga fissata successiva o torna in fondo |
| Clic destro → Libera tutte le righe | toglie tutti i segni del pannello |

Si possono fissare più righe. Un segno si perde quando la riga esce dallo storico
(1000 righe, si aumentano nelle preferenze) o quando un programma lo cancella, come
`clear` o Claude Code quando si ridisegna.

## Ricerca nello storico

| Comando | Effetto |
|---|---|
| `Ctrl+Shift+F` o clic destro → Cerca | apre la barra di ricerca del pannello |
| `Invio` | risultato precedente, più in alto |
| `Maiusc+Invio` | risultato successivo, più in basso |
| `Esc` | chiude la barra e torna al terminale |

La ricerca non distingue maiuscole e minuscole e parte dal fondo dello storico.
Tutti i risultati sono evidenziati e il contatore dice a quale si è arrivati. Con
del testo selezionato, la barra si apre già pronta a cercarlo.

> Incollando più righe in PowerShell, ogni riga seguita da un a capo viene
> eseguita subito.

## Preferenze

`Ctrl+,` o clic destro → **Preferenze…** apre la finestra delle preferenze. Ogni
modifica si vede subito in tutti i pannelli e resta alle prossime aperture.

| Voce | Scelte |
|---|---|
| Lingua | italiano, inglese, francese o spagnolo; cambia subito, senza chiudere le shell |
| Carattere | si sceglie dall'elenco dei caratteri a spaziatura fissa installati in Windows, come Cascadia Mono, Consolas, JetBrains Mono, Fira Code o i Nerd Font; ogni voce è scritta nel suo carattere e, con l'elenco aperto, scrivendo le iniziali si salta alla voce |
| Dimensione del testo | da 8 a 32 (predefinita 14) |
| Interlinea | da 1 a 2 |
| Cursore | blocco, barra o sottolineato; lampeggiante o fisso |
| Righe di storico | quante righe restano scorrendo indietro (predefinite 1000) |
| Tema | i colori di tutta l'app |
| Schede | dove si vedono le sessioni: in alto, a sinistra o da nessuna parte |
| Shell dei segnalibri aperti dall'icona | PowerShell (predefinita), PowerShell 7 o una distribuzione WSL |
| Sempre in primo piano, Finestra a tendina, Notifiche a fine comando, Chiedi conferma prima di chiudere | si accendono e si spengono da qui |
| Schema colori del terminale | i colori del solo terminale presi da un altro tema, o "Come il tema" |

| Comando | Effetto |
|---|---|
| `Ctrl+rotella` o `Ctrl+tastierino +` `-` | ingrandisce o rimpicciolisce il testo |
| `Ctrl+0` | riporta il testo alla dimensione 14 |

La prima lingua è quella scelta all'installazione o, senza una scelta, quella di Windows;
se Airix non la parla, l'inglese.

Il pulsante in fondo alla finestra ripristina carattere, cursore e storico, senza
toccare tema e schede.

## Temi

Preferenze → **Tema** mostra i temi disponibili: Airix scuro, notte e chiaro, Solarized scuro e chiaro, Dracula, Nord,
Gruvbox scuro, One Dark, Monokai, Tokyo Night, Catppuccin Mocha e Latte, Rosé
Pine, Kanagawa, Ayu scuro, Everforest scuro, GitHub chiaro.
Il tema colora tutta l'app, barra del titolo, menu e terminali, cambia subito e
resta alle prossime aperture.

Nelle preferenze, **Schema colori del terminale** colora solo l'interno dei
terminali (sfondo, testo e i colori dei programmi) come un altro tema: per
esempio l'interfaccia di Airix chiaro con il terminale di Dracula. Con "Come il
tema" segue il tema.

## Aggiornamenti

All'avvio Airix controlla su GitHub se c'è una versione nuova. Se c'è, la
propone con le sue novità: **Aggiorna ora** la scarica, ne verifica la firma, la
installa e riapre Airix; **Più tardi** la ripropone al prossimo avvio. Le shell
aperte si chiudono durante l'aggiornamento. Nelle preferenze si spegne il
controllo all'avvio e c'è il pulsante **Cerca aggiornamenti ora**. Senza rete il
controllo all'avvio non dice nulla.

## Notifiche a fine comando

Un comando di almeno 10 secondi che finisce mentre Airix non è in primo piano
manda una notifica di Windows: dice se è riuscito o il codice d'errore, la riga
del comando e quanto è durato. Preferenze → **Notifiche a fine comando** le
accende o le spegne; la scelta resta alle aperture successive. Funziona con
PowerShell e bash, come i segni accanto ai comandi.

## Sempre in primo piano

La puntina nella barra del titolo, `Ctrl+Alt+P` o Preferenze → **Sempre in primo
piano** tengono Airix sopra alle finestre degli altri programmi, anche mentre si
lavora in quelle. Lo stesso comando la libera; la scelta resta alle aperture
successive.

## Icona accanto all'orologio

| Comando | Effetto |
|---|---|
| Clic destro → un segnalibro | lo apre in una sessione nuova, nella shell scelta in Preferenze → **Shell dei segnalibri aperti dall'icona** |
| Clic | porta Airix in primo piano, o riapre la finestra |
| Clic destro → Avvia con Windows | mette l'icona all'accesso, senza aprire la finestra; spento finché non lo si sceglie |
| Clic destro → Esci | chiude Airix del tutto |

La shell dei segnalibri è PowerShell finché non si sceglie una distribuzione WSL: serve,
per esempio, se le chiavi e la configurazione di `ssh` stanno in Ubuntu. Le cartelle di
Windows si aprono comunque in PowerShell e quelle di Linux in WSL.

Chiudendo la finestra le shell si chiudono, ma l'icona resta, così i segnalibri sono
sempre a portata di mano. Windows può nasconderla sotto la freccetta `^`: basta
trascinarla fuori. Avviando Airix quando è già aperto torna in primo piano la sua
finestra.

## Finestra a tendina

Preferenze → **Finestra a tendina** trasforma la finestra in una tendina, come
in Quake: senza cornice, sempre in primo piano, larga quanto lo schermo e alta
poco meno della metà, appoggiata in alto. Non compare nella barra delle
applicazioni.

| Comando | Effetto |
|---|---|
| `Win+\` (il tasto a sinistra di `1`) | mostra la tendina, o la nasconde se è già in primo piano |

La tendina scende sullo schermo in cui si trova il mouse. La stessa casella
torna alla finestra normale. La scelta resta alle aperture successive. Se un
altro programma usa già `Win+\`, per esempio la modalità Quake di Windows
Terminal, compare un avviso e la tendina non si attiva.

## Problemi noti

- In Ubuntu, se il prompt è più largo del pannello e va a capo, stringendo e poi
  riallargando il pannello bash ridisegna il prompt nel punto sbagliato: compare
  doppio, oppure copre e cancella la riga sopra. Lo affronteremo con
  l'integrazione con la shell (fase 3 della roadmap).
- Il testo già scritto in colonne, come l'output di `ls`, non si ridistribuisce
  allargando il pannello: le colonne le decide il programma quando parte.
