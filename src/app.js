/* =====================================================================
   GL 6 — Gesellschaftslehre Klasse 6 auf dem iPad (EKG Homberg, GNDO)
   Kinder: Klasse → Tier antippen (beim ersten Mal selbst aussuchen), dann im Lernpfad die nächste Station lösen.
   Lernpfad: Stationen der Reihe nach. Wie sie öffnen, stellt die Lehrkraft pro Klasse ein (wochenweise / alle frei / eine pro Tag). Wer heute fertig ist, darf auf den Spielplatz.
   Anmelden geht nur während der eigenen Stunde (Stundenplan unten) oder wenn die Lehrkraft von Hand öffnet.
   Lehrkraft (#lehrer): Stände sehen, Vornamen zuordnen (nur lokal), Klassen von Hand öffnen/schließen.
   Neue Stunde = neue Datei in src/stationen/ (siehe README).
   ===================================================================== */
const VERSION="__VERSION__";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=q=>document.querySelector(q);
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const lsDel=k=>{try{localStorage.removeItem(k)}catch(e){}};
/* Anmeldung des Kindes nur für diesen Tab: Neu laden behält sie, Tab oder Browser schließen meldet ab */
const ssGet=k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch(e){return null}};
const ssSet=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const ssDel=k=>{try{sessionStorage.removeItem(k)}catch(e){}};
function toast(t){document.querySelectorAll(".toast").forEach(x=>x.remove());const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.append(el);setTimeout(()=>el.remove(),2400)}

/* Klassen und Stundenplan liegen in der Datenbank. Die Lehrkraft legt sie in der Lehrer-Ansicht an („+ Klasse“, „Unterricht ändern“).
   START_KLASSEN und START_PLAN sind nur der Startwert für ein Gerät, das noch nie verbunden war (und die erste Füllung der Vorschau). */
const START_KLASSEN=["6D","6E"];
let KLASSEN=[...START_KLASSEN];
/* So lange öffnet „Jetzt öffnen“ von Hand */
const FREIGABE_MIN=90;

/* Stundenplan GL 6 (deutsche Zeit). tag: 1=Mo … 5=Fr. Jedes Schuljahr anpassen.
   Anmelden geht PUFFER Minuten vor Beginn bis zum Ende der Stunde. Speichern geht auch danach noch.
   (Kein Puffer nach dem Ende, sonst überschneiden sich Stunden, die direkt aufeinander folgen.) */
const PUFFER=5;
/* gruppe: Halbgruppe wie im Notenbuch (1 oder 2). Steht auf den Kärtchen und ordnet die Lehrer-Ansicht. */
const START_PLAN=[
  {klasse:"6D",tag:4,von:"10:20",min:60,gruppe:1},{klasse:"6D",tag:5,von:"11:25",min:60,gruppe:1},   // 6D-1 Do, Fr
  {klasse:"6D",tag:2,von:"11:25",min:60,gruppe:2},{klasse:"6D",tag:4,von:"11:25",min:60,gruppe:2},   // 6D-2 Di, Do
  {klasse:"6E",tag:1,von:"13:40",min:60,gruppe:1},{klasse:"6E",tag:2,von:"08:00",min:60,gruppe:1},   // 6E-1 Mo, Di
  {klasse:"6E",tag:1,von:"10:20",min:60,gruppe:2},{klasse:"6E",tag:2,von:"09:05",min:60,gruppe:2},   // 6E-2 Mo, Di
];
let STUNDENPLAN=START_PLAN.map(x=>({...x}));
const TAGNAME=["","Montag","Dienstag","Mittwoch","Donnerstag","Freitag"];
const gruppenStunde=(kl,g)=>STUNDENPLAN.find(s=>s.klasse===kl&&s.gruppe===g);
const gruppenText=(kl,g,kurz)=>{const s=gruppenStunde(kl,g);return s?`Gruppe ${g} · ${kurz?TAGNAME[s.tag].slice(0,2):TAGNAME[s.tag]} ${s.von}`:`Gruppe ${g}`};
/* Ferien NRW 2026/27 (erster und letzter Ferientag). Bewegliche Ferientage der Schule hier ergänzen. */
const FERIEN=[["2026-12-23","2027-01-06"],["2027-03-22","2027-04-03"],["2027-05-18","2027-05-18"],["2027-07-19","2027-08-31"]];

/*@@DATEN@@*/

/* Alle Stationen tragen sich selbst hier ein (Dateien in src/stationen/) */
const STATIONEN=[];
function station(s){STATIONEN.push(s)}

/* Kapitel des Lernpfads (Reihenfolge = Reihenfolge im Schuljahr) */
const KAPITEL_NAME={land:"Landwirtschaft in Deutschland"};
const KAPITEL={land:"Landwirtschaft"};
/* Ränge nach gesammelten Sternen (= Punkte aller Stationen) */
const RAENGE=[[0,"🌱","Entdecker"],[150,"🧭","Spurenleser"],[400,"🗺️","Kartenprofi"],[750,"🏛️","Zeitreisender"],[1100,"📜","Geschichts-Ass"],[1500,"🌍","Welt-Kenner"],[1900,"🏆","GL-Legende"]];

/* Bewertung wie im Notenbuch: + / o / − aus den Prozent der Punkte (Grenzen hier anpassen) */
const PLUS_AB=90,O_AB=70;
/* Milde (30.11.2026): Fehlversuche beim Ausprobieren drücken die Punkte stark. Für die Note zählt deshalb ein Drittel
   des fehlenden Rests wieder dazu: 81 % → 87 % (2), 72 % → 81 % (3+), 60 % → 73 % (3). Die Prozentanzeige bleibt echt. */
const MILDE=1/3,mild=p=>Math.min(100,Math.round(p+(100-p)*MILDE));
const zeichenAus=p=>(p=mild(p))>=PLUS_AB?"+":p>=O_AB?"o":"−";
const ZEICHEN_TEXT={"+":"Stark gearbeitet","o":"Ordentlich, da geht mehr","−":"Das war zu wenig"};
/* Schulnote mit Tendenz, passend zu den Zeichen: + = 1+ bis 2+, o = 2 bis 3−, − = 4+ und schlechter */
const NOTEN=[[98,"1+"],[95,"1"],[92,"1−"],[90,"2+"],[86,"2"],[82,"2−"],[78,"3+"],[74,"3"],[70,"3−"],[66,"4+"],[62,"4"],[58,"4−"],[54,"5+"],[50,"5"],[45,"5−"],[0,"6"]];
const noteAus=p=>NOTEN.find(([g])=>p>=g)[1];
/* Mühe-Stern (vergibt nur die Lehrkraft): hebt die Note um eine Stufe, z. B. 3+ → 2− */
const notenIndex=p=>NOTEN.findIndex(([g])=>p>=g);
/* Lehrernote (p.lnote, z. B. "2−"): Die Lehrkraft legt die Note selbst fest. Sie ersetzt Note der App und Stern, bis sie wieder entfernt wird. */
const zeichenVonIndex=i=>i<=3?"+":i<=8?"o":"−";
/* Note – EIN Maßstab für alle (seit 23.11.2026), fertig oder nicht:
   1. Fertig: Punkte geteilt durch die Punkte der Station (bzw. das Soll, siehe SOLL_ANTEIL) – wie bisher.
   2. Nicht fertig: Punkte geteilt durch die Punkte der GANZEN Station (die Station ist die Aufgabe der Woche),
      und höchstens UNFERTIG_BESTE. So schneidet niemand, der weniger gemacht hat, besser ab als jemand, der alles gemacht hat.
   3. Mühe-Boden für ALLE gleich: Wer mindestens MUEHE_MIN Minuten wirklich an der Station gearbeitet hat, bekommt nicht
      schlechter als MUEHE_BODEN – egal ob fertig oder nicht. Wer kaum gearbeitet hat, bekommt keinen Boden.
   Nichts bearbeitet (z. B. Stunde ausgefallen): keine Note.
   Kinder sehen bei nicht fertigen Stationen keine Note; die Lehrer-Ansicht zeigt sie mit „vorl.“ (Woche läuft) bzw. „n. f.“. */
const notenStufe=n=>NOTEN.findIndex(([,x])=>x===n);
const UNFERTIG_BESTE=notenStufe("2−"),MUEHE_BODEN=notenStufe("4"),MUEHE_MIN=30;
const unfertig=p=>!p?.fertig||!!p.gestoppt;
function bewertung(st,p){
  const uf=unfertig(p),leer=!Object.keys(p?.punkte||{}).length,pz=uf?Math.min(100,Math.round(summe(p)/(maxPunkte(st)||1)*100)):prozent(st,p);
  if(uf&&leer&&!p?.lnote)return{pz,note:"–",z:"",stern:false,lehrer:false,vorl:true,leer:true};
  let i=notenIndex(mild(pz));
  if(uf)i=Math.max(i,UNFERTIG_BESTE);
  if((p?.aktiv||0)>=MUEHE_MIN*60000)i=Math.min(i,MUEHE_BODEN);
  if(p?.stern)i=Math.max(0,i-1);
  const li=p?.lnote?NOTEN.findIndex(([,n])=>n===p.lnote):-1;if(li>=0)i=li;
  return{pz,note:NOTEN[i][1],z:zeichenVonIndex(i),stern:li<0&&!!p?.stern,lehrer:li>=0,vorl:uf&&li<0}}
const zeichenKlasse=z=>z==="+"?"good":z==="o"?"":"bad";
const zeit=ms=>{const m=Math.round((ms||0)/60000);return m<1?"unter 1 Min.":m+" Min."};
const maxPunkte=st=>st.schritte.reduce((a,s)=>a+(s.punkte||0),0);
const summe=prog=>Object.values(prog?.punkte||{}).reduce((a,b)=>a+b,0);
/* Fertige Stationen behalten ihr damaliges Maximum – kommen später Teile dazu, bleibt die alte Note gültig */
/* Soll: Bewertet wird, was das Kind bearbeitet hat – aber mindestens SOLL_ANTEIL der Station. Was bis zum Soll fehlt, zählt 0.
   So drückt eine sehr lange Station die Note nicht, Fleiß zählt trotzdem. */
const SOLL_ANTEIL=0.6;
const wertMax=(st,prog)=>{const m=prog?.fertig&&prog.erg?.max?prog.erg.max:maxPunkte(st);
  const bearb=Object.keys(prog?.punkte||{}).reduce((a,k)=>a+(st.schritte[k]?.punkte||0),0);
  return Math.min(m,Math.max(bearb,Math.ceil(m*SOLL_ANTEIL)))};
const prozent=(st,prog)=>{const m=wertMax(st,prog);return m?Math.min(100,Math.round(summe(prog)/m*100)):100};
const ABZEICHEN={"+":"🥇","o":"🥈","−":"🥉"};
const heuteTag=()=>new Date().toDateString(),tagVon=ms=>new Date(ms).toDateString();
const PFAD=()=>STATIONEN.filter(s=>!s.spiel),SPIELE=()=>STATIONEN.filter(s=>s.spiel&&!s.warm);
const sterne=()=>PFAD().reduce((a,s)=>a+summe(meineStaende()[s.id]),0);
const rang=n=>{let r=RAENGE[0];for(const x of RAENGE)if(n>=x[0])r=x;return r};
const naechsterRang=n=>RAENGE.find(x=>x[0]>n);
/* Status einer Station im Lernpfad: fertig | offen | zu (vorherige fehlt) | morgen (noch nicht dran) | vorbei (Woche vorbei) | schluss (Stunde gleich zu Ende)
   WOCHEN-NEUSTART (seit 23.11.2026, Regel „woche“): Jede Station gehört zu genau einer Schulwoche. Nur in dieser Woche ist sie offen –
   ohne Rücksicht darauf, ob die Station davor fertig ist. Danach ist sie zu („vorbei“); was nicht fertig wurde, bekommt die
   vorläufige (gnädige) Note, die die Kinder nicht sehen. Fällt die Stunde in einer Woche aus, bleibt die Station ohne Note,
   und nächste Woche geht es mit der nächsten Station weiter – alle Klassen bleiben im gleichen Takt.
   Schalter der Lehrkraft: false = zu; true = offen (eine alte Station wieder öffnen oder die nächste früher – früher nur,
   wenn die Station davor fertig ist). */
/* GL6: jede Halbgruppe hat eigene Stunden → Termine pro Klasse und Gruppe (kl, g). Ohne kl: alle Stunden. */
const wocheVon=(rg,i,kl,g)=>{const ab=stAb(rg.start,kl,g);return{von:ab[i]||null,bis:ab[i+1]||null}};
/* Schalter der Lehrkraft (klassen.stationen): Schlüssel "id" = ganze Klasse, "id@1" / "id@2" = nur Gruppe 1 / 2 (Gruppe geht vor).
   Werte: false = zu · true = offen (auch eine alte Station noch einmal) · "frueh" = die nächste Station schon vor ihrer Woche;
   "frueh" läuft von selbst aus: Ist ihre Woche da, gilt der Plan; danach geht es im normalen Takt weiter. */
const schalterFuer=(st,id,g)=>{const a=g?st?.[id+"@"+g]:undefined;return a!==undefined?a:st?.[id]};
/* Gruppe des Kindes = Gruppe der Stunde, die gerade läuft (laut Stundenplan, mit Vorlauf). Außerhalb der Stunde: keine. */
const aktuelleGruppe=kl=>{const b=berlin();const x=STUNDENPLAN.find(s=>s.klasse===kl&&s.tag===b.tag&&b.min>=hm(s.von)-PUFFER&&b.min<hm(s.von)+s.min);return x?.gruppe||0};
const inWoche=(rg,i,kl,g)=>{if(rg.modus!=="woche")return true;const {von,bis}=wocheVon(rg,i,kl,g),h=isoTag(new Date());return!!von&&von<=h&&(!bis||h<bis)};
function status(st){
  const s=meineStaende(),p=s[st.id];
  if(p?.fertig&&!p.gestoppt)return"fertig";   // per Zeitstopp beendet (bis 23.11.2026) = nicht fertig
  if(VS||st.spiel)return"offen";
  const pfad=PFAD(),i=pfad.indexOf(st),rg=regelVon(sitzung?.klasse),schalter=schalterFuer(rg.stationen,st.id,aktuelleGruppe(sitzung?.klasse)),vor=i>0?s[pfad[i-1].id]:null;
  if(schalter===false)return p?"vorbei":"morgen";
  if(rg.modus==="woche"){
    const kl=sitzung?.klasse,g=aktuelleGruppe(kl)||sitzung?.gruppe||0;
    const {von}=wocheVon(rg,i,kl,g),h=isoTag(new Date()),jetzt=inWoche(rg,i,kl,g);
    const frueh=schalter==="frueh"&&!!von&&von>h;
    if(!jetzt&&schalter!==true&&!frueh)return von&&von>h?"morgen":"vorbei";
    if(!jetzt&&von&&von>h&&i>0&&unfertig(vor))return"zu";   // früher geöffnet: erst die Station davor
    return stoppZeit()?"schluss":"offen";
  }
  /* Regeln „frei“ und „tag“ (nur für neue Klassen denkbar): der Reihe nach */
  if(i>0&&unfertig(vor))return p?"offen":"zu";
  if(stoppZeit())return"schluss";
  if(p||schalter===true)return"offen";
  if(rg.modus==="tag"&&vor?.fertig&&tagVon(vor.fertig)===heuteTag()&&tagVon(vor.start||vor.fertig)===heuteTag())return"morgen";
  return"offen";
}
/* Der Spielplatz ist die Belohnung für gute Arbeit: Er öffnet nur, wenn die Station von heute ein + hat (Schnell-Durchklicken lohnt sich nicht). */
const heuteFertig=()=>PFAD().filter(s=>{const p=meineStaende()[s.id];return p?.fertig&&!p.gestoppt&&tagVon(p.fertig)===heuteTag()});
const plusHeute=()=>heuteFertig().some(s=>bewertung(s,meineStaende()[s.id]).z==="+");
/* Gespielt wird für alle gleichzeitig: erst in den letzten SPIEL_MIN Minuten der Stunde. Davor: Note verbessern. */
const SPIEL_MIN=10;
function spielAb(){ /* Uhrzeit (Minuten) ab der der Spielplatz heute öffnet – null, wenn gerade keine Stunde laut Plan läuft */
  if(!sitzung)return null;const b=berlin();
  const s=STUNDENPLAN.find(x=>x.klasse===sitzung.klasse&&x.tag===b.tag&&b.min>=hm(x.von)-PUFFER&&b.min<hm(x.von)+x.min+15);
  return s?hm(s.von)+s.min-SPIEL_MIN:null}
