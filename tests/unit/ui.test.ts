import { expect, test } from 'vitest';
import { accordionText, CLICK as ACCORDION_CLICK, rows, scrolled as accordionScrolled, WANTED } from '../../src/demos/accordion';
import { ARRIVE as MESSAGES, badgeText, count, HERE } from '../../src/demos/badge';
import { bannerText, layout as bannerLayout, LOCK, OPEN, shows as bannerShows, TICK } from '../../src/demos/banner';
import { cell, chipText, matches, THINGS } from '../../src/demos/chip';
import { bottomSheetText, covered, GRAB, pinY, TAP } from '../../src/demos/bottom-sheet';
import { BENTO, bentoText, boxes, EQUAL, starts } from '../../src/demos/bento-grid';
import { breadcrumbsText, CLICKS, depth, INSIDE, LEVELS, REACH as TRAIL_REACH } from '../../src/demos/breadcrumbs';
import { breakpointText, columns, parts, PHONE, WIDE, widths } from '../../src/demos/breakpoint';
import { comboboxText, COUNTRIES, DOWN, found, KEYS, ROWS as MENU_ROWS, scrolledRows, typed, WANTED as COUNTRY } from '../../src/demos/combobox';
import { drawerText, panelPlace as drawerPlace, slid, TICK as DRAWER_TICK } from '../../src/demos/drawer';
import { emptyText, listShows, wander } from '../../src/demos/empty-state';
import { FIRST as FIRST_ITEMS, infiniteText, listAt, rowsInView, SEEN, VIEW } from '../../src/demos/infinite-scroll';
import { BUTTONS, focused, focusText, PRESSES, row } from '../../src/demos/focus-ring';
import { glassText } from '../../src/demos/glassmorphism';
import { ENTER, fields, FIXED, form, LEAVE, SEND, TYPED, validationText } from '../../src/demos/inline-validation';
import { isOver, pointerAt, pressPoint } from '../../src/demos/lib/pointer';
import type { Box } from '../../src/demos/lib/shapes';
import { DELETE, modalText, places as modalPlaces, shows, TRY } from '../../src/demos/modal';
import { panelPlace as popoverPlace, PICK, state as popoverState } from '../../src/demos/popover';
import { done, END as SENT, PHOTOS, progressText, sent } from '../../src/demos/progress-bar';
import { chosenWay, CLICKS as WAY_CLICKS, joined, segmentedText, WAYS } from '../../src/demos/segmented-control';
import { ARRIVE, oldPlace, places, REST, rowBoxes, skeletonText, textPlace } from '../../src/demos/skeleton-screen';
import { END as SPIN_END, FIRST as CLICK_1, PHOTO, place as photoPlace, SECOND, spinnerText } from '../../src/demos/spinner';
import { AWAY, barAway, REACH, scrolled, stickyText } from '../../src/demos/sticky-header';
import { chosen, CLICK as TAB_CLICK, labels, tabsText } from '../../src/demos/tabs';
import { inView, lineEnd, restTime, stay, toastText } from '../../src/demos/toast';
import { labelled, LAND, tooltipText } from '../../src/demos/tooltip';
import { pageValue } from '../../src/lib/prompt';

test('the toast comes after the click, stays for the chosen time and leaves', () => {
  for (const seconds of [2, 5, 10]) {
    expect(inView(1.9, seconds, true)).toBe(0);
    expect(inView(restTime(seconds), seconds, true)).toBe(1);
    expect(inView(2 + seconds - 0.01, seconds, true)).toBe(1);
    expect(inView(2 + seconds + 0.6, seconds, true)).toBeCloseTo(0);
  }
});
test('the yellow piece is the time the message stays, and the message leaves when it ends', () => {
  for (const seconds of [2, 5, 10]) {
    const { from, to } = stay(seconds);
    expect(to - from).toBe(seconds);
    expect(to, 'inside the strip').toBeLessThan(14);
    expect(inView(from - 0.01, seconds, true)).toBe(0);
    expect(inView(from + 0.01, seconds, true)).toBeGreaterThan(0);
    expect(inView(to, seconds, true)).toBe(1);
    expect(inView(to + 0.1, seconds, true)).toBeLessThan(1);
  }
});
test('a line at the top border of the message stops before it, and the others go on', () => {
  const message = { x: 300, y: 200, w: 100, h: 50 }, line = { x: 20, w: 360, h: 10 };
  for (const y of [185, 190, 200, 205]) expect(lineEnd({ ...line, y }, message)).toBeLessThan(message.x);
  for (const y of [170, 220]) expect(lineEnd({ ...line, y }, message)).toBe(380);
  expect(lineEnd({ ...line, w: 100, y: 200 }, message)).toBe(120);
});
test('without the toast nothing ever appears', () => {
  for (let u = 0; u < 14; u += 0.1) expect(inView(u, 5, false)).toBe(0);
});
test('the toast text says the time and the speed', () => {
  expect(toastText(5, true)).toBe('The message stays for 5 s and leaves by itself. Shown 3 times faster.');
  expect(toastText(5, false)).toBe('Without it, you click Save and nothing answers. Shown 3 times faster.');
});

