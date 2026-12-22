// The Portuguese concept graph. Every learnable thing is a node: sound
// rules, grammar patterns, function words and content words alike. The
// lesson plan behind the ids is docs/portuguese-brief.md; read it before
// editing this file.
//
// Word concepts unlock their forms gradually: "base" forms are available
// from the word's lesson on, and every other key names the grammar concept
// that makes those forms available once it has been introduced
// (falar's falo, falas... wait for verb-ar-present).

export interface BaseConcept {
  id: string;
  name: string;
  requires: string[];
  frequency: number;
  complexity: number;
}

export interface GrammarConcept extends BaseConcept {
  kind: "grammar" | "pattern";
}

export interface FunctionWordConcept extends BaseConcept {
  kind: "function-word";
  words: string[];
}

export interface WordConcept extends BaseConcept {
  kind: "word";
  pos: "noun" | "verb" | "adj" | "adv" | "other";
  gender?: "m" | "f";
  lesson: string;
  forms: Record<string, string[]>;
}

export type Concept = GrammarConcept | FunctionWordConcept | WordConcept;

export const concepts: Concept[] = [
  // === Module 1: Hearing Portuguese ===
  // Module 1: one sound per concept, in the order the lessons teach them.
  { id: "sound-reduced-a", kind: "pattern", name: "A quiet a is short: the uh in about (casa)", requires: [], frequency: 5, complexity: 2 },
  { id: "stress-rule", kind: "pattern", name: "Stress: a word ending in a plain a, e or o (+s) is loud on the second-to-last syllable", requires: [], frequency: 5, complexity: 2 },
  { id: "stress-last", kind: "pattern", name: "Stress: any other ending is loud on the last syllable", requires: ["stress-rule"], frequency: 5, complexity: 1 },
  { id: "stress-accent", kind: "pattern", name: "Stress: an accent mark puts the loud syllable where the mark is", requires: ["stress-rule"], frequency: 5, complexity: 1 },
  { id: "sound-closed-o", kind: "pattern", name: "A tight o: lips rounded and still, no glide; can sound close to oo (sopa)", requires: [], frequency: 5, complexity: 2 },
  { id: "sound-closed-e", kind: "pattern", name: "A tight e: held still, no glide into ee (mesa)", requires: [], frequency: 5, complexity: 2 },
  { id: "sound-reduced-o", kind: "pattern", name: "A quiet o says oo (bolo)", requires: ["stress-rule"], frequency: 5, complexity: 2 },
  { id: "sound-vanishing-e", kind: "pattern", name: "A quiet e nearly vanishes (sete, telefone)", requires: ["stress-rule"], frequency: 5, complexity: 2 },
  { id: "sound-s-sh", kind: "pattern", name: "s says sh at the end of a word and before most consonants", requires: [], frequency: 5, complexity: 2 },
  { id: "sound-s-z", kind: "pattern", name: "s between two vowels says z", requires: [], frequency: 5, complexity: 1 },
  { id: "sound-tap-r", kind: "pattern", name: "One r between vowels is a quick tap", requires: [], frequency: 5, complexity: 1 },
  { id: "sound-throat-r", kind: "pattern", name: "r at the start of a word, and rr, are said in the throat", requires: ["sound-tap-r"], frequency: 5, complexity: 2 },
  { id: "sound-nasal", kind: "pattern", name: "Nasal vowels: ão, ã, and m/n closing a syllable", requires: [], frequency: 5, complexity: 2 },
  { id: "sound-ç", kind: "pattern", name: "ç says s", requires: [], frequency: 4, complexity: 1 },
  { id: "cognate-ção", kind: "pattern", name: "-tion → -ção (always feminine)", requires: ["sound-nasal", "sound-ç"], frequency: 4, complexity: 1 },
  { id: "sound-dark-l", kind: "pattern", name: "An l that ends a syllable is dark (Portugal)", requires: [], frequency: 5, complexity: 1 },
  { id: "sound-soft-d", kind: "pattern", name: "A d inside a word is soft, close to the th in this (obrigado)", requires: [], frequency: 5, complexity: 1 },
  { id: "obrigado-gender", kind: "pattern", name: "obrigado / obrigada follow the speaker's gender", requires: [], frequency: 5, complexity: 1 },
  // Sounds taught later, with the first word that needs them (see the brief).
  { id: "plural-ções", kind: "pattern", name: "-ção → -ções in the plural", requires: ["cognate-ção", "sound-s-sh"], frequency: 3, complexity: 1 },
  { id: "cognate-dade", kind: "pattern", name: "-ty → -dade (always feminine)", requires: ["stress-rule", "sound-soft-d"], frequency: 4, complexity: 1 },
  { id: "sound-nh", kind: "pattern", name: "nh says ny, as in canyon (vinho)", requires: [], frequency: 4, complexity: 1 },
  { id: "sound-ch", kind: "pattern", name: "ch says sh (chá)", requires: [], frequency: 4, complexity: 1 },
  { id: "sound-zh", kind: "pattern", name: "j, g before e/i, and s before a voiced consonant say zh (hoje, Lisboa)", requires: [], frequency: 4, complexity: 2 },
  { id: "sound-lh", kind: "pattern", name: "lh says ly, as in million (trabalho)", requires: [], frequency: 4, complexity: 1 },

  // === Module 2: You already speak some Portuguese ===
  { id: "é-it-is", kind: "grammar", name: "é - it is (no word for 'it')", requires: [], frequency: 5, complexity: 1 },
  { id: "cognate-vel", kind: "pattern", name: "-ble → -vel (possível)", requires: ["é-it-is"], frequency: 3, complexity: 1 },
  { id: "cognate-al", kind: "pattern", name: "-al → -al (normal)", requires: ["é-it-is"], frequency: 3, complexity: 1 },
  { id: "cognate-ente", kind: "pattern", name: "-ent / -ant → -ente / -ante (importante)", requires: ["é-it-is"], frequency: 4, complexity: 1 },
  { id: "e-and", kind: "function-word", name: "e - and (said 'i'), not é (said 'eh')", words: ["e"], requires: ["é-it-is"], frequency: 5, complexity: 1 },
  { id: "ser-present", kind: "grammar", name: "ser - present (sou, és, é, somos, são)", requires: ["é-it-is"], frequency: 5, complexity: 3 },
  { id: "pronoun-subject", kind: "grammar", name: "Subject pronouns (eu, tu, ele, ela, nós, eles, elas)", requires: ["ser-present"], frequency: 5, complexity: 2 },
  { id: "pronoun-drop", kind: "grammar", name: "Dropping the pronoun (the verb tells you who)", requires: ["pronoun-subject"], frequency: 5, complexity: 2 },
  { id: "de-from", kind: "function-word", name: "de - from, of", words: ["de"], requires: ["ser-present"], frequency: 5, complexity: 1 },
  { id: "adj-gender", kind: "grammar", name: "Adjectives agree: -o / -a (canadiano, canadiana)", requires: ["ser-present"], frequency: 5, complexity: 2 },
  { id: "plural-s", kind: "grammar", name: "Plurals with -s (and -es, -is, -ns after consonants)", requires: ["pronoun-subject"], frequency: 5, complexity: 1 },
  { id: "aqui-here", kind: "function-word", name: "aqui - here", words: ["aqui"], requires: [], frequency: 4, complexity: 1 },
  { id: "não-negation", kind: "function-word", name: "não - not, before the verb", words: ["não"], requires: ["é-it-is"], frequency: 5, complexity: 1 },
  { id: "question-intonation", kind: "pattern", name: "Yes/no questions: the same words with a rising voice", requires: ["ser-present"], frequency: 5, complexity: 1 },
  { id: "echo-answer", kind: "pattern", name: "Answering yes by repeating the verb (Falas? Falo.)", requires: ["question-intonation"], frequency: 4, complexity: 1 },
  { id: "onde-where", kind: "function-word", name: "onde - where", words: ["onde"], requires: [], frequency: 5, complexity: 1 },
  { id: "ficar-location", kind: "grammar", name: "fica - where something is (Onde fica a estação?)", requires: ["onde-where"], frequency: 4, complexity: 1 },
  { id: "article-definite", kind: "grammar", name: "Definite article (o, a, os, as)", requires: ["plural-s"], frequency: 5, complexity: 2 },
  { id: "gender-endings", kind: "pattern", name: "Gender from endings: -o, -a, -ção, -dade, -ema", requires: ["article-definite"], frequency: 5, complexity: 2 },

  // === Module 3: Wanting and having ===
  { id: "queria-polite", kind: "function-word", name: "Queria... - I'd like (the polite request)", words: ["queria"], requires: [], frequency: 5, complexity: 1 },
  { id: "article-indefinite", kind: "grammar", name: "Indefinite article (um, uma, uns, umas)", requires: ["queria-polite"], frequency: 5, complexity: 1 },
  { id: "querer-present", kind: "grammar", name: "querer - present (quero, queres, quer, queremos, querem)", requires: ["pronoun-drop"], frequency: 5, complexity: 3 },
  { id: "ter-present", kind: "grammar", name: "ter - present (tenho, tens, tem, temos, têm)", requires: ["pronoun-drop"], frequency: 5, complexity: 3 },
  { id: "há-existential", kind: "function-word", name: "há - there is / there are", words: ["há"], requires: ["ter-present"], frequency: 5, complexity: 1 },
  { id: "verb-ar-present", kind: "grammar", name: "-ar verbs, present (-o, -as, -a, -amos, -am)", requires: ["pronoun-drop"], frequency: 5, complexity: 3 },
  { id: "infinitive-no-to", kind: "grammar", name: "No 'to': the -r infinitive stands alone (quero falar)", requires: ["querer-present", "verb-ar-present"], frequency: 5, complexity: 2 },
  { id: "mas-but", kind: "function-word", name: "mas - but", words: ["mas"], requires: [], frequency: 5, complexity: 1 },
  { id: "contraction-de", kind: "grammar", name: "de + o/a → do, da, dos, das", requires: ["article-definite", "de-from"], frequency: 5, complexity: 2 },
  { id: "gostar-de", kind: "pattern", name: "gostar de - liking takes de", requires: ["contraction-de", "verb-ar-present"], frequency: 4, complexity: 1 },

  // === Module 4: The verb engine ===
  { id: "verb-er-present", kind: "grammar", name: "-er verbs, present (-o, -es, -e, -emos, -em)", requires: ["verb-ar-present"], frequency: 5, complexity: 2 },
  { id: "ou-or", kind: "function-word", name: "ou - or", words: ["ou"], requires: [], frequency: 4, complexity: 1 },
  { id: "verb-ir-present", kind: "grammar", name: "-ir verbs, present (-o, -es, -e, -imos, -em)", requires: ["verb-er-present"], frequency: 4, complexity: 2 },
  { id: "contraction-em", kind: "grammar", name: "em + o/a → no, na, nos, nas", requires: ["article-definite"], frequency: 5, complexity: 2 },
  { id: "country-article", kind: "pattern", name: "Some countries take the article (o Canadá), most don't (Portugal)", requires: ["contraction-em"], frequency: 3, complexity: 1 },
  { id: "ir-present", kind: "grammar", name: "ir - present (vou, vais, vai, vamos, vão)", requires: ["pronoun-drop"], frequency: 5, complexity: 3 },
  { id: "contraction-a", kind: "grammar", name: "a + o/a → ao, à, aos, às", requires: ["ir-present", "article-definite"], frequency: 5, complexity: 2 },
  { id: "para-for", kind: "function-word", name: "para - for, to (a destination)", words: ["para"], requires: [], frequency: 5, complexity: 1 },
  { id: "fazer-present", kind: "grammar", name: "fazer - present (faço, fazes, faz, fazemos, fazem)", requires: ["verb-er-present"], frequency: 4, complexity: 2 },
  { id: "future-ir", kind: "grammar", name: "Future: ir + infinitive (vou comprar)", requires: ["ir-present", "infinitive-no-to"], frequency: 5, complexity: 2 },
  { id: "estar-present", kind: "grammar", name: "estar - present (estou, estás, está, estamos, estão)", requires: ["pronoun-drop"], frequency: 5, complexity: 3 },
  { id: "ser-vs-estar", kind: "grammar", name: "ser for what something is, estar for where and how it is now", requires: ["ser-present", "estar-present"], frequency: 5, complexity: 3 },
  { id: "estar-a-progressive", kind: "grammar", name: "estar a + infinitive: happening right now (estou a falar)", requires: ["estar-present", "infinitive-no-to"], frequency: 5, complexity: 2 },

  // === Module 5: People ===
  { id: "clitic-enclisis", kind: "grammar", name: "Short pronouns after the verb, with a hyphen (chamo-me)", requires: ["verb-ar-present"], frequency: 5, complexity: 2 },
  { id: "como-how", kind: "function-word", name: "como - how", words: ["como"], requires: [], frequency: 5, complexity: 1 },
  { id: "address-forms", kind: "grammar", name: "Saying 'you': tu, the polite third person, o senhor / a senhora, vocês", requires: ["pronoun-drop"], frequency: 5, complexity: 3 },
  { id: "poder-present", kind: "grammar", name: "poder - present (posso, podes, pode, podemos, podem)", requires: ["infinitive-no-to"], frequency: 5, complexity: 2 },
  { id: "possessive-article", kind: "grammar", name: "Possessives with the article (o meu, a minha, o teu, a tua)", requires: ["article-definite"], frequency: 5, complexity: 3 },
  { id: "com-with", kind: "function-word", name: "com - with", words: ["com"], requires: [], frequency: 5, complexity: 1 },
  { id: "possessive-dele", kind: "grammar", name: "dele, dela - his, her (after the noun)", requires: ["contraction-de", "possessive-article"], frequency: 4, complexity: 2 },
  { id: "small-talk", kind: "pattern", name: "The small words of conversation: pois, então, olha", requires: [], frequency: 4, complexity: 1 },

  // === Module 6: Me, you, him, her ===
  { id: "ver-present", kind: "grammar", name: "ver - present (vejo, vês, vê, vemos, veem)", requires: ["verb-er-present"], frequency: 4, complexity: 2 },
  { id: "object-pronoun-me-te", kind: "grammar", name: "me, te as objects, after the verb (ajuda-me)", requires: ["clitic-enclisis"], frequency: 5, complexity: 2 },
  { id: "object-pronoun-o-a", kind: "grammar", name: "o, a, os, as as objects (conheço-o)", requires: ["object-pronoun-me-te"], frequency: 4, complexity: 3 },
  { id: "clitic-proclisis", kind: "grammar", name: "What pulls the pronoun in front: não, question words, que, também, já", requires: ["object-pronoun-me-te", "não-negation"], frequency: 5, complexity: 3 },
  { id: "indirect-pronoun", kind: "grammar", name: "Indirect pronouns: me, te, lhe, nos, lhes (to me, to you)", requires: ["object-pronoun-o-a"], frequency: 4, complexity: 2 },
  { id: "dar-present", kind: "grammar", name: "dar - present (dou, dás, dá, damos, dão)", requires: ["verb-ar-present"], frequency: 4, complexity: 2 },

  // === Module 7: Time ===
  { id: "past-ar", kind: "grammar", name: "Past of -ar verbs (falei, falaste, falou, falámos, falaram)", requires: ["verb-ar-present"], frequency: 5, complexity: 3 },
  { id: "já-already", kind: "function-word", name: "já - already, yet", words: ["já"], requires: ["past-ar"], frequency: 5, complexity: 1 },
  { id: "past-er-ir", kind: "grammar", name: "Past of -er and -ir verbs (comi, abri)", requires: ["past-ar", "verb-ir-present"], frequency: 5, complexity: 2 },
  { id: "past-irregular", kind: "grammar", name: "Irregular pasts: fui, estive, tive, fiz", requires: ["past-er-ir"], frequency: 5, complexity: 3 },
  { id: "imperfect", kind: "grammar", name: "Imperfect: how things were (-ava, -ia; era, tinha, estava)", requires: ["past-irregular"], frequency: 4, complexity: 3 },
  { id: "imperfect-polite", kind: "pattern", name: "Queria, podia: the imperfect softens a request", requires: ["imperfect", "queria-polite"], frequency: 4, complexity: 1 },
  { id: "past-choice", kind: "pattern", name: "Choosing between the two pasts", requires: ["imperfect"], frequency: 4, complexity: 3 },
  { id: "é-que-question", kind: "pattern", name: "é que in spoken questions (Onde é que moras?)", requires: ["question-intonation"], frequency: 4, complexity: 1 },

  // === Module 8: Living here ===
  { id: "numbers-1-10", kind: "grammar", name: "Numbers 1-10 (um/uma, dois/duas)", requires: ["article-indefinite"], frequency: 5, complexity: 2 },
  { id: "quanto-how-much", kind: "function-word", name: "quanto - how much", words: ["quanto", "quanta", "quantos", "quantas"], requires: ["numbers-1-10"], frequency: 5, complexity: 1 },
  { id: "porque-porquê", kind: "function-word", name: "porque - because (and why, at the start); porquê - why", words: ["porque", "porquê"], requires: [], frequency: 4, complexity: 1 },
  { id: "que-that", kind: "function-word", name: "que - that (acho que...)", words: ["que"], requires: [], frequency: 5, complexity: 1 },
  { id: "saber-present", kind: "grammar", name: "saber - present (sei, sabes, sabe, sabemos, sabem)", requires: ["verb-er-present"], frequency: 4, complexity: 2 },
  { id: "weather-estar", kind: "pattern", name: "Weather with estar (está frio, está a chover)", requires: ["estar-a-progressive"], frequency: 4, complexity: 1 },

  // === Words, by the lesson that introduces them ===
  { id: "pão", kind: "word", name: "pão - bread", pos: "noun", gender: "m", lesson: "m1l6", requires: [], frequency: 4, complexity: 1, forms: {"base": ["pão"], "plural-s": ["pães"]} },
  { id: "obrigado", kind: "word", name: "obrigado - thank you (said by a man; obrigada by a woman)", pos: "other", lesson: "m1l7", requires: [], frequency: 4, complexity: 1, forms: {"base": ["obrigado", "obrigada"]} },
  { id: "casa", kind: "word", name: "casa - house, home", pos: "noun", gender: "f", lesson: "m1l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["casa"], "plural-s": ["casas"]} },
  { id: "mais", kind: "word", name: "mais - more", pos: "adv", lesson: "m1l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["mais"]} },
  // --- module 1 (sound samples; vinho and chá wait for m3l1) ---
  { id: "vinho", kind: "word", name: "vinho - wine", pos: "noun", gender: "m", lesson: "m3l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["vinho"], "plural-s": ["vinhos"]} },
  { id: "chá", kind: "word", name: "chá - tea", pos: "noun", gender: "m", lesson: "m3l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["chá"], "plural-s": ["chás"]} },
  { id: "carro", kind: "word", name: "carro - car", pos: "noun", gender: "m", lesson: "m1l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["carro"], "plural-s": ["carros"]} },
  { id: "rua", kind: "word", name: "rua - street", pos: "noun", gender: "f", lesson: "m1l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["rua"], "plural-s": ["ruas"]} },
  { id: "olá", kind: "word", name: "olá - hello", pos: "other", lesson: "m1l8", requires: [], frequency: 4, complexity: 1, forms: {"base": ["olá"]} },
  { id: "bom dia", kind: "word", name: "bom dia - good morning", pos: "other", lesson: "m1l8", requires: [], frequency: 4, complexity: 1, forms: {"base": ["bom dia", "dia"]} },
  { id: "boa tarde", kind: "word", name: "boa tarde - good afternoon", pos: "other", lesson: "m1l8", requires: [], frequency: 4, complexity: 1, forms: {"base": ["boa tarde", "tarde"]} },
  { id: "boa noite", kind: "word", name: "boa noite - good evening, good night", pos: "other", lesson: "m1l8", requires: [], frequency: 4, complexity: 1, forms: {"base": ["boa noite", "noite"]} },
  { id: "até logo", kind: "word", name: "até logo - see you later", pos: "other", lesson: "m1l8", requires: [], frequency: 4, complexity: 1, forms: {"base": ["até logo", "até", "logo"]} },
  // --- m2l1 ---
  { id: "ser", kind: "word", name: "ser - to be (what something is)", pos: "verb", lesson: "m2l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["ser"], "é-it-is": ["é"], "ser-present": ["sou", "és", "somos", "são"], "past-irregular": ["fui", "foste", "foi", "fomos", "foram"], "imperfect": ["era", "eras", "éramos", "eram"]} },
  // --- m2l2 ---
  { id: "canadiano", kind: "word", name: "canadiano - Canadian", pos: "adj", lesson: "m2l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["canadiano"], "adj-gender": ["canadiana"], "plural-s": ["canadianos", "canadianas"]} },
  { id: "português", kind: "word", name: "português - Portuguese", pos: "adj", lesson: "m2l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["português"], "adj-gender": ["portuguesa"], "plural-s": ["portugueses", "portuguesas"]} },
  // --- m2l4 ---
  { id: "sim", kind: "word", name: "sim - yes", pos: "other", lesson: "m2l9", requires: [], frequency: 4, complexity: 1, forms: {"base": ["sim"]} },
  // --- m2l5 ---
  { id: "longe", kind: "word", name: "longe - far", pos: "adv", lesson: "m2l10", requires: [], frequency: 4, complexity: 1, forms: {"base": ["longe"]} },
  { id: "perto", kind: "word", name: "perto - near", pos: "adv", lesson: "m2l10", requires: [], frequency: 4, complexity: 1, forms: {"base": ["perto"]} },
  { id: "ficar", kind: "word", name: "fica - is (where a place is)", pos: "verb", lesson: "m2l10", requires: [], frequency: 5, complexity: 1, forms: {"base": ["fica"]} },
  // --- m3l1 ---
  { id: "água", kind: "word", name: "água - water", pos: "noun", gender: "f", lesson: "m3l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["água"], "plural-s": ["águas"]} },
  { id: "conta", kind: "word", name: "conta - the bill; account", pos: "noun", gender: "f", lesson: "m3l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["conta"], "plural-s": ["contas"]} },
  { id: "se faz favor", kind: "word", name: "se faz favor - please (also: excuse me, to get attention)", pos: "other", lesson: "m3l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["se faz favor", "faz", "favor"]} },
  { id: "por favor", kind: "word", name: "por favor - please", pos: "other", lesson: "m3l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["por favor", "por"]} },
  // --- m3l2 ---
  { id: "querer", kind: "word", name: "querer - to want", pos: "verb", lesson: "m3l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["querer"], "querer-present": ["quero", "queres", "quer", "queremos", "querem"], "imperfect": ["queria", "querias", "queríamos", "queriam"]} },
  { id: "sopa", kind: "word", name: "sopa - soup", pos: "noun", gender: "f", lesson: "m3l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["sopa"], "plural-s": ["sopas"]} },
  { id: "bolo", kind: "word", name: "bolo - cake", pos: "noun", gender: "m", lesson: "m3l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["bolo"], "plural-s": ["bolos"]} },
  // --- m3l3 ---
  { id: "ter", kind: "word", name: "ter - to have", pos: "verb", lesson: "m3l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["ter"], "ter-present": ["tenho", "tens", "tem", "temos", "têm"], "past-irregular": ["tive", "tiveste", "teve", "tivemos", "tiveram"], "imperfect": ["tinha", "tinhas", "tínhamos", "tinham"]} },
  { id: "tempo", kind: "word", name: "tempo - time; weather", pos: "noun", gender: "m", lesson: "m3l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["tempo"], "plural-s": ["tempos"]} },
  { id: "fome", kind: "word", name: "fome - hunger (tenho fome: I'm hungry)", pos: "noun", gender: "f", lesson: "m3l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["fome"]} },
  { id: "sede", kind: "word", name: "sede - thirst (tenho sede: I'm thirsty)", pos: "noun", gender: "f", lesson: "m3l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["sede"]} },
  // --- m3l4 ---
  { id: "falar", kind: "word", name: "falar - to speak", pos: "verb", lesson: "m3l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["falar"], "verb-ar-present": ["falo", "falas", "fala", "falamos", "falam"], "past-ar": ["falei", "falaste", "falou", "falámos", "falaram"], "imperfect": ["falava", "falavas", "falávamos", "falavam"]} },
  { id: "inglês", kind: "word", name: "inglês - English", pos: "adj", lesson: "m3l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["inglês"], "adj-gender": ["inglesa"], "plural-s": ["ingleses", "inglesas"]} },
  { id: "pouco", kind: "word", name: "pouco - little (um pouco: a little)", pos: "adv", lesson: "m3l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["pouco", "pouca", "poucos", "poucas"]} },
  { id: "muito", kind: "word", name: "muito - very, a lot, much", pos: "adv", lesson: "m3l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["muito", "muita", "muitos", "muitas"]} },
  { id: "bem", kind: "word", name: "bem - well", pos: "adv", lesson: "m3l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["bem"]} },
  // --- m3l5 ---
  { id: "gostar", kind: "word", name: "gostar - to like (gostar de)", pos: "verb", lesson: "m3l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["gostar"], "verb-ar-present": ["gosto", "gostas", "gosta", "gostamos", "gostam"], "past-ar": ["gostei", "gostaste", "gostou", "gostámos", "gostaram"], "imperfect": ["gostava", "gostavas", "gostávamos", "gostavam"]} },
  { id: "pastel de nata", kind: "word", name: "pastel de nata - custard tart", pos: "noun", gender: "m", lesson: "m3l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["pastel de nata", "pastel", "nata"], "plural-s": ["pastéis de nata", "pastéis"]} },
  // --- m4l1 ---
  { id: "comer", kind: "word", name: "comer - to eat", pos: "verb", lesson: "m4l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["comer"], "verb-er-present": ["como", "comes", "come", "comemos", "comem"], "past-er-ir": ["comi", "comeste", "comeu", "comemos", "comeram"], "imperfect": ["comia", "comias", "comíamos", "comiam"]} },
  { id: "beber", kind: "word", name: "beber - to drink", pos: "verb", lesson: "m4l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["beber"], "verb-er-present": ["bebo", "bebes", "bebe", "bebemos", "bebem"], "past-er-ir": ["bebi", "bebeste", "bebeu", "bebemos", "beberam"], "imperfect": ["bebia", "bebias", "bebíamos", "bebiam"]} },
  { id: "perceber", kind: "word", name: "perceber - to understand", pos: "verb", lesson: "m4l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["perceber"], "verb-er-present": ["percebo", "percebes", "percebe", "percebemos", "percebem"], "past-er-ir": ["percebi", "percebeste", "percebeu", "percebemos", "perceberam"], "imperfect": ["percebia", "percebias", "percebíamos", "percebiam"]} },
  { id: "peixe", kind: "word", name: "peixe - fish", pos: "noun", gender: "m", lesson: "m4l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["peixe"], "plural-s": ["peixes"]} },
  // --- m4l2 ---
  { id: "abrir", kind: "word", name: "abrir - to open", pos: "verb", lesson: "m4l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["abrir"], "verb-ir-present": ["abro", "abres", "abre", "abrimos", "abrem"], "past-er-ir": ["abri", "abriste", "abriu", "abrimos", "abriram"], "imperfect": ["abria", "abrias", "abríamos", "abriam"]} },
  { id: "partir", kind: "word", name: "partir - to leave; to break", pos: "verb", lesson: "m4l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["partir"], "verb-ir-present": ["parto", "partes", "parte", "partimos", "partem"], "past-er-ir": ["parti", "partiste", "partiu", "partimos", "partiram"], "imperfect": ["partia", "partias", "partíamos", "partiam"]} },
  { id: "morar", kind: "word", name: "morar - to live (somewhere)", pos: "verb", lesson: "m4l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["morar"], "verb-ar-present": ["moro", "moras", "mora", "moramos", "moram"], "past-ar": ["morei", "moraste", "morou", "morámos", "moraram"], "imperfect": ["morava", "moravas", "morávamos", "moravam"]} },
  { id: "viver", kind: "word", name: "viver - to live", pos: "verb", lesson: "m4l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["viver"], "verb-er-present": ["vivo", "vives", "vive", "vivemos", "vivem"], "past-er-ir": ["vivi", "viveste", "viveu", "vivemos", "viveram"], "imperfect": ["vivia", "vivias", "vivíamos", "viviam"]} },
  { id: "aldeia", kind: "word", name: "aldeia - village", pos: "noun", gender: "f", lesson: "m4l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["aldeia"], "plural-s": ["aldeias"]} },
  { id: "loja", kind: "word", name: "loja - shop", pos: "noun", gender: "f", lesson: "m4l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["loja"], "plural-s": ["lojas"]} },
  // --- m4l3 ---
  { id: "ir", kind: "word", name: "ir - to go", pos: "verb", lesson: "m4l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["ir"], "ir-present": ["vou", "vais", "vai", "vamos", "vão"], "past-irregular": ["fui", "foste", "foi", "fomos", "foram"], "imperfect": ["ia", "ias", "íamos", "iam"]} },
  { id: "fazer", kind: "word", name: "fazer - to do, to make", pos: "verb", lesson: "m4l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["fazer"], "fazer-present": ["faço", "fazes", "faz", "fazemos", "fazem"], "past-irregular": ["fiz", "fizeste", "fez", "fizemos", "fizeram"], "imperfect": ["fazia", "fazias", "fazíamos", "faziam"]} },
  { id: "padaria", kind: "word", name: "padaria - bakery", pos: "noun", gender: "f", lesson: "m4l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["padaria"], "plural-s": ["padarias"]} },
  { id: "mercado", kind: "word", name: "mercado - market", pos: "noun", gender: "m", lesson: "m4l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["mercado"], "plural-s": ["mercados"]} },
  { id: "praia", kind: "word", name: "praia - beach", pos: "noun", gender: "f", lesson: "m4l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["praia"], "plural-s": ["praias"]} },
  { id: "hoje", kind: "word", name: "hoje - today", pos: "adv", lesson: "m4l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["hoje"]} },
  { id: "amanhã", kind: "word", name: "amanhã - tomorrow", pos: "adv", lesson: "m4l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["amanhã"]} },
  // --- m4l4 ---
  { id: "comprar", kind: "word", name: "comprar - to buy", pos: "verb", lesson: "m4l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["comprar"], "verb-ar-present": ["compro", "compras", "compra", "compramos", "compram"], "past-ar": ["comprei", "compraste", "comprou", "comprámos", "compraram"], "imperfect": ["comprava", "compravas", "comprávamos", "compravam"]} },
  { id: "visitar", kind: "word", name: "visitar - to visit", pos: "verb", lesson: "m4l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["visitar"], "verb-ar-present": ["visito", "visitas", "visita", "visitamos", "visitam"], "past-ar": ["visitei", "visitaste", "visitou", "visitámos", "visitaram"], "imperfect": ["visitava", "visitavas", "visitávamos", "visitavam"]} },
  { id: "trabalhar", kind: "word", name: "trabalhar - to work", pos: "verb", lesson: "m4l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["trabalhar"], "verb-ar-present": ["trabalho", "trabalhas", "trabalha", "trabalhamos", "trabalham"], "past-ar": ["trabalhei", "trabalhaste", "trabalhou", "trabalhámos", "trabalharam"], "imperfect": ["trabalhava", "trabalhavas", "trabalhávamos", "trabalhavam"]} },
  // --- m4l5 ---
  { id: "estar", kind: "word", name: "estar - to be (where, how, right now)", pos: "verb", lesson: "m4l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["estar"], "estar-present": ["estou", "estás", "está", "estamos", "estão"], "past-irregular": ["estive", "estiveste", "esteve", "estivemos", "estiveram"], "imperfect": ["estava", "estavas", "estávamos", "estavam"]} },
  { id: "cansado", kind: "word", name: "cansado - tired", pos: "adj", lesson: "m4l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["cansado"], "adj-gender": ["cansada"], "plural-s": ["cansados", "cansadas"]} },
  { id: "frio", kind: "word", name: "frio - cold", pos: "adj", lesson: "m4l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["frio"], "adj-gender": ["fria"], "plural-s": ["frios", "frias"]} },
  { id: "calor", kind: "word", name: "calor - heat (está calor: it's hot)", pos: "noun", gender: "m", lesson: "m4l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["calor"]} },
  { id: "bom", kind: "word", name: "bom - good", pos: "adj", lesson: "m4l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["bom"], "adj-gender": ["boa"], "plural-s": ["bons", "boas"]} },
  // --- m4l6 ---
  { id: "chover", kind: "word", name: "chover - to rain", pos: "verb", lesson: "m4l6", requires: [], frequency: 4, complexity: 1, forms: {"base": ["chover"], "verb-er-present": ["chove"], "past-er-ir": ["choveu"], "imperfect": ["chovia"]} },
  { id: "esperar", kind: "word", name: "esperar - to wait; to hope", pos: "verb", lesson: "m4l6", requires: [], frequency: 4, complexity: 1, forms: {"base": ["esperar"], "verb-ar-present": ["espero", "esperas", "espera", "esperamos", "esperam"], "past-ar": ["esperei", "esperaste", "esperou", "esperámos", "esperaram"], "imperfect": ["esperava", "esperavas", "esperávamos", "esperavam"]} },
  { id: "ler", kind: "word", name: "ler - to read", pos: "verb", lesson: "m4l6", requires: [], frequency: 4, complexity: 1, forms: {"base": ["ler"], "verb-er-present": ["leio", "lês", "lê", "lemos", "leem"], "past-er-ir": ["li", "leste", "leu", "lemos", "leram"], "imperfect": ["lia", "lias", "líamos", "liam"]} },
  // --- m5l1 ---
  { id: "chamar", kind: "word", name: "chamar - to call (chamar-se: to be called)", pos: "verb", lesson: "m5l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["chamar"], "verb-ar-present": ["chamo", "chamas", "chama", "chamamos", "chamam"], "past-ar": ["chamei", "chamaste", "chamou", "chamámos", "chamaram"], "imperfect": ["chamava", "chamavas", "chamávamos", "chamavam"]} },
  { id: "prazer", kind: "word", name: "prazer - pleasure (muito prazer: nice to meet you)", pos: "noun", gender: "m", lesson: "m5l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["prazer"]} },
  // --- m5l2 ---
  { id: "poder", kind: "word", name: "poder - can, to be able", pos: "verb", lesson: "m5l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["poder"], "poder-present": ["posso", "podes", "pode", "podemos", "podem"], "past-irregular": ["pude", "pudeste", "pôde", "pudemos", "puderam"], "imperfect": ["podia", "podias", "podíamos", "podiam"]} },
  { id: "repetir", kind: "word", name: "repetir - to repeat", pos: "verb", lesson: "m5l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["repetir"], "verb-ir-present": ["repito", "repetes", "repete", "repetimos", "repetem"], "past-er-ir": ["repeti", "repetiste", "repetiu", "repetimos", "repetiram"], "imperfect": ["repetia", "repetias", "repetíamos", "repetiam"]} },
  { id: "devagar", kind: "word", name: "devagar - slowly", pos: "adv", lesson: "m5l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["devagar"]} },
  { id: "senhor", kind: "word", name: "senhor - sir; o senhor: you (polite, to a man)", pos: "noun", gender: "m", lesson: "m5l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["senhor"], "plural-s": ["senhores"]} },
  { id: "senhora", kind: "word", name: "senhora - madam; a senhora: you (polite, to a woman)", pos: "noun", gender: "f", lesson: "m5l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["senhora"], "plural-s": ["senhoras"]} },
  // --- m5l3 ---
  { id: "marido", kind: "word", name: "marido - husband", pos: "noun", gender: "m", lesson: "m5l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["marido"], "plural-s": ["maridos"]} },
  { id: "mulher", kind: "word", name: "mulher - woman; wife", pos: "noun", gender: "f", lesson: "m5l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["mulher"], "plural-s": ["mulheres"]} },
  { id: "filho", kind: "word", name: "filho - son", pos: "noun", gender: "m", lesson: "m5l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["filho"], "plural-s": ["filhos"]} },
  { id: "filha", kind: "word", name: "filha - daughter", pos: "noun", gender: "f", lesson: "m5l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["filha"], "plural-s": ["filhas"]} },
  { id: "pai", kind: "word", name: "pai - father", pos: "noun", gender: "m", lesson: "m5l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["pai"], "plural-s": ["pais"]} },
  { id: "mãe", kind: "word", name: "mãe - mother", pos: "noun", gender: "f", lesson: "m5l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["mãe"], "plural-s": ["mães"]} },
  { id: "irmão", kind: "word", name: "irmão - brother", pos: "noun", gender: "m", lesson: "m5l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["irmão"], "plural-s": ["irmãos"]} },
  { id: "irmã", kind: "word", name: "irmã - sister", pos: "noun", gender: "f", lesson: "m5l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["irmã"], "plural-s": ["irmãs"]} },
  // --- m5l4 ---
  { id: "país", kind: "word", name: "país - country", pos: "noun", gender: "m", lesson: "m5l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["país"], "plural-s": ["países"]} },
  { id: "vizinho", kind: "word", name: "vizinho - neighbour", pos: "noun", gender: "m", lesson: "m5l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["vizinho", "vizinha"], "plural-s": ["vizinhos", "vizinhas"]} },
  { id: "infantário", kind: "word", name: "infantário - kindergarten", pos: "noun", gender: "m", lesson: "m5l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["infantário"], "plural-s": ["infantários"]} },
  // --- m5l5 ---
  { id: "pois", kind: "word", name: "pois - right, yes, well", pos: "other", lesson: "m5l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["pois"]} },
  { id: "então", kind: "word", name: "então - so, well then", pos: "other", lesson: "m5l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["então"]} },
  { id: "olha", kind: "word", name: "olha - look, listen (to get attention)", pos: "other", lesson: "m5l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["olha", "olhe"]} },
  { id: "tudo bem", kind: "word", name: "tudo bem - all good? / all good", pos: "other", lesson: "m5l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["tudo bem", "tudo"]} },
  { id: "com licença", kind: "word", name: "com licença - excuse me (coming through)", pos: "other", lesson: "m5l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["com licença", "licença"]} },
  { id: "desculpe", kind: "word", name: "desculpe - sorry, excuse me", pos: "other", lesson: "m5l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["desculpe", "desculpa"]} },
  // --- m6l1 ---
  { id: "ver", kind: "word", name: "ver - to see", pos: "verb", lesson: "m6l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["ver"], "ver-present": ["vejo", "vês", "vê", "vemos", "veem"], "past-irregular": ["vi", "viste", "viu", "vimos", "viram"], "imperfect": ["via", "vias", "víamos", "viam"]} },
  { id: "ajudar", kind: "word", name: "ajudar - to help", pos: "verb", lesson: "m6l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["ajudar"], "verb-ar-present": ["ajudo", "ajudas", "ajuda", "ajudamos", "ajudam"], "past-ar": ["ajudei", "ajudaste", "ajudou", "ajudámos", "ajudaram"], "imperfect": ["ajudava", "ajudavas", "ajudávamos", "ajudavam"]} },
  { id: "ligar", kind: "word", name: "ligar - to call (on the phone); to switch on", pos: "verb", lesson: "m6l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["ligar"], "verb-ar-present": ["ligo", "ligas", "liga", "ligamos", "ligam"], "past-ar": ["ligei", "ligaste", "ligou", "ligámos", "ligaram"], "imperfect": ["ligava", "ligavas", "ligávamos", "ligavam"]} },
  // --- m6l2 ---
  { id: "conhecer", kind: "word", name: "conhecer - to know (a person, a place)", pos: "verb", lesson: "m6l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["conhecer"], "verb-er-present": ["conheço", "conheces", "conhece", "conhecemos", "conhecem"], "past-er-ir": ["conheci", "conheceste", "conheceu", "conhecemos", "conheceram"], "imperfect": ["conhecia", "conhecias", "conhecíamos", "conheciam"]} },
  // --- m6l3 ---
  { id: "também", kind: "word", name: "também - also, too", pos: "adv", lesson: "m6l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["também"]} },
  { id: "sempre", kind: "word", name: "sempre - always", pos: "adv", lesson: "m6l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["sempre"]} },
  { id: "ainda", kind: "word", name: "ainda - still, yet", pos: "adv", lesson: "m6l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["ainda"]} },
  // --- m6l4 ---
  { id: "dar", kind: "word", name: "dar - to give", pos: "verb", lesson: "m6l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["dar"], "dar-present": ["dou", "dás", "dá", "damos", "dão"], "past-irregular": ["dei", "deste", "deu", "demos", "deram"], "imperfect": ["dava", "davas", "dávamos", "davam"]} },
  { id: "apetecer", kind: "word", name: "apetecer - to fancy (apetece-me: I fancy)", pos: "verb", lesson: "m6l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["apetecer"], "verb-er-present": ["apetece", "apetecem"], "imperfect": ["apetecia"]} },
  { id: "dizer", kind: "word", name: "dizer - to say, to tell", pos: "verb", lesson: "m6l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["dizer", "diga"], "verb-er-present": ["digo", "dizes", "diz", "dizemos", "dizem"], "past-irregular": ["disse", "disseste", "dissemos", "disseram"], "imperfect": ["dizia", "dizias", "dizíamos", "diziam"]} },
  // --- m7l1 ---
  { id: "ontem", kind: "word", name: "ontem - yesterday", pos: "adv", lesson: "m7l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["ontem"]} },
  { id: "semana", kind: "word", name: "semana - week", pos: "noun", gender: "f", lesson: "m7l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["semana"], "plural-s": ["semanas"]} },
  { id: "passado", kind: "word", name: "passado - last, past (a semana passada)", pos: "adj", lesson: "m7l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["passado"], "adj-gender": ["passada"], "plural-s": ["passados", "passadas"]} },
  // --- m7l3 ---
  { id: "antes", kind: "word", name: "antes - before", pos: "adv", lesson: "m7l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["antes"]} },
  { id: "quando", kind: "word", name: "quando - when", pos: "other", lesson: "m7l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["quando"]} },
  // --- m8l1 ---
  { id: "euro", kind: "word", name: "euro - euro", pos: "noun", gender: "m", lesson: "m8l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["euro"], "plural-s": ["euros"]} },
  { id: "cêntimo", kind: "word", name: "cêntimo - cent", pos: "noun", gender: "m", lesson: "m8l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["cêntimo"], "plural-s": ["cêntimos"]} },
  { id: "custar", kind: "word", name: "custar - to cost", pos: "verb", lesson: "m8l1", requires: [], frequency: 4, complexity: 1, forms: {"base": ["custar"], "verb-ar-present": ["custa", "custam"]} },
  // --- m8l2 ---
  { id: "bica", kind: "word", name: "bica - espresso", pos: "noun", gender: "f", lesson: "m8l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["bica"], "plural-s": ["bicas"]} },
  { id: "galão", kind: "word", name: "galão - milky coffee in a glass", pos: "noun", gender: "m", lesson: "m8l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["galão"], "plural-s": ["galões"]} },
  { id: "meia de leite", kind: "word", name: "meia de leite - white coffee in a cup", pos: "noun", gender: "f", lesson: "m8l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["meia de leite", "leite"]} },
  { id: "torrada", kind: "word", name: "torrada - toast", pos: "noun", gender: "f", lesson: "m8l2", requires: [], frequency: 4, complexity: 1, forms: {"base": ["torrada"], "plural-s": ["torradas"]} },
  // --- m8l3 ---
  { id: "esquerda", kind: "word", name: "esquerda - left (à esquerda)", pos: "noun", gender: "f", lesson: "m8l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["esquerda"]} },
  { id: "direita", kind: "word", name: "direita - right (à direita)", pos: "noun", gender: "f", lesson: "m8l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["direita"]} },
  { id: "em frente", kind: "word", name: "em frente - straight ahead", pos: "other", lesson: "m8l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["em frente", "frente"]} },
  { id: "autocarro", kind: "word", name: "autocarro - bus", pos: "noun", gender: "m", lesson: "m8l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["autocarro"], "plural-s": ["autocarros"]} },
  { id: "comboio", kind: "word", name: "comboio - train", pos: "noun", gender: "m", lesson: "m8l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["comboio"], "plural-s": ["comboios"]} },
  { id: "farmácia", kind: "word", name: "farmácia - pharmacy", pos: "noun", gender: "f", lesson: "m8l3", requires: [], frequency: 4, complexity: 1, forms: {"base": ["farmácia"], "plural-s": ["farmácias"]} },
  // --- m8l4 ---
  { id: "achar", kind: "word", name: "achar - to think (acho que: I think that)", pos: "verb", lesson: "m8l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["achar"], "verb-ar-present": ["acho", "achas", "acha", "achamos", "acham"], "past-ar": ["achei", "achaste", "achou", "achámos", "acharam"], "imperfect": ["achava", "achavas", "achávamos", "achavam"]} },
  { id: "saber", kind: "word", name: "saber - to know (a fact)", pos: "verb", lesson: "m8l4", requires: [], frequency: 4, complexity: 1, forms: {"base": ["saber"], "saber-present": ["sei", "sabes", "sabe", "sabemos", "sabem"], "imperfect": ["sabia", "sabias", "sabíamos", "sabiam"]} },
  // --- m8l5 ---
  { id: "sol", kind: "word", name: "sol - sun", pos: "noun", gender: "m", lesson: "m8l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["sol"], "plural-s": ["sóis"]} },
  { id: "chuva", kind: "word", name: "chuva - rain", pos: "noun", gender: "f", lesson: "m8l5", requires: [], frequency: 4, complexity: 1, forms: {"base": ["chuva"], "plural-s": ["chuvas"]} },
];

export const conceptsById = new Map(concepts.map((c) => [c.id, c]));
