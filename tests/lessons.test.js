// Opens every lesson in the browser and goes through every step, looking for script errors, empty screens and text
// that runs off the side of the board. Run: node --test tests/*.test.js   (Node 22 and Playwright with Chromium)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { chromium } = require('playwright');
const url = (p) => 'file://' + path.join(__dirname, '..', p, 'index.html');
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });
const open = async (p) => {
  const page = await browser.newPage({ viewport: { width: 1640, height: 940 } });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route(/^https?:/, (r) => r.abort());
  await page.goto(url(p));
  return page;
};

for (const unit of ['unit-1', 'unit-1-stage-2']) {
  test(`${unit}: every step of every lesson shows something and nothing breaks`, async () => {
    const page = await open(unit);
    const r = await page.evaluate(async () => {
      const bad = []; let steps = 0;
      const lessons = Array.isArray(LESSONS) ? LESSONS.map((_, i) => i) : Object.keys(LESSONS);
      for (const id of lessons) {
        const L = LESSONS[id];
        if (!L || !L.steps || !L.steps.length) continue;
        for (let i = 0; i < L.steps.length; i++) {
          for (let sub = 0; ; sub++) {
            view.screen = 'lesson'; view.lesson = id; view.step = i; view.sub = sub;
            const at = `lesson ${id} step ${i + 1} (${L.steps[i].type})`;
            try { renderLesson(); if (sub >= subCount(L.steps[i])) break; } catch (e) { bad.push(at + ': ' + e.message); break; }
            const el = document.querySelector('#screen');
            steps++;
            if (el.innerText.trim().length < 5) bad.push(at + ' is empty');
            if (/undefined|\[object Object\]|NaN/.test(el.innerText)) bad.push(at + ' shows a code word');
            if (sub + 1 >= subCount(L.steps[i])) break;
          }
        }
      }
      return { bad, steps };
    });
    assert.deepStrictEqual(r.bad, []);
    assert.ok(r.steps > 30, 'only ' + r.steps + ' steps were found');
    assert.deepStrictEqual(page.errors, []);
    await page.close();
  });
}

for (const g of ['grammar/g1', 'grammar/g2', 'grammar/g3', 'grammar-stage-2/g1', 'grammar-stage-2/g2', 'grammar-stage-2/g3']) {
  test(`${g}: every slide opens`, async () => {
    const page = await open(g);
    const r = { bad: [], n: 0 };
    let last = '', same = 0;
    while (same < 6 && r.n < 200) { // the last slide stops changing
      const t = await page.evaluate(() => document.querySelector('#stage').innerText);
      if (t.trim().length < 20 || /undefined|\[object Object\]|NaN/.test(t)) r.bad.push('after ' + r.n + ' slides: ' + t.slice(0, 60));
      if (t === last) same++; else { same = 0; r.n++; }
      last = t;
      await page.keyboard.press('ArrowRight');
    }
    assert.deepStrictEqual(r.bad, []);
    assert.ok(r.n > 3);
    assert.deepStrictEqual(page.errors, []);
    await page.close();
  });
}

// Taps every lesson tile on the menu, as a teacher would, in a browser with nothing saved. Catches a lesson that is
// built but still locked on the menu. Lessons 6 to 12 are opened once for each vote path.
for (const unit of ['unit-1', 'unit-1-stage-2']) {
  for (const path of ['crater', 'rover']) {
    test(`${unit}: every menu tile opens its lesson (${path} path, nothing saved)`, async () => {
      const page = await open(unit);
      const shut = [];
      for (let n = 1; n <= 12; n++) {
        await page.evaluate(() => localStorage.clear());
        await page.reload();
        const tile = page.locator(`#screen .tile[data-lesson="${n}"]`);
        if (await tile.count() !== 1) { shut.push(n + ': no tile'); continue; }
        if (await tile.getAttribute('aria-disabled') === 'true') { shut.push(n + ': locked'); continue; }
        await tile.click();
        const pick = page.locator(`#screen .pick button[data-b="${path}"]`);
        if (await pick.count()) await pick.click();
        const st = await page.evaluate(() => ({ screen: view.screen, lesson: String(view.lesson), text: document.querySelector('#screen').innerText.trim().length }));
        if (st.screen !== 'lesson' || st.lesson !== String(n) || st.text < 5) shut.push(n + ': did not open (' + JSON.stringify(st) + ')');
      }
      assert.deepStrictEqual(shut, []);
      assert.deepStrictEqual(page.errors, []);
      await page.close();
    });
  }
}

