# Red Planet Juniors writing boards: guidance for changes

Interactive boards for a Stage 3 writing program (multi-age Year 5/6), plus a Stage 2 version. Static pages on GitHub Pages (`main`, root). Each board is one HTML file: `unit-1/` (12 lessons, art and audio), `unit-1-stage-2/` (same story, Stage 2 skills, uses the art and audio from `unit-1/`), `grammar/g1` to `g3` (weekly grammar and punctuation lessons), `handwriting/` and `handwriting-stage-2/` (six 15-minute handwriting lessons and three typing sessions each, one HTML file per stage; the letter shapes come from the Edu NSW ACT fonts, so no font is loaded; the source is in the project files), and `year-3/` to `year-6/` (single-year classes) with `stage-2/` and `stage-3/` (composite classes), the six pages the front page links to. They link to the boards with `#y5` or `#s3`, so the way back leads to the same page. Writing always opens at the base, never at a lesson. `#y5-3` opens handwriting lesson 3 and `#y5-t1` typing 1 for Year 5 only. `shared/year-link.js` and the handwriting page read it. Lesson names on the year pages are in `shared/year-page.js`. The maths link at the top of each opens The Daily Dash (`jasefreters/mathswarmup`, its own site) at `#y5` or `#s3-5`, which leads back here.

- **Ask first.** Anything that changes how the site looks or works is shown to Jason as a plain before-and-after, and waits for a yes. Tests, notes and fixes nobody sees can go ahead.
- Australian spelling. Plain words, no Oxford comma.
- This repository and its website are public: no student information, passwords or private details.
- **NSW, not US.** The `k12-*` skills assume US standards. Here, use NSW syllabus outcomes and the department's scope and sequence, skip any question about a US state or Common Core, and keep the explicit teaching order: I do, We do, You do.
- **Settled rules** for lessons, groups, books and texts are in `.claude/skills/unit-builder/SKILL.md`. Read it before adding or editing a lesson.
- Class writing typed on a board is saved in that browser only. Unit 1 keys start `wb:` and Stage 2 keys `wb2:`; keep them separate.
- Lines with a recording (`unit-1/audio/`) stay word for word, or the voice won't match.
- When Crew Book pages move, update `BOOK_PAGES` in the board and the page numbers in the lesson notes.
- Every lesson adds up to 45 minutes, warm-up included.

## Before publishing

`node --test tests/*.test.js` opens every step of every lesson. Then look at the changed lesson at projector size and on a phone, on both vote branches.
