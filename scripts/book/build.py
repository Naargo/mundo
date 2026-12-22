# modern.json (from split.py) -> books/contos.json: stories cut into passages of a few
# sentences, never more than about 300 characters, for a beginner to read in
# the chat.
import json, os, re, unicodedata
d = json.load(open('modern.json'))
EN = ["The Mother", "Gold", "Gentleness and Kindness", "The Daisy", "I Don't Want To", "Piloto the Dog", "The Rich Man and the Poor Man", "How a Peasant Learned the Lord's Prayer", "The Talisman", "The Soul", "Alberto", "The Cherry Tree's Song", "The Mountain Giants and the Dwarfs of the Plain", "The Child, the Angel and the Flower", "A Gift for a Gift", "The Ambitious Pine Tree", "The Perfection of God's Works", "João and His Friends", "The Fiddler", "The Peaches", "The Urn of Tears", "Gratitude and Ingratitude", "The Sultan's New Clothes", "A Wise Judgement", "The Grateful Animals", "The Hermit", "Charlemagne and the Abbot of St. Gall", "The Doll", "The Trouble with Riches", "Where There's a Will", "Who Will Be King?", "Mary's Three Veils", "The Children in the Wood", "Little Red Riding Hood", "The Five Dreams", "The King's Church", "The Steadfast Tin Soldier", "Silly João", "Snow White", "The Little Match Girl", "Margarida's First Sin", "A Name Written in Heaven", "The Flax"]
assert len(EN) == len(d), (len(EN), len(d))
MAX = 300

def slug(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def sentences(p):
    return [x for x in re.split(r'(?<=[.!?…])\s+(?=["*\-A-ZÀ-Ú])', p) if x]

def passages(paras):
    out, cur = [], ''
    for p in paras:
        if cur and len(cur) + len(p) + 1 > MAX:
            out.append(cur); cur = ''
        if len(p) <= MAX:
            cur = cur + '\n' + p if cur else p
            continue
        if cur:
            out.append(cur); cur = ''
        chunk = ''
        for s in sentences(p):
            if chunk and len(chunk) + len(s) + 1 > MAX:
                out.append(chunk); chunk = ''
            chunk = chunk + ' ' + s if chunk else s
        if chunk:
            cur = chunk
    if cur:
        out.append(cur)
    return out

stories = []
for s, en in zip(d, EN):
    stories.append({'id': slug(s['title']), 'title': s['title'][0].upper() + s['title'][1:], 'en': en, 'passages': passages(s['paras'])})
book = {
    'id': 'contos',
    'title': 'Contos para a Infância',
    'en': 'Stories for Childhood',
    'by': 'chosen by Guerra Junqueiro, Lisbon 1877',
    'note': 'Public domain, from Project Gutenberg (ebook 16429). Spelling modernized to the current European Portuguese standard; the words and grammar are the 1877 ones.',
    'stories': stories,
}
json.dump(book, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../books/contos.json'), 'w'), ensure_ascii=False, indent=1)
ps = [p for s in stories for p in s['passages']]
print(len(stories), 'stories', len(ps), 'passages, longest', max(map(len, ps)), 'mean', sum(map(len, ps)) // len(ps))
for s in stories: print(f"{len(s['passages']):3} {s['id']:50} {s['en']}")
