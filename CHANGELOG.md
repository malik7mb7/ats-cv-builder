# Changelog

All notable changes to ats-cv-builder are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-11

### Added

- CV form in English and Arabic, with an Arabic and English interface.
- One-column CV page for the browser's "Save as PDF", right to left for Arabic. `Ctrl+P` also gives the CV file name to the print window.
- Word (.docx) file made in the page, plain text file, and JSON Resume export and import. Import is a button that works with the keyboard.
- An Arabic Word file writes a line with only an e-mail address, phone number or link as a left-to-right paragraph aligned right. The .txt file has no hidden direction marks.
- Checks that say why each finding matters. No score. Each finding starts with "Fix" or "Note" in words, not colour only.
- The emoji and symbol check has the basis "app"; the ©, ® and ™ signs are not flagged.
- Template text such as "Company 1", "Employer name" and "School name" is found. Real names with a number, such as "School 21", are not.
- Dates: a year alone as an end date is read as the whole year (December). A degree with only a graduation year gets no note; a degree with no date gets an information note. Current jobs are left out of the newest-first order check. A half-typed date stays in its field with a visible error.
- Comparison with a pasted job ad that lists missing words without adding them. Arabic "ال" and one leading و، ب، ل، ف or ك are handled. English plurals and -ing and -ed forms match. Stop words with attached letters are ignored.
- Arabic matching uses `searchKey()` from arabic-kit v0.1.2 (`js/text.js`, copied unchanged into `app/vendor/arabic-kit/`), with a test that checks the file's sha256.
- Several CVs saved in the browser, a copy for the other language, and a button that deletes all data. After "Delete all", nothing is written back while every CV is empty, also when a setting or the interface language changes.
- Two tabs: when another tab saves or deletes, the open tab drops its waiting save and shows the saved data with a message.
- Links: only web addresses, `mailto:`, `tel:` and addresses typed as host and port (`example.com:8080/x`, `localhost:3000`) are kept when saving, importing and exporting. `javascript:1/x`, `data:1/x` and other schemes are dropped.
- Characters XML does not allow (U+FFFE, U+FFFF, U+FDD0 to U+FDEF) are removed.
- Remove and Move buttons name their entry, for example "Remove: Experience 1". Redrawing the form keeps focus and open panels.
- The page's security policy allows images only as `data:` addresses, so the empty page icon loads without a policy error.
- `npm start` serves the app on `127.0.0.1:8095`, a port of its own, so its saved data is not shared with other apps on the same address.
