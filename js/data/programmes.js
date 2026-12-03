// Alle Titel sind frei erfunden.
export const GENRES = {
  action:    { name: 'Action',        color: '#e0533c' },
  komoedie:  { name: 'Komödie',       color: '#f2c14e' },
  drama:     { name: 'Drama',         color: '#8d7bd6' },
  krimi:     { name: 'Krimi',         color: '#5c7a99' },
  horror:    { name: 'Horror',        color: '#7a1f2b' },
  scifi:     { name: 'Science-Fiction', color: '#3fb6c9' },
  western:   { name: 'Western',       color: '#c27a3a' },
  liebe:     { name: 'Liebesfilm',    color: '#e57fa8' },
  trick:     { name: 'Zeichentrick',  color: '#7ccf5b' },
  doku:      { name: 'Dokumentation', color: '#6aa36f' },
  abenteuer: { name: 'Abenteuer',     color: '#d99a2b' },
  erotik:    { name: 'Erotik',        color: '#b0306a' },
  show:      { name: 'Show',          color: '#4b8be0' },
};

export const FILM_TITLES = {
  action: ['Stahlfaust', 'Explosionsgefahr!', 'Kommando Kreissäge', 'Der letzte Bulldozer', 'Nachtbrand', 'Turbo-Rache',
    'Blei und Bananen', 'Rotes Signal', 'Operation Gewitterhai', 'Vollgas bis Wladiwostok', 'Hart wie Beton', 'Doppelter Einsatz',
    'Die Faust von Fulda', 'Kesseltreiben', 'Tanklaster 9', 'Brennende Brücken'],
  komoedie: ['Opa hat den Bus geklaut', 'Ein Dackel für zwei', 'Hilfe, die Schwiegermutter kommt!', 'Die Klempner von Kassel',
    'Chaos im Kurhotel', 'Der Spargelkönig', 'Alarm im Schrebergarten', 'Mein Chef, der Pudel', 'Toupet-Alarm', 'Bratwurst International',
    'Ferien auf dem Wasserbett', 'Die Gummistiefel-Gang', 'Der Schnarcher von Schwerin', 'Drei Onkel und ein Wohnwagen', 'Kuckuck im Kühlschrank', 'Die Steuerprüfer kommen'],
  drama: ['Regen über Altenbrück', 'Das Schweigen der Fabrik', 'Briefe an Marlene', 'Die Erbin von Gut Rabenstein',
    'Graue Wolken, goldenes Herz', 'Ein Sommer am Kanal', 'Die Kinder vom Hafenbecken', 'Stille Nacht im Stellwerk', 'Der Uhrmacher',
    'Zeit der Möwen', 'Das letzte Klassenfoto', 'Sand im Getriebe', 'Die Schwestern vom Kohlenpott', 'Abschied in Lindenau'],
  krimi: ['Mord im Kühlhaus', 'Der Fall Brandauer', 'Kommissar Kuhlmann ermittelt', 'Tod auf der Rolltreppe', 'Die Spur führt nach Bad Salzig',
    'Das Schließfach', 'Nebel über dem Moor', 'Der Hehler', 'Blaulicht über Kesselburg', 'Gift im Gulasch', 'Inspektor Lümmel und die Juwelen',
    'Schatten am Fenster', 'Das dreizehnte Alibi', 'Der Schrebergarten-Mörder'],
  horror: ['Die Nacht der Gartenzwerge', 'Das Ding aus dem Abfluss', 'Kellerkind', 'Blutmond über dem Baggersee', 'Die Untoten vom Baggerloch',
    'Es klopft dreimal', 'Der Fluch der Kuckucksuhr', 'Spinnen im Spülkasten', 'Das Haus am Friedhofsweg', 'Vampire auf Kur',
    'Mitternachtsschrei', 'Die Puppe im Schrank', 'Der Hausmeister aus der Hölle'],
  scifi: ['Planet der Pantoffeln', 'Raumschiff Kartoffel', 'Invasion vom Mars-Mond', 'Galaxis 2099', 'Die Roboter von Rüsselbach',
    'Zeitreise ins Jahr 3000', 'Sternenstaub', 'Angriff der Laser-Ziegen', 'Kolonie Omega', 'Der künstliche Mensch', 'Gefangen im Orbit',
    'Signal aus dem All', 'Die Mondfabrik'],
  western: ['Staub über Dry Creek', 'Der Sheriff von Rattlesnake Hill', 'Zwölf Kugeln für Jack', 'Rio Pecoso', 'Ritt in den Abend',
    'Die Postkutsche nach Tumbleweed', 'Revolver-Ralph', 'Goldrausch am Bitter River', 'Ein Colt namens Clementine', 'Lasso und Liebe',
    'Der lange Treck', 'Der Mann ohne Sporen'],
  liebe: ['Küsse in Kapstadt', 'Herzflimmern am Gardasee', 'Ein Kuss zu viel', 'Liebe in Zeiten der Diät', 'Die Rose vom Rheinufer',
    'Verliebt in den Briefträger', 'Sommerküsse', 'Mein Herz gehört der Nordsee', 'Tango im Treppenhaus', 'Zwei Herzen, ein Tandem',
    'Rendezvous am Fluss', 'Liebe auf den zweiten Blick'],
  trick: ['Die Abenteuer von Kasimir Krake', 'Plüschbär Bruno', 'Die Schnecke Schnellfuß', 'Fridolin, der fliegende Fisch',
    'Die Waldwichtel', 'Kapitän Kuddel', 'Die Monster unterm Bett', 'Pinguin-Party', 'Tim Taschenlampe', 'Das Zauberlöffel-Abenteuer',
    'Der kleine Drache Zischel', 'Hoppel und Poppel'],
  doku: ['Das Geheimleben der Regenwürmer', 'Abenteuer Autobahn', 'Wunderwelt Wattenmeer', 'Die Ameisenstadt', 'Faszination Mähdrescher',
    'Gletscher in Gefahr', 'Die Geschichte des Kugelschreibers', 'Wildes Bergland', 'Unter dem Eis', 'Brücken der Welt', 'Leben im Kanal',
    'Die Welt der Leuchttürme'],
  abenteuer: ['Der Schatz der Sargasso-See', 'Expedition Feuerberg', 'Piraten der Nordsee', 'Das Amulett des Sonnenkönigs', 'Dschungelfieber',
    'Die Insel der tausend Affen', 'Gefangen im Eisgebirge', 'Der Tempel der Eule', 'Kapitän Blauhut', 'Durch die Wüste mit dem Dreirad',
    'Im Ballon über die Savanne', 'Die verlorene Stadt'],
  erotik: ['Heiße Nächte in Hafenstadt', 'Sauna-Geflüster', 'Die Lust am Lattenrost', 'Heißer Sommer in Seebrück', 'Bettgeflüster im Bergland',
    'Nackte Tatsachen im Nachtzug', 'Die wilden Wasserbetten', 'Matratzen-Mambo', 'Pikante Nächte', 'Sünde im Sonnenstudio',
    'Das Hotel der heißen Herzen', 'Champagner und Kerzenschein'],
};

