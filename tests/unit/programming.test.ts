import { expect, test } from 'vitest';
import { apiText, LONG, talk } from '../../src/demos/api';
import { authorizationText, opens, PHOTOS } from '../../src/demos/authorization';
import { cacheText, takes, visits } from '../../src/demos/cache';
import { DATA, FIND, indexText, search } from '../../src/demos/database-index';
import { edgeText, LIMIT, week } from '../../src/demos/edge-case';
import { keyText, NEW, OWNERS, ownerRow, PETS, saved } from '../../src/demos/foreign-key';
import { lockText, turns } from '../../src/demos/lock';
import { COLUMNS, migrationText, ROWS, table } from '../../src/demos/migration';
import { heartAt, likeText } from '../../src/demos/optimistic-update';
import { FITS, gets, ITEMS, pages, pageText } from '../../src/demos/pagination';
import { overlap, raceText, sale } from '../../src/demos/race-condition';
import { jobs, JOBS, queueText, STILL, WORK } from '../../src/demos/queue';
import { minute, rateText, ROOM, SENT } from '../../src/demos/rate-limit';
import { BACK, retryText, tries } from '../../src/demos/retry';
import { rollbackText, used, WORKS } from '../../src/demos/rollback';
import { NOTES, rowsFor, rowText } from '../../src/demos/row-level-security';
import { answer, condition, injectionText, TYPED, USERS } from '../../src/demos/sql-injection';
import { STEPS, throttleText, updates } from '../../src/demos/throttle';
import { FOREVER, timeoutText, wait } from '../../src/demos/timeout';
import { after, BEFORE, MOVED, transactionText } from '../../src/demos/transaction';
import { knows, paid, questions, webhookText } from '../../src/demos/webhook';
import { pageValues } from '../../src/lib/prompt';
import { terms } from './content';

test('with the race condition both buyers see the ticket and both buy it', () => {
  const { A, B, sold } = sale(true);
  expect([A.sees, B.sees, sold]).toEqual([1, 1, 2]);
  expect(B.checks).toBe(B.arrives); // nobody waits
});
test('the marked time starts when both have checked and ends at the first purchase', () => {
  const { A, B } = sale(true);
  expect(overlap(true)).toEqual([B.checks, A.done]);
});
test('without it, the second buyer waits, sees 0 left and buys nothing', () => {
  const { A, B, sold } = sale(false);
  expect([A.sees, B.sees, B.buys, sold]).toEqual([1, 0, false, 1]);
  expect(B.checks).toBeGreaterThan(A.done);
  expect(overlap(false)).toBeUndefined();
});
test('buyer A and the arrival of buyer B are the same in both cases', () => {
  expect(sale(true).A).toEqual(sale(false).A);
  expect(sale(true).B.arrives).toBe(sale(false).B.arrives);
});
test('everything ends inside the figure', () => {
  for (const race of [true, false]) expect(sale(race).B.done).toBeLessThan(0.9);
});
test('the race condition text says what goes wrong, and why it works without it', () => {
  expect(raceText(true)).toBe('Both check before either one buys, so both see 1 left: 2 sold, but there was only 1 ticket. Not shown at real speed.');
  expect(raceText(false)).toBe('It works because B waits until A is done, and only then checks: 0 left. Not shown at real speed.');
});

const throttleValues = pageValues(terms.find((t) => t.id === 'programming/throttle')!.data.control!).map(parseFloat);
test('throttle never acts twice within the wait, starts at once and does not lose the last step', () => {
  for (const ms of throttleValues) {
    const times = updates(ms, true), last = times[times.length - 1]!;
    expect(times[0]).toBe(STEPS[0]);
    times.slice(1).forEach((time, i) => expect(time - times[i]!, `${ms} ms`).toBeGreaterThanOrEqual(ms));
    expect(last).toBeGreaterThanOrEqual(STEPS[STEPS.length - 1]!);
    expect(last, 'inside the figure').toBeLessThanOrEqual(1650);
  }
});
test('throttle acts while the scrolling goes on, which debounce does not', () => {
  for (const ms of throttleValues) expect(updates(ms, true).filter((time) => time < STEPS[STEPS.length - 1]!).length, `${ms} ms`).toBeGreaterThan(1);
});
test('the throttle text has the number of updates, and says when the wait is too short to help', () => {
  expect(updates(200, false)).toEqual(STEPS);
  expect(updates(200, true)).toEqual([0, 200, 400, 600, 800, 1000, 1200]);
  expect(throttleText(200, true)).toBe('7 updates for 17 scroll steps, at most one every 200 ms. Shown 1.6 times slower.');
  for (const ms of throttleValues) expect(throttleText(ms, true).includes('all 17 scroll steps still run'), `${ms} ms`).toBe(ms < 60);
  expect(throttleText(200, false)).toBe('Without it, every scroll step runs an update: 17 in total. Shown 1.6 times slower.');
});

