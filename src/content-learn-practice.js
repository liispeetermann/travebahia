/* Practice sets for the Level 2 grammar lessons: 5 sessions × 15 questions per lesson.
   Questions are generated from grammar tables (subjects, verb endings, nouns with gender and plural,
   contractions), so every right answer and every wrong option follows the rules. Each question offers
   exactly three choices. Practice 1 starts with the lesson's hand-written exercises.
   The same seed always gives the same questions, so sets stay stable between builds. */
(() => {
  /* ---------- helpers ---------- */
  const rng = (seedText) => { let h = 2166136261; for (const ch of seedText) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffleR = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const low = (s) => (/^(Eu|Você|Ele|Ela|Nós|Vocês|Eles|Elas|A gente)$/.test(s) ? s.toLowerCase() : s.replace(/^(A|Os|Meu) /, (m, w) => w.toLowerCase() + ' '));
  const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /* question with a blank: "Eu ___ na praia." · answer · two wrong options (must differ) · explanation */
  const Q = (q, right, wrong, why) => {
    const w = [...new Set(wrong.filter((x) => x && x !== right && plain(x) !== plain(right)))].slice(0, 2);
    return w.length === 2 ? { t: 'choice', q, o: [right, ...w], a: 0, why } : null;
  };

  /* ---------- subjects: person 1s, 3s, 1p, 3p ---------- */
  const SUBJ = [
    ['Eu', '1s'], ['Você', '3s'], ['Ele', '3s'], ['Ela', '3s'], ['A gente', '3s'], ['A Ana', '3s'], ['Meu amigo', '3s'],
    ['Nós', '1p'], ['Vocês', '3p'], ['Eles', '3p'], ['Elas', '3p'], ['Os turistas', '3p'],
  ];
  const PERS = ['1s', '3s', '1p', '3p'];
  const NAME = { '1s': 'eu', '3s': 'você / ele / ela / a gente', '1p': 'nós', '3p': 'vocês / eles / elas' };

  /* ---------- verb tables ---------- */
  const reg = (inf) => {
    const stem = inf.slice(0, -2), end = inf.slice(-2);
    if (end === 'ar') return { '1s': stem + 'o', '3s': stem + 'a', '1p': stem + 'amos', '3p': stem + 'am' };
    if (end === 'er') return { '1s': stem + 'o', '3s': stem + 'e', '1p': stem + 'emos', '3p': stem + 'em' };
    return { '1s': stem + 'o', '3s': stem + 'e', '1p': stem + 'imos', '3p': stem + 'em' };
  };
  const past = (inf) => {
    const stem = inf.slice(0, -2), end = inf.slice(-2);
    const s1 = stem.endsWith('g') && end === 'ar' ? stem + 'u' : stem.endsWith('c') && end === 'ar' ? stem.slice(0, -1) + 'qu' : stem.endsWith('ç') && end === 'ar' ? stem.slice(0, -1) + 'c' : stem; // pagar → paguei, ficar → fiquei
    if (end === 'ar') return { '1s': s1 + 'ei', '3s': stem + 'ou', '1p': stem + 'amos', '3p': stem + 'aram' };
    if (end === 'er') return { '1s': stem + 'i', '3s': stem + 'eu', '1p': stem + 'emos', '3p': stem + 'eram' };
    return { '1s': stem + 'i', '3s': stem + 'iu', '1p': stem + 'imos', '3p': stem + 'iram' };
  };
  const IRR = {
    ser: { '1s': 'sou', '3s': 'é', '1p': 'somos', '3p': 'são' },
    estar: { '1s': 'estou', '3s': 'está', '1p': 'estamos', '3p': 'estão' },
    ter: { '1s': 'tenho', '3s': 'tem', '1p': 'temos', '3p': 'têm' },
    ir: { '1s': 'vou', '3s': 'vai', '1p': 'vamos', '3p': 'vão' },
    fazer: { '1s': 'faço', '3s': 'faz', '1p': 'fazemos', '3p': 'fazem' },
    querer: { '1s': 'quero', '3s': 'quer', '1p': 'queremos', '3p': 'querem' },
    poder: { '1s': 'posso', '3s': 'pode', '1p': 'podemos', '3p': 'podem' },
    saber: { '1s': 'sei', '3s': 'sabe', '1p': 'sabemos', '3p': 'sabem' },
    dar: { '1s': 'dou', '3s': 'dá', '1p': 'damos', '3p': 'dão' },
    ver: { '1s': 'vejo', '3s': 'vê', '1p': 'vemos', '3p': 'veem' },
    vir: { '1s': 'venho', '3s': 'vem', '1p': 'vimos', '3p': 'vêm' },
    dizer: { '1s': 'digo', '3s': 'diz', '1p': 'dizemos', '3p': 'dizem' },
  };
  const IRR_PAST = {
    ir: { '1s': 'fui', '3s': 'foi', '1p': 'fomos', '3p': 'foram' },
    fazer: { '1s': 'fiz', '3s': 'fez', '1p': 'fizemos', '3p': 'fizeram' },
    ter: { '1s': 'tive', '3s': 'teve', '1p': 'tivemos', '3p': 'tiveram' },
  };
  /* two wrong forms of the same verb: the other persons, nearest first */
  const otherForms = (table, p, r) => shuffleR(PERS.filter((x) => x !== p).map((x) => table[x]), r);

  const AR = [['falar', ['português', 'inglês', 'um pouco de português']], ['morar', ['em Salvador', 'perto da praia', 'na Bahia']], ['trabalhar', ['muito', 'em casa', 'no hotel']], ['tomar', ['caipirinha', 'um café', 'água de coco']], ['comprar', ['frutas', 'uma rede', 'água']], ['viajar', ['muito', 'para Salvador', 'de ônibus']], ['nadar', ['no mar', 'todo dia', 'na piscina natural']], ['dançar', ['samba', 'forró', 'na festa']], ['cozinhar', ['bem', 'em casa', 'moqueca']], ['estudar', ['português', 'à noite', 'com o aplicativo']], ['descansar', ['na rede', 'depois do almoço', 'na praia']], ['visitar', ['o Pelourinho', 'a ilha', 'os amigos']], ['gostar', ['de praia', 'de moqueca', 'de música']], ['precisar', ['de ajuda', 'de um táxi', 'de dinheiro']]];
  const ERIR = [['comer', ['peixe', 'moqueca', 'acarajé']], ['beber', ['água de coco', 'cerveja', 'suco']], ['vender', ['artesanato', 'frutas', 'cocos']], ['entender', ['português', 'tudo', 'um pouco']], ['aprender', ['português', 'a nadar', 'samba']], ['escrever', ['uma mensagem', 'cartões-postais', 'no caderno']], ['correr', ['na praia', 'de manhã', 'todo dia']], ['abrir', ['a janela', 'a loja às nove', 'uma conta']], ['partir', ['amanhã', 'cedo', 'à noite']], ['dividir', ['a conta', 'o táxi', 'a pizza']], ['assistir', ['ao jogo', 'ao show', 'à novela']], ['decidir', ['hoje', 'rápido', 'juntos']]];

  /* ---------- nouns: word, gender, plural ---------- */
  const N = [['praia', 'f', 'praias'], ['barco', 'm', 'barcos'], ['casa', 'f', 'casas'], ['hotel', 'm', 'hotéis'], ['mesa', 'f', 'mesas'], ['cerveja', 'f', 'cervejas'], ['suco', 'm', 'sucos'], ['dia', 'm', 'dias'], ['mapa', 'm', 'mapas'], ['mão', 'f', 'mãos'], ['problema', 'm', 'problemas'], ['cidade', 'f', 'cidades'], ['mar', 'm', 'mares'], ['ilha', 'f', 'ilhas'], ['rua', 'f', 'ruas'], ['igreja', 'f', 'igrejas'], ['restaurante', 'm', 'restaurantes'], ['pousada', 'f', 'pousadas'], ['café', 'm', 'cafés'], ['garrafa', 'f', 'garrafas'], ['chave', 'f', 'chaves'], ['quarto', 'm', 'quartos'], ['janela', 'f', 'janelas'], ['livro', 'm', 'livros'], ['flor', 'f', 'flores'], ['sol', 'm', 'sóis'], ['peixe', 'm', 'peixes'], ['fruta', 'f', 'frutas'], ['coco', 'm', 'cocos'], ['animal', 'm', 'animais'], ['papel', 'm', 'papéis'], ['cor', 'f', 'cores'], ['mulher', 'f', 'mulheres'], ['país', 'm', 'países'], ['homem', 'm', 'homens'], ['viagem', 'f', 'viagens'], ['limão', 'm', 'limões'], ['avião', 'm', 'aviões'], ['estação', 'f', 'estações'], ['pão', 'm', 'pães'], ['irmão', 'm', 'irmãos'], ['ônibus', 'm', 'ônibus'], ['luz', 'f', 'luzes'], ['rapaz', 'm', 'rapazes'], ['jornal', 'm', 'jornais'], ['farol', 'm', 'faróis'], ['nuvem', 'f', 'nuvens'], ['jardim', 'm', 'jardins'], ['som', 'm', 'sons'], ['mês', 'm', 'meses'], ['canção', 'f', 'canções'], ['alemão', 'm', 'alemães'], ['cadeira', 'f', 'cadeiras'], ['toalha', 'f', 'toalhas'], ['festa', 'f', 'festas'], ['carro', 'm', 'carros'], ['cachorro', 'm', 'cachorros'], ['lua', 'f', 'luas'], ['montanha', 'f', 'montanhas'], ['voz', 'f', 'vozes']];
  const art = (g, pl) => (g === 'm' ? (pl ? 'os' : 'o') : (pl ? 'as' : 'a'));
  const indef = (g) => (g === 'm' ? 'um' : 'uma');
  const two = (g) => (g === 'm' ? 'dois' : 'duas');
  const fakePlurals = (w, right) => {
    const c = [w + 's', w + 'es', w];
    if (/ão$/.test(w)) c.unshift(w.replace(/ão$/, 'ões'), w.replace(/ão$/, 'ães'), w.replace(/ão$/, 'ãos'));
    if (/l$/.test(w)) c.unshift(w.replace(/l$/, 'is'), w + 's');
    if (/m$/.test(w)) c.unshift(w + 's', w.replace(/m$/, 'ns'));
    if (/s$/.test(w)) c.unshift(w + 'es', w + 'ses');
    return c.filter((x) => x !== right);
  };

  /* ---------- generators: each returns a pool of questions ---------- */
  const G = {};

  G['ser-estar'] = (r) => {
    const preds = [
      ['ser', 'de Salvador', 'origin'], ['ser', 'dos Estados Unidos', 'origin'], ['ser', 'do Canadá', 'origin'], ['ser', 'de Nova York', 'origin'],
      ['ser', ['muito gentil', 'muito gentis'], 'character'], ['ser', ['inteligente', 'inteligentes'], 'character'], ['ser', ['alegre', 'alegres'], 'personality'],
      ['estar', 'na praia', 'location now'], ['estar', 'no hotel', 'location now'], ['estar', 'em casa', 'location now'], ['estar', 'em Salvador hoje', 'location now'], ['estar', 'na pousada', 'location now'],
      ['estar', ['feliz hoje', 'felizes hoje'], 'feeling now'], ['estar', 'com fome', 'feeling now'], ['estar', 'com sede', 'feeling now'], ['estar', 'com calor', 'feeling now'],
    ];
    const out = [];
    SUBJ.forEach(([sub, p]) => preds.forEach(([verb, pred, use]) => {
      const pr = Array.isArray(pred) ? (p === '1p' || p === '3p' ? pred[1] : pred[0]) : pred;
      const other = verb === 'ser' ? 'estar' : 'ser';
      const right = IRR[verb][p];
      out.push(Q(`${sub} ___ ${pr}.`, right, [IRR[other][p], otherForms(IRR[verb], p, r)[0]], `${cap(use)} uses ${verb}: ${low(sub)} ${right}.`));
    }));
    return out;
  };

  G.articles = (r) => {
    const out = [];
    N.forEach(([w, g, pl]) => {
      const exc = (g === 'm' && /a$/.test(w)) || (g === 'f' && !/a$/.test(w)) ? ` (watch out — ${w} is ${g === 'm' ? 'masculine' : 'feminine'} even though it ends in -${w.slice(-1)})` : '';
      out.push(Q(`___ ${w} (the)`, art(g), [art(g === 'm' ? 'f' : 'm'), art(g, true)], `${cap(w)} is ${g === 'm' ? 'masculine' : 'feminine'}: ${art(g)} ${w}.${exc}`));
      if (pl !== w) out.push(Q(`___ ${pl} (the, plural)`, art(g, true), [art(g === 'm' ? 'f' : 'm', true), art(g)], `Plural ${g === 'm' ? 'masculine' : 'feminine'}: ${art(g, true)} ${pl}.`));
      out.push(Q(`___ ${w} (a / an)`, indef(g), [indef(g === 'm' ? 'f' : 'm'), art(g)], `${cap(w)} is ${g === 'm' ? 'masculine' : 'feminine'}: ${indef(g)} ${w}.`));
    });
    return out;
  };

  G.plurals = (r) => {
    const out = [];
    N.forEach(([w, g, pl]) => {
      const rule = pl === w ? 'Words ending in an unstressed -s stay the same' : /ões$|ães$|ãos$/.test(pl) ? `-ão words have irregular plurals: ${w} → ${pl}` : /is$/.test(pl) && /l$/.test(w) ? `-l becomes -is: ${w} → ${pl}` : /ns$/.test(pl) ? `-m becomes -ns: ${w} → ${pl}` : /es$/.test(pl) && !/es$/.test(w + 's') ? `Words ending in -r, -z or a stressed -s add -es: ${w} → ${pl}` : `Add -s: ${w} → ${pl}`;
      out.push(Q(`${indef(g)} ${w} → ${two(g)} ___`, pl, fakePlurals(w, pl), `${rule}.`));
    });
    const adj = [['praia', 'f', 'bonita', 'bonitas'], ['barco', 'm', 'grande', 'grandes'], ['hotel', 'm', 'caro', 'caros'], ['cidade', 'f', 'linda', 'lindas'], ['rua', 'f', 'tranquila', 'tranquilas'], ['peixe', 'm', 'fresco', 'frescos'], ['suco', 'm', 'gelado', 'gelados'], ['pousada', 'f', 'charmosa', 'charmosas'], ['quarto', 'm', 'confortável', 'confortáveis'], ['ilha', 'f', 'especial', 'especiais'], ['flor', 'f', 'vermelha', 'vermelhas'], ['coco', 'm', 'verde', 'verdes'], ['festa', 'f', 'animada', 'animadas'], ['dia', 'm', 'feliz', 'felizes'], ['mar', 'm', 'azul', 'azuis']];
    const plOf = Object.fromEntries(N.map(([w, , p]) => [w, p]));
    adj.forEach(([w, g, a, ap]) => {
      const wrongs = [a, ap.endsWith('as') ? ap.replace(/as$/, 'os') : ap.endsWith('os') ? ap.replace(/os$/, 'as') : a + 's', a + 'es'];
      out.push(Q(`${art(g)} ${w} ${a} → ${art(g, true)} ${plOf[w]} ___`, ap, wrongs, `Adjectives agree with the noun in number${/is$/.test(ap) ? ' (and -l becomes -is)' : ''}: ${art(g, true)} ${plOf[w]} ${ap}.`));
    });
    return out;
  };

  const presentPool = (verbs, r, label) => {
    const out = [];
    verbs.forEach(([inf, comps]) => {
      const t = reg(inf);
      SUBJ.forEach(([sub, p], si) => {
        const comp = comps[si % comps.length];
        const wrong = otherForms(t, p, r);
        if (p === '1p' && !inf.endsWith('ar')) wrong.unshift(inf.endsWith('er') ? t['1p'].replace(/emos$/, 'imos') : t['1p'].replace(/imos$/, 'emos'));
        const note = sub === 'A gente' ? ' “A gente” takes the same form as ele/ela.' : sub === 'Você' ? ' Você takes the same form as ele/ela.' : '';
        out.push(Q(`${sub} ___ ${comp}. (${inf})`, t[p], wrong, `${label}, ${NAME[p]} → -${t[p].slice(inf.length - 2)}: ${t[p]}.${note}`));
      });
    });
    return out;
  };
  G['ar-verbs'] = (r) => presentPool(AR, r, '-ar verbs');
  G['er-ir-verbs'] = (r) => presentPool(ERIR, r, '-er/-ir verbs');

  G.irregular = (r) => {
    const uses = [['ter', ['uma reserva', 'dois filhos', 'tempo hoje']], ['ir', ['à praia', 'ao mercado', 'para Salvador']], ['fazer', ['um passeio', 'compras', 'a reserva']], ['querer', ['um café', 'água de coco', 'ir à praia']], ['poder', ['pagar com cartão', 'ajudar', 'entrar']], ['saber', ['nadar', 'o caminho', 'falar inglês']], ['dar', ['uma gorjeta', 'um presente', 'aulas de surfe']], ['ver', ['o pôr do sol', 'o mar da janela', 'a novela']], ['vir', ['à festa', 'de Nova York', 'amanhã']], ['dizer', ['obrigado', 'a verdade', 'tchau']]];
    const out = [];
    uses.forEach(([inf, comps]) => SUBJ.forEach(([sub, p], si) => {
      const t = IRR[inf];
      out.push(Q(`${sub} ___ ${comps[si % comps.length]}. (${inf})`, t[p], [...otherForms(t, p, r), reg(inf)[p]], `${cap(inf)} is irregular — ${NAME[p]}: ${t[p]}.`));
    }));
    return out;
  };

  G.future = (r) => {
    const out = [];
    const verbs = AR.concat(ERIR).filter(([inf]) => !['gostar', 'precisar'].includes(inf));
    verbs.forEach(([inf, comps], vi) => SUBJ.forEach(([sub, p], si) => {
      const comp = comps[si % comps.length];
      if ((vi + si) % 2 === 0) out.push(Q(`Amanhã ${low(sub)} ___ ${inf} ${comp}. (ir)`, IRR.ir[p], otherForms(IRR.ir, p, r), `Future = ir + infinitive. ${cap(NAME[p])}: ${IRR.ir[p]} ${inf}.`));
      else out.push(Q(`${sub} ${IRR.ir[p]} ___ ${comp}. (${inf})`, inf, [reg(inf)[p], past(inf)[p], reg(inf)['3s']], `After ir, the second verb stays in the infinitive: ${IRR.ir[p]} ${inf}.`));
    }));
    return out;
  };

  G.contractions = (r) => {
    const places = [['praia', 'f'], ['hotel', 'm'], ['mercado', 'm'], ['restaurante', 'm'], ['ilha', 'f'], ['cidade', 'f'], ['Pelourinho', 'm'], ['Bahia', 'f'], ['igreja', 'f'], ['pousada', 'f'], ['barco', 'm'], ['rua', 'f'], ['praias', 'fp'], ['hotéis', 'mp'], ['ilhas', 'fp'], ['restaurantes', 'mp']];
    const EM = { m: 'no', f: 'na', mp: 'nos', fp: 'nas' }, DE = { m: 'do', f: 'da', mp: 'dos', fp: 'das' }, A = { m: 'ao', f: 'à', mp: 'aos', fp: 'às' };
    const ART = { m: 'o', f: 'a', mp: 'os', fp: 'as' };
    const flip = { m: 'f', f: 'm', mp: 'fp', fp: 'mp' }, num = { m: 'mp', f: 'fp', mp: 'm', fp: 'f' };
    const out = [];
    places.forEach(([w, g]) => {
      out.push(Q(`Eu estou ___ ${w}. (em + the)`, EM[g], [EM[flip[g]], EM[num[g]], `em ${ART[g]}`], `em + ${ART[g]} = ${EM[g]}: ${EM[g]} ${w}.`));
      out.push(Q(`Nós jantamos ___ ${w}. (em + the)`, EM[g], [EM[num[g]], EM[flip[g]]], `em + ${ART[g]} = ${EM[g]}.`));
      out.push(Q(`Eu gosto ___ ${w}. (de + the)`, DE[g], [DE[flip[g]], DE[num[g]], `de ${ART[g]}`], `gostar de + ${ART[g]} = ${DE[g]}: gosto ${DE[g]} ${w}.`));
      out.push(Q(`Amanhã eu vou ___ ${w}. (a + the)`, A[g], [A[flip[g]], A[num[g]]], `a + ${ART[g]} = ${A[g]}: vou ${A[g]} ${w}.`));
      out.push(Q(`Nós chegamos ___ ${w}. (a + the)`, A[g], [A[num[g]], A[flip[g]]], `chegar a + ${ART[g]} = ${A[g]}: chegamos ${A[g]} ${w}.`));
      out.push(Q(`A foto ___ ${w} é linda. (de + the)`, DE[g], [DE[num[g]], DE[flip[g]]], `de + ${ART[g]} = ${DE[g]}: a foto ${DE[g]} ${w}.`));
    });
    return out;
  };

  G.questions = (r) => {
    const out = [];
    const add = (word, frames, wrong, en) => frames.forEach((f) => out.push(Q(`___ ${f}`, word, wrong, `${word} = ${en}.`)));
    add('Quanto', ['custa a rede? (How much)', 'custa o suco? (How much)', 'custa a passagem? (How much)', 'custa o quarto? (How much)', 'custa a caipirinha? (How much)', 'é o passeio? (How much)', 'custa o protetor solar? (How much)', 'custa a corrida? (How much)', 'é a entrada? (How much)', 'custa o guarda-sol? (How much)', 'custa a água de coco? (How much)', 'é a diária? (How much)', 'custa o acarajé? (How much)', 'custa o ingresso? (How much)', 'é o táxi até o aeroporto? (How much)'], ['Onde', 'Quem'], 'how much');
    add('Onde', ['fica a rodoviária? (Where)', 'fica o banheiro? (Where)', 'fica a praia? (Where)', 'fica a farmácia? (Where)', 'fica o hotel? (Where)', 'fica o ponto de ônibus? (Where)', 'você mora? (Where)', 'fica o Pelourinho? (Where)', 'tem um caixa eletrônico? (Where)', 'fica o porto? (Where)', 'fica o mercado? (Where)', 'fica a saída? (Where)', 'você comprou isso? (Where)', 'vocês estão hospedados? (Where)', 'fica a parada do barco? (Where)'], ['Quanto', 'Quem'], 'where');
    add('Quando', ['sai o ônibus? (When)', 'sai o barco? (When)', 'chega o catamarã? (When)', 'abre o mercado? (When)', 'começa a festa? (When)', 'você volta? (When)', 'fecha o restaurante? (When)', 'é o show? (When)', 'chega o voo? (When)', 'vocês viajam? (When)', 'a maré baixa? (When)', 'você chegou? (When)', 'abre a farmácia? (When)', 'passa o próximo ônibus? (When)'], ['Quem', 'Qual'], 'when');
    add('Como', ['chego ao Pelourinho? (How)', 'chego à praia? (How)', 'se diz “thank you”? (How)', 'você está? (How)', 'chego ao aeroporto? (How)', 'funciona isso? (How)', 'se chama este prato? (How)', 'eu pago? (How)', 'chego à rodoviária? (How)', 'foi a viagem? (How)', 'eu chego ao porto? (How)', 'se fala “beach” em português? (How)', 'está o tempo hoje? (How)', 'faço a reserva? (How)'], ['Quem', 'Quanto'], 'how');
    add('Quem', ['é aquele homem? (Who)', 'é a guia? (Who)', 'é o dono? (Who)', 'vai com você? (Who)', 'fala inglês aqui? (Who)', 'é ela? (Who)', 'paga a conta? (Who)', 'cozinha hoje? (Who)', 'vai dirigir? (Who)', 'chegou primeiro? (Who)', 'tem a chave? (Who)'], ['Quando', 'Onde'], 'who');
    add('Qual', ['é o seu nome? (What)', 'é o seu telefone? (What)', 'é a senha do Wi-Fi? (What)', 'é o seu e-mail? (What)', 'é o melhor restaurante? (Which)', 'é a praia mais bonita? (Which)', 'é o seu quarto? (Which)', 'é o seu hotel? (Which)', 'é o seu prato favorito? (What)', 'é a melhor época para visitar? (What)', 'é o endereço? (What)'], ['Quem', 'Quando'], 'which / what (with ser)');
    add('O que', ['você quer beber? (What)', 'você recomenda? (What)', 'significa isso? (What)', 'vocês vão fazer amanhã? (What)', 'é isso? (What)', 'tem para comer? (What)', 'aconteceu? (What)', 'você comprou? (What)', 'você quer fazer hoje? (What)', 'ela disse? (What)', 'vocês vão comer? (What)'], ['Quem', 'Onde'], 'what');
    return out;
  };

  G.pronouns = (r) => {
    const out = [];
    // a gente vs nós vs vocês: verb agreement
    AR.concat(ERIR).forEach(([inf, comps]) => {
      const t = reg(inf);
      out.push(Q(`A gente ___ ${comps[0]}. (${inf})`, t['3s'], [t['1p'], t['3p']], `“A gente” means “we” but takes the ele/ela form: a gente ${t['3s']}.`));
      out.push(Q(`Vocês ___ ${comps[1]}? (${inf})`, t['3p'], [t['3s'], t['1p']], `Vocês takes the plural form: vocês ${t['3p']}.`));
    });
    // where não goes
    [['Eu', 'falo', 'espanhol'], ['Ela', 'come', 'carne'], ['Nós', 'temos', 'carro'], ['Eles', 'moram', 'aqui'], ['Eu', 'entendo', 'inglês'], ['A gente', 'quer', 'peixe'], ['Você', 'gosta', 'de samba'], ['Eu', 'sei', 'nadar'], ['Ele', 'bebe', 'cerveja'], ['Nós', 'vamos', 'à festa'], ['Eu', 'preciso', 'de ajuda'], ['Elas', 'trabalham', 'hoje'], ['Eu', 'tenho', 'dinheiro'], ['Você', 'pode', 'entrar'], ['Ela', 'fala', 'inglês'], ['Nós', 'gostamos', 'de chuva'], ['Eu', 'quero', 'gelo'], ['Eles', 'vendem', 'cartão-postal'], ['Ele', 'mora', 'longe'], ['A gente', 'precisa', 'de táxi']].forEach(([s, v, c]) => {
      out.push({ t: 'choice', q: `Make it negative: “${s} ${v} ${c}.”`, o: [`${s} não ${v} ${c}.`, `${s} ${v} não ${c}.`, `Não ${low(s)} ${v} ${c}.`], a: 0, why: 'Não goes right before the verb.' });
    });
    // choosing the pronoun
    [['___ é minha esposa. (She)', 'Ela', ['Ele', 'Eu']], ['___ é meu marido. (He)', 'Ele', ['Ela', 'Eu']], ['___ sou americano. (I)', 'Eu', ['Ele', 'Nós']], ['___ somos amigos. (We)', 'Nós', ['Eles', 'A gente']], ['___ são da Bahia. (They)', 'Eles', ['Ele', 'Nós']], ['___ estão de férias. (You all)', 'Vocês', ['Você', 'Nós']], ['___ fala português? (You)', 'Você', ['Vocês', 'Eu']], ['___ chegou ontem. (He)', 'Ele', ['Eles', 'Eu']], ['___ moram em Salvador. (They, women)', 'Elas', ['Ela', 'Nós']], ['___ vai à praia. (We, informal)', 'A gente', ['Nós', 'Eles']], ['___ estou cansado. (I)', 'Eu', ['Ele', 'Você']], ['___ trabalha aqui. (She)', 'Ela', ['Elas', 'Eu']]].forEach(([q, a, w]) => out.push(Q(q, a, w, `${a} matches the verb form and the English hint.`)));
    return out;
  };

  G.past = (r) => {
    const out = [];
    const verbs = [['comprar', 'uma rede'], ['visitar', 'o Pelourinho'], ['nadar', 'no mar'], ['jantar', 'no hotel'], ['pegar', 'o barco das nove'], ['dançar', 'samba'], ['pagar', 'a conta'], ['ficar', 'na pousada'], ['comer', 'acarajé'], ['beber', 'água de coco'], ['vender', 'o carro'], ['entender', 'tudo'], ['abrir', 'a janela'], ['partir', 'cedo'], ['dividir', 'a conta'], ['assistir', 'ao show']];
    verbs.forEach(([inf, comp], vi) => SUBJ.forEach(([sub, p], si) => {
      if ((vi + si) % 2) return;
      const t = past(inf);
      out.push(Q(`Ontem ${low(sub)} ___ ${comp}. (${inf})`, t[p], [...otherForms(t, p, r), reg(inf)[p]], `Past of -${inf.slice(-2)} verbs, ${NAME[p]}: ${t[p]}.`));
    }));
    [['ir', 'à praia'], ['ir', 'a Salvador'], ['fazer', 'um passeio'], ['fazer', 'compras'], ['ter', 'um dia lindo'], ['ter', 'sorte']].forEach(([inf, comp], vi) => SUBJ.forEach(([sub, p], si) => {
      if ((vi + si) % 2) return;
      const t = IRR_PAST[inf];
      out.push(Q(`Ontem ${low(sub)} ___ ${comp}. (${inf})`, t[p], [...otherForms(t, p, r), IRR[inf][p]], `${cap(inf)} is irregular in the past — ${NAME[p]}: ${t[p]}.`));
    }));
    return out;
  };

  /* ---------- build 5 sets of 15 for each lesson ---------- */
  const SETS = 5, PER = 15;
  LEARN.level2.forEach((u) => {
    const r = rng('travelbahia-' + u.id);
    const seen = new Set(u.exercises.map((e) => e.q));
    const pool = shuffleR((G[u.id] ? G[u.id](r) : []).filter((e) => e && !seen.has(e.q) && seen.add(e.q)), r);
    const all = u.exercises.concat(pool).slice(0, SETS * PER);
    u.sets = [];
    for (let i = 0; i < SETS; i++) u.sets.push(all.slice(i * PER, (i + 1) * PER));
  });
})();