// [Titel, Genre, Episoden]
export const SERIES = [
  ['Hafenklinik Sankt Möwe', 'drama', 12], ['Die Grünbachs', 'komoedie', 10], ['Revier Niederfeld', 'krimi', 8],
  ['Sternenkreuzer Adler', 'scifi', 10], ['Die Tierärztin vom Schwarzwaldhof', 'liebe', 8], ['Lindenhof 7', 'drama', 14],
  ['Kommissar Krümel', 'krimi', 9], ['Die Bergretter vom Kahlkopf', 'abenteuer', 8], ['Hotel Ozeanblick', 'liebe', 12],
  ['Familie Bratfisch', 'komoedie', 12], ['Gauner in Gummistiefeln', 'action', 8], ['Die Zeitdetektive', 'scifi', 8],
  ['Sheriff Sammy', 'western', 10], ['Herzklopfen im Hafen', 'liebe', 10], ['Doktor Dachs', 'trick', 13], ['Der Spuk von Burg Wackelstein', 'horror', 6],
  ['Die Wunder der Tiefsee', 'doku', 6], ['Kapitän Kuddels Crew', 'trick', 12], ['Nachtschicht Revier 4', 'krimi', 10], ['Die Pommesbude', 'komoedie', 9],
];

// Studio-Eigenproduktionen
export const SHOW_TYPES = [
  { id: 'quiz', name: 'Quizshow', genre: 'show', base: 52 },
  { id: 'talk', name: 'Talkshow', genre: 'show', base: 45 },
  { id: 'spiel', name: 'Spielshow', genre: 'show', base: 55 },
  { id: 'musik', name: 'Musikshow', genre: 'show', base: 50 },
  { id: 'koch', name: 'Kochshow', genre: 'show', base: 42 },
  { id: 'comedy', name: 'Comedy-Show', genre: 'komoedie', base: 54 },
  { id: 'dokusoap', name: 'Doku-Soap', genre: 'doku', base: 48 },
  { id: 'krimi', name: 'TV-Krimi', genre: 'krimi', base: 50 },
];
export const SHOW_TITLES = {
  quiz: ['Wer weiß es besser?', 'Die Millionen-Frage am Mittwoch', 'Raten bis der Arzt kommt', 'Kopf oder Zahl', 'Das große Grübeln'],
  talk: ['Ehrlich gesagt', 'Auf dem roten Sofa', 'Klartext um Acht', 'Plauderstunde', 'Nachgefragt!'],
  spiel: ['Hau den Lukas', 'Alles oder Eimer', 'Rutsch & Raus', 'Die Superwette', 'Glück im Topf'],
  musik: ['Hitparade der Herzen', 'Schlager-Express', 'Tanzlokal Paradies', 'Rock im Turm', 'Lieder am Lagerfeuer'],
  koch: ['Pfanne frei!', 'Topfgucker', 'Der Herd ist heiß', 'Kochduell im Turm'],
  comedy: ['Lach dich schlapp', 'Witzig, witzig!', 'Die Kalauer-Kiste', 'Spaß beiseite'],
  dokusoap: ['Mein Garten, mein Stolz', 'Familie im Umzugsstress', 'Die Auswanderer von Seebrück', 'Hilfe, mein Hund regiert!'],
  krimi: ['Tod im Turm', 'Der Sendermord', 'Spurensuche Kesselburg', 'Schuss beim Wetterbericht'],
};
export const STARS = [
  { name: 'Rudi Rasant', fame: 60, fee: 60000 }, { name: 'Gitte Glamour', fame: 75, fee: 120000 },
  { name: 'Hansi Hupe', fame: 45, fee: 30000 }, { name: 'Dr. Ella Eloquent', fame: 70, fee: 100000 },
  { name: 'Bodo Bolzen', fame: 55, fee: 50000 }, { name: 'Conny Charme', fame: 85, fee: 200000 },
  { name: 'Klaus Kalauer', fame: 65, fee: 80000 }, { name: 'Mona Moderato', fame: 92, fee: 320000 },
  { name: 'Ein Praktikant', fame: 10, fee: 2000 },
];
