/* WP7 · Wort-Karten (Talib 04.12.2026): Fachwörter im Auftrag werden markiert. Zeigen oder Tippen erklärt sie.
   Beim ersten Mal öffnet sich die Erklärung von selbst. */
const WP7_WOERTER=[
  [["Bug","Bugs"],"🐞","Ein Fehler im Code. Der Name kommt von 1947: Damals saß eine echte Motte im Computer und hat ihn gestört."],
  [["Link","Links"],"🔗","Ein Text oder Bild zum Anklicken. Ein Klick bringt dich zu einer anderen Seite, wie eine Tür."],
  [["Tag","Tags"],"🏷️","Ein Befehl in spitzen Klammern, zum Beispiel &lt;h1&gt;. Meist gibt es ein Start-Tag und ein End-Tag mit /."],
  [["Datei","Dateien","Dateiname","Dateinamen"],"📄","Ein gespeichertes Dokument mit Namen, zum Beispiel hobbys.html. Jede Webseite ist eine eigene Datei."],
  [["Browser"],"🌐","Das Programm, das Webseiten anzeigt: Chrome, Firefox, Safari oder Edge."],
  [["Menü"],"🧭","Eine Reihe von Links oben auf jeder Seite. Damit kommt man überall hin."],
  [["HTML"],"📝","Die Sprache, in der Webseiten geschrieben werden. Sie besteht aus Tags."],
  [["Code"],"⌨️","Text, den ein Computer versteht. Bei Webseiten ist das HTML."],
  [["Startseite"],"🏠","Die erste Seite einer Website. Sie heißt fast immer index.html."],
  [["Website","Websites"],"🗺️","Alle Seiten zusammen, die über Links verbunden sind. Eine einzelne Seite heißt Webseite."],
  [["Tab","Tabs"],"🗂️","Ein Reiter oben. Jeder Tab zeigt eine andere Datei oder Seite."],
  [["Ordner"],"📁","Ein Behälter für Dateien. Alle Seiten deiner Website liegen im selben Ordner."],
  [["alt-Text"],"💬","Eine kurze Beschreibung des Bildes. Sie wird vorgelesen oder angezeigt, wenn das Bild fehlt."],
  [["Pixel"],"🔲","Ein winziger Bildpunkt. Ein Handy ist etwa 400 Pixel breit, ein PC-Bildschirm etwa 1900."],
  [["Zauber-Zeile"],"✨","Die viewport-Zeile im head. Sie sagt dem Handy: Nimm deine echte Breite."],
  [["CSS"],"🎨","Die Sprache für das Aussehen: Farben, Größen, Abstände."],
  [["Sprungmarke","Sprungmarken"],"📍","Ein Ziel auf derselben Seite. Man setzt es mit id und springt mit href=\"#…\" dorthin."],
  [["404"],"🤖","Fehler 404 heißt: Diese Seite wurde nicht gefunden."],
  [["Vorlese-Programm"],"🔊","Ein Programm, das blinden Menschen vorliest, was auf dem Bildschirm steht."]];
const WP7_W={};WP7_WOERTER.forEach(([f,ico,t])=>f.forEach(x=>WP7_W[x]={ico,t,haupt:f[0]}));
const WP7_W_RE=new RegExp("(^|[^\\wÄÖÜäöüß-])("+Object.keys(WP7_W).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[-.]/g,"\\$&")).join("|")+")(?![\\wÄÖÜäöüß])","g");
/* markiert jedes Fachwort einmal (nicht in Tags und nicht in <code>) */
function wortMarken(html){if(!html)return html;const schon=new Set();let inCode=0;
  return String(html).split(/(<[^>]+>)/).map(t=>{if(t.startsWith("<")){if(/^<code\b/i.test(t))inCode++;else if(/^<\/code/i.test(t))inCode=Math.max(0,inCode-1);return t}
    if(inCode)return t;
    return t.replace(WP7_W_RE,(alles,vor,m)=>{const w=WP7_W[m];if(!w||schon.has(w.haupt))return alles;schon.add(w.haupt);
      return vor+`<span class="fw" tabindex="0" data-w="${w.haupt}">${m}<span class="fw-def" role="tooltip"><b>${w.ico} ${w.haupt}</b>${w.t}</span></span>`})}).join("")}
/* Neue Wörter beim ersten Mal von selbst erklären (pro Gerät einmal) */
(()=>{let gesehen=[];try{gesehen=JSON.parse(localStorage.getItem("gl6-woerter")||"[]")}catch(e){}
  const pruef=()=>{const w=[...document.querySelectorAll(".fw:not(.geprueft)")];w.forEach(x=>x.classList.add("geprueft"));
    const neu=w.find(x=>!gesehen.includes(x.dataset.w));if(!neu)return;gesehen.push(neu.dataset.w);try{localStorage.setItem("gl6-woerter",JSON.stringify(gesehen))}catch(e){}
    setTimeout(()=>{neu.classList.add("zeig");setTimeout(()=>neu.classList.remove("zeig"),4000)},700)};
  new MutationObserver(()=>{clearTimeout(pruef.t);pruef.t=setTimeout(pruef,120)}).observe(document.documentElement,{childList:true,subtree:true})})();