test('with the skeleton screen the text never moves', () => {
  for (let u = 0; u < 4; u += 0.05) for (const column of [0, 1]) expect(textPlace(u, column, true)).toBe(1);
});
test('without it the text waits at the top, and its picture pushes it down', () => {
  ARRIVE.forEach(({ text, picture }, column) => {
    expect(picture).toBeGreaterThan(text);
    expect(textPlace(picture, column, false)).toBe(0);
    expect(textPlace(picture + 0.2, column, false)).toBe(1);
  });
});
test('the still of the skeleton screen is half loaded', () => {
  expect(REST).toBeGreaterThan(ARRIVE[0].picture + 0.2);
  expect(REST).toBeLessThan(ARRIVE[1].text);
});
test.each([
  ['narrow', { x: 24, y: 50, w: 412, h: 240 }, 23],
  ['wide', { x: 40, y: 50, w: 560, h: 300 }, 18],
])('pictures and text have room in the %s page and do not overlap', (_, page, unit) => {
  const columns = places(page, unit);
  expect(columns).toHaveLength(2);
  for (const { picture, text, lane } of columns) {
    expect(picture.h).toBeGreaterThan(100);
    expect(text.y).toBeGreaterThan(picture.y + picture.h);
    expect(text.y + text.h).toBeLessThan(page.y + page.h);
    expect(lane, 'the arrow is beside the picture').toBeGreaterThan(picture.x + picture.w);
    const was = oldPlace(picture, text);
    expect(was.x - picture.x, 'the outline is inside the picture').toBeGreaterThanOrEqual(6);
    expect(was.y - picture.y).toBeGreaterThanOrEqual(6);
    expect(picture.x + picture.w - was.x - was.w).toBeGreaterThanOrEqual(6);
    expect(was.y + was.h).toBeLessThan(picture.y + picture.h / 2);
    const rows = rowBoxes(text, unit, [picture.w * 0.7, picture.w]);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.y).toBe(text.y);
    expect(rows[1]!.y).toBeGreaterThan(rows[0]!.y + rows[0]!.h);
    for (const row of rows) {
      expect(row.x).toBe(text.x);
      expect(row.x + row.w).toBeLessThan(lane);
      expect(row.y + row.h).toBeLessThanOrEqual(text.y + text.h + 1e-9);
    }
  }
  const [left, right] = [columns[0]!, columns[1]!];
  expect(left.lane).toBeLessThan(right.picture.x);
  expect(right.lane).toBeLessThan(page.x + page.w);
  expect(page.x + page.w - right.picture.x - right.picture.w, 'equal margins').toBeCloseTo(left.picture.x - page.x);
});
test('the skeleton screen text says what moves', () => {
  expect(skeletonText(true)).toContain('nothing moves');
  expect(skeletonText(false)).toContain('pushes the text down');
});

test('the button of the empty state brings the first project', () => {
  expect(listShows(0, true)).toBe('message');
  expect(listShows(1.1, true)).toBe('message');
  expect(listShows(1.4, true)).toBe('project');
});
test('without the empty state the list stays blank and the pointer finds nothing', () => {
  for (let u = 0; u < 3; u += 0.05) {
    expect(listShows(u, false)).toBe('nothing');
    const { x, y } = wander(u);
    for (const part of [x, y]) {
      expect(part).toBeGreaterThan(0);
      expect(part).toBeLessThan(0.9);
    }
  }
  expect(wander(0)).not.toEqual(wander(2));
});
test('the empty state text says what to click, or that there is nothing', () => {
  expect(emptyText(true)).toContain('one button');
  expect(emptyText(false)).toContain('nothing to click');
});

