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
  document.dispatchEvent(new CustomEvent('lang'));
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

// ---- the waiting list. LIST is the address of the mail service's form, which confirms every address by email.
// That form must have no captcha: the service answers "success" even when it drops an entry for a missing one.
const LIST = 'https://72c01307.sibforms.com/serve/MUIFAEzQ_RxPINBWBP1tM94G65A-U3zJQfgraNDzwxKYWLMJuO-1w0zBTgCUws8bm27bIadpSrxZRQkqYSQr6KOhF9wsEOw7nStCf_IubZbg8Dt1dQBDbg-Z0LPYxE58sHYTe9ERckuRwLc2_8BoujIMciJOqeVJK37YE_tw7SILbym-JOOB18TI7L4baPjVEPBTmoc0iXE3-kCCbw==';
const list = $('#list');
if (list) {
  const say = (key, en) => { $('#said').textContent = lang === 'de' ? window.DE[key] : en; };
  list.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = list.querySelector('button');
    button.disabled = true;
    list.elements.locale.value = lang;
    try {
      const answer = await fetch(`${LIST}?isAjax=1`, { method: 'POST', body: new FormData(list), credentials: 'omit' });
      if (!answer.ok || (await answer.json()).success !== true) throw new Error('refused');
      list.reset();
      say('i7', 'Almost there. Look in your inbox and click the link in our email, and the seat is yours.');
    } catch {
      say('i6', 'That did not work, and your address was not saved. Please try again in a moment.');
    }
    button.disabled = false;
  });
}
}
