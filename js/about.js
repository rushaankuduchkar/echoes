// The About walkthrough. Each station is one idea about how we see ourselves,
// played out on the stage behind it. Sources are listed at the end.

const TUNES = { // [note in Hz, gap to the next in beats]; all three are long out of copyright
  'Twinkle Twinkle': [[262,1],[262,1],[392,1],[392,1],[440,1],[440,1],[392,2],[349,1],[349,1],[330,1],[330,1],[294,1],[294,1],[262,2]],
  'Jingle Bells': [[330,1],[330,1],[330,2],[330,1],[330,1],[330,2],[330,1],[392,1],[262,1.5],[294,.5],[330,2]],
  'Ode to Joy': [[330,1],[330,1],[349,1],[392,1],[392,1],[349,1],[330,1],[294,1],[262,1],[262,1],[294,1],[330,1],[330,1.5],[294,.5],[294,2]]
};

const TOPICS = [
  ['Looking-glass self', 'You build a sense of who you are out of how you imagine other people see you. Charles Cooley, 1902.', 'https://www.d.umn.edu/cla/faculty/jhamlin/4111/Blumer/Charles%20Horton%20Cooley%20-%20Looking%20Glass%20Self.htm', 'blue'],
  ['Conversational narcissism', 'The habit of steering a conversation back to yourself, usually without noticing. Charles Derber’s phrase, and not a diagnosis.', 'https://en.wikipedia.org/wiki/Conversational_narcissism', 'news'],
  ['Egocentric bias', 'You remember your own part best, so you overestimate it. It works for credit and for blame.', 'https://sk.sagepub.com/ency/edvol/embed/socialpsychology/chpt/egocentric-bias', 'credit'],
  ['Illusion of transparency', 'Feeling that people can read your intentions or nerves far better than they can.', 'https://pubmed.ncbi.nlm.nih.gov/9731312/', 'late'],
  ['Spotlight effect', 'Feeling more noticed than you are.', 'https://pubmed.ncbi.nlm.nih.gov/10707330/', 'amber'],
  ['Bias blind spot', 'Spotting bias in everyone except yourself.', 'https://en.wikipedia.org/wiki/Bias_blind_spot', 'red'],
  ['Johari window', 'Four panes: what you know about yourself, what others know, and the blind spot only they can see. Joseph Luft and Harrington Ingham, 1955.', 'https://en.wikipedia.org/wiki/Johari_window', null],
  ['Internal and external self-awareness', 'Knowing what you value and feel is one skill. Knowing how you come across is another, and having one doesn’t give you the other.', 'https://carleton.ca/leader/knowledge-hub/wp-content/uploads/Eurich_What-Self-Awareness-Really-Is-and-How-to-Cultivate-it.pdf', null]
];

const SOURCES = [
  ['Cooley, 1902. Human Nature and the Social Order', TOPICS[0][2]],
  ['Newton, 1990, reported in Kruger and Epley, 2005. Egocentrism over e-mail', 'https://pubmed.ncbi.nlm.nih.gov/16393025/'],
  ['Gilovich, Medvec and Savitsky, 2000. The spotlight effect', 'https://pubmed.ncbi.nlm.nih.gov/10707330/'],
  ['Ross and Sicoly, 1979. Egocentric biases in availability and attribution', 'https://www.cambridge.org/core/product/identifier/CBO9780511809477A024/type/BOOK_PART'],
  ['Derber. The Pursuit of Attention', 'https://academic.oup.com/book/54322'],
  ['Huang and others, 2017. It doesn’t hurt to ask', 'https://www.hks.harvard.edu/centers/cpl/publications/it-doesnt-hurt-ask-question-asking-increases-liking'],
  ['Eyal, Steffel and Epley, 2018. Perspective mistaking', 'https://cris.iucc.ac.il/en/publications/perspective-mistaking-accurately-understanding-the-mind-of-anothe/'],
  ['Eurich, 2018. What self-awareness really is', TOPICS[7][2]]
];

