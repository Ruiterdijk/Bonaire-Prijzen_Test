# Bonaire Prijzen · Project 03

## Basis en starten

Deze versie bouwt voort op de tak `development` bij commit `ace63b3f327bcd043eb44a25ffdd24b3b3eaf79e`. Daar staan de vernieuwde homepage, Project 02, het beheerportaal, de app-iconen en het manifest. De tak `main` liep bij het bouwen drie commits achter.

Start vanuit deze map met `python3 -m http.server 8000`. Open `http://localhost:8000/#boodschappen` voor de echte catalogus of `http://localhost:8000/?test=1#boodschappen` om dezelfde interface met de bestaande testgegevens van Project 02 te gebruiken.

## Werking

- De homepage en de desktop- en mobiele navigatie openen **Boodschappen & aanbiedingen**. Desktop toont filters, catalogus en mandje naast elkaar. Mobiel heeft uitklapbare filters en een uitklapbaar mandje.
- Producten zijn doorzoekbaar op naam, merk en categorie. De productkaart toont de verpakking, winkelprijs en eenheidsprijs wanneer beschikbaar. De winkel- en categoriefilters en de lokaal bewaarde favorieten kunnen worden gecombineerd.
- Het overzicht met aanbiedingen toont per product en supermarkt de laagste actieve actie en de einddatum. De filter volgt de geldigheid op Bonaire. De winkelprofielen leiden naar de eigen prijsselectie. Er zijn bronlinks voor Van den Tweel (Weekknallers), Warehouse (winkelinformatie) en BonDiGro (winkelwebsite).
- Hetzelfde product-ID, dezelfde winkelprijzen en hetzelfde actieve mandje worden gebruikt als in Project 02. Toevoegen, verwijderen, vergelijken en budgetten gebruiken dezelfde tijdelijke lijst.
- Productdetails tonen de winkelvergelijking, herkomst, controledatum en beschikbare prijshistorie. Bij een prijsinzending kan de bezoeker een bonfoto openen, de datum en de prijs voor de getoonde verpakking overnemen en deze ter controle versturen. De foto blijft op het apparaat.
- Het productbeheer ondersteunt een optionele barcode. De scanner accepteert getypte codes of foto’s. Naast de ingebouwde detector is er een lokale lezer voor rechte EAN-8/EAN-13- en UPC-A-barcodes. Een onbekende code kan de bezoeker op het eigen apparaat koppelen aan de juiste merk- en verpakkingsvariant.

## Gegevens en beheer

De bestaande collecties blijven leidend: `producten` (optioneel tekstveld `barcode`), `supermarkten`, `winkelprijzen`, `aanbiedingen`, `prijshistorie` en `prijsvoorstellen`. Bedragen worden in gehele centen bewaard. Producten zonder prijs krijgen geen fictief winkelbedrag. Gegevens uit de testmodus zijn als testdata gemarkeerd.

De catalogus en de winkelmand gebruiken dezelfde Firebase-abonnementen, prijsberekening en prijsdetails uit `index.html`. Nieuwe bestanden zijn `boodschappen.js`, `boodschappen.css` en `barcode.js`. Lege catalogi bieden een route naar het oude prijzenoverzicht en de demo.

## Status bij overdracht

Getest in WebKit op schermbreedtes van 390 en 1200 pixels met de bestaande testcatalogus. De controle omvatte de link vanaf de homepage, zoeken op merk, geldige en verlopen aanbiedingen, productdetails, geschiedenis, mandje, winkelprofielen, taalwissel, lokale bonfoto en barcodes. EAN-8 en EAN-13 zijn ook met onafhankelijk gegenereerde patronen getest.

Voor ingebruikname: een echte actie invoeren via **Beheer → Catalogus en prijzen → Aanbiedingen** en de daadwerkelijke Firebase-beheerrechten controleren. Er is geen automatische winkelimport of centrale opslag van bonfoto’s ingericht. De publicatie van deze versie vereist schrijftoegang tot de GitHub-repository. De drie eerdere ontwikkelcommits horen mee als de versie vanaf `development` naar `main` gaat.

## Project 04 · Weekplanner

