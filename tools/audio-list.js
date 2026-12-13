/* Lists every text the Learn Portuguese app speaks, one per line:  lang <TAB> key <TAB> text
   Run by tools/make-audio.sh (concatenated after src/content-learn.js). The text cleaning and the key
   must match spokenText() / audioKey() in public/assets/js/learn.js exactly. */
function run() {
  const spokenText = (text) => String(text).replace(/\s*\([^)]*\)/g, '').replace(/ \/ /g, ', ').replace(/\s+/g, ' ').trim();
  const audioKey = (text, lang) => { let h = 0x811c9dc5; const s = lang + '|' + spokenText(text); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const out = new Map();
  const add = (text, lang) => { const t = spokenText(text); if (t) out.set(lang + '/' + audioKey(text, lang), [lang, audioKey(text, lang), t]); };
  LEARN.level1.forEach((topic) => topic.phrases.forEach(([pt, en]) => { add(pt, 'pt'); add(en, 'en'); }));
  LEARN.level2.forEach((u) => (u.sets ? u.sets.flat() : u.exercises).forEach((e) => {
    const shown = e.t === 'choice' ? e.o[e.a] : e.a[0];
    const full0 = e.q.includes('___') ? e.q.replace('___', shown) : shown; const full = (full0.charAt(0).toUpperCase() + full0.slice(1)).replace(/\s*\([^)]*\)\s*$/, '');
    add(full, 'pt');
  }));
  return [...out.values()].map((r) => r.join('\t')).join('\n');
}
