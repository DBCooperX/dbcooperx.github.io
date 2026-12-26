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

// ---- the film: plays without sound while it can be seen; upright on a phone. Without this script it has the browser's own buttons.
{
  const film = $('#play20'), sound = $('#film-sound'), stop = $('#film-stop');
  const tall = matchMedia('(max-width:700px) and (orientation:portrait)').matches;
  if (tall) { film.poster = film.dataset.poster; film.src = film.dataset.tall; film.width = 720; film.height = 1280; }
  let halted = calm || !!navigator.connection?.saveData;
  const flip = (button, on) => { const [a, b] = button.children; a.hidden = on; b.hidden = !on; };
  const play = () => film.play().catch(() => {});
  const show = () => { flip(stop, film.paused); flip(sound, !film.muted); };
  film.controls = false; film.loop = true; sound.parentElement.hidden = false; show();
  for (const e of ['play', 'pause', 'volumechange']) film.addEventListener(e, show);
  const toggle = () => { halted = !film.paused; if (halted) film.pause(); else play(); };
  stop.addEventListener('click', toggle); film.addEventListener('click', toggle);
  sound.addEventListener('click', () => { film.muted = !film.muted; if (!film.muted) { film.currentTime = 0; halted = false; play(); } });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) film.pause(); else if (!halted) play(); }, { threshold: .35 }).observe(film);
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
  // Four results for every idea: a 1, too low, high enough, a 20.
  const WAYS = [
    { mod: 3, dc: 12, by: ['for your silver tongue', 'für dein Mundwerk'],
      worst: ['You point at the nose, and your hood slips. Under it sits the crown they are looking for.', 'Du zeigst auf die Nase, und dabei rutscht dir die Kapuze vom Kopf. Darunter sitzt die Krone, die sie suchen.'],
      no: ['“I drew that,” says the guard. It gets very quiet. Then he takes out his pencil. “Hold still.”', '«Das habe ich gezeichnet», sagt der Wächter. Es wird sehr still. Dann zückt er den Stift. «Halt mal still.»'],
      yes: ['He looks at the poster, then at you. “True,” he says. “Yours is much bigger.” The gate opens, and you decide not to be offended.', 'Er schaut auf das Bild, dann auf dich. «Stimmt», sagt er. «Deine ist viel grösser.» Das Tor geht auf, und du beschliesst, nicht beleidigt zu sein.'],
      best: ['“An insult,” he agrees, and hands you a piece of charcoal. A few strokes later the whole town is hunting the mayor, and you stroll out through the gate.', '«Eine Frechheit», findet er auch und drückt dir ein Stück Kohle in die Hand. Ein paar Striche später sucht die ganze Stadt den Bürgermeister, und du spazierst durchs offene Tor.'] },
    { mod: 2, dc: 13, by: ['for your head for business', 'für dein Verhandlungsgeschick'],
      worst: ['“Done!” he shouts, so loudly that lanterns light up all along the wall. Now eleven guards want their share.', '«Abgemacht!», ruft er, so laut, dass auf der ganzen Mauer die Laternen angehen. Jetzt wollen elf Wächter ihren Anteil.'],
      no: ['“Half?” he asks. “If I hand you in, I get all of it.” So he can do sums.', '«Die Hälfte?», fragt er. «Wenn ich dich abgebe, bekomme ich alles.» Rechnen kann er also.'],
      yes: ['He does the sum on his fingers and unlocks the gate. “You were never here,” he says. “And by morning, neither was I.”', 'Er rechnet an den Fingern nach und sperrt das Tor auf. «Du warst nie hier», sagt er. «Und ich bin morgen früh auch weg.»'],
      best: ['“Half?” He hangs his helmet on a nail. “I know where the judge keeps the rest.” And just like that, there are two of you.', '«Die Hälfte?» Er hängt seinen Helm an den Nagel. «Ich weiss, wo der Richter den Rest versteckt.» Und schon seid ihr zu zweit.'] },
    { mod: 4, dc: 15, by: ['for your quick feet', 'für deine flinken Füsse'],
      worst: ['You make it over the wall. The wrong wall. You are standing in the prison yard.', 'Du schaffst es über die Mauer. Leider ist es die falsche. Du stehst im Gefängnishof.'],
      no: ['Halfway up, you are stuck. Below, the guard sits down on a barrel and unwraps his supper. “I am on duty until six.”', 'Auf halber Höhe geht es weder vor noch zurück. Unten setzt sich der Wächter auf ein Fass und packt sein Abendbrot aus. «Ich habe bis sechs Dienst.»'],
      yes: ['Wet stone, a torn sleeve, and you are over. Behind you, the guard adds a line to the poster: “Can climb.”', 'Die Mauer ist nass, dein Ärmel reisst, aber du bist drüben. Hinter dir ergänzt der Wächter den Steckbrief: «Kann klettern.»'],
      best: ['Three steps, one leap, and you land in a saddle on the far side. The horse belongs to the captain. It seems pleased.', 'Drei Schritte, ein Sprung, und du landest auf der anderen Seite im Sattel. Das Pferd gehört dem Hauptmann. Es scheint sich zu freuen.'] },
  ];
  // What becomes of the roll, on day 1, 4 and 9: when it went well, and when it did not.
  const AFTER = [
    { yes: [['You complained about your wanted poster, and the guard let you go.', 'Du hast dich über deinen Steckbrief beschwert, und der Wächter hat dich laufen lassen.'], ['A letter reaches you at the inn: a new portrait, with a better nose. The guard has taken up drawing. He is knocking at the window to hear what you think.', 'Im Gasthaus bekommst du Post: ein neues Porträt, diesmal mit der richtigen Nase. Der Wächter zeichnet jetzt selbst. Er klopft schon ans Fenster und will wissen, wie du es findest.'], ['Your portrait now hangs in the great hall of the castle. A pity, because tonight you meant to break in there unrecognised.', 'Dein Porträt hängt jetzt im grossen Saal des Schlosses. Dumm nur, dass du dort heute Nacht unerkannt einbrechen wolltest.']],
      no: [['You complained about your wanted poster. The guard took it personally.', 'Du hast dich über deinen Steckbrief beschwert. Der Wächter hat es persönlich genommen.'], ['Somebody sends you the new poster. The nose is right now, the reward has doubled, and there is a knock at the window.', 'Jemand schickt dir den neuen Steckbrief. Die Nase stimmt jetzt, die Belohnung ist doppelt so hoch, und es klopft am Fenster.'], ['At the castle gate, every guest is held up against the drawing. You know the man with the lantern.', 'Am Schlosstor wird jeder Gast mit der Zeichnung verglichen. Den Mann mit der Laterne kennst du.']] },
    { yes: [['You offered the guard half the reward on your own head, and he shook on it.', 'Du hast dem Wächter die halbe Belohnung für deinen eigenen Kopf angeboten, und er hat eingeschlagen.'], ['He writes that the money is already gone. But he has an idea, and he is knocking at the window with it.', 'Er schreibt dir, dass das Geld schon weg ist. Er hätte da aber eine Idee, und mit der klopft er gerade ans Fenster.'], ['The idea is a castle full of rich guests. He walks in at the front, as a count. You carry his bags.', 'Die Idee ist ein Schloss voller reicher Gäste. Er geht vorne hinein, als Graf. Du trägst sein Gepäck.']],
      no: [['You offered the guard half the reward on your own head. It was a poor deal.', 'Du hast dem Wächter die halbe Belohnung für deinen eigenen Kopf angeboten. Es war kein gutes Geschäft.'], ['He writes that he was never paid the reward. Now he is knocking at the window, and he wants it from you.', 'Er schreibt dir, dass man ihm die Belohnung nie bezahlt hat. Jetzt klopft er ans Fenster und will sie von dir.'], ['The man who owes him the money is giving a feast at this castle. For one night, the two of you are on the same side.', 'Der Mann, der ihm das Geld schuldet, gibt in diesem Schloss ein Fest. Für eine Nacht steht ihr auf derselben Seite.']] },
    { yes: [['You escaped over the wall, and now your poster says “Can climb.”', 'Du bist über die Mauer entkommen, und auf deinem Steckbrief steht jetzt «Kann klettern».'], ['A letter with no name on it: somebody is looking for people who can climb. That somebody is knocking at the window. You are upstairs.', 'Ein Brief ohne Absender: Jemand sucht Leute, die klettern können. Dieser Jemand klopft gerade ans Fenster. Im ersten Stock.'], ['The castle wall is twice as high. At the top sits the guard, letting down a rope for you. He has been practising.', 'Die Schlossmauer ist doppelt so hoch. Oben sitzt der Wächter und lässt dir ein Seil herunter. Er hat geübt.']],
      no: [['You tried to escape over the wall. It went wrong, and the guard saw all of it.', 'Du wolltest über die Mauer flüchten. Es ging schief, und der Wächter hat alles gesehen.'], ['He writes that he is still laughing. Now he is knocking at the window. He has a ladder with him, and he needs your help.', 'Er schreibt dir, dass er immer noch darüber lacht. Jetzt klopft er ans Fenster. Er hat eine Leiter dabei und braucht deine Hilfe.'], ['The ladder is for the castle. He holds it, you climb, and he has brought his supper again.', 'Die Leiter ist für das Schloss. Er hält sie, du kletterst, und sein Abendbrot hat er auch wieder dabei.']] },
  ];
  const told = $('#told'), sum = $('#sum'), how = $('#how'), ways = $$('.ways button'), first = [told.innerHTML, sum.innerHTML]; let last = null, way = 1, busy = false, typing = 0;
  const write = (text) => { clearInterval(typing); told.setAttribute('aria-label', text); if (calm) { told.textContent = text; return; } let i = 0; told.textContent = ''; typing = setInterval(() => { i += 1; told.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typing); }, 24); };
  const RESULT = { worst: ['A 1. Oh no.', 'Eine 1. Oje.'], no: ['Not quite', 'Knapp daneben'], miss: ['That went wrong', 'Das ging schief'], yes: ['It works', 'Geschafft'], best: ['A 20!', 'Eine 20!'] };
  const score = () => {
    const { no, w, kind } = last, all = no + w.mod;
    sum.textContent = say(RESULT[kind === 'no' && w.dc - all > 3 ? 'miss' : kind]);
    how.textContent = say(kind === 'worst' ? ['It does not get worse than this. Tap the die to try again.', 'Schlimmer geht es nicht. Tipp auf den Würfel und versuch es noch einmal.']
      : kind === 'best' ? ['It does not get better than this.', 'Besser geht es nicht.']
      : [`You rolled ${no}, plus ${w.mod} ${w.by[0]}. ${last.good ? `${w.dc} would have been enough.` : `You needed ${w.dc}. Tap the die to try again.`}`, `${no} gewürfelt, plus ${w.mod} ${w.by[1]}. ${last.good ? `${w.dc} hätten gereicht.` : `${w.dc} hättest du gebraucht. Tipp auf den Würfel und versuch es noch einmal.`}`]);
  };
  const kept = $('#kept'), keep = () => {
    paint(performance.now()); const g = kept.getContext('2d'), k = Math.min(kept.width / die.width, kept.height / die.height); g.clearRect(0, 0, kept.width, kept.height);
    g.drawImage(die, (kept.width - die.width * k) / 2, (kept.height - die.height * k) / 2, die.width * k, die.height * k);
  };
  const retell = () => {
    if (!last) return; $('#unmet').hidden = true; $('#met').hidden = false;
    AFTER[way][last.good ? 'yes' : 'no'].forEach((t, i) => { $(`[data-day="${i}"]`).textContent = say(t); });
  };
  const act = async (i) => {
    if (busy) return; busy = true; if (told.getBoundingClientRect().bottom > innerHeight) $('.gatedie').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); clearInterval(typing); ways.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i))); told.textContent = ''; how.textContent = ''; sum.textContent = say(['The die is rolling', 'Der Würfel rollt']);
    const w = WAYS[i], no = await roll(), good = no + w.mod >= w.dc; last = { no, w, good, kind: no === 1 ? 'worst' : no === 20 ? 'best' : good ? 'yes' : 'no' }; way = i; retell(); keep(); score(); sum.className = last.good ? 'good' : 'bad'; write(say(w[last.kind])); busy = false;
  };
  ways.forEach((b, i) => b.addEventListener('click', () => act(i)));
  die.addEventListener('click', () => { const i = ways.findIndex((b) => b.getAttribute('aria-pressed') === 'true'); act(i < 0 ? Math.floor(Math.random() * 3) : i); });
}

