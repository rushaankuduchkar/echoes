import { PLACES, ROOMS, TONES, VOLUME, ASK } from './scenes.js';
import * as sfx from './audio.js';
import { createWorld } from './world.js';
import { stations } from './about.js';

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
  const W = innerWidth, H = innerHeight, main = $('main'), side = W > H && H <= 540, wide = W > 760;
  const t = top_.childElementCount ? top_.getBoundingClientRect().bottom + main.scrollTop : 60;
  const dh = dock.childElementCount ? dock.offsetHeight : 0, open = ['hall', 'about'].includes(document.body.dataset.room) || document.body.dataset.mode === 'about';
  main.classList.toggle('spill', side ? Math.max(t, dh + 70) > H : t + dh + 24 > H);
  if (side) return world.inset(t * .72, 0, -W * .25);          // phone on its side: words right, room left
  world.inset(t * (wide && !open ? .95 : 1), Math.min(dh + 20, H * .6) * (wide && !open ? .55 : 1), wide && S.away ? W * .13 : wide && W > H * 1.15 && document.body.dataset.mode ? Math.min(W * .15, 260) : 0);
}
new ResizeObserver(measure).observe(top_); new ResizeObserver(measure).observe(dock); addEventListener('resize', () => requestAnimationFrame(measure));

// The four figures as small drawings, for places the 3D ones can't go.
const BODY = 'M12 2.6a3.7 3.7 0 0 1 2.3 6.6c2 .9 2.6 2.4 2.1 4.6-.5 2.2.5 4.6 2.2 7.2H5.4c1.7-2.6 2.7-5 2.2-7.2-.5-2.2.1-3.7 2.1-4.6A3.7 3.7 0 0 1 12 2.6Z';
const STAR = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2 - Math.PI / 2, d = i % 2 ? 4.6 : 11 - (i % 3); return `${(12 + Math.cos(a) * d).toFixed(1)} ${(12 + Math.sin(a) * d).toFixed(1)}`; }).join('L');
const glyph = tone => { const g = el('span', 'glyph'); g.setAttribute('aria-hidden', 'true');
  g.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor">${{ open: `<path d="${BODY}"/>`, sharp: `<path d="M${STAR}Z"/>`, big: `<path transform="matrix(1.75 0 0 1.3 -9 -4.4)" d="${BODY}"/>`, gone: `<path transform="matrix(.72 0 0 .72 3.4 6)" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.2 2" d="${BODY}"/>` }[tone]}</svg>`; return g; };

// ---- hall -----------------------------------------------------------------------
const typeOf = tones => { const c = {}; tones.forEach(t => c[t] = (c[t] || 0) + 1); return Object.keys(c).find(k => c[k] >= 2) || null; };

const hall = scene(async () => {
  sfx.micOff(); sfx.stopBack(); S = {};
  const swap = document.body.dataset.room !== 'hall' || document.body.dataset.mode === 'about'; delete document.body.dataset.mode;
  if (swap) { put(top_); put(dock); veil.classList.add('on'); await wait(500); }
  room('hall'); sfx.room('hall');
  const last = visits.at(-1), shape = last && (typeOf(last.tones) || last.tones.at(-1));
  world.hall(shape); world.heat(null);
  $('#leave').hidden = true; $('#about').hidden = false; $('#notes').hidden = !visits.length;

  const head = el('div'); head.append(el('h1', '', 'Hear how the world experiences you.'),
    el('p', 'lede', flat ? 'Walk into a hard conversation, say what you’d really say, then hear it from the other person’s seat. This browser can’t show the 3D rooms, but everything else works.' : last ? `Last time you came across as ${TONES[shape].name.toLowerCase()}, so that’s how you’re standing here. Pick a room and see if it changes.`
      : 'That’s you in the middle. Walk into a hard conversation, say what you’d really say, then hear it from the other person’s seat.'));
  const list = el('div', 'rooms');
  for (const [k, R] of Object.entries(PLACES)) {
    const b = btn('', null, () => enter(k)); b.append(el('b', '', R.title), el('span', '', R.line));
    b.onpointerenter = b.onfocus = () => world.heat(k); b.onpointerleave = b.onblur = () => world.heat(null);
    list.append(b);
  }
  put(top_, head); put(dock, list);
  veil.classList.remove('on');
});

