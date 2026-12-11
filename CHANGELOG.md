# Changelog

All notable changes to ats-cv-builder are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- CV form in English and Arabic, with an Arabic and English interface.
- One-column CV page for the browser's "Save as PDF", right to left for Arabic.
- Word (.docx) file made in the page, plain text file, and JSON Resume export and import.
- Checks that say why each finding matters. No score.
- Comparison with a pasted job ad that lists missing words without adding them.
- Several CVs saved in the browser, a copy for the other language, and a button that deletes all data.

### Fixed

- The emoji and symbol check now has the basis "app", not Greenhouse. The ©, ® and ™ signs are no longer flagged.
- Template text: "Company 1", "Employer name" and "School name" count. Real names with a number, such as "School 21", do not.
- A year alone as an end date is read as the whole year (December).
- A degree with only a graduation year gets no note. A degree with no date gets an information note.
- Current jobs are left out of the newest-first order check.
- Arabic Word file: a line with only an e-mail address, phone number or link is a left-to-right paragraph aligned right.
- The .txt file has no hidden direction marks.
- Links other than web addresses, `mailto:` and `tel:` are dropped when saving, importing and exporting.
- Characters XML does not allow (U+FFFE, U+FFFF, U+FDD0 to U+FDEF) are removed.
- Two tabs: when another tab saves or deletes, the open tab drops its waiting save and shows the saved data with a message.
- "Delete all my data from this browser" stays deleted. The empty CV shown afterwards is saved only once you type in it.
- Job-ad comparison: Arabic "ال" and one leading و، ب، ل، ف or ك are handled. English plurals and -ing and -ed forms match. Stop words with attached letters are ignored.
- Each finding starts with "Fix" or "Note" in words, not colour only.
- Import is a button that works with the keyboard.
- Remove and Move buttons name their entry, for example "Remove: Experience 1".
- Redrawing the form keeps focus and open panels.
- A half-typed date stays in its field with a visible error.
- `Ctrl+P` also gives the CV file name to the print window.
