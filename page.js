// What every page of the homepage needs: the language, the pictures seen large, the list of the page and the film.
{
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const KEY = 'hearthforge.site.lang', asked = new URLSearchParams(location.search).get('lang');
const keep = (l) => { try { localStorage.setItem(KEY, l); } catch { /* private window */ } };
const root = document.documentElement;

// ---- language: the homepage has a page for each (/ and /de/); the small pages hold both and show one
if ($('[data-l]')) {
  const show = (l) => {
    root.lang = l === 'de' ? 'de-CH' : 'en';
    $$('[data-l]').forEach((e) => { e.hidden = e.dataset.l !== l; });
    for (const k of ['en', 'de']) $(`#lang-${k}`).setAttribute('aria-pressed', String(k === l));
    $('.brand').href = l === 'de' ? 'de/' : './?lang=en';
  };
  let l = asked;
  try { l = l || localStorage.getItem(KEY); } catch { /* private window */ }
  show((l || navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en');
  for (const k of ['en', 'de']) $(`#lang-${k}`).addEventListener('click', () => { show(k); keep(k); });
} else {
  const now = root.lang.startsWith('de') ? 'de' : 'en';
  if (asked === now) keep(now);
  for (const k of ['en', 'de']) $(`#lang-${k}`)?.addEventListener('click', () => {
    if (k === now) return;
    keep(k);
    // Go on reading at the same place.
    const at = $$('main [id]').filter((e) => e.matches('section') && e.getBoundingClientRect().top < innerHeight / 2).pop();
    location.href = (k === 'de' ? 'de/' : '../?lang=en') + (at ? `#${at.id}` : '');
  });
}

// ---- the waiting list. LIST is the address of the mail service's form, which confirms every address by email.
// That form must have no captcha: the service answers "success" even when it drops an entry for a missing one.
const LIST = 'https://72c01307.sibforms.com/serve/MUIFAEzQ_RxPINBWBP1tM94G65A-U3zJQfgraNDzwxKYWLMJuO-1w0zBTgCUws8bm27bIadpSrxZRQkqYSQr6KOhF9wsEOw7nStCf_IubZbg8Dt1dQBDbg-Z0LPYxE58sHYTe9ERckuRwLc2_8BoujIMciJOqeVJK37YE_tw7SILbym-JOOB18TI7L4baPjVEPBTmoc0iXE3-kCCbw==';
const list = $('#list');
if (list) {
  const german = root.lang.startsWith('de'), say = (en, de) => { $('#said').textContent = german ? de : en; };
  list.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = list.querySelector('button');
    button.disabled = true;
    list.elements.locale.value = german ? 'de' : 'en';
    try {
      const answer = await fetch(`${LIST}?isAjax=1`, { method: 'POST', body: new FormData(list), credentials: 'omit' });
      if (!answer.ok || (await answer.json()).success !== true) throw new Error('refused');
      list.reset();
      say('Almost there. Look in your inbox and click the link in our email, and the seat is yours.', 'Fast geschafft. Schau in dein Postfach und klick auf den Link in unserer E-Mail, dann gehört der Platz dir.');
    } catch {
      say('That did not work, and your address was not saved. Please try again in a moment.', 'Das hat leider nicht geklappt, und deine Adresse wurde nicht gespeichert. Versuch es bitte gleich noch einmal.');
    }
    button.disabled = false;
  });
}
}