test('the pointer is over a button where it presses it, and not beside it or when the button is not there', () => {
  const button = { x: 10, y: 20, w: 60, h: 30 }, { x, y } = pressPoint(button);
  expect(isOver(x, y, [false, button])).toBe(true);
  expect(isOver(x + 11, y, [button])).toBe(false);
  expect(isOver(x, y + 7, [button])).toBe(false);
  expect(isOver(x, y, [false])).toBe(false);
});

test('the pointer waits at a stop until it leaves for the next one', () => {
  const start = { x: 0, y: 0 }, stops = [{ at: 1, x: 100, y: 50 }, { at: 3, x: 20, y: 200 }];
  expect(pointerAt(0, start, stops)).toEqual(start);
  for (const u of [1, 1.6, 2.2]) expect(pointerAt(u, start, stops)).toEqual({ x: 100, y: 50 });
  expect(pointerAt(3, start, stops)).toEqual({ x: 20, y: 200 });
});

test('the modal opens after the click, keeps the note and blocks the click behind it', () => {
  expect(shows(DELETE, true).modal).toBe(0);
  expect(shows(TRY, true)).toEqual({ modal: 1, note: 1, blocked: true });
  for (let u = 0; u < 4; u += 0.05) expect(shows(u, true).note).toBe(1);
});
test('without the modal the note goes at once, and nothing asks', () => {
  expect(shows(DELETE, false).note).toBe(1);
  expect(shows(DELETE + 0.3, false)).toEqual({ modal: 0, note: 0, blocked: false });
});
test.each([
  ['narrow', { x: 24, y: 50, w: 412, h: 270 }, 23.2],
  ['wide', { x: 40, y: 50, w: 560, h: 330 }, 22],
])('the modal leaves some of the %s page in view on every side, with the answers inside', (_, page, unit) => {
  const h = unit * 2, top = page.y + 14 + h;
  const { modal, keep, del } = modalPlaces(page, top, unit, unit * 9.5, { w: unit * 4.2, h }, { w: unit * 5, h });
  expect(modal.x - page.x).toBeGreaterThan(40);
  expect(modal.x - page.x).toBeCloseTo(page.x + page.w - modal.x - modal.w);
  expect(modal.y - top).toBeGreaterThan(24);
  expect(page.y + page.h - modal.y - modal.h).toBeGreaterThan(24);
  expect(keep.x).toBeGreaterThan(modal.x + 10);
  expect(del.x).toBeGreaterThan(keep.x + keep.w);
  expect(del.x + del.w).toBeLessThan(modal.x + modal.w - 10);
});
test('the modal text says what is blocked, or what goes wrong', () => {
  expect(modalText(true)).toContain('until you choose Keep or Delete');
  expect(modalText(true), 'Escape is a way out too').toContain('Escape key counts as Keep');
  expect(modalText(false)).toContain('Nothing asks');
});

test('the sticky header never moves, and without it the bar leaves with the page', () => {
  for (let u = 0; u < 3; u += 0.05) {
    expect(barAway(u, true)).toBe(0);
    expect(barAway(u, false)).toBe(scrolled(u));
  }
});
test('the page has stopped, with the bar out of view, before the pointer looks for the menu', () => {
  expect(scrolled(0)).toBe(0);
  expect(scrolled(REACH - 0.7)).toBe(AWAY);
  expect(barAway(REACH, false)).toBeGreaterThan(1);
});
test('the sticky header text says where the menu is', () => {
  expect(stickyText(true)).toContain('still one click away');
  expect(stickyText(false)).toContain('back up');
});

