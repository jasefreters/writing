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

for (const g of ['g1', 'g2', 'g3']) {
  test(`grammar ${g}: every slide opens`, async () => {
    const page = await open('grammar/' + g);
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
