/* ===== GL6 · Spiel-Bausteine für das iPad (ohne Stift, nur Tippen und Ziehen) =====
   Alle Teile liegen im gleichen Spielfeld (.gl-feld, Höhe --feld): oben der Auftrag (ein Satz), darunter EIN Ding auf einmal.
   Ziehen geht immer auch per Tippen: erst Karte antippen, dann Ziel antippen.
   Rückmeldung sofort: richtig = grün + Tier jubelt, falsch = Wackeln + kurzer Grund (kostet 1 Punkt, höchstens die Hälfte). */
const glMisch=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const glPick=a=>a[Math.floor(Math.random()*a.length)];
const GL_JA=["Richtig!","Genau!","Stark!","Super!","Passt!"];
const glFeld=(inhalt,kl="")=>`<div class="gl-feld ${kl}${lpMitAuftrag()}">${lpAuftrag()}<div class="gl-innen">${inhalt}</div></div>`;
const glAug=(i,n,t="Runde")=>`<p class="eyebrow gl-runde">${t} ${i+1} von ${n}</p>`;
/* Rückmeldung im Feld unten (bleibt stehen, bis die nächste kommt) */
function glSag(el,ok,t){const m=el.querySelector(".gl-mld");if(m){m.className="gl-mld "+(ok?"ok":"no");m.innerHTML=t}
  if(typeof agentSag==="function")agentSag(ok?glPick(GL_JA):"Nicht ganz.",ok?"gut":"schlecht")}
const glWackel=x=>{if(!x)return;x.classList.remove("gl-wackel");void x.offsetWidth;x.classList.add("gl-wackel")};
const glLeuchte=x=>{if(!x)return;x.classList.remove("gl-gut");void x.offsetWidth;x.classList.add("gl-gut")};

