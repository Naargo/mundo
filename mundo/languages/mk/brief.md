# Macedonian design brief

This is the spine of the Finer Macedonian course. It exists so that a course forked
from a Bulgarian one ends up being a Macedonian course, not a Bulgarian
course wearing a Macedonian alphabet. Every module writer reads this
before writing a line. Where this brief and the Bulgarian source file
disagree, this brief wins.

The learner is an English speaker starting from zero. Hebrew, Russian
and Bulgarian parallels are optional toggles (`he`, `ru`, `bg` fields),
never assumed in the main text.

Standard: the literary norm of North Macedonia (Skopje/Prilep-Veles
base). Spelling is phonetic. When colloquial and standard forms differ,
teach the standard and mention the colloquial one in an `after` field at
most.

## 1. What is different from Bulgarian, and what that does to the course

### Alphabet (31 letters)

а б в г д ѓ е ж з ѕ и ј к л љ м н њ о п р с т ќ у ф х ц ч џ ш

Gone from Bulgarian: ъ щ ь ю я й. New: ѓ ќ ѕ џ љ њ ј.

- **ј** = y in "yes". ја = ya, ју = yu, је = ye. So there is no ю/я:
  Македонија, Јапонија, јогурт, Јули, јас.
- **ќ** and **ѓ** are soft k and g (like the "ky"/"gy" in "cute" / "argue",
  said quickly). Words: ќе, куќа, ноќ, среќа, свеќа, веќе, браќа, Ѓорѓи,
  меѓу, ѓубре.
- **ѕ** = dz (as in "adds"): ѕвезда, ѕвоно, ѕид.
- **џ** = j in "jazz": џез, џем, џип, џамија, буџет, џунгла, пиџама.
- **љ** and **њ** = soft l and n (Spanish ll / ñ): Љубљана, љубов, њива,
  бања, коњ.
- Final devoicing exists (град is said "grat", леб "lep"). Say so once.

Module 0 therefore needs one more lesson than the Bulgarian course: the
four truly Macedonian letters ќ ѓ ѕ џ get their own lesson (m0l5).

### Stress: a rule for native words, looser for loanwords

Macedonian stress in native words falls on the third syllable from the
end (the antepenult); in two-syllable words on the first. СА-кам,
СА-ка-ме, ЗБО-ру-вам, збо-РУ-ва-ме, бла-ГО-да-рам, ВРЕ-ме, СКОП-је.
The stress moves as the word grows, always staying three from the end.

International loanwords are the big exception class, and many keep
their source stress: English Wiktionary (which has native-speaker audio
for many entries) gives телефо́н, рестора́н, студе́нт, тури́ст,
журнали́ст, дире́ктор, профе́сор, компју́тер, универзите́т,
температу́ра, литерату́ра, with both хо́тел and хоте́л. In practice both
the rule form and the foreign form are heard (Azure TTS says ТЕлефон,
speakers in Skopje say телеФОН). So never use cognates to demonstrate
the rule, and never assert a specific stress on a loanword. The rule is
introduced in m2l3, once the learner owns native verbs (сакам,
зборувам), with one paragraph saying loanwords play by looser rules and
pointing at the speaker chip. Don't drill exceptions.

There is no vowel reduction. Every vowel is pronounced as written. The
Bulgarian concepts `stress` (free) and `vowel-reduction` are replaced by
one concept, `stress-antepenult`.

### "To be": сум

сум, си, е, сме, сте, се. Negation: не сум. Pronouns: јас, ти, тој, таа,
тоа, ние, вие, тие.

Word order: with a pronoun, the verb follows it (Јас сум студент). Without
the pronoun, put the description first (Студент сум). Present this as the
natural order, not as a law. Do NOT carry over the Bulgarian concept
"clitics can't start a sentence": in Macedonian the object clitics, се,
and ќе routinely begin sentences (Те сакам. Се викам Марко. Ќе одам. Го
чекам.). The Bulgarian concept `clitic-rule` is deleted. It is replaced by
`clitic-proclitic` (module 4): short pronouns go before the verb.

### Yes/no questions: дали first, ли second

Macedonian asks yes/no questions most naturally with **дали** at the
front: Дали си студент? Дали имаш кафе? Teach дали first because it has
no placement puzzle. Then ли, which follows the word being asked about
(Студент ли си? Имаш ли кафе?). Tag question: **нели** (Ти си студент,
нели?). Negative question: Не си ли студент? / Зар не си студент? Teach
не + verb + ли; mention зар in an `after` at most.