// ---- a player's idea is typed, and the Dungeon Master answers it
const table = $('.table');
if (table) {
  const IDEAS = [
    [['I ask the dragon what it is reading.', 'Ich frage den Drachen, was er da liest.'], ['The dragon lowers its book. In four hundred years, nobody has asked. “The last page is missing,” it says. “Bring it to me, and you may keep your legs.”', 'Der Drache lässt sein Buch sinken. Das hat ihn seit vierhundert Jahren niemand gefragt. «Die letzte Seite fehlt», sagt er. «Bring sie mir, dann darfst du deine Beine behalten.»']],
    [['“I object!” I shout, at a wedding I was not invited to.', '«Einspruch!», rufe ich, auf einer Hochzeit, zu der ich nicht eingeladen bin.'], ['The organ stops. Two hundred guests turn round. The bride lifts her veil and silently says one word: “Finally.” Then the groom draws his sword.', 'Die Orgel verstummt. Zweihundert Gäste drehen sich um. Die Braut hebt den Schleier und formt mit den Lippen ein einziges Wort: «Endlich.» Dann zieht der Bräutigam sein Schwert.']],
    [['I knock on the coffin. Three times, politely.', 'Ich klopfe an den Sarg. Dreimal, ganz höflich.'], ['Nothing. The widow sobs, the priest frowns at you. Then something knocks back from inside. Three times, politely.', 'Nichts. Die Witwe schluchzt, der Priester schaut dich streng an. Dann klopft es von innen zurück. Dreimal, ganz höflich.']],
    [['I put on the guard’s coat and start giving orders.', 'Ich ziehe den Mantel des Wächters an und gebe Befehle.'], ['“About time!” barks a sergeant and presses a lantern into your hand. “Go and check the yard. Something is moving back there.”', '«Na endlich!», bellt ein Feldwebel und drückt dir eine Laterne in die Hand. «Sieh im Hof nach. Da hinten bewegt sich was.»']],
  ];
  const mine = $('#mine'), answer = $('#answer'), typing = $('#typing'), rest = (ms) => new Promise((ok) => { setTimeout(ok, ms); }); let at = 0, run = 0;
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
  set();
}

