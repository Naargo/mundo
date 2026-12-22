"""Tag learners' Portuguese with graph cells, and list what the graph misses.

python3 scripts/graph/tag.py index.json msgs.json names.json > report.md
msgs.json is `wrangler d1 execute --json` output of messages; names.json maps
user_sub to a label. Needs `pip install wordfreq`.
"""
import json, re, sys, unicodedata
from collections import defaultdict
from datetime import datetime, timezone
from wordfreq import zipf_frequency as z

idx = json.load(open(sys.argv[1]))
rows = json.load(open(sys.argv[2]))[0]['results']
names = json.load(open(sys.argv[3]))
nodes = idx['nodes']

def fold(s):
    return unicodedata.normalize('NFC', ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn'))

TOK = re.compile(r"[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)*")

def strip_passages(t):
    return re.sub(r'<passage[^>]*>.*?</passage>', ' ', t, flags=re.S)

def classify(tokens):
    """'pt', 'en' or None per token; ambiguous ones take the nearest strong neighbour."""
    out = []
    for t in tokens:
        l = t.lower()
        pt, en = z(l, 'pt'), z(l, 'en')
        inidx = l in idx['exact'] or fold(l) in idx['folded']
        if (pt >= 2 or inidx) and pt > en + 1: out.append('pt')
        elif en >= 2 and en > pt + 1: out.append('en')
        elif inidx and en < 2: out.append('pt')
        else: out.append(None)
    for i, c in enumerate(out):
        if c is None:
            near = [out[j] for d in range(1, 4) for j in (i - d, i + d) if 0 <= j < len(out) and out[j]]
            out[i] = near[0] if near else 'en'
    return out

def day(ms):
    return datetime.fromtimestamp(ms / 1000, timezone.utc).strftime('%m-%d')

PHRASES = sorted((k for k in idx['exact'] if ' ' in k), key=len, reverse=True)

by_user = defaultdict(list)
for r in rows: by_user[r['user_sub']].append(r)

for sub, msgs in by_user.items():
    msgs.sort(key=lambda r: r['seq'])
    cells = defaultdict(lambda: {'built': 0, 'echo': 0, 'days': set(), 'shown': 0, 'noaccent': 0})
    missing = defaultdict(lambda: {'n': 0, 'taught': False})
    taught_words = set()
    pt_tokens = covered = 0
    prev_tutor = ''
    for r in msgs:
        text = strip_passages(r['content'])
        if r['role'] == 'assistant':
            prev_tutor = text.lower()
            for m in re.findall(r'\[\[(.+?)\]\]', text):
                ml = m.lower()
                for ph in PHRASES:
                    if ph in ml:
                        for c in idx['exact'][ph]: cells[(c['concept'], c['key'])]['shown'] += 1
                        ml = ml.replace(ph, ' ')
                for t in TOK.findall(ml):
                    l = t.lower(); taught_words.add(l)
                    for c in idx['exact'].get(l, []): cells[(c['concept'], c['key'])]['shown'] += 1
            continue
        # Phrases first (se faz favor, bom dia), longest first, then words.
        low = text.lower()
        for ph in PHRASES:
            for m in re.finditer(r'(?<![a-zà-ÿ])' + re.escape(ph) + r'(?![a-zà-ÿ])', low):
                echo = re.search(r'(?<![a-zà-ÿ])' + re.escape(ph) + r'(?![a-zà-ÿ])', prev_tutor) is not None
                for cell in idx['exact'][ph]:
                    e = cells[(cell['concept'], cell['key'])]
                    e['echo' if echo else 'built'] += 1
                    e['days'].add(day(r['created_at']))
                pt_tokens += 1; covered += 1
            low = re.sub(r'(?<![a-zà-ÿ])' + re.escape(ph) + r'(?![a-zà-ÿ])', ' ', low)
        toks = TOK.findall(low)
        for t, c in zip(toks, classify(toks)):
            if c != 'pt': continue
            l = t.lower(); pt_tokens += 1
            hit = idx['exact'].get(l)
            noacc = False
            if not hit:
                hit = idx['folded'].get(fold(l)); noacc = bool(hit)
            if not hit:
                missing[l]['n'] += 1
                continue
            covered += 1
            echo = re.search(r'(?<![a-zà-ÿ])' + re.escape(l) + r'(?![a-zà-ÿ])', prev_tutor) is not None
            for cell in hit:
                e = cells[(cell['concept'], cell['key'])]
                e['echo' if echo else 'built'] += 1
                e['days'].add(day(r['created_at']))
                if noacc: e['noaccent'] += 1
    for l in missing: missing[l]['taught'] = l in taught_words
    name = names.get(sub, sub)
    print(f"## {name}\n")
    print(f"{sum(1 for r in msgs if r['role']=='user')} messages. Portuguese tokens they wrote: {pt_tokens}, in the graph: {covered} ({100*covered//max(pt_tokens,1)}%).\n")
    print("### Cells they produced\n")
    print("| cell | built | echoed | days | tutor showed | no accent |\n|---|---|---|---|---|---|")
    prod = [(k, v) for k, v in cells.items() if v['built'] or v['echo']]
    prod.sort(key=lambda kv: (-kv[1]['built'], -kv[1]['echo']))
    for (concept, key), v in prod:
        print(f"| {concept} × {key} | {v['built']} | {v['echo']} | {len(v['days'])} | {v['shown']} | {v['noaccent'] or ''} |")
    grammar = defaultdict(set)
    for (concept, key), v in prod:
        if v['built'] and key not in ('base', 'word'): grammar[key].add(concept)
    print("\n### Grammar, by how many words they built it with\n")
    for g, ws in sorted(grammar.items(), key=lambda kv: -len(kv[1])):
        print(f"- {g} ({nodes.get(g, {}).get('name', '?')}): {', '.join(sorted(ws))}")
    shown_only = sorted([k for k, v in cells.items() if v['shown'] and not v['built'] and not v['echo']])
    print(f"\n### Shown by the tutor, never written by them: {len(shown_only)} cells\n")
    print(', '.join(f"{c}×{k}" for c, k in shown_only) or '-')
    print("\n### Portuguese they wrote that the graph doesn't have\n")
    for l, v in sorted(missing.items(), key=lambda kv: -kv[1]['n']):
        print(f"- {l} ×{v['n']}{' (tutor taught it)' if v['taught'] else ''}")
    tw = sorted(w for w in taught_words if w not in idx['exact'] and fold(w) not in idx['folded'] and z(w, 'pt') > z(w, 'en'))
    print(f"\n### Words the tutor taught ([[...]]) that the graph doesn't have: {len(tw)}\n")
    print(', '.join(tw))
    print()
