#!/usr/bin/env python3
"""Package licensed Commons images using exact entity titles; skip unresolved matches."""
import json,re,html,sys,urllib.request,urllib.parse,pathlib,concurrent.futures
root=pathlib.Path(sys.argv[1])
index=root/'index.html'
s=index.read_text(encoding='utf-8')
m=re.search(r'var SAMPLE=(\[.*?\]);',s)
data=json.loads(m.group(1))
ua='MapSStoried educational map/2.0 (https://github.com/2KirKa2/history-map)'
def get(url,timeout=12):
    req=urllib.request.Request(url,headers={'User-Agent':ua})
    with urllib.request.urlopen(req,timeout=timeout) as f:
        return f.read(2_000_000)
def api(host,params):
    return json.loads(get('https://'+host+'/w/api.php?'+urllib.parse.urlencode(dict(params,format='json'))))
def clean(x):
    return html.unescape(re.sub(r'<[^>]+>','',x or '')).strip()
# Exact Russian sitelinks only, not approximate image search.
titles={'s6':'ВДНХ','l1':'Усадьба Люблино','k1':'Церковь Вознесения в Коломенском','m9':'Кузьминки (усадьба)','m12':'Московский Кремль','m13':'Храм Василия Блаженного','m14':'Государственный исторический музей','m15':'ГУМ','m16':'Большой театр','m17':'Малый театр','m18':'Пашков дом','m19':'Третьяковская галерея','m20':'Храм Христа Спасителя','m21':'Государственный музей изобразительных искусств имени А. С. Пушкина','m22':'Дом на набережной','m23':'Зарядье (парк)','m24':'Старый Английский двор','m25':'Палаты бояр Романовых','m26':'Александровский сад (Москва)','m27':'Манеж (Москва)','m28':'Мавзолей Ленина','m29':'Спасская башня','m30':'Царь-пушка','m31':'Царь-колокол','m32':'Метрополь (гостиница, Москва)','m33':'Дом Мельникова','m34':'Театр имени Е. Б. Вахтангова','m35':'Дом-музей Марины Цветаевой','m36':'Музей Москвы','m37':'Провиантские склады','m38':'Парк Горького (Москва)','m39':'Нескучный сад','m40':'Крымский мост','m41':'Новодевичий монастырь','m42':'Донской монастырь','m43':'Симонов монастырь','m44':'Крутицкое подворье','m46':'Московский зоопарк','m47':'Московский планетарий','m48':'Эрмитаж (сад)','m50':'Белорусский вокзал','m51':'Казанский вокзал','m52':'Ленинградский вокзал','m53':'Ярославский вокзал','m54':'Шуховская башня','m55':'Останкинская телебашня','m56':'Музей космонавтики (Москва)','m57':'Покорителям космоса','m58':'Главный ботанический сад имени Н. В. Цицина РАН','m59':'Останкино (усадьба)','m60':'Петровский путевой дворец','m61':'Северный речной вокзал','m62':'Сокольники (парк)','m63':'Кусково','m64':'Измайловский остров','m65':'Покровский собор в Измайлове','m66':'Измайловский парк','m67':'Лефортовский парк','m68':'Екатерининский дворец (Москва)','m69':'Андроников монастырь','m70':'Рогожское кладбище','m71':'Царицыно (дворцово-парковый ансамбль)','m72':'Дворец Алексея Михайловича в Коломенском','m74':'Узкое','m75':'Храм Живоначальной Троицы в Орехове-Борисове','m76':'Данилов монастырь','m77':'Главное здание МГУ','m78':'Триумфальные ворота (Москва)','m79':'Музей Победы','m81':'Лужники (стадион)','m82':'Церковь Покрова в Филях','m83':'Бородинская панорама','m84':'Киевский вокзал','n20-1':'Воронцово (усадьба)','n20-2':'Храм Усекновения главы Иоанна Предтечи в Дьякове','n20-4':'Домик Петра I (Коломенское)','n20-5':'Храм Казанской иконы Божией Матери в Коломенском','n20-12':'Большой дворец (Царицыно)','n20-13':'Хлебный дом','n20-14':'Фигурный мост','n20-15':'Оперный дом (Царицыно)'}
bytitle={v:k for k,v in titles.items()}
files={}
for i in range(0,len(titles),20):
    batch=list(titles.values())[i:i+20]
    try:
        res=api('www.wikidata.org',{'action':'wbgetentities','sites':'ruwiki','titles':'|'.join(batch),'props':'claims|sitelinks'})
        for ent in res.get('entities',{}).values():
            title=ent.get('sitelinks',{}).get('ruwiki',{}).get('title')
            p=bytitle.get(title)
            if p and ent.get('claims',{}).get('P18'):
                for claim in ent['claims']['P18'][:2]:
                    val=claim.get('mainsnak',{}).get('datavalue',{}).get('value')
                    if isinstance(val,str): files.setdefault(p,[]).append(val)
    except Exception as e: print('Wikidata batch skipped:',e)
