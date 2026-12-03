# Kanalchaos – Das Fernsehsender-Spiel

Ein Retro-Managementspiel für den Browser: Du leitest einen kleinen Fernsehsender in einem Hochhaus, das du dir mit zwei computergesteuerten Konkurrenten teilst. Du kaufst Filme, verkaufst Werbezeit, stellst Nachrichten zusammen, baust Sendemasten und hältst deinen Chef bei Laune.

Kanalchaos läuft komplett im Browser: kein Server, keine Installation, kein Build-Schritt.

## Spielen

**Lokal:** Wegen der JavaScript-Module muss das Spiel über einen kleinen Webserver laufen. Ein Doppelklick auf `index.html` reicht nicht.

```bash
cd kanalchaos
python3 -m http.server 8000
# dann im Browser: http://localhost:8000
```

**Online über GitHub Pages:** siehe unten.

## Auf GitHub veröffentlichen (GitHub Pages)

1. Lege auf GitHub ein neues, **öffentliches** Repository an, z. B. `kanalchaos`.
2. Lade den Inhalt dieses Ordners hoch. Dafür gibt es zwei Wege:
   - **Im Browser:** im Repository auf *Add file → Upload files* klicken, alle Dateien und Ordner hineinziehen (`index.html`, `css/`, `js/`, `fonts/`, `.nojekyll`, `README.md`) und auf *Commit changes* klicken.
   - **Per Git:**
     ```bash
     git init
     git add .
     git commit -m "Kanalchaos"
     git branch -M main
     git remote add origin https://github.com/DEIN-NAME/kanalchaos.git
     git push -u origin main
     ```
3. Im Repository unter **Settings → Pages** bei *Source* „Deploy from a branch“ wählen, dann Branch `main` und Ordner `/ (root)` einstellen und speichern.
4. Nach ein bis zwei Minuten läuft das Spiel unter `https://DEIN-NAME.github.io/kanalchaos/`.

Die leere Datei `.nojekyll` sorgt dafür, dass GitHub die Dateien unverändert ausliefert.

## Spielumfang

- **Hochhaus mit 8 Etagen:** Deine Figur läuft durchs Haus, der Fahrstuhl fährt alle Personen (auch die Konkurrenz und das Hauspersonal) und hat begrenzten Platz. Auch in den Räumen läuft die Zeit weiter. In den Einstellungen lässt sich das abschalten.
- **Filmhändler:** über 150 erfundene Filme in 12 Genres sowie 20 Serien, mit Zuschauerreiz, Kritiken und Aktualität. Gekauftes landet im **Koffer** und muss ins **Archiv** gebracht werden.
- **Werbeagentur:** Verträge mit Mindest-Zuschauerzahlen, Fristen und Strafen, manche nur zur Primetime.
- **Programmplaner:** Sendezeit von 16 bis 1 Uhr, sieben Tage im Voraus planbar. Werbeblöcke oder Trailer am Ende jeder Stunde. Dazu eine Zuschauerprognose und Autoplan.
- **Quotenmodell:** Uhrzeit, Genre, Wochentag, Aktualität, Image, Nachrichtenqualität, Genre-Trends, Stammpublikum bei Serien und die Konkurrenz zur selben Stunde.
- **Nachrichten:** 6 Agenturen mit 4 Abo-Stufen, laufend neue Meldungen, die veralten. Drei Meldungen bilden die Sendung.
- **Auktionshaus:** Kassenschlager mit Bietgefechten gegen die KI.
- **Produktionsstudio:** eigene Shows mit Format, Budget und Star.
- **Sendetechnik:** Landkarte mit 14 Städten. Sendemasten bauen und verkaufen, Reichweite vergleichen.
- **Bank:** Kredite, Zinsen, Dispo. Wer drei Nächte tief im Minus steht, ist bankrott.
- **Der Chef:** Laune, Vorladungen, wechselnde Aufträge mit Prämie. Sinkt die Laune auf null, bist du gefeuert.
- **Agentur Schattenmann:** Sabotage gegen die Konkurrenz (Gerüchte, Archiv-Chaos, Störsender), mit Risiko, erwischt zu werden. Die KI sabotiert auch.
- **Kantine:** Tratsch über die Konkurrenz. **Marktforschung:** Quoten, Marktanteile, Finanzen und Rangliste als Diagramme.
- **Tagesbericht** jede Nacht mit Quoten-Diagramm und Bilanz.
- **Zwei KI-Sender** mit eigenem Stil (quotenhungrig, sparsam, risikofreudig). Sie laufen sichtbar durchs Haus und handeln in den Räumen.
- **Kampagne** „Das Erbe von Tante Thea“ mit 8 Missionen und eingebautem Tutorial.
- **Freies Spiel** mit Name, Sender, Farbe, Schwierigkeit, Spieldauer, Startkapital und Startstadt.
- **Speichern** in 3 Plätzen plus Autosave jede Nacht (im Browser, `localStorage`).
- Selbst erzeugte Geräusche und optionale Musik, ohne fremde Audiodateien.

**Tastatur:** `Esc` verlässt einen Raum bzw. öffnet das Menü, `Leertaste` pausiert, `1`–`3` stellen das Tempo ein.

## Rechtliches

- Kanalchaos ist ein eigenständiges Fan-Projekt im Stil der Fernsehsender-Managementspiele der frühen 90er-Jahre. Es ist **nicht** mit den Rechteinhabern anderer Spiele verbunden.
- Alle Grafiken werden im Programmcode gezeichnet (Pixel-Art aus Rechtecken). Es gibt keine fremden Bilddateien.
- Alle Figuren, Sender, Firmen, Film- und Serientitel, Orte, Personen und Nachrichten sind frei erfunden. Fremde Spielnamen, Figuren oder Marken werden nicht verwendet.
- Die Geräusche entstehen synthetisch über die WebAudio-Schnittstelle des Browsers.
- Schriften: „VT323“ und „Press Start 2P“ unter der SIL Open Font License 1.1 (Lizenztexte im Ordner `fonts/`). Sie sind lokal eingebunden, damit beim Spielen keine Daten an Google übertragen werden.
- Spielmechaniken (Programmplanung, Werbeverträge, Quoten) sind als Ideen nicht urheberrechtlich geschützt. Konkrete Texte, Grafiken, Figuren und Namen wurden deshalb komplett neu erstellt.
- Für den eigenen Code ist noch keine Lizenz hinterlegt. Wer das Projekt teilen möchte, kann z. B. eine `LICENSE`-Datei mit der MIT-Lizenz ergänzen.

## Aufbau des Codes

```
index.html          Einstiegspunkt
css/style.css       Oberfläche
js/main.js          Spielschleife, Eingabe, Menüs, Tagesablauf
js/core/            Spiellogik ohne Darstellung
  state.js          neues Spiel, Programme, Werbeverträge, Landkarte
  sim.js            Zeit, Quoten, Werbeblöcke, Nachrichten, Tagesabschluss
  actions.js        alle Handlungen (kaufen, planen, bieten, …)
  world.js          Figuren, Laufwege, Fahrstuhl
  ai.js / planner.js  KI-Konkurrenz und Autoplan
  boss.js, extras.js, campaign.js, save.js
js/data/            erfundene Titel, Firmen, Orte, Nachrichten
js/gfx/             Pixel-Art: Gebäude, Figuren, Raumbilder
js/ui/              Räume, Planer, Karte, Statistik, Menüs, Sound
tools/simtest.mjs   Balance-Test ohne Browser: node tools/simtest.mjs 30
```
