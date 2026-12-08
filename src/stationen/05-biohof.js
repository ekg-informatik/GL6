/* GL6 · Landwirtschaft 05 · Ein Biohof (Pilot ab 14.12.2026). Grundlage: Blatt GL6-landwirtschaft-05, aber ohne Buch lösbar. */
{
/* Suchbild: Bauernhof. Drei Dinge passen nicht zu einem Biohof. */
const g=(bild,id,x,y,s=1)=>`<g data-s="${id}" transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="0" width="64" height="64" fill="transparent"/>${GLB[bild]}<circle class="ring" cx="32" cy="34" r="38"/></g>`;
const HOF=`<svg viewBox="-130 0 900 400" preserveAspectRatio="xMidYMid meet" aria-label="Bauernhof">
  <rect x="-130" width="900" height="400" fill="#dff1ff"/><circle cx="560" cy="60" r="34" fill="#ffd23f" stroke="#1f2340" stroke-width="3"/>
  <path d="M-130 190 Q160 150 320 180 T770 170 V400 H-130Z" fill="#9ad16b" stroke="#1f2340" stroke-width="3"/>
  <path d="M330 250 L770 230 V400 H300Z" fill="#a8663a" stroke="#1f2340" stroke-width="3"/>
  ${[0,1,2,3,4,5].map(i=>`<path d="M${350+i*48} 250 L${330+i*58} 400" stroke="#7a4524" stroke-width="3"/>`).join("")}
  <path d="M20 200 H300 M20 214 H300" stroke="#a8663a" stroke-width="4"/>${[30,90,150,210,270].map(x=>`<path d="M${x} 190 V226" stroke="#a8663a" stroke-width="5" stroke-linecap="round"/>`).join("")}
  ${g("stall","stall",30,40,2.1)}
  ${g("kuh","kuh",190,150,1.6)}
  ${g("huhn","huhn",40,250,1.2)}
  ${g("mist","mist",150,290,1.4)}
  ${g("klee","klee",270,300,1.1)}
  ${g("kaefig","kaefig",420,90,1.5)}
  ${g("duenger","duenger",540,170,1.2)}
  ${g("spritze","spritze",400,270,1.9)}
</svg>`;
const plan=(...b)=>`<span class="gl-plan">${b.map((x,i)=>`<span><small>Jahr ${i+1}</small>${glBild(x,34)}</span>`).join("")}</span>`;

station({
  id:"biohof",nr:5,ico:"🌱",titel:"Ein Biohof",kapitel:"land",
  kurz:"Kreislauf, Fruchtwechsel und Tiere mit viel Platz",
  klp:"IF Wirtschaft/Raum: Landwirtschaftliche Produktion – ökologische und konventionelle Landwirtschaft vergleichen",
  schritte:[
    glMerke({titel:"Vier Wörter vom Biohof",karten:[
      {bild:"siegel",wort:"Biohof",satz:"Ein Hof ohne Kunstdünger und ohne Gift auf dem Feld."},
      {bild:"kreislauf",wort:"Kreislauf",satz:"Die Tiere fressen vom Feld. Ihr Mist düngt das Feld."},
      {bild:"klee",wort:"Fruchtwechsel",satz:"Auf einem Feld wächst jedes Jahr etwas anderes."},
      {bild:"weide",wort:"Artgerecht",satz:"Die Tiere haben viel Platz, auch draußen."}]}),

    glKette({titel:"Der Kreislauf auf dem Biohof",auftrag:"Bau den Kreislauf. Ein Wort gehört nicht dazu.",kreis:true,rueck:"Der Mist düngt das Feld.",
      glieder:[{t:"Feld",bild:"feld"},{t:"Futter",bild:"futter"},{t:"Tiere",bild:"kuh"},{t:"Mist",bild:"mist"}],extra:[{t:"Kunstdünger",bild:"duenger"}]}),

    glSortieren({titel:"Bio oder nicht?",auftrag:"Passt das zu einem Biohof? Zieh die Karte in den richtigen Korb.",
      koerbe:[{name:"passt zum Biohof",bild:"siegel",farbe:"#2fb36a"},{name:"passt nicht",bild:"duenger",farbe:"#e8463c"}],
      karten:[
        {t:"Die Hühner laufen draußen herum.",k:0,bild:"huhn"},
        {t:"Der Bauer streut Kunstdünger.",k:1,bild:"duenger",warum:"Kunstdünger ist auf dem Biohof verboten."},
        {t:"Der Mist kommt aufs Feld.",k:0,bild:"mist"},
        {t:"Jedes Jahr wächst auf dem Feld dasselbe.",k:1,bild:"feld",warum:"Auf dem Biohof gibt es Fruchtwechsel."},
        {t:"10 000 Hühner in einem engen Stall.",k:1,bild:"kaefig",warum:"Bio-Tiere brauchen viel Platz."},
        {t:"Die Kühe stehen im Sommer auf der Weide.",k:0,bild:"kuh"},
        {t:"Gift gegen Unkraut wird gespritzt.",k:1,bild:"gift",warum:"Gift auf dem Feld ist auf dem Biohof verboten."},
        {t:"Das Unkraut wird mit der Maschine gezupft.",k:0,bild:"traktor"}]}),

    glSuchbild({titel:"Suchbild: Was passt nicht?",auftrag:"Drei Dinge passen nicht auf einen Biohof. Tippe sie an.",szene:HOF,
      ziele:["kaefig","duenger","spritze"],namen:{kaefig:"Enger Käfig",duenger:"Kunstdünger",spritze:"Gift-Spritze",stall:"Der Stall",kuh:"Die Kuh",huhn:"Das Huhn",mist:"Der Mist",klee:"Der Klee"}}),

    glLuecken({titel:"Was macht den Biohof aus?",bild:"siegel",
      saetze:["Der Biohof düngt mit [Mist].","Die Tiere fressen [Futter] vom eigenen Feld.","Auf dem Feld wächst jedes [Jahr] etwas anderes."],extra:["Kunstdünger"]}),

    glFaelle({titel:"Welcher Plan ist Fruchtwechsel?",auftrag:"Schau dir die Pläne für ein Feld an. Welcher Plan ist Fruchtwechsel?",faelle:[
      {bild:"klee",frage:"Bauer Brohm plant drei Jahre. Welcher Plan ist Fruchtwechsel?",optionen:[plan("weizen","weizen","weizen"),plan("kartoffel","weizen","klee"),plan("mais","mais","mais")],richtig:1,warum:"Jedes Jahr wächst etwas anderes. Das ist Fruchtwechsel."},
      {bild:"ruebe",frage:"Frau Lange will Fruchtwechsel. Welcher Plan passt?",optionen:[plan("ruebe","ruebe","ruebe"),plan("kartoffel","kartoffel","weizen"),plan("ruebe","weizen","klee")],richtig:2,warum:"Rübe, Weizen, Klee: kein Jahr wie das davor."},
      {bild:"feld",frage:"Warum macht der Biohof Fruchtwechsel?",optionen:["Dann bleibt der Boden gesund.","Dann wird das Feld größer.","Dann braucht man keine Tiere."],richtig:0,warum:"Jede Pflanze braucht andere Stoffe. So bleibt der Boden gesund."}]}),

    glPaare({titel:"Was gehört zusammen?",paare:[
      ["Mist","düngt das Feld","mist"],["Fruchtwechsel","jedes Jahr etwas anderes","klee"],["Artgerecht","viel Platz für die Tiere","weide"],["Kunstdünger","auf dem Biohof verboten","duenger"]]}),

    glFaelle({titel:"Zwei Fälle mit Zahlen",faelle:[
      {bilder:["personen","geld"],frage:"Ein Biohof zahlt pro Feld 151 € für Arbeiter. Ein normaler Hof nur 72 €. Warum?",optionen:["Auf Biohöfen gibt es keine Tiere.","Biohöfe brauchen mehr Arbeiter.","Biohöfe haben mehr Maschinen."],richtig:1,warum:"Ohne Gift muss mehr von Hand gemacht werden. Das braucht mehr Arbeiter."},
      {bilder:["milch","geld"],frage:"Für 1 Liter Bio-Milch bekommt der Bauer 43 Cent. Für normale Milch 30 Cent. Warum?",optionen:["Bio macht mehr Arbeit. Darum ist sie teurer.","Bio-Kühe geben mehr Milch.","Bio-Milch hält länger frisch."],richtig:0,warum:"Mehr Arbeit und mehr Platz kosten mehr Geld."},
      {bilder:["ei","huhn"],frage:"Ein Bio-Huhn hat draußen 4 Quadratmeter Platz. Was bedeutet das?",optionen:["Das Huhn hat viel Platz zum Laufen.","Das Huhn darf nie raus.","Das Huhn lebt im Käfig."],richtig:0,warum:"4 Quadratmeter sind so groß wie ein kleines Kinderzimmer-Bett mal zwei."}]}),

    glSortieren({titel:"Wer sagt das?",auftrag:"Wer sagt das? Zieh die Karte zum richtigen Bauern.",
      koerbe:[{name:"Bio-Bäuerin",bild:"siegel",farbe:"#2fb36a"},{name:"Normaler Bauer",bild:"traktor",farbe:"#4a8fe6"}],
      karten:[
        {t:"„Ich dünge mit dem Mist von meinen Kühen.“",k:0},
        {t:"„Kunstdünger macht meine Felder schnell fruchtbar.“",k:1},
        {t:"„Gegen Unkraut spritze ich ein Mittel.“",k:1},
        {t:"„Meine Hühner laufen jeden Tag draußen.“",k:0},
        {t:"„Ich ernte mehr, aber mein Boden wird müde.“",k:1},
        {t:"„Meine Milch ist teurer, weil sie mehr Arbeit macht.“",k:0}]}),

    glKette({titel:"Der Weg der Bio-Milch",auftrag:"Wie kommt die Milch zu dir? Leg die Kette.",fest:[0],
      glieder:[{t:"Kuh auf der Weide",bild:"kuh"},{t:"Melken im Stall",bild:"stall"},{t:"Milch in Flaschen",bild:"milch"},{t:"Supermarkt",bild:"supermarkt"},{t:"Dein Frühstück",bild:"haus"}]}),

    glStimmt({titel:"Blitzrunde",aussagen:[
      ["Auf einem Biohof gibt es keinen Kunstdünger.",true,"Richtig. Gedüngt wird mit Mist.","duenger"],
      ["Bio-Kühe dürfen nie nach draußen.",false,"Falsch. Bio-Tiere haben viel Platz, auch draußen.","kuh"],
      ["Fruchtwechsel heißt: jedes Jahr dieselbe Pflanze.",false,"Falsch. Jedes Jahr wächst etwas anderes.","klee"],
      ["Bio-Lebensmittel sind meistens teurer.",true,"Richtig. Bio macht mehr Arbeit.","geld"],
      ["Der Mist der Tiere düngt das Feld.",true,"Richtig. So schließt sich der Kreislauf.","mist"],
      ["Auf dem Biohof wird Gift gegen Unkraut gespritzt.",false,"Falsch. Das Unkraut wird mit der Maschine oder von Hand entfernt.","gift"]]}),

    glSalat({titel:"Wörter-Rätsel",woerter:[["MIST","Damit düngt der Biohof.","mist"],["WEIDE","Hier stehen die Kühe im Sommer.","weide"],["FUTTER","Das fressen die Tiere.","futter"],["SIEGEL","Daran erkennst du Bio-Essen im Laden.","siegel"]]}),

    /* Profi-Teile */
    glFaelle({titel:"Profi: Was macht die Bio-Bäuerin?",art:"Profi",faelle:[
      {bild:"pflanze",frage:"Käfer fressen den Kohl auf dem Biohof. Was macht die Bäuerin?",optionen:["Sie spritzt Gift auf den Kohl.","Sie holt Tiere, die Käfer fressen, zum Beispiel Vögel.","Sie lässt den Kohl einfach liegen."],richtig:1,warum:"Vögel und Marienkäfer fressen Schädlinge. Das ist erlaubt."},
      {bild:"feld",frage:"Ein Feld bringt jedes Jahr weniger Weizen. Was hilft auf dem Biohof?",optionen:["Mehr Kunstdünger streuen.","Ein Jahr Klee anbauen, dann wieder Weizen.","Das Feld zubetonieren."],richtig:1,warum:"Klee macht den Boden wieder fruchtbar. Das ist Fruchtwechsel."},
      {bild:"supermarkt",frage:"Bio-Brot kostet 4 €, normales Brot 2 €. Familie Yilmaz kauft trotzdem Bio. Warum vielleicht?",optionen:["Weil Bio immer größer ist.","Weil sie Tiere und Boden schützen wollen.","Weil normales Brot verboten ist."],richtig:1,warum:"Viele kaufen Bio, um Tiere und Natur zu schützen."}]}),

    glOrdnen({titel:"Profi: Wo ist mehr Platz?",art:"Profi",auftrag:"Ordne die Ställe: oben am meisten Platz pro Huhn.",oben:"viel Platz",unten:"wenig Platz",karten:[
      {t:"Bio-Huhn mit Auslauf",bild:"weide",wert:"4 m² draußen"},
      {t:"Freiland-Huhn",bild:"huhn",wert:"auch draußen"},
      {t:"Huhn im Bodenstall",bild:"stall",wert:"nur drinnen"},
      {t:"Huhn im engen Käfig",bild:"kaefig",wert:"sehr eng"}]}),
  ]});
}
