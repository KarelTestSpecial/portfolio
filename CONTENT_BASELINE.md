# Content Baseline — Portfolio V2

**Live site:** https://kareltestspecial.github.io/portfolio/
**Baseline date:** 2026-11-14
**Branch:** `feat/portfolio-redesign-v2`
**Rule:** The redesign may change layout, styling and components. Text changes require explicit approval. The files below are the content source of truth for V2. Do not rewrite them and do not regenerate them blindly.

## Content sources

| File | Role |
|---|---|
| `src/data/cv.json` | Dutch CV content for V2 |
| `src/data/cv-eng.json` | English CV content for V2 |
| `projects/projects.tsv` | Project names, descriptions and links |
| `src/i18n/nl.json` | Dutch UI labels |
| `src/i18n/en.json` | English UI labels |
| `CV/cv.md` | Dutch CV source document (visible Dutch text matches `cv.json`) |

## Baseline hashes (SHA-256)

```text
94cd10d1649889447b3f5b8c613ca8f02aba8e4a7ec8ca48a9195f704e6c2cdd  src/data/cv.json
76dd9dd5b1fbe36081512437e373c834fa4fa90e7cc384d24763e5ab18105dd3  src/data/cv-eng.json
43f2f0900aab13ba3f7416275ad8a897765ebc180ad0614c1807c630c53dff1b  projects/projects.tsv
5c8d69a03017e59d9c7f732d582d3596e9f6d9a233de3b45ac4c2d5c5b79ac93  src/i18n/en.json
032e02fdb04c21249eb70b109d77deaaa7548fd66658c3cdd9bb90b6e2bccd58  src/i18n/nl.json
0ef42c1dfa06c0e24ddedc131aecbcc1edbf4cd842af4901b54868b9c3a199d7  CV/cv.md
```

## Content status

- The profile in `src/data/cv.json`, `src/data/cv-eng.json` and `CV/cv.md` was rewritten on 2026-11-14 with Karel's approval: the inactivity remark was removed and modern AI skills were added.
- On 2026-11-14 (later, same day) Karel rewrote the AI sentence of the profile in all three files: "moderne ontwikkelingen rond AI-agents: context engineering, harness engineering en agentic architecture" (EN equivalent). "Generative engineering" and the separate "AI-architectuur" were dropped — "agentic architecture" covers the latter, and Karel explicitly wants to keep the sentence short so a tired reader keeps reading. The em-dash before "van retrieval" became a comma in both languages.
- The skills section was refreshed on 2026-11-14 with Karel's supplied list, with a few corrections: FastAPI is grouped under Python, `LibreOffice` is spelled correctly, and outdated/duplicated tool entries were removed.
- `projects/projects.tsv` was regenerated from the Google Sheet by the sheet-write pipeline (`de2a2b8`, 2026-11-14); the hash above is post-rebase. The sheet remains the source of truth — do not hand-edit the TSV.
- On 2026-11-19 Karel removed the `YouTube Playlist Collector` project from both the Google Sheet and `projects/projects.tsv`; `sheet-sync.js --dry-run` confirms sheet and TSV are identical (19 projects). The hash above is updated accordingly.
- On 2026-12-09 `Connective Plugin Linux (fork + PR #55)` was added (sheet row 21 via `sheet-write.js`, then `sheet-sync`; 20 projects). **Removed again on 2026-12-17**: the merge landed on upstream branch `ai-slop`, not on `main` (default branch, still `d4482bc`), so the contribution is not on the branch users install from. Sheet row 21 deleted via Sheets API (`deleteDimension`), `sheet-sync` regenerated `projects/projects.tsv` (19 projects); `sheet-sync --dry-run` confirms sheet and TSV are identical. The hash above is updated accordingly.
- The live links for Vegan BioTech Report and Longevity Food Health were corrected to their lowercase GitHub Pages URLs on 2026-11-14; GitHub Pages paths are case-sensitive.
- The live site was serving the old profile and skills until V2 went live. Since 2026-11-14 it serves the current content in this baseline.
- Projects still match the live site verbatim; the remaining CV fields are unchanged apart from the approved profile and skills updates.
- The English CV is maintained as `src/data/cv-eng.json`; it is not a literal translation of `CV/cv.md` and must not be regenerated from it.
- On 2027-01-01 Karel reordered the projects on his request and then clarified the list was exhaustive: the section contains exactly the 13 listed projects. Sheet rows rewritten via `sheet-write.js --force` (readback confirmed); the six unlisted projects (Vegan BioTech Report, AutiWiki, Linux Partitie Analyser, Youtube Rightclick, Slim Window Video Viewer, MD Reader) were removed from the sheet, `sheet-sync` regenerated the TSV (13 projects), and the group order in `prototype/app.js` `renderProjects()` is website → github → chrome. The hash above is updated accordingly.
- On 2027-01-01 Karel asked to put the GitHub projects on top: the group order in `prototype/app.js` `renderProjects()` is now github → website → chrome. Content files (sheet, TSV, CV, i18n) are unchanged.