// The Your turn screen: every help button opens its card and closes again, and nothing is cut off at board size.
for (const unit of ['unit-1', 'unit-1-stage-2']) {
  test(`${unit}: Your turn fits the board and its help buttons work in every lesson`, async () => {
    const page = await open(unit);
    const bad = await page.evaluate(() => {
      const bad = [];
      for (let n = 1; n <= 12; n++) {
        view.screen = 'lesson'; view.lesson = n; view.sub = 0;
        view.step = LESSONS[n].steps.findIndex((s) => s.type === 'yourturn');
        renderLesson();
        const side = document.querySelector('.yt .side');
        const fits = (at) => document.querySelectorAll('.yt .ch, .yt .cb, .yt .side:not([hidden])').forEach((e) => {
          if (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) bad.push(`lesson ${n} ${at}: text is cut off`);
        });
        fits('closed');
        const buttons = [...document.querySelectorAll('.yt .help button')];
        if (buttons.length < 2) bad.push(`lesson ${n}: help buttons missing`);
        for (const b of buttons) {
          b.click();
          if (side.hidden || side.innerText.trim().length < 15) bad.push(`lesson ${n} ${b.textContent}: did not open`);
          fits(b.textContent);
          b.click();
          if (!side.hidden) bad.push(`lesson ${n} ${b.textContent}: did not close`);
        }
      }
      return bad;
    });
    assert.deepStrictEqual(bad, []);
    assert.deepStrictEqual(page.errors, []);
    await page.close();
  });
}

// Together, Writer's move, Watch it built and the brochure: nothing is cut off, on any press of Next or any tab.
for (const unit of ['unit-1', 'unit-1-stage-2']) {
  test(`${unit}: teaching screens fit the board on every press`, async () => {
    const page = await open(unit);
    const bad = await page.evaluate(() => {
      const bad = [];
      for (let n = 1; n <= 12; n++) LESSONS[n].steps.forEach((s, i) => {
        if (!/^(move|built|together|brochure)$/.test(s.type)) return;
        view.screen = 'lesson'; view.lesson = n; view.step = i;
        for (let q = 0; q < subCount(s); q++) {
          view.sub = q; renderLesson();
          const tabs = [...document.querySelectorAll('.tabrow button')];
          for (const t of tabs.length ? tabs : [null]) {
            if (t) t.click();
            document.querySelectorAll('.tg-left, .pt, .poster .body').forEach((e) => {
              if (e.scrollHeight > e.clientHeight + 12) bad.push(`lesson ${n} ${s.type} press ${q}: text is cut off`);
            });
          }
        }
        if (s.type === 'move' && document.querySelector('.move .later')) bad.push(`lesson ${n}: a move never appears`);
      });
      return bad;
    });
    assert.deepStrictEqual(bad, []);
    assert.deepStrictEqual(page.errors, []);
    await page.close();
  });
}

