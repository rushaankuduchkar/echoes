import { ROOMS, TONES, VOLUME } from './scenes.js';
import * as sfx from './audio.js';
import { createWorld } from './world.js';

const $ = s => document.querySelector(s);
const top_ = $('#top'), dock = $('#dock'), live = $('#live'), veil = $('#veil');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// If WebGL isn't available the conversation still runs, on plain colour.
let world, flat = false;
try { world = createWorld($('#stage')); }
catch (e) {
  console.warn('3D unavailable', e); flat = true;
  const nil = () => Promise.resolve(); world = new Proxy({}, { get: (_, k) =>
    k === 'moodOf' ? () => 0 : k === 'headX' || k === 'gap' ? () => 0 : k === 'pick' ? () => ({}) : k === 'still' ? () => null :
    k === 'wave' ? (t, l, hit) => { setTimeout(() => ROOMS[S.room]?.people.forEach(hit), 500); } : nil });
}

// ---- memory (this browser only) ---------------------------------------------
const KEY = 'echoes.visits';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const store = v => { try { localStorage.setItem(KEY, JSON.stringify(v.slice(-60))); } catch {} };
let visits = load();

// ---- small helpers ------------------------------------------------------------
const LEFT = Symbol('left');
let run = 0, S = {};
const go = async p => { const r = run; const v = await p; if (r !== run) throw LEFT; return v; };
const wait = ms => go(new Promise(r => setTimeout(r, ms)));
const scene = fn => async (...a) => { run++; try { await fn(...a); } catch (e) { if (e !== LEFT) throw e; } };
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const btn = (cls, text, fn) => { const b = el('button', cls, text); b.type = 'button'; if (fn) b.onclick = fn; return b; };
const put = (box, ...kids) => { box.classList.remove('out'); box.replaceChildren(...kids); measure(); };
const fade = async box => { box.classList.add('out'); await wait(calm ? 0 : 320); box.replaceChildren(); measure(); };
const tell = t => { live.textContent = t; };
const room = name => { document.body.dataset.room = name; $('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--room').trim(); };

// Keep the figures in whatever space the words leave free.
function measure() {
  const t = top_.childElementCount ? top_.getBoundingClientRect().bottom : 60;
  const b = dock.childElementCount ? innerHeight - dock.getBoundingClientRect().top : 20;
  const wide = innerWidth > 760;
  const inHall = document.body.dataset.room === 'hall';
  world.inset(t * (wide && !inHall ? .95 : 1), b * (wide && !inHall ? .55 : 1), wide && S.away ? innerWidth * .13 : 0);
}
new ResizeObserver(measure).observe(top_); new ResizeObserver(measure).observe(dock);

// ---- hall -----------------------------------------------------------------------
const typeOf = tones => { const c = {}; tones.forEach(t => c[t] = (c[t] || 0) + 1); return Object.keys(c).find(k => c[k] >= 2) || null; };

const hall = scene(async () => {
  sfx.micOff(); sfx.stopBack(); S = {};
  const swap = document.body.dataset.room !== 'hall';
  if (swap) { put(top_); put(dock); veil.classList.add('on'); await wait(500); }
  room('hall'); sfx.room('hall');
  const last = visits.at(-1), shape = last && (typeOf(last.tones) || last.tones.at(-1));
  world.hall(shape); world.heat(null);
  $('#leave').hidden = true; $('#notes').hidden = !visits.length;

  const head = el('div'); head.append(el('h1', '', 'Hear how the world experiences you.'),
    el('p', 'lede', flat ? 'Walk into a hard conversation, say what you’d really say, then hear it from the other person’s seat. This browser can’t show the 3D rooms, but everything else works.' : last ? `Last time you came across as ${TONES[shape].name.toLowerCase()}, so that’s how you’re standing here. Pick a room and see if it changes.`
      : 'That’s you in the middle. Walk into a hard conversation, say what you’d really say, then hear it from the other person’s seat.'));
  const list = el('div', 'rooms');
  for (const [k, R] of Object.entries(ROOMS)) {
    const b = btn('', null, () => enter(k)); b.append(el('b', '', R.title), el('span', '', R.who));
    b.onpointerenter = b.onfocus = () => world.heat(k); b.onpointerleave = b.onblur = () => world.heat(null);
    list.append(b);
  }
  put(top_, head); put(dock, list);
  veil.classList.remove('on');
});

