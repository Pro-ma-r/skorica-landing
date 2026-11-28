# Redizajn prema Google Stitchu

## Rute i odgovornost

Landing je zaseban statički projekt. Skorica Play komercijalni je naziv postojećeg proizvoda. Club se predstavlja kao samostalan proizvod u razvoju. Pregled se objavljuje s odvojene Git grane.

`/play`, `/club` i `/demo` poslužuju pripadajući lokalni HTML. `/demo` prethodno je bio privremeno preusmjerenje na aplikaciju. Globalna navigacija sada otvara odabir demoa. CTA unutar sadržaja Playa i na aktivnoj kartici odabira vode izravno na potvrđenu adresu `https://app.skorica.com/demo`. Aplikacijski linkovi, prijava i javna natjecanja ostaju na postojećim adresama. Svaka postojeća stabilna javna oznaka natjecanja i oznaka sezone zadržavaju privremeno preusmjerenje na istu putanju u aplikaciji.

## Provjera sadržaja

- Play, pregled glavne grane `Pro-ma-r/skorica-app` na reviziji `f28c51f`. Standardne lige, turnirski raspored i završnica provjereni su u `app/account/[orgId]/seasons/[seasonId]/` te odgovarajućim integracijskim testovima. Sastavi, evidencija igrača i utakmica potvrđeni su u podmapama `players/` i `matches/[matchId]/statistics/`. Višefazni raspored, kategorije, provjera zauzetosti terena, izvještaji i javne projekcije potvrđeni su prema `docs/staged-leagues.md`, `lib/staged-league-access.ts` i javnim stranicama. Primjenjivost planiranja satnice i pojedinih izvještaja ovisi o formatu natjecanja.
- Club, `SKORICA_CLUB_SPECIFICATION_v2.md`. Članstvo, financije, sportski rad, roditelji, dokumentacija, upravljanje udrugom, imovina, sportska povijest i klupska stranica predstavljeni su kao planirane funkcionalne cjeline. Integracija s Playom slijedi u budućnosti.
- Panadićeva liga, [javni prikaz sezone](https://skorica.com/panadic) i dokumentacija `docs/staged-leagues.md` u aplikacijskom repozitoriju. 52 ekipe, četiri kategorije, 263 susreta prije završnice i 25 susreta za plasman. Ukupno 288 utakmica u planu sezone, ne broj odigranih susreta.

## Prilagodbe izvoza

Sve sekcije desktop predložaka dostupne su i na telefonu. Mobilna navigacija, redoslijed uvodnog sadržaja, prelom tipografije i razmaci slijede mobilne predloške. Kolaži se preslaguju u uže redove. Dodatne sekcije iz desktop predložaka nastavljaju se ispod sažetijih mobilnih dijelova jer svi moduli trebaju biti dostupni na oba prikaza.

Stvarna javna snimka zauzima mjesto predviđeno za neodobrenu arhivsku fotografiju Panadićeve lige. Predloženi prikazi rasporeda i uplata ostaju jasno označeni kao primjer ili planirani prikaz. Integracija Cluba i Playa označena je kao planirana.

## Povrat

Prije produkcijske objave dovoljno je zatvoriti radni PR. Nakon odobrene objave povrat podrazumijeva povrat commita marketing repozitorija i ponovno objavljivanje prethodnog statičkog builda. U postupku nema migracija ili promjena baze.

## Dorada nakon pregleda vlasnika

Vidljivi status Cluba i opis za tražilice uređuju se u datoteci content/club-status.json. Snimke Playa mogu se povećati. Svaka je označena kao javni ili ogledni prikaz. Popis vizuala i licencija nalazi se u [visual-assets.md](visual-assets.md). Za mjesta bez odgovarajućeg arhivskog kadra, [POTREBNE_FOTOGRAFIJE.md](POTREBNE_FOTOGRAFIJE.md) daje kratke upute za snimanje kao krajnju opciju.
