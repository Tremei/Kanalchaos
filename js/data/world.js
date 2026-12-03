// Frei erfundene Firmen, Orte, Personen und Nachrichten.
export const COMPANIES = [
  ['Blitzblank', 'Allzweckreiniger'], ['Knusperkorn', 'Frühstücksflocken'], ['Sprudelquell', 'Mineralwasser'],
  ['Autohaus Bremsklotz', 'Gebrauchtwagen'], ['Gentleman', 'Schnurrbartwachs'], ['Bausparkasse Eigenheim Plus', 'Bausparvertrag'],
  ['Strahlemann', 'Zahnpasta'], ['Brauerei Hopfenglück', 'Pils'], ['Möbelhaus Sofawelt', 'Ledersofas'], ['Morgengold', 'Röstkaffee'],
  ['Reisebüro Sonnenschirm', 'Pauschalreisen'], ['Elektro-Blitz', 'Videorekorder'], ['Versicherung Sorgenfrei', 'Hausratversicherung'],
  ['Miezi-Mahl', 'Katzenfutter'], ['Bello-Best', 'Hundekuchen'], ['Zartbitter-Zauber', 'Schokolade'], ['Lockenpracht', 'Shampoo'],
  ['Sprinto', 'Turnschuhe'], ['Glückspilz-Lotterie', 'Rubbellose'], ['Fahrradwerk Speiche', 'Klappräder'], ['Flimmerkiste', 'Videothek'],
  ['Butterblume', 'Margarine'], ['Zitrozack', 'Zitronenlimo'], ['Kaufhaus Kuddelmuddel', 'Sommerschlussverkauf'],
  ['Pfiffikus', 'Lernkassetten'], ['Gummibärchenfabrik Wackel', 'Fruchtgummi'], ['Kraftprotz', 'Hantelset'], ['Ohrwurm', 'Walkman-Kopie'],
  ['Sauberwind', 'Staubsauger'], ['Bergquell Bank', 'Girokonto'], ['Tante Tilly', 'Tiefkühlpizza'], ['Nordlicht', 'Fischstäbchen'],
  ['Turbo-Tanke', 'Benzin'], ['Gartenzwerg & Co.', 'Rasenmäher'], ['Schlummerland', 'Matratzen'], ['Duftwolke', 'Parfüm'],
  ['Computerhaus Bit & Byte', 'Heimcomputer'], ['Weltenbummler', 'Wanderschuhe'], ['Puddingpalast', 'Vanillepudding'], ['Hustenstopp', 'Hustenbonbons'],
];

export const CITIES = [
  { name: 'Nordmund', x: 30, y: 6, pop: 2600 }, { name: 'Kesselburg', x: 21, y: 24, pop: 3400 },
  { name: 'Brückenfeld', x: 40, y: 18, pop: 2100 }, { name: 'Rabenstein', x: 14, y: 14, pop: 1500 },
  { name: 'Sonnhausen', x: 46, y: 31, pop: 2900 }, { name: 'Waldhagen', x: 30, y: 33, pop: 1200 },
  { name: 'Eisental', x: 51, y: 10, pop: 1100 }, { name: 'Weißenmoor', x: 10, y: 30, pop: 900 },
  { name: 'Kupferberg', x: 37, y: 27, pop: 1700 }, { name: 'Neu-Lindhorst', x: 23, y: 12, pop: 1300 },
  { name: 'Seebrück', x: 45, y: 5, pop: 1000 }, { name: 'Hohenkamm', x: 55, y: 23, pop: 800 },
  { name: 'Altenbrück', x: 16, y: 35, pop: 700 }, { name: 'Mühlbach', x: 33, y: 15, pop: 900 },
];

export const PEOPLE = ['Minister Hubertus Hackel', 'Bürgermeisterin Rita Rübsam', 'Professor Gernot Gscheit', 'Popsänger Ricky Rakete',
  'Tennisstar Bettina Blitz', 'Fabrikant Otto Ochsenknecht', 'Kanzlerkandidat Waldemar Wichtig', 'Schauspielerin Lola Lametta',
  'Fußballtrainer Kalle Krawall', 'Erfinderin Dr. Ida Idee', 'Graf Bodo von Bröselbach', 'Wetterfee Sunny Sonnemann'];
