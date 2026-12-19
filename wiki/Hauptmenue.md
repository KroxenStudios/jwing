# Hauptmenü

Das Menü liegt beim Start links über der Szene, die Kamera schwingt dahinter leicht hin und her (bei „weniger Bewegung“ im Betriebssystem bleibt sie ruhig). Ein halbdurchsichtiger Verlauf hebt es ab und verschwindet beim Start in etwa 0,7 Sekunden.

## Erste Ebene
* **Konto**: zeigt deinen Benutzernamen oder „anmelden“.
* **Spielen**: schließt das Menü und startet das Spiel.
* **Einstellungen**, **Hilfe**.
* **Burger-Knopf** (drei Striche) oben rechts im Menükopf: wechselt zu „Mehr“.

## Zweite Ebene: „Mehr“
Hier stehen die Kacheln. Ein Klick schließt das Menü und öffnet das Ziel. Zurück geht es mit dem Burger-Knopf oder Esc.

| Kachel | Untertitel | Ziel |
|---|---|---|
| Shop | Pakete, Effekte, Coins | [Shop](Shop) |
| Hangar | Deine Fahrzeuge | [Hangar](Hangar) |
| Haus wählen | Wo du wohnst | [Haus wählen](Haus-waehlen) |
| Haus bauen | Der Haus-Editor | [Haus bauen](Haus-bauen) |
| Welt-Editor | Karte, Gelände, Straßen, Versionen | [Welt-Editor](Welt-Editor), nur Admin und Entwickler |
| Item-Editor | Gegenstände zeichnen | [Item-Editor](Item-Editor), nur Admin und Entwickler |

Die letzten beiden Kacheln sind für alle anderen versteckt. Das Menü prüft das beim Öffnen. Die Editoren prüfen es zusätzlich selbst und melden „Nur Admin und Entwickler dürfen die Welt bearbeiten“.

## Anmeldefrage
Wer nicht angemeldet ist, bekommt **einmal pro Sitzung** vor dem Menü einen Dialog:
* Anmelden
* Konto erstellen
* Als Gast spielen

Der Text dazu: mit Konto bleibt dein Haus nach dem Verlassen 10 Minuten stehen, Fahrzeuge und Coins bleiben erhalten. Solange der Dialog offen ist, bleibt das Menü unsichtbar. Meldet man sich währenddessen an, schließt er sich selbst. „Gespielt wird als Gast“ merkt sich der Browser nur für die Sitzung.

## Kamerafahrt
Beim Start fliegt die Kamera hinter dem Menü einmal über die Welt (rund 110 Sekunden, danach von vorne): durch die Wolken zum Hafen, um die Stadt herum, durch eine Strassenschlucht und in einer Spirale um den höchsten Turm. Dabei gilt immer Abendlicht, die Serverzeit gilt wieder ab dem Spielen. Nur beim ersten Öffnen: über Esc zeigt das Menü wie bisher das Haus bzw das Spiel. Bei reduzierter Bewegung (Systemeinstellung) gibt es keine Fahrt.

Die Strecke steht als Liste in `kamerafahrt.js` (`DREHBUCH`: Sekunde, x, y, z, optional ein Blickziel). Wird die Stadt oder das Gelände umgebaut, muss die Strecke geprüft werden, Häusern weicht sie nicht selbst aus.

## Esc
Esc führt zurück ins Hauptmenü, wenn es sonst nichts zu schließen gibt. Ein offenes Panel (Einstellungen, Hausauswahl, Kiste, Dialog) schließt sich zuerst selbst. Im geöffneten „Mehr“ geht Esc eine Ebene zurück. Die Editoren behandeln Esc selbst. Im HUD gibt es zusätzlich einen Knopf „Hauptmenü“.

## Technik
`menue.js` (`startMenue`) bekommt von `spiel.js` die Aktionen `spielen`, `einstellungen`, `shop`, `hangar`, `haus`, `hausBauen`, `weltEditor`, `dingEditor`, `konto`, `hilfe` und `istAdmin`. Shop und Hangar sind bestehende Knöpfe, die das Menü nur anklickt.
