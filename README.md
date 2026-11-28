# Skorica

Marketinške stranice krovnog brenda na [skorica.com](https://skorica.com).

| Ruta | Sadržaj |
|---|---|
| `/` | Skorica Play i Skorica Club, referenca i kontakt |
| `/play` | Dostupni sustav za lige i turnire |
| `/club` | Planirani digitalni ured sportskog kluba |
| `/demo` | Odabir demoa, uz aktivan ulaz u Play demo |
| `/izvori-fotografija` | Autori, izvori, licence i izmjene fotografija |
| `/support.html`, `/usage.html`, `/privacy.html`, `/cookies.html` | Izvorni informacijski dokumenti |

Play demo je na [app.skorica.com/demo](https://app.skorica.com/demo), a prijava je na [app.skorica.com/login](https://app.skorica.com/login). Domenski plan za Club predviđa `club.skorica.com` nakon javne objave. Pristup produkcijskoj aplikaciji Play dogovara se s Promarom na [info@promar.hr](mailto:info@promar.hr).

## Razvoj

```sh
npm ci
npm run build
node scripts/serve.mjs
```

Lokalni pregled je na `http://127.0.0.1:4310`. Gradnja sastavlja HTML iz `pages/` i zajedničkih dijelova u `partials/`, generira metapodatke i sitemap te kompilira Stitch dizajn u lokalni CSS. Poslužitelj za provjere čita isti raspored ruta iz `vercel.json`. Vercel poslužuje `dist/`.

```sh
npm run test:routes
npx playwright install chromium
npm test
```

Osvježite modalne kopije pravnih dokumenata naredbom `node scripts/sync-information.mjs` nakon uređivanja samostalnih HTML dokumenata. Dokumenti su dostupni i bez JavaScripta.

Popis izvora fotografija nalazi se u [docs/visual-assets.md](docs/visual-assets.md). Mapiranje sadržaja i tehničke bilješke su u [docs/platform-redesign.md](docs/platform-redesign.md).