// ---- your own book: a dry line in print, and what the table hears
const room = $('#room');
if (room) {
  const ROOMS = [
    ['The air tastes of wet chalk. Behind the barrels something rattles, stops, and rattles again. It is trying very hard to be quiet. That is difficult with bare ribs.', 'Es riecht nach nassem Kalk. Hinter den Fässern klappert etwas, hält inne und klappert wieder. Da gibt sich jemand grosse Mühe, leise zu sein. Mit blossen Rippen ist das schwer.'],
    ['“We are closed!” shouts the old man, though nobody has knocked. You ask him about the stairs. “Bears?” He beams. Then he stops beaming. “Not any more. Something ate them.”', '«Wir haben geschlossen!», ruft der Alte, obwohl niemand geklopft hat. Du fragst ihn nach der Treppe. «Suppe?» Er strahlt. Dann wird er ernst. «Da unten isst schon lange keiner mehr.»'],
    ['The first plank holds. The second one is thinking about it. On the far side somebody has carved four names into the post, and crossed out three.', 'Das erste Brett hält. Das zweite überlegt noch. Drüben hat jemand vier Namen in den Pfosten geritzt und drei davon wieder durchgestrichen.'],
  ];
  const picks = $$('.page button');
  const read = (at) => {
    picks.forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
    room.replaceChildren(...say(ROOMS[at]).split(' ').flatMap((w, i) => { const b = document.createElement('span'); b.textContent = w; b.style.animationDelay = `${i * 45}ms`; return [b, ' ']; }));
  };
  picks.forEach((b, i) => b.addEventListener('click', () => read(i)));
  read(0);
}