export const stations = ({ el, btn, world, sfx, glyph, tell, wait, go, measure, enter }) => {
  // A row of choices where picking one shows its answer underneath.
  const choose = (body, items, onPick) => {
    const row = el('div', 'opts'), out = el('p', 'out-text');
    items.forEach((t, i) => { const b = btn('', t, () => { [...row.children].forEach(x => x.setAttribute('aria-pressed', x === b)); sfx.tick(1); out.textContent = onPick(i); out.classList.add('on'); tell(out.textContent); measure(); }); b.setAttribute('aria-pressed', 'false'); row.append(b); });
    body.append(row, out); return out;
  };
  const slider = (body, { label, max, value, fmt, move, done, action }) => {
    const wrap = el('div', 'slide'), lab = el('label'), val = el('b', '', fmt(value)), inp = el('input'), out = el('p', 'out-text'), b = btn('solid flip', action);
    inp.type = 'range'; inp.min = 0; inp.max = max; inp.value = value; lab.append(el('span', '', label), val, inp);
    inp.oninput = () => { val.textContent = fmt(+inp.value); move(+inp.value); };
    b.onclick = () => { out.textContent = done(+inp.value); out.classList.add('on'); tell(out.textContent); measure(); };
    wrap.append(lab, b); body.append(wrap, out); move(value);
  };

  return [
    { stage: 'mirror', title: 'You’ve never seen yourself from outside.',
      text: 'In 1902 the sociologist Charles Cooley said we work out who we are from other people. It happens in three steps, and you do all of them without noticing. Try each one.',
      play(body) {
        choose(body, ['How I look to her', 'What she must think', 'How that makes me feel'], i => { world.looking(i);
          return ['This is Neha’s view of you. It’s the one you’ll never get.', 'She must think you’re being sharp. Except she hasn’t said anything. You made that up.', 'So you shrink, because of a thought you invented and gave to her.'][i]; });
      } },

    { stage: 'taps', title: 'You can hear the tune. They can’t.',
      text: 'Pick a song and tap out its rhythm. You’ll hear the melody as you go, because it’s in your head.',
      play(body) {
        let tune, i, hits;
        const row = el('div', 'opts'), pad = btn('pad', 'Tap'), out = el('p', 'out-text'), again = btn('solid flip', 'Hear what they heard');
        pad.hidden = again.hidden = true;
        Object.keys(TUNES).forEach(n => { const b = btn('', n, () => { [...row.children].forEach(x => x.setAttribute('aria-pressed', x === b)); tune = TUNES[n]; i = 0; hits = []; pad.hidden = false; again.hidden = true; pad.textContent = 'Tap'; out.classList.remove('on'); out.textContent = ''; measure(); }); b.setAttribute('aria-pressed', 'false'); row.append(b); });
        const tap = () => { if (!tune || i >= tune.length) return; sfx.knock(); sfx.note(tune[i][0], .7); hits.push(performance.now()); world.ripple(); world.nudge(); i++;
          pad.style.setProperty('--p', i / tune.length); if (i >= tune.length) { pad.hidden = true; again.hidden = false; pad.style.setProperty('--p', 0); measure(); } };
        pad.onpointerdown = e => { e.preventDefault(); tap(); }; pad.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(); } };
        pad.onclick = e => { if (e.detail === 0 && !e.pointerType) tap(); };
        again.onclick = async () => {
          again.disabled = true;
          try { for (let n = 0; n < hits.length; n++) { sfx.knock(); world.ripple(); world.nudge(); await wait(Math.min(1400, (hits[n + 1] || hits[n]) - hits[n])); } } catch { return; }
          again.disabled = false; again.textContent = 'Play it again';
          out.textContent = 'Just knocking. In a 1990 Stanford study, tappers expected about half of listeners to name the song. They got 3 out of 120. Tone works the same way: you hear what you meant, and they hear the knocking.'; out.classList.add('on'); tell(out.textContent); measure();
        };
        body.append(row, pad, again, out);
      } },

    { stage: 'crowd', title: 'They noticed less than you think.',
      text: 'You walk in late, wearing an embarrassing T⁠-⁠shirt. There are twenty people in the room. How many of them notice it?',
      play(body) {
        slider(body, { label: 'People who notice', max: 20, value: 10, fmt: v => `${v} of 20`, move: v => world.notice(v), action: 'Show me',
          done: v => { world.notice(5); return `${v > 5 ? `You said ${v}. ` : ''}It’s closer to five. In the 2000 study, students wearing a Barry Manilow T⁠-⁠shirt guessed that about half the room had seen it, and about a quarter had. Feeling watched is one more way of putting yourself in the middle.`; } });
      } },

    { stage: 'share', title: 'Everybody did most of the work.',
      text: 'Think of the last thing you did with two other people. How much of it was you?',
      play(body) {
        slider(body, { label: 'My share', max: 100, value: 33, fmt: v => `${v}%`, move: v => world.claim(v / 100), action: 'Add it up',
          done: v => `If all three of you said ${v}%, that’s ${v * 3}% of one project. ${v > 34 ? '' : 'Yours adds up. Most groups don’t. '}In 1979 Ross and Sicoly asked married couples who did what around the house, and the shares came to more than 100%. You were there for all of your own work and only some of theirs.` });
      } },

    { stage: 'turn', title: 'Who is this about now?',
      text: 'Dev says, “I’m exhausted. Work has been a lot.” The yellow light is the attention, and it’s his. What do you say?',
      play(body) {
        choose(body, ['“Same. I’ve worked every weekend this month.”', '“What’s been going on?”'], i => { world.attention(i ? 'Dev' : 'you');
          return i ? 'It stays with him. Sociologist Charles Derber called this a support response. In later studies, people who asked more follow-up questions were liked more, and hadn’t expected to be.'
            : 'It came to you, and it felt like sympathy. Derber called this a shift response, and the habit of it conversational narcissism. Most of us do it.'; });
      } },

    { stage: 'ask', title: 'Imagining isn’t the same as asking.',
      text: 'So how do you find out what Neha really thinks? Try it both ways.',
      play(body) {
        choose(body, ['Imagine being her', 'Ask her'], i => { world.picture(!i);
          return i ? 'Now it’s actually Neha. Asking is what made people more accurate. So Echoes has you guess first, then tells you, and ends each visit with a question to send to somebody real.'
            : 'You pictured her and got another you. Across 25 experiments, putting yourself in someone’s place didn’t make people reliably better at reading them. It mostly made them surer.'; });
      } },

    { stage: 'end', title: 'That gap is what Echoes is about.',
      text: 'Psychologist Tasha Eurich estimates that only 10 to 15% of the people she studied were truly self-aware. Most of them thought they were.',
      play(body) {
        const card = el('div', 'sheet'), how = el('ul');
        [['You hold to speak', 'because volume changes what words mean'], ['Replies appear before they’ve finished', 'so you can catch yourself cutting in'], ['You guess, then you’re told', 'because the distance between the two is your blind spot'], ['You sit in their seat', 'because you can’t see your own face'], ['You get another go', 'because it’s a habit, and habits can change']].forEach(([a, b]) => { const li = el('li'); li.append(el('b', '', a), document.createTextNode(' ' + b + '.')); how.append(li); });
        card.append(el('h3', '', 'Why it works the way it does'), how, el('h3', '', 'Connected ideas'));
        for (const [name, text, url, room] of TOPICS) { const d = el('details'), s = el('summary', '', name), p = el('p', '', text + ' '), a = el('a', '', 'Read more'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; p.append(a); d.append(s, p);
          if (room) d.append(btn('link', 'Try it in a conversation', () => enter(room))); card.append(d); }
        card.append(el('h3', '', 'What it isn’t'), el('p', '', 'Echoes isn’t a test and it can’t measure you. The people and their thoughts are written, and real ones might feel something else. Treat it as practice for noticing.'), el('h3', '', 'Sources'));
        const src = el('ul', 'src'); SOURCES.forEach(([t, u]) => { const li = el('li'), a = el('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; li.append(a); src.append(li); }); card.append(src);
        body.append(card);
      } }
  ];
};