// Every other lesson screen, on both vote paths: with each card, hint and word list opened, nothing is cut off,
// every part has arrived by the last press, and a card opened on one press is still open on the next.
for (const unit of ['unit-1', 'unit-1-stage-2']) {
  for (const path of ['crater', 'rover']) {
    test(`${unit}: story, check and first lines screens fit and arrive in order (${path} path)`, async () => {
      const page = await open(unit);
      await page.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
      const bad = await page.evaluate((path) => {
        store.set('vote', path);
        const bad = [];
        const types = /^(warmup|start|radio|read|subvert|cards|genre|chat|taskcard|first|words|check)$/;
        const taps = '.reveal:not(.open), .gclue.hid, .citem .flip:not(.open), .hidden-tw, button.wh:not(.open), .hintbtn:not([hidden]), .wordsbtn, .wreveal';
        const shown = (e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
        for (let n = 1; n <= 12; n++) LESSONS[n].steps.forEach((s, i) => {
          if (!types.test(s.type)) return;
          view.screen = 'lesson'; view.lesson = n; view.step = i; view.sub = 0;
          renderLesson();
          const words = new Set();
          for (let q = 0; ; q++) {
            const at = `lesson ${n} ${s.type} press ${q}`, el = document.querySelector('#screen');
            const fits = (how) => {
              const floor = el.getBoundingClientRect().bottom + 2;
              el.querySelectorAll('*').forEach((e) => {
                if (!shown(e)) return;
                if (/auto|scroll|hidden/.test(getComputedStyle(e).overflowY) && e.clientHeight && e.scrollHeight > e.clientHeight + 3) bad.push(`${at} (${how}): ${e.className} is cut off by ${e.scrollHeight - e.clientHeight}`);
                if (e.getBoundingClientRect().bottom > floor && e.innerText && e.innerText.trim()) bad.push(`${at} (${how}): ${e.className} runs off the bottom`);
              });
            };
            fits('closed');
            [...el.querySelectorAll(taps)].filter(shown).forEach((b) => b.click());
            fits('opened');
            el.querySelectorAll('.wn b').forEach((w) => words.add(w.textContent));
            if (q === subCount(s) - 1) break;
            const open = el.querySelectorAll('.reveal.open, .gclue:not(.hid), .flip.open, .tw:not(.hidden-tw), .wh.open').length;
            next();
            if (view.step !== i || view.sub !== q + 1) { bad.push(at + ': Next skipped a press'); break; }
            if (el.querySelectorAll('.reveal.open, .gclue:not(.hid), .flip.open, .tw:not(.hidden-tw), .wh.open').length < open) bad.push(at + ': an opened card closed again');
          }
          const left = [...document.querySelectorAll('#screen [data-at]')].filter((e) => !shown(e));
          if (left.length) bad.push(`lesson ${n} ${s.type}: ${left.length} parts never appear`);
          if (s.type === 'read' && words.size !== 5) bad.push(`lesson ${n}: word help shows ${words.size} of 5 words`);
        });
        return bad;
      }, path);
      assert.deepStrictEqual(bad, []);
      assert.deepStrictEqual(page.errors, []);
      await page.close();
    });
  }
}

// Handwriting and typing: every press of every lesson shows something, fits its card, and the buttons work.
for (const h of ['handwriting', 'handwriting-stage-2']) {
  test(`${h}: every press of every lesson fits the board and its buttons work`, async () => {
    const page = await open(h);
    assert.strictEqual(await page.locator('a.tile').count(), 9);
    const bad = await page.evaluate(async () => {
      const bad = [], later = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const id of ['1', '2', '3', '4', '5', '6', 't1', 't2', 't3']) {
        location.hash = id; await later(30);
        if (scr.reduce((a, s) => a + s.m, 0) !== 15) bad.push(id + ': minutes do not add up to 15');
        for (let n = 0; n < 60; n++) {
          const at = `${id} ${scr[si].p} press ${pi}`, main = document.querySelector('main');
          const fits = (w) => main.querySelectorAll('.sheet, .lines, .ido, .ti > div, .chk').forEach((e) => {
            if (e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 3) bad.push(`${at} ${w}: ${e.className} is cut off by ${e.scrollHeight - e.clientHeight}, ${e.scrollWidth - e.clientWidth}`);
          });
          main.querySelectorAll('.lines svg').forEach((e) => { const r = e.getBoundingClientRect(), q = e.parentElement.getBoundingClientRect(); if (r.top < q.top - 1 || r.bottom > q.bottom + 1) bad.push(at + ': a practice line is cut off'); });
          // rows of practice lines sit together like a book page: three more lines a row, so neighbours share one red line
          main.querySelectorAll('.lines').forEach((e) => {
            const s = e.querySelectorAll('svg'), red = s[0].querySelectorAll('line[stroke*=red]').length, base = s[0].querySelectorAll('line[stroke*=base]').length;
            if (s.length !== 1 || red !== base + 1) bad.push(`${at}: practice rows do not share their red lines`);
          });
          const box = main.getBoundingClientRect();
          main.querySelectorAll('.sheet, .cue, .can, .chk div, .btn').forEach((e) => { const r = e.getBoundingClientRect(); if (r.bottom > box.bottom + 2 || r.right > box.right + 2) bad.push(`${at}: ${e.className} runs off the board`); });
          if (main.innerText.trim().length < 15 || /undefined|NaN|\[object/.test(main.innerHTML + document.querySelector('#notes').innerHTML)) bad.push(at + ': empty or shows a code word');
          fits('');
          for (const b of [...main.querySelectorAll('.btn')]) { if (!b.isConnected) continue; b.click(); fits(b.textContent); if (b.dataset.h) b.click(); }
          if (si === scr.length - 1 && pi === scr[si].n - 1) break;
          go(1);
        }
        if (si !== scr.length - 1) bad.push(id + ': did not reach the end');
      }
      return bad;
    });
    assert.deepStrictEqual(bad, []);
    // tracing leaves ink, and Clear removes it
    await page.evaluate(() => { location.hash = '1'; }); await page.waitForTimeout(50);
    await page.evaluate(() => { while (scr[si].t !== 'we') go(1); });
    const box = await page.locator('.we canvas').first().boundingBox();
    const inked = () => page.evaluate(() => { const c = document.querySelector('.we canvas'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v) => v); });
    await page.mouse.move(box.x + 60, box.y + 60); await page.mouse.down(); await page.mouse.move(box.x + 160, box.y + 160); await page.mouse.up();
    assert.strictEqual(await inked(), true);
    // Undo takes back the last line only
    await page.mouse.move(box.x + 260, box.y + 60); await page.mouse.down(); await page.mouse.move(box.x + 300, box.y + 120); await page.mouse.up();
    await page.locator('.we [data-a=undo]').first().click();
    assert.strictEqual(await inked(), true);
    await page.locator('.we [data-a=undo]').first().click();
    assert.strictEqual(await inked(), false);
    await page.mouse.move(box.x + 60, box.y + 60); await page.mouse.down(); await page.mouse.move(box.x + 160, box.y + 160); await page.mouse.up();
    await page.locator('.we [data-a=clear]').first().click();
    assert.strictEqual(await inked(), false);
    // every month and day of the year can be written as a long date, and letters are written by a pencil or pen
    const gone = await page.evaluate(() => { const bad = []; for (let i = 0; i < 366; i++) for (const f in D.date) { const t = longDate(f, new Date(2028, 0, 1 + i)); if (t.g.length < 15 || t.g.some(([k]) => !D.glyphs[k]) || !(t.w > 300)) bad.push(f + i); } return bad; });
    assert.deepStrictEqual(gone, []);
    await page.evaluate(() => { while (scr[si].t !== 'ido') go(-1); });
    await page.locator('.tool').first().waitFor({ state: 'attached' });
    await page.locator('.tool').first().waitFor({ state: 'detached', timeout: 20000 });
    await page.evaluate(() => { while (scr[si].t !== 'we') go(1); });
    // the timer counts down, and B goes back to the base
    await page.keyboard.press('t'); await page.waitForTimeout(1300);
    assert.match(await page.locator('#clock').innerText(), /^2:5/);
    await page.keyboard.press('b');
    await page.locator('a.tile').first().waitFor();
    assert.deepStrictEqual(page.errors, []);
    await page.close();
  });
}

