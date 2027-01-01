# Red Planet Juniors writing boards

Interactive boards for a Stage 3 writing program, made for a projector.

**Live site:** https://jasefreters.github.io/writing/

| Folder | What it is |
| --- | --- |
| `year-3/` to `year-6/` | One page a year: every Unit 1 lesson, week by week, with that year's handwriting only |
| `shared/` | What the year pages share, and the script that leads a board back to its year page |
| `stage-2/`, `stage-3/` | The same page for composite classes, with both years' handwriting |
| `unit-1/` | Unit 1, Waratah Base: menu and Lessons 1 to 12 (Stage 3), with art and recorded voices |
| `unit-1-stage-2/` | The same story with Stage 2 skills. Uses the art and audio in `unit-1/` |
| `grammar/` | Weekly grammar and punctuation lessons: G1 Build the base, G2 Link it up, G3 Edit like an author |

Keys on a board: ← → steps, N teacher notes, T timer, B back to the menu.

What a class types on a board is saved in that browser only.

## Tests

`node --test tests/*.test.js` opens every step of every lesson (Node 22 and Playwright with Chromium).