// ---- the narrator by the fire
const hear = $('#hear');
if (hear) {
  const FILE = [ROOT + 'play/voice/en/09yztcqkqu4.mp3', ROOT + 'play/voice/de/1kb41qmq1qt.mp3'], voice = new Audio(), tune = new Audio(); voice.preload = tune.preload = 'none'; tune.loop = true;
  const stop = () => { voice.pause(); tune.pause(); hear.setAttribute('aria-pressed', 'false'); };
  voice.addEventListener('ended', () => setTimeout(stop, 1800)); voice.addEventListener('error', stop);
  hear.addEventListener('click', () => {
    if (hear.getAttribute('aria-pressed') === 'true') return stop();
    hear.setAttribute('aria-pressed', 'true'); voice.src = say(FILE); tune.src = ROOT + 'play/sound/camp-1.mp3'; tune.volume = .22; voice.play().catch(stop); tune.play().catch(() => {});
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}

// ---- the full game lights up line by line
$$('.steps li').forEach((li) => new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { li.classList.add('shown'); ob.disconnect(); } }, { rootMargin: '0px 0px -22% 0px' }).observe(li));

// ---- cards lean towards the mouse
if (!calm && matchMedia('(hover:hover)').matches) $$('.lean').forEach((c) => {
  c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--rx', `${((.5 - y) * 7).toFixed(2)}deg`); c.style.setProperty('--ry', `${((x - .5) * 9).toFixed(2)}deg`); c.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); c.style.setProperty('--my', `${(y * 100).toFixed(1)}%`); });
  c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
});
}
