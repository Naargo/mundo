"""Ask a model to extend the graph with new nodes, then check what it wrote.

python3 scripts/graph/extend.py index.json <model> words... > out.json
Needs OPENROUTER_API_TOKEN. Prints the nodes and a check report on stderr.
"""
import json, os, re, subprocess, sys, urllib.request

idx = json.load(open(sys.argv[1]))
model = sys.argv[2]
words = sys.argv[3:]
nodes = idx['nodes']
grammar = {k: v for k, v in nodes.items() if v['kind'] in ('grammar', 'pattern')}
fwords = {k: v for k, v in nodes.items() if v['kind'] == 'function-word'}

conc = open(os.path.join(os.path.dirname(__file__), '../../../courses/portuguese/src/content/concepts.ts')).read()
examples = [l.strip().rstrip(',') for l in conc.splitlines() if re.search(r'id: "(pão|comer|falar|obrigado|cerveja)"', l)]

SYSTEM = """You extend a concept graph for a European Portuguese (Portugal, not Brazil) course. Every learnable thing is a node. Word nodes list their forms, keyed by the grammar concept that makes each form available: "base" is the dictionary form, and every other key must be one of the grammar concept ids given. A noun's plural goes under "plural-s"; an adjective's feminine under "adj-gender"; a verb's present under its conjugation's present concept (verb-ar-present...), its past under past-ar or past-er-ir, and so on, only for keys that exist. Forms are European Portuguese spelling (1990 agreement), Portugal's words and conjugations (tu forms included, no você forms needed). requires lists ids of concepts a learner needs first (usually [] for a plain word; a grammar id when the word only makes sense with it). frequency and complexity are 1-5. Add a "topic" field. If a word is really a grammar point the graph lacks, you may add a node of kind "grammar" or "pattern" instead, with requires. Never add a concept the graph already has under another id. Reply with a JSON array of nodes only."""

user = "Grammar concepts (id | what it is):\n" + "\n".join(f"{k} | {v['name']}" for k, v in grammar.items()) + \
    "\n\nFunction words already in the graph (id | what it is):\n" + "\n".join(f"{k} | {v['name']}" for k, v in fwords.items()) + \
    "\n\nExample word nodes:\n" + "\n".join(examples) + \
    ("\n\n" + " ".join(words)[4:] if words and words[0].startswith('ASK:') else "\n\nWrite nodes for: " + ", ".join(words))

req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=json.dumps({
    'model': model, 'max_tokens': 8000,
    'messages': [{'role': 'system', 'content': SYSTEM}, {'role': 'user', 'content': user}],
}).encode(), headers={'Authorization': 'Bearer ' + os.environ['OPENROUTER_API_TOKEN'], 'Content-Type': 'application/json'})
res = json.load(urllib.request.urlopen(req, timeout=300))
text = res['choices'][0]['message']['content']
cost = res.get('usage', {}).get('cost')
out = json.loads(re.sub(r'^```(?:json)?\s*|\s*```$', '', text.strip()))
print(json.dumps(out, ensure_ascii=False, indent=1))

# Checks: schema, ids, keys, and spelling against hunspell pt_PT.
problems = []
ids = set(nodes)
new = {n.get('id') for n in out}
for n in out:
    i = n.get('id')
    if i in ids: problems.append(f"{i}: id already in the graph")
    for r in n.get('requires', []):
        if r not in ids and r not in new: problems.append(f"{i}: requires unknown {r}")
    for k in (n.get('forms') or {}):
        if k != 'base' and k not in grammar and k not in new: problems.append(f"{i}: unknown form key {k}")
allforms = sorted({f for n in out for fs in (n.get('forms') or {}).values() for f in fs for f in f.split()})
bad = subprocess.run(['hunspell', '-d', 'pt_PT', '-l'], input='\n'.join(allforms), capture_output=True, text=True).stdout.split()
for b in bad: problems.append(f"not in pt_PT dictionary: {b}")
print(f"{model}: {len(out)} nodes, {len(allforms)} forms, cost {cost}", file=sys.stderr)
for p in problems: print('  ' + p, file=sys.stderr)
