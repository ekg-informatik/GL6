# GL 6 – Gesellschaftslehre Klasse 6 auf dem iPad

Stationen für GL in 6D und 6E (EKG Homberg). Nur Tippen und Ziehen, kein Stift, wenig Text.
Aufbau wie Informatik 5/7 (Design „Spielwelt“, Anmeldung mit Tier, Lehreransicht).

- Kinder: https://ekg-informatik.github.io/GL6/
- Lehrkraft: https://ekg-informatik.github.io/GL6/lehrer/
- Vorschau aller Stationen: …/GL6/#v

## Bauen
`python3 build.py` baut `index.html` und `lehrer/index.html` aus `src/`. Beides committen. Bei Änderungen an `sw.js` den Cache-Namen hochzählen.

- Spiel-Bausteine: `src/stationen/00-gl-spiele.js` (Merkkarten, Sortieren, Lücken, Kette/Kreislauf, Fälle, Blitzrunde, Buchstaben-Salat, Suchbild, Deutschland-Karte, Ordnen, Paare)
- Gezeichnete Bilder: `src/stationen/00-gl-bilder.js` (keine Emojis)
- Stationen: `src/stationen/NN-name.js`, Aussehen: `src/gl.css`

## Datenbank
Gleiche Supabase wie Info5/Info7, aber eigene Tabellen und Funktionen mit Vorsilbe `gl_` (siehe `supabase/`). Geteilt sind nur der Lehrkraft-Login und die Ferien.