const uhr=m=>`${String(Math.floor(m/60)).padStart(2,"0")}:${String(m%60).padStart(2,"0")}`;
const spielZeit=()=>{const a=spielAb();return a===null||berlin().min>=a};
/* Spielplatz immer offen (seit 27.11.2026): Die Lehrkraft sagt in der Stunde, wann gespielt werden darf. */
const spielplatzOffen=()=>true;
/* Schluss-Stopp: STOPP_MIN Minuten vor Ende der Stunde wird jede angefangene Station PAUSIERT (seit 23.11.2026):
   Der Stand wird gespeichert, es gibt KEINE Note. Nächste Stunde macht das Kind dort weiter; die Note kommt erst, wenn es fertig ist.
   (Bis 23.11.2026 wurde die Station hier beendet und benotet – das war ungerecht für Kinder, die spät angefangen hatten.)
   Danach in dieser Stunde kein Weiterarbeiten, kein neuer Anfang und kein Verbessern mehr. Ein laufendes Verbessern wird abgeschlossen (Punkte steigen nur). */
const STOPP_MIN=5;
function stoppAb(){
  if(!sitzung)return null;const b=berlin();
  const s=STUNDENPLAN.find(x=>x.klasse===sitzung.klasse&&x.tag===b.tag&&b.min>=hm(x.von)-PUFFER&&b.min<hm(x.von)+x.min+15);
  return s?hm(s.von)+s.min-STOPP_MIN:null}
const stoppZeit=()=>{if(VS||!sitzung)return false;const a=stoppAb();return a!==null&&berlin().min>=a};
function stoppPruefen(){
  if(!stoppZeit())return;
  if(laufend&&!laufend.st.spiel&&!staende[laufend.st.id]&&Object.keys(laufend.prog.punkte||{}).length)staende[laufend.st.id]=laufend.prog;
  let neu=0,pausiert=0;
  for(const st of PFAD()){const p=staende[st.id];if(!p)continue;
    if(p.verb){delete p.verb;p.verbessert=Date.now();p.erg={...p.erg,p:summe(p),z:zeichenAus(prozent(st,p))}}
    else if(!p.fertig&&!(p.pause&&tagVon(p.pause)===heuteTag())&&status(st)!=="vorbei"){p.pause=Date.now();pausiert++}
    else continue;
    neu++;pushWarte.add(st.id)}
  if(!neu)return;
  staendeLokal();clearTimeout(pushTimer);hochladen();
  toast(pausiert?"Die Stunde ist gleich vorbei. Dein Stand ist gespeichert.":"Die Zeit ist um.");
  if(!location.hash.includes("s/spiel"))render();
}
/* Welche Teile einer fertigen Station lassen sich verbessern? (nur Teile aus dem eigenen Durchgang, bei denen Punkte fehlen) */
const verbesserbar=(st,p)=>p?.fertig&&!p.gestoppt&&!p.lnote&&!stoppZeit()?st.schritte.map((_,k)=>k).filter(k=>k in (p.punkte||{})&&p.punkte[k]<st.schritte[k].punkte):[];
const kartenHinweis=()=>{const a=spielAb(),kann=heuteFertig().some(x=>verbesserbar(x,meineStaende()[x.id]).length);
  return kann?"Du kannst deine Note noch verbessern: Tippe unten im Lernpfad auf deine Station.":""};
/* Aufräumen beim Verlassen eines Teils (z. B. Tastatur-Abhörer, Zeitgeber) */
let aufraeumListe=[];
function aufraeumen(){aufraeumListe.forEach(f=>{try{f()}catch(e){}});aufraeumListe=[]}

/* ---------- Sitzung des Kindes ---------- */
/* Alte Versionen hatten die Anmeldung dauerhaft gespeichert: nur übernehmen, wenn die Stunde gerade läuft */
(()=>{const alt=lsGet("gl6-sitzung");if(alt&&!ssGet("gl6-sitzung")&&planOffen(alt.klasse)){ssSet("gl6-sitzung",alt);ssSet("gl6-staende",lsGet("gl6-staende")||{})}
  lsDel("gl6-sitzung");lsDel("gl6-staende")})();
let sitzung=ssGet("gl6-sitzung");      // {klasse, tier, token} – nur in diesem Tab
let staende=ssGet("gl6-staende")||{};  // {stationId: prog}
let laufend=null;                      // {st, prog}
/* Lehrer-Vorschau (#v): alle Stationen und Teile frei durchklicken, nichts wird gespeichert */
let VS=false,vStaende={};
const basis=()=>VS?"v/":"",home=()=>VS?"v":"";
const meineStaende=()=>VS?vStaende:staende;

function staendeLokal(){ssSet("gl6-staende",staende)}
/* Spielplatz-Statistik: zählt leise mit (Starts, Zeit, Rekord). Liegt als eigener Stand „spielplatz“ beim Kind.
   Die Lehrkraft sieht sie nur auf Wunsch (aufklappbar), sie hat nichts mit der Note zu tun. */
let vSpiel={spiele:{}};
function spielStat(id,f){
  const p=VS||!sitzung?vSpiel:(staende.spielplatz=staende.spielplatz||{spiele:{}});p.spiele=p.spiele||{};
  const g=p.spiele[id]=p.spiele[id]||{n:0,ms:0};f(g);
  if(VS||!sitzung)return;
  staendeLokal();pushWarte.add("spielplatz");clearTimeout(pushTimer);pushTimer=setTimeout(hochladen,4000)}
const spielRekord=id=>((VS||!sitzung?vSpiel:staende.spielplatz)?.spiele?.[id]?.best)??null;
/* Ein Spiel meldet sein Ergebnis. klein=true: weniger ist besser (z. B. Züge). Gibt true zurück bei neuem Rekord. */
function rekord(id,wert,klein){let neu=false;spielStat(id,g=>{g.runden=(g.runden||0)+1;if(!klein&&wert<=0)return;if(g.best==null||(klein?wert<g.best:wert>g.best)){neu=g.best!=null;g.best=wert}});return neu}
let pushTimer=null,pushWarte=new Set();
/* ---------- Lernzeit-Karten: Abgabe der Lösungswörter ----------
   Die Karte liegt auf Papier. Das Kind tippt in der nächsten Informatik-Stunde seine Lösungswörter ein.
   Gespeichert wird nur „abgegeben am“ als eigener Stand „lernzeit“ (wie der Spielplatz), keine Note.
   Die Wörter stehen nur als Prüfsumme im Code, damit niemand sie im Quelltext liest. */
const lzNorm=w=>String(w||"").trim().toUpperCase().replace(/\s+/g,"").replace(/Ä/g,"AE").replace(/Ö/g,"OE").replace(/Ü/g,"UE").replace(/ß/g,"SS");
const lzHash=w=>{let h=2166136261;for(const c of lzNorm(w)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0}return h.toString(36)};
/* Erzeugt mit dem Karten-Programm (python3 lz.py --hash N). f: welche Aufgabe, Wort oder Zahl. */
const LERNZEIT={};   // WP7: keine Lernzeit-Karten
/* Wochenplan der Lernzeit-Karten: Karte 01 in der Woche ab LZ_START, danach jede Schulwoche eine neue Karte.
   Ab dem Montag ihrer Woche kann eine Karte abgegeben werden, danach bleibt sie offen.
   Schulwoche = mindestens 3 Schultage Mo–Fr außerhalb der FERIEN (kurze Wochen vor und nach Weihnachten zählen nicht).
   In der Vorschau (Lehrer) sind alle Karten offen. */
const LZ_START="2026-11-16";
const isoTag=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
/* Montage der Schulwochen ab start (Datum „JJJJ-MM-TT“, ein Montag): die ersten n Stück */
function schulWochen(start,n){const ferien=t=>FERIEN.some(([a,b])=>t>=a&&t<=b),ab=[];
  const d=new Date(start+"T12:00:00");
  for(let w=0;w<120&&ab.length<n;w++,d.setDate(d.getDate()+7)){
    let schule=0;for(let k=0;k<5;k++){const t=new Date(d);t.setDate(d.getDate()+k);if(!ferien(isoTag(t)))schule++}
    if(schule>=3)ab.push(isoTag(d))}
  return ab}
const LZ_AB=(()=>{const nrs=Object.keys(LERNZEIT).sort(),w=schulWochen(LZ_START,nrs.length),ab={};nrs.forEach((n,i)=>ab[n]=w[i]);return ab})();
/* Wie die Stationen öffnen: pro Klasse, eingestellt in der Lehrer-Ansicht, gespeichert in der Datenbank (Tabelle pfad_regeln).
   modus "woche" = Station 1 in der Woche ab start, danach jede Schulwoche eine (gleiche Regel wie bei den Karten)
   modus "frei"  = alle offen (immer der Reihe nach)
   modus "tag"   = höchstens eine NEUE Station pro Tag
   Klassen ohne Eintrag: STANDARD_REGEL. Das Kind bekommt die Regel beim Anmelden; sie wird auf dem Gerät zwischengespeichert. */
const ST_START="2026-12-14";   /* GL6-Pilot: Station 5 (Biohof) = erste Stunde jeder Gruppe ab Mo 14.12.2026 */ //   // WP7: Station 17 = Mittwoch 09.12.2026, danach jede Stunde laut Stundenplan eine   // Station 1 = Woche ab 16.11.2026 (auf Talibs Wunsch vom 23.11.: diese Woche Station 2)
const STANDARD_REGEL={modus:"woche",start:ST_START};
const MODI={woche:"wochenweise ab Startwoche",frei:"alle frei",tag:"eine pro Tag"};
const regelOk=r=>!!r&&(r.modus==="frei"||r.modus==="tag"||(r.modus==="woche"&&/^\d{4}-\d\d-\d\d$/.test(r.start||"")));
let REGELN={};   // {klasse: {modus,start}} – kommt mit dem Plan aus der Datenbank
const regelVon=kl=>{const r=kl&&REGELN[kl];return regelOk(r)?r:STANDARD_REGEL};
/* WP7 (seit 03.12.2026): eine Station pro STUNDE statt pro Woche. Liste der Stundentage ab start (ohne Ferien). */
function schulStunden(start,n,kl,g){const ferien=t=>FERIEN.some(([a,b])=>t>=a&&t<=b),ab=[],d=new Date(start+"T12:00:00");
  for(let k=0;k<400&&ab.length<n;k++,d.setDate(d.getDate()+1)){const t=isoTag(d),wt=(d.getDay()+6)%7+1;
    if(!ferien(t)&&STUNDENPLAN.some(s=>s.tag===wt&&(!kl||s.klasse===kl)&&(!g||!s.gruppe||s.gruppe===g)))ab.push(t)}
  return ab}
const stAb=(()=>{const c={};return(start,kl,g)=>{const k=start+"|"+(kl||"")+"|"+(g||0);return c[k]||(c[k]=schulStunden(start,PFAD().length,kl,g))}})();
/* Datum auf den Montag seiner Woche setzen */
const montagVon=iso=>{const d=new Date(iso+"T12:00:00");d.setDate(d.getDate()-((d.getDay()+6)%7));return isoTag(d)};
/* Plan = {klassen:[{klasse,modus,start}], plan:[{klasse,tag,von,min,gruppe}]} – aus der Datenbank, auf dem Gerät zwischengespeichert */
function planAnwenden(p){if(!p||!Array.isArray(p.klassen)||!Array.isArray(p.plan))return false;
  const alt=JSON.stringify([KLASSEN,STUNDENPLAN,REGELN]);
  KLASSEN=p.klassen.map(k=>k.klasse).sort((a,b)=>a.localeCompare(b,"de",{numeric:true}));
  STUNDENPLAN=p.plan.map(x=>({klasse:x.klasse,tag:+x.tag,von:String(x.von).slice(0,5),min:+x.min,gruppe:x.gruppe==null?0:+x.gruppe}));
  REGELN={};p.klassen.forEach(k=>REGELN[k.klasse]={modus:k.modus,start:k.start||null,stationen:k.stationen||{}});
  return JSON.stringify([KLASSEN,STUNDENPLAN,REGELN])!==alt}
