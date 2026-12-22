# njt-szkript

Az `njt-olvaso.js` a Nemzeti Jogszabálytár (njt.jog.gov.hu) nyilvános jogszabályoldalainak szó szerinti olvasását segíti böngészőből. Egy megnyitott jogszabályoldalon futtatva:

- kiolvassa egy §, bekezdés, pont vagy mellékleti pont szövegét, lábjegyzetszámok nélkül;
- megadja az oldal időállapotát és a verziószámos hivatkozást;
- keres a teljes jogszabályban, és felsorolja egy § bekezdéseit;
- betűre összeveti ugyanannak a jogszabálynak két időállapotát;
- hibát jelez, ha az oldal szövege a betöltés közben összekeveredett.

## Tudnivalók

- A szkript a megnyitott oldalon fut, és a szöveget arról az oldalról olvassa. A saját forrását és az összevetéshez elmentett szöveget a böngészőlap munkamenet-tárolójába (`sessionStorage`) teszi. Más címre nem küld adatot.
- Nem hivatalos eszköz, nem a Nemzeti Jogszabálytár üzemeltetőjétől származik. Ha az oldal felépítése megváltozik, hibásan működhet.
- A kiolvasott szöveg nem helyettesíti a jogszabály hivatalos szövegét és a szakmai ellenőrzést.

## Használat

A fájlt változatlanul kell futtatni a megnyitott jogszabályoldalon; ez létrehozza az `njt` függvényeket (`fej`, `idoallapotok`, `olvas`, `pont`, `horgonyok`, `keres`, `ment`, `hasonlit`).

Aki erre a fájlra épít, mindig egy rögzített változatra (commit) hivatkozzon, ne az ág legfrissebb állapotára, és futtatás előtt vesse össze a letöltött fájl SHA-256 ujjlenyomatát a saját, máshol tárolt értékével.

Változat: njt-olvaso 1.3