### Verbs: the I-form always ends in -м

This is a simplification over Bulgarian and should be taught as one
thought: every verb's I-form ends in -м. сакам, имам, зборувам, разбирам,
учам, работам, можам, живеам, знам, одам, мислам, гледам, чекам, патувам.

The you-form ends in -ш, and the vowel before it sorts verbs into three
groups. Introduce the groups one at a time, as the Bulgarian course did
with its а/и/е families:

- **а-group** (m2l1 onward): сакам, сакаш, сака, сакаме, сакате, **сакаат**.
  Note the double а in the they-form. Same: имам, зборувам, разбирам,
  гледам, чекам, патувам, се викам, се чувствувам.
- **и-group** (m2l4): учам, учиш, учи, учиме, учите, учат. Same: работам,
  одам, мислам.
- **е-group** (m3l2): можам, можеш, може, можеме, можете, можат. Same:
  знам (знаеш, знае, знаеме, знаете, знаат), живеам (живееш, живее,
  живееме, живеете, живеат).

Negation: не + verb. Fused negation only for имам → немам (немаш, нема,
немаме, немате, немаат). Existential: има / нема ("there is / isn't").

сакам means both "want" and "love". There is no separate обичам. Те сакам
= I love you. Exploit this in m2l5 instead of teaching a second verb.

No infinitive. "Want to speak" = сакам да зборувам, with да + conjugated
verb, exactly as in Bulgarian.

Modals: можам (can, conjugated); Може ли...? (polite request, frozen);
треба да (need to / should, frozen); мора да (must, frozen) can be
mentioned once after треба is solid. Use треба да as the mirror of the
Bulgarian трябва да.

### Definite article: one suffix per gender, no long/short masculine

-от (m), -та (f), -то (n); plural -те (m/f), -та (neuter plural).
телефонот, хотелот, водата, сметката, кафето, виното, студентите, жените,
пивата. Order of introduction as in the Bulgarian course: -то first
(кафето), then -та, then -от. The masculine has ONE form. Never write
-ът or a short article.

Adjective + definite: the article rides the adjective, masculine takes
-иот: новиот град, добриот човек, големата куќа, новото кафе, новите
студенти.

Macedonian also has -ов/-ва/-во (this one here) and -он/-на/-но (that one
there) articles. This is supporting information: one note in m6l1 next
to ова/тоа, no exercises that require producing them.

### Object pronouns: before the verb, and doubled

Short direct: ме, те, го, ја, нѐ, ве, ги. Short indirect (dative): ми,
ти, му, ѝ, ни, ви, им. Long: мене, тебе, него, неа, нас, вас, нив.

They go BEFORE the verb, even at the start of a sentence: Те гледам. Го
разбирам. Ја чекам. Не те разбирам. Ми се допаѓа. This is the single
biggest contrast with Bulgarian (Виждам те / Не те разбирам) and the `bg`
notes must say so.

Clitic doubling: when the direct object is definite (a name, a noun with
an article, a long pronoun), the short pronoun appears as well. Го чекам
Марко. Ја сакам Марија. Го сакам кафето. Ги гледам студентите. Мене ме
разбираш? Indefinite objects are not doubled: Чекам автобус. Сакам кафе.
This gets its own lesson (m4l5), because it is the thing that makes
Macedonian sentences sound Macedonian.

The accent marks matter in writing: нѐ (us) vs не (not), ѝ (to her) vs и
(and), сѐ (everything) vs се (reflexive). The app's answer checker folds
the accents, so learners can type without them; the canonical `answer`
should carry them.

### Possession

Dative clitic after the definite noun: колата ми, телефонот ти, кафето му.
Family words drop the article: мајка ми, татко ми, брат ми, сестра ми.
на-possession: колата на Марија. Possessive adjectives (мој, моја, мое,
мои; твој...; мојот, мојата...) can appear in reading passages after
module 4; don't build exercises on them before then.

### Future and past

Future: ќе + present. Ќе одам. Ќе зборуваме. Negative: нема да + present
(Нема да одам). ќе begins sentences freely.

Past of сум: бев, беше, беше, бевме, бевте, беа.

Past of other verbs: teach the imperfect and call it simply "the past".
I-form -в, you/he/she-form -ше, we-form -вме, you-all-form -вте,
they-form -а.
- а-group: имав, имаше, имаше, имавме, имавте, имаа; сакав, сакаше...
  сакаа; зборував, зборуваше... зборуваа.