test('the writing bases have an All boards button that goes to the front page', async () => {
  for (const unit of ['unit-1', 'unit-1-stage-2']) {
    const page = await open(unit);
    const b = page.locator('#screen a.allboards');
    assert.strictEqual(await b.innerText(), '← All boards');
    const fits = await page.evaluate(() => { const f = document.querySelector('.menu-foot'), r = f.getBoundingClientRect(), m = document.querySelector('.menu').getBoundingClientRect(); return r.bottom <= m.bottom + 1; });
    assert.ok(fits, unit + ': the button runs off the menu');
    assert.strictEqual(new URL(await b.evaluate((e) => e.href)).pathname, path.join(__dirname, '..') + '/');
    await page.close();
  }
});

for (const unit of ['unit-1', 'unit-1-stage-2']) {
  test(`${unit}: Our groups keeps, moves and removes names, fits the board and stays out of a reset`, async () => {
    const page = await open(unit);
    const fits = () => page.evaluate(() => {
      const st = document.querySelector('#stage').getBoundingClientRect();
      return [...document.querySelectorAll('.grp *, .menu-foot *')].filter((e) => {
        const b = e.getBoundingClientRect();
        return b.width && (b.bottom > st.bottom + 2 || b.right > st.right + 2 || (/auto|hidden/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 3));
      }).map((e) => e.className || e.id || e.tagName);
    });
    assert.deepStrictEqual(await fits(), []);
    await page.click('#grpBtn');
    await page.click('#grpEdit');
    const add = async (names, g) => { await page.fill('#grpNew', names.join('\n')); await page.click(`[data-add="${g}"]`); };
    await add(['Test One', '<b>Two</b>', 'Christopher'], 'dome');
    await add(Array.from({ length: 12 }, (_, i) => 'Alexandria ' + i), 'surface');
    await add(Array.from({ length: 15 }, (_, i) => 'Orbit ' + i), 'orbit');
    assert.deepStrictEqual(await fits(), [], 'change groups, 30 names');
    await page.click('.g-dome .names button >> nth=0');
    await page.click('.here[data-to="orbit"]');
    await page.click('.g-dome .names button >> nth=0');
    await page.click('#grpDel');
    await page.click('#grpDone');
    assert.deepStrictEqual(await fits(), [], 'student view, 29 names');
    const names = (g) => page.$$eval(`.g-${g} .names li`, (l) => l.map((e) => e.textContent));
    assert.deepStrictEqual(await names('dome'), ['Christopher']);
    assert.strictEqual((await names('orbit')).at(-1), 'Test One');
    await page.click('#grpBack');
    const other = unit === 'unit-1' ? 'wb2:t3' : 'wb:t3';
    await page.evaluate((k) => { store.set('t3', 'this board'); localStorage.setItem(k, '"other board"'); }, other);
    await page.click('#resetBtn'); await page.click('#resetBtn');
    assert.deepStrictEqual(await page.evaluate((k) => [store.get('t3', null), localStorage.getItem(k)], other), [null, '"other board"'], 'a reset clears this board only');
    await page.reload();
    await page.click('#grpBtn');
    assert.deepStrictEqual(await names('dome'), ['Christopher'], 'kept after a reset and a reload');
    await page.keyboard.press('Escape');
    assert.ok(await page.$('.menu'), 'Escape goes back to the base');
    assert.deepStrictEqual(page.errors, []);
    await page.close();
  });
}

