#!/usr/bin/env python3
# Split Contos para a Infância into stories and paragraphs and modernize the
# spelling: fixed rules first, then for each word the dictionary doesn't
# know, candidate respellings (old z for s, ct for t, missing accents...)
# checked against the pt_PT dictionary, then a hand-made map (words.tsv)
# that wins over both. Writes modern.json, auto.tsv (what the dictionary
# chose, to review) and left.tsv (what nothing fixed) to the current folder.
#   curl -sL https://www.gutenberg.org/cache/epub/16429/pg16429.txt | tr -d '\r' > contos.txt
#   python3 scripts/book/split.py contos.txt && python3 scripts/book/build.py
# Needs hunspell with the pt_PT dictionary (apt install hunspell hunspell-pt-pt).
# Words the dictionary knows can still be wrong (ultimo is a verb, último
# the adjective): words.tsv has the ones checked by hand in context.
import json, re, subprocess, sys, collections, os, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(sys.argv[1], encoding='utf-8').read()
body = src.split('*** START OF THE PROJECT GUTENBERG EBOOK')[1].split('*INDICE*')[0]
parts = re.split(r'^\*([^*\n]+)\*$', body, flags=re.M)
stories = []
for i in range(1, len(parts), 2):
    title, text = parts[i].strip(), parts[i + 1]
    paras = [re.sub(r'\s+', ' ', p).strip() for p in re.split(r'\n\s*\n', text)]
    paras = [p for p in paras if p and not re.fullmatch(r'[\s*.]+', p)]
    stories.append({'title': title, 'paras': paras})

HAND = {}
mp = os.path.join(HERE, 'words.tsv')
if os.path.exists(mp):
    for line in open(mp, encoding='utf-8'):
        line = line.rstrip('\n')
        if line and not line.startswith('#'):
            old, new = line.split('\t')
            HAND[old] = new

W = r"[A-Za-zÀ-ÿ]"

def hun(words, flag='-l'):
    return subprocess.run(['hunspell', '-i', 'utf-8', '-d', 'pt_PT', flag], input='\n'.join(words), capture_output=True, text=True).stdout

_known = {}
def known_many(ws):
    ws = [w for w in set(ws) if w not in _known]
    if ws:
        bad = set(hun(ws).split())
        for w in ws:
            _known[w] = w not in bad
def known(w):
    known_many([w])
    return _known[w]