- и-group and е-group take -е-: работев, работеше, работевме, работеа;
  учев, учеше; можев, можеше; знаев, знаеше; живеев, живееше; одев, одеше.
Mirror of the Bulgarian concepts past-х / past-и-family / past-хме is
past-в / past-и-е-group / past-вме. Do not teach the aorist/imperfect
distinction, the л-perfect (сум бил), or the има-perfect (имам видено).
They exist; the course stops before them.

### Plurals

Masculine -и (студенти, туристи, хотели, проблеми); one-syllable
masculines -ови (градови, лебови); маж → мажи. Feminine -а → -и (жени,
куќи, коли, води). Neuter -о → -а (пива, вина); neuter -е → -иња (кафиња,
мориња, времиња). After numbers use the ordinary plural (два студенти,
две кафиња, три пива, пет хотели); the special counted form (два дена,
три часа) is out of scope. Avoid exercises whose answer depends on it.

### Words that are simply different

Do not translate Bulgarian vocabulary letter by letter. The Macedonian
word is often another word:

| English | Bulgarian | Macedonian |
|---|---|---|
| want / love | искам / обичам | сакам (both) |
| speak | говоря | зборувам |
| my name is | казвам се | се викам |
| see / watch | виждам | гледам |
| bread | хляб | леб |
| beer | бира | пиво (neuter) |
| father | баща | татко |
| today | днес | денес |
| here | тук | тука (also овде) |
| well | добре | добро |
| very / a lot | много | многу |
| thank you | благодаря | благодарам (colloquial фала) |
| please | моля | Ве молам / те молам |
| you're welcome, here you go | заповядайте | повелете |
| nice to meet you | приятно ми е | мило ми е (also драго ми е) |
| from | от | од |
| in / to (a place) | в / във | во |
| with | с / със | со |
| will | ще | ќе |
| won't | няма да | нема да |
| what | какво | што |
| why / because | защо / защото | зошто / затоа што |
| that (I think that...) | че | дека |
| maybe | може би | можеби (one word) |
| how much | колко | колку |
| still / more | още | уште |
| everything | всичко | сѐ |
| like (it pleases me) | харесва ми | ми се допаѓа |
| cost | струва | чини |
| good evening | добър вечер | добра вечер (вечер is feminine) |
| good night | лека нощ | добра ноќ |
| goodbye | довиждане | довидување |
| cheers | наздраве | наздравје |
| come on / let's go | хайде | ајде |
| every | всеки | секој |
| man / woman | мъж / жена | маж / жена |
| house | къща | куќа |
| milk | мляко | млеко |
| big | голям | голем |
| good | добър | добар |
| nice, beautiful | хубав | убав |
| travel | пътувам | патувам |
| I know | знам | знам |
| think | мисля | мислам |
| study | уча | учам |
| work | работя | работам |
| live | живея | живеам |
| can | мога | можам |
| must / should | трябва да | треба да |
| Macedonian / English | български / английски | македонски / англиски |
| tasty | вкусно | вкусно |
| time / weather | време | време |
| restaurant | ресторант | ресторан |
| station | станция | станица |
| football | футбол | фудбал |
| chocolate | шоколад | чоколадо |

### Sound correspondences for the `bg` parallels

Useful in `bg` notes because a Bulgarian speaker can convert on the fly:
ъ → а or о (път→пат, мъж→маж, сън→сон, дъжд→дожд, ръка→рака, пътувам→патувам),
я → е (хляб→леб, мляко→млеко, голям→голем, място→место, бях→бев),
щ → ќ or шт (нощ→ноќ, къща→куќа, свещ→свеќа, още→уште),
жд → ѓ (между→меѓу), й → ј, ю/я → ју/ја, -ът → -от, -ия → -ија,
1sg -а/-я → -м (говоря→зборувам, живея→живеам, мога→можам, уча→учам),
3pl -ат/-ят → -аат/-ат.

## 2. Lesson plan

The course mirrors the Bulgarian flow lesson by lesson, with two added
lessons (m0l5, m4l5). 36 lessons. Module numbering in titles is 1-based
as in the Bulgarian course ("1. Reading Macedonian").

Word lists below are the words each lesson may INTRODUCE. Writers may
reuse anything introduced earlier and anything on the cognate list. They
may not introduce words outside their list without adding them to
concepts.ts (which the validator enforces).