// The same for one year on its own, and every line of You do is set out in full.
for (const [h, y] of [['handwriting-stage-2', 3], ['handwriting-stage-2', 4], ['handwriting', 5], ['handwriting', 6]]) {
  test(`Year ${y} handwriting and typing: every press fits the board and shows only Year ${y}`, async () => {
    const page = await open(h);
    const other = 'Year ' + (y % 2 ? y + 1 : y - 1);
    const bad = await page.evaluate(async ([y, other]) => {
      const bad = [], later = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const id of ['1', '2', '3', '4', '5', '6', 't1', 't2', 't3']) {
        location.hash = `y${y}-${id}`; await later(30);
        if (scr.reduce((a, s) => a + s.m, 0) !== 15) bad.push(id + ': minutes do not add up to 15');
        for (let n = 0; n < 60; n++) {
          const at = `${id} ${scr[si].p} press ${pi}`, main = document.querySelector('main');
          const fits = (w) => main.querySelectorAll('.sheet, .lines, .ido, .ti > div, .chk').forEach((e) => {
            if (e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 3) bad.push(`${at} ${w}: ${e.className} is cut off by ${e.scrollHeight - e.clientHeight}, ${e.scrollWidth - e.clientWidth}`);
          });
          main.querySelectorAll('.lines svg').forEach((e) => { const r = e.getBoundingClientRect(), q = e.parentElement.getBoundingClientRect(); if (r.top < q.top - 1 || r.bottom > q.bottom + 1) bad.push(at + ': a practice line is cut off'); });
          // rows of practice lines sit together like a book page: three more lines a row, so neighbours share one red line
          main.querySelectorAll('.lines').forEach((e) => {
            const s = e.querySelectorAll('svg'), red = s[0].querySelectorAll('line[stroke*=red]').length, base = s[0].querySelectorAll('line[stroke*=base]').length;
            if (s.length !== 1 || red !== base + 1) bad.push(`${at}: practice rows do not share their red lines`);
          });
          const box = main.getBoundingClientRect();
          main.querySelectorAll('.sheet, .cue, .can, .chk div, .btn').forEach((e) => { const r = e.getBoundingClientRect(); if (r.bottom > box.bottom + 2 || r.right > box.right + 2) bad.push(`${at}: ${e.className} runs off the board`); });
          if (main.innerText.trim().length < 15 || /undefined|NaN|\[object/.test(main.innerHTML + document.querySelector('#notes').innerHTML)) bad.push(at + ': empty or shows a code word');
          if ((stage.innerText + document.querySelector('#notes').textContent).includes(other)) bad.push(at + ': shows ' + other);
          if (scr[si].t === 'you') {
            const s = L.y[ONLY], made = [...main.querySelectorAll('.page svg')].map((e) => e.getAttribute('aria-label')).join(' ').split(/\s+/), n = (l) => l.s.split(/ +/).length, sum = (a) => a.reduce((t, l) => t + n(l), 0);
            const want = /^Copy the row/.test(s.write) ? n(s.lines[0]) * (/joins twice/.test(s.write) ? 2 : 1) + sum(s.lines.slice(1)) * (/each word twice/.test(s.write) ? 2 : 1) : sum(s.lines) * (/twice/.test(s.write) ? 2 : 1);
            if (made.length !== want) bad.push(`${at}: ${made.length} words set out, ${want} asked for`);
            const p = main.querySelector('.page'); if (p.scrollHeight > p.clientHeight + 2) bad.push(at + ': the page is cut off');
          }
          fits('');
          for (const b of [...main.querySelectorAll('.btn')]) { if (!b.isConnected) continue; b.click(); fits(b.textContent); if (b.dataset.h) b.click(); }
          if (si === scr.length - 1 && pi === scr[si].n - 1) break;
          go(1);
        }
        if (si !== scr.length - 1) bad.push(id + ': did not reach the end');
      }
      return bad;
    }, [y, other]);
    assert.deepStrictEqual(bad, []);
    await page.route((u) => u.protocol === 'file:' && u.pathname.endsWith('/'), (r) => r.fulfill({ contentType: 'text/html', body: 'folder' }));
    await page.keyboard.press('b'); // B goes back to the year's page
    await page.waitForURL(`**/year-${y}/**`);
    assert.deepStrictEqual(page.errors, []);
    await page.close();
  });
}