test('the banner comes before the list is used and is still open after it', () => {
  expect(bannerShows(OPEN, true).open).toBe(0);
  for (let u = TICK; u < 5; u += 0.1) expect(bannerShows(u, true)).toEqual({ open: 1, gone: 0 });
});
test('without the banner nothing opens, and the list is lost', () => {
  for (let u = 0; u < 5; u += 0.1) expect(bannerShows(u, false).open).toBe(0);
  expect(bannerShows(LOCK, false).gone).toBe(0);
  expect(bannerShows(LOCK + 0.3, false).gone).toBe(1);
});
test.each([
  ['narrow', { x: 24, y: 50, w: 412, h: 270 }, 23.2],
  ['wide', { x: 40, y: 50, w: 560, h: 330 }, 17],
])('the banner pushes the last rows out of the %s page and leaves whole ones', (_, page, unit) => {
  const { message, row, before, after } = bannerLayout(page, unit);
  expect(after).toBeGreaterThanOrEqual(3);
  expect(before).toBeGreaterThan(after);
  expect(message.y + message.h + 4 + after * row).toBeLessThan(page.y + page.h);
});
test('the banner text says that the page still works, or what goes wrong', () => {
  expect(bannerText(true)).toContain('keep working');
  expect(bannerText(false)).toContain('nothing tells you');
});

test('the tooltip comes after the whole wait, and only a short wait flashes on icons that are passed', () => {
  for (const ms of [100, 500, 1500]) {
    expect(labelled(LAND + ms / 1000 - 0.01, ms, true)).not.toBe(2);
    expect(labelled(LAND + ms / 1000, ms, true)).toBe(2);
    let flashed = false;
    for (let u = 0; u < LAND; u += 0.01) flashed ||= labelled(u, ms, true) >= 0;
    expect(flashed).toBe(ms < 300);
    expect(tooltipText(ms, true).includes('flashes')).toBe(flashed);
    expect(tooltipText(ms, true)).toContain(pageValue(ms, { unit: 'ms' }));
  }
  for (let u = 0; u < 4; u += 0.05) expect(labelled(u, 100, false)).toBe(-1);
});

test('the popover hangs from its button and leaves the coyote free; without it the panel covers him', () => {
  const from = { x: 44, y: 66, w: 82, h: 46 }, hero = { x: 325, ground: 294, tall: 110 };
  const near = popoverPlace(from, hero, 46, true), far = popoverPlace(from, hero, 46, false);
  expect(near.x).toBe(from.x);
  expect(near.y - from.y - from.h).toBeLessThan(20);
  expect(near.x + near.w).toBeLessThan(hero.x - 60);
  expect(far.y, 'his ears are in view').toBeGreaterThan(hero.ground - hero.tall);
  expect(far.y + far.h).toBeLessThan(hero.ground);
  expect(popoverState(PICK)).toEqual({ open: true, grown: 0 });
});

test('the drawer is on the right edge, as tall as the page and as wide as the value', () => {
  const page = { x: 24, y: 50, w: 412, h: 228 };
  for (const value of [20, 40, 80]) {
    const panel = drawerPlace(page, value, 1);
    expect(panel.w / page.w).toBeCloseTo(value / 100);
    expect(panel.x + panel.w).toBeCloseTo(page.x + page.w);
    expect([panel.y, panel.h]).toEqual([page.y, page.h]);
    expect(drawerPlace(page, value, 0).x).toBe(page.x + page.w);
    expect(drawerText(value, true)).toContain(`${value}%`);
  }
  expect(slid(DRAWER_TICK, true)).toBe(1);
  expect(slid(DRAWER_TICK, false)).toBe(0);
});

test('the bottom sheet comes after the tap, waits low, and goes to the value', () => {
  for (const value of [10, 50, 90]) {
    expect(covered(TAP, value, true)).toBe(0);
    expect(covered(GRAB, value, true)).toBe(Math.min(16, value));
    expect(covered(3.2, value, true)).toBe(value);
    expect(covered(3.2, value, false)).toBe(0);
    expect(bottomSheetText(value, true)).toContain(`${value}%`);
  }
});
test('the place on the map stays in view above the bottom sheet', () => {
  const screen = { x: 0, y: 21, w: 166, h: 298 };
  for (const value of [0, 50, 90]) {
    expect(pinY(screen, value) - 11).toBeGreaterThan(screen.y);
    expect(pinY(screen, value) + 12).toBeLessThan(screen.y + screen.h * (1 - value / 100));
  }
});

