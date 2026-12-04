"""Build the standalone home-screen web app (PWA) into web/ from index.html."""
import json, re, shutil, hashlib, os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.dirname(ROOT)  # repo root = published site
src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
os.makedirs(os.path.join(OUT, 'packs'), exist_ok=True)
shutil.copy(os.path.join(ROOT, 'packs/p1.json'), os.path.join(OUT, 'packs/p1.json'))

# ---- icon from the mochi sprite
m = re.search(r'const PORT=(\{.*?\});\n', src)
port = json.loads(m.group(1))
rows = port['mochi'][1].split('|')
PC = {'o':'#2a1630','w':'#fff4f0','p':'#f3b9c8','c':'#ff86a6','e':'#1a0f22','g':'#46c070','G':'#23784a','h':'#ffffff','M':'#1a0f22','N':'#fff4f0'}
def icon(size, path):
    im = Image.new('RGB', (size, size), '#a9ad9c'); d = ImageDraw.Draw(im)
    cell = size * 0.7 / 16; ox = (size - cell * 16) / 2; oy = (size - cell * 14) / 2 + cell * 0.3
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.': continue
            d.rectangle([ox + x * cell, oy + y * cell, ox + (x + 1) * cell, oy + (y + 1) * cell], fill=PC[ch])
    im.save(os.path.join(OUT, path))
for sz, name in [(180, 'icon-180.png'), (192, 'icon-192.png'), (512, 'icon-512.png')]:
    icon(sz, name)

# ---- manifest
json.dump({"name": "고전게임 일본어", "short_name": "게임일본어", "start_url": "./", "scope": "./", "display": "standalone",
           "background_color": "#a9ad9c", "theme_color": "#a9ad9c",
           "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
                     {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"}]},
          open(os.path.join(OUT, 'manifest.webmanifest'), 'w', encoding='utf-8'), ensure_ascii=False)

# ---- page: add home-screen tags + update banner
head = '''<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="게임일본어">
<meta name="theme-color" content="#a9ad9c">
</head>'''
page = src.replace('</head>', head, 1)
banner = '''<div id="upd" hidden style="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(74px + env(safe-area-inset-bottom));z-index:40;display:none;gap:10px;align-items:center;background:var(--pan);color:var(--ink);border:3px solid var(--edge);border-radius:8px;padding:8px 12px;font:14px 'Noto Sans KR';box-shadow:0 0 0 3px var(--out);white-space:nowrap">새 버전이 있어요 <button class="sm pri" id="updB">업데이트</button></div>
<script>
{if('serviceWorker' in navigator){let ref=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!ref){ref=true;location.reload()}});
navigator.serviceWorker.register('sw.js').then(reg=>{const show=w=>{const u=document.getElementById('upd');u.style.display='flex';document.getElementById('updB').onclick=()=>{u.style.display='none';if(w.state=='redundant'||w.state=='activated')location.reload();else w.postMessage('skip')}};
if(reg.waiting&&navigator.serviceWorker.controller)show(reg.waiting);
reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state=='installed'&&navigator.serviceWorker.controller)show(w)})});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update()})}).catch(()=>{})}}
</script>
</body>'''
page = page.replace('</body>', banner, 1)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(page)

# ---- service worker: versioned by content so every change triggers the update banner
files = ['./', 'index.html', 'packs/p1.json', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']
h = hashlib.sha1()
for f in files[1:]: h.update(open(os.path.join(OUT, f), 'rb').read())
ver = h.hexdigest()[:10]
sw = f'''const V='rjp-{ver}',FILES={json.dumps(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!=V&&k!='rjp-fonts').map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{{if(e.data=='skip')self.skipWaiting()}});
self.addEventListener('fetch',e=>{{const u=new URL(e.request.url);if(e.request.method!='GET')return;
 if(u.hostname.includes('fonts.g')){{e.respondWith(caches.open('rjp-fonts').then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{{c.put(e.request,n.clone());return n}}))));return}}
 if(u.origin==location.origin)e.respondWith(caches.match(e.request,{{ignoreSearch:true}}).then(r=>r||fetch(e.request)))}});
'''
open(os.path.join(OUT, 'sw.js'), 'w').write(sw)
print('built web/ version', ver)
