# Redizajn prema Google Stitchu

## Rute i odgovornost

Landing je zaseban statički projekt. Skorica Play komercijalni je naziv postojećeg proizvoda. Club se predstavlja kao samostalan proizvod u razvoju. Pregled se objavljuje s odvojene Git grane.

`/play`, `/club` i `/demo` poslužuju pripadajući lokalni HTML. `/demo` prethodno je bio privremeno preusmjerenje na aplikaciju. Gumb DEMO u zaglavlju naslovnice i stranice `/demo` vodi na zajednički odabir. Na stranicama `/play` i `/club` vodi izravno u DEMO pripadajućeg proizvoda. Isto zaglavlje koriste mobilni i stolni prikaz. CTA unutar sadržaja Playa i na aktivnoj kartici odabira vode izravno na potvrđenu adresu `https://app.skorica.com/demo`. Aplikacijski linkovi, prijava i javna natjecanja ostaju na postojećim adresama. Svaka postojeća stabilna javna oznaka natjecanja i oznaka sezone zadržavaju privremeno preusmjerenje na istu putanju u aplikaciji.

## Provjera sadržaja

- Play, pregled glavne grane `Pro-ma-r/skorica-app` na reviziji `f28c51f`. Standardne lige, turnirski raspored i završnica provjereni su u `app/account/[orgId]/seasons/[seasonId]/` te odgovarajućim integracijskim testovima. Sastavi, evidencija igrača i utakmica potvrđeni su u podmapama `players/` i `matches/[matchId]/statistics/`. Višefazni raspored, kategorije, provjera zauzetosti terena, izvještaji i javne projekcije potvrđeni su prema `docs/staged-leagues.md`, `lib/staged-league-access.ts` i javnim stranicama. Primjenjivost planiranja satnice i pojedinih izvještaja ovisi o formatu natjecanja.
- Club, `SKORICA_CLUB_SPECIFICATION_v2.md`. Članstvo, financije, sportski rad, roditelji, dokumentacija, upravljanje udrugom, imovina, sportska povijest i klupska stranica predstavljeni su kao planirane funkcionalne cjeline. Integracija s Playom slijedi u budućnosti.
- Panadić liga, [službeno glasilo](https://www.nsvg.hr/?p=7563), [javni prikaz sezone](https://skorica.com/panadic) i dokumentacija `docs/staged-leagues.md` u aplikacijskom repozitoriju. 52 ekipe, četiri kategorije, 263 susreta prije završnice i 25 susreta za plasman. Javni prikaz sezone 28. studenoga 2026. sadržavao je 288 utakmica u rasporedu.

## Prilagodbe izvoza

Sve sekcije desktop predložaka dostupne su i na telefonu. Mobilna navigacija, redoslijed uvodnog sadržaja, prelom tipografije i razmaci slijede mobilne predloške. Uvodne sekcije koriste po jedan kadar. Dodatne sekcije iz desktop predložaka nastavljaju se ispod sažetijih mobilnih dijelova jer svi moduli trebaju biti dostupni na oba prikaza.

Naslovnica sadrži kompaktnu tekstualnu referencu na Panadić ligu. Play ima isti skup pokazatelja i jednu snimku javne tablice. Stvarne snimke Playa odvojene su od označenih Stitch koncepata financija i klupske web stranice.

## Povrat

Prije produkcijske objave dovoljno je zatvoriti radni PR. Nakon odobrene objave povrat podrazumijeva povrat commita marketing repozitorija i ponovno objavljivanje prethodnog statičkog builda. U postupku nema migracija ili promjena baze.

## Dorada nakon pregleda vlasnika

Uvodne sekcije na sve četiri stranice koriste svijetlu podlogu i zajednički tamnosivi header. Vidljivi status Cluba i opis za tražilice uređuju se u `content/club-status.json`. Stranica `/izvori-fotografija` prikazuje atribucije i u sitemapu ima vlastiti kanonski URL. Prikazi sučelja u prodajnim stranicama su statični. Svaka je označena kao javni ili ogledni prikaz. Popis vizuala i licencija nalazi se u [visual-assets.md](visual-assets.md). Za mjesta bez odgovarajućeg arhivskog kadra, [POTREBNE_FOTOGRAFIJE.md](POTREBNE_FOTOGRAFIJE.md) daje kratke upute za snimanje kao krajnju opciju.

Na /play je selektivno vraćena struktura originalne stranice s commita `749fe997`, uz postojeće funkcionalnosti i provjerene putanje demoa i prijave. Kartice proizvoda na naslovnici dijele jedan predložak.
