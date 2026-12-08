/* GL6 · Landwirtschaft 06 · Deutschland von Norden nach Süden (Pilot ab 14.12.2026). Grundlage: Blatt GL6-landwirtschaft-06, ohne Buch lösbar. */
station({
  id:"landschaften",nr:6,ico:"🗺️",titel:"Von Norden nach Süden",kapitel:"land",
  kurz:"Die vier Großlandschaften Deutschlands und was dort wächst",
  klp:"IF Raum: Großlandschaften Deutschlands unterscheiden; Zusammenhang von Naturraum und Landwirtschaft",
  schritte:[
    glMerke({titel:"Die vier Großlandschaften",auftrag:"Tippe auf jede Karte. Von Norden nach Süden.",karten:[
      {bild:"tiefland",wort:"Norddeutsches Tiefland",satz:"Ganz flach, von der Küste an. Höchstens 200 m hoch.",farbe:"#2fb36a"},
      {bild:"mittelgebirge",wort:"Mittelgebirgsland",satz:"Runde Berge mit viel Wald. Bis 1 500 m hoch.",farbe:"#1d6b42"},
      {bild:"alpenvorland",wort:"Alpenvorland",satz:"Sanfte Hügel und Seen, südlich der Donau.",farbe:"#9a9a2a"},
      {bild:"alpen",wort:"Alpen",satz:"Hohe, steile Berge mit Schnee. Fast 3 000 m hoch.",farbe:"#6b7280"}]}),

    glKette({titel:"Von Norden nach Süden",auftrag:"Leg die Landschaften in die richtige Reihenfolge: links Norden, rechts Süden.",fest:[0],
      glieder:[{t:"Meer",bild:"meer"},{t:"Tiefland",bild:"tiefland"},{t:"Mittelgebirge",bild:"mittelgebirge"},{t:"Alpenvorland",bild:"alpenvorland"},{t:"Alpen",bild:"alpen"}]}),

    glKarte({titel:"Finde die Landschaft",namen:false,runden:[
      {frage:"Tippe auf das Norddeutsche Tiefland.",ziel:"tief"},
      {frage:"Tippe auf die Alpen.",ziel:"alpen"},
      {frage:"Tippe auf das Mittelgebirgsland.",ziel:"mittel"},
      {frage:"Tippe auf das Alpenvorland. Tipp: Es liegt südlich der blauen Donau.",ziel:"vor"}]}),

    glKarte({titel:"Postkarten aus Deutschland",auftrag:"Lies die Postkarte. Wo wurde sie geschrieben? Tippe auf die Karte.",namen:true,runden:[
      {karte:"„Alles flach! Der Deich ist hier der höchste Berg.“",ziel:"tief",warum:"Flach wie ein Tisch: das Norddeutsche Tiefland."},
      {karte:"„Steile Felsen und Schnee – mitten im Juli!“",ziel:"alpen",warum:"Schnee im Sommer gibt es nur in den Alpen."},
      {karte:"„Runde Berge voller Wald, aber nirgends Schnee.“",ziel:"mittel",warum:"Runde Waldberge: das Mittelgebirgsland."},
      {karte:"„Sanfte Hügel, ein See, dahinter hohe Berge.“",ziel:"vor",warum:"Vor den Alpen liegt das Alpenvorland."}]}),

    glSortieren({titel:"Flach oder bergig?",auftrag:"Wie sieht es dort aus? Zieh die Karte in den richtigen Korb.",
      koerbe:[{name:"Tiefland",bild:"tiefland",farbe:"#2fb36a"},{name:"Mittelgebirge",bild:"mittelgebirge",farbe:"#1d6b42"},{name:"Alpen",bild:"alpen",farbe:"#6b7280"}],
      karten:[
        {t:"Hier ist alles flach.",k:0,bild:"meer"},
        {t:"Runde Berge, viel Wald.",k:1,bild:"wald"},
        {t:"Gipfel mit Schnee.",k:2,bild:"schnee"},
        {t:"Ein Deich schützt vor dem Meer.",k:0,bild:"meer"},
        {t:"Der höchste Berg ist 1 141 m hoch.",k:1,bild:"berg"},
        {t:"Fast 3 000 m hohe Berge.",k:2,bild:"berg"}]}),

    glOrdnen({titel:"Wie hoch ist es hier?",auftrag:"Ordne die Orte nach der Höhe: oben der höchste.",oben:"hoch",unten:"tief",karten:[
      {t:"Zugspitze in den Alpen",bild:"alpen",wert:"2 962 m"},
      {t:"Feldberg im Schwarzwald",bild:"mittelgebirge",wert:"1 493 m"},
      {t:"Brocken im Harz",bild:"wald",wert:"1 141 m"},
      {t:"München im Alpenvorland",bild:"alpenvorland",wert:"520 m"},
      {t:"Hamburg im Tiefland",bild:"tiefland",wert:"6 m"}]}),

    glFaelle({titel:"Und die Landwirtschaft?",faelle:[
      {bilder:["traktor","weizen"],frage:"Ein Bauer will riesige Weizenfelder mit großen Maschinen. Wo geht das am besten?",optionen:["In den Alpen","Im Norddeutschen Tiefland","Im Mittelgebirgsland"],richtig:1,warum:"Große Maschinen brauchen flache Felder. Das Tiefland ist flach."},
      {bilder:["kuh","alpen"],frage:"Auf vielen Wiesen in den Alpen weiden im Sommer Kühe. Warum wächst dort kein Weizen?",optionen:["Die Kühe fressen ihn weg.","Es regnet dort nie.","Es ist zu steil und zu kalt."],richtig:2,warum:"Auf steilen, kalten Hängen wächst nur Gras. Das fressen die Kühe."},
      {bilder:["wald","mittelgebirge"],frage:"Im Mittelgebirge gibt es viel Wald. Warum?",optionen:["Die Hänge sind steil, der Boden ist steinig.","Dort darf man nicht wohnen.","Wald wächst nur auf Bergen."],richtig:0,warum:"Auf steilen, steinigen Hängen ist Ackerbau schwer. Da bleibt Wald."}]}),

    glSortieren({titel:"Was wächst wo?",auftrag:"Wo passt das am besten? Zieh die Karte zur Landschaft.",
      koerbe:[{name:"Tiefland",bild:"tiefland",farbe:"#2fb36a"},{name:"Mittelgebirge",bild:"mittelgebirge",farbe:"#1d6b42"},{name:"Alpenvorland",bild:"alpenvorland",farbe:"#9a9a2a"},{name:"Alpen",bild:"alpen",farbe:"#6b7280"}],
      karten:[
        {t:"Große Weizenfelder",k:0,bild:"weizen",warum:"Weizen braucht flache, große Felder."},
        {t:"Zuckerrüben auf fruchtbarem Boden",k:0,bild:"ruebe",warum:"Zuckerrüben wachsen in den Börden am Rand des Tieflands."},
        {t:"Viel Wald und Holz",k:1,bild:"wald",warum:"Steile Hänge im Mittelgebirge sind voller Wald."},
        {t:"Hopfen und Milchkühe auf Hügeln",k:2,bild:"hopfen",warum:"Auf den sanften Hügeln im Alpenvorland gibt es Hopfen und viele Kühe."},
        {t:"Kühe auf der Alm im Sommer",k:3,bild:"kuh",warum:"Im Sommer kommen die Kühe hoch auf die Almen der Alpen."}]}),

    glPaare({titel:"Was gehört zusammen?",paare:[
      ["Tiefland","flach, Küste, Deiche","tiefland"],["Mittelgebirge","runde Berge, Wald","mittelgebirge"],["Alpenvorland","Hügel, Seen, südlich der Donau","alpenvorland"],["Alpen","Gipfel, Schnee, steil","alpen"]]}),

    glLuecken({titel:"Merk dir das",bild:"berg",
      saetze:["Im Norden ist Deutschland [flach].","In der Mitte liegen runde Berge mit viel [Wald].","Ganz im Süden liegen die [Alpen]."],extra:["Meer"]}),

    glStimmt({titel:"Blitzrunde",aussagen:[
      ["Die Alpen liegen ganz im Norden.",false,"Falsch. Die Alpen liegen ganz im Süden.","alpen"],
      ["Im Tiefland ist es flach.",true,"Richtig. Höchstens 200 m hoch.","tiefland"],
      ["Das Alpenvorland liegt südlich der Donau.",true,"Richtig. Die Donau ist die Grenze.","alpenvorland"],
      ["Im Mittelgebirge gibt es keinen Wald.",false,"Falsch. Dort gibt es sehr viel Wald.","wald"],
      ["Die Zugspitze ist fast 3 000 m hoch.",true,"Richtig. 2 962 m, der höchste Berg Deutschlands.","berg"],
      ["Weizenfelder gibt es vor allem in den Alpen.",false,"Falsch. Weizen wächst vor allem im flachen Tiefland.","weizen"]]}),

    glSalat({titel:"Buchstaben-Salat",woerter:[["ALPEN","Hohe Berge mit Schnee.","alpen"],["DONAU","Ein langer Fluss im Süden.","tal"],["TIEFLAND","Flach, ganz im Norden.","tiefland"],["WALD","Wächst im Mittelgebirge.","wald"]]}),

    /* Profi-Teile */
    glKarte({titel:"Profi: Wohin geht die Reise?",art:"Profi",namen:false,runden:[
      {frage:"Klasse 6E fährt an die Nordsee. Tippe auf die Landschaft, in der sie ankommt.",ziel:"tief"},
      {frage:"Familie Sommer fährt Ski auf über 2 000 m. Wo ist sie?",ziel:"alpen"},
      {frage:"Ben wandert im Harz durch den Wald. Wo ist er?",ziel:"mittel"},
      {frage:"Mia macht Urlaub am Chiemsee zwischen Donau und Alpen. Wo ist sie?",ziel:"vor"}]}),

    glFaelle({titel:"Profi: Denk mit",art:"Profi",faelle:[
      {bilder:["haus","tiefland"],frage:"Warum fahren in Norddeutschland so viele Menschen Fahrrad?",optionen:["Weil es dort verboten ist, Auto zu fahren.","Weil es flach ist und keine Berge gibt.","Weil es dort immer warm ist."],richtig:1,warum:"Ohne Berge ist Radfahren leicht."},
      {bilder:["schnee","alpen"],frage:"Warum liegt in den Alpen auch im Sommer Schnee?",optionen:["Weil es oben auf hohen Bergen sehr kalt ist.","Weil dort niemand wohnt.","Weil es dort jeden Tag schneit."],richtig:0,warum:"Je höher, desto kälter. Ganz oben bleibt der Schnee liegen."}]}),
  ]});
