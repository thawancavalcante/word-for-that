import { START, type Language } from '../lib/language';
import { search, type SearchTerm } from '../lib/search';
import { joinUnits } from '../lib/text';
import { scriptTexts } from '../lib/texts';
import { GRAMMARS } from '../lib/words';

const language = document.documentElement.lang as Language, texts = scriptTexts[language];

const input = document.getElementById('q') as HTMLInputElement;
const box = document.getElementById('results')!;
const live = document.getElementById('results-live')!;
const area = input.closest<HTMLElement>('.search')!;

let terms: SearchTerm[] | undefined, failed = false, loading: Promise<void> | undefined;
/** Gets the words once, when the search is about to be used. After a failure, the next call tries again. */
const load = () => (loading ??= get());
const get = () => {
  failed = false;
  return fetch(`${START[language]}/search.json`)
    .then(async (response) => {
      if (!response.ok) throw new Error(`search.json: ${response.status}`);
      terms = await response.json();
    })
    .catch(() => { failed = true; loading = undefined; })
    .then(() => { if (!box.hidden) { show(); announce(); } }); // what was typed in the meantime
};

function show() {
  box.textContent = '';
  box.hidden = !input.value.trim();
  if (box.hidden) return;
  const found = terms ? search(terms, input.value, undefined, GRAMMARS[language]) : [];
  for (const term of found) {
    const link = document.createElement('a');
    const name = document.createElement('b');
    const about = document.createElement('span');
    link.href = term.href;
    if (term.foreign) link.hreflang = 'en';
    name.textContent = term.name;
    about.textContent = joinUnits(`${term.topic}. ${term.foreign ? texts.inEnglish : term.definition}`);
    link.append(name, about);
    box.append(link);
  }
  if (!found.length) {
    const none = document.createElement('p');
    none.textContent =
      terms ? texts.noMatch
      : failed ? texts.searchFailed
      : texts.searchLoading;
    box.append(none);
  }
}

function close() {
  box.hidden = true;
  live.textContent = '';
}

/** Tells screen readers what was found, once typing pauses. */
let timer = 0;
function announce() {
  live.textContent = ''; // so the same number is read again after a new search
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (box.hidden) return;
    const count = box.querySelectorAll('a').length;
    live.textContent = count ? texts.results(count) : box.textContent;
  }, 600);
}

input.addEventListener('input', () => { load(); show(); announce(); });
input.addEventListener('focus', () => { load(); show(); });
area.addEventListener('pointerenter', load); // a little before the focus
if (document.activeElement === input) { load(); show(); } // someone was faster than this script
area.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { input.value = ''; input.focus(); show(); announce(); }
});
input.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const asked = input.value;
  load().then(() => { if (input.value === asked) box.querySelector('a')?.click(); });
});
// Without a new target, leave them open: some browsers do not focus a clicked link.
area.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !area.contains(e.relatedTarget as Node)) close();
});
document.addEventListener('pointerdown', (e) => {
  if (!(e.target as Element).closest('.search')) close();
});