Open `#weekplanner` voor de planner of `?test=1#weekplanner` voor de versie met testprijzen. De bestaande homepage en navigatie openen dezelfde planner. De bezoeker kiest in de oorspronkelijke negen stappen, met één vraag per scherm, schuifregelaars en keuzetegels, budget, personen, dagen, maaltijden, keukenapparatuur, dieet, allergenen, supermarkt en voorraad.

`weekplanner.js` koppelt receptingrediënten aan actieve producten met een passende identiteit en eenheid. De planner telt ingrediënten over het hele menu op en berekent hoeveel verpakkingen nodig zijn. Per ingrediënt kiest hij één verpakkingsvariant met de laagste aankoopkosten bij de geselecteerde winkel. Daarna vergelijkt hij hetzelfde menu bij de andere winkels. De keukenvoorraad telt mee als reeds aanwezig. Bij ontbrekende winkelprijzen gebruikt hij de bestaande oude prijs of een gemarkeerde richtprijs. De planner bouwt het menu dag voor dag op. Als het budget te krap is, geeft hij het haalbare aantal dagen aan. Dit is een menuvoorstel, geen garantie op het goedkoopst mogelijke receptenrooster.

Het resultaat toont recepten, een boodschappenlijst en de prijsindicatie. Catalogusproducten kunnen in één keer bij de actieve lijst van Project 02. Eventuele ingrediënten zonder catalogusproduct blijven apart zichtbaar. De limiet van 99 verpakkingen per mandregel wordt vóór de overdracht gecontroleerd. De planner schrijft geen nieuwe prijzen of persoonsgegevens naar Firebase.

Getest met testprijzen in WebKit bij 390 en 1200 pixels, met onder meer vegetarische gerechten, voorraad, een krap budget en de overdracht aan het mandje. De recepten en hun bereidingsstappen zijn Nederlandstalig, zoals in de vorige versie.

## Tijdelijke vergelijklijst

De homepage en navigatie hebben één ingang voor **Producten vergelijken**. Vanuit de catalogus of de Weekplanner kan de bezoeker een lijst samenstellen en winkeltotalen vergelijken. De lijst en het budget blijven in sessionStorage voor dit tabblad. De site leest, schrijft en verwijdert geen persoonlijke lijstjes in Firestore. Er is geen bezoekersaccount nodig. De bestaande beheerderslogin blijft beschikbaar voor het modereren van productgegevens.

## Project 05 · Daghappen Bonaire

Bezoekers openen de pagina via de homepage, de navigatie of `#daghappen`. De datum volgt Bonaire. De filters voor restaurant of gerecht en maximumprijs werken samen. De homepage toont maximaal drie specials van vandaag, op prijs gesorteerd. In `?test=1#daghappen` komen de gemarkeerde voorbeelden uit de browser.

Beheer gebruikt de bestaande Firestore-collectie `daghappen`. Restaurant, gerecht, omschrijving, prijs in dollars en datum blijven compatibel met bestaande documenten. Nieuw zijn de optionele tekstvelden `allergenen`, `foto` en `reserveringslink`. De laatste twee bevatten een volledige HTTPS-link. Reserveren gaat via het restaurant zelf. Plaatsen en verwijderen verlopen via de bestaande beheerderslogin. Zelfserviceaccounts voor restaurants horen bij het ondernemersportaal.

## Project 07 · Google AdSense Auto ads

De homepage laadt het officiële Auto ads-script één keer per document. Vul in de head van index.html de openbare uitgevers-ID (`ca-pub-` gevolgd door zestien cijfers) en de exacte productiehost in. Lege instellingen, andere hosts, lokaal geopende bestanden en `?test=1` laden geen advertenties. De site bevat geen handmatige advertentieblokken. Google bepaalt de plaatsing via de instellingen van de uitgever.

Voor livegang: koppel het domein in AdSense en verifieer het met de code of metatag uit het account. Publiceer op de hoofdpagina van het aangemelde domein. Vraag de beoordeling aan, configureer de toepasselijke toestemmingsmelding onder Privacy en berichten en zet Automatische advertenties aan onder Advertenties. Gebruik de AdSense-preview om de plaatsing rond de vergelijker en Weekplanner te controleren. Gebruik voor ads.txt op het hoofddomein de exacte regel uit het uitgeversaccount.
