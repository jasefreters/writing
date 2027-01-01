// Builds a year page from <body data-year="5"> or a stage page from <body data-stage="3">. Writing and grammar are the stage
// lessons. Handwriting opens for the one year on a year page and for both years on a stage page.
// Writing always opens the base, never a lesson, so a class sees the base first (Jason, 2 Jan 2027).
{
const YEAR = +document.body.dataset.year, STAGE = +document.body.dataset.stage, S2 = STAGE ? STAGE === 2 : YEAR < 5;
const FROM = STAGE ? 's' + STAGE : 'y' + YEAR, HASH = STAGE ? '' : FROM + '-'; // tells a board which page to lead back to
const GRAMMAR = ['Build the base', 'Link it up', S2 ? 'Check your sentences' : 'Edit like an author'];
const TYPING = S2 ? ['Set up my device', 'Move and edit', 'Put it together'] : ['Beat the glare', 'Sit to last', 'Find the keys'];
const HAND = {
  3: ['Down letters l, t, i', 'j, full stops and commas', 'Clockwise letters r, n, m, h', 'b, p, k and question marks', 'Round letters c, o, a, d, g, q', 'e, s, f and exclamation marks'],
  4: ['Joins to short letters', 'More joins to short letters', 'Joins to tall letters', 'More joins to tall letters', 'Joins to a, c and d', 'Joins to g, o, q and s'],
  5: ['Print, capitals and numerals', 'Joins to short letters', 'Joins to tall letters', 'Joins to a, c and d', 'Joins to g, o and q', 'All joins in a passage'],
  6: ['Joins to short letters', 'Joins to tall letters', 'Level joins to short letters', 'Level joins to tall letters', 'Level joins to round letters', 'Joins to e, then a passage'],
  s2: ['Down letters and first joins', 'j, full stops, commas and joins', 'Clockwise letters and tall joins', 'b, p, k, ? and tall joins', 'Round letters and drop-in joins', 'e, s, f, ! and drop-in joins'],
  s3: ['Print and joins to short letters', 'Short joins and tall joins', 'Tall joins and level joins', 'Drop-in joins and level joins', 'More drop-in joins', 'Joins across a passage']
}[YEAR || FROM];
const write = '../unit-1' + (S2 ? '-stage-2' : '') + '/', gram = '../grammar' + (S2 ? '-stage-2' : '') + '/', hand = '../handwriting' + (S2 ? '-stage-2' : '') + '/';
const row = (href, n, t) => `<a href="${href}"><b>${n}</b>${t}</a>`;
const box = (c, t, rows) => `<section class="box ${c}"><h3>${t}</h3>${rows.join('')}</section>`;
// The Daily Dash is its own site (jasefreters/mathswarmup). Every day, so it sits above the weeks. It opens on the year after the #.
const DASH = 'https://jasefreters.github.io/mathswarmup/';
const maths = `<section class="box m"><h3>Maths warm-up, every day</h3><div>` + (STAGE ? (S2 ? [3, 4] : [5, 6]).map(y => `<a class="base" href="${DASH}#${FROM}-${y}">Year ${y}<span>The Daily Dash</span></a>`).join('')
  : `<a class="base" href="${DASH}#${FROM}">The Daily Dash<span>Five questions a day</span></a>`) + '</div></section>';
document.querySelector('main').innerHTML = maths + [0, 1, 2].map(w => `<div><h2>Week ${w + 1}</h2>` +
  box('g', 'Grammar, before writing', [row(`${gram}g${w + 1}/#${FROM}`, 'G' + (w + 1), GRAMMAR[w])]) +
  box('w', 'Writing', [`<a class="base" href="${write}#${FROM}">Waratah Base<span>Lessons ${w * 4 + 1} to ${w * 4 + 4}</span></a>`]) +
  box('h', (STAGE ? 'Handwriting and typing' : `Year ${YEAR} handwriting and typing`), [1, 2].map(i => w * 2 + i).map(n => row(`${hand}#${HASH}${n}`, 'H' + n, HAND[n - 1])).concat(row(`${hand}#${HASH}t${w + 1}`, 'T' + (w + 1), TYPING[w]))) +
  '</div>').join('');
}
