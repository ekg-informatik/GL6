# Baut index.html und version.txt aus src/. Nach jeder Änderung: python3 build.py, dann beides committen.
# Stationen: jede Datei in src/stationen/*.js wird in Dateinamen-Reihenfolge eingebaut.
import hashlib, glob
base=open('src/base.css').read(); stc=open('src/stationen.css').read()+open('src/agent.css').read()+open('src/labor.css').read()+open('src/wp7.css').read()+open('src/gl.css').read()+open('src/start.css').read()+open('src/welt.css').read()
js=open('src/app.js').read().replace('/*@@DATEN@@*/',open('src/daten.js').read())
teile=js.split('/* ---------- Start ---------- */')
stat=''.join(open(f).read()+'\n' for f in sorted(glob.glob('src/stationen/*.js')))+open('src/agent.js').read()+'\n'+open('src/welt.js').read()+'\n'
VER=hashlib.sha1((base+stc+js+stat).encode()).hexdigest()[:10]
alles=(teile[0]+stat+'/* ---------- Start ---------- */'+teile[1]).replace('__VERSION__',VER)
FACE='''@font-face{font-family:"Hyperlegible";font-style:normal;font-weight:200 800;font-display:swap;src:url("fonts/ahl-latin.woff2") format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Hyperlegible";font-style:normal;font-weight:200 800;font-display:swap;src:url("fonts/ahl-latin-ext.woff2") format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:"Lilita One";font-style:normal;font-weight:400;font-display:swap;src:url("fonts/lilita-latin.woff2") format("woff2")}
@font-face{font-family:"Fredoka";font-style:normal;font-weight:500;font-display:swap;src:url("fonts/fredoka-latin-500.woff2") format("woff2")}
@font-face{font-family:"Fredoka";font-style:normal;font-weight:600;font-display:swap;src:url("fonts/fredoka-latin-600.woff2") format("woff2")}
@font-face{font-family:"Fredoka";font-style:normal;font-weight:700;font-display:swap;src:url("fonts/fredoka-latin-700.woff2") format("woff2")}
@font-face{font-family:"Hyperlegible Mono";font-style:normal;font-weight:200 800;font-display:swap;src:url("fonts/ahm-latin.woff2") format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
'''
html=f'''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>GL 6</title>
<meta name="theme-color" content="#1E7F5C">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/svg+xml" href="icon.svg">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="GL 6">
<style>{FACE}{base}{stc}</style>
</head>
<body>
<main id="app"></main>
<script src="vendor/supabase.js"></script>
<script>
{alles}
</script>
</body>
</html>
'''
open('index.html','w').write(html);open('version.txt','w').write(VER+'\n')
# Lehrer-Seite: gleiche App unter lehrer/ (ohne „.html“ in der Adresse), eigenes Manifest -> Startbildschirm öffnet die Lehrer-Ansicht.
# <base href="../"> laesst alle relativen Pfade (Schriften, Bilder, sw.js) wie gewohnt auf den App-Ordner zeigen.
import os
os.makedirs('lehrer',exist_ok=True)
open('lehrer/index.html','w').write(html.replace('<head>','<head>\n<base href="../">',1).replace('<link rel="manifest" href="manifest.webmanifest">','<link rel="manifest" href="manifest-lehrer.webmanifest">')
  .replace('<title>GL 6</title>','<title>GL 6 · Lehrkraft</title>').replace('content="GL 6">','content="GL6 Lehrkraft">'))
# alte Adresse lehrer.html gibt es nicht mehr: GitHub Pages liefert sonst lehrer.html auch fuer /lehrer/ aus.
# 404.html leitet alte Links (lehrer.html, #lehrer) auf lehrer/ um.
if os.path.exists('lehrer.html'):os.remove('lehrer.html')
open('404.html','w').write('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>GL 6</title><script>(function(){var p=location.pathname,i=p.indexOf("/GL6/"),w=i>=0?p.slice(0,i+5):"/";if(/lehrer/.test(p)&&p!==w+"lehrer/")location.replace(w+"lehrer/"+(location.hash||"#lehrer"));else if(p!==w)location.replace(w+location.hash)})()</script><p style="font-family:sans-serif">Weiter zu <a href="/GL6/">GL 6</a></p>\n')

print(VER)