export const TEAMS = ['FC Kesselburg', 'Eintracht Nordmund', 'SV Sonnhausen', 'Rot-Weiß Brückenfeld', 'TuS Rabenstein', 'Blau-Gelb Kupferberg'];

export const NEWS_CATS = {
  politik:   { name: 'Politik',   cost: [0, 3000, 7000, 13000] },
  wirtschaft:{ name: 'Wirtschaft',cost: [0, 2500, 6000, 11000] },
  kultur:    { name: 'Kultur',    cost: [0, 2000, 4500, 9000] },
  sport:     { name: 'Sport',     cost: [0, 2500, 6000, 11000] },
  technik:   { name: 'Technik',   cost: [0, 2000, 4500, 9000] },
  klatsch:   { name: 'Klatsch',   cost: [0, 1500, 4000, 7500] },
};

// [Kategorie, Text, Wichtigkeit min, max]  Platzhalter: {stadt} {stadt2} {person} {team} {team2} {firma} {zahl} {tore}
export const NEWS_TEMPLATES = [
  ['politik', '{person} kündigt Steuerreform an – Bierdeckel soll reichen', 50, 85],
  ['politik', 'Regierungskrise: Koalition streitet über Parkuhren', 45, 80],
  ['politik', 'Gipfeltreffen in {stadt}: Einigung beim Abendessen', 40, 70],
  ['politik', 'Neue Umgehungsstraße für {stadt} beschlossen', 25, 50],
  ['politik', 'Landtag debattiert {zahl} Stunden über Gartenzwerg-Verordnung', 30, 60],
  ['politik', '{person} tritt überraschend zurück', 60, 95],
  ['politik', 'Wahlkampf in {stadt}: Kandidaten verteilen Kugelschreiber', 20, 45],
  ['politik', 'Staatsbesuch: Königspaar aus Übersee landet in {stadt}', 45, 80],
  ['politik', 'Rentenerhöhung um {zahl} Pfennig beschlossen', 40, 70],
  ['politik', 'Mauer aus Akten: Behörde in {stadt} versinkt im Papier', 25, 55],
  ['wirtschaft', '{firma} meldet Rekordgewinn', 35, 70],
  ['wirtschaft', 'Börse im Sturzflug – Anleger in {stadt} geschockt', 55, 90],
  ['wirtschaft', 'Neues Werk in {stadt} schafft {zahl}00 Arbeitsplätze', 40, 75],
  ['wirtschaft', 'Benzinpreis klettert auf Rekordhoch', 45, 80],
  ['wirtschaft', '{firma} kündigt Massenentlassungen an', 50, 85],
  ['wirtschaft', 'Kaffeepreis fällt – Hausfrauen jubeln', 25, 50],
  ['wirtschaft', 'Fusion! {firma} schluckt Konkurrenz', 40, 75],
  ['wirtschaft', 'Streik bei der Post: {zahl} Millionen Briefe liegen fest', 45, 80],
  ['wirtschaft', 'Handwerkskammer: Lehrlinge in {stadt} gesucht', 15, 40],
  ['kultur', 'Theater in {stadt} feiert umjubelte Premiere', 25, 55],
  ['kultur', 'Gestohlenes Gemälde in {stadt2} wieder aufgetaucht', 40, 75],
  ['kultur', '{person} veröffentlicht Memoiren', 30, 60],
  ['kultur', 'Filmfestspiele in {stadt}: Goldener Hamster vergeben', 45, 75],
  ['kultur', 'Museum in {stadt} zeigt Ausstellung über Knöpfe', 10, 35],
  ['kultur', 'Archäologen finden römische Badewanne unter {stadt}', 35, 70],
  ['kultur', 'Bestseller-Liste: Kochbuch auf Platz 1', 20, 45],
  ['kultur', 'Orchester von {stadt} geht auf Welttournee', 25, 55],
  ['sport', '{team} schlägt {team2} mit {tore}', 45, 80],
  ['sport', 'Pokal-Sensation: {team} fliegt raus!', 55, 90],
  ['sport', 'Tennis: {person} gewinnt in drei Sätzen', 40, 70],
  ['sport', 'Radrennen: Feld rollt durch {stadt}', 30, 60],
  ['sport', 'Trainerwechsel bei {team}', 45, 75],
  ['sport', 'Rekord! Marathon in {stadt} unter 2:10 Stunden', 40, 70],
  ['sport', 'Skispringen: Bruchlandung im Nebel', 25, 55],
  ['sport', '{team} vor dem Aufstieg', 35, 65],
  ['technik', 'Forscher aus {stadt} entwickeln sprechenden Toaster', 30, 65],
  ['technik', 'Neue Raumsonde startet zum Saturn', 45, 80],
  ['technik', 'Heimcomputer jetzt mit {zahl} Kilobyte Speicher', 30, 60],
  ['technik', 'Autotelefon passt bald in die Jackentasche', 40, 75],
  ['technik', 'Solarauto rollt von {stadt} nach {stadt2}', 35, 65],
  ['technik', 'Gefährliches Computervirus entdeckt', 45, 80],
  ['technik', 'Erste Bildschirmzeitung in {stadt} vorgestellt', 30, 60],
  ['technik', 'Magnetschwebebahn: Testfahrt geglückt', 40, 70],
  ['klatsch', '{person} heiratet heimlich auf Mallorca', 35, 75],
  ['klatsch', 'Skandal! {person} mit falschem Toupet erwischt', 30, 70],
  ['klatsch', 'Hochzeit des Jahres in {stadt}', 35, 65],
  ['klatsch', '{person} lässt sich scheiden – Pudel bleibt beim Ehemann', 30, 70],
  ['klatsch', 'Ufo über {stadt} gesichtet? Experten rätseln', 25, 65],
  ['klatsch', 'Rekord-Kürbis in {stadt} wiegt {zahl}0 Kilo', 15, 40],
  ['klatsch', 'Krokodil im Baggersee von {stadt}?', 30, 70],
  ['klatsch', '{person} eröffnet Diskothek', 20, 50],
];