test('the accordion opens under the title, moves only the ones below, and stays in the page', () => {
  for (const [page, high] of [[{ x: 24, y: 50, w: 412, h: 270 }, 44.6], [{ x: 40, y: 50, w: 560, h: 330 }, 42]] as const) {
    const before = rows(page, high, 0), after = rows(page, high, ACCORDION_CLICK + 1);
    expect(before.text).toBe(0);
    expect(after.text, 'room for two lines').toBeGreaterThan(60);
    after.tops.forEach((y, i) => expect(y - before.tops[i]!).toBeCloseTo(i > WANTED ? after.text : 0));
    expect(after.tops.at(-1)! + high, 'fills the page').toBeCloseTo(page.y + page.h);
    // Without it, the wanted title starts below the page and ends inside it.
    expect(WANTED - accordionScrolled(0)).toBeGreaterThanOrEqual(1);
    expect(WANTED - accordionScrolled(5) + high / page.h).toBeLessThan(1);
  }
  expect(accordionText(true)).toContain('move down');
  expect(accordionText(false)).toContain('scroll');
});

test('one tab is open at a time, and the labels do not touch', () => {
  expect([chosen(0), chosen(TAB_CLICK - 0.01), chosen(TAB_CLICK)]).toEqual([0, 0, 2]);
  const row = labels(42, 0, 40, [80, 84, 96], 28);
  row.slice(1).forEach((at, i) => expect(at.x).toBeGreaterThan(row[i]!.x + row[i]!.w));
  expect(row[2]!.x + row[2]!.w).toBeLessThan(42 + 376);
  expect(tabsText(true)).toContain('only the yellow area');
  expect(tabsText(false)).toContain('too little');
});

test('the breadcrumbs follow the levels of the site: each page is inside the one before', () => {
  expect([0, CLICKS[0]!, CLICKS[1]!, TRAIL_REACH].map(depth)).toEqual([0, 1, 2, 2]);
  LEVELS.slice(1).forEach((name, i) => expect(INSIDE[i]).toContain(name));
  expect(breadcrumbsText(true)).toContain(`${LEVELS[2]}, is inside ${LEVELS[1]}`);
  expect(breadcrumbsText(false)).toContain('no way to go up');
});

test('inline validation waits until the person leaves the field, and the message goes when the text is right', () => {
  expect(form(0, true).messages).toEqual(['2 numbers are missing', '']);
  expect(form(FIXED - 0.05, true).messages[0]).not.toBe('');
  expect(form(FIXED, true)).toMatchObject({ phone: '555-0123', messages: ['', ''] });
  for (let u = ENTER; u < LEAVE; u += 0.05) expect(form(u, true).messages, 'quiet while typing').toEqual(['', '']);
  expect(form(TYPED, true).email).toBe('coyotemail.com');
  expect(form(LEAVE, true)).toMatchObject({ cursor: 2, messages: ['', 'The @ is missing'] });
});
test('without inline validation there is one message, after Send, and none beside a field', () => {
  expect(form(SEND, false).summary).toBe(false);
  expect(form(SEND + 0.3, false)).toMatchObject({ summary: true, messages: ['', ''] });
  expect(validationText(false)).toContain('not where');
});
test.each([
  ['narrow', { x: 24, y: 50, w: 412, h: 270 }, 23.2],
  ['wide', { x: 40, y: 50, w: 560, h: 330 }, 21],
])('the fields of the %s form fit in the page, with room for the messages', (_, page, unit) => {
  for (const on of [true, false]) {
    const [first, second, third] = fields(page, 0, 200, unit, on);
    expect(first!.y - (on ? 0 : unit * 2.2)).toBeGreaterThan(page.y + 4);
    expect(third!.y + third!.h + 6).toBeLessThan(page.y + page.h);
    expect(second!.y - first!.y - first!.h).toBeGreaterThan(on ? 5 + unit * 1.6 + 12 : 8);
  }
});

test('the circle turns, the photo takes its place, and it turns again until the still', () => {
  expect([0, CLICK_1, PHOTO, SECOND, SPIN_END].map(photoPlace)).toEqual(['empty', 'wait', 'photo', 'wait', 'wait']);
  expect(SPIN_END, 'it stops by itself').toBeLessThan(6);
  expect(spinnerText(true)).toContain('does not say what is coming');
});

test('the line, the photos and the text agree at every value', () => {
  for (let value = 0; value <= 100; value += 10) {
    expect(done(0, value)).toBe(0);
    expect(done(SENT, value)).toBe(value);
    expect(sent(value)).toBe((value / 100) * PHOTOS);
    expect(progressText(value, true)).toContain(`${value}%`);
  }
  expect(progressText(10, true)).toContain('1 of 10 photos is sent');
  expect(sent(59.9), 'a photo counts only when it is whole').toBe(5);
});