/* Ziehen oder Tippen. karten/ziele = CSS-Selektoren im Feld. drop(karte,ziel) gibt true zurück, wenn die Karte bleibt. */
function glZieh(feld,{karten,ziele,drop}){
  let sel=null,zug=null;
  const alleZiele=()=>[...feld.querySelectorAll(ziele)];
  const waehle=k=>{feld.querySelectorAll(karten).forEach(x=>x.classList.toggle("gl-gewaehlt",x===k));sel=k;alleZiele().forEach(z=>z.classList.toggle("gl-bereit",!!k))};
  feld.addEventListener("pointerdown",e=>{const k=e.target.closest(karten);if(!k||k.classList.contains("gl-fest")||!feld.contains(k))return;
    e.preventDefault();zug={k,x:e.clientX,y:e.clientY,ziehen:false,geist:null,id:e.pointerId};try{k.setPointerCapture(e.pointerId)}catch(_){}});
  feld.addEventListener("pointermove",e=>{if(!zug||e.pointerId!==zug.id)return;const dx=e.clientX-zug.x,dy=e.clientY-zug.y;
    if(!zug.ziehen&&Math.hypot(dx,dy)>8){zug.ziehen=true;waehle(zug.k);const r=zug.k.getBoundingClientRect(),g=zug.k.cloneNode(true);
      g.classList.add("gl-geist");g.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:9999;pointer-events:none;margin:0`;document.body.append(g);zug.geist=g;zug.k.classList.add("gl-weg")}
    if(zug.ziehen){zug.geist.style.transform=`translate(${dx}px,${dy}px) rotate(${Math.max(-6,Math.min(6,dx/30))}deg) scale(1.05)`;
      const z=document.elementFromPoint(e.clientX,e.clientY)?.closest(ziele);alleZiele().forEach(x=>x.classList.toggle("gl-ueber",x===z))}});
  const ende=e=>{if(!zug||e.pointerId!==zug.id)return;const {k,ziehen,geist}=zug;zug=null;
    if(!ziehen){if(sel===k)waehle(null);else waehle(k);return}
    geist?.remove();k.classList.remove("gl-weg");alleZiele().forEach(x=>x.classList.remove("gl-ueber"));
    const z=document.elementFromPoint(e.clientX,e.clientY)?.closest(ziele);
    if(z&&feld.contains(z)){waehle(null);drop(k,z)}else waehle(null)};
  feld.addEventListener("pointerup",ende);feld.addEventListener("pointercancel",e=>{if(zug){zug.geist?.remove();zug.k.classList.remove("gl-weg");zug=null;waehle(null)}});
  feld.addEventListener("click",e=>{const z=e.target.closest(ziele);if(!z||!sel||!feld.contains(z))return;const k=sel;waehle(null);drop(k,z)});
  return{waehle}}

/* 1 · Merk-Karten: Fachwörter mit Bild. Antippen dreht die Karte um (Erklärung in einem Satz). Alle umgedreht = geschafft. */
function glMerke({titel,auftrag="Tippe auf jede Karte. Sie dreht sich um.",karten,punkte=4,art="Merken"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const offen=ctx.daten.offen=ctx.daten.offen||[];
  el.innerHTML=glFeld(`<div class="gl-merke n${karten.length}">${karten.map((k,i)=>`<button type="button" class="gl-mk${offen.includes(i)||ctx.geloest?" um":""}" data-i="${i}" style="--f:${k.farbe||["#2fb36a","#4a8fe6","#ff8a3d","#a98bff","#e8668a"][i%5]}">
      <span class="gl-mk-v">${glBild(k.bild,72)}<b>${esc(k.wort)}</b><i>antippen</i></span>
      <span class="gl-mk-h"><b>${esc(k.wort)}</b><span>${k.satz}</span></span></button>`).join("")}</div><div class="gl-mld"></div>`);
  el.querySelectorAll(".gl-mk").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;b.classList.toggle("um");if(!offen.includes(i)){offen.push(i);ctx.speichern()}
    if(offen.length>=karten.length&&!ctx.geloest){glSag(el,true,"Alle Karten gelesen.");ctx.geschafft(punkte)}});
  ctx.pruefer=()=>{if(offen.length>=karten.length)return true;glSag(el,false,"Dreh erst alle Karten um.");return false};
  ctx.loesung=()=>el.querySelectorAll(".gl-mk").forEach(b=>b.click())}}}

/* 2 · Sortieren: Eine Karte liegt oben, unten 2–4 Körbe. Karte in den richtigen Korb ziehen (oder antippen, dann Korb). */
function glSortieren({titel,auftrag,koerbe,karten,punkte=10,art="Sortieren"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten;if(!d.reihe)d.reihe=glMisch(karten.map((_,i)=>i));d.n=d.n||0;
  const bild=k=>k.bild?glBild(k.bild,56):"";
  const zeichne=()=>{const fertig=d.n>=karten.length||ctx.geloest,k=karten[d.reihe[d.n]];
    el.innerHTML=glFeld(`${glAug(Math.min(d.n,karten.length-1),karten.length,"Karte")}
      <div class="gl-stapel">${fertig?`<div class="gl-fertig">${glBild("siegel",64)}<b>Alles sortiert!</b></div>`:`<div class="gl-karte gl-zk" data-i="${d.reihe[d.n]}">${bild(k)}<span>${k.t}</span></div>`}</div>
      <div class="gl-koerbe n${koerbe.length}">${koerbe.map((ko,j)=>`<div class="gl-korb" data-k="${j}" style="--f:${ko.farbe||["#2fb36a","#e8463c","#4a8fe6","#ff8a3d"][j]}">
        ${ko.bild?glBild(ko.bild,44):""}<b>${esc(ko.name)}</b><span class="gl-zahl">${karten.filter((x,i)=>x.k===j&&d.reihe.indexOf(i)<d.n).length}</span></div>`).join("")}</div>
      <div class="gl-mld"></div>`);
    if(!fertig)glZieh(el.querySelector(".gl-feld"),{karten:".gl-zk",ziele:".gl-korb",drop:(kk,z)=>{const ka=karten[+kk.dataset.i],j=+z.dataset.k;
      if(ka.k===j){d.n++;ctx.speichern();glLeuchte(z);const t=ka.warum&&ka.warumImmer?ka.warum:glPick(GL_JA);zeichne();glSag(el,true,t);if(d.n>=karten.length)ctx.geschafft(punkte)}
      else{glWackel(kk);glWackel(z);glSag(el,false,ka.warum||"Lies die Karte noch einmal.");ctx.fehler()}}})};
  zeichne();ctx.pruefer=()=>{if(d.n>=karten.length)return true;glSag(el,false,"Sortiere zuerst alle Karten.");return false};
  ctx.loesung=()=>{d.n=karten.length;zeichne()}}}}

/* 3 · Lückentext mit Wort-Kacheln. saetze: Text mit [Wort] als Lücke. extra: Kacheln, die übrig bleiben. */
function glLuecken({titel,auftrag="Zieh die Wörter in die Lücken. Ein Wort bleibt übrig.",saetze,extra=[],bild,punkte=10,art="Lückentext"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten,loes=[];saetze.forEach(s=>s.replace(/\[([^\]]+)\]/g,(_,w)=>loes.push(w)));
  d.voll=d.voll||{};if(!d.kacheln)d.kacheln=glMisch([...loes,...extra]);
  let li=0;
  const text=saetze.map(s=>`<p>${esc(s).replace(/\[([^\]]+)\]/g,()=>{const i=li++;return d.voll[i]||ctx.geloest?`<span class="gl-luecke voll">${esc(loes[i])}</span>`:`<span class="gl-luecke" data-l="${i}"></span>`})}</p>`).join("");
  const benutzt=Object.values(d.voll);const rest=[...d.kacheln];benutzt.forEach(w=>{const k=rest.indexOf(w);if(k>=0)rest.splice(k,1)});
  el.innerHTML=glFeld(`<div class="gl-lt">${bild?`<div class="gl-lt-bild">${glBild(bild,96)}</div>`:""}<div class="gl-lt-text">${text}</div></div>
    <div class="gl-kacheln">${(ctx.geloest?[]:rest).map(w=>`<button type="button" class="gl-kachel" data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div><div class="gl-mld"></div>`);
  if(!ctx.geloest)glZieh(el.querySelector(".gl-feld"),{karten:".gl-kachel",ziele:".gl-luecke:not(.voll)",drop:(k,z)=>{const i=+z.dataset.l,w=k.dataset.w;
    if(w===loes[i]){d.voll[i]=w;ctx.speichern();z.textContent=w;z.classList.add("voll");k.remove();glLeuchte(z);glSag(el,true,glPick(GL_JA));
      if(Object.keys(d.voll).length>=loes.length){glSag(el,true,"Alle Lücken sind richtig gefüllt.");ctx.geschafft(punkte)}}
    else{glWackel(k);glWackel(z);glSag(el,false,`„${esc(w)}“ passt hier nicht.`);ctx.fehler()}}});
  ctx.pruefer=()=>{if(Object.keys(d.voll).length>=loes.length)return true;glSag(el,false,"Fülle zuerst alle Lücken.");return false};
  ctx.loesung=()=>{loes.forEach((w,i)=>d.voll[i]=w);this.zeige(el,ctx)}}}}

/* 4 · Kette / Kreislauf: Felder der Reihe nach füllen. glieder: [{t,bild}], fest: Indizes, die schon da sind. kreis: Pfeil zurück zum Anfang. */
function glKette({titel,auftrag,glieder,fest=[0],extra=[],kreis=false,rueck="",punkte=10,art="Kette"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten;d.da=d.da||[...fest];if(!d.kacheln)d.kacheln=glMisch([...glieder.map((g,i)=>i).filter(i=>!fest.includes(i)),...extra.map((_,j)=>"x"+j)]);
  const g=i=>typeof i==="string"?extra[+i.slice(1)]:glieder[i];
  const slot=i=>{const da=d.da.includes(i)||ctx.geloest;return`<div class="gl-glied${da?" da":""}${fest.includes(i)?" fest":""}" data-g="${i}">${da?`${glBild(glieder[i].bild,52)}<b>${esc(glieder[i].t)}</b>`:`<span class="gl-frage">?</span>`}</div>`};
  const pfeil=`<i class="gl-pfeil" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></i>`;
  const n=glieder.length;
  const kette=kreis?`<div class="gl-kreis n${n}">${glieder.map((_,i)=>`<div class="gl-kp p${i}">${slot(i)}</div>`).join("")}<svg class="gl-kreis-pfeile" viewBox="0 0 100 100" aria-hidden="true"><defs><marker id="glpf" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1f2340"/></marker></defs><circle cx="50" cy="50" r="30" fill="none" stroke="#1f2340" stroke-width="1.4" stroke-dasharray="3 3"/>${glieder.map((_,i)=>{const a=(i+.5)/n*2*Math.PI-Math.PI/2;return`<path d="M${50+30*Math.cos(a-.15)} ${50+30*Math.sin(a-.15)} A30 30 0 0 1 ${50+30*Math.cos(a+.15)} ${50+30*Math.sin(a+.15)}" fill="none" stroke="#1f2340" stroke-width="2.4" marker-end="url(#glpf)"/>`}).join("")}</svg>${rueck?`<span class="gl-rueck">${esc(rueck)}</span>`:""}</div>`
    :`<div class="gl-reihe n${n}">${glieder.map((_,i)=>slot(i)+(i<n-1?pfeil:"")).join("")}</div>`;
  const rest=d.kacheln.filter(k=>!d.da.includes(k));
  const kach=`<div class="gl-kacheln${kreis?" senk":""}">${(ctx.geloest?[]:rest).map(k=>`<button type="button" class="gl-kachel gl-kb" data-k="${k}">${glBild(g(k).bild,36)}${esc(g(k).t)}</button>`).join("")}</div>`;
  el.innerHTML=glFeld(`${kreis?`<div class="gl-kreis-zeile">${kette}${kach}</div>`:kette+kach}<div class="gl-mld"></div>`);
  if(!ctx.geloest)glZieh(el.querySelector(".gl-feld"),{karten:".gl-kb",ziele:".gl-glied:not(.da)",drop:(k,z)=>{const kk=k.dataset.k,i=+z.dataset.g;
    if(String(i)===kk){d.da.push(i);ctx.speichern();glSag(el,true,glPick(GL_JA));this.zeige(el,ctx);if(d.da.length>=n)ctx.geschafft(punkte)}
    else{glWackel(k);glWackel(z);glSag(el,false,typeof (kk[0]==="x")&&kk[0]==="x"?`„${esc(g(kk).t)}“ gehört nicht in diese Kette.`:"Das kommt an eine andere Stelle.");ctx.fehler()}}});
  ctx.pruefer=()=>{if(d.da.length>=n)return true;glSag(el,false,"Fülle zuerst alle Felder.");return false};
  ctx.loesung=()=>{d.da=glieder.map((_,i)=>i);this.zeige(el,ctx)}}}}

