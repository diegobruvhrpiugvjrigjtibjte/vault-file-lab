# Contributing

Thank you for your interest in Vault File Lab. ([Italiano](#italiano))

## Local development

1. Install Node.js 20 or later.
2. Run `npm run check` for the static checks and `npm test` for the tests of the engine.
3. Start the preview with `npm run dev`, or serve `public/` with any static server.

There is no build step: edit the files in `public/` directly.

## Pull requests

- Keep all the work on files in the browser: no uploads, trackers, accounts or files loaded from other sites.
- A damaged or hostile file must give a partial result, never a crash: add a test when you add a format.
- What the laboratory says it removed must really be missing from the saved file.
- Text that comes from a file is always shown as text, never as HTML.
- Never add real files to the tests: use generated samples.
- Describe the behaviour, the reason and the tests you ran.

For security bugs follow [SECURITY.md](SECURITY.md) and do not post details in a public issue.

## Italiano

1. Installa Node.js 20 o successivo.
2. `npm run check` per i controlli statici e `npm test` per le prove del motore.
3. `npm run dev` per l'anteprima, oppure servi `public/` con un server statico qualsiasi.

Non c'è niente da compilare: si modificano direttamente i file in `public/`. I file devono restare nel browser, un file
danneggiato deve dare un risultato parziale e mai un blocco, e il testo che viene da un file va mostrato sempre come
testo. Non usare file veri nelle prove.
