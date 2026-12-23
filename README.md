# Red Planet Juniors writing boards

Interactive boards for a Stage 3 writing program, made for a projector.

**Live site:** https://jasefreters.github.io/writing/

| Folder | What it is |
| --- | --- |
| `unit-1/` | Unit 1, Waratah Base: menu and Lessons 1 to 12 (Stage 3), with art and recorded voices |
| `unit-1-stage-2/` | The same story with Stage 2 skills. Uses the art and audio in `unit-1/` |
| `grammar/` | Weekly grammar and punctuation lessons: G1 Build the base, G2 Link it up, G3 Edit like an author |

Keys on a board: ← → steps, N teacher notes, T timer, B back to the menu.

What a class types on a board is saved in that browser only.

## Tests

`node --test tests/*.test.js` opens every step of every lesson (Node 22 and Playwright with Chromium).