planAnwenden(lsGet("gl6-plan"));
async function planLaden(){
  let p;try{p=await db.plan()}catch(e){return}   // keine Verbindung: zuletzt bekannter Plan bleibt
  if(!p||!Array.isArray(p.klassen))return;lsSet("gl6-plan",p);
  if(planAnwenden(p)&&!laufend&&!location.hash.startsWith("#lehrer")&&!/^#?(v\/)?s\//.test(location.hash))render()}
const lzOffen=nr=>VS||!LZ_AB[nr]||LZ_AB[nr]<=isoTag(new Date());
/* Seit 02.12.2026: keine Sperre mehr – das Kind darf so oft probieren, wie es will.
   Ab LZ_HILFE falschen Versuchen am selben Tag kommt der Hinweis, die Lehrkraft zu rufen. */
const LZ_HILFE=5;
let vLern={karten:{}};
const lernStand=()=>VS||!sitzung?vLern:(staende.lernzeit=staende.lernzeit||{karten:{}});
/* Rückmeldung bei falscher Abgabe: nie gesperrt; ab LZ_HILFE Versuchen Hinweis auf die Lehrkraft */
const lzMeldung=(r,w)=>{const a=w.length===1?"Das stimmt noch nicht.":"Mindestens eine Lösung stimmt noch nicht.";
  return r==="hilfe"?`${a} Du hast es schon oft probiert. Heb die Hand und ruf Herrn Gündoğdu, dann schaut ihr zusammen auf deine Karte.`
    :`${a} Schau noch mal auf deine Karte und probier es wieder.`};
function lernAbgeben(nr,woerter){
  if(!lzOffen(nr))return"zu";
  const k=LERNZEIT[nr],p=lernStand();p.karten=p.karten||{};const e=p.karten[nr]=p.karten[nr]||{};
  if(e.am)return"schon";
  const heute=new Date().toDateString();if(e.tag!==heute){e.tag=heute;e.falsch=0}
  const ok=k.w.every((h,i)=>lzHash(woerter[i])===h);
  if(ok){e.am=Date.now();delete e.falsch;delete e.tag}else e.falsch=(e.falsch||0)+1;
  if(!VS&&sitzung){staendeLokal();pushWarte.add("lernzeit");clearTimeout(pushTimer);pushTimer=setTimeout(hochladen,ok?0:1500)}
  return ok?"ok":e.falsch>=LZ_HILFE?"hilfe":"falsch";
}
function speichern(sofort){
  if(!laufend)return;
  if(VS){vStaende[laufend.st.id]=laufend.prog;return}
  staende[laufend.st.id]=laufend.prog;staendeLokal();
  if(laufend.st.spiel)return;   // Spielplatz bleibt nur auf diesem Gerät
  pushWarte.add(laufend.st.id);
  clearTimeout(pushTimer);pushTimer=setTimeout(hochladen,sofort?0:1500);
}
async function hochladen(){
  if(!sitzung)return;
  const ids=[...pushWarte];pushWarte.clear();
  for(const id of ids){
    try{const ok=await db.speichern(sitzung.token,id,staende[id]);
      if(ok===false){rauswurf("Du wurdest abgemeldet. Bitte melde dich neu an.");return}}
    catch(e){pushWarte.add(id);clearTimeout(pushTimer);pushTimer=setTimeout(hochladen,8000)}
  }
  /* Solange etwas nicht beim Server angekommen ist: sichtbar machen und eine Notkopie auf diesem PC behalten */
  document.body.dataset.offline=pushWarte.size?"1":"";
  if(pushWarte.size)notkopie();else lsDel("gl6-ungesendet");
}
function notkopie(){if(!sitzung||!pushWarte.size)return;const s={};pushWarte.forEach(id=>{if(staende[id])s[id]=staende[id]});
  const alt=lsGet("gl6-ungesendet")||[];const rest=alt.filter(x=>!(x.klasse===sitzung.klasse&&x.tier===sitzung.tier));
  rest.push({klasse:sitzung.klasse,tier:sitzung.tier,staende:s,zeit:Date.now()});lsSet("gl6-ungesendet",rest.slice(-12))}
const weiterAls=(a,b)=>!b||(!!a.fertig&&!b.fertig)||Object.keys(a.punkte||{}).length>Object.keys(b.punkte||{}).length;
function rauswurf(t){notkopie();sitzung=null;staende={};laufend=null;ssDel("gl6-sitzung");ssDel("gl6-staende");toast(t);location.hash="";render()}

/* Automatisch abmelden, wenn die Stunde vorbei ist (10 Minuten Nachlauf für Ergebniskarte und Speichern),
   damit die nächste Gruppe am selben PC nicht im fremden Tier landet. */
const NACHLAUF=10;
async function stundeVorbeiPruefen(){
  if(!sitzung||VS||location.hash.startsWith("#lehrer"))return;
  const k=sitzung.klasse;
  if(planOffen(k)||planOffen(k,Date.now()-NACHLAUF*60000))return;
  let offen=[];try{offen=await db.offeneKlassen()}catch(e){return}
  if(offen.includes(k))return;
  clearTimeout(pushTimer);await hochladen();try{await db.abmelden(sitzung.token)}catch(e){}
  rauswurf("Die Stunde ist vorbei. Du wurdest abgemeldet – dein Stand ist gespeichert.");
}
setInterval(stundeVorbeiPruefen,60000);
setInterval(stoppPruefen,15000);

/* Aktive Zeit messen (nur wenn die Seite sichtbar ist) */
let tick=Date.now();
setInterval(()=>{const n=Date.now(),d=Math.min(n-tick,15000);tick=n;
  if(laufend&&!laufend.st.spiel&&!document.hidden&&!laufend.prog.fertig){laufend.prog.aktiv=(laufend.prog.aktiv||0)+d;speichern()}},10000);

/* ---------- Seiten ---------- */
/* Safari auf iPad/iPhone vergrößert bei schnellem Doppeltippen auf Text oder Bilder trotzdem manchmal.
   Darum: zweites Tippen kurz nach dem ersten nicht als Zoom-Geste durchlassen – außer auf Knöpfen und Eingabefeldern,
   damit dort schnelles Tippen (z. B. zweimal +) weiter zählt. */
let letzteBeruehrung=0;
document.addEventListener("touchend",e=>{const t=Date.now();
  if(t-letzteBeruehrung<400&&e.touches.length===0&&!e.target.closest("button,a,input,textarea,select,label,summary"))e.preventDefault();
  letzteBeruehrung=t},{passive:false});
document.addEventListener("dblclick",e=>{if(!e.target.closest("input,textarea"))e.preventDefault()},{passive:false});

/* lehrer/ = dieselbe App, aber als eigene Startbildschirm-App für Lehrkräfte (eigenes Manifest): öffnet die Lehrer-Ansicht */
const LEHRER_SEITE=/\/lehrer\/(index\.html)?$/.test(location.pathname);
/* …/#lehrer direkt aufgerufen: auf lehrer/ umleiten, damit „Zum Home-Bildschirm“ die Lehrer-App (eigenes Manifest) anlegt */
if(!LEHRER_SEITE&&!/\/lehrer\//.test(location.pathname)&&/^#lehrer(\/|$)/.test(location.hash))location.replace(location.pathname.replace(/[^/]*$/,"")+"lehrer/"+location.hash);
/* In lehrer/ gilt <base href="../">: Links wie href="#v" würden sonst die Schüler-Seite laden */
if(LEHRER_SEITE)document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(a&&!a.target){e.preventDefault();location.hash=a.getAttribute("href")}});
if(LEHRER_SEITE&&!location.hash)history.replaceState(null,"",location.pathname+location.search+"#lehrer");
/* Die Lehrer-Seite zeigt nie die Schüler-Ansicht: nur #lehrer… oder die Vorschau #v… */
function lehrerHash(){if(LEHRER_SEITE&&!/^#(lehrer|v)(\/|$)/.test(location.hash))history.replaceState(null,"",location.pathname+location.search+"#lehrer")}
lehrerHash();
function render(){
  lehrerHash();
  aufraeumen();
  document.body.dataset.seite=location.hash.startsWith("#lehrer")?"lehrer":"kind";
  /* WP7: auch Anmeldung und Lernpfad im bunten Stil (die Stationen setzen ihn selbst) */
  document.body.classList.toggle("agent",!location.hash.startsWith("#lehrer")&&!LEHRER_SEITE);document.body.classList.toggle("wp7-bunt",!location.hash.startsWith("#lehrer")&&!LEHRER_SEITE);
  welt(false);
  if(ONLINE.url&&/github\.io$/.test(location.hostname)&&!db.online)return weltFehler();
  let h=location.hash.slice(1);
  if(h==="lehrer"||h.startsWith("lehrer/"))return seiteLehrer();
  const vs=h==="v"||h.startsWith("v/");if(vs!==VS){VS=vs;laufend=null}
  if(VS)h=h.slice(2);
  else if(!sitzung)return seiteKlasse();
  if(h.startsWith("s/")){const st=STATIONEN.find(s=>s.id===h.slice(2));if(st)return seiteStation(st)}
  laufend=null;seiteStart();
}
window.addEventListener("hashchange",render);

/* Pixelzeichen: 7×7-Kästchen je Station (statt Emojis), gezeichnet in der Textfarbe */
const PIX={
  logo:["0011100","0101010","1111111","1001001","1111111","0101010","0011100"],   // Globus
  biohof:["0001000","0011100","0111110","1111111","0100010","0101010","0101010"],
  landschaften:["0000000","0001000","0011100","0111110","1111111","1111111","0000000"],
  seiten:["1110000","1010000","1110111","0001010","0000111","0000000","0000000"],
  handy:["0111110","0100010","0100010","0100010","0100010","0111110","0011100"],
  projekt:["0001000","0011100","0011100","0111110","0111110","1101011","1000001"],
  wdh:["0111100","1000010","1000111","1000010","1000000","1000010","0111100"],
  maus:["1000000","1100000","1110000","1111000","1111100","1101000","0000100"],
  computer:["1111111","1000001","1000001","1000001","1111111","0011100","0111110"],
  ordner:["1110000","1111111","1000001","1000001","1000001","1000001","1111111"],
  tippen:["0000000","1010101","0000000","1010101","0000000","1011101","0000000"],
  passwort:["0011100","0100010","0100010","1111111","1110111","1110111","1111111"],
  fake:["0011100","0011100","0011100","0011100","0000000","0011100","0011100"],
  chat:["1111111","1000001","1000001","1000001","1111111","0011000","0010000"],
  pixel:["1010101","0101010","1010101","0101010","1010101","0101010","1010101"],
  binaer:["1110010","1010110","1010010","1010010","1010010","1010010","1110111"],
  geheim:["0111000","1101100","1101100","0111000","0011000","0011100","0011000"],
  algorithmus:["1100000","1100000","1111000","0011000","0011110","0000110","0000111"],
  robo:["0010100","1111111","1011101","1111111","1100011","1111111","0100010"],
  schleifen:["0111110","1000001","1000001","1000111","1000010","1000000","0111110"],
  suchen:["0111000","1000100","1000100","1000100","0111100","0000110","0000011"],
  automat:["1111111","1011101","1011101","1111111","1100011","1111111","1111111"],
  ki:["0001000","0011100","0001000","0111110","0100010","1110111","1110111"],
  spuren:["0110000","0110000","0000110","0000110","0110000","0110000","0000110"],
  atelier:["0110110","1111111","1111111","1111111","0111110","0011100","0001000"],
  raetsel:["0111110","1100011","0000110","0001100","0001100","0000000","0001100"],
  zahlen:["0100100","1111111","0100100","0100100","1111111","0100100","0000000"],
};
PIX.robobonus=PIX.robo;PIX.tipprennen=PIX.tippen;PIX.kimalen=PIX.ki;
PIX.schlange=["0000000","1110000","0010000","0011100","0000100","0100111","0000000"];
PIX.jagd=["0011100","0100010","1001001","1011101","1001001","0100010","0011100"];
PIX.memory=["1110111","1010101","1110111","0000000","1110111","1010111","1110111"];
PIX.ball=["0011100","0110110","1101011","1011101","1101011","0110110","0011100"];
PIX.lampen=["0011100","0111110","0111110","0111110","0011100","0011100","0001000"];
const pix=(id,px=28,kl="")=>{const m=PIX[id]||PIX.pixel;
  return`<svg class="pix ${kl}" width="${px}" height="${px}" viewBox="0 0 7 7" aria-hidden="true" shape-rendering="crispEdges">${m.map((r,y)=>[...r].map((c,x)=>c==="1"?`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="currentColor"/>`:"").join("")).join("")}</svg>`};
const LOGO=pix("logo",26,"blau");
/* Was Informatik 7 und 5 in der gemeinsamen Datei src/welt.js unterscheidet */
const APP={fach:"GL",name:"GL 6",pre:"gl6",klasse:"Klasse",tier:"Tier",tiere:"Tiere",einTier:"ein Tier",welches:"Welches Tier bist du?",deins:"dein Tier",deinsG:"Dein Tier",maskottchen:"🦊",maskottTier:"Fuchs",
  bild:(n,px=48)=>(typeof figurBild==="function"&&figurBild(n,px))||`<span class="w-emo" style="font-size:${Math.round(px*.84)}px">${tierInfo(n).emoji}</span>`,
  schueler:()=>location.pathname.replace(/lehrer\/(index\.html)?$/,""),id:(st,p)=>st.id,nr:(st,i)=>st.nr||i+1};
const ich=()=>{if(VS)return"Lehrkraft";const t=tierInfo(sitzung.tier);return`<span class="fig-mini">${t.bild}</span> ${esc(t.name)}`};
const kopf=()=>`<div class="top noprint"><div class="brand">${LOGO}<span>GL 6</span></div>${VS?`<div class="row">${vsLeiste()}</div>`:sitzung?`<div class="row"><span class="who">${ich()}, ${esc(sitzung.klasse)}</span><button class="link" id="raus">Abmelden</button></div>`:""}</div>`;
function kopfAktiv(){const b=$("#raus");if(b)b.onclick=async()=>{
  if(!confirm("Abmelden? Dein Stand ist gespeichert."))return;
  clearTimeout(pushTimer);await hochladen();notkopie();try{await db.abmelden(sitzung.token)}catch(e){}
  sitzung=null;staende={};laufend=null;ssDel("gl6-sitzung");ssDel("gl6-staende");location.hash="";render()}}
const vorschauHinweis=()=>db.online?"":`<p class="muted small" style="margin-top:18px">Vorschau: Alles wird nur in diesem Browser gespeichert.</p>`;

/* 1. Klasse wählen */
/* Ist genau eine Klasse gerade offen (der Normalfall nach Stundenplan), geht es direkt zu ihren Tieren. */
/* ---------- Startseite der Kinder (auch der Link auf IServ) ----------
   Klassen als Karten mit Status. Ist gerade keine Stunde, gibt es statt „zu“ die nächsten Stunden und eine Vorschau auf den Lernpfad. */
const TAGKURZ=["","Mo","Di","Mi","Do","Fr"];
function naechsteKurz(klasse){   // {wann:"heute"|"morgen"|"Mo 23.11.", von:"09:05", gruppe} – nächste Stunde laut Plan (ohne Ferien)
  for(let d=0;d<28;d++){const ms=Date.now()+d*864e5,b=berlin(ms);
    if(FERIEN.some(([v,z])=>b.datum>=v&&b.datum<=z))continue;
    const s=STUNDENPLAN.filter(x=>x.klasse===klasse&&x.tag===b.tag&&(d>0||hm(x.von)+x.min>b.min)).sort((a,c)=>hm(a.von)-hm(c.von))[0];
    if(s)return{wann:d===0?"heute":d===1?"morgen":`${TAGKURZ[s.tag]} ${b.datum.slice(8)}.${b.datum.slice(5,7)}.`,von:s.von,gruppe:s.gruppe}}
  return null}
const grussText=()=>{const h=berlin().min/60;return h<11?"Guten Morgen":h<17?"Hallo":"Guten Abend"};
const datumHeute=()=>new Date().toLocaleDateString("de-DE",{weekday:"long",day:"numeric",month:"long"});
/* 2. Tier wählen (oder neu anlegen) */
/* Neu: eigenes Tier aussuchen (in der Klasse noch frei) */
/* Aufwärmen: kleines Spiel zu Stundenbeginn, immer offen, ohne Note */
const aufwaermKarte=()=>{const r=spielRekord("aufwaermen");return STATIONEN.some(x=>x.id==="aufwaermen")?`<button class="aufwaerm-karte" data-sp="aufwaermen"><span class="aw-flamme">🔥</span><span><b>Aufwärmen</b><small>90 Sekunden Blitz-Fragen${r!=null?` · Rekord ⭐ ${r}`:""}</small></span><em>Los ›</em></button>`:""};
/* Startseite im Laptop-Look wie Informatik 5 (06.12.2026, Talib: Übersicht „katastrophal“, soll ein Produkt mit Info5 sein).
   Alles auf einen Bildschirm (1366×657): links die Mission von heute + der Weg durch alle Stationen,
   rechts der eigene Rang und der Spielplatz (Herausfordern). WP7 hat keine Lernzeit-Karten und kein Aufwärmen. */
function seiteStart(){
  const s=meineStaende(),pfad=PFAD(),fertig=pfad.filter(x=>!unfertig(s[x.id])).length;
  const n=sterne(),[rAb,rEmo,rName]=rang(n),nr=naechsterRang(n);
  const offenUnfertig=VS?[]:pfad.filter(x=>unfertig(s[x.id])&&status(x)==="offen");
  const akt=offenUnfertig[offenUnfertig.length-1]||pfad.find(x=>unfertig(s[x.id])&&status(x)!=="vorbei");
  const nachholen=offenUnfertig.filter(x=>x!==akt);
  const stAkt=akt?status(akt):null,spOffen=spielplatzOffen();
  const t=VS?{name:"Lehrkraft"}:tierInfo(sitzung.tier);
  const rangBar=nr?Math.round((n-rAb)/(nr[0]-rAb)*100):100;
  const pAkt=akt?s[akt.id]:null,teile=akt?akt.schritte.length:0,gemacht=pAkt?Object.keys(pAkt.punkte||{}).length:0;
  const heroText=!akt?["Alles geschafft",`Du hast alle ${pfad.length} Stationen geschafft!`,"Starke Leistung. Fordere jemanden auf dem Spielplatz heraus."]
    :stAkt==="schluss"?["Gleich ist Schluss","Die Stunde ist gleich vorbei.","Dein Stand ist gespeichert. Gut gemacht für heute!"]
    :stAkt==="morgen"&&!heuteFertig().length?["Gleich geht es weiter","Deine Station ist noch zu.",`„${akt.titel}“ öffnet bald. Du kannst eine fertige Station unten im Weg verbessern.`]
    :stAkt==="morgen"?["Für heute fertig","Deine Station ist geschafft!",(plusHeute()?kartenHinweis().replace("im Lernpfad","im Weg"):"Du kannst deine Station unten im Weg verbessern.")+` Nächstes Mal: „${akt.titel}“.`]
    :null;
  const blase=VS?"So sieht die Startseite für deinen Kurs aus.":!akt?"Stark, alles geschafft!":heroText?"Gut gemacht!":pAkt?`Weiter geht's, ${esc(t.name)}!`:`Hallo ${esc(t.name)}! Bereit?`;
  const figur=VS?`<span class="sn-tier sn-fig">${APP.bild(APP.maskottTier,104)}</span>`:`<span class="sn-tier sn-fig">${APP.bild(sitzung.tier,104)}</span>`;
  const hero=`<section class="sn-hero${heroText?" ruhig":""}"${heroText?"":` data-id="${akt.id}"`}>
    <div class="sn-figur" aria-hidden="true"><span class="sn-blase">${blase}</span>${figur}</div>
    <div class="sn-mission">
      ${heroText?`<p class="sn-eyebrow">${heroText[0]}</p><h1>${esc(heroText[1])}</h1><p class="sn-kurz">${esc(heroText[2])}</p>`
      :`<p class="sn-eyebrow">${pAkt?"Hier machst du weiter":"Deine Mission heute"} · Stunde ${akt.nr||pfad.indexOf(akt)+1}</p>
      <h1><span class="sn-pix">${pix(akt.id,34)}</span>${esc(akt.titel)}</h1><p class="sn-kurz">${esc(akt.kurz)}</p>
      <div class="sn-los"><button class="btn sn-start">${pAkt?"Weitermachen":"Los geht's"}<span aria-hidden="true">›</span></button>
      ${pAkt&&!VS?`<span class="sn-teile"><i style="width:${Math.round(gemacht/teile*100)}%"></i></span><span class="sn-teile-t">${gemacht} von ${teile} Teilen</span>`:""}</div>`}
      ${nachholen.length?`<div class="sn-nach"><b>Wieder offen:</b> ${nachholen.map(x=>`<button class="sn-chip" data-id="${x.id}">${pix(x.id,16)}${x.nr||pfad.indexOf(x)+1}. ${esc(x.titel)}</button>`).join("")}</div>`:""}
    </div></section>`;
  const KF={web:"#2f9bd6",projekt:"#f2643b",wdh:"#8a5bd6"};
  const weg=`<section class="sn-weg sn-weg-gross"><div class="sn-weg-kopf"><h2 class="sn-kopf"><span class="sn-kopf-ic weg">${W_IC.pfad}</span>${VS?"Lernpfad":"Dein Weg"}</h2><span class="sn-fort"><i><u style="width:${Math.round(fertig/pfad.length*100)}%"></u></i><b>${fertig}</b>&nbsp;von ${pfad.length} geschafft</span></div>
    <ol class="sn-knoten" style="grid-template-columns:repeat(${Math.min(pfad.length,9)},minmax(0,1fr))">${pfad.map((x,i)=>{const p=s[x.id],stt=status(x),bw=p?.fertig&&!p.gestoppt?bewertung(x,p):null;
      const hier=x===akt&&!heroText;
      const tip=stt==="fertig"?`Note ${bw.z}${bw.stern?" ⭐":""}`:stt==="offen"?(p?"angefangen":"offen"):stt==="vorbei"?(p?"vorbei":"vorbei"):stt==="schluss"?"nächste Stunde":"kommt noch";
      return`<li style="--kf:${KF[x.kapitel]||"#2f9bd6"}"><button class="sn-k ${stt}${hier?" hier":""}" data-id="${x.id}" title="${x.nr||i+1}. ${esc(x.titel)}: ${tip}">
        <span class="sn-kreis">${pix(x.id,26)}${bw?`<b class="sn-note ${zeichenKlasse(bw.z)}">${bw.z}</b>`:""}<em>${x.nr||i+1}</em></span>
        <small>${esc(x.titel)}</small><small class="sn-k-st">${tip}</small></button></li>`}).join("")}</ol></section>`;
  const rIdx=RAENGE.findIndex(x=>x[2]===rName);
  const rangKarte=`<section class="sn-karte sn-rang2"><div class="sn-r2-kopf"><span class="sn-r2-emb" aria-hidden="true">${W_IC.medaille}</span>
      <div class="sn-r2-name"><small>${VS?"Punkte & Rang":"Dein Rang"}</small><h3>${esc(rName)}</h3></div><b class="sn-r2-pkt">${W_IC.stern}${n}</b></div>
    <span class="sn-rbalken"><i style="width:${rangBar}%"></i></span>
    <p class="sn-r2-noch">${VS?`Punkte aus jeder Station, ${RAENGE.length} Ränge zum Aufsteigen`:nr?`Noch <b>${nr[0]-n}</b> Punkte bis <b>${esc(nr[2])}</b>`:"Höchster Rang erreicht!"}</p>
    <ol class="sn-r2-leiter">${RAENGE.map((x,j)=>`<li class="${j<rIdx?"ok":j===rIdx?"jetzt":""}" title="${esc(x[2])} ab ${x[0]} Punkten">${j+1}</li>`).join("")}</ol></section>`;
  const platzFrei=VS||!akt||stAkt==="morgen"||stAkt==="schluss";
  const spiele=typeof kampfPlatzKarte==="function"?`<section class="sn-karte sn-spiele sn-platz2"><div class="sn-k-kopf"><h3 class="sn-kopf"><span class="sn-kopf-ic spiel">${W_IC.spiel}</span>Spielplatz</h3><span class="sn-ohne">ohne Note</span></div>
    <p class="sn-platz-t">${VS?"Kinder fordern hier andere heraus, sobald ihre Station von heute geschafft ist.":platzFrei?"Station geschafft? Fordere jemanden zum Duell heraus.":"Schaff zuerst deine Station von heute. Dann kannst du andere herausfordern."}</p>
    <div class="sn-platz-arten">${Object.values(KAMPF_ARTEN).slice(0,8).map(x=>`<span style="--f:${x.farbe||"#f2643b"}">${esc(x.titel.charAt(0)+x.titel.slice(1).toLowerCase().replace(/-(.)/g,(m,c)=>"-"+c.toUpperCase()))}</span>`).join("")}</div>
    ${kampfPlatzKarte(platzFrei)}</section>`:"";
  document.body.classList.add("agent","sn");aufraeumListe.push(()=>document.body.classList.remove("agent","sn"));
  $("#app").innerHTML=`<header class="sn-top noprint"><div class="brand">${LOGO}<span>GL 6</span></div>
    <div class="sn-stats">${VS?`${vsLeiste(true)}`
      :`<span class="sn-pill" title="Deine Punkte">${W_IC.stern}<b>${n}</b> Punkte</span>
      <span class="sn-pill sn-ich"><span class="w-mini">${APP.bild(sitzung.tier,24)}</span><b>${esc(t.name)}</b> · ${esc(sitzung.klasse)}</span><button class="sn-pill knopf" id="raus">Abmelden</button>`}</div></header>
  <div class="sn-raster">
    <div class="sn-links">${hero}${weg}</div>
    <div class="sn-rechts zwei">${rangKarte}${spiele}</div>
  </div>
  `;
  if(!VS&&!spOffen&&plusHeute()){const t=setInterval(()=>{if(spielplatzOffen()){clearInterval(t);toast("Der Spielplatz ist jetzt offen.");render()}},20000);aufraeumListe.push(()=>clearInterval(t))}
  kopfAktiv();if(typeof kampfPlatzAktiv==="function")kampfPlatzAktiv(platzFrei);
  document.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>{const x=STATIONEN.find(y=>y.id===b.dataset.id),stt=status(x);
    if(stt==="zu")return toast("Schaff zuerst die Station davor.");
    if(stt==="vorbei")return toast("Diese Stunde ist vorbei. Jetzt ist eine neue Station dran.");
    if(stt==="morgen")return toast("Diese Station ist noch nicht dran.");
    if(stt==="schluss")return toast("Die Stunde ist gleich vorbei. Nächste Stunde geht es weiter.");
    location.hash=basis()+"s/"+x.id});
  if($("#vreset"))$("#vreset").onclick=()=>{vStaende={};laufend=null;vLern={karten:{}};seiteStart();toast("Vorschau zurückgesetzt")};
}
/* Nach dem Anmelden: freundlich an die Lernzeit-Karte erinnern – nur wenn eine offene Karte noch nicht abgegeben ist.
   Einmal pro Anmeldung. „Hab ich nicht dabei“ schließt; abgeben geht weiter unten auf der Seite. */
function lernErinnern(){
  const p=lernStand().karten||{},offen=Object.keys(LERNZEIT).sort().filter(lzOffen).filter(n=>!p[n]?.am).reverse();
  if(!offen.length||stoppZeit())return;
  let nr=offen[0];const dlg=document.createElement("dialog");dlg.className="lz-dlg";document.body.append(dlg);
  const zeigen=()=>{dlg.innerHTML=`<div class="lz-dlg-bild" aria-hidden="true"><span>${nr}</span></div>
    <h2>Hast du deine Lernzeit-Karte dabei?</h2>
    <p class="muted">Tippe ein, was in deinem Lösungsfeld steht. Das dauert nur eine Minute.</p>
    ${offen.length>1?`<label class="lz-dlg-wahl">Karte <select id="dlzk">${offen.map(n=>`<option value="${n}" ${n===nr?"selected":""}>${n} · ${esc(LERNZEIT[n].titel)}</option>`).join("")}</select></label>`:`<p class="lz-dlg-titel"><b>Karte ${nr}</b> · ${esc(LERNZEIT[nr].titel)}</p>`}
    <div class="lz-dlg-felder">${lernFelder(nr).replace(/class="lzw/g,'class="dlzw')}</div>
    <div id="dlzm"></div>
    <div class="lz-dlg-knoepfe"><button class="btn ghost" id="dlzspaeter">Hab ich nicht dabei</button><button class="btn" id="dlzab">Abgeben</button></div>`;
    if($("#dlzk"))$("#dlzk").onchange=()=>{nr=$("#dlzk").value;zeigen()};
    const los=()=>{const w=[...dlg.querySelectorAll(".dlzw")].map(x=>x.value),m=$("#dlzm");
      if(w.some(x=>!x.trim())){m.className="msg no";m.textContent=w.length===1?"Tippe deine Lösung ein.":"Füll alle Felder aus.";return}
      const r=lernAbgeben(nr,w),e=(lernStand().karten||{})[nr]||{};
      if(r==="ok"){dlg.close();dlg.remove();toast(`Super! Karte ${nr} ist abgegeben.`);seiteStart();return}
      m.className="msg no";m.textContent=lzMeldung(r,w);};
    $("#dlzab").onclick=los;dlg.querySelectorAll(".dlzw").forEach(x=>x.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();los()}});
    $("#dlzspaeter").onclick=()=>{dlg.close();dlg.remove()};
    const f=dlg.querySelector(".dlzw");if(f)setTimeout(()=>f.focus(),50)};
  dlg.addEventListener("cancel",()=>dlg.remove());zeigen();dlg.showModal()}
function lernBlock(){
  if(!Object.keys(LERNZEIT).length)return"";
  const p=lernStand().karten||{},nrs=Object.keys(LERNZEIT).sort().filter(lzOffen),offen=nrs.filter(n=>!p[n]?.am),fertig=nrs.filter(n=>p[n]?.am);
  return`<div class="lz-block" id="lz">
    <div class="lz-kopf"><div><h2 style="margin:0">Lernzeit-Karte abgeben</h2><p class="muted small" style="margin:2px 0 0">Hast du eine Karte fertig? Tippe ein, was in deinem Lösungsfeld steht.</p></div>
      ${fertig.length?`<p class="lz-fertig small">Abgegeben: ${fertig.map(n=>`<span class="lz-chip">${n} ✓</span>`).join(" ")}</p>`:""}</div>
    ${offen.length?`<div class="lz-form"><label>Karte <select id="lzk">${offen.map(n=>`<option value="${n}">${n} · ${esc(LERNZEIT[n].titel)}</option>`).join("")}</select></label>
      <span id="lzf" class="lz-felder">${lernFelder(offen[0])}</span>
      <button class="btn" id="lzab">Abgeben</button></div><div id="lzm"></div>`:`<p class="muted small" style="margin:8px 0 0">Alle Karten, die es gerade gibt, sind abgegeben.</p>`}
  </div>`}
/* Eingabefelder passend zur Karte: so viele wie im Lösungsfeld, beschriftet wie auf dem Blatt */
const lernFelder=nr=>LERNZEIT[nr].f.map(([a,art],i)=>`<label>${art} aus ${a} <input type="text" class="lzw${art==="Zahl"?" zahl":""}" data-i="${i}" ${art==="Zahl"?'inputmode="numeric" maxlength="6"':'maxlength="20"'} autocomplete="off" spellcheck="false"></label>`).join("");
function lernBinden(){
  const b=$("#lzab");if(!b)return;
  const binde=()=>document.querySelectorAll(".lzw").forEach(x=>x.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();los()}});
  $("#lzk").onchange=()=>{$("#lzf").innerHTML=lernFelder($("#lzk").value);$("#lzm").className="";$("#lzm").textContent="";binde()};
  const los=()=>{const nr=$("#lzk").value,w=[...document.querySelectorAll(".lzw")].map(x=>x.value),m=$("#lzm");
    if(w.some(x=>!x.trim())){m.className="msg no";m.textContent=w.length===1?"Tippe deine Lösung ein.":"Füll alle Felder aus.";return}
    const r=lernAbgeben(nr,w),e=(lernStand().karten||{})[nr]||{};
    if(r==="ok"){toast(`Karte ${nr} abgegeben.`);seiteStart();return}
    m.className="msg no";
    m.textContent=lzMeldung(r,w);};
  b.onclick=los;binde();
}

function seiteStation(st){
  aufraeumen();
  const stt=status(st);
  if(stt==="zu"||stt==="morgen"||stt==="schluss"||stt==="vorbei"){location.hash=home();return}
  if(st.spiel&&!spielplatzOffen()){toast(plusHeute()?"🔒 Der Spielplatz öffnet erst am Ende der Stunde.":"🔒 Der Spielplatz öffnet, wenn du heute deine Station mit + geschafft hast.");location.hash=home();return}
  const frei=VS||!!st.spiel;   // frei: „Weiter“ geht immer (Vorschau und Spielplatz)
  if(st.spiel){if(!laufend||laufend.st!==st)spielStat(st.id,g=>g.n++);
    const t0=Date.now();aufraeumListe.push(()=>spielStat(st.id,g=>g.ms=(g.ms||0)+Math.min(Date.now()-t0,20*60000)))}
  if(!laufend||laufend.st!==st){
    const prog=meineStaende()[st.id]||{schritt:0,punkte:{},daten:{},start:Date.now(),aktiv:0};
    laufend={st,prog};
  }
  const {prog}=laufend;
  /* Per Zeitstopp beendet (bis 23.11.2026): wieder aufmachen. Punkte bleiben, weiter beim ersten offenen Teil. */
  if(prog.gestoppt&&!VS&&!prog.lnote){delete prog.fertig;delete prog.erg;delete prog.gestoppt;prog.fortgesetzt=Date.now();
    const offenK=st.schritte.findIndex((_,k)=>!(k in prog.punkte));prog.schritt=offenK<0?st.schritte.length-1:offenK}
  /* Verbessern-Modus (prog.verb): Die Station bleibt fertig, das Kind macht nur die Teile mit Punktverlust noch einmal.
     Punkte können dabei nur steigen. vb={offen:[Teile],punkte:{},fehler:{},schritt} */
  const vb=prog.verb||null;
  if(prog.fertig&&!vb)return seiteErgebnis(st,prog);
  const i=Math.min(vb?vb.schritt:prog.schritt,st.schritte.length-1),sch=st.schritte[i];
  const erledigt=k=>vb?(!vb.offen.includes(k)||k in vb.punkte):k in prog.punkte;
  const fk=vb?(vb.fehler=vb.fehler||{}):(prog.fehler=prog.fehler||{});
  const geloest=erledigt(i);
  const rest=st.schritte.map((_,k)=>k).filter(k=>k!==i&&!erledigt(k)).length;
  $("#app").innerHTML=`
  <div class="leiste noprint"><button class="haus" id="haus" title="Zur Übersicht – dein Stand bleibt gespeichert" aria-label="Zur Übersicht"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 9.5 10 3l7 6.5M5 8v9h4v-5h2v5h4V8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg><span>Übersicht</span></button><div class="wo">${pix(st.id,22)}<span>${esc(st.titel)}</span></div><span>Teil ${i+1} von ${st.schritte.length}${vb?` · <b>Note verbessern</b>`:""}</span>${st.spiel?`<span class="pts">Spielplatz, ohne Note</span>`:`<span class="pts">${summe(prog)} Punkte</span>`}</div>
  <div class="steps noprint springen">${st.schritte.map((_,k)=>{const darf=VS||(vb?vb.offen.includes(k):k in prog.punkte||k<=(prog.weitester||0));
    return`<i class="${k===i&&!erledigt(k)?"now":erledigt(k)?"ok":""}${k===i?" hier":""}${darf?"":" zu"}"${darf?` data-sp="${k}" title="Zu Teil ${k+1}"`:""}></i>`}).join("")}</div>
  ${sch.art?`<p class="art"><i></i>${esc(sch.art)}</p>`:""}<h1>${esc(sch.titel)}</h1>
  ${sch.merke?`<div class="aha merke"><b>Merke</b> ${sch.merke}</div>`:""}
  <div id="body"></div>
  <div id="hilfe"></div>
  <div class="nav noprint">
    <button class="btn ghost pfeil" id="zur">${vb?"Zum Ergebnis":i===0?"Zum Lernpfad":"Zurück"}</button>
    <button class="btn pfeil" id="weiter">${(VS||st.spiel?i===st.schritte.length-1:rest===0)?"Fertig":"Weiter"}</button>
  </div>`;
  if(!vb)prog.weitester=Math.max(prog.weitester||0,i);
  kopfAktiv();
  const AG=agentAn(st);
  if(AG){const art=$(".art i");if(art)art.outerHTML=agentArtIcon(sch.art);
    if(sch.auftrag){document.body.classList.add("ag-spiel");aufraeumListe.push(()=>document.body.classList.remove("ag-spiel"))}
    {const k=sch.labor?["lb-weit","lb-lab"]:["lb-weit"];document.body.classList.add(...k);aufraeumListe.push(()=>document.body.classList.remove(...k))}
    /* Eine Kopfzeile statt zwei: Teil-Punkte rücken in die Leiste – mehr Höhe fürs Aufgabenfeld */
    {const lst=$(".leiste"),stp=$(".steps");if(lst&&stp&&innerWidth>=1000){stp.classList.add("in-leiste");lst.insertBefore(stp,lst.querySelector(".pts"))}}
    agentEinbauen(st,sch.auftrag&&!geloest?sch.auftrag:geloest?"Das hast du schon geschafft. Tippe auf „Weiter“!":i===0&&!Object.keys(prog.punkte).length?`Hallo! Lies den Auftrag und leg los.`:agZufall(["Neuer Auftrag.","Lies erst, dann los.","Weiter geht's."]))}
  /* Übersicht: jederzeit zurück zum Lernpfad (z. B. für die Lernzeit-Wörter). Der Stand ist gespeichert; Fortsetzen über die Station. */
  $("#haus").onclick=()=>{if(Object.keys(prog.punkte||{}).length||vb)speichern(true);location.hash=home()};
  prog.daten[i]=prog.daten[i]||{};
  /* Hilfe-Kasten: nach 3 Fehlversuchen ein Schubs, nach 6 (oder 6 Minuten am selben Teil) darf man überspringen */
  const hilfeBox=mitSkip=>{const h=$("#hilfe");if(!h||VS||erledigt(i))return;
    h.innerHTML=`<div class="hilfe-box"><b>Kurz durchatmen.</b> ${sch.tipp||"Lies die Aufgabe oben noch einmal langsam, Wort für Wort. Schau dir das Beispiel und den Merke-Kasten an."} Kommst du trotzdem nicht weiter? <b>Heb die Hand.</b> Fragen ist schlau, nicht peinlich.
      ${mitSkip?`<div class="skip-zeile">Du hast es oft versucht. Das ist okay. <button class="btn ghost" id="skip">Diesen Teil überspringen</button><span class="muted small">Dafür gibt es keine Punkte. Du kannst den Teil später noch einmal machen.</span></div>`:""}</div>`;
    if(mitSkip)$("#skip").onclick=()=>{if(erledigt(i))return;
      if(vb)vb.punkte[i]=0;else{prog.punkte[i]=0;prog.skip=prog.skip||{};prog.skip[i]=1}
      speichern(true);toast("Übersprungen. Weiter geht es mit dem nächsten Teil.");vor()};
    h.scrollIntoView({block:"nearest",behavior:"smooth"})};
  if(!frei&&!geloest){const t=setTimeout(()=>hilfeBox(true),6*60000);aufraeumListe.push(()=>clearTimeout(t))}
  const ctx={
    daten:prog.daten[i],
    geloest,
    speichern:()=>speichern(),
    /* Ein falscher Versuch kostet 1 Punkt, aber höchstens die Hälfte der Punkte dieses Teils (bis 18.11.2026: 2 Punkte) */
    fehler(){fk[i]=(fk[i]||0)+1;speichern();aufgabeZeigen();if(AG)agentFehler();
      if(fk[i]>=6)hilfeBox(true);else if(fk[i]%3===0)hilfeBox(false);
      /* Raten erkennen: zwei falsche Versuche innerhalb weniger Sekunden → kurze Lese-Pause statt weiterem Raten */
      const jetzt=Date.now();serie=jetzt-letzterFehler<7000?serie+1:1;letzterFehler=jetzt;
      if(serie>=2&&!frei){serie=0;lesePause(15)}},
    geschafft(p){if(!erledigt(i)){const f=fk[i]||0;p=Math.max(Math.ceil(p/2),p-f);
        if(vb){vb.punkte[i]=p;if(p>(prog.punkte[i]||0)){prog.punkte[i]=p;if(prog.skip)delete prog.skip[i]}
          prog.erg={...prog.erg,p:summe(prog),z:zeichenAus(prozent(st,prog))}}
        else prog.punkte[i]=p;
        speichern(true);const h=$("#hilfe");if(h)h.innerHTML="";
        if(AG)agentGeschafft(p,sch.auftrag?sch.merke:"");else if(p>0)toast(`Geschafft, +${p} Punkte`);
        $(".pts").textContent=`${summe(prog)} Punkte`;
        $(".steps").children[i].className="ok";
        if(!frei)setTimeout(()=>{if(!sperre)autoWeiter()},0);
        if(typeof kampfTeilGeschafft==="function")kampfTeilGeschafft()}   // Zufallskampf möglich (kampf.js)   // Teil von selbst gelöst (nicht über „Weiter“): gleich automatisch weiter
      ctx.geloest=true},
    pruefer:null,   // Teil setzt hier eine Prüf-Funktion (true = richtig); „Weiter“ ruft sie auf
    loesung:null,   // Teil setzt hier eine Funktion, die die Lösung zeigt (Lehrer-Vorschau)
    beimVerlassen:f=>aufraeumListe.push(f),
  };
  window._ctx=ctx;   // für automatische Tests
  /* Auftrag steht bei Laptop-Spielen IM Bildschirm (Talib: das Tier links und die Überschrift gehen unter) */
  window.LP_AUFTRAG=AG&&sch.auftrag?{text:sch.auftrag,tier:tierInfo(agentTier()).bild}:null;
  sch.zeige($("#body"),ctx);
  rundenBeobachten($("#body"));
  if(VS&&ctx.loesung){{const pts=document.querySelector(".leiste .pts");if(pts)pts.insertAdjacentHTML("beforebegin",`<button class="btn ghost noprint lsg-klein" id="loesung">Lösung zeigen</button>`);else $("#body").insertAdjacentHTML("beforebegin",`<button class="btn ghost noprint" id="loesung" style="margin:0 0 14px;min-height:40px;padding:6px 14px">Lösung zeigen (nur Vorschau)</button>`)}
    $("#loesung").onclick=()=>{ctx.loesung();$("#loesung").remove()}}
  const geheZu=k=>{if(vb)vb.schritt=k;else prog.schritt=k;speichern();seiteStation(st);scrollTo(0,0)};
  const endeVerb=()=>{delete prog.verb;prog.verbessert=Date.now();prog.erg={...prog.erg,p:summe(prog),z:zeichenAus(prozent(st,prog))};speichern(true);seiteErgebnis(st,prog);scrollTo(0,0)};
  document.querySelectorAll("[data-sp]").forEach(x=>x.onclick=()=>geheZu(+x.dataset.sp));
  $("#zur").onclick=()=>{if(vb)return endeVerb();if(i===0){location.hash=home()}else geheZu(i-1)};
  const naechster=()=>{const n=st.schritte.length;for(let k=i+1;k<n;k++)if(!erledigt(k))return k;for(let k=0;k<i;k++)if(!erledigt(k))return k;return -1};
  const vor=()=>{
    if(vb){const k=naechster();return k<0?endeVerb():geheZu(k)}
    if(!frei){const k=naechster();if(k>=0)return geheZu(k)}
    if(frei?i===st.schritte.length-1:true){
      if(st.spiel){delete staende[st.id];staendeLokal();laufend=null;toast("Gut gespielt.");location.hash=home();return}
      prog.fertig=Date.now();prog.erg={p:summe(prog),max:maxPunkte(st),z:zeichenAus(prozent(st,prog)),f:Object.values(prog.fehler||{}).reduce((a,b)=>a+b,0)};speichern(true);seiteErgebnis(st,prog)}
    else{prog.schritt=i+1;speichern();seiteStation(st)}
    scrollTo(0,0)};
  /* „Weiter“ prüft automatisch: richtig → kurz Erfolg zeigen, dann weiter; falsch → bleiben, Rückmeldung steht da */
  let sperre=false,pause=0,letzterFehler=0,serie=0,pauseTimer=null;
  /* Automatisch weiter (seit 26.11.2026): Ist ein Teil gelöst, zählt „Weiter“ 5 Sekunden herunter und geht dann von selbst weiter.
     Tippt oder klickt das Kind in der Aufgabe, stoppt der Countdown – der Knopf pulsiert aber weiter. */
  function autoWeiter(){const w=$("#weiter");if(!w||sperre)return;const text=w.disabled?(w.dataset.text||"Weiter"):w.textContent;let n=5,t=null;
    const stop=()=>{clearInterval(t);if(w.isConnected){w.textContent=text}};
    w.classList.add("puls");if(!w.disabled)w.textContent=`${text} (${n})`;
    t=setInterval(()=>{if(!w.isConnected)return clearInterval(t);if(w.disabled||(typeof kampfAktiv==="function"&&kampfAktiv()))return;   // Lese-Pause läuft: erst danach zählen
      n--;if(n<=0){clearInterval(t);w.textContent=text;w.click()}else w.textContent=`${text} (${n})`},1000);
    const b=$("#body");const halt=()=>{stop();b?.removeEventListener("pointerdown",halt);b?.removeEventListener("keydown",halt)};
    b?.addEventListener("pointerdown",halt);b?.addEventListener("keydown",halt);aufraeumListe.push(()=>clearInterval(t))}
  function lesePause(sek){const w=$("#weiter");if(!w)return;pause=Date.now()+sek*1000;const text=w.textContent.replace(/ \(\d+\)$/,"");w.dataset.text=text;w.disabled=true;
    const tick=()=>{const r=Math.ceil((pause-Date.now())/1000);if(r<=0||!w.isConnected){clearInterval(pauseTimer);if(w.isConnected){w.disabled=false;w.textContent=text}return}
      w.textContent=`Erst lesen (${r})`};
    tick();pauseTimer=setInterval(tick,500);aufraeumListe.push(()=>clearInterval(pauseTimer));
    toast("Nicht raten. Lies die Aufgabe noch einmal in Ruhe.")}
  $("#weiter").onclick=()=>{if(sperre)return;
    if(frei||erledigt(i))return vor();
    if(ctx.pruefer){if(ctx.pruefer()){sperre=true;setTimeout(vor,900)}else aufgabeZeigen();return}
    toast("Löse zuerst diesen Teil.");aufgabeZeigen()};
}

/* Runden-Wechsel deutlich machen (seit 26.11.2026): Viele Teile haben mehrere Runden („Auftrag 2 von 4“).
   Springt die Zahl hoch, erscheint kurz „✓ Geschafft – jetzt Auftrag 2 von 4“, die neue Aufgabe gleitet herein und leuchtet kurz blau.
   Neben „… von N“ stehen kleine Punkte für die Runden. Funktioniert für alle Teile, ohne sie einzeln anzufassen. */
function rundenBeobachten(b){if(!b)return;let letzte=null;
  const pruefen=()=>{const e=[...b.querySelectorAll(".eyebrow")].find(x=>/\b(\d+) von (\d+)\b/.test(x.textContent));
    if(!e){return}const [,a,n]=e.textContent.match(/\b(\d+) von (\d+)\b/).map(Number);
    if(!e.querySelector(".r-punkte")&&n<=12)e.insertAdjacentHTML("beforeend",` <span class="r-punkte" aria-hidden="true">${Array.from({length:n},(_,k)=>`<i class="${k<a-1?"ok":k===a-1?"jetzt":""}"></i>`).join("")}</span>`);
    if(letzte!==null&&a>letzte){const was=e.textContent.replace(/\s*$/,"").trim();
      const fr=[...b.querySelectorAll(".frage")].filter(x=>x.offsetParent)[0];
      /* ruhig (27.11.): kleines „✓ Geschafft“ in derselben Zeile, nichts verschiebt sich; die neue Aufgabe wird sanft hinterlegt */
      e.insertAdjacentHTML("beforeend",`<span class="r-geschafft" role="status">✓ Geschafft</span>`);
      if(document.body.classList.contains("agent"))agentRunde();
      [e,fr].forEach(x=>{if(!x)return;x.classList.remove("runde-neu");void x.offsetWidth;x.classList.add("runde-neu")});
      const r=e.getBoundingClientRect();if(r.top<60||r.top>innerHeight*.6)e.scrollIntoView({block:"center",behavior:"smooth"})}
    letzte=a};
  pruefen();const mo=new MutationObserver(()=>{mo.disconnect();pruefen();mo.observe(b,{childList:true,subtree:true})});
  mo.observe(b,{childList:true,subtree:true});aufraeumListe.push(()=>mo.disconnect())}

/* „Lies hier!“ (seit 26.11.2026): Bei einem falschen Versuch oder „Weiter“ ohne Lösung leuchtet die Aufgabenstellung kurz auf –
   die letzte Frage (.frage) im Teil, sonst der Text oben (.regel). Fett gedruckte Wörter darin springen kurz größer.
   Höchstens alle 4 Sekunden, damit es beim schnellen Klicken nicht flackert. */
let lesHierZeit=0;
function aufgabeZeigen(){if(Date.now()-lesHierZeit<4000)return;lesHierZeit=Date.now();setTimeout(lesHier,30)}   // nach dem Neuzeichnen des Teils
function lesHier(){const b=$("#body");if(!b)return;
  const fr=[...b.querySelectorAll(".frage")].filter(x=>x.offsetParent),z=fr[fr.length-1]||b.querySelector(".regel");if(!z)return;
  z.classList.remove("lies-hier");void z.offsetWidth;z.classList.add("lies-hier");
  const r=z.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-90)z.scrollIntoView({block:"center",behavior:"smooth"});
  setTimeout(()=>z.classList.remove("lies-hier"),2600)}

function konfetti(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const box=document.createElement("div");box.className="konfetti";box.setAttribute("aria-hidden","true");
  for(let k=0;k<40;k++){const i=document.createElement("i");i.textContent=["🎉","⭐","✨","🎊"][k%4];
    i.style.left=Math.random()*100+"%";i.style.animationDelay=Math.random()*.8+"s";i.style.fontSize=(16+Math.random()*18)+"px";box.append(i)}
  document.body.append(box);setTimeout(()=>box.remove(),3500);
}
/* =====================================================================
   Lehrer-Ansicht (#lehrer). Vornamen bleiben NUR in diesem Browser.
   ===================================================================== */
let namen=lsGet("gl6-namen")||{};      // {kindId: "Vorname"}
let listen=lsGet("gl6-listen")||{};    // {klasse: ["Vorname", …]} – Klassenlisten, nur in diesem Browser
let lKlasse=lsGet("gl6-lklasse")||KLASSEN[0];
let lDaten=null,lTimer=null,lPlanGesendet=false;

/* Namen: lokal merken und (online) verschlüsselt beim Lehrer-Konto sichern, damit sie auf jedem Gerät da sind */
let namenTimer=null,namenStand="";
function namenMerken(){lsSet("gl6-namen",namen);lsSet("gl6-listen",listen);clearTimeout(namenTimer);
  namenTimer=setTimeout(async()=>{try{if(await db.lGeheimSpeichern({namen,listen}))namenStand="gesichert"}catch(e){namenStand="fehler"}},800)}
async function namenHolen(){
  try{const g=await db.lGeheimLaden();if(g&&g.uebergabe){uebergabe=g.uebergabe}else if(g){namen={...(g.namen||{}),...namen};listen={...(g.listen||{}),...listen};lsSet("gl6-namen",namen);lsSet("gl6-listen",listen);namenStand="gesichert"}
    else if(db.online&&db.hatSchluessel()&&(Object.keys(namen).length||Object.keys(listen).length))namenMerken()}
  catch(e){namenStand="fehler"}
}
/* Vorbereitete Namensliste (mit Code verschlüsselt) wartet? Dann zeigt der Hinweis „Namen fehlen“ ein Code-Feld. */
let uebergabe=null;
async function uebergabeOeffnen(code){
  let u;try{u=await db.lUebergabeOeffnen(uebergabe,code)}catch(e){toast("Der Code passt nicht. Bitte genau abtippen.");return}
  namen={...namen,...(u.namen||{})};listen={...listen,...(u.listen||{})};lsSet("gl6-namen",namen);lsSet("gl6-listen",listen);
  let ok=false;try{ok=await db.lGeheimSpeichern({namen,listen})}catch(e){}
  uebergabe=null;namenStand=ok?"gesichert":"fehler";
  toast(ok?`Namen übernommen: ${Object.keys(u.namen||{}).length}`:"Namen sind da, aber nur auf diesem Gerät. Bitte einmal ab- und wieder anmelden, dann sichert die App sie.");lehrerZeigen()}

/* Notenverteilung von heute als Kreis (nur fertige Stationen, ganze Noten 1–6) */
const N_FARBEN=["#1B7A3E","#58A55C","#E2B93B","#E8833A","#D24B3E","#8E2A2A"];
function notenKreis(liste){if(!liste.length)return"";
  const n=[0,0,0,0,0,0];liste.forEach(no=>n[parseInt(no)-1]++);
  const R=15.9155,U=100;let pos=0;
  const teile=n.map((a,i)=>{if(!a)return"";const l=a/liste.length*U,t=`<circle r="${R}" cx="21" cy="21" fill="none" stroke="${N_FARBEN[i]}" stroke-width="7" stroke-dasharray="${l} ${U-l}" stroke-dashoffset="${25-pos}"/>`;pos+=l;return t}).join("");
  const schnitt=(liste.reduce((a,no)=>a+parseInt(no),0)/liste.length).toFixed(1).replace(".",",");
  return`<div class="nkreis"><svg viewBox="0 0 42 42" width="96" height="96" aria-hidden="true">${teile}<text x="21" y="20" text-anchor="middle" class="nk-z">${schnitt}</text><text x="21" y="26.5" text-anchor="middle" class="nk-t">Schnitt</text></svg>
    <ul>${n.map((a,i)=>a?`<li><i style="background:${N_FARBEN[i]}"></i><b>${a}×</b> Note ${i+1}</li>`:"").join("")}</ul></div>`}

/* Notfall-Datei: alle Noten als Tabelle (öffnet in Excel) – nur auf Knopfdruck */
function notfallCsv(){const d=lDaten;if(!d)return"";
  const tierVon=Object.fromEntries(d.kinder.map(k=>[k.id,k])),titel=Object.fromEntries(STATIONEN.map(s=>[s.id,s.titel]));
  const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
  const kopf=["Klasse","Name","Tier","Station","Stand","Note","Note 1–6","Punkte","von","Fehlversuche","Minuten","Fertig am"];
  const z=[];const schon=new Set();
  (d.abschluesse||[]).forEach(a=>{schon.add(a.kind_id+"|"+a.station+"|"+new Date(a.fertig_am).getTime());
    z.push([a.klasse,namen[a.kind_id]||"",a.tier,titel[a.station]||a.station,tierVon[a.kind_id]?"fertig":"fertig (Kind gelöscht)",...(()=>{const pk=d.staende[a.kind_id]?.[a.station];if(pk&&pk.fertig&&new Date(a.fertig_am).getTime()===pk.fertig){const st=STATIONEN.find(s=>s.id===a.station);if(st){const b=bewertung(st,pk);return[b.z,b.note+(b.lehrer?" (Lehrernote)":b.vorl?" (nicht fertig)":b.stern?" ⭐":"")]}}
        if(pk&&(unfertig(pk)||pk.fertig!==new Date(a.fertig_am).getTime()))return["","(ersetzt, siehe aktuelle Zeile)"];
      return[a.note,a.max?noteAus(mild(Math.round(a.punkte*100/a.max))):""]})(),a.punkte,a.max,a.fehlversuche,a.minuten,new Date(a.fertig_am).toLocaleString("de-DE")])});
  d.kinder.forEach(k=>Object.entries(d.staende[k.id]||{}).forEach(([id,p])=>{const st=STATIONEN.find(s=>s.id===id);if(!st||st.spiel)return;
    if(p.fertig&&schon.has(k.id+"|"+id+"|"+p.fertig))return;
    z.push([k.klasse,namen[k.id]||"",k.tier,st.titel,!unfertig(p)?"fertig":`vorläufig · Teil ${(p.schritt||0)+1} von ${st.schritte.length}`,bewertung(st,p).z,bewertung(st,p).note+(p.lnote?" (Lehrernote)":p.stern?" ⭐":""),summe(p),wertMax(st,p),Object.values(p.fehler||{}).reduce((a,b)=>a+b,0),Math.round((p.aktiv||0)/60000),p.fertig?new Date(p.fertig).toLocaleString("de-DE"):""])}));
  z.sort((a,b)=>String(a[0]+a[1]+a[2]).localeCompare(String(b[0]+b[1]+b[2]),"de"));
  return"\uFEFF"+[kopf,...z].map(r=>r.map(q).join(";")).join("\r\n")}
function notfallLaden(auto){const csv=notfallCsv();if(!csv)return;
  try{localStorage.setItem("gl6-notfall",csv);localStorage.setItem("gl6-notfall-zeit",new Date().toISOString())}catch(e){}
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  a.download=`GL6-Noten-${new Date().toLocaleDateString("sv")}.csv`;a.click();URL.revokeObjectURL(a.href);
  lsSet("gl6-notfall-tag",{tag:new Date().toDateString(),n:(lDaten.abschluesse||[]).length});
  toast(auto?"Notfall-Datei mit allen Noten wurde automatisch gespeichert.":"Notfall-Datei gespeichert.")}

async function lehrerLaden(){
  try{lDaten=await db.lAlles()}catch(e){$("#lb").innerHTML=`<div class="msg no">Laden fehlgeschlagen: ${esc(e.message||e)}</div>`;return}
  planAnwenden(lDaten.plan);   // Lehrkraft: nur die eigenen Klassen
  if(!KLASSEN.includes(lKlasse))lKlasse=KLASSEN[0]||null;
  if($("#kdlg")?.open)return;   // Fenster „Klasse“ offen: nicht dazwischenfunken
  lehrerZeigen();
  /* Kopie der Notenliste immer auch in diesem Browser (kein automatischer Download mehr) */
  try{localStorage.setItem("gl6-notfall",notfallCsv());localStorage.setItem("gl6-notfall-zeit",new Date().toISOString())}catch(e){}
}

/* Halbgruppe: gespeichert, sonst aus den Zeiten der fertigen Stationen erkannt (welche Stunde laut Stundenplan) */
function gruppeVon(k){if(k.gruppe)return{g:k.gruppe,erkannt:false};
  const z=[0,0,0];(lDaten.abschluesse||[]).filter(a=>a.kind_id===k.id).forEach(a=>{const t=new Date(a.fertig_am);
    const tag=t.getDay(),m=t.getHours()*60+t.getMinutes();
    STUNDENPLAN.filter(s=>s.klasse===k.klasse&&s.tag===tag).forEach(s=>{const [h,mi]=s.von.split(":").map(Number),v=h*60+mi;if(m>=v-PUFFER&&m<=v+s.min+30)z[s.gruppe]++})});
  return z[1]>z[2]?{g:1,erkannt:true}:z[2]>z[1]?{g:2,erkannt:true}:{g:0,erkannt:false}}

/* „Stationen“: Jede Schulwoche öffnet automatisch eine neue Station (Regel der Klasse).
   Mit dem Schalter öffnet oder schließt die Lehrkraft eine Station sofort (klassen.stationen: {id: true|false}).
   Stimmt der Schalter wieder mit „automatisch“ überein, wird der Eintrag gelöscht. */
const datumDE=iso=>{const [y,m,d]=iso.split("-");return`${d}.${m}.${y}`};
const regelDerKlasse=kl=>{const r=(lDaten?.regeln||{})[kl];return regelOk(r)?{...r,stationen:r.stationen||{}}:{...STANDARD_REGEL,stationen:{}}};
const gruppenDerKlasse=kl=>[...new Set(STUNDENPLAN.filter(x=>x.klasse===kl&&x.gruppe).map(x=>x.gruppe))].sort();
function stationenStand(kl){const r=regelDerKlasse(kl),heute=isoTag(new Date()),gr=gruppenDerKlasse(kl),G=gr.length?gr:[0];
  /* GL6: jede Gruppe hat eigene Termine (Station i = i-te Stunde dieser Gruppe ab Start) */
  const AB={};G.forEach(g=>AB[g]=r.modus==="woche"?stAb(r.start,kl,g):[]);
  return PFAD().map((st,i)=>{
    const teile=G.map(g=>{const ab=AB[g],auto=inWoche(r,i,kl,g),spaeter=!!ab[i]&&ab[i]>heute,d=ab[i]?datumDE(ab[i]).slice(0,6):"";
      const v=schalterFuer(r.stationen,st.id,g),wirk=v===undefined?auto:v===false?false:v==="frueh"?(spaeter||auto):true;
      return{g,v,auto,spaeter,d,offen:wirk,hand:v!==undefined&&wirk!==auto}});
    const auto=teile.some(t=>t.auto),spaeter=teile.every(t=>t.spaeter),hand=teile.some(t=>t.hand);
    const eigen=Object.keys(r.stationen).some(key=>key===st.id||key.startsWith(st.id+"@"));
    const wer=t=>t.g?`Gr. ${t.g}`:"Klasse";
    const planT=t=>t.auto?(r.modus==="woche"?`heute dran (${t.d})`:"offen"):t.spaeter?`dran am ${t.d}`:t.d?`war am ${t.d} dran`:"kein Termin";
    const info=teile.map(t=>(G.length>1?wer(t)+": ":"")+(t.hand?(t.offen?(t.spaeter?"schon offen":"wieder offen"):"geschlossen"):planT(t))).join(" · ");
    return{st,i,auto,spaeter,teile,hand,eigen,offen:teile.some(t=>t.offen),info}})}
/* ---------- Klasse anlegen / Unterricht ändern ----------
   Die Lehrkraft gibt nur Tag, Beginn und Dauer ein. Anmelden ab PUFFER Minuten vorher und Stopp STOPP_MIN Minuten vor Ende rechnet die App selbst. */
const DAUERN=[45,60,90];
const unterrichtText=kl=>{const z=STUNDENPLAN.filter(x=>x.klasse===kl).sort((a,b)=>a.tag-b.tag||hm(a.von)-hm(b.von));
  return z.length?z.map(x=>`${TAGNAME[x.tag].slice(0,2)} ${x.von}–${uhr(hm(x.von)+x.min)}${x.gruppe?` (Gruppe ${x.gruppe})`:""}`).join(" · "):"noch kein Unterricht eingetragen"};
function klasseDialog(kl){
  const neu=!kl;let dlg=$("#kdlg");if(!dlg){dlg=document.createElement("dialog");dlg.id="kdlg";dlg.className="kdlg";document.body.append(dlg)}
  let stunden=neu?[{gruppe:1,tag:1,von:"08:00",min:60},{gruppe:2,tag:3,von:"08:00",min:60}]:STUNDENPLAN.filter(x=>x.klasse===kl).map(x=>({...x}));
  if(!stunden.length)stunden=[{gruppe:1,tag:1,von:"08:00",min:60}];
  let geteilt=neu?true:stunden.some(x=>x.gruppe);
  const r={...regelVon(kl)};if(neu){r.modus="woche";const h=isoTag(new Date());r.start=ST_START>h?ST_START:h}   // WP7: erste Station in der ersten Stunde ab Start (nicht ab Montag dieser Woche)
  const zeile=(x,i)=>`<div class="kstd" data-i="${i}">
      ${geteilt?`<select data-f="gruppe" aria-label="Gruppe"><option value="1" ${x.gruppe===1?"selected":""}>Gruppe 1</option><option value="2" ${x.gruppe===2?"selected":""}>Gruppe 2</option></select>`:""}
      <select data-f="tag" aria-label="Tag">${[1,2,3,4,5].map(t=>`<option value="${t}" ${x.tag===t?"selected":""}>${TAGNAME[t]}</option>`).join("")}</select>
      <input type="time" data-f="von" value="${esc(x.von)}" step="300" aria-label="Beginn">
      <select data-f="min" aria-label="Dauer">${[...new Set([...DAUERN,x.min])].sort((a,b)=>a-b).map(m=>`<option value="${m}" ${x.min===m?"selected":""}>${m} Min.</option>`).join("")}</select>
      <button class="link kweg" data-weg="${i}" aria-label="Stunde entfernen" ${stunden.length<2?"disabled":""}>✕</button></div>`;
  const zeigen=(fehler)=>{dlg.innerHTML=`<h2 style="margin:0 0 4px">${neu?"Neue Klasse":"Unterricht von "+esc(kl)}</h2>
    <p class="muted small" style="margin:0 0 14px">${neu?"Die Klasse gehört dann zu deinem Konto. Andere Lehrkräfte sehen sie nicht.":"Gilt ab sofort. Kinder, Stände und Noten bleiben, wie sie sind."}</p>
    ${neu?`<label class="kfeld"><b>Name der Klasse</b><input type="text" id="kname" maxlength="12" placeholder="zum Beispiel 5A" autocomplete="off" value="${esc(dlg.dataset.name||"")}"></label>`:""}
    <p style="margin:14px 0 6px"><b>Wann ist Unterricht?</b></p>
    <label class="regel-opt" style="margin:0 0 10px"><input type="checkbox" id="kgeteilt" ${geteilt?"checked":""}> Die Klasse ist in Gruppe 1 und Gruppe 2 geteilt</label>
    <div id="kstunden">${stunden.map(zeile).join("")}</div>
    <button class="link" id="kplus" style="margin-top:6px">+ weitere Stunde</button>
    <p class="muted small" style="margin:8px 0 0">Die Kinder können sich ${PUFFER} Minuten vor Beginn anmelden. ${STOPP_MIN} Minuten vor Ende stoppt die Station automatisch. Ferien rechnet die App selbst heraus.</p>
    ${neu?`<p class="muted small" style="margin:14px 0 0">Die Stationen öffnen automatisch, ab dieser Woche eine pro Schulwoche. Einzelne Stationen kannst du später selbst öffnen oder schließen.</p>`:""}
    ${fehler?`<div class="msg no" style="margin-top:12px">${esc(fehler)}</div>`:""}
    <div class="row" style="margin-top:18px;justify-content:flex-end"><button class="btn ghost" id="kzu">Abbrechen</button><button class="btn" id="kok">${neu?"Klasse anlegen":"Speichern"}</button></div>`;
    const lesen=()=>{if(!geteilt)stunden.forEach(x=>x.gruppe=0);dlg.querySelectorAll(".kstd").forEach(z=>{const x=stunden[+z.dataset.i];z.querySelectorAll("[data-f]").forEach(f=>{const v=f.value;x[f.dataset.f]=f.dataset.f==="von"?v:+v})});
      if(neu)dlg.dataset.name=$("#kname").value};
    $("#kgeteilt").onchange=()=>{lesen();geteilt=$("#kgeteilt").checked;stunden.forEach((x,i)=>x.gruppe=geteilt?(i%2?2:1):0);zeigen()};
    $("#kplus").onclick=()=>{lesen();const l=stunden[stunden.length-1];stunden.push({...l,gruppe:geteilt?(l.gruppe===1?2:1):0});zeigen()};
    dlg.querySelectorAll("[data-weg]").forEach(b=>b.onclick=()=>{lesen();stunden.splice(+b.dataset.weg,1);zeigen()});
    $("#kzu").onclick=()=>{dlg.close();delete dlg.dataset.name;lehrerZeigen()};
    $("#kok").onclick=async()=>{lesen();
      const name=neu?dlg.dataset.name.trim().replace(/\s+/g,"").toUpperCase():kl;
      if(neu&&!/^[0-9A-ZÄÖÜ][0-9A-ZÄÖÜ\-]{0,11}$/.test(name))return zeigen("Bitte einen Namen eingeben, zum Beispiel 5A (nur Buchstaben, Zahlen und Bindestrich).");
      if(neu&&KLASSEN.some(k=>k.toLowerCase()===name.toLowerCase()))return zeigen(`Die Klasse ${name} gibt es schon. Ihren Unterricht änderst du bei der Klasse unter „ändern“.`);
      if(stunden.some(x=>!/^\d\d:\d\d$/.test(x.von)))return zeigen("Bitte bei jeder Stunde eine Uhrzeit eingeben.");
      if(stunden.some(x=>hm(x.von)<7*60||hm(x.von)+x.min>18*60))return zeigen("Der Unterricht muss zwischen 07:00 und 18:00 Uhr liegen.");
      /* Überschneidungen: untereinander und mit deinen anderen Klassen */
      const ueber=(a,b)=>a.tag===b.tag&&hm(a.von)<hm(b.von)+b.min&&hm(b.von)<hm(a.von)+a.min;
      for(let x=0;x<stunden.length;x++){const a=stunden[x];
        for(let y=x+1;y<stunden.length;y++)if(ueber(a,stunden[y]))return zeigen(`Zwei Stunden am ${TAGNAME[a.tag]} überschneiden sich (${a.von} und ${stunden[y].von}).`);
        const b=STUNDENPLAN.find(o=>o.klasse!==name&&ueber(a,o));
        if(b)return zeigen(`${TAGNAME[a.tag]} ${a.von} überschneidet sich mit deiner Klasse ${b.klasse} (${b.von}–${uhr(hm(b.von)+b.min)}).`)}
      if(neu&&!MEINE_KLASSE(name))return zeigen("Kurse in Informatik 7 beginnen mit WP, zum Beispiel WP7 oder WP7B.");
      $("#kok").disabled=true;
      let erg;try{erg=await db.lKlasseSpeichern(name,{modus:r.modus,start:r.start,stunden},neu)}catch(e){return zeigen("Das hat nicht geklappt: "+(e.message||e))}
      if(erg?.fehler==="vergeben")return zeigen(`Die Klasse ${name} gibt es schon. Wenn sie einer anderen Lehrkraft gehört, sprecht euch ab.`);
      dlg.close();delete dlg.dataset.name;if(neu){lKlasse=name;lsSet("gl6-lklasse",name)}
      toast(neu?`Klasse ${name} angelegt`:`Unterricht von ${name} gespeichert`);await lehrerLaden()};};
  delete dlg.dataset.name;zeigen();dlg.showModal()}

/* ---------- Statistik je Teil: Welche Aufgabe ist zu schwer oder unklar? ---------- */
let statStation=null,statAlle=false;
function statistikDaten(kl,stid){const d=lDaten,st=STATIONEN.find(x=>x.id===stid);if(!st)return null;
  const kinder=d.kinder.filter(k=>statAlle||k.klasse===kl);
  const teile=st.schritte.map((sch,i)=>({i,titel:sch.titel,max:sch.punkte||0,da:0,geloest:0,pSum:0,fSum:0,skip:0}));
  let mit=0;
  kinder.forEach(k=>{const p=(d.staende[k.id]||{})[stid];if(!p)return;mit++;
    teile.forEach(t=>{const pk=p.punkte||{},f=(p.fehler||{})[t.i]||0;
      if(t.i in pk||f||(p.schritt||0)>=t.i){t.da++;t.fSum+=f}
      if(t.i in pk){t.geloest++;t.pSum+=t.max?pk[t.i]/t.max:1}
      if((p.skip||{})[t.i])t.skip++})});
  return{st,mit,teile}}
/* ---------- Lernbericht je Kind (Druckansicht → als PDF speichern) ---------- */
function lernbericht(liste){const d=lDaten,P=PFAD(),heute=new Date().toLocaleDateString("de-DE");
  const seite=k=>{const t=tierInfo(k.tier),s=d.staende[k.id]||{},name=namen[k.id]||t.name;
    const zeilen=P.map((st,i)=>{const p=s[st.id];if(!p)return`<tr class="leer"><td>${i+1}</td><td>${esc(st.titel)}</td><td colspan="5">noch nicht bearbeitet</td></tr>`;
      const b=bewertung(st,p),f=Object.values(p.fehler||{}).reduce((a,x)=>a+x,0),min=Math.round((p.aktiv||0)/60000);
      return`<tr><td>${i+1}</td><td>${esc(st.titel)}</td><td>${unfertig(p)?`bis Teil ${(p.schritt||0)+1} von ${st.schritte.length}`:"fertig"}</td><td class="c">${b.pz} %</td><td class="c"><b>${b.z||"–"}</b> ${b.note}${b.stern?" ★":""}${b.lehrer?" (L)":""}</td><td class="c">${f}</td><td class="c">${min}</td></tr>`}).join("");
    const fertig=P.filter(st=>s[st.id]&&!unfertig(s[st.id]));
    const gut=fertig.filter(st=>bewertung(st,s[st.id]).z==="+").map(st=>st.titel);
    const schwer=[];P.forEach(st=>{const p=s[st.id];if(!p)return;Object.entries(p.fehler||{}).forEach(([i,f])=>{if(f>=3&&st.schritte[i])schwer.push(`${st.titel}: „${st.schritte[i].titel}“`)})});
    const lk=(s.lernzeit||{}).karten||{},lz=Object.keys(lk).filter(n=>lk[n].am).sort();
    return`<section class="lb-seite"><header><div><h1>Lernbericht Informatik</h1><p class="lb-wer"><span class="lb-fig">${APP.bild(k.tier,34)}</span><span>${esc(name)} · Klasse ${esc(k.klasse)}${namen[k.id]?` · ${APP.tier}: ${esc(t.name)}`:""}${s.profil?.leicht?" · leichter Modus":""}</span></p></div><p class="lb-datum">Stand: ${heute}</p></header>
      <div class="lb-kacheln"><div><b>${fertig.length}</b> von ${P.length}<br>Stationen fertig</div><div><b>${P.reduce((a,st)=>a+summe(s[st.id]),0)}</b><br>Punkte gesamt</div><div><b>${Math.round(P.reduce((a,st)=>a+(s[st.id]?.aktiv||0),0)/60000)}</b><br>Minuten gearbeitet</div><div><b>${lz.length}</b><br>Lernzeit-Karten</div></div>
      <table><thead><tr><th>Nr.</th><th>Station</th><th>Stand</th><th class="c">Punkte</th><th class="c">Bewertung</th><th class="c">Fehlversuche</th><th class="c">Minuten</th></tr></thead><tbody>${zeilen}</tbody></table>
      <div class="lb-text">${gut.length?`<p><b>Besonders gut:</b> ${gut.map(esc).join(", ")}</p>`:""}${schwer.length?`<p><b>Hier gab es Schwierigkeiten:</b> ${schwer.slice(0,6).map(esc).join("; ")}</p>`:""}
        <p><b>Bemerkung der Lehrkraft:</b></p><div class="lb-linien"></div></div>
      <footer>Bewertung: + / o / − nach Punkten im Verhältnis zur bearbeiteten Menge. ★ = Mühe-Stern, (L) = von der Lehrkraft festgelegt.</footer></section>`};
  /* 07.12.2026: im selben Fenster statt Pop-up – als Homescreen-App gab es sonst keinen Weg zurück (Talib) */
  document.querySelectorAll(".lb-ueber").forEach(x=>x.remove());
  const ov=document.createElement("div");ov.className="lb-ueber";
  ov.innerHTML=`<style>.lb-ueber{font:13px/1.45 system-ui,sans-serif;color:#1f2340;margin:0}.lb-ueber .lb-seite{padding:18mm 16mm;page-break-after:always;box-sizing:border-box;max-width:210mm;margin:0 auto}.lb-ueber header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #f2643b;padding-bottom:8px;margin-bottom:12px}.lb-ueber h1{font-size:22px;margin:0}.lb-ueber header p{margin:2px 0 0}.lb-ueber .lb-datum{color:#6b6880}.lb-ueber .lb-kacheln{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}.lb-ueber .lb-kacheln div{background:#f6f3ff;border-radius:10px;padding:8px;text-align:center;font-size:12px}.lb-ueber .lb-kacheln b{font-size:20px}.lb-ueber table{width:100%;border-collapse:collapse}.lb-ueber th,.lb-ueber td{border-bottom:1px solid #e3e7ef;padding:4px 6px;text-align:left}.lb-ueber th{background:#f1f3f8;font-size:12px}.lb-ueber .c{text-align:center}.lb-ueber tr.leer td{color:#9aa0b4}.lb-ueber .lb-text{margin-top:12px}.lb-ueber .lb-linien{height:70px;background:repeating-linear-gradient(transparent 0 22px,#c9ceda 22px 23px)}.lb-ueber footer{margin-top:12px;font-size:11px;color:#6b6880}.lb-ueber .knopf{position:fixed;right:16px;top:16px;padding:10px 16px;border:0;border-radius:10px;background:#f2643b;color:#fff;font:600 14px system-ui;cursor:pointer}
    .lb-ueber{position:fixed;inset:0;z-index:9000;overflow:auto;background:#fff;-webkit-overflow-scrolling:touch}
    .lb-ueber .lb-wer{display:flex;align-items:center;gap:8px}.lb-ueber .lb-fig{display:inline-grid;line-height:0}
    .lb-leiste{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 16px;background:#fffffff2;border-bottom:1.5px solid #e6def3}
    .lb-ueber .lb-leiste button{font:700 15px system-ui,sans-serif!important;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 18px;border-radius:12px;font:700 15px system-ui,sans-serif;cursor:pointer;border:2px solid #1f2340;box-shadow:0 3px 0 #1f2340;background:#fff;color:#1f2340}
    .lb-leiste .lb-druck{background:#f2643b;color:#fff}
    @media print{body>*:not(.lb-ueber){display:none!important}.lb-leiste{display:none!important}.lb-ueber{position:static;overflow:visible}}
    </style><div class="lb-leiste"><button class="lb-zu" type="button">${W_IC.zurueck}Zurück</button><b style="font:700 15px system-ui">${liste.length===1?"Lernbericht":liste.length+" Lernberichte"}</b><button class="lb-druck" type="button">Drucken / als PDF</button></div>${liste.map(seite).join("")}`;
  document.body.append(ov);const zu=()=>{ov.remove();document.removeEventListener("keydown",esc_)};const esc_=e=>{if(e.key==="Escape")zu()};
  ov.querySelector(".lb-zu").onclick=zu;ov.querySelector(".lb-druck").onclick=()=>print();document.addEventListener("keydown",esc_);
  document.querySelectorAll("dialog[open]").forEach(d=>{try{d.close()}catch(e){}})}

async function lAktion(f){try{await f();await lehrerLaden()}catch(e){toast("Hat nicht geklappt: "+(e.message||e))}}

/* Kärtchen als echte PDF-Datei (A4 hoch, 10 Kärtchen pro Seite, Schnittlinien). Jede Gruppe beginnt auf einer neuen Seite.
   Wird direkt heruntergeladen; öffnen und ganz normal drucken (100 %, „Tatsächliche Größe“). */
function jsPdfLaden(){return window.jspdf?Promise.resolve():new Promise((ok,nein)=>{const s=document.createElement("script");s.src="vendor/jspdf.js?v="+VERSION;s.onload=ok;s.onerror=()=>nein(new Error("PDF-Baustein lädt nicht"));document.head.append(s)})}
function emojiBild(e){try{const c=document.createElement("canvas");c.width=c.height=160;const x=c.getContext("2d");
  x.textAlign="center";x.textBaseline="middle";x.font='120px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';x.fillText(e,80,88);
  const d=x.getImageData(0,0,160,160).data;let n=0;for(let i=3;i<d.length;i+=40)if(d[i])n++;return n>20?c.toDataURL("image/png"):null}catch(err){return null}}
async function kaertchenPdf(kl,kinder){
  try{await jsPdfLaden()}catch(e){return toast("Hat nicht geklappt: "+e.message)}
  const {jsPDF}=window.jspdf,doc=new jsPDF({unit:"mm",format:"a4"});
  const RAND=10,SP=2,ZE=5,B=(210-2*RAND)/SP,H=(297-2*RAND)/ZE;
  const gruppen=[1,2,0].map(g=>kinder.filter(k=>gruppeVon(k).g===g).sort((a,b)=>(namen[a.id]||"~").localeCompare(namen[b.id]||"~","de"))).map((ks,i)=>({g:[1,2,0][i],ks})).filter(x=>x.ks.length);
  const bilder={};let seite=0;
  const linien=()=>{doc.setDrawColor(150);doc.setLineWidth(.2);doc.setLineDashPattern([2,1.5],0);
    for(let i=0;i<=SP;i++)doc.line(RAND+i*B,RAND,RAND+i*B,297-RAND);for(let j=0;j<=ZE;j++)doc.line(RAND,RAND+j*H,210-RAND,RAND+j*H);doc.setLineDashPattern([],0)};
  gruppen.forEach(({g,ks})=>{for(let i=0;i<ks.length;i++){const pos=i%(SP*ZE);
    if(pos===0){if(seite++)doc.addPage();linien()}
    const k=ks[i],t=tierInfo(k.tier),x=RAND+(pos%SP)*B,y=RAND+Math.floor(pos/SP)*H,P=6;
    doc.setTextColor(90);doc.setFont("helvetica","normal");doc.setFontSize(9);
    doc.text("Informatik 7",x+P,y+P+2);doc.text(`Klasse ${k.klasse} · ${g?gruppenText(k.klasse,g):""}`,x+B-P,y+P+2,{align:"right"});
    doc.setTextColor(0);doc.setFont("helvetica","bold");doc.setFontSize(15);doc.text(namen[k.id]||" ",x+P,y+P+10);
    if(!(t.emoji in bilder))bilder[t.emoji]=emojiBild(t.emoji);
    const bx=bilder[t.emoji]?20:0;if(bx)doc.addImage(bilder[t.emoji],"PNG",x+P,y+20,18,18);
    doc.setFont("helvetica","normal");doc.setFontSize(10);doc.setTextColor(90);doc.text("Dein Tier",x+P+bx+2,y+26);
    doc.setTextColor(0);doc.setFont("helvetica","bold");doc.setFontSize(24);doc.text(t.name,x+P+bx+2,y+35);
    doc.setFont("helvetica","normal");doc.setFontSize(9);doc.setTextColor(60);
    doc.text(`So geht's: Lesezeichen "Informatik 7"  >  ${k.klasse}  >  ${t.name}`,x+P,y+H-P)}});
  doc.save(`Informatik5-Kaertchen-${kl}.pdf`);toast("PDF ist heruntergeladen. Öffnen und drucken.")}

/* ---------- Bausteine für Stationen ---------- */

/* Pixel-Raster: w×h Kästchen, Werte = Index in palette. Malen mit Maus, Finger oder Stift (auch Ziehen). */
function pixelRaster({w,h,werte,palette,malbar=false,farbe=()=>1,klein=false,onAenderung}){
  const el=document.createElement("div");el.className="px"+(malbar?" malbar":"")+(klein?" klein":"");
  el.style.gridTemplateColumns=`repeat(${w},1fr)`;el.style.aspectRatio=`${w}/${h}`;
  if(h<w)el.style.maxWidth=`${Math.round(340*Math.max(h/w,.5))*w/h}px`;
  const v=werte?werte.slice():Array(w*h).fill(0);
  const zellen=v.map((x,k)=>{const c=document.createElement("i");c.style.background=palette[x];c.dataset.k=k;el.append(c);return c});
  const setze=(k,x)=>{if(v[k]===x)return;v[k]=x;zellen[k].style.background=palette[x];zellen[k].classList.remove("falsch");onAenderung&&onAenderung(v)};
  if(malbar){let mal=null;
    const ziel=e=>{const t=document.elementFromPoint(e.clientX,e.clientY);return t&&t.parentNode===el?+t.dataset.k:null};
    el.addEventListener("pointerdown",e=>{const k=ziel(e);if(k==null)return;e.preventDefault();el.setPointerCapture(e.pointerId);
      const f=farbe();mal=v[k]===f?0:f;setze(k,mal)});
    el.addEventListener("pointermove",e=>{if(mal==null)return;const k=ziel(e);if(k!=null)setze(k,mal)});
    const ende=()=>{mal=null};el.addEventListener("pointerup",ende);el.addEventListener("pointercancel",ende);
  }
  return{el,werte:v,setzeAlle(a){a.forEach((x,k)=>setze(k,x))},markiere(falsch){zellen.forEach((c,k)=>c.classList.toggle("falsch",falsch.includes(k)))}};
}

/* Aha-Frage: kurze Frage mit 3 leichten Antworten. Nach der richtigen Antwort erklärt ein „Aha!“-Kasten den Sinn.
   frage("Titel","Frage?",["richtig","falsch"],"Erklärung",punkte,bildHTML)  – die erste Antwort ist die richtige, angezeigt wird gemischt.
   Für Klasse 5: kurze Frage, 2 Antworten mit Emoji, eine davon offensichtlich falsch. */
function frage(titel,text,antworten,aha,punkte=5,bild=""){return{titel,punkte,zeige(el,ctx){
  const reihe=ctx.daten.reihe||(ctx.daten.reihe=antworten.map((_,k)=>k).sort(()=>Math.random()-.5));ctx.speichern();
  el.innerHTML=`<p class="frage">${text}</p>${bild}<div class="antworten">${reihe.map(k=>`<button class="antwort" data-k="${k}">${esc(antworten[k])}</button>`).join("")}</div><div id="aha"></div>`;
  const zeigeAha=()=>{el.querySelector("#aha").innerHTML=`<div class="aha"><b>💡 Aha!</b> ${aha}</div>`;
    el.querySelectorAll(".antwort").forEach(b=>{b.disabled=true;if(b.dataset.k==="0")b.classList.add("richtig")})};
  ctx.pruefer=()=>{toast("Tippe zuerst auf eine Antwort.");return false};
  ctx.loesung=()=>{const b=el.querySelector('.antwort[data-k="0"]');b.classList.add("richtig");el.querySelector("#aha").innerHTML=`<div class="aha"><b>💡 Aha!</b> ${aha}</div>`};
  if(ctx.geloest)return zeigeAha();
  el.querySelectorAll(".antwort").forEach(b=>b.onclick=()=>{
    if(b.dataset.k==="0"){zeigeAha();ctx.geschafft(punkte)}
    else{ctx.fehler();b.classList.add("falsch");b.disabled=true;toast("Nicht ganz – versuch es noch mal!")}});
}}}

/* Farbauswahl für Pixel-Raster */
function farbLeiste(palette,nm,start=1,ohneWeiss=false,mitZahlen=true){
  const el=document.createElement("div");el.className="pal";let wahl=start;
  palette.forEach((f,k)=>{if(ohneWeiss&&k===0)return;const b=document.createElement("button");b.type="button";b.style.setProperty("--c",f);
    const rad=k===0;b.setAttribute("aria-label",rad?"Radierer":nm[k]);b.title=rad?"Radierer (macht weiß)":nm[k];
    b.innerHTML=rad?`<span class="rad">🧽</span>`:mitZahlen?`<span>${k}</span>`:"";b.className=(k===wahl?"an":"")+(rad?" radierer":"");
    b.onclick=()=>{wahl=k;el.querySelectorAll("button").forEach(x=>x.classList.remove("an"));b.classList.add("an")};el.append(b)});
  return{el,farbe:()=>wahl};
}

/* ---------- Start ---------- */
STATIONEN.sort((a,b)=>(a.nr||99)-(b.nr||99));
stundeVorbeiPruefen().finally(render);
planLaden();

/* Neue Version holen (wie KT Schule): beim Start und beim Zurückkehren */
/* ?v=… nur zum Neuladen nötig: aus der Adresszeile wieder entfernen, damit Links kurz bleiben */
try{if(/[?&]v=/.test(location.search))history.replaceState(null,"",location.pathname+location.hash)}catch(e){}
async function versionPruefen(){if(!/github\.io$/.test(location.hostname))return;
  try{const r=await fetch("version.txt?"+Date.now(),{cache:"no-store"});const v=(await r.text()).trim();
    if(!v||v===VERSION)return;
    /* höchstens ein Neuladen pro Version (sonst Schleife, solange GitHub noch die alte Seite ausliefert) */
    let schon=null;try{schon=sessionStorage.getItem("gl6-neu")}catch(e){}
    if(schon===v)return;try{sessionStorage.setItem("gl6-neu",v)}catch(e){}
    await hochladen();location.replace(location.pathname+"?v="+v+location.hash)}catch(e){}}
/* Tab wird unsichtbar (auch kurz vor dem Schließen): Tier schon jetzt freigeben. Das klappt zuverlässiger als beim Schließen selbst (Firefox).
   Bleibt der Tab nur im Hintergrund offen, holt das nächste Lebenszeichen (≤ 20 s) das Tier mit demselben Schlüssel zurück. */
document.addEventListener("visibilitychange",()=>{if(!document.hidden){versionPruefen();lebenszeichen()}else if(sitzung&&!VS){clearTimeout(pushTimer);hochladen();db.pause(sitzung.token)}});
/* Tab oder Fenster zu (seit 27.11.2026): Tier sofort wieder frei. Beim nächsten Öffnen tippt das Kind einfach wieder auf sein Tier.
   Solange die Seite offen ist, meldet sie sich regelmäßig („lebt“), siehe unten. */
/* Seit 07.12.2026: Lebenszeichen alle 20 Sekunden, auch wenn der Tab im Hintergrund ist (das Kind sitzt ja noch am PC).
   Kommt 90 Sekunden keins (PC aus, Browser abgestürzt, Schließen nicht angekommen), ist das Tier automatisch frei.
   Neu laden: pagehide gibt kurz frei, die neue Seite holt das Tier mit demselben Schlüssel sofort zurück.
   Antwortet der Server „gibt es nicht mehr“ (Lehrkraft hat abgemeldet oder jemand anderes ist jetzt drin), wird das Kind hier abgemeldet. */
function lebenszeichen(){if(!sitzung||VS)return;const t=sitzung.token;
  db.lebt(t).then(ok=>{if(ok===false&&sitzung&&sitzung.token===t)rauswurf("Du wurdest abgemeldet. Bitte melde dich neu an.")},()=>{})}
addEventListener("pagehide",()=>{if(!sitzung)return;clearTimeout(pushTimer);hochladen();db.pause(sitzung.token)});
/* Zurück aus dem Seiten-Zwischenspeicher (Zurück-Knopf): Tier wieder belegen */
addEventListener("pageshow",e=>{if(e.persisted)lebenszeichen()});
setInterval(lebenszeichen,20000);
lebenszeichen();
versionPruefen();
if("serviceWorker"in navigator&&/github\.io$/.test(location.hostname))navigator.serviceWorker.register("sw.js").catch(()=>{});