/* 5 · Fälle zum Mitdenken: Bild + kurze Frage + 3 große Antworten. Mehrere Runden. */
function glFaelle({titel,auftrag="Lies den Fall. Tippe auf die richtige Antwort.",faelle,punkte=10,art="Mitdenken"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten;d.r=d.r||0;if(!d.mix)d.mix=faelle.map(f=>glMisch(f.optionen.map((_,i)=>i)));
  const zeichne=()=>{const r=Math.min(d.r,faelle.length-1),f=faelle[r],fertig=d.r>=faelle.length||ctx.geloest;
    el.innerHTML=glFeld(`${glAug(r,faelle.length,"Fall")}<div class="gl-fall"><div class="gl-fall-bild">${f.bilder?f.bilder.map(b=>glBild(b,84)).join(""):glBild(f.bild||"bauer",104)}</div>
      <div class="gl-fall-r"><p class="gl-fall-frage frage">${f.frage}</p><div class="gl-wahl">${d.mix[r].map(i=>`<button type="button" class="gl-w${fertig&&i===f.richtig?" ok":""}" data-i="${i}">${f.optionen[i]}</button>`).join("")}</div></div></div><div class="gl-mld"></div>`);
    if(fertig)return;
    el.querySelectorAll(".gl-w").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;
      if(i===f.richtig){b.classList.add("ok");glSag(el,true,f.warum||glPick(GL_JA));d.r++;ctx.speichern();el.querySelectorAll(".gl-w").forEach(x=>x.disabled=true);
        setTimeout(()=>{if(!el.isConnected)return;if(d.r>=faelle.length){ctx.geschafft(punkte);zeichne();glSag(el,true,f.warum||"Alle Fälle gelöst.")}else zeichne()},f.warum?1900:900)}
      else{b.classList.add("no");b.disabled=true;glWackel(b);glSag(el,false,f.falsch?.[i]||"Denk noch einmal nach.");ctx.fehler()}})};
  zeichne();ctx.pruefer=()=>{if(d.r>=faelle.length)return true;glSag(el,false,"Löse zuerst alle Fälle.");return false};
  ctx.loesung=()=>{d.r=faelle.length;zeichne()}}}}