// Nachrichten, die einen Genre-Trend auslösen: [Text, Genre, Faktor, Tage]
export const TREND_NEWS = [
  ['Western-Welle: Cowboyhüte ausverkauft!', 'western', 1.3, 5],
  ['Grusel-Fieber: Halloween-Partys im ganzen Land', 'horror', 1.3, 4],
  ['Weltraum-Begeisterung nach Sondenstart', 'scifi', 1.25, 5],
  ['Kinder-Ferien beginnen landesweit', 'trick', 1.35, 6],
  ['Studie: Lachen ist gesund – Komödien gefragt', 'komoedie', 1.25, 5],
  ['Liebes-Sommer: Heiratsrate auf Rekordhoch', 'liebe', 1.25, 5],
  ['Krimi-Boom: Detektivromane ausverkauft', 'krimi', 1.25, 5],
  ['Naturfilm-Trend: Wandern im Aufwind', 'doku', 1.3, 5],
  ['Abenteuerlust: Reisebüros überrannt', 'abenteuer', 1.25, 5],
  ['Action-Hype: Stuntschulen melden Ansturm', 'action', 1.25, 5],
  ['Kritiker überdrüssig: Krimis langweilen', 'krimi', 0.8, 4],
  ['Zuschauerbefragung: Zu viele Western!', 'western', 0.8, 4],
  ['Jugendschützer warnen vor Gruselfilmen', 'horror', 0.8, 4],
];

export const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

export const GOSSIP = [
  'Der Chef von {rival} soll heimlich Schlager hören.',
  'Bei {rival} hängt der Haussegen schief – das Archiv ist ein Chaos.',
  'Ich hab gehört, {rival} hat kaum noch Geld in der Kasse.',
  '{rival} plant einen großen Coup bei der Auktion.',
];
