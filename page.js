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
  for (const k of ['en', 'de']) $(`#lang-${k}`).setAttribute('aria-pressed', String(k === l));
}
let saved = null;
try { saved = localStorage.getItem('hearthforge.site.lang'); } catch { /* private window */ }
const wanted = ['#de', '#en'].includes(location.hash) ? location.hash.slice(1) : saved ?? ((navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en');
setLang(wanted === 'de' ? 'de' : 'en');
for (const k of ['en', 'de']) $(`#lang-${k}`).addEventListener('click', () => { setLang(k); try { localStorage.setItem('hearthforge.site.lang', k); } catch { /* private window */ } });

// ---- copy buttons
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const code = $(`#${b.dataset.copy}`);
  let ok = true;
  try { await navigator.clipboard.writeText(code.textContent); } catch { ok = false; getSelection().selectAllChildren(code); }
  b.textContent = lang === 'de' ? (ok ? 'Kopiert' : 'Text markieren') : (ok ? 'Copied' : 'Select the text');
  setTimeout(() => { b.textContent = (lang === 'de' ? window.DE : EN).copy; }, 2000);
}));
}