test('the layout changes exactly at the breakpoint', () => {
  for (let value = 400; value <= 1000; value += 50) {
    expect([value + 1, value, value - 1].map((w) => columns(w, value, true))).toEqual([3, 3, 1]);
    const [upper, lower] = widths(9, value, true);
    expect(upper).toBe(value);
    expect(columns(lower, value, true)).toBe(1);
    expect(widths(0, value, true)[0]).toBe(WIDE);
    expect(WIDE).toBeGreaterThan(value);
    expect(columns(PHONE, value, false)).toBe(3);
    expect(breakpointText(value, true)).toContain(pageValue(value, { unit: 'px' }));
  }
});
test('the parts of the page stay inside the window and never overlap', () => {
  const window = { x: 10, y: 20, w: 140, h: 100 };
  for (const many of [1, 3]) {
    const [a, b, c] = parts(window, many) as [typeof window, typeof window, typeof window];
    expect(c.x + c.w).toBeLessThan(150);
    expect(c.y + c.h).toBeLessThan(120);
    expect(many === 3 ? a.x + a.w < b.x : a.y + a.h < b.y).toBe(true);
  }
});

test('the badge counts each message when it arrives, and the text gives the same number', () => {
  expect([0, ...MESSAGES].map(count)).toEqual([0, 1, 2, 3]);
  expect(count(HERE)).toBe(3);
  expect(badgeText(true)).toContain('3 messages');
});

