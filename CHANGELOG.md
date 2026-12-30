# Changelog

## 1.1.1 — 2026-12-30

- Encryption updated to the engine of Vault Semplice 4.4.1: stricter checks on altered `.vault` files. Files made with earlier versions still open.
- The reports now show the right version number.

## 1.1.0 — 2026-12-28

- Antivirus that works in the browser: over 3 million ClamAV fingerprints (files and parts of Windows programs) and over 4,000 YARA rules, run by YARA-X. It also opens archives, Office documents, compressed PDF parts and email attachments, and shows author, source and licence of every rule that matches.
- Pixels: looks for messages hidden in the lowest bits of a picture, and shows one bit at a time.
- Warning when the metadata of a file name different towns.
- Antivirus results in the PDF and JSON reports.
- `tools/lab-av.py` builds the signature files from the official sources.

## 1.0.0 — 2026-12-28

First version.

- Real type of a file from its content (over 70 formats), with a warning when the extension does not match.
- Byte editor: overwrite, insert, delete, paste, fill, search text or bytes with unknown digits, replace, undo, bookmarks, bytes read as numbers and dates.
- Internal structure of pictures, documents, archives, programs, audio, video, databases, fonts and more, with extraction of the parts.
- Entropy graph with zones, frequency of the bytes, pairs of bytes and map of the file.
- Strings in ASCII, UTF-8 and UTF-16, with links, emails, addresses, paths and keys separated.
- Metadata, with removal from 16 formats and a second examination of the cleaned file.
- 15 hashes, on the whole file or on a selection, and check against a list.
- Files hidden inside other files, conversions, search for one-byte XOR keys.
- Comparison of two files, at the same positions or following moved bytes.
- Encryption and decryption of `.vault` files, with a password or a post-quantum key.
- Report in PDF and JSON.
- Several files at once, right-button menus, English and Italian, light, dark and automatic theme.