test('with the API the app shows the answer only when it has arrived, after the request has', () => {
  let shown = false;
  for (let u = 0; u <= LONG; u += 0.01) {
    const { asked, answered, shows } = talk(u, true);
    if (answered > 0) expect(asked).toBe(1);
    expect(shows).toBe(answered === 1);
    shown ||= shows;
  }
  expect(shown).toBe(true);
});
test('without an API the same request leaves at the same moment, and no answer ever comes', () => {
  for (let u = 0; u <= LONG; u += 0.01) expect(talk(u, false)).toEqual({ asked: talk(u, true).asked, answered: 0, shows: false });
});
test('the API text says why the answer comes, or why it does not', () => {
  expect(apiText(true)).toBe('The app asks in the agreed way, so the server answers: 28°. Shown slower than real life.');
  expect(apiText(false)).toBe('With no agreed way to ask, the app guesses. No answer comes. Shown slower than real life.');
});

const values = (id: string) => pageValues(terms.find((t) => t.id === `programming/${id}`)!.data.control!).map(parseFloat);

test('the app stops waiting exactly at the timeout, and without one it never stops', () => {
  for (const limit of values('timeout')) {
    expect(limit).toBeLessThan(FOREVER);
    for (let u = 0; u <= 25; u += 0.25) {
      const { waited, stopped } = wait(u, limit, true);
      expect(waited).toBeLessThanOrEqual(limit);
      expect(stopped, `${limit} s at ${u}`).toBe(u - 1 >= limit);
      expect(wait(u, limit, false).stopped).toBe(false);
    }
  }
});
test('the timeout text warns about short and long times, and not about the ones in the tips', () => {
  expect(timeoutText(5, true)).toBe('No answer after 5 s, so the app stops waiting and says so. Shown 4 times faster.');
  for (const limit of values('timeout')) expect(timeoutText(limit, true).startsWith('No answer'), `${limit} s`).toBe(limit > 2 && limit < 12);
  expect(timeoutText(1, true)).toBe('The app stops waiting after 1 s. An answer that is only a bit slow comes too late. Shown 4 times faster.');
  expect(timeoutText(15, true)).toBe('The app stops waiting only after 15 s. Until then, nobody knows what is wrong. Shown 4 times faster.');
  expect(timeoutText(5, false)).toBe('Without it, the app waits and waits: 18 s so far, and no message. Shown 4 times faster.');
});

test('every wait before a new try is twice as long as the one before', () => {
  expect(tries(4, true)).toEqual({ made: [0, 1, 3, 7], spare: 0, works: true });
  expect(tries(4, false)).toEqual({ made: [0], spare: 0, works: false });
});
test('only a try after the server is back works, and no try follows it', () => {
  for (const allowed of values('retry')) {
    const { made, spare, works } = tries(allowed, true);
    expect(made.length + spare).toBe(allowed);
    expect(made.filter((at) => at >= BACK)).toHaveLength(works ? 1 : 0);
    expect(works).toBe(allowed >= 4);
  }
});
test('the retry text says which try works, or that all fail', () => {
  expect(retryText(3, true)).toBe('3 tries are not enough here: the server is down for longer. Shown 2 times faster.');
  expect(retryText(4, true)).toBe('Each wait is longer than the last. Try 4 of 4 works. Shown 2 times faster.');
  expect(retryText(5, true)).toBe('Try 4 of 5 works, so the app does not need the last one. Shown 2 times faster.');
  expect(retryText(4, false)).toBe('Without it, one error ends it, and the server is back 5 s later. Shown 2 times faster.');
});

