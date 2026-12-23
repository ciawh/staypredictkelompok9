import csv,io,re,json
from pathlib import Path
import pandas as pd
import Hotel_Random_Forest as rf
root=Path(__file__).resolve().parent
p=root/'data/yogyakarta.js'
s=(root/'original_catalog.js').read_text(); prefix,raw=s.split('`',1); raw=raw.rsplit('`',1)[0]
old=list(csv.DictReader(io.StringIO(raw.strip())))
def key(x): return ' '.join(str(x).casefold().split())
lookup={}
for r in old: lookup.setdefault(key(r['Nama Hotel']),[]).append(r)
df=rf.load_data(root/'hotel_dataset.xlsx'); out=[]; matched=0
for i,r in df.iterrows():
    candidates=lookup.get(key(r['Nama Hotel']),[])
    m=candidates[0] if len(candidates)==1 else {}; matched+=bool(m)
    out.append({'ID':str(i),'Nama Hotel':r['Nama Hotel'],'Harga':r['Harga'],'Rating Angka':m.get('Rating Angka',''),'Predikat':m.get('Predikat',''),'Wilayah':r['Wilayah'],'Link':m.get('Link',''),'Bintang Hotel':r['Bintang Hotel']})
b=io.StringIO(); w=csv.DictWriter(b,fieldnames=list(out[0]));w.writeheader();w.writerows(out)
p.write_text(prefix.removesuffix('String.raw')+json.dumps(b.getvalue(),ensure_ascii=False)+');\n'); print('Matched metadata:',matched)
