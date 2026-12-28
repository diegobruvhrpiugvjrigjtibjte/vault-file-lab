# Security

([Italiano](#italiano))

## How the project works

Vault File Lab is a static site. Files are read, changed and saved inside the browser: there is no server code and no
upload. The Content Security Policy only lets the pages contact the site itself. Files and passwords stay in the memory
of the tab; only the theme and the language are written in `localStorage`.

- Files are never run. Programs and scripts are read as bytes. Pictures, audio and video are shown by the browser itself, with its own decoders.
- Each file is examined in its own separate process (a Web Worker).
- `.vault` files use the engine of Vault Semplice: Argon2id and AES-256-GCM, ML-KEM-1024 with X25519.
- This is not an antivirus: "Nothing unusual" does not mean that a file is safe.

A file that makes its content run as code in the page, data that leave the browser, or metadata that stay in a file
although the laboratory says they were removed are all security bugs.

## Reporting a vulnerability

Do not publish details or real files in an issue. Use **Security → Report a vulnerability** in this GitHub repository, or
write to info@vaultsemplice.com with the version, the browser, the steps to reproduce and the expected impact, using a
sample file without personal data.

## Italiano

Vault File Lab è un sito statico: i file vengono letti, modificati e salvati nel browser, senza caricamenti. File e
password restano nella memoria della scheda; nel `localStorage` finiscono solo tema e lingua. I file non vengono mai
eseguiti e ognuno viene esaminato in un processo separato. Non è un antivirus: "Niente di insolito" non vuol dire sicuro.

Per una vulnerabilità non pubblicare dettagli né file veri in una issue: usa **Security → Report a vulnerability** del
repository oppure scrivi a info@vaultsemplice.com, indicando versione, browser, passaggi per riprodurre e impatto, con un
file di prova senza dati personali.