test('without a webhook the app asks until it hears yes, and after the payment it takes longer to know', () => {
  const all = questions();
  expect(all.map(({ yes }) => yes)).toEqual([false, false, false, true]);
  all.slice(1).forEach(({ leaves }, i) => expect(leaves, 'after the last answer').toBeGreaterThan(all[i]!.back));
  expect(knows(true)).toBeGreaterThan(paid(true));
  expect(knows(false) - paid(false)).toBeGreaterThan(knows(true) - paid(true));
});
test('the webhook text counts the questions', () => {
  expect(webhookText(true)).toBe('The order is paid, and the other service tells the app at once. Shown slower than real life.');
  expect(webhookText(false)).toBe('Without it, the app asks the other service 4 times and hears “no” 3 times. Not shown at real speed.');
});

test('the server lets in as many requests as the limit, and refuses the rest', () => {
  for (const limit of values('rate-limit')) {
    const { inside, refused, over } = minute(limit, true);
    expect([inside, inside + refused]).toEqual([limit, SENT]);
    expect(over > 0, `${limit}`).toBe(limit > ROOM);
  }
  expect(minute(12, false)).toEqual({ inside: SENT, refused: 0, over: SENT - ROOM });
});
test('the rate limit text says how many get in, and when the limit is too high', () => {
  expect(rateText(12, true)).toBe('12 of 32 requests get in this minute. The server refuses the other 20. Shown 20 times faster.');
  expect(rateText(28, true)).toBe('The limit lets 28 requests in, but the server has room for only 24. Shown 20 times faster.');
  expect(rateText(32, true)).toBe('A limit of 32 stops nothing here, and the server has room for only 24. Shown 20 times faster.');
  expect(rateText(12, false)).toBe('Without it, all 32 requests get in, but the server has room for 24. Shown 20 times faster.');
});

test('with a cache only the second time is short, and without it both are the same', () => {
  const [first, second] = visits(true);
  expect(takes(second)).toBeLessThan(takes(first));
  expect(visits(false).map(takes)).toEqual([takes(first), takes(first)]);
  expect(second.at, 'after the first answer').toBeGreaterThan(first.at + takes(first));
});
test('the cache text has the two times', () => {
  expect(cacheText(true)).toBe('The first time takes 2 s and leaves a copy close to the app. The second time takes only 0.2 s.');
  expect(cacheText(false)).toBe('Without it, the same photo comes all the way from the server again: 2 s, and then 2 s more.');
});

test('with a queue the worker has one job at a time, in turn, and every job gets done', () => {
  for (let t = 0; t < JOBS * WORK; t += 0.1) {
    const all = jobs(t, true), places = all.map(({ place }) => place);
    expect(places.filter((place) => place === 'worker'), `${t}`).toHaveLength(1);
    expect(places, 'first in, first out').toEqual([...places].sort((a, b) => ['done', 'worker', 'waiting'].indexOf(a) - ['done', 'worker', 'waiting'].indexOf(b)));
  }
  expect(jobs(JOBS * WORK, true).every(({ place }) => place === 'done')).toBe(true);
});
test('the worker is as fast without a queue, but shares its time between all jobs', () => {
  const work = (on: boolean) => jobs(STILL, on).reduce((sum, { part }) => sum + part, 0);
  expect(work(false)).toBeCloseTo(work(true));
  expect(jobs(STILL, false).every(({ place }) => place === 'worker')).toBe(true);
});
test('the queue text counts the jobs of the still', () => {
  expect(queueText(true)).toBe('The worker, a program, does one job at a time. 2 are done, and 3 wait their turn.');
  expect(queueText(false)).toBe('Without it, the worker does all 6 jobs at once. After the same time, none of them is done.');
});

test('with an optimistic update the heart is full from the click on, and without it from the answer on', () => {
  for (const server of values('optimistic-update')) {
    for (const on of [true, false]) expect(heartAt(-1, server, on)).toBe('empty');
    expect([heartAt(0, server, true), heartAt(server - 1, server, true), heartAt(server, server, true)]).toEqual(['early', 'early', 'saved']);
    expect([heartAt(0, server, false), heartAt(server - 1, server, false), heartAt(server, server, false)]).toEqual(['empty', 'empty', 'saved']);
  }
});
test('the optimistic update text has the time of the server', () => {
  expect(likeText(400, true)).toBe('The heart fills at the click, 400 ms before the server answers. Shown 4 times slower.');
  expect(likeText(400, false)).toBe('Without it, the heart stays empty for 400 ms, until the server answers. Shown 4 times slower.');
});