/* 6 · Blitzrunde: Stimmt das? Eine Aussage nach der anderen, zwei große Knöpfe. */
function glStimmt({titel,auftrag="Stimmt das? Tippe auf Ja oder Nein.",aussagen,punkte=8,art="Blitzrunde"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten;d.r=d.r||0;
  const zeichne=()=>{const fertig=d.r>=aussagen.length||ctx.geloest,r=Math.min(d.r,aussagen.length-1),[t,ja,warum,bild]=aussagen[r];
    el.innerHTML=glFeld(`${glAug(r,aussagen.length,"Satz")}<div class="gl-stimmt">${bild?glBild(bild,92):""}<p class="frage">${fertig?"Alle Sätze geschafft!":t}</p>
      ${fertig?"":`<div class="gl-jn"><button type="button" class="gl-ja" data-j="1">${glHaken()}Stimmt</button><button type="button" class="gl-nein" data-j="0">${glKreuz()}Stimmt nicht</button></div>`}</div><div class="gl-mld"></div>`);
    if(fertig)return;
    el.querySelectorAll("[data-j]").forEach(b=>b.onclick=()=>{const j=b.dataset.j==="1";
      if(j===ja){glSag(el,true,warum||glPick(GL_JA));d.r++;ctx.speichern();el.querySelectorAll("[data-j]").forEach(x=>x.disabled=true);b.classList.add("ok");
        setTimeout(()=>{if(!el.isConnected)return;zeichne();if(d.r>=aussagen.length){ctx.geschafft(punkte)}glSag(el,true,warum||glPick(GL_JA))},warum?1700:800)}
      else{glWackel(b);glSag(el,false,warum||"Lies den Satz noch einmal.");ctx.fehler()}})};
  zeichne();ctx.pruefer=()=>{if(d.r>=aussagen.length)return true;glSag(el,false,"Beantworte zuerst alle Sätze.");return false};
  ctx.loesung=()=>{d.r=aussagen.length;zeichne()}}}}