// Through a door. `direct` skips the choice and goes straight to one conversation.
const enter = scene(async (k, direct) => {
  sfx.start(); sfx.door();
  if (!history.state?.room) history.pushState({ room: k }, '');
  $('#notes').hidden = $('#about').hidden = true; $('#leave').hidden = false;
  top_.classList.add('out'); dock.classList.add('out');
  if (document.body.dataset.mode) { delete document.body.dataset.mode; world.hall(); }
  world.heat(k); await go(world.enter(k));
  room(k); veil.classList.add('now', 'on'); world.room(k); veil.offsetWidth; veil.classList.remove('now');
  sfx.room(k); S = { place: k };
  if (direct) brief(direct); else choices(k);
  veil.classList.remove('on');
});
function choices(k) {
  const P = PLACES[k], head = el('div'), list = el('div', 'pick');
  head.append(el('h2', '', P.title), el('p', 'lede', 'Two conversations happen here. Which one do you want to walk into?'));
  for (const [id, R] of Object.entries(ROOMS)) if (R.place === k) {
    const b = btn('', null, () => { sfx.tick(1); brief(id); }), last = visits.findLast?.(v => v.room === id);
    b.append(el('b', '', R.title), el('span', '', R.who)); if (last) { const g = el('i', 'been'); last.tones.forEach(t => g.append(glyph(t))); g.append(document.createTextNode('last time')); b.append(g); }
    list.append(b);
  }
  put(top_, head); put(dock, list);
}
function brief(id) {
  const R = ROOMS[id]; S = { room: id, place: R.place, replies: [], order: [] };
  world.room(R.place, R.people, R);
  const head = el('div'); head.append(el('h2', '', R.title), el('p', 'lede', R.brief));
  const start = btn('solid flip', 'Take your seat', () => play(id)), m = el('div', 'mid');
  m.append(start, btn('link', 'Pick the other one', () => { world.room(R.place); choices(R.place); }));
  put(top_, head); put(dock, m); start.focus({ preventScroll: true });
}