test('the index leads to the only row with the name, and without it every row is read', () => {
  const { looked, read } = search(true), names = DATA.map(([name]) => name);
  expect(names.filter((name) => name === FIND)).toHaveLength(1);
  expect([...names].sort()[looked.at(-1)!]).toBe(FIND);
  expect(read.map((row) => names[row])).toEqual([FIND]);
  expect(search(false)).toEqual({ looked: [], read: names.map((_, i) => i) });
});
test('the index text counts the rows that are read', () => {
  expect(indexText(true)).toBe('The search finds Mia in the sorted index, so it reads only 1 of 8 rows. Shown much slower than real life.');
  expect(indexText(false)).toBe('Without it, the search goes row by row: it reads 8 of 8 rows to find Mia. Shown much slower than real life.');
});

test('with a foreign key every saved pet points to an owner, and without it one points to nobody', () => {
  for (const [, owner] of PETS) expect(OWNERS[ownerRow(owner)!]![0]).toBe(owner);
  expect(ownerRow(NEW[1])).toBeUndefined();
  expect(saved(true)).toEqual(PETS);
  expect(saved(false)).toEqual([...PETS, NEW]);
});
test('the foreign key text names the pet and the owner who is missing', () => {
  expect(keyText(true)).toBe('There is no owner 7, so the database refuses Max, the new pet. Shown slower than real life.');
  expect(keyText(false)).toBe('Without it, the database saves Max, the new pet, although there is no owner 7. Shown slower than real life.');
});

test('the migration adds one empty column and leaves every value where it was', () => {
  const before = table(false), after = table(true);
  expect(before).toEqual({ columns: COLUMNS, rows: ROWS });
  expect(after.columns).toEqual([...COLUMNS, 'phone']);
  after.rows.forEach((row, i) => expect(row).toEqual([...ROWS[i]!, '']));
});
test('the migration text says what stays, and what is missing without it', () => {
  expect(migrationText(true)).toBe('Step 2 adds an empty phone column. All names and cities stay. Shown slower than real life.');
  expect(migrationText(false)).toBe('Without it, the table has no phone column, so the app has no place to save a phone number.');
});

test('with authorization the coyote opens only his own photo, and without it every photo', () => {
  expect(PHOTOS.map((owner) => opens(owner, true))).toEqual([true, false]);
  expect(PHOTOS.map((owner) => opens(owner, false))).toEqual([true, true]);
});
test('the authorization text tells it apart from the login', () => {
  expect(authorizationText(true)).toBe('The login knows who the coyote is. Authorization lets it see its own photo, but not Mia’s.');
  expect(authorizationText(false)).toBe('Without it, the login is the only check, so the coyote can see Mia’s photo too.');
});
test('the prompt, the first tip and the figure of authorization use the same plain words', () => {
  const { prompt, adjust } = terms.find((t) => t.id === 'programming/authorization')!.data, texts = [prompt, adjust![0]!];
  for (const text of texts) {
    expect(text).toMatch(/wants to see .*\bitem\b/s);
    expect(text).not.toMatch(/request|record/);
  }
  expect(prompt).toContain('like a photo');
  expect(authorizationText(true)).toContain('see its own photo');
});

test('glued into the command, the typed text closes the quotes and adds a condition that is always true', () => {
  expect(condition(true).join('')).toBe("WHERE name = '' OR '1'='1'");
  expect(answer(true)).toEqual(USERS);
});
test('as a value apart from the command, the same text is only a name that nobody has', () => {
  expect(condition(false).join('')).toBe('WHERE name = ?');
  expect(condition(false).join('')).not.toContain(TYPED);
  expect(answer(false)).toEqual([]);
});
test('the SQL injection text says why everything comes out, and why it is safe without it', () => {
  expect(injectionText(true)).toBe("The typed text becomes part of the command. '1'='1' is always true, so all 3 users come out.");
  expect(injectionText(false)).toBe('It is safe because the typed text travels apart from the command, as a plain value. No user has that name.');
});

test('only the edge case leaves the chart, and the other days are the same without it', () => {
  expect(week(true).map((steps) => steps > LIMIT)).toEqual([false, false, false, false, true]);
  expect(week(false).every((steps) => steps < LIMIT)).toBe(true);
  expect(week(true).slice(0, -1)).toEqual(week(false).slice(0, -1));
});
test('the edge case text has the steps and the limit, and says why nobody sees the problem without it', () => {
  expect(edgeText(true)).toBe('Friday has 20,000 steps, but the chart was made for at most 10,000. Nobody thought of a day like this.');
  expect(edgeText(false)).toBe('With only normal days, every bar fits. The chart looks right, and nobody sees that a very high bar would break it.');
});