const enter = scene(async k => {
  sfx.start(); sfx.door();
  const R = ROOMS[k];
  if (history.state?.room !== k) history.pushState({ room: k }, '');
  $('#notes').hidden = true; $('#leave').hidden = false;
  top_.classList.add('out'); dock.classList.add('out'); world.heat(k);
  await go(world.enter(k));
  room(k); veil.classList.add('now', 'on'); world.room(k, R.people); veil.offsetWidth; veil.classList.remove('now');
  sfx.room(k); S = { room: k, replies: [] };
  const head = el('div'); head.append(el('h2', '', R.title), el('p', 'lede', R.brief));
  const start = btn('solid flip', 'Take your seat', () => play(k));
  const m = el('div', 'mid'); m.append(start);
  put(top_, head); put(dock, m); veil.classList.remove('on'); start.focus({ preventScroll: true });
});

// ---- the conversation ------------------------------------------------------------
function speechBox(who) {
  const box = el('div', 'speech'), said = el('span'), rest = el('span', 'rest');
  box.setAttribute('aria-hidden', 'true'); box.append(el('span', 'who', who), said, rest);
  put(top_, box);
  if (innerWidth > 760) { // stand the words over whoever is saying them
    const w = box.offsetWidth, pad = top_.getBoundingClientRect().left;
    box.style.left = Math.max(0, Math.min(top_.clientWidth - w, world.headX(who) - pad - w / 2)) + 'px';
  }
  return { said, rest };
}
// Speaks one line. `cut()` stops them mid-sentence.
function speak(line) {
  const { said, rest } = speechBox(line.who), text = line.text; tell(`${line.who}: ${text}`);
  let i = 0, syl = 0, timer, done; const r = run;
  const finished = new Promise(res => done = res);
  const step = () => {
    if (r !== run) return;
    i++; said.textContent = text.slice(0, i); rest.textContent = text.slice(i);
    if (/[aeiou]/i.test(text[i - 1]) && !/[aeiou]/i.test(text[i - 2] || '')) { sfx.syllable(line.who, syl++); world.say(line.who, 1); }
    if (i >= text.length) return done(true);
    timer = setTimeout(step, /[.?!]/.test(text[i - 1]) ? 380 : text[i - 1] === ',' ? 190 : 37);
  };
  step();
  return { finished, cut() { if (i >= text.length) return false; clearTimeout(timer); const n = text.slice(0, i).replace(/[\s,.]*$/, ''); said.textContent = n + '—'; rest.textContent = ''; done(false); return true; } };
}

const play = scene(async (k, from = 0, only = false) => {
  const R = ROOMS[k];
  put(dock); put(top_);
  R.people.forEach(p => world.mood(p, 0));
  if (only) for (let i = 0; i < from; i++) react(S.replies[i]);
  await go(world.seat('you', 1900));
  for (let i = from; i < (only ? from + 1 : R.beats.length); i++) {
    S.replies[i] = await turn(R, i);
    await wait(900); await fade(top_);
  }
  await echoes(R, only ? [from] : R.beats.map((_, i) => i));
  if (only) S.again = from;
  after(k);
});

function react(r) {
  const d = { open: .6, sharp: -.7, big: -.6, gone: -.45 }[r.tone] - (r.level === 2 && r.tone !== 'open' ? .2 : 0) - (r.cutIn ? .2 : 0);
  ROOMS[S.room].people.forEach(p => world.mood(p, world.moodOf(p) + d * (p === r.seat ? 1 : .5)));
}

async function turn(R, i) {
  const beat = R.beats[i], prev = S.replies[i - 1];
  const lines = beat.lines || beat.after[prev.tone === 'open' ? 'open' : 'hurt'];
  for (const l of lines.slice(0, -1)) { await go(speak(l).finished); await wait(750); }
  const lastLine = lines.at(-1), talk = speak(lastLine);
  let ended = 0; talk.finished.then(ok => { if (ok) ended = performance.now(); });
  // Your replies turn up while they're still talking. Taking one early cuts them off.
  await wait(700);
  let cutIn = false, pause = null, pick;
  do {
    pick = await go(choose(beat));
    if (pause === null) { cutIn = talk.cut(); pause = cutIn ? 0 : (performance.now() - ended) / 1000; }
    if (pick.silent) break;
    const how = await go(deliver(pick.text));
    if (how) { Object.assign(pick, how); break; }
  } while (true);
  world.say(null, 0);
  const r = { tone: pick.tone, text: pick.text || null, seat: pick.seat, echo: pick.echo, level: pick.level ?? 0, audio: pick.audio || null, cutIn, pause, spoke: lastLine.who };
  put(dock);
  if (r.text) {
    put(top_); sfx.you(r.tone, r.level); tell(`You: ${r.text}`);
    await go(new Promise(res => { let n = R.people.length; world.wave(r.tone, r.level, () => { sfx.land(r.tone); if (!--n) res(); }); }));
  } else await wait(2200);
  react(r);
  await wait(1300);
  return r;
}

