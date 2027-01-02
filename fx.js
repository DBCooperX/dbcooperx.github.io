// What moves on the homepage. Everything works without it: the page is complete before this runs, and whoever asks
// their system for less motion gets the finished pictures at once.
{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROOT = new URL('.', document.currentScript.src).pathname;
const de = () => document.documentElement.lang.startsWith('de');
const say = (o) => o[de() ? 1 : 0];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => 1 - Math.pow(1 - t, 3);

/** Runs `draw` on every frame, but only while `el` can be seen. */
function whileSeen(el, draw) {
  let on = false, id = 0;
  const go = (t) => { if (!on) return; draw(t); id = requestAnimationFrame(go); };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) id = requestAnimationFrame(go); if (!on) cancelAnimationFrame(id); }, { rootMargin: '80px' }).observe(el);
}
function fit(c, max = 2) {
  const d = Math.min(devicePixelRatio || 1, max), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h];
}

// ---- the films: they play without sound while they can be seen, upright on a phone. Without this script they have the browser's own buttons.
const tall = matchMedia('(max-width:700px) and (orientation:portrait)').matches;
const still = calm || !!navigator.connection?.saveData;
/** The upright film in place of the wide one, for a phone. */
function upright(video, w, h) { if (tall) { video.classList.add('tall'); video.poster = video.dataset.poster; video.src = video.dataset.tall; video.width = w; video.height = h; } }
/** Plays `video` while it can be seen and `mayPlay` allows it; the returned function stops it and starts it again. */
function plays(video, mayPlay = () => true) {
  let halted = still, seen = false;
  const go = () => { if (seen && !halted && mayPlay()) video.play().catch(() => {}); else video.pause(); };
  const toggle = (on = video.paused) => { halted = !on; seen ||= on; go(); };
  video.controls = false;
  new IntersectionObserver((es) => { seen = es.at(-1).intersectionRatio >= .35; go(); }, { threshold: [0, .35] }).observe(video);
  return Object.assign(toggle, { go });
}
{
  const film = $('#play20'), sound = $('#film-sound'), stop = $('#film-stop'), marks = $('#marks'); upright(film, 720, 1280);
  const toggle = plays(film), flip = (button, on) => { const [a, b] = button.children; a.hidden = on; b.hidden = !on; };
  const show = () => { flip(stop, film.paused); flip(sound, !film.muted); };
  sound.parentElement.hidden = marks.hidden = false; film.loop = true; show();
  for (const e of ['play', 'pause', 'volumechange']) film.addEventListener(e, show);
  film.addEventListener('click', () => toggle());
  stop.addEventListener('click', () => toggle());
  sound.addEventListener('click', () => { film.muted = !film.muted; if (!film.muted) { film.currentTime = 0; toggle(true); } });
  // The scenes below the film: a click goes there, and the one that plays is lit.
  const scenes = $$('button', marks);
  scenes.forEach((b) => b.addEventListener('click', () => { film.currentTime = Number(b.value); toggle(true); }));
  film.addEventListener('timeupdate', () => { const now = scenes.findLast((b) => Number(b.value) <= film.currentTime + .05); scenes.forEach((b) => { if (b === now) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); });
}

/** A clip with a round button that stops it. `over` says what follows when it has played. */
function act(v, mayPlay, over) {
  upright(v, 720, 900);
  const toggle = plays(v, mayPlay), stop = document.createElement('button');
  const mark = () => { const off = v.paused && (still || !v.ended); stop.className = off ? 'halted' : ''; stop.setAttribute('aria-label', say(off ? ['Play', 'Abspielen'] : ['Pause', 'Anhalten'])); };
  stop.type = 'button'; stop.addEventListener('click', () => toggle()); v.addEventListener('click', () => toggle()); v.after(stop); mark();
  for (const e of ['play', 'pause']) v.addEventListener(e, mark);
  if (!still) v.addEventListener('ended', over);
  return toggle;
}
/** Plays a clip again after a moment in which its end can be read. */
const again = (v, mayPlay = () => true) => () => setTimeout(() => { if (v.ended && mayPlay()) { v.currentTime = 0; v.play().catch(() => {}); } }, 2600);

// ---- the stages: one clip plays, large, and when it is over the next one follows. Whoever picks one keeps it: then it starts over, and nothing moves on by itself.
$$('.stage:not(.one)').forEach((stage) => {
  const acts = $$('article', stage), clips = acts.map((a) => $('video', a)); let now = 0, picked = false;
  const buttons = acts.map((a, i) => {
    const face = $('.face', a), head = $('h3', a), b = document.createElement('button'); b.type = 'button';
    if (face) { b.className = 'face'; b.append(...face.childNodes); face.replaceWith(b); } else { b.append(...head.childNodes); head.append(b); const p = $('p', a), out = document.createElement('span'), inner = document.createElement('span'); inner.append(...p.childNodes); out.append(inner); p.append(out); }
    b.addEventListener('click', () => { picked = true; show(i, true); if (clips[i].getBoundingClientRect().top < 40) clips[i].scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });
    return b;
  });
  const toggles = clips.map((v, i) => {
    const toggle = act(v, () => i === now, () => show(picked ? i : (i + 1) % clips.length, true));
    v.addEventListener('timeupdate', () => { if (i !== now || !v.duration) return; acts[i].style.setProperty('--done', (v.currentTime / v.duration).toFixed(3)); if (v.currentTime > v.duration / 2 && !picked) clips[(i + 1) % clips.length].preload = 'auto'; });
    return toggle;
  });
  function show(i, start) {
    clips[now].pause(); now = i; if (clips[i].readyState) clips[i].currentTime = 0;
    acts.forEach((a, k) => { a.classList.toggle('on', k === i); buttons[k].setAttribute('aria-pressed', String(k === i)); });
    if (start) toggles[i](true);
  }
  stage.classList.add('live'); show(0);
});

$$('.stage.one video').forEach((v) => act(v, undefined, again(v)));

// ---- the long story: the step in the middle of the screen is lit and its clip plays, and a lantern goes down the thread
const thread = $('.thread'), steps = $$('.thread > li'); let follow = () => {};
if (thread) {
  const wide = matchMedia('(min-width:901px) and (min-height:560px)'), clips = steps.map((l) => $('video', l)), pinned = () => !calm && wide.matches; let now = -1, was = 0, swing = 0;
  const toggles = clips.map((v, i) => { const may = () => !pinned() || i === now; return act(v, may, again(v, may)); });
  const lamp = document.createElement('span'); lamp.className = 'lantern'; lamp.setAttribute('aria-hidden', 'true');
  lamp.innerHTML = '<svg viewBox="0 0 34 50" width="34" height="50"><path d="M17 1v6" stroke="#8a5f32" stroke-width="2"/><path d="M8 15c0-11 18-11 18 0" fill="none" stroke="#c98a45" stroke-width="2"/><path d="M6 15h22l-3 5H9z" fill="#7d4f26"/><path d="M8 20h18l2 20H6z" fill="#ffd38a"/><path d="M17 23c5 6 5 9 4 12-1 3-7 3-8 0-1-4 2-5 4-12z" fill="#fff3d2"/><path d="M8 20 6 40M17 20v3M26 20l2 20" stroke="#7d4f26" stroke-width="1.600" fill="none"/><path d="M4 40h26v4q0 3-3 3H7q-3 0-3-3z" fill="#7d4f26"/></svg>';
  if (!calm) thread.append(lamp);
  follow = () => {
    const r = thread.getBoundingClientRect(), mid = innerHeight * .5; if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const lit = clamp((mid - r.top) / r.height); thread.style.setProperty('--lit', lit.toFixed(4));
    swing = clamp(swing * .6 + (lit - was) * 900, -24, 24); was = lit; thread.style.setProperty('--swing', `${(-swing).toFixed(1)}deg`);
    let at = 0; steps.forEach((l, i) => { const w = $('.words', l).getBoundingClientRect(), y = pinned() ? w.top : $('.day', l).getBoundingClientRect().top - 20; if (y < mid) at = i; l.classList.toggle('past', $('.day', l).getBoundingClientRect().top < mid); });
    if (at === now) return;
    const old = now; now = at; steps.forEach((l, i) => l.classList.toggle('on', i === at)); thread.closest('.story').dataset.at = at;
    if (!pinned()) return;
    if (clips[old]) clips[old].pause();
    if (clips[at].readyState) clips[at].currentTime = 0; toggles[at].go(); if (clips[at + 1] && !still) clips[at + 1].preload = 'auto';
  };
  if (calm) steps.forEach((l) => l.classList.add('past', 'on'));
  // A lantern that has come to rest hangs straight again.
  if (!calm) whileSeen(thread, () => { if (Math.abs(swing) > .2) { swing *= .94; thread.style.setProperty('--swing', `${(-swing * Math.cos(performance.now() / 160)).toFixed(1)}deg`); } });
}

// ---- what it will be tonight: every choice changes the picture, the light and the sentence below
const choose = $('#choose');
if (choose) {
  choose.hidden = false; choose.dataset.mood = 'heroic';
  for (const row of $$('[data-row]', choose)) for (const b of $$('button', row)) b.addEventListener('click', () => {
    for (const q of $$('button', row)) { q.setAttribute('aria-pressed', String(q === b)); const line = $(`.deal [data-for=${q.value}]`, choose); line.hidden = q !== b; line.className = q === b ? 'fresh' : ''; }
    if (row.dataset.row === 'mood') { choose.dataset.mood = b.value; for (const i of $$('.view img', choose)) i.classList.toggle('on', i.dataset.for === b.value); }
  });
}

// ---- the campfire burns while it can be seen
{ const fire = $('#fire'); upright(fire, 720, 1280); plays(fire); }

// ---- embers over the hearth and the campfire
if (!calm) $$('canvas.embers').forEach((c) => {
  const n = innerWidth < 700 ? 34 : 70, [fx, fy] = (c.dataset.from || '.62,.62').split(',').map(Number), P = [];
  const born = (p, first) => { p.x = fx + (Math.random() - .5) * .34; p.y = fy + Math.random() * .12; p.s = .6 + Math.random() * 1.9; p.v = .045 + Math.random() * .1; p.w = Math.random() * 6; p.l = 3 + Math.random() * 5; p.t = first ? Math.random() * p.l : 0; return p; };
  for (let i = 0; i < n; i++) P.push(born({}, true));
  let last = 0;
  whileSeen(c, (t) => {
    const dt = Math.min(.05, (t - last) / 1000); last = t; const [g, w, h] = fit(c, 1.5); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    for (const p of P) {
      p.t += dt; if (p.t > p.l) born(p);
      const k = p.t / p.l, x = (p.x + Math.sin(p.w + p.t * 1.3) * .018 + k * .05) * w, y = (p.y - p.v * p.t) * h, a = Math.sin(Math.PI * Math.min(1, k * 1.05)) * (.6 + .4 * Math.sin(p.t * 9 + p.w));
      g.fillStyle = `rgba(255,${150 + 70 * (1 - k) | 0},70,${a * .16})`; g.beginPath(); g.arc(x, y, p.s * 4.5, 0, 7); g.fill();
      g.fillStyle = `rgba(255,${190 + 50 * (1 - k) | 0},130,${a})`; g.beginPath(); g.arc(x, y, p.s, 0, 7); g.fill();
    }
  });
});

// ---- scrolling: how far each scene has come, 0 to 1
const scenes = $$('[data-scene]'), map = $('.land .colour');
const SPOTS = [[45, 82, 17], [50, 54, 20], [34, 44, 19], [48, 22, 20], [63, 38, 19], [74, 60, 21]];
let asked = false;
function scrolled() {
  asked = false; follow();
  for (const s of scenes) {
    const r = s.getBoundingClientRect(), long = r.height > innerHeight * 1.4, k = clamp(long ? -r.top / (r.height - innerHeight) : (innerHeight - r.top) / (innerHeight + r.height));
    if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    s.style.setProperty('--k', k.toFixed(4));
    if (map && s.dataset.scene === 'land') {
      const m = SPOTS.map(([x, y, z], i) => { const p = ease(clamp(k * 1.25 * SPOTS.length - i)) * z; return `radial-gradient(ellipse ${p.toFixed(2)}% ${(p * 1.75).toFixed(2)}% at ${x}% ${y}%,#000 55%,#0000)`; }).join();
      map.style.maskImage = m; map.style.webkitMaskImage = m;
    }
  }
}
if (!calm) { document.documentElement.classList.add('moving'); const ask = () => { if (!asked) { asked = true; requestAnimationFrame(scrolled); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); scrolled(); }

// ---- what a long evening costs each of you: 100 answers use about 550 Cinders, which is $11 at the price of the small pack
const share = $('.share');
if (share) {
  const EVENING = 11, picks = [...share.querySelectorAll('button')], alone = ['for a long evening of about 100 answers', 'für einen langen Abend mit rund 100 Antworten'];
  const words = share.querySelector('[data-t=s2]'), shared = words.textContent;
  picks.forEach((b) => b.addEventListener('click', () => {
    const n = Number(b.value), sum = EVENING / n;
    picks.forEach((q) => q.setAttribute('aria-pressed', String(q === b)));
    $('#each').textContent = `$${Number.isInteger(sum) ? sum : (Math.ceil(sum * 20) / 20).toFixed(2)}`;
    words.textContent = n === 1 ? say(alone) : shared;
  }));
}

// ---- the narrator by the fire
const hear = $('#hear');
if (hear) {
  const FILE = [ROOT + 'audio/camp-en.mp3', ROOT + 'audio/camp-de.mp3'], voice = new Audio(), tune = new Audio(); voice.preload = tune.preload = 'none'; tune.loop = true;
  const stop = () => { voice.pause(); tune.pause(); hear.setAttribute('aria-pressed', 'false'); };
  voice.addEventListener('ended', () => setTimeout(stop, 1800)); voice.addEventListener('error', stop);
  hear.addEventListener('click', () => {
    if (hear.getAttribute('aria-pressed') === 'true') return stop();
    hear.setAttribute('aria-pressed', 'true'); voice.src = say(FILE); tune.src = ROOT + 'audio/camp-song.mp3'; tune.volume = .22; voice.play().catch(stop); tune.play().catch(() => {});
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}

// ---- cards lean towards the mouse
if (!calm && matchMedia('(hover:hover)').matches) $$('.lean').forEach((c) => {
  c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--rx', `${((.5 - y) * 7).toFixed(2)}deg`); c.style.setProperty('--ry', `${((x - .5) * 9).toFixed(2)}deg`); c.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); c.style.setProperty('--my', `${(y * 100).toFixed(1)}%`); });
  c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
});
}
