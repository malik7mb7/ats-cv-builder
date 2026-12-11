# ats-cv-builder

Build a CV in Arabic or English in your browser, and save it as PDF, Word, plain text or JSON, with no account and no server.

![Screenshot of the English interface: the form for Lina Haddad on the left, and on the right a one-column preview of her CV with the name, contact details in the body, and the Summary, Experience, Education and Skills headings](docs/screenshot.png)

You type your own CV into a form. The app turns it into a plain one-column document that software and people can read: real headings, contact details in the body of the page, no tables, no pictures and no icons. It also lists points you may want to fix, and each point says why it is there.

The app shows checks, not a score. No tool can promise that an applicant tracking system will read a CV correctly, and this one does not.

## Quick start

You need [Node.js](https://nodejs.org/) 22 or later for the local server. There are no packages to install and there is no build step.

```bash
git clone https://github.com/malik7mb7/ats-cv-builder.git
cd ats-cv-builder
npm start
```

The terminal shows:

```text
> ats-cv-builder@0.1.0 start
> node scripts/serve.mjs

Open http://127.0.0.1:8095/
```

Open that address in your browser. Press `Ctrl+C` in the terminal to stop the server. To use another port, set the `PORT` environment variable, for example `PORT=3000 npm start` in bash.

The default port is 8095, not the common 8080. The browser keeps saved data per address (host and port), so two apps served on the same address would share their saved data. Each browser app by malik7mb7 has its own port for this reason. If you change the port, the CVs saved at the old address do not appear at the new one; export a JSON backup first.

The server listens on your own computer only (`127.0.0.1`) and serves only the app's own files.

Serve the files over HTTP. Do not open `index.html` straight from your disk: the app uses JavaScript modules, and browsers such as Chrome do not load them from a page opened as a file.

To host the app elsewhere, copy `index.html`, `app/` and `css/` to any static host that serves `.js` files as JavaScript.

## Usage

1. Fill in the form. The preview on the right updates as you type.
2. Choose the CV language (English or Arabic) and the date style under **CV settings**.
3. Read the **Checks** list and fix what applies to you.
4. Under **Save and download**, choose a format:
   - **Save as PDF** opens the print window. Choose "Save as PDF" and turn off "Headers and footers", so the browser does not add the date and page address to every page.
   - **Download Word (.docx)**
   - **Download text (.txt)**, for pasting into application forms.
   - **Export JSON (backup)**

The interface language and the CV language are separate. The button at the top switches the interface between English and formal Arabic.

### Example

The folder `examples/` holds a made-up CV for "Lina Haddad" in English and in Arabic. To load it, press **Import JSON** and choose `examples/lina-haddad-en.json`. It is added as a new CV.

**Download text** then gives a file named `Lina Haddad - CV.txt`. It is the same as `examples/lina-haddad-en.txt`, and a test checks this. It begins:

```text
Lina Haddad
Senior Accountant
lina.haddad@example.com | +962 7 9000 0000 | Amman, Jordan | linkedin.com/in/example-lina-haddad
Nationality: Jordanian | Notice period: One month

SUMMARY

Accountant with seven years of experience in month-end closing, VAT returns and audit preparation for trading companies in Jordan.

EXPERIENCE

Senior Accountant
Example Trading Co. | Amman, Jordan | Mar 2021 – Present
- Closed the monthly accounts in five working days instead of nine.
```

In the Arabic version (`examples/lina-haddad-ar.json`), each contact item is on its own line:

```text
لينا حداد
محاسبة أولى
lina.haddad@example.com
+962 7 9000 0000
عمّان، الأردن
linkedin.com/in/example-lina-haddad
```

![Screenshot of the Arabic interface, right to left: the form for لينا حداد on the right, and on the left the Arabic CV preview with each contact item on its own line and Levant month names in the dates](docs/screenshot-ar.png)

### Using the modules from Node.js

The modules that read the JSON, run the checks and compare a job ad also work in Node.js, which the tests use. Run this in the repository folder:

```bash
node --input-type=module -e '
import { readFileSync } from "node:fs";
import { parseImport } from "./app/jsonresume.js";
import { checkCv } from "./app/checks.js";
import { compareJobAd } from "./app/keywords.js";
const cv = parseImport(readFileSync("examples/lina-haddad-en.json", "utf8"));
cv.basics.phone = "";
cv.work[1].org = "Company 1";
console.log(checkCv(cv, "2026-12"));
const ad = "We are hiring an accountant. Requirements: IFRS, VAT, payroll, Oracle Financials. Experience with payroll and Power BI. Oracle Financials preferred.";
console.log(JSON.stringify(compareJobAd(ad, cv).missing));
'
```

The output:

```text
[
  { code: 'noPhone', level: 'info', basis: 'recruiter', where: '' },
  {
    code: 'placeholder',
    level: 'warn',
    basis: 'greenhouse',
    where: 'Company 1'
  }
]
[{"term":"payroll","count":2},{"term":"Oracle Financials","count":2},{"term":"hiring","count":1}]
```

In the app, the first finding reads "No phone number. Many employers call candidates." The second reads "This looks like template text left in place", with the source "Greenhouse support lists this as a cause of failed CV parsing." The job-ad comparison lists the words only. It does not add them to the CV.

## Features

**Outputs**

All outputs are made from one ordered list of blocks (`app/layout.js`), so the content and the reading order are the same in each.

- **PDF** through the browser's print window. One column, real headings, contact details in the body, plain bullets, and no tables, pictures or icons. Arabic CVs run right to left. E-mail addresses, phone numbers and links are kept left to right inside Arabic text. `Ctrl+P` also gives the CV's file name to the print window.
- **Word (.docx)**, made in the page. It uses the built-in Title, Heading 1, Heading 2 and List Bullet styles, with real bullet lists. Arabic CVs have right-to-left paragraphs and sections. In an Arabic CV, a line that holds only an e-mail address, phone number or link is a left-to-right paragraph aligned right, so other readers keep "+962 ..." in order. There are no tables, text boxes, headers or footers. The file properties hold only the title and the language. The example CV makes a file of about 11 KB.
- **Plain text (.txt)** for pasting into application forms. It has no hidden direction marks.
- **JSON Resume** export and import, in the [jsonresume.org](https://jsonresume.org/schema) format. Fields that the format does not have are kept under `x-ats-cv-builder`.

**Writing the CV**

- Several CVs in one browser.
- The form works with the keyboard. **Import JSON** is a button, and the **Remove** and **Move** buttons name their entry, for example "Remove: Experience 1". Focus and open panels stay in place when the form is redrawn. A half-typed date stays in its field and shows an error.
- **Copy as Arabic version** and **Copy as English version** copy a CV with the headings in the other language. You translate the text yourself. Nothing is translated automatically.
- Optional details that are common in the Gulf: nationality, visa status, notice period and driving licence, plus free "label: value" lines.
- No fields for a photo, age, marital status or religion.
- Dates as month name and year (`Mar 2024`), or as `03/2024`. Arabic CVs can use Gulf month names (يناير، فبراير، مارس) or Levant month names (كانون الثاني، شباط، آذار).
- An option to put education before experience, for recent graduates.

**Checks and job ads**

- Checks for missing contact details, jobs without a title, employer or dates, an end date before the start, dates in the future, jobs not in order, very long points, emoji and symbols, letter-spaced words, template text such as "Company 1", a CV language that does not match the text, and a CV longer than about two pages.
- Each check states its basis: the Greenhouse support article on failed parsing, what a reader needs to understand the CV, a contradiction in the CV itself, or the app's own reasoning where no vendor source exists. The emoji and symbol check uses the app's own reasoning. Greenhouse backs the letter-spaced text and template text checks.
- Template text means values such as "Company 1", "Employer name" or "School name". Real names that contain a number, such as "School 21", are not flagged. The ©, ® and ™ signs are not flagged as symbols.
- A year on its own as an end date is read as the whole year, up to December. A current job is left out of the newest-first order check. A degree with only a graduation year gets no note; a degree with no date at all gets an information note.
- Each finding starts with the word "Fix" or "Note", so its level does not depend on colour.
- **Compare with a job ad.** Paste an ad, and the app lists its words and phrases that are not in your CV. The screen says: "Add a word only if it is true for you." Arabic matching ignores diacritics and letter variants. It also removes "ال" and tries words with and without one leading و، ب، ل، ف or ك. English plurals and -ing and -ed forms match their base word, so "reports" matches "report". The ad is not saved.

## Privacy

- No server, no account and no tracking.
- The page's Content Security Policy includes `connect-src 'none'`, so the browser blocks requests from the app's scripts. Images are allowed only as `data:` addresses, for the empty page icon; the app shows no images. You can check this in the network panel of your browser's developer tools.
- Your CVs are saved in the browser's `localStorage` on your device. They are not encrypted.
- **Delete all my data from this browser** removes every CV the app saved. The data stays deleted. The empty CV shown afterwards is not saved, also when you change a setting or the interface language. It is saved once it has content.
- Links other than web addresses, `mailto:` and `tel:` (for example `javascript:` or `data:`) are dropped when you save, import or export.
- Characters that XML does not allow (U+FFFE, U+FFFF and U+FDD0 to U+FDEF) are removed.

## What we know about applicant tracking systems

- Greenhouse's support article [Unsuccessful resume parse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse) lists these causes of bad parses: photos and graphics, tables and columns, name and contact details in headers, footers or text boxes, letter-spaced text, and placeholder text. The layout and the checks follow this list.
- Greenhouse and Lever reject applications automatically only on answers to screening questions that the employer sets up, not on the layout of the CV ([Greenhouse application rules](https://support.greenhouse.io/hc/en-us/articles/203105595-Application-Rules-Overview)).
- There is no standard "ATS score". The vendors' systems are closed, and each employer configures its own. So no tool can promise a result, and this app does not show a score.

## Limits

Please read these before you rely on the app.

- **What was tested.** PDFs were printed with Chrome 158 on Windows (headless, `Page.printToPDF`, the same engine as "Save as PDF"). They contain real text and no pictures, with the fonts embedded (Arial for English, Segoe UI for Arabic). The one-page example is about 53 to 66 KB. The PDF is tagged when tagging is on. The .docx files were opened in Microsoft Word on Windows without repair prompts; Arabic paragraphs were right to left, contact lines such as "+962 ..." kept their order, and bullet lists were real lists.
- **Text extraction.** Text was extracted from the PDFs with poppler `pdftotext`, PyMuPDF and pdfminer.six. The English text came out complete and in order with all three. For Arabic, poppler gave the correct order. PyMuPDF gave the correct words, but some lines that mix dates, numbers and separators came out in display order. pdfminer.six gave display order and Arabic presentation-form characters. This is how Arabic is stored in PDF files in general, not a problem specific to this app. For Arabic CVs, the app recommends the .docx where the employer accepts Word files.
- **Not tested:** Firefox, Safari, the print window of Edge, macOS, Linux, phones, LibreOffice, Google Docs, and any real applicant tracking system or commercial parser.
- **No promise.** Passing the checks does not mean any system will read the CV correctly.
- **Data can be lost.** Clearing the browser's data deletes your CVs. Export a JSON backup.
- **Shared computers.** Anyone who uses the same browser profile can open your CVs. Delete your data when you finish.
- **One browser, one address.** Data stays in the browser and at the address where you saved it. There is no sync between browsers or devices.
- **Two tabs.** If another tab saves or deletes data, the open tab drops its waiting save, shows the saved data and tells you so. Changes you typed in the open tab in that moment are not kept.
- Not included: photos, more than one layout, cover letters, AI writing, Hijri dates, Arabic-Indic digits in the CV, and reading an existing PDF or Word CV.

## Development

```bash
npm test
```

The end of the output looks like this (the time differs on each run):

```text
ℹ tests 100
ℹ suites 0
ℹ pass 100
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 390.5648
```

The tests run in Node.js and do not replace a check of the interface in a browser. CI runs them on Ubuntu and Windows with Node.js 22 and 24. CI has no browser job, so the print layout, the right-to-left display and the download buttons are checked by hand. To check this README:

```bash
npm run readme:check
```

Project layout:

| Path | Contents |
|---|---|
| `index.html`, `css/` | The page and its styles, including the print styles |
| `app/layout.js` | The CV as one ordered list of blocks, and the headings and month names |
| `app/render.js` | The preview page and the plain text |
| `app/docx.js`, `app/zip.js` | The Word file |
| `app/jsonresume.js` | JSON Resume export and import |
| `app/checks.js` | The checks |
| `app/keywords.js` | The job-ad comparison |
| `app/vendor/arabic-kit/` | `text.js` from arabic-kit v0.1.2, unchanged, for matching Arabic words |
| `app/i18n.js` | Interface text in English and Arabic |
| `app/store.js`, `app/model.js` | Saving and cleaning the data |
| `scripts/` | The local server and the README check |
| `examples/` | The made-up example CV in both languages |
| `tests/` | The tests |

## Contributing

Bug reports and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you start, and see [CHANGELOG.md](CHANGELOG.md) for what changed. Do not attach a real CV to an issue; use the example files instead.

## Security

To report a security problem, follow [SECURITY.md](SECURITY.md). Do not open a public issue.

## License

MIT. See [LICENSE](LICENSE).

Made by [malik7mb7](https://malik7mb7.com/en/).
