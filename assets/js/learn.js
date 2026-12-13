/* TravelBahia — Learn Brazilian Portuguese (/learnportuguese)
   Card-based flashcards (Anki-style spaced repetition), multiple-choice tests and grammar practice.
   Course content comes from window.LEARN (built from src/content-learn.js). Progress lives in localStorage. */
(() => {
  const app = document.getElementById('learn-app');
  if (!app || !window.LEARN) return;
  const L = window.LEARN;
  const $ = (s, el = app) => el.querySelector(s);
  const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const DAY = 864e5;

  /* ---------------- progress (localStorage) ---------------- */
  const KEY = 'travelbahia-learn-v1';
  const blank = () => ({ srs: {}, xp: 0, streak: { count: 0, last: '' }, tests: {}, units: {} });
  let S;
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = blank(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
  const today = () => new Date().toISOString().slice(0, 10);
  const addXP = (n) => {
    S.xp += n;
    const t = today();
    if (S.streak.last !== t) {
      const y = new Date(Date.now() - DAY).toISOString().slice(0, 10);
      S.streak.count = S.streak.last === y ? S.streak.count + 1 : 1;
      S.streak.last = t;
    }
    save();
  };
  const streak = () => (S.streak.last === today() || S.streak.last === new Date(Date.now() - DAY).toISOString().slice(0, 10)) ? S.streak.count : 0;

  /* ---------------- phrases & cards ---------------- */
  const topics = L.level1, units = L.level2;
  const cardsOf = (t) => t.phrases.map(([pt, en, pron], i) => ({ id: `${t.id}-${i}`, pt, en, pron, topic: t.id }));
  const allCards = () => topics.flatMap(cardsOf);
  const cardById = (id) => allCards().find((c) => c.id === id);
  const seen = (c) => !!S.srs[c.id];
  const isDue = (c) => seen(c) && S.srs[c.id].due <= Date.now();
  const learned = (c) => seen(c) && S.srs[c.id].int >= 1;
  const topicProgress = (t) => { const cs = cardsOf(t); return Math.round(100 * cs.filter(learned).length / cs.length); };
  const dueCount = () => allCards().filter(isDue).length;

  /* Anki-style scheduling: Again / Hard / Good / Easy */
  const grade = (c, g) => {
    const r = S.srs[c.id] || { int: 0, ease: 2.5, reps: 0, due: 0 };
    if (g === 0) { r.int = 0; r.ease = Math.max(1.3, r.ease - 0.2); r.reps = 0; r.due = Date.now() + 60e3; }
    else {
      if (g === 1) r.int = Math.max(1, Math.round(r.int * 1.2) || 1), r.ease = Math.max(1.3, r.ease - 0.15);
      if (g === 2) r.int = r.reps === 0 ? 1 : r.reps === 1 ? 3 : Math.round(r.int * r.ease);
      if (g === 3) r.int = r.reps === 0 ? 4 : Math.round(Math.max(r.int, 1) * r.ease * 1.3), r.ease += 0.15;
      r.reps += 1; r.due = Date.now() + r.int * DAY;
    }
    S.srs[c.id] = r; addXP(g === 0 ? 1 : 2);
  };
  const nextLabel = (c, g) => {
    const r = S.srs[c.id] || { int: 0, ease: 2.5, reps: 0 };
    if (g === 0) return '1 min';
    const d = g === 1 ? Math.max(1, Math.round(r.int * 1.2) || 1) : g === 2 ? (r.reps === 0 ? 1 : r.reps === 1 ? 3 : Math.round(r.int * r.ease)) : (r.reps === 0 ? 4 : Math.round(Math.max(r.int, 1) * r.ease * 1.3));
    return d < 31 ? `${d} day${d > 1 ? 's' : ''}` : `${Math.round(d / 30)} mo`;
  };

  /* ---------------- answer checking ---------------- */
  const clean = (s) => String(s).replace(/\([^)]*\)/g, ' ').toLowerCase().replace(/[’']/g, '').replace(/[.,!?¿¡;:"“”…]/g, ' ').replace(/\s+/g, ' ').trim();
  const plain = (s) => clean(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
  const variants = (s) => { const parts = String(s).split(' / ').map(clean); return [...new Set([clean(s), ...parts])].filter(Boolean); };
  /* right | accent (right apart from accents) | wrong */
  const check = (input, answers) => {
    const a = clean(input); if (!a) return 'empty';
    const list = answers.flatMap(variants);
    if (list.includes(a)) return 'right';
    if (list.map(plain).includes(plain(input))) return 'accent';
    return 'wrong';
  };
  const firstForm = (s) => String(s).split(' / ')[0].replace(/\s*\([^)]*\)/g, '').trim();

  /* ---------------- voice ---------------- */
  const synth = window.speechSynthesis;
  let voices = [];
  const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
  /* choose the most natural voice the browser offers: neural "Natural"/"Online" voices (Edge), Google voices
     (Chrome), then Premium/Enhanced system voices, then anything for the language except novelty voices */
  const NOVELTY = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley)\b/i;
  const LIKED = { pt: /francisca|thalita|luciana|camila|vit[oó]ria|fernanda|google/i, en: /aria|jenny|ava|emma|samantha|ruth|joanna|danielle|google/i };
  /* female voices are preferred (site choice); voices named as male are skipped when a good female one exists */
  const MALE = { pt: /antonio|thiago|felipe|donato|julio|júlio|fabio|fábio|nicolau|valerio|humberto|leandro|daniel|\bmale\b|masculin/i, en: /andrew|guy|christopher|eric|roger|steffan|brian|davis|tony|jason|matthew|stephen|aaron|\balex\b|\btom\b|daniel|arthur|oliver|\bmale\b/i };
  const voiceScore = (v, lang) => {
    const tag = (v.lang || '').replace('_', '-').toLowerCase(), name = v.name || '';
    if (!tag.startsWith(lang) || NOVELTY.test(name)) return -1;
    let s = 0;
    if (tag === (lang === 'pt' ? 'pt-br' : 'en-us')) s += 40;
    if (/natural|neural/i.test(name)) s += 100;
    if (/online/i.test(name)) s += 30;
    if (/google/i.test(name)) s += 80;
    if (/premium/i.test(name)) s += 70; else if (/enhanced|aprimorad/i.test(name)) s += 60;
    if (LIKED[lang].test(name)) s += 10;
    if (MALE[lang].test(name) && !/female/i.test(name)) s -= 90;
    if (v.localService === false) s += 5;
    return s;
  };
  const pick = (lang) => {
    let best = null, top = -1;
    voices.forEach((v) => { const sc = voiceScore(v, lang); if (sc > top) { top = sc; best = v; } });
    return best;
  };
  /* Recorded audio (Amazon Polly neural voices, made by tools/make-audio.sh) plays when available;
     otherwise the browser's own voice is used. Keys must match tools/audio-list.js exactly. */
  const spokenText = (text) => String(text).replace(/\s*\([^)]*\)/g, '').replace(/ \/ /g, ', ').replace(/\s+/g, ' ').trim();
  const audioKey = (text, lang) => { let h = 0x811c9dc5; const s = lang + '|' + spokenText(text); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  let player = null;
  const speak = (text, lang) => {
    if (player) { player.pause(); player = null; }
    if (synth) synth.cancel();
    const key = audioKey(text, lang);
    if (window.LEARN_AUDIO && window.LEARN_AUDIO[lang + '/' + key]) {
      player = new Audio(`assets/audio/${lang}/${key}.mp3`);
      player.play().catch(() => browserSpeak(text, lang));
      return;
    }
    browserSpeak(text, lang);
  };
  const browserSpeak = (text, lang) => {
    if (!synth) return;
    const u = new SpeechSynthesisUtterance(spokenText(text));
    const v = pick(lang); if (v) u.voice = v;
    u.lang = lang === 'pt' ? 'pt-BR' : 'en-US';
    u.rate = lang === 'pt' ? 0.92 : 1;
    synth.speak(u);
  };
  const canSpeak = !!(synth || window.LEARN_AUDIO);
  const speakBtn = (text, lang, label, show) => canSpeak ? `<button class="lc-speak${show ? ' lc-speak-label' : ''}" data-speak="${esc(text)}" data-lang="${lang}" aria-label="Listen: ${esc(label || text)}" title="Listen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>${show ? `<span>${esc(label)}</span>` : ''}</button>` : '';

  /* Level 2: five practice sets of 15 per lesson; a lesson counts as done when every set scores 70%+ */
  const setsOf = (u) => (u.sets && u.sets.length ? u.sets : [u.exercises]);
  const setBest = (u, i) => S.units[`${u.id}#${i + 1}`];
  const unitProgress = (u) => { const sets = setsOf(u); return Math.round(100 * sets.filter((_, i) => (setBest(u, i) || 0) >= 70).length / sets.length); };

  /* ---------------- small UI pieces ---------------- */
  const bar = (pct) => `<span class="lc-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></span>`;
  const back = (href, label) => `<a class="lc-back" href="${href}">← ${label}</a>`;
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const dirToggle = (base, dir) => `<div class="lc-toggle" role="group" aria-label="Card direction"><a href="${base}?dir=en" class="${dir === 'en' ? 'is-on' : ''}">English → Portuguese</a><a href="${base}?dir=pt" class="${dir === 'pt' ? 'is-on' : ''}">Portuguese → English</a></div>`;
  const statsRow = () => `<div class="lc-stats"><div class="lc-card lc-stat"><b>${S.xp}</b><span>XP earned</span></div><div class="lc-card lc-stat"><b>${streak()}</b><span>day streak</span></div><div class="lc-card lc-stat"><b>${allCards().filter(learned).length}</b><span>phrases learned</span></div><div class="lc-card lc-stat"><b>${dueCount()}</b><span>due for review</span></div></div>`;

  /* ---------------- views ---------------- */
  const views = {
    home() {
      const due = dueCount();
      return `${statsRow()}
      <div class="lc-grid lc-grid-2">
        <a class="lc-card lc-level" href="#/level1"><span class="lc-tag">Level 1</span><h3>Phrases by topic</h3><p>${topics.length} topics · ${allCards().length} phrases for greetings, food, the beach, getting around and more.</p>${bar(Math.round(100 * allCards().filter(learned).length / allCards().length))}<span class="lc-go">Start →</span></a>
        <a class="lc-card lc-level lc-level-2" href="#/level2"><span class="lc-tag">Level 2</span><h3>Grammar exercises</h3><p>${units.length} short lessons, each with 5 practice sessions of 15 questions: ser vs. estar, verbs, questions, the past and more.</p>${bar(Math.round(units.reduce((n, u) => n + unitProgress(u), 0) / units.length))}<span class="lc-go">Start →</span></a>
      </div>
      ${due ? `<a class="lc-card lc-review" href="#/review"><div><h3>${due} card${due > 1 ? 's' : ''} ready to review</h3><p>Spaced repetition brings phrases back just before you forget them.</p></div><span class="lc-go">Review now →</span></a>` : ''}
      ${canSpeak ? '' : '<div class="lc-card lc-note">Your browser doesn’t support spoken audio. Try Chrome, Safari or Edge to hear the phrases.</div>'}`;
    },

    level1() {
      return `${back('#/', 'Home')}<div class="lc-head"><span class="lc-tag">Level 1</span><h2>Phrases by topic</h2><p>Pick a topic. Learn it with flashcards, then test yourself by choosing the right answer.</p></div>
      <div class="lc-grid">${topics.map((t) => { const p = topicProgress(t); const best = S.tests[t.id]; return `<a class="lc-card lc-topic" href="#/topic/${t.id}"><h3>${esc(t.title)}</h3><p>${esc(t.blurb)}</p><div class="lc-meta"><span>${t.phrases.length} phrases</span>${best !== undefined ? `<span>Best test: ${best}%</span>` : ''}</div>${bar(p)}</a>`; }).join('')}</div>`;
    },

    topic(id) {
      const t = topics.find((x) => x.id === id); if (!t) return views.level1();
      return `${back('#/level1', 'All topics')}<div class="lc-head"><span class="lc-tag">Level 1</span><h2>${esc(t.title)}</h2><p>${esc(t.blurb)}</p></div>
      <div class="lc-grid lc-grid-2">
        <a class="lc-card lc-mode" href="#/cards/${t.id}?dir=en"><h3>Flashcards</h3><p>See the phrase, recall the meaning, flip to check and listen. Rate how well you knew it, and the card comes back at the right time.</p><span class="lc-go">Study →</span></a>
        <a class="lc-card lc-mode lc-mode-test" href="#/test/${t.id}?dir=en"><h3>Test yourself</h3><p>Pick the right translation from three choices for every phrase and see instantly if it’s right.</p><span class="lc-go">Take the test →</span></a>
      </div>
      <h3 class="lc-sub">All phrases</h3>
      <div class="lc-grid lc-grid-list">${t.phrases.map(([pt, en, pron]) => `<div class="lc-card lc-phrase"><div><p class="lc-pt">${esc(pt)}</p><p class="lc-pron">${esc(pron)}</p><p class="lc-en">${esc(en)}</p></div><div class="lc-phrase-btns">${speakBtn(pt, 'pt')}</div></div>`).join('')}</div>
      <h3 class="lc-sub">More topics</h3>
      <div class="lc-grid lc-grid-more">${topics.filter((x) => x.id !== t.id).map((x) => { const best = S.tests[x.id]; return `<a class="lc-card lc-topic lc-more" href="#/topic/${x.id}"><h3>${esc(x.title)}</h3><div class="lc-meta"><span>${x.phrases.length} phrases</span>${best !== undefined ? `<span>Best test: ${best}%</span>` : ''}</div>${bar(topicProgress(x))}</a>`; }).join('')}</div>
      <a class="lc-card lc-review lc-to-grammar" href="#/level2"><div><h3>Ready for grammar?</h3><p>Level 2 turns these phrases into your own sentences, with short lessons and exercises.</p></div><span class="lc-go">Go to Level 2 →</span></a>`;
    },

    cards(id, dir, isReview) {
      const t = topics.find((x) => x.id === id);
      let deck;
      if (isReview) deck = shuffle(allCards().filter(isDue));
      else { const cs = cardsOf(t); deck = [...cs.filter(isDue), ...cs.filter((c) => !seen(c)), ...shuffle(cs.filter((c) => seen(c) && !isDue(c)))]; }
      if (!deck.length) return `${back('#/', 'Home')}<div class="lc-card lc-done"><h2>All caught up!</h2><p>No cards are due right now. Come back later, or study a topic.</p><a class="btn btn-sun" href="#/level1">Browse topics</a></div>`;
      session = { kind: 'cards', deck, i: 0, dir, flipped: false, done: 0, again: 0, back: isReview ? '#/' : `#/topic/${id}` };
      return renderCard();
    },

    test(id, dir) {
      const t = topics.find((x) => x.id === id); if (!t) return views.level1();
      session = { kind: 'test', topic: t, deck: shuffle(cardsOf(t)), i: 0, dir, right: 0, answered: false, back: `#/topic/${id}` };
      return renderTest();
    },

    level2() {
      return `${back('#/', 'Home')}<div class="lc-head"><span class="lc-tag lc-tag-2">Level 2</span><h2>Grammar exercises</h2><p>Each lesson starts with a short explanation card, then 5 practice sessions of 15 questions. Every question has three choices.</p></div>
      <div class="lc-grid">${units.map((u, i) => { const done = setsOf(u).filter((_, k) => (setBest(u, k) || 0) >= 70).length; return `<a class="lc-card lc-topic lc-unit" href="#/unit/${u.id}"><span class="lc-num">${i + 1}</span><h3>${esc(u.title)}</h3><p>${esc(u.blurb)}</p><div class="lc-meta"><span>${setsOf(u).length} × ${setsOf(u)[0].length} questions</span><span>${done} / ${setsOf(u).length} passed</span></div>${bar(unitProgress(u))}</a>`; }).join('')}</div>`;
    },

    unit(id) {
      const u = units.find((x) => x.id === id); if (!u) return views.level2();
      const sets = setsOf(u);
      return `${back('#/level2', 'All lessons')}<div class="lc-head"><span class="lc-tag lc-tag-2">Level 2</span><h2>${esc(u.title)}</h2></div>
      <div class="lc-card lc-lesson">${u.lesson}</div>
      <h3 class="lc-sub">Practice sessions</h3>
      <div class="lc-grid lc-grid-sets">${sets.map((set, i) => { const best = setBest(u, i); return `<a class="lc-card lc-topic lc-set ${best >= 70 ? 'is-passed' : ''}" href="#/practice/${u.id}/${i + 1}"><span class="lc-num">${i + 1}</span><h3>Practice ${i + 1}</h3><div class="lc-meta"><span>${set.length} questions</span>${best !== undefined ? `<span>Best: ${best}%</span>` : '<span>Not started</span>'}</div>${bar(best || 0)}<span class="lc-go">${best !== undefined ? 'Practice again →' : 'Start →'}</span></a>`; }).join('')}</div>`;
    },

    practice(id, n) {
      const u = units.find((x) => x.id === id); if (!u) return views.level2();
      const sets = setsOf(u), k = Math.min(Math.max(parseInt(n, 10) || 1, 1), sets.length);
      session = { kind: 'practice', unit: u, set: k, deck: sets[k - 1].map((e) => { if (e.t !== 'choice') return e; const order = shuffle(e.o.map((_, i) => i)); return { ...e, o: order.map((i) => e.o[i]), a: order.indexOf(e.a) }; }), i: 0, right: 0, answered: false, back: `#/unit/${id}` };
      return renderExercise();
    },
  };

  /* ---------------- sessions ---------------- */
  let session = null;

  const progressHead = (label) => `<div class="lc-session-head">${back(session.back, 'Back')}<span class="lc-count">${label}</span></div>${bar(Math.round(100 * session.i / session.deck.length))}`;

  function renderCard() {
    const s = session, c = s.deck[s.i];
    const frontLang = s.dir === 'pt' ? 'pt' : 'en';
    const front = frontLang === 'pt' ? c.pt : c.en, backText = frontLang === 'pt' ? c.en : c.pt;
    const backLang = frontLang === 'pt' ? 'en' : 'pt';
    const topic = topics.find((t) => t.id === c.topic);
    return `${progressHead(`${s.i + 1} / ${s.deck.length}`)}
    ${s.back.startsWith('#/topic') ? dirToggle(`#/cards/${c.topic}`, s.dir) : ''}
    <div class="lc-cardnav">
    <button class="lc-arrow lc-arrow-prev" data-nav="-1" aria-label="Previous card" ${s.i === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div class="lc-flip ${s.flipped ? 'is-flipped' : ''}">
      <div class="lc-card lc-face lc-front" data-action="flip" tabindex="0" role="button" aria-label="Show answer">
        <span class="lc-lang">${frontLang === 'pt' ? 'Português' : 'English'}</span>
        <p class="lc-big">${esc(front)}</p>
        ${frontLang === 'pt' ? `<p class="lc-pron">${esc(c.pron)}</p>` : ''}
        ${speakBtn(front, frontLang)}
        <span class="lc-hint">Tap the card or press space to flip</span>
      </div>
      <div class="lc-card lc-face lc-backface" data-action="flip" tabindex="-1">
        <span class="lc-lang">${backLang === 'pt' ? 'Português' : 'English'}</span>
        <p class="lc-big">${esc(backText)}</p>
        <p class="lc-pron">${esc(c.pron)}</p>
        <div class="lc-both">${speakBtn(c.pt, 'pt', 'Português', true)}${speakBtn(c.en, 'en', 'English', true)}</div>
        <span class="lc-small">${esc(topic ? topic.title : '')}</span>
      </div>
    </div>
    <button class="lc-arrow lc-arrow-next" data-nav="1" aria-label="${s.i + 1 < s.deck.length ? 'Next card' : 'Finish'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>
    <div class="lc-grades ${s.flipped ? '' : 'is-hidden'}" aria-hidden="${!s.flipped}">
      ${['Again', 'Hard', 'Good', 'Easy'].map((g, i) => `<button class="lc-card lc-grade lc-grade-${i}" data-grade="${i}"><b>${g}</b><span>${nextLabel(c, i)}</span></button>`).join('')}
    </div>
    <p class="lc-keys">Keys: space = flip · 1–4 = rate · ← → = previous / next card</p>`;
  }

  function finishCards() {
    const s = session;
    return `<div class="lc-card lc-done"><span class="lc-tag">Session complete</span><h2>Nice work!</h2><p>You reviewed ${s.done} card${s.done === 1 ? '' : 's'}. Cards you found hard will come back sooner; easy ones later.</p>${statsRow()}<div class="lc-actions"><a class="btn btn-sun" href="${s.back}">Back</a>${s.back.startsWith('#/topic') ? `<a class="btn btn-ghost-dark" href="${s.back.replace('topic', 'test')}?dir=en">Test this topic →</a>` : ''}</div></div>`;
  }

  function renderTest() {
    const s = session, c = s.deck[s.i];
    const askPt = s.dir === 'pt'; // show Portuguese, choose the English
    const prompt = askPt ? c.pt : c.en;
    const side = (x) => (askPt ? x.en : x.pt);
    if (!s.cur || s.cur.i !== s.i) {
      // the right answer plus two other phrases from the same topic (never two that read the same)
      const taken = [plain(side(c))];
      const wrong = shuffle(cardsOf(s.topic).filter((x) => x.id !== c.id)).filter((x) => { const p = plain(side(x)); if (taken.includes(p)) return false; taken.push(p); return true; }).slice(0, 2);
      const opts = shuffle([c, ...wrong]);
      s.cur = { i: s.i, opts, a: opts.indexOf(c) };
    }
    return `${progressHead(`${s.i + 1} / ${s.deck.length} · ${s.right} right`)}
    ${dirToggle(`#/test/${s.topic.id}`, s.dir)}
    <form class="lc-card lc-test" data-test autocomplete="off">
      <span class="lc-lang">${askPt ? 'Choose the English' : 'Choose the Portuguese'}</span>
      <p class="lc-big">${esc(prompt)}</p>
      ${askPt ? speakBtn(c.pt, 'pt') : ''}
      <div class="lc-options">${s.cur.opts.map((o, i) => `<button type="button" class="lc-card lc-option" data-option="${i}">${esc(side(o))}</button>`).join('')}</div>
      <div class="lc-feedback" role="status" aria-live="polite"></div>
      <div class="lc-actions"><button class="btn btn-sun" type="submit" data-check hidden>Next →</button></div>
    </form>`;
  }

  function gradeTest(opt) {
    const s = session, c = s.deck[s.i];
    if (s.answered) return next();
    if (opt === undefined || opt === null) return;
    s.answered = true;
    const right = opt === s.cur.a;
    app.querySelectorAll('[data-option]').forEach((b) => { b.disabled = true; const i = +b.dataset.option; if (i === s.cur.a) b.classList.add('is-right'); else if (i === opt) b.classList.add('is-wrong'); });
    if (right) { s.right++; addXP(10); }
    $('.lc-test').classList.add(right ? 'is-right' : 'is-wrong');
    $('.lc-feedback').innerHTML = `${right ? '<p class="lc-ok"><b>Correct!</b></p>' : `<p class="lc-bad"><b>Not quite.</b> The answer is <b>${esc(s.dir === 'pt' ? c.en : c.pt)}</b></p>`}<p class="lc-full">${esc(c.pt)} ${speakBtn(c.pt, 'pt')}</p><p class="lc-pron">${esc(c.pron)}</p>`;
    const btn = $('[data-check]'); btn.hidden = false; btn.textContent = s.i + 1 < s.deck.length ? 'Next →' : 'See results'; btn.focus();
    speak(c.pt, 'pt');
  }

  function renderExercise() {
    const s = session, e = s.deck[s.i];
    const label = e.q.includes('___') ? 'Choose the right answer' : 'Choose the right Portuguese';
    const q = esc(e.q).replace('___', '<span class="lc-blank">___</span>');
    return `${progressHead(`${s.i + 1} / ${s.deck.length} · ${s.right} right`)}
    <form class="lc-card lc-test" data-practice autocomplete="off">
      <span class="lc-lang">${label}</span>
      <p class="lc-big lc-q">${q}</p>
      ${e.t === 'choice'
        ? `<div class="lc-options">${e.o.map((o, i) => `<button type="button" class="lc-card lc-option" data-option="${i}">${esc(o)}</button>`).join('')}</div>`
        : `<label class="sr" for="lc-answer">Your answer</label><input id="lc-answer" class="lc-input" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" lang="pt-BR" placeholder="Type in Portuguese…"><p class="lc-accent-note">Accents are optional</p>`}
      <div class="lc-feedback" role="status" aria-live="polite"></div>
      <div class="lc-actions">${e.t === 'choice' ? '<button class="btn btn-sun" type="submit" data-check hidden>Next →</button>' : '<button class="btn btn-sun" type="submit" data-check>Check</button><button class="btn btn-ghost-dark" type="button" data-skip>I don’t know</button>'}</div>
    </form>`;
  }

  function gradeExercise(opt, skip) {
    const s = session, e = s.deck[s.i];
    if (s.answered) return next();
    const fb = $('.lc-feedback'), form = $('.lc-test');
    let res, shown;
    if (e.t === 'choice') {
      res = opt === e.a ? 'right' : 'wrong'; shown = e.o[e.a];
      app.querySelectorAll('[data-option]').forEach((b) => { b.disabled = true; const i = +b.dataset.option; if (i === e.a) b.classList.add('is-right'); else if (i === opt) b.classList.add('is-wrong'); });
    } else {
      const input = $('#lc-answer');
      res = skip ? 'wrong' : check(input.value, e.a); shown = e.a[0];
      if (res === 'empty') { fb.innerHTML = '<p class="lc-warn">Type an answer first, or choose “I don’t know”.</p>'; input.focus(); return; }
      input.readOnly = true;
      const sk = $('[data-skip]'); if (sk) sk.hidden = true;
    }
    s.answered = true;
    if (res !== 'wrong') { s.right++; addXP(10); }
    form.classList.add(res === 'wrong' ? 'is-wrong' : 'is-right');
    const full0 = e.q.includes('___') ? e.q.replace('___', shown) : shown; const full = full0.charAt(0).toUpperCase() + full0.slice(1);
    fb.innerHTML = `${res === 'right' ? '<p class="lc-ok"><b>Correct!</b></p>' : res === 'accent' ? `<p class="lc-ok"><b>Correct — mind the accents:</b> ${esc(shown)}</p>` : `<p class="lc-bad"><b>${skip ? 'Here’s the answer:' : 'Not quite.'}</b> The answer is <b>${esc(shown)}</b></p>`}<p class="lc-why">${esc(e.why)}</p><p class="lc-full">${esc(full.replace(/\s*\([^)]*\)\s*$/, ''))} ${speakBtn(full.replace(/\s*\([^)]*\)\s*$/, ''), 'pt')}</p>`;
    const btn = $('[data-check]'); btn.hidden = false; btn.textContent = s.i + 1 < s.deck.length ? 'Next →' : 'See results'; btn.focus();
  }

  function finishScore(kind) {
    const s = session, pct = Math.round(100 * s.right / s.deck.length);
    const key = kind === 'test' ? s.topic.id : `${s.unit.id}#${s.set}`;
    const store = kind === 'test' ? S.tests : S.units;
    store[key] = Math.max(store[key] || 0, pct); save();
    const msg = pct === 100 ? 'Perfect score — impressive!' : pct >= 70 ? 'Great job — you’ve got this.' : 'Good start. Read the lesson card and try again.';
    const retry = kind === 'test' ? `#/test/${key}?dir=${s.dir}` : `#/practice/${s.unit.id}/${s.set}`;
    const nextSet = kind === 'practice' && s.set < setsOf(s.unit).length ? `<a class="btn btn-dark" href="#/practice/${s.unit.id}/${s.set + 1}">Practice ${s.set + 1} →</a>` : '';
    return `<div class="lc-card lc-done"><span class="lc-tag">${kind === 'test' ? 'Test' : `Practice ${s.set}`} complete</span><h2>${s.right} / ${s.deck.length} correct</h2><div class="lc-score" style="--p:${pct}"><span>${pct}%</span></div><p>${msg}</p><div class="lc-actions"><a class="btn btn-sun" href="${retry}">Try again</a>${nextSet}<a class="btn btn-ghost-dark" href="${s.back}">Back</a></div></div>`;
  }

  function next() {
    const s = session;
    s.i++; s.answered = false; s.flipped = false;
    if (s.i >= s.deck.length) { paint(s.kind === 'cards' ? finishCards() : finishScore(s.kind)); session = null; return; }
    paint(s.kind === 'cards' ? renderCard() : s.kind === 'test' ? renderTest() : renderExercise());
    const inp = $('#lc-answer'); if (inp) inp.focus();
  }

  /* ---------------- events ---------------- */
  app.addEventListener('click', (e) => {
    const sp = e.target.closest('[data-speak]');
    if (sp) { e.preventDefault(); e.stopPropagation(); speak(sp.dataset.speak, sp.dataset.lang); return; }
    if (!session) return;
    const ac = e.target.closest('[data-accent]');
    if (ac) { const inp = $('#lc-answer'); if (inp && !inp.readOnly) { const p = inp.selectionStart ?? inp.value.length; inp.value = inp.value.slice(0, p) + ac.dataset.accent + inp.value.slice(inp.selectionEnd ?? p); inp.focus(); inp.setSelectionRange(p + 1, p + 1); } return; }
    if (session.kind === 'cards') {
      const nv = e.target.closest('[data-nav]'); if (nv) { move(+nv.dataset.nav); return; }
      if (e.target.closest('[data-action="flip"]')) { flip(); return; }
      const g = e.target.closest('[data-grade]'); if (g) { rate(+g.dataset.grade); return; }
    }
    if (e.target.closest('[data-skip]')) { session.kind === 'test' ? gradeTest(true) : gradeExercise(null, true); return; }
    const o = e.target.closest('[data-option]'); if (o && !session.answered) { session.kind === 'test' ? gradeTest(+o.dataset.option) : gradeExercise(+o.dataset.option); return; }
  });
  app.addEventListener('submit', (e) => { e.preventDefault(); if (!session) return; session.kind === 'test' ? gradeTest(null) : gradeExercise(null, false); });
  document.addEventListener('keydown', (e) => {
    if (!session || session.kind !== 'cards' || (e.target instanceof Element && e.target.closest('input, textarea, select'))) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!session.flipped) flip(); }
    if (session.flipped && /^[1-4]$/.test(e.key)) rate(+e.key - 1);
    if (e.key === 'ArrowRight') { e.preventDefault(); move(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
  });

  /* arrows: browse back and forth without rating (rating still moves on, Anki-style) */
  function move(d) {
    const s = session; if (!s || s.kind !== 'cards') return;
    const to = s.i + d; if (to < 0) return;
    if (to >= s.deck.length) { paint(finishCards()); session = null; return; }
    s.i = to; s.flipped = false;
    if (synth) synth.cancel();
    paint(renderCard());
  }
  function flip() {
    if (!session || session.flipped) return;
    session.flipped = true;
    app.querySelector('.lc-flip').classList.add('is-flipped');
    const gr = $('.lc-grades'); gr.classList.remove('is-hidden'); gr.setAttribute('aria-hidden', 'false');
    const c = session.deck[session.i];
    speak(session.dir === 'pt' ? c.en : c.pt, session.dir === 'pt' ? 'en' : 'pt');
  }
  function rate(g) {
    const s = session, c = s.deck[s.i];
    grade(c, g); s.done++;
    if (g === 0) s.deck.push(c); // see it again this session
    next();
  }

  /* ---------------- router ---------------- */
  /* every screen with a back link at the top repeats it as a button at the bottom */
  const paint = (html) => {
    app.innerHTML = html;
    const top = app.querySelector(".lc-back");
    if (top) { const b = top.cloneNode(true); b.className = "lc-back lc-back-bottom"; const w = document.createElement("div"); w.className = "lc-bottom-nav"; w.appendChild(b); app.appendChild(w); }
  };
  const route = () => {
    if (synth) synth.cancel();
    if (player) { player.pause(); player = null; }
    session = null;
    const [path, qs] = (location.hash.slice(1) || '/').split('?');
    const dir = new URLSearchParams(qs || '').get('dir') === 'pt' ? 'pt' : 'en';
    const [, view, id, sub] = path.split('/');
    let html;
    switch (view) {
      case 'level1': html = views.level1(); break;
      case 'topic': html = views.topic(id); break;
      case 'cards': html = views.cards(id, dir); break;
      case 'review': html = views.cards(null, 'en', true); break;
      case 'test': html = views.test(id, dir); break;
      case 'level2': html = views.level2(); break;
      case 'unit': html = views.unit(id); break;
      case 'practice': html = views.practice(id, sub); break;
      default: html = views.home();
    }
    paint(html);
    const top = document.getElementById('learn-top'); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView();
    const inp = $('#lc-answer'); if (inp && matchMedia('(pointer: fine)').matches) inp.focus();
  };
  addEventListener('hashchange', route);
  route();
})();