def plain(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()

ACC = {'a': 'á', 'e': 'ê', 'i': 'i', 'o': 'ô', 'u': 'u'}
MESO = {'hei': 'ei', 'has': 'ás', 'ha': 'á', 'hemos': 'emos', 'heis': 'eis', 'hão': 'ão', 'hia': 'ia', 'hias': 'ias', 'hiamos': 'íamos', 'hieis': 'íeis', 'hiam': 'iam'}

def fixed(t):
    # Dialogue opens with -- and often closes with an unmatched ».
    depth, out = 0, []
    for ch in t:
        if ch == '«':
            depth += 1
        elif ch == '»':
            if depth == 0:
                continue
            depth -= 1
        out.append(ch)
    t = ''.join(out)
    t = re.sub(r'(\S)--', r'\1 --', t)
    t = re.sub(r'--\s*', '- ', t)  # dialogue dashes
    t = t.replace('«', '"').replace('»', '"')
    # lh'o -> lho, dou-t'o -> dou-to, outr'ora -> outrora
    t = re.sub(r"\b(lh|m|t|n|d|outr)'(" + W + r"+)", lambda m: m.group(1) + m.group(2), t)
    t = re.sub(r"\bD'(" + W + r"+)", lambda m: 'D' + m.group(1), t)
    t = re.sub(r"\bN'(" + W + r"+)", lambda m: 'N' + m.group(1), t)
    # Trocal-os-hei -> Trocá-los-ei, ver-se-hia -> ver-se-ia
    t = re.sub(r"(" + W + r"+?)([aeiou])l-(o|a|os|as)-(" + '|'.join(MESO) + r")\b", lambda m: m.group(1) + ACC[m.group(2)] + '-l' + m.group(3) + '-' + MESO[m.group(4)], t)
    t = re.sub(r"(-(?:me|te|se|lhe|lhes|nos|vos|o|a|os|as))-(" + '|'.join(MESO) + r")\b", lambda m: m.group(1) + '-' + MESO[m.group(2)], t)
    # fazel-o -> fazê-lo, pòl-a -> pô-la
    t = re.sub(r"(" + W + r"*?)([aeiouòó])l-(o|a|os|as)\b", lambda m: m.group(1) + ACC.get(m.group(2), 'ô') + '-l' + m.group(3), t)
    t = re.sub(r'\bá(s?)\b', r'à\1', t)
    t = re.sub(r'\bÁ(s?)\b', r'À\1', t)
    t = re.sub(r'_([^_]+)_', r'*\1*', t)
    t = re.sub(r"-lh'? (os|as|o|a)\b", r'-lh\1', t)
    t = t.replace('seu habito', 'seu hábito').replace('o habito', 'o hábito')
    t = t.replace('^{ma}', 'ma').replace('lugar pura ella', 'lugar para ella').replace('A creança, a anjo e flôr', 'A creança, o anjo e a flôr')
    t = re.sub(r'\bh(ade|eide)\b', lambda m: {'ade': 'há de', 'eide': 'hei de'}[m.group(1)], t)
    return t

# Respellings to try, applied in any combination, then any accents the
# dictionary suggests.
RULES = [
    (r'ph', 'f'), (r'th', 't'), (r'y', 'i'), (r'chr', 'cr'),
    (r'll', 'l'), (r'tt', 't'), (r'mm', 'm'), (r'ff', 'f'), (r'pp', 'p'), (r'gg', 'g'), (r'bb', 'b'), (r'dd', 'd'), (r'nn', 'n'),
    (r'cc', 'c'), (r'cç', 'ç'),
    (r'z', 's'), (r's', 'z'), (r'ç', 's'), (r'ss', 'ç'), (r'x', 's'),
    (r'ct', 't'), (r'pt', 't'), (r'mpt', 'nt'), (r'cç', 'ç'), (r'pç', 'ç'),
    (r'^cre', 'cri'), (r'cre', 'cri'), (r'^e', 'i'), (r'eg', 'ig'), (r'^de', 'di'),
    (r'om', 'on'), (r'em', 'en'), (r'mn', 'n'),
    (r'h', ''),
    (r'ea$', 'eia'), (r'éa', 'eia'), (r'eo$', 'éu'), (r'éo', 'éu'), (r'ou', 'oi'), (r'oe', 'ói'), (r'oes$', 'óis'), (r'ae', 'ai'), (r'aes$', 'ais'),
    (r'ui$', 'uí'), (r'iu$', 'iu'), (r'eu$', 'eu'),
    (r'sinh', 'zinh'), (r'sit', 'zit'),
    (r'ó', 'o'), (r'ô', 'o'), (r'ê', 'e'), (r'é', 'e'), (r'á', 'a'), (r'è', 'e'), (r'ò', 'o'), (r'à', 'a'), (r'í', 'i'),
]

def variants(w, depth=3):
    seen = {w: 0}
    frontier = [w]
    for d in range(1, depth + 1):
        nxt = []
        for v in frontier:
            for pat, rep in RULES:
                for m in re.finditer(pat, v):
                    n = v[:m.start()] + rep + v[m.end():]
                    if n not in seen:
                        seen[n] = d
                        nxt.append(n)
        frontier = nxt
    return seen

_sug = {}
def suggest_many(ws):
    ws = [w for w in dict.fromkeys(ws) if w not in _sug]
    if not ws:
        return
    out = hun(ws, '-a').splitlines()[1:]
    # One block per input line, blank-line separated; '*' known, '&' with suggestions, '#' none.
    blocks, cur = [], []
    for line in out:
        if line == '':
            blocks.append(cur); cur = []
        else:
            cur.append(line)
    for w, blk in zip(ws, blocks):
        sug = []
        for line in blk:
            if line.startswith('&'):
                sug += [x.strip() for x in line.split(':', 1)[1].split(',')]
        _sug[w] = sug

VS = {}
def resolve(w):
    """Modern spelling for one unknown word, or None."""
    vs = VS[w]
    hits = sorted((d, v) for v, d in vs.items() if _known[v])
    best, bd = (hits[0][1], hits[0][0]) if hits else (None, 99)
    if bd > 1:
        pv = {}
        for v, d in vs.items():
            pv.setdefault(plain(v), d)
        for v in near(w):
            for s in _sug.get(v, [])[:5]:
                if plain(s) in pv and ' ' not in s and '-' not in s and pv[plain(s)] < bd:
                    best, bd = s, pv[plain(s)]
    if best is None:
        return None
    return best[0].upper() + best[1:] if w[0].isupper() else best

def near(w):
    return [v for v, d in sorted(VS[w].items(), key=lambda x: x[1]) if d <= 1][:30]

TOKEN = re.compile(W + r"+")
fx = [{'title': fixed(s['title']), 'paras': [fixed(p) for p in s['paras']], 'old': s['paras'], 'title_old': s['title']} for s in stories]
alltext = '\n'.join([s['title'] for s in fx] + [p for s in fx for p in s['paras']])
toks = TOKEN.findall(alltext)
known_many(toks)
unknown = collections.Counter(t for t in toks if not _known[t])
MAP, LEFT = {}, {}
for t in unknown:
    VS[t] = variants(t.lower())
known_many([v for t in unknown for v in VS[t]])
suggest_many([v for t in unknown for v in near(t)])
for t, n in unknown.items():
    if t in HAND or t.lower() in HAND:
        h = HAND.get(t) or HAND[t.lower()]
        MAP[t] = h if t in HAND or not t[0].isupper() else h[0].upper() + h[1:]
        continue
    r = resolve(t)
    if r:
        MAP[t] = r
    else:
        LEFT[t] = n

# Verbs before -lo: buscá-lo, conhecê-lo, pô-lo. Check the infinitive.
CLITIC = re.compile(r'(' + W + r'+)(?=-l[oa]s?\b)')
UNACC = {'á': 'a', 'ê': 'e', 'ô': 'o'}
REACC = {'a': 'á', 'e': 'ê', 'o': 'ô'}
CMAP = {}
for t in set(CLITIC.findall(alltext)):
    if t in HAND or t.lower() in HAND:
        CMAP[t] = HAND.get(t) or HAND[t.lower()]
        continue
    last = t[-1]
    inf = (t[:-1] + UNACC.get(last, last) + 'r').lower()
    if known(inf):
        CMAP[t] = t
        continue
    vs = variants(inf, 2)
    known_many(vs)
    hits = sorted((d, v) for v, d in vs.items() if _known[v] and v.endswith('r'))
    if hits:
        b = hits[0][1][:-1]
        b = b[:-1] + REACC.get(b[-1], b[-1])
        CMAP[t] = b[0].upper() + b[1:] if t[0].isupper() else b
        if CMAP[t] != t:
            print('clitic', t, '->', CMAP[t], file=sys.stderr)
    else:
        CMAP[t] = t
        print('clitic?', t, file=sys.stderr)

for t in set(toks):
    if t in HAND:
        MAP[t] = HAND[t]
    elif t.lower() in HAND and t[0].isupper() and t not in MAP:
        h = HAND[t.lower()]
        MAP[t] = h[0].upper() + h[1:]

def apply(t):
    def one(m):
        w = m.group(0)
        if re.match(r'-l[oa]s?\b', t[m.end():]):
            return CMAP.get(w, w)
        return MAP.get(w, w)
    return TOKEN.sub(one, t)

out = [{'title': apply(s['title']), 'title_old': s['title_old'], 'paras': [apply(p) for p in s['paras']], 'old': s['old']} for s in fx]
json.dump(out, open('modern.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open('auto.tsv', 'w', encoding='utf-8') as f:
    for t, r in sorted(MAP.items(), key=lambda x: -unknown[x[0]]):
        if t not in HAND and t.lower() not in HAND:
            f.write(f'{t}\t{r}\t{unknown[t]}\n')
with open('left.tsv', 'w', encoding='utf-8') as f:
    for t, n in sorted(LEFT.items(), key=lambda x: -x[1]):
        f.write(f'{t}\t{n}\n')
print(len(stories), 'stories', sum(len(s['paras']) for s in stories), 'paragraphs;', len(unknown), 'unknown,', len(MAP), 'mapped,', len(LEFT), 'left', file=sys.stderr)