### Module 0: Reading Macedonian (5 lessons)

- **m0l1 The letters you recognize**: А Е К М О Т, then С И У. Words:
  мама, атом, тема, такси, космос, сума, маска, тим.
- **m0l2 The imposters**: В Н Р Х. Words: вино, нота, море, рака (hand),
  хотел needs л, so use хор, ехо, храм, Охрид (needs д: no), ура, метро,
  ресторан needs л... pick only words spelled with known letters.
- **m0l3 New shapes**: П Б Д Г Л Ф and Ј. Words: парк, банка, доктор,
  град, лимон, футбол → фудбал, Јапонија? (needs њ: no) ја, јас, Јули,
  јогурт, Македонија needs ц: no. Introduce ј as "y in yes" and show
  ја/ју replacing Bulgarian's ю/я (do not mention Bulgarian in the main
  text; that is for `bg`).
- **m0l4 New sounds**: Ш Ж Ч З Ц, then Љ Њ. Words: шок, шоколадо→чоколадо,
  жена, чај, зона, цирк, Љубљана, љубов, бања, коњ, Скопје (now
  readable), Македонија, станица.
- **m0l5 The Macedonian four**: Ќ Ѓ Ѕ Џ. Words: ќе, куќа, ноќ, среќа,
  Ѓорѓи, меѓу, ѕвезда, ѕвоно, џез, џем, џип, џамија, буџет, пиџама. End
  with the whole alphabet as a recap (31 letters), only now.

Module 0 is exempt from vocabulary gating; its "exercises" are reading
(choice) and typing (exercise) practice, as in the Bulgarian module 0.

### Module 1: You already speak some Macedonian (5 lessons)

- **m1l1 Instant Macedonian**: cognates -ција, -ист, -ор; direct
  transfers. No stress teaching here (loanwords are the exception
  class; the rule waits for m2l3). Words introduced:
  чај, банка, кафе, турист, журналист, доктор, студент, телефон,
  ресторан, хотел, проблем. Function: и (and).
- **m1l2 I am: јас сум**: сум; ти си; тој е / таа е / тоа е one at a
  time; од (from); feminine -ка (студентка, туристка, докторка).
  Countries/cities as proper names: Македонија, Скопје, Охрид, Англија,
  Германија, Израел.
- **m1l3 We, you all, they**: сме, сте, се; dropping the pronoun; plural
  -и (студенти, туристи, доктори); тука, таму.
- **m1l4 Saying no**: не. Не сум од Скопје. Не сме туристи.
- **m1l5 Asking questions**: дали, then ли, then нели; negative question
  не ... ли.

### Module 2: Wanting and having (5 lessons)

- **m2l1 I want**: сакам (а-group, all six forms one at a time);
  Ве молам as a fixed phrase; definite -то (кафето). Words: сакам, вода,
  сметка, Ве молам.
- **m2l2 Having and not having**: имам, немам; има/нема existential;
  definite -та and -от. Words: имам, немам, кола, вино.
- **m2l3 Speaking and understanding**: зборувам, разбирам (both а-group,
  so this lesson practices the group, not a new one); македонски,
  англиски; малку, многу, добро.
- **m2l4 Learning and working**: учам, работам (и-group: учиш, учи...);
  но (but; mention ама); денес.
- **m2l5 The missing "to"**: да + verb (сакам да зборувам). Words:
  патувам, одам (и-group). Also: сакам as "love" (Те сакам is NOT taught
  here because те comes in m4l3; use Сакам кафе / Сакам да патувам).

### Module 3: Shapes and descriptions (4 lessons)

- **m3l1 What you can already say**: no new grammar; време (time /
  weather) as the only new word.
- **m3l2 Can and must**: можам (е-group); Може ли; треба да. Words:
  благодарам, град.
- **m3l3 The discovery**: gender from endings, discovered through the
  article and adjectives that follow. Words: куќа, море, леб, маса, жена,
  маж, пиво.
- **m3l4 Describing things**: нов/нова/ново/нови; добар/добра/добро/
  добри; голем; убав; adjective + article (новиот, новата...); greetings
  здраво, добро утро, добар ден woven in as agreement practice.

### Module 4: People (6 lessons)

- **m4l1 What's your name?**: се викам (се BEFORE the verb, from the
  first example); како; Мило ми е (fixed).
- **m4l2 Where I live**: живеам (е-group) во Скопје; каде; Како си? Добро
  сум; се чувствувам.
