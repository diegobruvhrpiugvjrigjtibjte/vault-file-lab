# Vault File Lab

[English](README.md) · [Italiano](README.it.md)

Un laboratorio per esaminare qualsiasi file, con il codice pubblico, che funziona interamente nel browser. I file non
vengono caricati: si leggono, si modificano e si salvano sul tuo dispositivo.

**App:** https://file-lab.vaultsemplice.com/

![Vault File Lab](public/img/over-it.webp)

## Scaricare

- [Ultima versione](https://github.com/diegobruvhrpiugvjrigjtibjte/vault-file-lab/releases/latest): uno zip del sito pronto da servire, con il suo SHA-256
- [ZIP del codice sorgente](https://github.com/diegobruvhrpiugvjrigjtibjte/vault-file-lab/archive/refs/heads/main.zip)

## Cosa fa

- **Che cos'è davvero**: il tipo letto dal contenuto, per oltre 70 formati, e un avviso quando l'estensione dice altro
- **Editor dei byte**: sovrascrive, inserisce, elimina, incolla e riempie; cerca testo o byte con cifre sconosciute (`FF D8 ?? E0`), sostituisce, annulla e ripete, mette segnalibri con note, legge i byte come numeri, date e caratteri
- **Struttura interna**: le parti di immagini, documenti, archivi, programmi, audio, video, database e caratteri. Cliccane una per vedere i suoi byte, o estraila
- **Entropia**: un grafico di quanto sono imprevedibili i byte, con le zone di testo, compresse o forse cifrate
- **Stringhe**: tutto il testo leggibile, con link, email, indirizzi, percorsi e chiavi già separati
- **Metadati**: autore, fotocamera, date e luogo; li rimuove da JPEG, PNG, GIF, WebP, WAV, AVI, MP3, FLAC, MP4, MOV, M4A, 3GP, DOCX, XLSX, PPTX e OpenDocument. Il file pulito viene riesaminato
- **Hash**: SHA-256, SHA-384, SHA-512, SHA-3, BLAKE2, BLAKE3 e altri, 15 in tutto, sul file o su una selezione; incolla un hash o un file `SHA256SUMS` per controllarlo
- **File nascosti**: trova file dentro altri file, anche dopo la fine, e li estrae
- **Antivirus**: confronta il file, e quelli che contiene, con oltre 3 milioni di impronte di [ClamAV](https://www.clamav.net/) e oltre 4.000 regole YARA, usando [YARA-X](https://github.com/VirusTotal/yara-x) nel browser. Ogni regola che corrisponde mostra autore, fonte e licenza
- **Pixel**: cerca testo e file nascosti nei bit più bassi di un'immagine
- **Confronto**: due file fianco a fianco, alle stesse posizioni o seguendo i byte che si sono spostati
- **Conversioni**: Base64, esadecimale, URL, UTF-16, GZIP, zlib, XOR (con la ricerca delle chiavi da un byte), ordine di bit e byte
- **Vault**: cifra e apre i file `.vault` di [Vault Semplice](https://vaultsemplice.com), con una password o una chiave post-quantum
- **Rapporto**: tutto in un PDF, con caso, note e hash, oppure in JSON
- Più file insieme nelle schede, una tabella con tutti, menu del tasto destro, scorciatoie da tastiera, italiano e inglese, tema chiaro e scuro
- Nessun account, nessun tracciamento, nessun file caricato da altri siti

![Entropia](public/img/entropy-it.webp)

## Limiti

- L'antivirus è un secondo parere e non sostituisce quello del computer. Non è ClamAV al completo: mancano gli schemi che cercano dentro il codice. "Nessuna corrispondenza" non vuol dire che un file è sicuro
- Gli archivi 7z, RAR e cifrati non vengono aperti; le macro di Office vengono trovate ma non decompresse
- Le firme sono vecchie quanto l'ultimo aggiornamento del sito: la pagina Antivirus mostra la data
- I messaggi nascosti nei pixel si trovano solo se non sono cifrati o sparsi con una password
- Un'entropia alta è compatibile con la cifratura, ma una compressione molto efficace ha lo stesso aspetto: è un indizio, non una prova
- 512 MB per ogni file; il limite vero è la memoria del dispositivo
- Le firme digitali vengono trovate ma non verificate
- Dei formati senza vista della struttura si vede solo il tipo
- Il rapporto descrive un file. Non sostituisce un esperto né una procedura documentata
- Provato in Chrome su computer. Non ancora su un telefono vero, né in Firefox e Safari

## Controlla da te

Apri il laboratorio, premi F12 e guarda la scheda Rete mentre lavori: il file non esce. Il sito vieta anche alle proprie
pagine di contattare altri siti, con una Content Security Policy (`public/_headers`).

## Usarlo in locale


Il sito è statico: non c'è niente da compilare. Serve Node.js 20 o successivo.

```bash
npm run check   # tutti i file caricati dalle pagine esistono, nessun dato privato nel sito
npm test        # riconoscimento, struttura, pulizia, confronto, modifica, file danneggiati, hash, vault
npm run dev     # anteprima locale con wrangler (scaricato da npx)
```

Va bene anche un server statico qualsiasi, per esempio `python -m http.server --directory public`.

La struttura delle cartelle e l'elenco delle librerie sono nel [README inglese](README.md#structure).

## Firme dell'antivirus

I file in `public/av` non sono nostri e mantengono le loro licenze: le impronte di ClamAV sono GPL versione 2, le regole
YARA, raccolte da [YARA Forge](https://yarahq.github.io/), hanno la licenza di ogni autore. L'elenco completo è in
[LICENSES.txt](public/av/LICENSES.txt). I file `.bin` sono compressi e ogni byte è cambiato con un valore fisso (XOR 0xA5),
solo perché l'antivirus di chi visita il sito non scambi un elenco di firme per un virus. Si rifanno con `tools/lab-av.py`.

## Documenti

- [Changelog](CHANGELOG.md)
- [Come contribuire](CONTRIBUTING.md)
- [Sicurezza](SECURITY.md)
- [Licenza](LICENSE), [permessi aggiuntivi](PERMISSIONS.md), [licenza commerciale](COMMERCIAL.md)

## Licenza

Copyright 2026 Diego Lacarbonara. Il codice è pubblico ma non è open source: è distribuito con la [licenza PolyForm Noncommercial 1.0.0](LICENSE), come Vault Semplice, con [permessi aggiuntivi](PERMISSIONS.md). Il sito file-lab.vaultsemplice.com è gratuito per tutti, anche per lavoro, e i file sono tuoi. Chiunque può leggere e provare il codice. Per metterlo in un prodotto o servizio che produce guadagno serve una [licenza commerciale](COMMERCIAL.md). Inviando un contributo accetti che Diego Lacarbonara lo distribuisca con la licenza di questo repository e con licenze commerciali.

Fa parte dei progetti di [Vault Semplice](https://vaultsemplice.com/progetti).