const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function choose(beat) {
  beat.order ||= shuffle(beat.replies);
  return new Promise(res => {
    const box = el('div'), list = el('div', 'replies'), m = el('div', 'mid');
    beat.order.forEach(o => list.append(btn('', o.text, () => { sfx.tick(1); res({ ...o }); })));
    m.append(btn('link', 'Say nothing', () => { sfx.tick(0); res({ ...beat.silence, silent: true }); }));
    box.append(list, m); put(dock, box);
  });
}

// Hold to speak. Resolves {level, audio}, or null to go back.
function deliver(text) {
  return new Promise(res => {
    const box = el('div', 'deliver'), mine = el('p', 'mine', text), hold = btn('hold', 'Hold'), hint = el('p', 'hint'), m = el('div', 'mid');
    const word = ['Quietly', 'At a normal volume', 'Loudly'];
    const rest = () => { hint.textContent = S.mic ? 'Hold, say it out loud, let go' : 'Hold to say it. Longer is louder.'; };
    let t0 = 0, v = 0, on = false, raf, handled = 0; const r = run;
    const level = () => S.mic ? (v < .16 ? 0 : v < .5 ? 1 : 2) : (v < .34 ? 0 : v < .74 ? 1 : 2);
    const paint = () => { mine.style.setProperty('--v', v); hold.style.setProperty('--v', v); };
    const tick = () => { if (!on || r !== run) return; v = S.mic ? sfx.micLevel() : Math.min(1, (performance.now() - t0) / 2100); hint.textContent = word[level()]; paint(); raf = requestAnimationFrame(tick); };
    const down = () => { if (on) return; on = true; t0 = performance.now(); v = 0; if (S.mic) sfx.recStart(); hold.textContent = 'Let go'; tick(); };
    const up = async () => {
      if (!on) return; on = false; handled = performance.now(); cancelAnimationFrame(raf);
      const l = level(), held = performance.now() - t0;
      if (S.mic) {
        const audio = await sfx.recStop();
        if (held < 450) { hold.textContent = 'Hold'; v = 0; paint(); hint.textContent = 'Too short. Keep holding while you say it.'; return; }
        return res({ level: l, audio });
      }
      res({ level: l });
    };
    const abort = () => { if (!on) return; on = false; cancelAnimationFrame(raf); if (S.mic) sfx.recStop(); v = 0; paint(); hold.textContent = 'Hold'; rest(); };
    hold.onpointerdown = e => { if (e.button) return; hold.setPointerCapture(e.pointerId); down(); };
    hold.onpointerup = up; hold.onpointercancel = abort; hold.oncontextmenu = e => e.preventDefault();
    hold.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) down(); } };
    hold.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } };
    hold.onblur = abort;
    // Screen readers send a bare click with nothing to hold.
    hold.onclick = e => { if (e.detail === 0 && !on && performance.now() - handled > 500 && !S.mic) res({ level: 1 }); };
    m.append(btn('link', 'Pick another line', () => { sfx.tick(0); res(null); }));
    if (sfx.canRecord()) {
      const mic = btn('link', S.mic ? 'Voice off' : 'Use my voice', async () => {
        if (S.mic) { sfx.micOff(); S.mic = false; mic.textContent = 'Use my voice'; return rest(); }
        hint.textContent = 'Allow the microphone. Your voice stays on this device.';
        try { await sfx.micOn(); if (r !== run) return sfx.micOff(); S.mic = true; mic.textContent = 'Voice off'; rest(); }
        catch { hint.textContent = 'The microphone is blocked. Hold still works without it.'; }
      });
      m.append(mic);
    }
    rest(); box.append(mine, hold, hint, m); put(dock, box); hold.focus({ preventScroll: true });
  });
}

