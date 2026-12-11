# Vendored arabic-kit

`text.js` is a byte-for-byte copy of `js/text.js` from [arabic-kit](https://github.com/malik7mb7/arabic-kit) tag `v0.1.2` (same author, MIT licence). It has no imports, so the browser loads it as it is. The app uses only `searchKey()`, to match the words of a job ad with the CV.

sha256 of the file: `2b15ee31426e1ddd2f585e987c426d65253710a714056f54512f56ab73200747`

`tests/vendor.test.mjs` checks this hash. To update the copy, take the file from a newer arabic-kit tag without changes, then update the tag name and the hash here and in the test.