const glHaken=()=>`<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const glKreuz=()=>`<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>`;

/* 7 · Buchstaben-Salat: Buchstaben in der richtigen Reihenfolge antippen. Ein Hinweis-Bild hilft. */
function glSalat({titel,auftrag="Tippe die Buchstaben in der richtigen Reihenfolge.",woerter,punkte=8,art="Rätsel"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten;d.r=d.r||0;if(!d.mix)d.mix=woerter.map(([w])=>{let m;do m=glMisch([...w].map((_,i)=>i));while(m.every((x,i)=>x===i)&&w.length>1);return m});
  let gew=[];
  const zeichne=()=>{const fertig=d.r>=woerter.length||ctx.geloest,r=Math.min(d.r,woerter.length-1),[w,hinweis,bild]=woerter[r];
    el.innerHTML=glFeld(`${glAug(r,woerter.length,"Wort")}<div class="gl-salat">${bild?glBild(bild,84):""}<p class="gl-hinweis frage">${fertig?"Alle Wörter gefunden!":esc(hinweis)}</p>
      <div class="gl-wortzeile">${[...w].map((c,i)=>`<span class="gl-bz${fertig||i<gew.length?" voll":""}">${fertig||i<gew.length?c:""}</span>`).join("")}</div>
      ${fertig?"":`<div class="gl-buchst">${d.mix[r].map(i=>`<button type="button" class="gl-b${gew.includes(i)?" weg":""}" data-i="${i}" ${gew.includes(i)?"disabled":""}>${w[i]}</button>`).join("")}</div>`}</div><div class="gl-mld"></div>`);
    if(fertig)return;
    el.querySelectorAll(".gl-b").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;
      if(w[i]===w[gew.length]){gew.push(i);if(gew.length>=w.length){d.r++;gew=[];ctx.speichern();zeichne();glSag(el,true,`${w} ist richtig!`);if(d.r>=woerter.length)ctx.geschafft(punkte)}else zeichne()}
      else{glWackel(b);glSag(el,false,"Dieser Buchstabe kommt noch nicht.");if(!d.fz){d.fz=0}d.fz++;if(d.fz%3===0)ctx.fehler()}})};
  zeichne();ctx.pruefer=()=>{if(d.r>=woerter.length)return true;glSag(el,false,"Löse zuerst alle Wörter.");return false};
  ctx.loesung=()=>{d.r=woerter.length;zeichne()}}}}

/* 8 · Suchbild: In einer Szene die Dinge antippen, die nicht passen. szene(): SVG mit Elementen data-s="name". */
function glSuchbild({titel,auftrag,szene,ziele,namen={},punkte=10,art="Suchbild"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten;d.gef=d.gef||[];
  el.innerHTML=glFeld(`<div class="gl-such"><div class="gl-such-bild">${szene}</div><div class="gl-such-r"><p class="eyebrow">Gefunden: <b class="gl-gef">${ctx.geloest?ziele.length:d.gef.length}</b> von ${ziele.length}</p><ul class="gl-such-liste">${ziele.map(z=>`<li class="${d.gef.includes(z)||ctx.geloest?"da":""}">${d.gef.includes(z)||ctx.geloest?esc(namen[z]||z):"?"}</li>`).join("")}</ul></div></div><div class="gl-mld"></div>`);
  const markiere=()=>el.querySelectorAll("[data-s]").forEach(x=>x.classList.toggle("gefunden",d.gef.includes(x.dataset.s)||(ctx.geloest&&ziele.includes(x.dataset.s))));markiere();
  if(ctx.geloest)return;
  el.querySelector(".gl-such-bild").addEventListener("click",e=>{const x=e.target.closest("[data-s]");if(!x)return;const s=x.dataset.s;
    if(d.gef.includes(s))return;
    if(ziele.includes(s)){d.gef.push(s);ctx.speichern();markiere();el.querySelector(".gl-gef").textContent=d.gef.length;
      const li=el.querySelectorAll(".gl-such-liste li")[ziele.indexOf(s)];li.className="da";li.textContent=namen[s]||s;glSag(el,true,namen[s]?`${namen[s]}: passt nicht auf einen Biohof.`:glPick(GL_JA));
      if(d.gef.length>=ziele.length)ctx.geschafft(punkte)}
    else{glWackel(x);glSag(el,false,namen[s]?`${namen[s]} passt hierher.`:"Das passt hierher.");ctx.fehler()}});
  ctx.pruefer=()=>{if(d.gef.length>=ziele.length)return true;glSag(el,false,`Finde noch ${ziele.length-d.gef.length}.`);return false};
  ctx.loesung=()=>{d.gef=[...ziele];this.zeige(el,ctx)}}}}

/* 9 · Deutschland-Karte mit den vier Großlandschaften. Tippe auf die richtige Landschaft. */
const GL_ZONEN={tief:["Norddeutsches Tiefland","#9ad16b"],mittel:["Mittelgebirgsland","#2e8b57"],vor:["Alpenvorland","#d7e98a"],alpen:["Alpen","#a3abbd"]};
function glKartenSvg({namen=false,klein=false}={}){
  /* grobe Umrisse aus Längen/Breiten (vereinfacht), Projektion x=(lon-5.6)*68*cos(51°), y=(55.2-lat)*68 */
  const P=(lo,la)=>[((lo-5.6)*68*.63).toFixed(1),((55.2-la)*68).toFixed(1)];
  const pfad=pts=>"M"+pts.map(([a,b])=>P(a,b).join(" ")).join("L")+"Z";
  const DE=[[8.6,55.05],[9.4,54.83],[10.0,54.65],[10.9,54.35],[10.8,53.95],[11.6,54.1],[12.4,54.45],[13.4,54.65],[14.25,53.9],[14.4,53.3],[14.1,52.85],[14.65,52.55],[14.7,51.9],[15.0,51.2],[14.3,50.9],[12.9,50.4],[12.1,50.3],[12.5,49.8],[13.0,49.3],[13.8,48.8],[13.45,48.55],[13.0,48.25],[12.95,47.7],[12.75,47.6],[12.2,47.7],[11.0,47.4],[10.2,47.3],[9.6,47.5],[8.6,47.65],[7.6,47.58],[7.55,48.1],[8.2,48.98],[6.4,49.2],[6.4,49.75],[6.1,50.15],[6.0,50.8],[5.9,51.05],[6.2,51.5],[6.8,51.9],[7.0,52.3],[7.0,53.3],[7.2,53.65],[8.0,53.7],[8.6,53.9],[8.9,54.05],[8.8,54.5]];
  const ZONEN={
    tief:[[5,56],[16,56],[16,51.45],[14,51.25],[12.6,51.45],[11.4,51.75],[10.2,52.1],[8.6,52.2],[7.6,52.05],[6.9,51.55],[6.4,51.25],[5,51.3]],
    alpen:[[9.6,47.0],[13.5,47.0],[13.5,47.85],[12.2,47.95],[11.0,47.85],[10.2,47.8],[9.6,47.8]],
    vor:[[8.8,47.65],[9.6,47.8],[10.2,47.8],[11.0,47.85],[12.2,47.95],[13.5,47.85],[13.8,48.55],[12.9,48.75],[12.1,49.0],[11.2,48.75],[10.0,48.42],[9.1,48.15]],
  };
  const donau=[[8.5,47.95],[9.1,48.15],[10.0,48.42],[11.2,48.75],[12.1,49.02],[12.9,48.78],[13.45,48.57]];
  const W=((15.3-5.6)*68*.63).toFixed(0),H=((55.2-47.1)*68).toFixed(0);
  return`<svg class="gl-karte-svg" viewBox="-6 -6 ${+W+12} ${+H+12}" aria-label="Karte von Deutschland mit vier Großlandschaften">
    <defs><clipPath id="glDE"><path d="${pfad(DE)}"/></clipPath></defs>
    <g clip-path="url(#glDE)"><path data-z="mittel" class="gl-zone" d="M-20 -20H${+W+20}V${+H+20}H-20Z" fill="${GL_ZONEN.mittel[1]}"/>
    ${["tief","vor","alpen"].map(z=>`<path data-z="${z}" class="gl-zone" d="${pfad(ZONEN[z])}" fill="${GL_ZONEN[z][1]}"/>`).join("")}
    <path d="M${donau.map(([a,b])=>P(a,b).join(" ")).join("L")}" fill="none" stroke="#4a8fe6" stroke-width="4" stroke-linecap="round" pointer-events="none"/></g>
    <path d="${pfad(DE)}" fill="none" stroke="#1f2340" stroke-width="3" stroke-linejoin="round" pointer-events="none"/>
    <path d="M${P(5.6,54.4).join(" ")}L${P(8.5,54.4).join(" ")}" stroke="none"/>
    ${namen?Object.entries({tief:[9.4,53.0],mittel:[9.6,50.4],vor:[11.2,48.1],alpen:[11.3,47.25]}).map(([z,[lo,la]])=>{const [x,y]=P(lo,la);return`<text x="${x}" y="${y}" class="gl-kname" text-anchor="middle">${GL_ZONEN[z][0]}</text>`}).join(""):""}
    <text x="${P(13.6,48.95)[0]}" y="${P(13.6,48.95)[1]}" class="gl-kname klein" text-anchor="middle" pointer-events="none">Donau</text>
    <text x="${P(7.0,54.75)[0]}" y="${P(7.0,54.75)[1]}" class="gl-kname klein meer" text-anchor="middle" pointer-events="none">Nordsee</text>
    <text x="${P(12.4,54.95)[0]}" y="${P(12.4,54.95)[1]}" class="gl-kname klein meer" text-anchor="middle" pointer-events="none">Ostsee</text></svg>`}
function glKarte({titel,auftrag="Tippe auf die richtige Landschaft auf der Karte.",runden,namen=false,punkte=10,art="Karte"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten;d.r=d.r||0;
  const zeichne=()=>{const fertig=d.r>=runden.length||ctx.geloest,r=Math.min(d.r,runden.length-1),R=runden[r];
    el.innerHTML=glFeld(`<div class="gl-kartenspiel"><div class="gl-landkarte">${glKartenSvg({namen})}</div><div class="gl-karte-r">${glAug(r,runden.length)}
      ${R.karte?`<div class="gl-pk">${glBild("postkarte",44)}<p class="frage">${R.karte}</p></div>`:`<p class="frage gl-kfrage">${fertig?"Alle Runden geschafft!":R.frage}</p>`}
      ${R.bild&&!R.karte?glBild(R.bild,88):""}<div class="gl-mld"></div></div></div>`);
    if(fertig){el.querySelectorAll(".gl-zone").forEach(z=>z.classList.add("aus"));return}
    el.querySelector(".gl-landkarte").onclick=e=>{const z=e.target.closest(".gl-zone");if(!z)return;
      if(z.dataset.z===R.ziel){el.querySelectorAll(`.gl-zone[data-z="${R.ziel}"]`).forEach(glLeuchte);glSag(el,true,R.warum||`Richtig: ${GL_ZONEN[R.ziel][0]}.`);d.r++;ctx.speichern();
        setTimeout(()=>{if(!el.isConnected)return;zeichne();if(d.r>=runden.length){ctx.geschafft(punkte)}glSag(el,true,R.warum||`Richtig: ${GL_ZONEN[R.ziel][0]}.`)},1300)}
      else{glWackel(z);glSag(el,false,`Das ist das ${GL_ZONEN[z.dataset.z][0].replace(/^(Alpen|Alpenvorland)$/,m=>m==="Alpen"?"Gebirge Alpen":m)}.`);ctx.fehler()}}};
  zeichne();ctx.pruefer=()=>{if(d.r>=runden.length)return true;glSag(el,false,"Löse zuerst alle Runden.");return false};
  ctx.loesung=()=>{d.r=runden.length;zeichne()}}}}

/* 10 · Reihenfolge (ohne Bilder-Kreis): Karten in die richtige Reihenfolge ziehen, oben = Anfang. Mit Skala (z. B. Höhe). */
function glOrdnen({titel,auftrag,karten,oben="oben",unten="unten",punkte=10,art="Ordnen"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten;if(!d.ord){let m;do m=glMisch(karten.map((_,i)=>i));while(m.every((x,i)=>x===i));d.ord=m}
  const ok=()=>d.ord.every((x,i)=>x===i);
  const zeichne=()=>{const fertig=ctx.geloest;
    el.innerHTML=glFeld(`<div class="gl-ordnen"><div class="gl-skala"><b>${esc(oben)}</b><i></i><b>${esc(unten)}</b></div><ol class="gl-oliste">${(fertig?karten.map((_,i)=>i):d.ord).map((k,pos)=>`<li class="gl-ok${fertig?" fest":""}" data-k="${k}" data-pos="${pos}">${karten[k].bild?glBild(karten[k].bild,40):""}<span>${karten[k].t}</span>${fertig?`<em>${esc(karten[k].wert||"")}</em>`:`<span class="gl-griff" aria-hidden="true"></span>`}</li>`).join("")}</ol>${fertig?"":`<button type="button" class="btn gl-pruef">Fertig?<br>Prüfen</button>`}</div><div class="gl-mld"></div>`);
    if(fertig)return;
    glZieh(el.querySelector(".gl-feld"),{karten:".gl-ok",ziele:".gl-ok",drop:(a,b)=>{if(a===b)return;const i=+a.dataset.pos,j=+b.dataset.pos;const [x]=d.ord.splice(i,1);d.ord.splice(j,0,x);ctx.speichern();zeichne()}});
    el.querySelector(".gl-pruef").onclick=()=>{if(ok()){ctx.geschafft(punkte);zeichne();glSag(el,true,"Die Reihenfolge stimmt.")}
      else{const falsch=d.ord.map((x,i)=>x!==i?i:-1).filter(i=>i>=0);falsch.forEach(i=>glWackel(el.querySelectorAll(".gl-ok")[i]));glSag(el,false,`${falsch.length} Karten liegen noch falsch.`);ctx.fehler()}}};
  zeichne();ctx.pruefer=()=>{if(ctx.geloest)return true;if(ok()){ctx.geschafft(punkte);return true}glSag(el,false,"Tauscht die Karten, bis die Reihenfolge stimmt.");return false};
  ctx.loesung=()=>{d.ord=karten.map((_,i)=>i);zeichne()}}}}

/* 11 · Paare verbinden: links antippen, dann rechts (oder ziehen). Richtige Paare bekommen dieselbe Farbe. */
function glPaare({titel,auftrag="Tippe links eine Karte an, dann die passende rechts.",paare,punkte=10,art="Verbinden"}){const _cfg=arguments[0];return{_cfg,titel,art,punkte,auftrag,zeige(el,ctx){
  const d=ctx.daten;d.ok=d.ok||[];if(!d.rechts)d.rechts=glMisch(paare.map((_,i)=>i));
  const F=["#2fb36a","#4a8fe6","#ff8a3d","#a98bff","#e8668a","#ffb020"];
  const zeichne=()=>{const alle=ctx.geloest?paare.map((_,i)=>i):d.ok;
    el.innerHTML=glFeld(`<div class="gl-paare"><div class="gl-pl">${paare.map(([l,,bl],i)=>`<div class="gl-p gl-pa${alle.includes(i)?" fest":""}" data-i="${i}" style="${alle.includes(i)?`--f:${F[alle.indexOf(i)%6]}`:""}">${bl?glBild(bl,40):""}<span>${l}</span></div>`).join("")}</div>
      <div class="gl-pr">${d.rechts.map(i=>{const [,r,,br]=paare[i];return`<div class="gl-p gl-pb${alle.includes(i)?" fest":""}" data-i="${i}" style="${alle.includes(i)?`--f:${F[alle.indexOf(i)%6]}`:""}">${br?glBild(br,40):""}<span>${r}</span></div>`}).join("")}</div></div><div class="gl-mld"></div>`);
    if(ctx.geloest)return;
    glZieh(el.querySelector(".gl-feld"),{karten:".gl-pa:not(.fest)",ziele:".gl-pb:not(.fest)",drop:(a,b)=>{
      if(a.dataset.i===b.dataset.i){d.ok.push(+a.dataset.i);ctx.speichern();zeichne();glSag(el,true,glPick(GL_JA));if(d.ok.length>=paare.length)ctx.geschafft(punkte)}
      else{glWackel(a);glWackel(b);glSag(el,false,"Das passt nicht zusammen.");ctx.fehler()}}})};
  zeichne();ctx.pruefer=()=>{if(d.ok.length>=paare.length)return true;glSag(el,false,"Verbinde zuerst alle Paare.");return false};
  ctx.loesung=()=>{d.ok=paare.map((_,i)=>i);zeichne()}}}}