- **m4l3 Me, you, him, her**: ме, те, го, ја before the verb
  (`clitic-proclitic`, `object-pronoun-sg`); placement with не (Не те
  разбирам). Words: гледам, чекам.
- **m4l4 Us, you all, them**: нѐ, ве, ги; the accent on нѐ.
- **m4l5 Saying it twice**: clitic doubling (`clitic-doubling`) with
  names, articled nouns, long pronouns. No new words; this lesson lives
  on weaving.
- **m4l6 Mine and yours**: ми/ти/му/ѝ after the definite noun; family
  words without article; на-possession; со (with). Words: мајка, татко,
  млеко.

### Module 5: Time (3 lessons)

- **m5l1 The future: ќе**: ќе + present; нема да. Word: утре.
- **m5l2 The past: -в**: бев/беше/бевме...; имав, сакав, зборував;
  работев/учев (и/е-group). Words: вчера, сега.
- **m5l3 Time mixing**: choosing tense. Words: довидување, добра вечер,
  добра ноќ.

### Module 6: Questions and connections (5 lessons)

- **m6l1 What and who**: што; кој/која/кое; ова/тоа (this/that); one
  supporting note on -ов/-он articles.
- **m6l2 Why and because**: кога; зошто / затоа што; мислам (и-group)
  дека.
- **m6l3 Connecting thoughts**: а (contrast); или; знам (е-group);
  можеби; сѐ.
- **m6l4 Numbers and counting**: колку; еден/една/едно, два/две, три,
  четири, пет; plurals for ordering (две кафиња, два леба → avoid; use
  две пива, три чаја? no: три чаеви is odd; prefer кафиња, пива, вина,
  води); чини (Колку чини?).
- **m6l5 At the cafe**: за, до; извинете; повелете; long pronouns after
  prepositions (за мене, со тебе, за нас).

### Module 7: Politeness and a story (3 lessons)

- **m7l1 The polite you**: Вие as polite singular; Како сте?; Ве молам
  now explained; наздравје.
- **m7l2 Liking things**: ми се допаѓа / ми се допаѓаат (dative liking,
  clitics first); ми се допаѓаш for people; вкусно; уште.
- **m7l3 Your first Macedonian story**: a reading passage using only
  taught material; ајде; секој.

## 3. House rules for writers (in addition to ../../docs/course-writing-principles.md)

1. Read the Bulgarian module file for STRUCTURE: item rhythm, how notes
   alternate with exercises, how `after` validates process, how `he`/`ru`
   parallels are phrased, tags (`introduces`, `requires`, `reviews`,
   `discovers`). Do not translate its sentences. Write Macedonian
   sentences that a Skopje speaker would say.
2. Never put a Bulgarian form in the main text. ъ, щ, ю, я, й, ь must not
   appear anywhere outside `bg` fields.
3. `bg` fields are for someone who studied some Bulgarian: one sentence,
   contrast-first ("Bulgarian says X; here it's Y because..."). Use the
   sound correspondences. Only add a `bg` note where the languages
   differ or where the similarity is a trap; not on every item.
4. `he` fields: same content as the Bulgarian course where still true
   (Hebrew drops "to be", gender by ending, no infinitive, etc.).
   `ru` fields: shared Slavic roots and false friends (Russian сейчас vs
   сега, etc.).
5. Answers: put accent marks on нѐ, ѝ, сѐ in `answer`. Use the CYRILLIC
   letters ѐ (U+0450) and ѝ (U+045D), never Latin è. The checker folds
   the accents, so an accent-free `accept` variant is unnecessary.
6. Prompts and notes are English-primary. Macedonian in **bold** inside
   notes.
7. Word availability is enforced by scripts/validate-content.mjs against
   concepts.ts and cognates.ts. An exercise answer may use only words
   whose concept has been introduced (by lesson) plus cognates, pronouns,
   particles, numbers and proper names on the validator's lists.
8. Keep every lesson at 8+ items and under the density threshold. The
   Bulgarian lessons run 15 to 40 items; match the source lesson's size
   within about 20 percent.
9. Dry humor is welcome where the available vocabulary allows it: Тоа е
   банка и тоа е проблем, Сакам да разбирам, но не разбирам, Ја сакам
   сметката. Нема сметка. An odd sentence is remembered better than a
   bland one. Never force it, and never explain or point at the joke in
   `after` - let the sentence carry it.
