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
  const ERIR = [['comer', ['peixe', 'moqueca', 'acarajé']], ['beber', ['água de coco', 'cerveja', 'suco']], ['vender', ['artesanato', 'frutas', 'cocos']], ['entender', ['português', 'tudo', 'um pouco']], ['aprender', ['português', 'a nadar', 'samba']], ['escrever', ['uma mensagem', 'cartões-postais', 'no caderno']], ['correr', ['na praia', 'de manhã', 'todo dia']], ['abrir', ['a janela', 'a loja às nove', 'uma conta']], ['partir', ['amanhã', 'cedo', 'à noite']], ['dividir', ['a conta', 'o táxi', 'a pizza']], ['assistir', ['ao jogo', 'ao show', 'à novela']], ['decidir', ['hoje', 'rápido', 'com calma']]];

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

  /* ---------- "The 12 most common verbs": one lesson, one 15-question practice session per verb ----------
     Each session: 6 present-tense forms, 4 past-tense forms, 3 translations, 2 usage questions. */
  const V = (inf, en, use, ex, tip, pres, pst, comps, extra) => ({ inf, en, use, ex, tip, pres, pst, comps, extra });
  const T = (a) => ({ '1s': a[0], '3s': a[1], '1p': a[2], '3p': a[3] });
  const VERBS = [
    V('ser', 'to be — who or what someone or something is', 'Identity, origin, nationality, job, personality, what something is like, and telling the time.', [['Eu sou dos Estados Unidos.', 'I’m from the United States.'], ['São três horas.', 'It’s three o’clock.']], 'The past of ser is the same as the past of ir: fui can mean “I was” or “I went”.',
      ['sou', 'é', 'somos', 'são'], ['fui', 'foi', 'fomos', 'foram'],
      ['dos Estados Unidos', 'de Salvador', 'do Canadá', 'da Bahia', 'de Nova York', 'de Chicago'], [
        ['Ontem a festa ___ incrível.', 'foi', ['é', 'foram'], 'Ser in the past, ela / a festa: foi.'],
        ['Ano passado nós ___ vizinhos.', 'fomos', ['somos', 'foram'], 'Ser in the past, nós: fomos.'],
        ['Ontem ___ meu aniversário.', 'foi', ['é', 'fui'], 'Ser in the past: foi.'],
        ['Os shows ontem ___ ótimos.', 'foram', ['são', 'foi'], 'Ser in the past, eles: foram.'],
        ['I’m from the United States.', 'Eu sou dos Estados Unidos.', ['Eu estou dos Estados Unidos.', 'Eu é dos Estados Unidos.'], 'Origin always uses ser: eu sou.'],
        ['It’s three o’clock.', 'São três horas.', ['Estão três horas.', 'É três horas.'], 'Time uses ser, plural from two o’clock on: são três horas.'],
        ['She is a doctor.', 'Ela é médica.', ['Ela está médica.', 'Ela são médica.'], 'Jobs use ser, without “a”: ela é médica.'],
        ['Eu ___ americano. (ser or estar?)', 'sou', ['estou', 'somos'], 'Nationality is permanent, so ser.'],
        ['O hotel ___ muito bonito. (what it’s like: ser or estar?)', 'é', ['está', 'são'], 'Describing what something is like uses ser.'],
      ]),
    V('estar', 'to be — how or where someone is right now', 'Location, feelings, moods and temporary states.', [['Estou na praia.', 'I’m at the beach.'], ['Ela está cansada.', 'She’s tired.']], 'In everyday speech Brazilians shorten it: tô, tá, tamos, tão.',
      ['estou', 'está', 'estamos', 'estão'], ['estive', 'esteve', 'estivemos', 'estiveram'],
      ['na praia', 'com fome', 'em casa', 'de férias', 'no hotel', 'em Salvador'], [
        ['Ontem eu ___ em Morro de São Paulo.', 'estive', ['estou', 'esteve'], 'Estar in the past, eu: estive.'],
        ['Ano passado nós ___ na Bahia.', 'estivemos', ['estamos', 'estiveram'], 'Estar in the past, nós: estivemos.'],
        ['Ontem ela ___ no hotel o dia todo.', 'esteve', ['está', 'estive'], 'Estar in the past, ela: esteve.'],
        ['Semana passada eles ___ no Rio.', 'estiveram', ['estão', 'esteve'], 'Estar in the past, eles: estiveram.'],
        ['Where are you?', 'Onde você está?', ['Onde você é?', 'Onde você estou?'], 'Where someone is uses estar.'],
        ['The water is cold today.', 'A água está fria hoje.', ['A água é fria hoje.', 'A água estão fria hoje.'], 'A temporary state uses estar.'],
        ['We’re on vacation.', 'Nós estamos de férias.', ['Nós somos de férias.', 'Nós está de férias.'], 'De férias is a temporary state: estamos de férias.'],
        ['Nós ___ na praia agora. (ser or estar?)', 'estamos', ['somos', 'estão'], 'Where you are right now uses estar.'],
        ['Eu ___ com sede. (ser or estar?)', 'estou', ['sou', 'está'], 'Com fome, com sede and com calor always use estar.'],
      ]),
    V('ter', 'to have — and “there is / there are”', 'Owning things, age, and in everyday speech “there is”. Ter que + verb means “to have to”.', [['Tenho 30 anos.', 'I’m 30.'], ['Tem uma farmácia aqui perto?', 'Is there a pharmacy near here?']], 'Eles têm (with a hat accent) sounds the same as ele tem.',
      ['tenho', 'tem', 'temos', 'têm'], ['tive', 'teve', 'tivemos', 'tiveram'],
      ['uma reserva', 'dois filhos', 'tempo hoje', 'um carro', 'uma pergunta', 'muitos amigos aqui'], [
        ['Ontem eu ___ um dia ótimo.', 'tive', ['tenho', 'teve'], 'Ter in the past, eu: tive.'],
        ['Ontem nós ___ sorte com o tempo.', 'tivemos', ['temos', 'tiveram'], 'Ter in the past, nós: tivemos.'],
        ['Ontem ela ___ uma ideia ótima.', 'teve', ['tem', 'tive'], 'Ter in the past, ela: teve.'],
        ['Ontem eles ___ um problema com o voo.', 'tiveram', ['têm', 'teve'], 'Ter in the past, eles: tiveram.'],
        ['Is there a pharmacy near here?', 'Tem uma farmácia aqui perto?', ['Está uma farmácia aqui perto?', 'É uma farmácia aqui perto?'], 'In spoken Brazilian Portuguese, tem also means “there is / there are”.'],
        ['I’m 30 years old.', 'Eu tenho 30 anos.', ['Eu sou 30 anos.', 'Eu estou 30 anos.'], 'Age uses ter: tenho 30 anos.'],
        ['We have a reservation.', 'Nós temos uma reserva.', ['Nós tenho uma reserva.', 'Nós somos uma reserva.'], 'Ter, nós: temos.'],
        ['Eu ___ que ir agora. (I have to go)', 'tenho', ['sou', 'estou'], 'Ter que + verb = to have to: tenho que ir.'],
        ['Quantos anos você ___? (How old are you?)', 'tem', ['é', 'está'], 'Age uses ter: quantos anos você tem?'],
      ]),
    V('ir', 'to go', 'Going somewhere, and ir + infinitive for plans — the everyday way to talk about the future.', [['Vou à praia.', 'I’m going to the beach.'], ['Vamos comer!', 'Let’s eat!']], 'Vamos also means “let’s”. The past of ir is the same as the past of ser.',
      ['vou', 'vai', 'vamos', 'vão'], ['fui', 'foi', 'fomos', 'foram'],
      ['à praia', 'ao mercado', 'para Salvador', 'de ônibus', 'ao Pelourinho', 'embora amanhã'], [
        ['Ontem eu ___ à praia.', 'fui', ['vou', 'foi'], 'Ir in the past, eu: fui.'],
        ['Ontem nós ___ ao Pelourinho.', 'fomos', ['vamos', 'foram'], 'Ir in the past, nós: fomos.'],
        ['Ontem ela ___ para Itacaré.', 'foi', ['vai', 'fui'], 'Ir in the past, ela: foi.'],
        ['Semana passada eles ___ para a Chapada.', 'foram', ['vão', 'foi'], 'Ir in the past, eles: foram.'],
        ['We’re going to eat now.', 'Nós vamos comer agora.', ['Nós vamos comemos agora.', 'Nós vai comer agora.'], 'Ir + infinitive for plans: vamos comer.'],
        ['Let’s go!', 'Vamos!', ['Vou!', 'Vão!'], 'Vamos = let’s go (and also “we go”).'],
        ['Where are you going?', 'Aonde você vai?', ['Aonde você vão?', 'Aonde você vou?'], 'Ir, você: vai.'],
        ['Amanhã eu vou ___. (viajar)', 'viajar', ['viajo', 'viajei'], 'After ir, the next verb stays in the infinitive: vou viajar.'],
        ['Eu vou ___ praia. (to the)', 'à', ['da', 'em'], 'Ir + a + a = à: vou à praia.'],
      ]),
    V('fazer', 'to do / to make', 'Activities, cooking and plans. Faz + time means “it’s been” or “ago”.', [['O que você faz?', 'What do you do?'], ['Faz dois anos.', 'It’s been two years.']], 'Faz with time never changes: faz dois anos, never “fazem”.',
      ['faço', 'faz', 'fazemos', 'fazem'], ['fiz', 'fez', 'fizemos', 'fizeram'],
      ['um passeio', 'compras', 'o jantar', 'a reserva', 'exercício', 'uma trilha'], [
        ['Ontem eu ___ um passeio de barco.', 'fiz', ['faço', 'fez'], 'Fazer in the past, eu: fiz.'],
        ['Ontem ela ___ moqueca.', 'fez', ['faz', 'fiz'], 'Fazer in the past, ela: fez.'],
        ['Ontem nós ___ compras no mercado.', 'fizemos', ['fazemos', 'fizeram'], 'Fazer in the past, nós: fizemos.'],
        ['Ontem eles ___ a trilha.', 'fizeram', ['fazem', 'fez'], 'Fazer in the past, eles: fizeram.'],
        ['It’s been two years.', 'Faz dois anos.', ['Fazem dois anos.', 'Está dois anos.'], 'Time that has passed uses faz, always singular.'],
        ['What do you do? (for work)', 'O que você faz?', ['O que você fazer?', 'O que você faço?'], 'Fazer, você: faz.'],
        ['I’ll make the reservation.', 'Eu faço a reserva.', ['Eu faz a reserva.', 'Eu fazo a reserva.'], 'Fazer is irregular, eu: faço.'],
        ['Eu quero ___ uma pergunta. (ask a question)', 'fazer', ['dizer', 'falar'], 'In Portuguese you “make” a question: fazer uma pergunta.'],
        ['Nós vamos ___ uma viagem. (take a trip)', 'fazer', ['tomar', 'ir'], 'You “make” a trip: fazer uma viagem.'],
      ]),
    V('poder', 'can / may', 'Permission and possibility, always followed by an infinitive.', [['Posso pagar com cartão?', 'Can I pay by card?'], ['Você pode me ajudar?', 'Can you help me?']], 'For a skill you learned (“I can swim”), use saber: eu sei nadar.',
      ['posso', 'pode', 'podemos', 'podem'], ['pude', 'pôde', 'pudemos', 'puderam'],
      ['pagar com cartão', 'entrar', 'ajudar', 'nadar aqui', 'ficar mais um dia', 'sair agora'], [
        ['Ontem eu não ___ ir à praia.', 'pude', ['posso', 'pôde'], 'Poder in the past, eu: pude.'],
        ['Ontem ela não ___ vir.', 'pôde', ['pode', 'pude', 'puderam'], 'Poder in the past, ela: pôde — the hat accent tells it apart from pode.'],
        ['Ontem nós não ___ entrar no museu.', 'pudemos', ['podemos', 'puderam'], 'Poder in the past, nós: pudemos.'],
        ['Ontem eles não ___ pegar o barco.', 'puderam', ['podem', 'pôde'], 'Poder in the past, eles: puderam.'],
        ['Can I pay by card?', 'Posso pagar com cartão?', ['Posso pago com cartão?', 'Pode eu pagar com cartão?'], 'Poder + infinitive: posso pagar.'],
        ['Can you help me?', 'Você pode me ajudar?', ['Você posso me ajudar?', 'Você pode ajuda me?'], 'Poder, você: pode + infinitive.'],
        ['You can’t swim here.', 'Não pode nadar aqui.', ['Pode não nadar aqui.', 'Não pode nadando aqui.'], 'Não goes before the verb, and poder takes the infinitive.'],
        ['Eu ___ nadar. (I know how: poder or saber?)', 'sei', ['posso', 'estou'], 'A skill you learned uses saber: eu sei nadar.'],
        ['___ entrar? (May I come in?)', 'Posso', ['Sei', 'Tenho'], 'Asking permission uses poder: posso entrar?'],
      ]),
    V('querer', 'to want', 'Wishes and ordering. Queria (“I’d like”) is the polite way to ask for something.', [['Quero ir à praia.', 'I want to go to the beach.'], ['Queria um café, por favor.', 'I’d like a coffee, please.']], 'In the past, não quis means “refused”: ela não quis comer.',
      ['quero', 'quer', 'queremos', 'querem'], ['quis', 'quis', 'quisemos', 'quiseram'],
      ['um café', 'água de coco', 'ir à praia', 'uma mesa para dois', 'ver o pôr do sol', 'mais tempo'], [
        ['Ontem ela não ___ comer nada.', 'quis', ['quer', 'quiseram'], 'Querer in the past, ela: quis (didn’t want to = refused).'],
        ['Ontem eu não ___ sair do hotel.', 'quis', ['quero', 'quisemos'], 'Querer in the past, eu: quis.'],
        ['Ontem eles não ___ voltar da praia.', 'quiseram', ['querem', 'quis'], 'Querer in the past, eles: quiseram.'],
        ['Ontem nós não ___ pegar o ônibus.', 'quisemos', ['queremos', 'quiseram'], 'Querer in the past, nós: quisemos.'],
        ['I’d like a coconut water, please.', 'Eu queria uma água de coco, por favor.', ['Eu quer uma água de coco, por favor.', 'Eu querer uma água de coco, por favor.'], 'Queria is the polite “I’d like”.'],
        ['Do you want to go to the beach?', 'Você quer ir à praia?', ['Você quer vai à praia?', 'Você quero ir à praia?'], 'Querer + infinitive: quer ir.'],
        ['We want a table for two.', 'Nós queremos uma mesa para dois.', ['Nós quer uma mesa para dois.', 'Nós querem uma mesa para dois.'], 'Querer, nós: queremos.'],
        ['___ um café, por favor. (polite: I’d like)', 'Queria', ['Quer', 'Querer'], 'Queria (I’d like) sounds softer than quero.'],
        ['O que você ___? (What do you want?)', 'quer', ['quero', 'querer'], 'Querer, você: quer.'],
      ]),
    V('saber', 'to know — facts and how to do something', 'Facts, information and skills. For knowing people and places, use conhecer.', [['Não sei.', 'I don’t know.'], ['Você sabe onde fica a rodoviária?', 'Do you know where the bus station is?']], 'In the past, soube usually means “found out”.',
      ['sei', 'sabe', 'sabemos', 'sabem'], ['soube', 'soube', 'soubemos', 'souberam'],
      ['nadar', 'o caminho', 'falar inglês', 'o nome do hotel', 'dançar samba', 'onde fica a praia'], [
        ['Ontem eu ___ da notícia.', 'soube', ['sei', 'sabe'], 'Saber in the past, eu: soube (found out).'],
        ['Ontem ela ___ que o voo atrasou.', 'soube', ['sabe', 'souberam'], 'Saber in the past, ela: soube.'],
        ['Ontem nós ___ que a praia fechou.', 'soubemos', ['sabemos', 'souberam'], 'Saber in the past, nós: soubemos.'],
        ['Ontem eles ___ do acidente.', 'souberam', ['sabem', 'soube'], 'Saber in the past, eles: souberam.'],
        ['I don’t know.', 'Eu não sei.', ['Eu não sabe.', 'Eu não saber.'], 'Saber is irregular, eu: sei.'],
        ['Do you know where the bus station is?', 'Você sabe onde fica a rodoviária?', ['Você sei onde fica a rodoviária?', 'Você sabe onde fico a rodoviária?'], 'Saber, você: sabe.'],
        ['She knows how to dance samba.', 'Ela sabe dançar samba.', ['Ela sabe dança samba.', 'Ela sabe de dançar samba.'], 'Saber + infinitive = know how to.'],
        ['Eu ___ Salvador. (I’ve been there: saber or conhecer?)', 'conheço', ['sei', 'sabe'], 'Places and people use conhecer: conheço Salvador.'],
        ['Eu ___ a resposta. (saber or conhecer?)', 'sei', ['conheço', 'sabe'], 'Facts and information use saber.'],
      ]),
    V('gostar', 'to like — always with “de”', 'Gostar always needs de, which joins the article: do, da, dos, das.', [['Gosto de praia.', 'I like the beach.'], ['Você gostou?', 'Did you like it?']], 'A regular -ar verb: once you know gostar, you know falar, morar, tomar and hundreds more.',
      ['gosto', 'gosta', 'gostamos', 'gostam'], ['gostei', 'gostou', 'gostamos', 'gostaram'],
      ['de praia', 'de moqueca', 'de música baiana', 'de acordar cedo', 'do Pelourinho', 'de forró'], [
        ['Ontem eu ___ muito do passeio.', 'gostei', ['gosto', 'gostou'], 'Gostar in the past, eu: gostei.'],
        ['Ontem ela ___ muito do show.', 'gostou', ['gosta', 'gostei'], 'Gostar in the past, ela: gostou.'],
        ['Ontem vocês ___ do show?', 'gostaram', ['gostam', 'gostou'], 'Gostar in the past, vocês: gostaram.'],
        ['Ontem nós ___ muito da praia.', 'gostamos', ['gostaram', 'gostou'], 'Gostar in the past, nós: gostamos (same as the present).'],
        ['I like the beach.', 'Eu gosto da praia.', ['Eu gosto a praia.', 'Eu gosta da praia.'], 'Gostar always takes de: de + a = da.'],
        ['Did you like it?', 'Você gostou?', ['Você gosta?', 'Você gostei?'], 'Gostar in the past, você: gostou.'],
        ['We like to dance.', 'Nós gostamos de dançar.', ['Nós gostamos dançar.', 'Nós gosta de dançar.'], 'Gostar de + infinitive.'],
        ['Eu gosto ___ samba.', 'de', ['a', 'em'], 'Gostar de + thing.'],
        ['Ela gosta ___ Bahia.', 'da', ['de', 'do'], 'De + a Bahia = da Bahia.'],
      ]),
    V('falar', 'to speak / to talk', 'Languages, talking to someone (com) and about something (de or sobre).', [['Você fala inglês?', 'Do you speak English?'], ['Pode falar mais devagar?', 'Can you speak more slowly?']], 'A regular -ar verb, just like gostar.',
      ['falo', 'fala', 'falamos', 'falam'], ['falei', 'falou', 'falamos', 'falaram'],
      ['português', 'inglês', 'um pouco de português', 'muito rápido', 'com o guia', 'espanhol'], [
        ['Ontem eu ___ com o guia.', 'falei', ['falo', 'falou'], 'Falar in the past, eu: falei.'],
        ['Ontem ela ___ com a família.', 'falou', ['fala', 'falei'], 'Falar in the past, ela: falou.'],
        ['Ontem eles ___ muito na festa.', 'falaram', ['falam', 'falou'], 'Falar in the past, eles: falaram.'],
        ['Ontem nós ___ só em português!', 'falamos', ['falaram', 'falei'], 'Falar in the past, nós: falamos (same as the present).'],
        ['Do you speak English?', 'Você fala inglês?', ['Você falo inglês?', 'Você falar inglês?'], 'Falar, você: fala.'],
        ['Can you speak more slowly?', 'Você pode falar mais devagar?', ['Você pode fala mais devagar?', 'Você pode falando mais devagar?'], 'After poder, use the infinitive: falar.'],
        ['I speak a little Portuguese.', 'Eu falo um pouco de português.', ['Eu falo um pouco português.', 'Eu fala um pouco de português.'], 'Um pouco de + language.'],
        ['Eu vou falar ___ o gerente. (talk to)', 'com', ['a', 'de'], 'Falar com = talk to someone.'],
        ['Nós falamos ___ viagem. (about the)', 'da', ['com a', 'à'], 'Falar de / sobre = talk about: falamos da viagem.'],
      ]),
    V('comer', 'to eat', 'A regular -er verb — the model for beber, vender, entender and many more.', [['Não como carne.', 'I don’t eat meat.'], ['O que você comeu?', 'What did you eat?']], 'Estar + comendo = eating right now: estou comendo.',
      ['como', 'come', 'comemos', 'comem'], ['comi', 'comeu', 'comemos', 'comeram'],
      ['peixe', 'moqueca', 'acarajé', 'muito bem aqui', 'frutas no café da manhã', 'no restaurante'], [
        ['Ontem eu ___ acarajé.', 'comi', ['como', 'comeu'], 'Comer in the past, eu: comi.'],
        ['Ontem ela ___ moqueca de camarão.', 'comeu', ['come', 'comi'], 'Comer in the past, ela: comeu.'],
        ['Ontem nós ___ na praia.', 'comemos', ['comeram', 'comeu'], 'Comer in the past, nós: comemos (same as the present).'],
        ['Ontem eles ___ demais!', 'comeram', ['comem', 'comeu'], 'Comer in the past, eles: comeram.'],
        ['Let’s eat!', 'Vamos comer!', ['Vamos comemos!', 'Vamos come!'], 'After vamos, the verb stays in the infinitive.'],
        ['I don’t eat meat.', 'Eu não como carne.', ['Eu como não carne.', 'Eu não come carne.'], 'Não goes before the verb; eu como.'],
        ['What did you eat?', 'O que você comeu?', ['O que você comi?', 'O que você come?'], 'Comer in the past, você: comeu.'],
        ['Você quer algo para ___? (something to eat)', 'comer', ['come', 'comida'], 'Para + infinitive: algo para comer.'],
        ['Eu estou ___ agora. (eating right now)', 'comendo', ['comer', 'como'], 'Estar + -ndo for right now: estou comendo.'],
      ]),
    V('ver', 'to see / to watch', 'Seeing, and watching a show or TV. To tell someone to look, Brazilians say “Olha!”.', [['Vi golfinhos!', 'I saw dolphins!'], ['Vamos ver o pôr do sol.', 'Let’s watch the sunset.']], 'Careful: nós vimos means both “we saw” (ver) and “we come” (vir).',
      ['vejo', 'vê', 'vemos', 'veem'], ['vi', 'viu', 'vimos', 'viram'],
      ['o mar da janela', 'o pôr do sol', 'a novela', 'muitos turistas', 'o farol daqui', 'tudo'], [
        ['Ontem eu ___ golfinhos!', 'vi', ['vejo', 'viu'], 'Ver in the past, eu: vi.'],
        ['Ontem ela ___ o pôr do sol no Farol.', 'viu', ['vê', 'vi'], 'Ver in the past, ela: viu.'],
        ['Ontem nós ___ um show de samba.', 'vimos', ['vemos', 'viram'], 'Ver in the past, nós: vimos.'],
        ['Ontem eles ___ baleias em Abrolhos.', 'viram', ['veem', 'viu'], 'Ver in the past, eles: viram.'],
        ['I can’t see anything.', 'Eu não vejo nada.', ['Eu vejo não nada.', 'Eu não vê nada.'], 'Ver is irregular, eu: vejo.'],
        ['Did you see the sunset?', 'Você viu o pôr do sol?', ['Você vê o pôr do sol?', 'Você vi o pôr do sol?'], 'Ver in the past, você: viu.'],
        ['We see the sea from the room.', 'Nós vemos o mar do quarto.', ['Nós veem o mar do quarto.', 'Nós vê o mar do quarto.'], 'Ver, nós: vemos.'],
        ['Vamos ___ o pôr do sol. (let’s see)', 'ver', ['vemos', 'vê'], 'After vamos, the verb stays in the infinitive.'],
        ['___! Um golfinho! (Look!)', 'Olha', ['Vê', 'Vejo'], 'To tell someone to look, say “Olha!”.'],
      ]),
  ];
  const SUBJ6 = [['Eu', '1s'], ['Ela', '3s'], ['Nós', '1p'], ['Eles', '3p'], ['Você', '3s'], ['Vocês', '3p']];
  const verbSet = (v) => {
    const r = rng('travelbahia-verb-' + v.inf), pres = T(v.pres);
    const subs = shuffleR(SUBJ6, r);
    const present = v.comps.map((comp, i) => { const [sub, p] = subs[i]; return Q(`${sub} ___ ${comp}. (${v.inf})`, pres[p], otherForms(pres, p, r), `${cap(v.inf)}, ${NAME[p]}: ${pres[p]}.`); });
    return present.concat(v.extra.map(([q, a, w, why]) => Q(q, a, w, why)));
  };
  const table = (v) => `<table><tr><th></th><th>now</th><th>past</th></tr>${PERS.map((p, i) => `<tr><td>${NAME[p]}</td><td>${v.pres[i]}</td><td>${v.pst[i]}</td></tr>`).join('')}</table>`;
  LEARN.level2.unshift({
    id: 'common-verbs', title: 'The 12 most common verbs', blurb: 'Ser, estar, ter, ir and more: what each one means, with its own practice.',
    lesson: `<p>These 12 verbs carry most everyday conversations. Open a verb to see what it means, when to use it and its forms, then train it in its own practice session below.</p><div class="lc-verbs">${VERBS.map((v, i) => `<details class="lc-verb"><summary><span class="lc-verb-n">${i + 1}</span><b>${v.inf}</b><span>${v.en}</span></summary><div class="lc-verb-body"><p>${v.use}</p>${table(v)}<ul>${v.ex.map(([pt, en]) => `<li><b>${pt}</b> — ${en}</li>`).join('')}</ul><p class="lc-verb-tip">${v.tip}</p></div></details>`).join('')}</div>`,
    exercises: [],
    sets: VERBS.map(verbSet),
    setNames: VERBS.map((v) => [v.inf, v.en.split(' — ')[0]]),
  });

})();
