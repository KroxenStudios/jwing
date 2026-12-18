# Haus bauen

Der Haus-Editor ist ein Würfel-Editor. Alles besteht aus Blöcken zu 0,5 m, ein Haus darf bis 80 × 80 × 100 Blöcke groß sein (40 × 40 × 50 m).

## Bausteine
* **Wände** aus Quadern mit Material (Farbe plus Textur: glatt, putz, ziegel, holz, stein, fliesen, beton, parkett, metall, glas).
* **Fußboden** nur dort, wo er gesetzt wurde.
* **Keller**: die untersten Ebenen liegen unter dem Boden, im Spiel wird dafür eine Grube geschnitten (höchstens 4 m).
* **Teile**: Tür (2 × 3), Klappe (1 × 1), Geheimwand (hat alle 12 s für 3 s keine Hitbox). Genau eine Tür darf die Haustür sein.
* **Objekte**: Einrichtung wie Sofa, Tisch, Bett, Regal, Herd, Lampe, Klavier, Kamin, Leiter. Die erste Truhe ist die Kiste des Hauses.
* **Hitbox** getrennt von der Wand: standardmäßig folgt die Kollision den Wänden, abschaltbar für Wände ohne Kollision oder unsichtbare Barrieren.

## Loot in Truhen
Im Bau-Modus lässt sich für eine Truhe eine Beutenliste mit bis zu 9 Plätzen angeben (Gegenstand und Menge, mit Knopf für den Standard-Inhalt). Der Server befüllt die Kiste damit, wenn sich die Liste ändert. Bekannte Grenzen: eine Listenänderung setzt den Inhalt zurück, und nur die erste Truhe mit Liste zählt.

## Von der Datei ins Spiel
„Als mein Haus verwenden“ schickt das Dokument an den Server. Er prüft es mit derselben Funktion wie Editor und Spiel (`bereinigeHaus`) und verteilt es an alle im Raum. Dateien (`*.bkhaus.json`) lassen sich laden und speichern. Das ganze Format steht in [haus-format.md](../haus-format.md).

## Als Asset ohne Grundstück
Admins können gebaute Häuser im [Welt-Editor](Welt-Editor) als Asset in die Welt stellen.
