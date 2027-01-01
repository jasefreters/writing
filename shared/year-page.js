// Builds a year page from <body data-year="5">. Writing and grammar are the stage lessons; handwriting opens for this year only.
{
const YEAR = +document.body.dataset.year, S2 = YEAR < 5;
const WRITING = ['The perfect base', 'Brochure or reality?', 'My crew member', "Fixing Leo's log", 'The vote', 'Into the unknown', 'Plan the twist', 'The opening', 'The surprise', 'The ending', 'Edit and publish', 'Launch Broadcast'];
const GRAMMAR = ['Build the base', 'Link it up', S2 ? 'Check your sentences' : 'Edit like an author'];
const TYPING = S2 ? ['Set up my device', 'Move and edit', 'Put it together'] : ['Beat the glare', 'Sit to last', 'Find the keys'];
const HAND = {
  3: ['Down letters l, t, i', 'j, full stops and commas', 'Clockwise letters r, n, m, h', 'b, p, k and question marks', 'Round letters c, o, a, d, g, q', 'e, s, f and exclamation marks'],
  4: ['Joins to short letters', 'More joins to short letters', 'Joins to tall letters', 'More joins to tall letters', 'Joins to a, c and d', 'Joins to g, o, q and s'],
  5: ['Print, capitals and numerals', 'Joins to short letters', 'Joins to tall letters', 'Joins to a, c and d', 'Joins to g, o and q', 'All joins in a passage'],
  6: ['Joins to short letters', 'Joins to tall letters', 'Level joins to short letters', 'Level joins to tall letters', 'Level joins to round letters', 'Joins to e, then a passage']
}[YEAR];
const write = '../unit-1' + (S2 ? '-stage-2' : '') + '/', gram = '../grammar' + (S2 ? '-stage-2' : '') + '/', hand = '../handwriting' + (S2 ? '-stage-2' : '') + '/';
const row = (href, n, t) => `<a href="${href}"><b>${n}</b>${t}</a>`;
const box = (c, t, rows) => `<section class="box ${c}"><h3>${t}</h3>${rows.join('')}</section>`;
document.querySelector('main').innerHTML = [0, 1, 2].map(w => `<div><h2>Week ${w + 1}</h2>` +
  box('g', 'Grammar, before writing', [row(`${gram}g${w + 1}/#y${YEAR}`, 'G' + (w + 1), GRAMMAR[w])]) +
  box('w', 'Writing', [1, 2, 3, 4].map(i => w * 4 + i).map(n => row(`${write}#y${YEAR}-l${n}`, n, WRITING[n - 1]))) +
  box('h', `Year ${YEAR} handwriting and typing`, [1, 2].map(i => w * 2 + i).map(n => row(`${hand}#y${YEAR}-${n}`, 'H' + n, HAND[n - 1])).concat(row(`${hand}#y${YEAR}-t${w + 1}`, 'T' + (w + 1), TYPING[w]))) +
  '</div>').join('');
}