// ---- their seat --------------------------------------------------------------------
function aside(r) {
  if (r.cutIn) return r.seat === r.spoke ? 'And I hadn’t finished talking.' : `And ${r.spoke} hadn’t finished talking.`;
  if (r.text && r.level !== 1) return VOLUME[r.tone][r.level ? 'loud' : 'quiet'];
  if (r.text && r.pause < 1.2 && r.tone !== 'open') return 'You answered so fast I don’t think you’d heard me.';
  return null;
}
async function echoes(R, which) {
  S.away = true;
  for (const n of which) {
    const r = S.replies[n];
    world.neutral(); sfx.tick(0);
    await go(world.seat(r.seat, 2100));
    const box = el('div'); box.append(el('span', 'seatline', which.length > 1 && n === which[0] ? `You’re in ${r.seat}’s seat now. That’s you.` : `${r.seat}’s seat`));
    put(top_, box); await wait(n === which[0] ? 1500 : 700);
    box.append(el('p', `heard ${r.tone} ${r.text ? 'l' + r.level : ''}`, r.text || 'You said nothing.')); measure();
    world.showYou(r.tone, r.level);
    if (r.audio) sfx.playBack(r.audio, r.tone); else if (r.text) sfx.you(r.tone, r.level, 1);
    await wait(r.audio ? Math.min(6000, Math.max(1900, r.audio.duration * 1000 + 300)) : 1900);
    sfx.land(r.tone);
    await go(new Promise(res => {
      const t = el('div', 'thought'), extra = aside(r);
      t.append(el('b', '', `What ${r.seat} didn’t say`), el('p', '', r.echo)); if (extra) t.append(el('p', 'also', extra));
      const next = btn('solid', n === which.at(-1) ? 'See all three' : 'Next moment', res);
      t.append(next); put(dock, t); tell(`What ${r.seat} didn’t say: ${r.echo} ${extra || ''}`); next.focus({ preventScroll: true });
    }));
    sfx.stopBack(); await Promise.all([fade(top_), fade(dock)]);
  }
  S.away = false;
}

// ---- afterwards -----------------------------------------------------------------------
function facts() {
  const said = S.replies.filter(r => r.text), waits = S.replies.filter(r => !r.cutIn).map(r => r.pause), cuts = S.replies.filter(r => r.cutIn).length, out = [];
  if (waits.length) { const s = waits.reduce((a, b) => a + b, 0) / waits.length; out.push(`You took ${s < 10 ? s.toFixed(1) : Math.round(s)} seconds to answer, on average.`); }
  if (cuts) out.push(cuts === 1 ? 'You cut someone off once.' : `You cut someone off ${cuts} times.`);
  if (!said.length) out.push('You never spoke.');
  else if (said.every(r => r.level === 2)) out.push('You were loud every time.');
  return out.join(' ');
}
const after = scene(async k => {
  sfx.micOff(); S.mic = false;
  const tones = S.replies.map(r => r.tone), main = typeOf(tones), all = new Set(tones).size === 1;
  S.visit ||= { room: k, at: Date.now(), first: tones, note: '' };
  Object.assign(S.visit, { tones }); if (!visits.includes(S.visit)) visits.push(S.visit); store(visits);
  world.trio(tones, S.replies.map(r => r.level), 0);

  const head = el('div', 'wide');
  head.append(el('h2', '', main ? `${all ? 'Every time' : 'Mostly'}, you came across as ${TONES[main].name.toLowerCase()}.` : 'Three answers, three different people.'),
    el('p', 'lede', `${main ? TONES[main].line + ' ' : ''}${facts()}`));
  const three = el('div', 'three'); three.style.maxWidth = Math.max(330, world.gap() * 3) + 'px';
  S.replies.forEach((r, i) => {
    const c = el('div'); c.append(el('b', '', TONES[r.tone].name));
    const was = S.visit.first[i]; if (was !== r.tone) c.append(el('em', '', `was ${TONES[was].name.toLowerCase()}`));
    const b = btn('link', 'Try again', () => { store(visits); play(k, i, true); }); b.setAttribute('aria-label', `Go back to moment ${i + 1} and answer differently`);
    c.append(b); three.append(c);
  });
  const keep = el('div', 'keep'), note = el('textarea'); note.value = S.visit.note; note.placeholder = 'One thing to do differently next time'; note.maxLength = 400; note.setAttribute('aria-label', note.placeholder);
  note.oninput = () => { S.visit.note = note.value; store(visits); };
  const row = el('div', 'row'); row.append(btn('solid flip', 'Back to the hall', leave), btn('link', 'Save as a picture', picture));
  keep.append(note, row);
  const box = el('div'); box.append(three, keep); put(top_, head); put(dock, box);
});

