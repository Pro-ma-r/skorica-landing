import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const origin = 'https://skorica.com';
const clubDemo = 'https://club.skorica.com/demo';
const selectionDemo = origin + '/demo';
const headerDemoByRoute = {
  '/': selectionDemo,
  '/play': 'https://app.skorica.com/demo',
  '/club': clubDemo,
  '/demo': selectionDemo,
};
const status = JSON.parse(await readFile('content/club-status.json', 'utf8'));
const homeProducts = JSON.parse(await readFile('content/home-products.json', 'utf8'));
const escapeHtml = text => text.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const pages = [
  { file: 'index', template: 'home', route: '/', title: 'Skorica | Manje administracije. Više sporta.', summary: 'Digitalna platforma za sportska natjecanja i klubove. Organizirajte lige i turnire uz Skorica Play. Upoznajte Skoricu Club, digitalni ured za sportske klubove.', photo: 'hvar-liga' },
  { file: 'play', template: 'play', route: '/play', title: 'Skorica Play | Organizacija liga i turnira', summary: 'Organizirajte sportske lige i turnire, složite raspored, unesite rezultate i objavite tablice. Isprobajte demonstraciju bez registracije.', photo: 'play-biljeske-uz-teren' },
  { file: 'club', template: 'club', route: '/club', title: 'Skorica Club | Digitalni ured sportskog kluba', summary: 'Članstvo, financije, treninzi, dokumenti i komunikacija u jednom digitalnom uredu za sportske klubove.', photo: 'club-administracija' },
  { file: 'demo', template: 'demo', route: '/demo', title: 'Isprobajte Skoricu | Odabir demoa', summary: 'Isprobajte besplatni demo Skorice Play bez registracije i upoznajte Skoricu Club, digitalni ured sportskog kluba.', photo: 'klupska-dokumentacija' },
  { file: 'izvori-fotografija', template: 'photo-sources', route: '/izvori-fotografija', title: 'Izvori fotografija | Skorica', summary: 'Autori, izvori i licence fotografija na mrežnim stranicama Skorice.', photo: 'hvar-liga' },
];
const legal = ['support', 'usage', 'privacy', 'cookies'];
const files = ['styles.css', 'favicon.svg', 'information.css', 'information.js', 'navigation.js', 'robots.txt', 'fonts.css', ...legal.map(key => key + '.html')];

const read = path => readFile(path, 'utf8');
const navigation = current => [
  ['/', 'Naslovnica'], ['/play', 'Skorica Play'], ['/club', 'Skorica Club'],
  ['/#reference', 'Reference'], ['/#kontakt', 'Kontakt'],
].map(([href, name]) => `<a href="${href}"${href === current ? ' aria-current="page"' : ''}>${name}</a>`).join('\n');

const [header, footer, information, productCard, leagueStats] = await Promise.all(
  ['header', 'footer', 'information', 'product-card', 'league-stats'].map(name => read(`partials/${name}.html`)),
);
const productCards = homeProducts.map(product => {
  const fields = {
    ...product,
    status: product.status ?? status.label,
    features: product.features.map(feature => `<li>${escapeHtml(feature)}</li>`).join(''),
    demo: product.key === 'play' ? '<a class="inline-link" href="/demo">Isprobaj besplatni demo</a>' : `<a class="inline-link" href="${clubDemo}">Isprobaj Club DEMO</a>`,
  };
  return productCard.replace(/{{(\w+)}}/g, (_, field) => {
    return ['features', 'demo'].includes(field) ? fields[field] : escapeHtml(fields[field]);
  });
}).join('\n');
await mkdir('dist', { recursive: true });
for (const file of files) await cp(file, `dist/${file}`);
await cp('assets', 'dist/assets', { recursive: true });
execFileSync(process.execPath, ['node_modules/tailwindcss/lib/cli.js', '-i', 'platform.css', '-o', 'dist/platform.css', '--minify'], { stdio: 'inherit' });

for (const { file, template, route, title, summary, photo } of pages) {
  const url = origin + route;
  const page = (await read(`pages/${template}.html`))
    .replaceAll('{{clubStatus}}', () => escapeHtml(status.label))
    .replaceAll('{{leagueStats}}', () => leagueStats)
    .replaceAll('{{productCards}}', () => productCards)
    .replaceAll('{{clubDemoUrl}}', clubDemo);
  const description = escapeHtml(template === 'club' ? `${summary} ${status.searchStatus}` : summary);
  await writeFile(`dist/${file}.html`, `<!DOCTYPE html>
<html lang="hr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="theme-color" content="#ffffff">
<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:locale" content="hr_HR">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Skorica">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${origin}/assets/sport/${photo}-1280.webp">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/fonts.css">
<link rel="stylesheet" href="/platform.css">
<link rel="stylesheet" href="/information.css">
<script src="/navigation.js" defer></script>
<script src="/information.js" defer></script>
</head>
<body class="platform-page">
${header.replaceAll('{{navigation}}', navigation(route))
      .replace('{{demoUrl}}', headerDemoByRoute[route] ?? '/demo')}
${page}
${footer}
${information}
</body>
</html>
`);
}

const xmlUrls = [...pages.map(page => page.route), ...legal.map(path => `/${path}.html`)];
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlUrls.map(url => `  <url><loc>${origin}${url}</loc></url>`).join('\n')}\n</urlset>\n`);

const checksums = {};
for (const file of [...files, 'platform.css', 'sitemap.xml', ...pages.map(page => page.file + '.html')])
  checksums[file] = createHash('sha256').update(await readFile(`dist/${file}`)).digest('hex');
const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GITHUB_SHA ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('Expected a full source revision');
await writeFile('dist/version.json', JSON.stringify({ revision, checksums }) + '\n');
