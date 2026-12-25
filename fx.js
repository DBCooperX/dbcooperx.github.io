// What moves on the homepage. Everything works without it: the page is complete before this runs, and whoever asks
// their system for less motion gets the finished pictures at once.
{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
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

// ---- rain
if (!calm) $$('canvas.rain').forEach((c) => {
  const D = Array.from({ length: innerWidth < 700 ? 60 : 150 }, () => [Math.random(), Math.random(), .5 + Math.random()]);
  whileSeen(c, (t) => {
    const [g, w, h] = fit(c, 1); g.clearRect(0, 0, w, h); g.strokeStyle = '#cfe0ff38'; g.lineWidth = 1; g.beginPath();
    for (const [x, y, v] of D) { const yy = ((y + t / 1000 * v * 1.1) % 1.1 - .05) * h, xx = ((x + 1 - t / 9000 * v) % 1) * w; g.moveTo(xx, yy); g.lineTo(xx - 3 * v, yy + 17 * v); }
    g.stroke();
  });
});

// ---- a charcoal drawing that draws itself: the picture shows through hatching that gets denser
const zigzag = (w, h, gap, lean, seed) => {
  const p = []; let r = seed; const j = () => { r = (r * 16807) % 2147483647; return (r / 2147483647 - .5) * gap * .7; };
  for (let i = 0, d = -h * lean; d < w + h * lean; d += gap, i++) { const a = [d + j(), -20 + j()], b = [d - h * lean + j(), h + 20 + j()]; p.push(...(i % 2 ? [b, a] : [a, b])); }
  return p;
};
function along(g, pts, part) {
  const n = part * (pts.length - 1), k = Math.floor(n); if (part <= 0) return;
  g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i <= k; i++) g.lineTo(...pts[i]);
  if (k < pts.length - 1) { const [a, b] = [pts[k], pts[k + 1]], f = n - k; g.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); } g.stroke();
}
if (!calm) $$('.sketch').forEach((box) => {
  const img = $('img', box), wait = Number(box.dataset.wait || 0);
  box.classList.add('blank-sheet');
  new IntersectionObserver((es, ob) => {
    if (!es[0].isIntersecting) return; ob.disconnect();
    const start = () => {
      const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = m.width = w; c.height = m.height = h; box.append(c);
      const g = c.getContext('2d'), q = m.getContext('2d'), one = zigzag(w, h, 74, .55, 11), two = zigzag(w, h, 58, -.4, 7); q.lineCap = q.lineJoin = 'round'; let t0 = 0;
      const step = (t) => {
        t0 ||= t; const k = clamp((t - t0 - wait) / 2600);
        q.clearRect(0, 0, w, h); q.lineWidth = 34; q.globalAlpha = .75; along(q, one, clamp(k / .6)); q.globalAlpha = 1; q.lineWidth = 78; along(q, two, clamp((k - .38) / .62));
        g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-in'; g.drawImage(img, 0, 0);
        if (k < 1) requestAnimationFrame(step); else { box.classList.remove('blank-sheet'); c.remove(); }
      };
      requestAnimationFrame(step);
    };
    img.loading = 'eager'; img.decode().then(start, () => box.classList.remove('blank-sheet'));
  }, { threshold: .35 }).observe(box);
});