test('new items are there before the reader reaches the last one, except with very small loads', () => {
  for (let n = 2; n <= 30; n += 4) {
    let reached = false;
    for (let u = 0; u < 9; u += 0.02) {
      const { last, loaded } = listAt(u, n, true);
      reached ||= last >= loaded;
    }
    const { last, loaded, loads, waited } = listAt(60, n, true);
    expect(reached).toBe(n === 2);
    expect(waited).toBe(n === 2);
    expect(last).toBe(SEEN);
    expect(loaded).toBe(FIRST_ITEMS + loads * n);
    expect(loaded, 'the small list has room for it').toBeLessThanOrEqual(40);
    expect(infiniteText(n, true)).toContain(`${n} `);
  }
  expect([6, 10, 18].map((n) => listAt(60, n, true).loads), 'as the tips say').toEqual([3, 2, 1]);
});
test('the window shows every row it covers, also the ones cut by its edges', () => {
  expect(rowsInView(5)).toEqual([0, 4]);
  expect(rowsInView(20.4), 'item 21 comes in below, item 16 leaves above').toEqual([15, 20]);
  for (const n of [2, 10, 30]) for (let u = 0; u < 9; u += 0.02) {
    const { last, loaded } = listAt(u, n, true), [first, final] = rowsInView(last);
    expect(first).toBeLessThanOrEqual(last - VIEW + 1e-5);
    expect(final + 1).toBeGreaterThanOrEqual(last - 1e-5);
    expect(final, 'at most the loading row comes after the last item').toBeLessThanOrEqual(loaded);
  }
});
test('without infinite scroll the list stops at its last item, with a button after it', () => {
  expect(listAt(0, 10, false).last).toBe(VIEW);
  expect(listAt(60, 10, false)).toMatchObject({ last: FIRST_ITEMS + 1, loaded: FIRST_ITEMS, loads: 0 });
});
test('the button that is on changes at the click, and the texts say the one of the still', () => {
  for (const { at, way } of WAY_CLICKS) {
    expect(chosenWay(at - 0.01)).not.toBe(way);
    expect(chosenWay(at)).toBe(way);
  }
  const [name, minutes] = WAYS[chosenWay(60)]!;
  expect(segmentedText(true)).toContain(`Click ${name}`);
  expect(segmentedText(false)).toContain(`${minutes} min`);
});
test('the buttons share their sides with the effect on, and stand apart with it off', () => {
  const room = { x: 40, y: 50, w: 400, h: 200 };
  for (const gap of [0, 18]) {
    const [a, b, c] = joined(room, 90, 40, gap) as [typeof room, typeof room, typeof room];
    expect(b.x - a.x - a.w).toBe(gap);
    expect(a.x - room.x).toBeCloseTo(room.x + room.w - c.x - c.w);
  }
});
test('a chip leaves only the things of its kind, and they take the first places of the list', () => {
  expect(matches(0).map((i) => THINGS[i])).toEqual([0, 0, 0]);
  expect([0, 1, 2].flatMap(matches).sort((a, b) => a - b), 'each thing has one kind').toEqual(THINGS.map((_, i) => i));
  const area = { x: 10, y: 20, w: 300, h: 150 };
  expect(matches(0).map((_, place) => cell(area, place).y), 'one row is enough').toEqual([45, 45, 45]);
  expect(chipText(true)).toContain(`the ${matches(0).length} cups`);
  expect(chipText(false)).toContain(`all ${THINGS.length} things`);
});
test('each letter shortens the list, and the country they want is still in it', () => {
  expect(found(typed(0)), 'closed before the first letter').toEqual([]);
  const [one, two] = KEYS.map((at) => found(typed(at))) as [string[], string[]];
  expect(two.length).toBeLessThan(one.length);
  expect(two).toContain(COUNTRY);
  expect(comboboxText(true)).toContain(`Type ${typed(KEYS[1]!)}`);
  expect(comboboxText(true)).toMatch(new RegExp(`${one.length} countries.*only ${two.length} are left`));
});
test('the plain menu starts at the top, is in order, and stops with the country in view', () => {
  expect([...COUNTRIES].sort()).toEqual(COUNTRIES);
  expect(scrolledRows(0)).toBe(0);
  expect(scrolledRows(60)).toBe(DOWN);
  const place = COUNTRIES.indexOf(COUNTRY);
  expect(place, 'not in view at the start').toBeGreaterThanOrEqual(MENU_ROWS);
  expect(place >= DOWN && place < DOWN + MENU_ROWS && DOWN + MENU_ROWS <= COUNTRIES.length).toBe(true);
  expect(comboboxText(false)).toContain(`${COUNTRIES.length} countries`);
});
test('each press of Tab moves the outline one button on, and the texts name the one of the still', () => {
  expect(focused(0)).toBe(0);
  PRESSES.forEach((at, i) => expect([focused(at - 0.01), focused(at)]).toEqual([i, i + 1]));
  const last = BUTTONS[focused(60)]!;
  expect(last, 'there is a button for every press').toBeDefined();
  for (const on of [true, false]) expect(focusText(on)).toContain(`press ${last}`);
});
test('the buttons stand in the middle, with the same space between them', () => {
  const [a, b, c] = row({ x: 10, y: 5, w: 400, h: 90 }, [80, 60, 100], 30, 20) as [Box, Box, Box];
  expect([b.x - a.x - a.w, c.x - b.x - b.w]).toEqual([20, 20]);
  expect(a.x - 10).toBe(410 - c.x - c.w);
});
test('the boxes of both plans fill the whole block, and only the bento grid has three sizes', () => {
  for (const [plan, sizes] of [[BENTO, 3], [EQUAL, 1]] as const) {
    const squares = plan.cells.flatMap(([x, y, w, h]) => Array.from({ length: w * h }, (_, i) => `${x + (i % w)},${y + Math.floor(i / w)}`));
    expect(new Set(squares).size, 'no box over another').toBe(squares.length);
    expect(squares.length, 'no holes').toBe(plan.columns * plan.rows);
    expect(new Set(plan.cells.map(([, , w, h]) => w * h)).size).toBe(sizes);
    const all = boxes(plan, { x: 10, y: 20, w: 300, h: 200 });
    expect(Math.max(...all.map((b) => b.x + b.w))).toBeCloseTo(310);
    expect(Math.max(...all.map((b) => b.y + b.h))).toBeCloseTo(220);
  }
  expect(bentoText(true)).toMatch(/^Six boxes in three sizes/);
});
test('a box falls only after every box under it', () => {
  for (const plan of [BENTO, EQUAL]) {
    const at = starts(plan);
    plan.cells.forEach(([x, y, w], i) => plan.cells.forEach(([ox, oy, ow], j) => {
      if (oy > y && ox < x + w && x < ox + ow) expect(at[j]!).toBeLessThan(at[i]!);
    }));
  }
});
test('the line under the glass has the blur as the page writes it', () => {
  for (const value of [0, 5, 25, 50]) expect(glassText(value, true)).toContain(`With ${value} px of blur`);
  expect(glassText(25, false)).not.toMatch(/\d/);
});
