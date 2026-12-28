"""Prepare one local, unpublished catalogue feature per run."""
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import Image, ImageDraw, ImageFont, ImageOps

root = Path(__file__).resolve().parents[1]
queue = root / 'socials/queue'
queue.mkdir(exist_ok=True)
items = json.loads((root / 'data/items.json').read_text())
selected = sys.argv[1] if len(sys.argv) > 1 else None
item = next((i for i in items if (i['id'] == selected if selected else
             not i.get('duplicate') and not (queue / i['id']).exists())), None)
if not item:
    sys.exit('No matching item left.')
dest = queue / item['id']
if dest.exists():
    sys.exit('Already prepared.')
url = 'https://godemperordoom.co/#' + item['id']
title = item['name']
fact = item.get('short') or item['note']
label = f"{item['maker']} · {item['year']}"
credit = 'Photo credit — ' + item['credit']
body = f"{title} ({item['year']})\n\n{fact}"
x = body if len(body) <= 248 else f'{title} ({item["year"]})'
copy = {'x': x + '\n\n' + url, 'instagram': body + '\n\n' + credit + '\nFull catalogue at godemperordoom.co',
        'youtube': {'title': title[:100], 'description': body + '\n' + credit + '\n' + url},
        'tiktok': body + '\n' + credit + '\n#GodEmperorDoom #MarvelCollectibles',
        'source': url, 'alt': item['photos'][0]['alt'], 'status': 'local draft'}
photo = ImageOps.exif_transpose(Image.open(root / 'photos' / item['photos'][0]['file'])).convert('RGBA')
gold = '#855612'
def plate(path, caption, height=1350):
    canvas = ImageOps.fit(Image.open(root / 'marble.webp').convert('RGB'), (1080,height))
    canvas = Image.blend(canvas, Image.new('RGB',canvas.size,'#faf9f6'),.66)
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((36,36,1044,height-36),outline=gold,width=3)
    def line(text,y,size,color=gold,limit=910):
        while size >= 22:
            font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf',size)
            if draw.textlength(text,font=font) <= limit:
                draw.text((540,y),text,font=font,fill=color,anchor='mm')
                return
            size -= 1
        raise ValueError(text)
    top = (height-1350)//2
    line('G O D   E M P E R O R   D O O M',top+102,34)
    line(title,top+192,58,'#26232d')
    rows = ['']
    for word in caption.split():
        if len(rows[-1])+len(word)>41:
            rows.append('')
        rows[-1] = (rows[-1]+' '+word).strip()
    bottom = top+1180-50*len(rows)
    image = ImageOps.contain(photo,(870,bottom-top-258))
    canvas.paste(image,((1080-image.width)//2,(top+258+bottom-image.height)//2),image)
    for n,row in enumerate(rows):
        line(row,bottom+55+50*n,40,'#26232d')
    line('godemperordoom.co',top+1240,32)
    canvas.save(path)
with TemporaryDirectory(dir=queue) as temp:
    folder = Path(temp)
    (folder/'drafts.json').write_text(json.dumps(copy,indent=2,ensure_ascii=False))
    plate(folder/'cover.png',label)
    plate(folder/'detail.png',fact)
    plate(folder/'vertical-cover.png',label,1920)
    Path(temp).rename(dest)
print(dest)