// ---- scrolling: how far each scene has come, 0 to 1
const scenes = $$('[data-scene]'), map = $('.land .colour');
const SPOTS = [[45, 82, 17], [50, 54, 20], [34, 44, 19], [48, 22, 20], [63, 38, 19], [74, 60, 21]];
let asked = false;
function scrolled() {
  asked = false;
  for (const s of scenes) {
    const r = s.getBoundingClientRect(), long = r.height > innerHeight * 1.4, k = clamp(long ? -r.top / (r.height - innerHeight) : (innerHeight - r.top) / (innerHeight + r.height));
    if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    s.style.setProperty('--k', k.toFixed(4));
    if (s.dataset.scene === 'battle') { const i = Math.min(2, Math.floor(k * 3)); if (s.dataset.at !== String(i)) { s.dataset.at = i; $$('.beat', s).forEach((b, n) => b.classList.toggle('on', n === i)); } }
    if (map && s.dataset.scene === 'land') {
      const m = SPOTS.map(([x, y, z], i) => { const p = ease(clamp(k * 1.25 * SPOTS.length - i)) * z; return `radial-gradient(ellipse ${p.toFixed(2)}% ${(p * 1.75).toFixed(2)}% at ${x}% ${y}%,#000 55%,#0000)`; }).join();
      map.style.maskImage = m; map.style.webkitMaskImage = m;
    }
  }
}
if (!calm) { document.documentElement.classList.add('moving'); const ask = () => { if (!asked) { asked = true; requestAnimationFrame(scrolled); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); scrolled(); }

// ---- the lantern follows the mouse or the finger, and wanders on its own until then
const yard = $('.yard');
if (yard) {
  let x = .42, y = .56, tx = x, ty = y, held = -9e9;
  const eyes = $$('.eyes i').map((e) => [e, parseFloat(e.style.left) / 100, parseFloat(e.style.top) / 100]);
  const put = (px, py) => { yard.style.setProperty('--x', `${(px * 100).toFixed(2)}%`); yard.style.setProperty('--y', `${(py * 100).toFixed(2)}%`); for (const [e, ex, ey] of eyes) e.style.opacity = clamp((Math.hypot((ex - px) * yard.clientWidth, (ey - py) * yard.clientHeight) / yard.clientWidth - .2) * 9).toFixed(2); };
  const carry = (e) => { const r = yard.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; held = performance.now(); if (calm) put(tx, ty); };
  yard.addEventListener('pointermove', carry); yard.addEventListener('pointerdown', carry);
  if (!calm) whileSeen(yard, (t) => {
    if (t - held > 2600) { tx = .5 + .34 * Math.sin(t / 2600); ty = .56 + .2 * Math.sin(t / 1700 + 1); }
    x += (tx - x) * .09; y += (ty - y) * .09; const f = 1 + .03 * Math.sin(t / 70) + .02 * Math.sin(t / 31);
    put(x, y); yard.style.setProperty('--f', f.toFixed(3));
  });
}

// ---- the die: twenty faces, opposite sides add up to 21
const die = $('#die');
if (die) {
  const F = (1 + Math.sqrt(5)) / 2, V = [];
  for (const a of [-1, 1]) for (const b of [-F, F]) V.push([0, a, b], [a, b, 0], [b, 0, a]);
  const L = Math.hypot(1, F); V.forEach((v) => { v[0] /= L; v[1] /= L; v[2] /= L; });
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const sides = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if ([[i, j], [j, k], [i, k]].every(([a, b]) => Math.hypot(...sub(V[a], V[b])) < 1.1)) {
    const m = [0, 1, 2].map((q) => (V[i][q] + V[j][q] + V[k][q]) / 3), up = unit(sub(V[i], m)), n = unit(m); sides.push({ v: [V[i], V[j], V[k]], m, n, up, right: cross(up, n), no: 0 });
  }
  const order = [1, 7, 13, 19, 3, 9, 15, 5, 11, 17]; let o = 0;
  for (const s of sides) if (!s.no) { s.no = order[o++]; sides.find((q) => dot(q.n, s.n) < -.99).no = 21 - s.no; }
  const facing = (s) => [s.right, s.up, s.n], mul = (A, B) => A.map((r) => [0, 1, 2].map((c) => r[0] * B[0][c] + r[1] * B[1][c] + r[2] * B[2][c])), at = (M, v) => M.map((r) => dot(r, v));
  const turn = (ax, a) => { const [x, y, z] = ax, c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; };
  let shown = sides.find((s) => s.no === 20), axis = unit([1, .7, .2]), t0 = -9e9, sparks = [], glow = 0; const LONG = calm ? 1 : 1500, light = unit([-.4, .65, .75]);
  const paint = (t) => {
    const [g, w, h] = fit(die), k = clamp((t - t0) / LONG), e = Math.pow(1 - k, 3), R = Math.min(w, h) * .4; g.clearRect(0, 0, w, h);
    const hop = Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k) * h * .16, idle = calm ? 0 : 1 - Math.pow(1 - clamp((k - .9) * 10), 2);
    const M = mul(mul(turn([0, 1, 0], Math.sin(t / 1900) * .16 * idle), turn([1, 0, 0], Math.cos(t / 2300) * .13 * idle)), mul(turn(axis, e * 19), facing(shown)));
    const cx = w / 2, cy = h / 2 - hop; glow += ((k >= 1 ? 1 : .35) - glow) * .06;
    let G = g.createRadialGradient(cx, h / 2, R * .3, cx, h / 2, R * 1.35); G.addColorStop(0, `rgba(242,130,40,${.42 * glow})`); G.addColorStop(1, 'rgba(242,130,40,0)'); g.fillStyle = G; g.fillRect(0, 0, w, h);
    for (const s of sides) {
      const n = at(M, s.n); if (n[2] <= .01) continue;
      const p = s.v.map((v) => at(M, v)).map((v) => [cx + v[0] * R, cy - v[1] * R]), b = clamp(dot(n, light)), top = k >= 1 && s === shown;
      g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath();
      g.fillStyle = `rgb(${34 + 92 * b | 0},${20 + 44 * b | 0},${13 + 18 * b | 0})`; g.fill(); if (top) { g.fillStyle = 'rgba(242,150,50,.28)'; g.fill(); }
      g.lineWidth = 1.6; g.lineJoin = 'round'; g.strokeStyle = `rgba(255,190,100,${.35 + .5 * b})`; g.stroke();
      const c = at(M, s.m), r = at(M, s.right), u = at(M, s.up), z = R * .3, d = g.getTransform();
      g.transform(r[0], -r[1], -u[0], u[1], cx + c[0] * R, cy - c[1] * R); g.fillStyle = top ? '#fff3d8' : `rgba(255,205,130,${.3 + .7 * n[2] * n[2]})`; g.font = `600 ${z}px Cinzel,Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.no === 6 || s.no === 9 ? `${s.no}.` : s.no, 0, z * .06); g.setTransform(d);
    }
    sparks = sparks.filter((s) => t - s.t < 1100); g.globalCompositeOperation = 'lighter';
    for (const s of sparks) { const a = (t - s.t) / 1100; g.fillStyle = `rgba(255,${210 - 90 * a | 0},110,${1 - a})`; g.beginPath(); g.arc(cx + s.x * ease(a) * R * 2, h / 2 + s.y * ease(a) * R * 2 + a * a * 60, s.r * (1 - a * .6), 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
  };
  whileSeen(die, paint);
  if (document.fonts) document.fonts.ready.then(() => { if (!last) keep(); });
  const roll = () => new Promise((done) => {
    const no = 1 + Math.floor(Math.random() * 20); shown = sides.find((s) => s.no === no); axis = unit([.4 + Math.random(), .3 + Math.random(), Math.random() - .5]); t0 = performance.now();
    setTimeout(() => { if (no === 20 && !calm) sparks = Array.from({ length: 70 }, () => { const a = Math.random() * 7, r = .3 + Math.random() * .8; return { x: Math.cos(a) * r, y: Math.sin(a) * r, r: 1 + Math.random() * 2.6, t: performance.now() }; }); done(no); }, LONG + 60);
  });

  // ---- the guard at the gate
  const WAYS = [
    { mod: 2, dc: 12, yes: ['The coin vanishes. “I saw nobody,” he tells the rain.', 'Die Münze verschwindet in seiner Tasche. «Hier war keiner», brummt er in den Regen.'], no: ['He bites on the coin. “Lead,” he says, and reaches for his whistle.', 'Er beisst auf die Münze. «Blei», sagt er und schlägt Alarm.'] },
    { mod: 3, dc: 14, yes: ['Wet stone, one loose brick, and you are over. A dog looks up and decides to keep it to itself.', 'Der Stein ist nass und ein Ziegel locker, aber du kommst drüber. Nur ein Hund hat dich gesehen, und der behält es für sich.'], no: ['The ivy holds until you trust it. You land right in front of his boots.', 'Der Efeu hält genau so lange, bis du dich auf ihn verlässt. Du landest dem Wächter direkt vor den Stiefeln.'] },
    { mod: 1, dc: 10, yes: ['By the second sentence he is looking over his shoulder. By the fourth he opens the gate, so as not to be alone.', 'Beim zweiten Satz dreht er sich zum ersten Mal um. Beim vierten macht er das Tor auf, damit er nicht allein sein muss.'], no: ['“I know that one,” he says. “The ghost is my aunt.”', '«Die kenne ich», sagt er. «Das Gespenst ist meine Tante.»'] },
  ];
  // What becomes of the roll, on day 1, 4 and 9: when it went well, and when it did not.
  const AFTER = [
    { yes: [['You bribed the guard, and he saw nobody.', 'Du hast den Wächter bestochen, und gesehen hat er natürlich niemanden.'], ['A letter reaches you at the inn. The guard would like a second coin, and he is already at the window.', 'Im Gasthaus bekommst du einen Brief: Der Wächter hätte gern noch eine Münze. Er steht schon am Fenster.'], ['At the castle you need somebody who looks away for money. You know just the man.', 'Im Schloss braucht ihr jemanden, der für Geld wegschaut. Da kennst du doch einen.']],
      no: [['Your coin was made of lead, and the guard blew his whistle.', 'Deine Münze war aus Blei, und der Wächter hat Alarm geschlagen.'], ['You get a letter, and your lead coin falls out of it. The guard is at the window and wants a real one.', 'Du bekommst einen Brief, und deine Bleimünze fällt heraus. Am Fenster steht der Wächter und will eine echte.'], ['At the castle gate they now check every coin twice, and yours first.', 'Am Schlosstor wird neuerdings jede Münze zweimal geprüft, und deine zuerst.']] },
    { yes: [['You climbed over the wall, and only a dog saw you.', 'Du bist über die Mauer geklettert, und nur ein Hund hat dich gesehen.'], ['You get a letter: “The dog is mine.” The guard is waving at the window.', 'Du bekommst einen Brief: «Der Hund gehört mir.» Am Fenster winkt der Wächter.'], ['The castle has a wall as well. This time the guard is holding the rope for you.', 'Auch das Schloss hat eine Mauer. Diesmal hält dir der Wächter das Seil.']],
      no: [['You fell off the wall and landed right in front of the guard.', 'Du bist von der Mauer gefallen und direkt vor dem Wächter gelandet.'], ['The town sends you a bill for the ivy. The guard brings it to your window in person.', 'Die Stadt schickt dir eine Rechnung für den Efeu. Der Wächter bringt sie dir persönlich ans Fenster.'], ['At the castle they already know your name. It is on the list of people who are not allowed to climb.', 'Im Schloss kennt man deinen Namen schon. Du stehst auf der Liste der Leute mit Kletterverbot.']] },
    { yes: [['Your ghost story scared the guard so badly that he opened the gate.', 'Deine Gespenstergeschichte war so gut, dass der Wächter vor lauter Angst das Tor aufgemacht hat.'], ['A letter from the guard: since that night, something has been scratching at his window. Now it is at yours.', 'Der Wächter schreibt dir, dass nachts etwas an seinem Fenster kratzt. Seit heute kratzt es an deinem.'], ['The whole castle is telling your story. One of the guests knows how it ends. You never told anyone.', 'Das ganze Schloss spricht von deiner Geschichte, und ein Gast kennt sogar den Schluss. Dabei hast du ihn nie jemandem verraten.']],
      no: [['The guard only laughed. The ghost in your story was his aunt.', 'Der Wächter hat nur gelacht. Dein Gespenst war nämlich seine Tante.'], ['A letter from the guard: his aunt would like a word with you. She is already at the window.', 'Der Wächter schreibt dir, dass seine Tante mit dir reden will. Sie steht schon am Fenster.'], ['The aunt lives at the castle, and she is expecting you for dinner.', 'Die Tante wohnt im Schloss, und sie erwartet dich zum Abendessen.']] },
  ];
  const told = $('#told'), sum = $('#sum'), ways = $$('.ways button'), first = [told.innerHTML, sum.innerHTML]; let last = null, way = 2, busy = false, typing = 0;
  const write = (text) => { clearInterval(typing); told.setAttribute('aria-label', text); if (calm) { told.textContent = text; return; } let i = 0; told.textContent = ''; typing = setInterval(() => { i += 1; told.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typing); }, 24); };
  const score = () => { const { no, w } = last, all = no + w.mod; sum.textContent = `${no} + ${w.mod} = ${all}  ·  ${say(['needed', 'nötig'])} ${w.dc}`; };
  const kept = $('#kept'), keep = () => {
    paint(performance.now()); const g = kept.getContext('2d'), k = Math.min(kept.width / die.width, kept.height / die.height); g.clearRect(0, 0, kept.width, kept.height);
    g.drawImage(die, (kept.width - die.width * k) / 2, (kept.height - die.height * k) / 2, die.width * k, die.height * k);
  };
  const retell = () => {
    if (!last) return; $('#unmet').hidden = true; $('#met').hidden = false;
    AFTER[way][last.good ? 'yes' : 'no'].forEach((t, i) => { $(`[data-day="${i}"]`).textContent = say(t); });
  };
  const act = async (i) => {
    if (busy) return; busy = true; if (told.getBoundingClientRect().bottom > innerHeight) $('.gatedie').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); clearInterval(typing); ways.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i))); told.textContent = ''; sum.textContent = say(['The die is rolling', 'Der Würfel rollt']);
    const w = WAYS[i], no = await roll(); last = { no, w, good: no + w.mod >= w.dc }; way = i; retell(); keep(); score(); sum.className = last.good ? 'good' : 'bad'; write(say(last.good ? w.yes : w.no)); busy = false;
  };
  ways.forEach((b, i) => b.addEventListener('click', () => act(i)));
  die.addEventListener('click', () => { const i = ways.findIndex((b) => b.getAttribute('aria-pressed') === 'true'); act(i < 0 ? Math.floor(Math.random() * 3) : i); });
  document.addEventListener('lang', () => { retell(); if (last && !busy) { clearInterval(typing); score(); told.textContent = say(last.good ? last.w.yes : last.w.no); } });
}

// ---- a player's idea is typed, and the Dungeon Master answers it
const table = $('.table');
if (table) {
  const IDEAS = [
    [['I ask the goat what it saw.', 'Ich frage die Ziege, was sie gesehen hat.'], ['The goat chews. It looks at you, then at the cellar door, then at you again. You do not speak Goat, but that was clearly a hint.', 'Die Ziege kaut. Sie schaut dich an, dann die Kellertür, dann wieder dich. Ziegisch sprichst du nicht, aber das war ein Wink mit dem Zaunpfahl.']],
    [['I bow to the statue. You never know.', 'Ich verbeuge mich vor der Statue. Man weiss ja nie.'], ['Nothing happens. You are already turning away when the statue, very slowly, bows back.', 'Nichts passiert. Du willst schon weitergehen, da verbeugt sich die Statue. Ganz langsam.']],
    [['I put on the guard’s coat and start giving orders.', 'Ich ziehe den Mantel des Wächters an und gebe Befehle.'], ['“About time!” barks a sergeant and presses a lantern into your hand. “Go and check the yard. Something is moving back there.”', '«Na endlich!», bellt ein Feldwebel und drückt dir eine Laterne in die Hand. «Sieh im Hof nach. Da hinten bewegt sich was.»']],
  ];
  const mine = $('#mine'), answer = $('#answer'), typing = $('#typing'), rest = (ms) => new Promise((ok) => { setTimeout(ok, ms); }); let at = calm ? 2 : 0, run = 0;
  const show = () => { mine.textContent = say(IDEAS[at][0]); answer.textContent = say(IDEAS[at][1]); typing.textContent = ''; table.classList.add('sent'); };
  const tell = async () => {
    const me = run += 1; if (calm) return show();
    const [idea, reply] = IDEAS[at].map(say); table.classList.remove('sent'); answer.textContent = ''; typing.textContent = ''; await rest(350);
    for (let i = 1; i <= idea.length; i++) { if (me !== run) return; typing.textContent = idea.slice(0, i); await rest(38); }
    await rest(450); if (me !== run) return; mine.textContent = idea; typing.textContent = ''; table.classList.add('sent'); await rest(900); if (me !== run) return;
    answer.replaceChildren(...reply.split(' ').flatMap((w, i) => { const b = document.createElement('span'); b.textContent = w; b.style.animationDelay = `${i * 70}ms`; return [b, ' ']; }));
    await rest(reply.split(' ').length * 70 + 4200); if (me !== run || at === IDEAS.length - 1) return; at += 1; tell();
  };
  $('#another').addEventListener('click', () => { at = (at + 1) % IDEAS.length; tell(); });
  document.addEventListener('lang', () => { if (run || calm) { run += 1; show(); } });
  if (calm) show(); else new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); tell(); } }, { threshold: .4 }).observe(table);
}

// ---- one door, five tales
const mood = $('.mood');
if (mood) {
  const OPEN = {
    heroic: ['The door flies open. “They have taken the bridge!” Every head turns, and every head turns to you.', 'Die Tür fliegt auf. «Sie haben die Brücke!» Es wird still, und alle schauen dich an.'],
    grim: ['The door opens. Nobody looks up. Whoever still comes at this hour has nothing good to say.', 'Die Tür geht auf. Keiner blickt hoch. Wer um diese Zeit noch kommt, bringt nichts Gutes.'],
    comic: ['The door rattles, sticks and rattles again. “Pull,” sighs the innkeeper. “It says pull.”', 'Die Tür ruckelt, klemmt und ruckelt wieder. «Ziehen», seufzt die Wirtin. «Da steht doch Ziehen.»'],
    cosy: ['The door opens, and the cold brings the smell of snow. Somebody is already moving over to make room for you.', 'Die Tür geht auf, und mit der Kälte kommt der Duft von Schnee. Jemand rückt schon zur Seite und macht dir Platz.'],
    strange: ['The door opens. There is nobody there. Only wet footprints, leading in.', 'Die Tür geht auf, aber da ist niemand. Nur nasse Fussspuren, und sie führen herein.'],
  };
  const line = $('#opening'), set = () => { line.textContent = say(OPEN[mood.dataset.mood]); };
  $$('.moods button').forEach((b) => b.addEventListener('click', () => {
    mood.dataset.mood = b.value; $$('.moods button').forEach((q) => q.setAttribute('aria-pressed', String(q === b))); set();
    if (!calm) line.animate([{ opacity: 0, transform: 'translateY(14px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }));
  document.addEventListener('lang', set); set();
}

// ---- the narrator by the fire
const hear = $('#hear');
if (hear) {
  const FILE = ['play/voice/en/09yztcqkqu4.mp3', 'play/voice/de/1kb41qmq1qt.mp3'], voice = new Audio(), tune = new Audio(); voice.preload = tune.preload = 'none'; tune.loop = true;
  const stop = () => { voice.pause(); tune.pause(); hear.setAttribute('aria-pressed', 'false'); };
  voice.addEventListener('ended', () => setTimeout(stop, 1800)); voice.addEventListener('error', stop);
  hear.addEventListener('click', () => {
    if (hear.getAttribute('aria-pressed') === 'true') return stop();
    hear.setAttribute('aria-pressed', 'true'); voice.src = say(FILE); tune.src = 'play/sound/camp-1.mp3'; tune.volume = .22; voice.play().catch(stop); tune.play().catch(() => {});
  });
  document.addEventListener('lang', stop); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}

// ---- the full game lights up line by line
$$('.steps li').forEach((li) => new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { li.classList.add('shown'); ob.disconnect(); } }, { rootMargin: '0px 0px -22% 0px' }).observe(li));

// ---- cards lean towards the mouse
if (!calm && matchMedia('(hover:hover)').matches) $$('.lean').forEach((c) => {
  c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--rx', `${((.5 - y) * 7).toFixed(2)}deg`); c.style.setProperty('--ry', `${((x - .5) * 9).toFixed(2)}deg`); c.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); c.style.setProperty('--my', `${(y * 100).toFixed(1)}%`); });
  c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
});
}