test('with a lock the second task opens the file after the first saved it, and nothing is lost', () => {
  const { A, B } = turns(true);
  expect(B.arrives).toBeLessThan(A.saves); // so it has to wait
  expect(B.opens).toBeGreaterThan(A.saves);
  expect(B.file).toBe('AB');
});
test('without a lock both tasks have the file at the same time, and the last save wins', () => {
  const { A, B } = turns(false);
  expect(B.opens).toBe(B.arrives);
  expect(B.opens).toBeLessThan(A.saves);
  expect(B.saves).toBeGreaterThan(A.saves);
  expect(B.file).toBe('B');
});
test('the lock text says whose text is in the file', () => {
  expect(lockText(true)).toBe('B waits until A has saved the file. Then B opens it and adds to it, so the file keeps the text of both. Not shown at real speed.');
  expect(lockText(false)).toBe('Without it, both open the empty file. B saves last, over the file of A, so the text of A is lost. Not shown at real speed.');
});

test('the pages together have every item once, for every size of a page', () => {
  for (const size of values('pagination')) {
    let next = 1;
    for (let page = 1; page <= pages(size); page++) {
      const [from, to] = gets(size, true, page);
      expect(from).toBe(next);
      expect(to - from + 1).toBeLessThanOrEqual(size);
      next = to + 1;
    }
    expect(next).toBe(ITEMS + 1);
    const [from, to] = gets(size, true);
    expect(to - from + 1).toBe(size); // the page in the still is a full one, as its text says
  }
});
test('without pagination the app gets the whole list, more than fits on its screen', () => {
  expect(gets(20, false)).toEqual([1, ITEMS]);
  expect(ITEMS).toBeGreaterThan(FITS);
});
test('the pagination text has the size of the page and its items', () => {
  expect(pageText(20, true)).toBe('The app gets only 20 of the 200 items at a time. Here it gets page 2, items 21 to 40. Shown slower than real life.');
  expect(pageText(20, false)).toBe('Without it, the app gets all 200 items at once, although only 6 fit on the screen. Shown slower than real life.');
});

test('when step 2 fails, a transaction leaves the money as it was, and without it the money is gone', () => {
  const total = ({ Ana, Ben }: typeof BEFORE) => Ana + Ben;
  expect(after(true)).toEqual(BEFORE);
  expect(after(false).Ben).toBe(BEFORE.Ben);
  expect(total(BEFORE) - total(after(false))).toBe(MOVED);
});
test('the transaction text says which steps count', () => {
  expect(transactionText(true)).toBe('Step 2 fails, so step 1 does not count either. Nobody loses money: together they still have $700. Shown slower than real life.');
  expect(transactionText(false)).toBe('Without it, step 1 counts although step 2 fails. Ana paid $100, but Ben did not get it. Shown slower than real life.');
});

test('with row level security each user gets only their own rows, and without it every row', () => {
  for (const user of ['Ana', 'Ben']) {
    expect(rowsFor(user, true).map((i) => NOTES[i]![0]).every((owner) => owner === user)).toBe(true);
    expect(rowsFor(user, false)).toHaveLength(NOTES.length);
  }
  expect(rowsFor('Ana', true).length + rowsFor('Ben', true).length).toBe(NOTES.length); // no row is lost
  expect(rowsFor('Eva', true)).toEqual([]); // no rule allows a row, so there is none
});
test('the row level security text has the number of rows in the figure', () => {
  expect(rowText(true)).toBe('Both ask for all notes. Row by row, the rule gives Ana her 2 and Ben his 1. Shown slower than real life.');
  expect(rowText(false)).toBe('Without it, both get all 3 notes. Ana can read Ben’s note, and Ben can read Ana’s. Shown slower than real life.');
});

test('a rollback goes to the newest version that works, and without it people stay on the broken one', () => {
  expect(WORKS[used(true) - 1]).toBe(true);
  expect(WORKS.slice(used(true))).not.toContain(true);
  expect(WORKS[used(false) - 1]).toBe(false);
});
test('the rollback text names the version that is online', () => {
  expect(rollbackText(true)).toBe('Version 3 has an error, so version 2 is online again. It is the last one that worked. Shown faster than real life.');
  expect(rollbackText(false)).toBe('Without it, people have to use version 3, with its error, until someone repairs it. Shown faster than real life.');
});
