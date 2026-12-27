# FIKALYNDIA ERP — branch di integrazione

Base applicativa: Open Mercato 0.10.0, commit `f0dc966f204dd8389c31cac770f5f1d63803f789`; modulo app `fikalyndia_operations` v0.2.0. Nessun deployment o collegamento con il sito pubblico effettuato.

## Configurazione e dominio

- Lingua italiana (IT), profilo aziendale EUR, Italia, Europe/Rome. Impostare EUR come valuta operativa e verificare imposte e categorie di prezzo nel tenant prima di abilitare preventivi reali. EUR nel master non modifica automaticamente le valute native.
- Anagrafiche di riferimento: 14 prodotti dal catalogo FIKALYNDIA (6 frutto, 7 pala, 1 apicoltura complementare) e 6 colture dedicate, prezzi indicativi, biomassa a preventivo. Il master è separato dagli articoli vendibili nativi: nessuna giacenza o ordine, nessuna fattura o disponibilità inventata.
- Registri tenant-scoped: anagrafiche prodotto e coltura, appezzamenti e serre, cicli colturali, lotti di raccolta, lotti di trasformazione, controlli qualità, bilancio materia, piani serra B2B, commesse.
- Il catalogo nativo, CRM, preventivi/ordini, WMS, pianificazione, personale, workflow, audit, documenti e integrazioni rimangono i moduli upstream. Le nuove entità usano il framework nativo di custom entities; collegamenti tra record espressi come codici di riferimento, da evolvere in relazioni referenziali e workflow di rilascio vincolanti.
- Accesso dashboard autenticato; entità con `accessRestricted` e grant per entità. Admin/superadmin gestiscono i registri. L'employee predefinito accede alla dashboard ma non riceve il grant generico `entities.records.view`, che aprirebbe anche le entità personalizzate non riservate. Il ruolo opt-in `fikalyndia_reference_reader` va creato/assegnato dall'amministratore soltanto dopo aver verificato le entità non riservate del tenant; i grant specifici FIK sono limitati alle due anagrafiche. Qualificare isolamento e grant in runtime. Non inserire dati personali su GitHub.
- Branding: stessa icona pubblica del brand kit FIKALYNDIA, metadata, pagina operativa, barra laterale, schermata iniziale e compatibilità logo login; template standalone sincronizzato. Gli asset del prodotto restano nel sito pubblico.

## Localizzazione

16588 chiavi distinte riutilizzate da localizzazione italiana precedente, da 18867 voci inglesi analizzate in 35 dizionari. Sono state importate solo chiavi compatibili per testo inglese e segnaposto, esclusi contenuti specifici di altri progetti e valori/link non approvati. Nessun codice privato di altri progetti importato. I risultati sono documentati in [i18n-audit.json](i18n-audit.json). Le funzioni nuove o non analizzate ricadono nell'inglese upstream; la completezza linguistica globale non è attestata. Il nuovo modulo ha proprie traduzioni italiane e inglesi.

## Avvio in ambiente isolato

1. Clonare questo branch e inizializzare le submodule richieste da upstream (se presenti).
2. Node 24, Corepack e Yarn 4.17.1; leggere AGENTS.md e README di Open Mercato.
3. Preparare database PostgreSQL dedicato (mai produzione), configurazione locale da `apps/mercato/.env.example`. Segreti reali generati fuori Git; `DEMO_MODE=false`, `OM_FORCE_LOCALE=it`, `TZ=Europe/Rome`, enterprise disattivato. Non riutilizzare le credenziali pubblicate come esempi.
4. `corepack yarn install --immutable`; `corepack yarn build:packages`; `corepack yarn generate`; `corepack yarn build:packages`; usare lo script di inizializzazione documentato da upstream in una nuova istanza, senza dati demo.
5. Eseguire `node --test scripts/fikalyndia-reference.test.mjs` e `corepack yarn tsx --test scripts/fikalyndia-native-validation.test.ts`, typecheck, build e test di isolamento, quindi verificare i menu, i registri, seed e permessi. Non usare dati reali prima del collaudo.

## Integrità dei registri e seed

- I campi obbligatori, numerici, data e le opzioni ammesse usano anche le regole del validatore nativo lato server, oltre ai vincoli del form. I PUT devono includere i campi obbligatori, come avviene nel form nativo.
- Il seed delle anagrafiche usa ID deterministici scoped e verifica anche i record cancellati prima della creazione: la ripetizione seriale non sovrascrive i campi modificati, non riattiva record cancellati e non imposta un prezzo zero per la biomassa. Eseguire il seed soltanto durante l'inizializzazione serializzata; non è una garanzia atomica contro scritture concorrenti di un operatore.
- Le regole dei lotti non impongono ancora unicità del codice business, chiavi esterne o transizioni di rilascio qualità. Non usare come sistema di tracciabilità qualificato prima del collaudo transazionale.
- Test puri: riferimento commerciale, schema, campi seed, regole native dichiarate, grant, conservazione seed/isolamento e rifiuto duplicati.

## Gate prima dell'uso operativo

- [ ] Installazione e generazione dell'app sullo SHA esatto, build e typecheck.
- [ ] Test E2E: login, navigazione italiana, tenant e ruoli isolati, registri CRUD, seed ripetuto e referenze valide.
- [ ] EUR e IVA: configurazione approvata; mapping di SKU/UDM; singola fonte di verità per articoli, prezzi e magazzino.
- [ ] Integrazione preventivi/preordini sito tramite API privata autenticata, consenso e deduplicazione; nessuna chiave nel browser.
- [ ] Verifica di legami fra lotti, bilanci, controlli e regole di rilascio, gestione richiami, workflow e audit; i campi di stato non costituiscono un controllo automatico di sicurezza alimentare.
- [ ] Contabilità, fatturazione elettronica/SDI, eventuali accise, adempimenti cosmetici/agronomici e fiscali: integrazione e qualifica specifica; non inclusi nel modulo iniziale.
- [ ] Backup cifrati, ripristino, monitoraggio, gestione segreti e collaudo prestazioni; autorizzazione esplicita al deployment.