async function picture() {
  const w = 1080, h = 1350, c = world.still(w, h); if (!c) return;
  const g = c.getContext('2d'), css = getComputedStyle(document.body), tones = S.visit.tones, main = typeOf(tones);
  await document.fonts.load('750 60px Mona');
  g.fillStyle = css.getPropertyValue('--ink'); g.font = '750 78px Mona'; g.letterSpacing = '-2px';
  const text = main ? `I came across as ${TONES[main].name.toLowerCase()}.` : 'Three answers, three different people.';
  let line = '', y = 140; for (const word of text.split(' ')) { if (g.measureText(line + word).width > w - 144) { g.fillText(line, 72, y); y += 82; line = ''; } line += word + ' '; } g.fillText(line, 72, y);
  g.letterSpacing = '0px'; g.font = '650 34px Mona'; g.fillText(ROOMS[S.visit.room].title, 72, h - 118);
  g.font = '500 30px Mona'; g.fillText('Echoes. by rush', 72, h - 74);
  c.toBlob(async b => {
    const f = new File([b], 'echoes.png', { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } }
    const a = el('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, 'image/png');
}

// ---- chrome ----------------------------------------------------------------------------
function leave() { if (history.state?.room) history.back(); else hall(); }
addEventListener('popstate', () => hall());
$('#home').onclick = $('#leave').onclick = () => { if (document.body.dataset.room !== 'hall' || history.state?.room) leave(); };

let quiet = false; try { quiet = localStorage.getItem('echoes.quiet') === '1'; } catch {}
const sound = $('#sound'), showSound = () => { sound.textContent = quiet ? 'Sound off' : 'Sound on'; sound.setAttribute('aria-pressed', !quiet); sfx.setMuted(quiet); };
sound.onclick = () => { sfx.start(); quiet = !quiet; showSound(); try { localStorage.setItem('echoes.quiet', quiet ? '1' : '0'); } catch {} }; showSound();
addEventListener('pointerdown', () => { const first = !S.woke; sfx.start(); if (first && document.body.dataset.room === 'hall' && !S.room) { S.woke = 1; sfx.room('hall'); } }, { passive: true });

const stage = $('#stage');
addEventListener('pointermove', e => world.point(e.clientX, e.clientY), { passive: true });
stage.addEventListener('pointermove', e => { if (document.body.dataset.room !== 'hall') return; const h = world.pick(e.clientX, e.clientY); world.heat(h.door || null); stage.style.cursor = h.door ? 'pointer' : ''; });
stage.addEventListener('click', e => { if (document.body.dataset.room !== 'hall' || dock.classList.contains('out')) return; const h = world.pick(e.clientX, e.clientY); if (h.door) enter(h.door); else if (h.floor) { world.ripple(); sfx.you('open', 0, 1); } });

const book = $('#book');
$('#notes').onclick = () => {
  const list = $('#bookList'); list.replaceChildren(...[...visits].reverse().map(v => {
    const li = el('li'), c = { red: '#c8301e', amber: '#f0a818', blue: '#1d3fc0' }[v.room]; li.style.setProperty('--c', c);
    li.append(el('b', '', ROOMS[v.room].title), el('div', 'small', `${new Date(v.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}. ${v.tones.map(t => TONES[t].name).join(', ')}.`));
    if (v.note) li.append(el('p', '', v.note)); return li;
  })); book.showModal();
};
$('#bookClose').onclick = () => book.close();
$('#bookClear').onclick = () => { if (confirm('Delete every note and past visit? This can’t be undone.')) { visits = []; store(visits); book.close(); hall(); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) sfx.setMuted(true); else sfx.setMuted(quiet); });

if (history.state?.room) history.replaceState(null, '');
document.fonts?.ready.then(measure);
hall();