for p in data:
    for ph in p.get('photos',[]):
        url=ph.get('src','')
        if 'Special:FilePath/' in url:
            name=urllib.parse.unquote(url.split('Special:FilePath/',1)[1].split('?',1)[0])
            files.setdefault(p['id'],[]).insert(0,name)
pdir=root/'photos';pdir.mkdir(exist_ok=True)
tasks=[(pid,name,j) for pid,ns in files.items() for j,name in enumerate(dict.fromkeys(ns)) if j<2]
def download(task):
    pid,name,j=task
    try:
        res=api('commons.wikimedia.org',{'action':'query','titles':'File:'+name,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':'640','iiextmetadatafilter':'Artist|LicenseShortName|LicenseUrl|DateTimeOriginal|ObjectName','redirects':'1'})
        page=next(iter(res['query']['pages'].values()))
        ii=page['imageinfo'][0]
        meta=ii['extmetadata']
        def field(k): return clean(meta.get(k,{}).get('value',''))
        license=field('LicenseShortName')
        if not re.match(r'^(CC BY(?:-SA)? [1-4]\.|CC0|Public domain|PDM)',license,re.I): return None
        author=field('Artist')
        if not author and not re.search('public domain|CC0|PDM',license,re.I):return None
        url=ii.get('thumburl',ii.get('url'))
        if not url or urllib.parse.urlparse(url).hostname!='upload.wikimedia.org':return None
        raw=get(url,15)
        if raw[:3]==b'\xff\xd8\xff': ext='jpg'
        elif raw[:8]==b'\x89PNG\r\n\x1a\n': ext='png'
        else:return None
        filename=pid+'-'+str(j)+'.'+ext
        (pdir/filename).write_bytes(raw)
        dt=field('DateTimeOriginal'); y=int(dt[:4]) if re.match(r'^(18|19|20)\d\d',dt) else None
        return pid,name,{'y':y,'k':'archive' if y and y<2000 else ('modern' if y else 'unknown'),'cap':(author or 'Автор не указан')+' · '+license,'src':'photos/'+filename,'credit':ii['descriptionurl'],'license':field('LicenseUrl') or 'https://commons.wikimedia.org/wiki/Commons:Licensing'}
    except Exception as e:
        print('Photo skipped:',pid,name,e);return None
results={}
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
    for x in pool.map(download,tasks):
        if x:results.setdefault(x[0],[]).append(x)
count=0
for p in data:
    for _,name,photo in results.get(p['id'],[]):
        old=next((x for x in p.get('photos',[]) if urllib.parse.unquote(x.get('src','')).split('Special:FilePath/')[-1].split('?')[0]==name),None)
        if old:
            old['src']=photo['src']
        else:p.setdefault('photos',[]).append(photo)
        count+=1
index.write_text(s[:m.start(1)]+json.dumps(data,ensure_ascii=False,separators=(',',':'))+s[m.end(1):],encoding='utf-8')
print('PACKAGED_PHOTOS',count,'PLACES_WITH_LOCAL_PHOTOS',len(results))