// Year and stage pages: every link opens the right board, writing opens at the base, and the way back is the same page.
for (const y of ['Year 3', 'Year 4', 'Stage 2', 'Year 5', 'Year 6', 'Stage 3']) {
  const dir = y.toLowerCase().replace(' ', '-');
  test(`${dir}: every link opens and leads back`, async () => {
    const page = await open(dir);
    const back = `/${dir}/`;
    const links = await page.$$eval('main a', (a) => a.map((e) => ({ href: e.getAttribute('href'), name: e.lastChild.textContent })));
    const maths = links.filter((l) => l.href.includes('/mathswarmup/')).map((l) => l.href.split('#')[1]); // its own site, so only the address is checked
    assert.deepStrictEqual(maths, { 'Stage 2': ['s2-3', 's2-4'], 'Stage 3': ['s3-5', 's3-6'] }[y] || ['y' + y.slice(-1)]);
    assert.strictEqual(links.length, 15 + maths.length);
    const go = async (href) => { // folders have no index page on disk, so add it
      await page.goto('about:blank');
      await page.goto(new URL(href.replace('/#', '/index.html#'), url(dir)).href);
    };
    await page.route((u) => u.protocol === 'file:' && u.pathname.endsWith('/'), (r) => r.fulfill({ contentType: 'text/html', body: 'folder' }));
    for (const { href, name } of links.slice(maths.length)) {
      await go(href);
      if (href.includes('unit-1')) {
        assert.strictEqual(await page.evaluate(() => view.screen), 'menu');
        assert.strictEqual(await page.locator('#screen .tile').count(), 12);
        assert.strictEqual(await page.locator('a.allboards').innerText(), '← ' + y);
        await page.locator('a.allboards').click();
      } else {
        assert.ok((await page.locator('#stage').innerText()).length > 20, href);
        if (href.includes('grammar')) assert.ok((await page.locator('#stage').innerText()).toLowerCase().includes(name.toLowerCase()), href + ' is not ' + name);
        else if (/-t\d$/.test(href)) assert.strictEqual(await page.evaluate(() => L.title), name);
        await page.evaluate(() => document.querySelector('#home').click());
        if (y.startsWith('Stage') && href.includes('handwriting')) await page.locator('a.boards').click();
      }
      await page.waitForURL((u) => u.pathname.endsWith(back), { timeout: 5000 });
    }
    assert.deepStrictEqual(page.errors, []);
    await page.close();
  });
}

test('the front page has six buttons, in order, three to a row', async () => {
  const page = await open('.');
  for (const width of [390, 1600]) {
    await page.setViewportSize({ width, height: 844 });
    const b = await page.$$eval('main a', (a) => a.map((e) => ({ t: e.firstChild.textContent, h: e.getAttribute('href'), y: e.getBoundingClientRect().top })));
    assert.deepStrictEqual(b.map((x) => x.t), ['Year 3', 'Year 4', 'Stage 2', 'Year 5', 'Year 6', 'Stage 3']);
    assert.ok(b[0].y === b[2].y && b[3].y === b[5].y && b[3].y > b[2].y);
    assert.ok(b.every((x) => x.h === x.t.toLowerCase().replace(' ', '-') + '/'));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.close();
});