// ---- the conversation ------------------------------------------------------------
function speechBox(who, text) {
  const box = el('div', 'speech'), said = el('span'), rest = el('span', 'rest', text);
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
  const { said, rest } = speechBox(line.who, line.text), text = line.text; tell(`${line.who}: ${text}`);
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
    pick = await go(choose(beat, ended || pause !== null ? null : talk.finished, lastLine.who));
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
function choose(beat, talking, who) {
  beat.order ||= shuffle(beat.replies);
  return new Promise(res => {
    const box = el('div'), list = el('div', 'replies'), m = el('div', 'mid');
    beat.order.forEach(o => list.append(btn('', o.text, () => { sfx.tick(1); res({ ...o }); })));
    m.append(btn('link', 'Say nothing', () => { sfx.tick(0); res({ ...beat.silence, silent: true }); }));
    if (talking) { const w = el('span', 'still', `${who} is still talking`); m.append(w); talking.then(() => w.remove()); }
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
// You guess before you're told. The distance between the two is the point of the whole thing.
const guess = r => new Promise(res => {
  const box = el('div', 'guess'), row = el('div', 'four');
  box.append(el('p', 'ask', `How do you think you looked to ${r.seat}?`));
  for (const [k, T] of Object.entries(TONES)) { const b = btn('', null, () => { sfx.tick(1); res(k); }); b.append(glyph(k), el('b', '', T.name), el('span', '', T.hint)); row.append(b); }
  box.append(row); put(dock, box); tell(`How do you think you looked to ${r.seat}?`);
});
async function echoes(R, which) {
  S.away = true;
  for (const n of which) {
    const r = S.replies[n];
    world.neutral(); sfx.tick(0);
    await go(world.seat(r.seat, 2100));
    const box = el('div'); box.append(el('span', 'seatline', which.length > 1 && n === which[0] ? `You’re in ${r.seat}’s seat now. That’s you.` : `${r.seat}’s seat`));
    put(top_, box); await wait(n === which[0] ? 1500 : 700);
    box.append(el('p', `heard ${r.tone} ${r.text ? 'l' + r.level : ''}`, r.text || 'You said nothing.')); measure();
    await wait(700); r.guess = await go(guess(r)); put(dock);
    world.showYou(r.tone, r.level);
    if (r.audio) sfx.playBack(r.audio, r.tone); else if (r.text) sfx.you(r.tone, r.level, 1);
    await wait(r.audio ? Math.min(6000, Math.max(1900, r.audio.duration * 1000 + 300)) : 1900);
    sfx.land(r.tone);
    await go(new Promise(res => {
      const t = el('div', 'thought'), extra = aside(r);
      const v = el('div', 'verdict'), right = r.guess === r.tone;
      v.append(glyph(r.tone), el('span', '', right ? `You guessed ${TONES[r.guess].name.toLowerCase()}, and that’s what ${r.seat} saw.` : `You guessed ${TONES[r.guess].name.toLowerCase()}. ${r.seat} saw ${TONES[r.tone].name.toLowerCase()}.`));
      t.append(v, el('b', '', `What ${r.seat} didn’t say`), el('p', '', r.echo)); if (extra) t.append(el('p', 'also', extra));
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
  const asked = said.filter(r => r.text.includes('?')).length; if (asked) out.push(asked === 1 ? 'You asked one question.' : `You asked ${asked} questions.`);
  if (!said.length) out.push('You never spoke.');
  else if (said.every(r => r.level === 2)) out.push('You were loud every time.');
  return out.join(' ');
}
const after = scene(async k => {
  sfx.micOff(); S.mic = false;
  const tones = S.replies.map(r => r.tone), main = typeOf(tones), all = new Set(tones).size === 1;
  S.visit ||= { room: k, at: Date.now(), first: tones, note: '' };
  S.visit.guesses ||= S.replies.map(r => r.guess); Object.assign(S.visit, { tones }); if (!visits.includes(S.visit)) visits.push(S.visit); store(visits);
  world.trio(tones, S.replies.map(r => r.level), 0);

  const hits = S.replies.filter(r => r.guess === r.tone).length, head = el('div', 'wide');
  head.append(el('h2', '', main ? `${all ? 'Every time' : 'Mostly'}, you came across as ${TONES[main].name.toLowerCase()}.` : 'Three answers, three different people.'),
    el('p', 'lede', `${hits === 3 ? 'You read yourself right all three times.' : hits ? `You read yourself right ${hits === 1 ? 'once' : 'twice'} out of three.` : 'You didn’t guess any of the three.'} ${facts()}`));
  const three = el('div', 'three'); three.style.maxWidth = Math.max(330, world.gap() * 3) + 'px';
  S.replies.forEach((r, i) => {
    const c = el('div'); c.append(el('b', '', TONES[r.tone].name));
    const was = S.visit.first[i]; if (was !== r.tone) c.append(el('em', '', `was ${TONES[was].name.toLowerCase()}`));
    const b = btn('link', 'Try again', () => { store(visits); play(k, i, true); }); b.setAttribute('aria-label', `Go back to moment ${i + 1} and answer differently`);
    c.append(b); three.append(c);
  });
  const keep = el('div', 'keep'), note = el('textarea'); note.value = S.visit.note; note.placeholder = 'One thing to try next time'; note.maxLength = 400; note.setAttribute('aria-label', note.placeholder);
  note.oninput = () => { S.visit.note = note.value; store(visits); };
  const row = el('div', 'row'); row.append(btn('solid flip', 'Back to the hall', leave), btn('link', 'Ask someone real', () => askReal(main)), btn('link', 'Save picture', picture));
  keep.append(note, row);
  const box = el('div'); box.append(three, keep); put(top_, head); put(dock, box);
});

// Imagining how you come across has a ceiling. Asking doesn't.
function askReal(main) {
  const t = $('#askText'), go_ = $('#askSend'), can = !!navigator.share;
  t.value = ASK[main || 'open']; go_.textContent = can ? 'Send it' : 'Copy it'; $('#askSaid').textContent = '';
  go_.onclick = async () => {
    try { if (can) await navigator.share({ text: t.value }); else { await navigator.clipboard.writeText(t.value); $('#askSaid').textContent = 'Copied. Now paste it to them.'; } }
    catch (e) { if (e.name !== 'AbortError') { t.select(); $('#askSaid').textContent = 'Couldn’t copy. The message is selected, so copy it by hand.'; } }
  };
  $('#askBox').showModal();
}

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

// ---- about ------------------------------------------------------------------------------
const about = scene(async (n = 0) => {
  sfx.start(); if (!history.state?.room) history.pushState({ room: 'about' }, '');
  document.body.dataset.mode = 'about'; $('#leave').hidden = false; $('#about').hidden = $('#notes').hidden = true;
  const list = stations({ el, btn, world, sfx, glyph, tell, wait, go, measure, enter: id => enter(ROOMS[id].place, id) }), st = list[n];
  top_.classList.add('out'); dock.classList.add('out'); await wait(calm || !dock.childElementCount ? 0 : 260);
  world.about(st.stage);
  const head = el('div', 'station'); head.append(el('h2', '', st.title), el('p', 'lede', st.text));
  const box = el('div', 'demo'), body = el('div', 'body'), nav = el('div', 'steps'), dots = el('span', 'dots');
  list.forEach((s, i) => { const d = btn('', null, () => about(i)); d.setAttribute('aria-label', `${i + 1}. ${s.title}`); if (i === n) d.setAttribute('aria-current', 'step'); dots.append(d); });
  nav.append(n ? btn('link', 'Back', () => about(n - 1)) : el('span'), dots, n < list.length - 1 ? btn('solid flip', 'Next', () => about(n + 1)) : btn('solid flip', 'Pick a room', () => leave()));
  new MutationObserver(() => head.classList.toggle('done', !!body.querySelector('.out-text.on'))).observe(body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  st.play(body); box.append(body, nav); put(top_, head); put(dock, box); $('main').scrollTop = 0; tell(`${st.title} ${st.text}`);
});
$('#about').onclick = () => about(0);

// ---- chrome ----------------------------------------------------------------------------
function leave() { if (history.state?.room) history.back(); else hall(); }
addEventListener('popstate', () => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); hall(); });
$('#home').onclick = $('#leave').onclick = () => { if (document.body.dataset.room !== 'hall' || document.body.dataset.mode || history.state?.room) leave(); };

let quiet = false; try { quiet = localStorage.getItem('echoes.quiet') === '1'; } catch {}
const sound = $('#sound'), showSound = () => { sound.textContent = quiet ? 'Sound off' : 'Sound on'; sound.setAttribute('aria-pressed', !quiet); sfx.setMuted(quiet); };
sound.onclick = () => { sfx.start(); quiet = !quiet; showSound(); try { localStorage.setItem('echoes.quiet', quiet ? '1' : '0'); } catch {} }; showSound();
addEventListener('pointerdown', () => { const first = !S.woke; sfx.start(); if (first && document.body.dataset.room === 'hall' && !S.room) { S.woke = 1; sfx.room('hall'); } }, { passive: true });

const stage = $('#stage');
addEventListener('pointermove', e => world.point(e.clientX, e.clientY), { passive: true });
stage.addEventListener('pointermove', e => { if (document.body.dataset.room !== 'hall' || document.body.dataset.mode) return; const h = world.pick(e.clientX, e.clientY); world.heat(h.door || null); stage.style.cursor = h.door ? 'pointer' : ''; });
stage.addEventListener('click', e => { if (document.body.dataset.room !== 'hall' || document.body.dataset.mode || dock.classList.contains('out')) return; const h = world.pick(e.clientX, e.clientY); if (h.door) enter(h.door); else if (h.floor) { world.ripple(); sfx.you('open', 0, 1); } });

const book = $('#book');
$('#notes').onclick = () => {
  const pairs = visits.flatMap(v => (v.guesses || []).map((g, i) => [g, (v.first || v.tones)[i]])).filter(([g]) => g), hits = pairs.filter(([a, b]) => a === b).length;
  const sum = $('#bookSum'), low = t => TONES[t].name.toLowerCase(); sum.replaceChildren();
  if (pairs.length) {
    sum.append(el('p', 'big', `You’ve read yourself right ${hits} out of ${pairs.length} times.`));
    const miss = {}; pairs.forEach(([a, b]) => { if (a !== b) miss[a + '>' + b] = (miss[a + '>' + b] || 0) + 1; });
    const top = Object.entries(miss).sort((a, b) => b[1] - a[1])[0];
    if (top) { const [a, b] = top[0].split('>'), row = el('div', 'gap'); const m = t => { const c = el('span'); c.append(glyph(t), document.createTextNode(TONES[t].name)); return c; };
      row.append(m(a), el('em', '', 'what you thought'), m(b), el('em', '', 'what they saw')); sum.append(el('p', '', top[1] > 1 ? `Your most common blind spot, ${top[1]} times so far:` : 'Your blind spot so far:'), row); }
  }
  for (const [k, P] of Object.entries(PLACES)) { const all = visits.filter(v => ROOMS[v.room]?.place === k).flatMap(v => v.tones); if (!all.length) continue;
    const c = {}; all.forEach(t => c[t] = (c[t] || 0) + 1); const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (best[1] * 2 > all.length) sum.append(el('p', '', `${P.title}, you’re mostly ${low(best[0])} (${best[1]} of ${all.length}).`)); }
  $('#bookList').replaceChildren(...[...visits].reverse().filter(v => ROOMS[v.room]).map(v => {
    const li = el('li'), c = { red: '#c8301e', amber: '#f0a818', blue: '#1d3fc0' }[ROOMS[v.room].place], g = el('div', 'row3'); li.style.setProperty('--c', c);
    v.tones.forEach(t => { const x = el('span'); x.append(glyph(t), document.createTextNode(TONES[t].name)); g.append(x); });
    li.append(el('b', '', ROOMS[v.room].title), el('div', 'small', new Date(v.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })), g);
    if (v.note) li.append(el('p', '', v.note)); return li;
  })); book.showModal();
};
$('#askClose').onclick = () => $('#askBox').close();
$('#bookClose').onclick = () => book.close();
$('#bookClear').onclick = () => { if (confirm('Delete every note and past visit? This can’t be undone.')) { visits = []; store(visits); book.close(); hall(); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) sfx.setMuted(true); else sfx.setMuted(quiet); });

if (history.state?.room) history.replaceState(null, '');
document.fonts?.ready.then(measure);
hall();
