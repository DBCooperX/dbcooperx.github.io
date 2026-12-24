{
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
let lang = 'en';

// ---- language: English stands in the page, German in de.js
const EN = {};
$$('[data-t]').forEach((e) => { EN[e.dataset.t] = e.innerHTML; });
$$('[data-alt]').forEach((e) => { EN[e.dataset.alt] = e.alt; });
function setLang(l) {
  lang = l;
  const T = l === 'de' ? window.DE : EN;
  document.documentElement.lang = l === 'de' ? 'de-CH' : 'en';
  $$('[data-t]').forEach((e) => { e.innerHTML = T[e.dataset.t] ?? EN[e.dataset.t]; });
  $$('[data-alt]').forEach((e) => { e.alt = T[e.dataset.alt] ?? EN[e.dataset.alt]; });
  $$('[data-shotset]').forEach((e) => { e.srcset = `img/${l}-${e.dataset.shotset}.webp`; });
  $$('[data-shot]').forEach((e) => { e.src = `img/${l}-${e.dataset.shot}.webp`; });
  $$('[data-l]').forEach((e) => { e.hidden = e.dataset.l !== l; });
  for (const k of ['en', 'de']) $(`#lang-${k}`).setAttribute('aria-pressed', String(k === l));
}
let saved = null;
try { saved = localStorage.getItem('hearthforge.site.lang'); } catch { /* private window */ }
const wanted = ['#de', '#en'].includes(location.hash) ? location.hash.slice(1) : saved ?? ((navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en');
setLang(wanted === 'de' ? 'de' : 'en');
for (const k of ['en', 'de']) $(`#lang-${k}`).addEventListener('click', () => { setLang(k); try { localStorage.setItem('hearthforge.site.lang', k); } catch { /* private window */ } });

// ---- sign in: there are no accounts yet
const door = $('#signin');
if (door) {
  $$('a[href="#signin"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); door.showModal(); }));
  door.addEventListener('close', () => { if (door.returnValue === 'join') { door.returnValue = ''; location.hash = '#join'; $('#email').focus({ preventScroll: true }); } });
}

// ---- the waiting list. LIST is the address of the mail service's form (it confirms every address by email).
// While it is empty the form sends nothing and says so.
const LIST = '';
const list = $('#list');
if (list) {
  if (LIST) list.action = LIST;
  list.addEventListener('submit', (e) => {
    list.elements.LANGUAGE.value = lang;
    if (LIST) return;
    e.preventDefault();
    $('#said').textContent = lang === 'de' ? window.DE.i6 : 'The list is not open yet. Your address was not sent. Look in again soon.';
  });
}
}
