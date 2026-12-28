# Vault File Lab

[English](README.md) · [Italiano](README.it.md)

A laboratory for examining any file, with public source code, that runs entirely in the browser. Your files are not
uploaded: they are read, changed and saved on your device.

**App:** https://file-lab.vaultsemplice.com/

![Vault File Lab](public/img/over-en.webp)

## Download

- [Latest release](https://github.com/diegobruvhrpiugvjrigjtibjte/vault-file-lab/releases/latest): a zip of the ready-to-serve site, with its SHA-256
- [Source code ZIP](https://github.com/diegobruvhrpiugvjrigjtibjte/vault-file-lab/archive/refs/heads/main.zip)

## Features

- **What it really is**: the type read from the content, for over 70 formats, and a warning when the extension says something else
- **Byte editor**: overwrite, insert, delete, paste and fill; search text or bytes with unknown digits (`FF D8 ?? E0`), replace, undo and redo, bookmarks with notes, bytes read as numbers, dates and characters
- **Internal structure**: the parts of pictures, documents, archives, programs, audio, video, databases and fonts. Click one to see its bytes, or extract it
- **Entropy**: a graph of how unpredictable the bytes are, with the zones that are text, compressed or perhaps encrypted
- **Strings**: all the readable text, with links, emails, addresses, paths and keys already separated
- **Metadata**: author, camera, dates and place; removal from JPEG, PNG, GIF, WebP, WAV, AVI, MP3, FLAC, MP4, MOV, M4A, 3GP, DOCX, XLSX, PPTX and OpenDocument. The clean file is examined again
- **Hashes**: SHA-256, SHA-384, SHA-512, SHA-3, BLAKE2, BLAKE3 and others, 15 in all, on the file or on a selection; paste a hash or a `SHA256SUMS` file to check it
- **Hidden files**: finds files inside other files, even after the end, and extracts them
- **Antivirus**: compares the file, and those inside it, with over 3 million [ClamAV](https://www.clamav.net/) fingerprints and over 4,000 YARA rules, using [YARA-X](https://github.com/VirusTotal/yara-x) in the browser. Every rule that matches comes with its author, source and licence
- **Pixels**: looks for text and files hidden in the lowest bits of a picture
- **Comparison**: two files side by side, at the same positions or following the bytes that moved
- **Conversions**: Base64, hexadecimal, URL, UTF-16, GZIP, zlib, XOR (with a search for one-byte keys), bits and byte order
- **Vault**: encrypts and opens the `.vault` files of [Vault Semplice](https://vaultsemplice.com), with a password or a post-quantum key
- **Report**: everything in a PDF, with case, notes and hashes, or in JSON
- Several files at once in tabs, a table of all of them, right-button menus, keyboard shortcuts, English and Italian, light and dark theme
- No account, no tracking, no files loaded from other sites

![Entropy](public/img/entropy-en.webp)

## Limits

- The antivirus is a second opinion, not a replacement for the one on your computer. It is not the whole of ClamAV: the patterns that look inside the code are missing. "No match" does not mean that a file is safe
- 7z, RAR and encrypted archives are not opened; Office macros are found but not decompressed
- The signatures are as old as the last update of the site: the Antivirus page shows the date
- Messages hidden in pixels are found only if they are not encrypted or scattered with a password
- High entropy is compatible with encryption, but very good compression looks the same: it is a clue, not proof
- 512 MB for each file; the real limit is the memory of the device
- Digital signatures are found but not verified
- Of the formats without a structure view you only see the type
- The report describes a file. It does not replace an expert or a documented procedure
- Tested in Chrome on a computer. Not yet tested on a real phone, nor in Firefox and Safari

## Check it yourself

Open the laboratory, press F12 and look at the Network tab while you work: your file does not leave. The site also
forbids its own pages from contacting other sites, with a Content Security Policy (`public/_headers`).

## Run it locally

The site is static: no build step. Requirements: Node.js 20 or later.

```bash
npm run check   # every file the pages load exists, no private data in the site
npm test        # recognition, structure, cleaning, comparison, editing, damaged files, hashes, vault
npm run dev     # local preview with wrangler (downloaded by npx)
```

Any static server works too, for example `python -m http.server --directory public`.

## Structure

```text
public/
  index.html             Introduction
  app/                   The laboratory: views, byte editor, graphs, report
  guide/, privacy/       Guide and privacy page
  lib/detect.js          Real type of a file, files inside files
  lib/parse.js           Internal structure and metadata
  lib/clean.js           Removal of the metadata
  lib/analyze.js         Entropy, strings, search, comparison, conversions
  lib/buffer.js          Edits with undo and redo, without copying the file
  lib/pixels.js          Messages hidden in the pixels
  av/                    Antivirus: engine, signatures, sources and licences
  worker.js              Runs the engine in a separate process for each file
  vendor/                Libraries, with their licences
tests/                   Node tests, with generated samples
scripts/check.mjs        Static checks
tools/lab-av.py          Builds the signature files in public/av
wrangler.jsonc           Cloudflare Worker with static assets
```

Libraries, all served from this site: [hash-wasm](https://github.com/Daninet/hash-wasm) (MIT),
[pdf-lib](https://github.com/cantoo-scribe/pdf-lib) in the Cantoo version (MIT), the engine of
[Vault Semplice](https://github.com/diegobruvhrpiugvjrigjtibjte/vault-semplice) with
[noble](https://github.com/paulmillr/noble-post-quantum) (MIT), [YARA-X](https://github.com/VirusTotal/yara-x) (BSD 3-Clause), and icons from Font Awesome Free (CC BY 4.0).

## Antivirus signatures

The files in `public/av` are not ours and keep their own licences: the ClamAV fingerprints are GPL version 2, and the YARA
rules, collected by [YARA Forge](https://yarahq.github.io/), have the licence of each author. The full list is in
[LICENSES.txt](public/av/LICENSES.txt). The `.bin` files are compressed and every byte is changed with a fixed value (XOR
0xA5), only so that the antivirus of a visitor does not mistake a list of signatures for a virus.

## Documents

- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [License](LICENSE), [additional permissions](PERMISSIONS.md), [commercial license](COMMERCIAL.md)

## License

Copyright 2026 Diego Lacarbonara. The code is public but it is not open source: it is released under the [PolyForm Noncommercial License 1.0.0](LICENSE), like Vault Semplice, with [additional permissions](PERMISSIONS.md). The site file-lab.vaultsemplice.com is free for everyone, also for work, and your files are yours. Anyone may read and test the code. Putting the code in a product or service that makes money needs a [commercial license](COMMERCIAL.md). By sending a contribution you agree that Diego Lacarbonara may distribute it under the license of this repository and under commercial licenses.

Part of the [Vault Semplice](https://vaultsemplice.com/progetti) projects.
