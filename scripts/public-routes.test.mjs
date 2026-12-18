import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url)));
function resolve(path, method = 'GET', existing = new Set(['/', '/index.html', '/styles.css', '/support.html'])) {
  for (const route of config.routes) {
    if (route.handle === 'filesystem') {
      if (existing.has(path)) return { type: 'file', path };
      continue;
    }
    if (!route.methods.includes(method)) continue;
    const match = new RegExp(route.src, route.caseSensitive ? '' : 'i').exec(path);
    if (!match) continue;
    const substitute = target => target.replace(/\$(\d+)/g, (_, index) => match[Number(index)] ?? '');
    if (route.dest) return { type: 'file', path: substitute(route.dest) };
    assert.equal(route.status, 307);
    assert.equal(route.headers['Cache-Control'], 'no-store');
    return { type: 'redirect', path: substitute(route.headers.Location) };
  }
  return null;
}

test('stable public identities and editions retain their app path', () => {
  assert.equal(config.routes[0].handle, 'filesystem');
  for (const path of ['/panadic','/panadic/2026-2027','/panadic/2027-2028','/druga-liga','/ab/a']) {
    const route = { type: 'redirect', path: `https://app.skorica.com${path}` };
    assert.deepEqual(resolve(path), route);
    assert.deepEqual(resolve(path, 'HEAD'), route);
    assert.deepEqual(resolve(`${path}/`), route);
    assert.equal(resolve(path, 'POST'), null);
  }
});

test('product and demo pages resolve locally with and without trailing slash', () => {
  for (const name of ['play', 'club', 'demo', 'izvori-fotografija']) {
    const expected = { type: 'file', path: `/${name}.html` };
    assert.deepEqual(resolve(`/${name}`), expected);
    assert.deepEqual(resolve(`/${name}/`), expected);
    assert.deepEqual(resolve(`/${name}`, 'HEAD'), expected);
    assert.equal(resolve(`/${name}`, 'POST'), null);
    assert.equal(resolve(`/${name}/private`), null);
  }
});

test('real marketing files and application namespaces are preserved', () => {
  for (const path of ['/','/index.html','/styles.css','/support.html'])
    assert.deepEqual(resolve(path), { type: 'file', path });
  for (const path of ['/assets/photo.webp','/account','/api/health','/login','/privacy','/cookies','/liga','/natjecanje','/turnir','/pwa','/manifest','/version'])
    assert.equal(resolve(path), null, path);
  assert.deepEqual(resolve('/future-page', 'GET', new Set(['/future-page'])), { type: 'file', path: '/future-page' });
});

test('malformed or deep aliases never become redirects', () => {
  for (const path of ['/a',`/${'a'.repeat(81)}`,`/ab/${'a'.repeat(81)}`,'/panadić','/Panadic','/-panadic','/panadic-','/panadic--liga','/panadic/2026/extra','//external.example','/panadic/%2fadmin','/panadic/../admin','/Demo'])
    assert.equal(resolve(path), null, path);
  assert.equal(resolve(`/${'a'.repeat(80)}`).type, 'redirect');
});

test('built headers send DEMO to the destination for each route', async () => {
  const destinations = {
    index: 'https://skorica.com/demo',
    play: 'https://app.skorica.com/demo',
    club: 'https://club.skorica.com/demo',
    demo: 'https://skorica.com/demo',
  };
  for (const [file, expected] of Object.entries(destinations)) {
    const html = await readFile(new URL(`../dist/${file}.html`, import.meta.url), 'utf8');
    const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0];
    assert.ok(header, file);
    const links = [...header.matchAll(/<a href="([^"]+)" class="demo-button">DEMO<\/a>/g)];
    assert.deepEqual(links.map(match => match[1]), [expected], file);
    assert.deepEqual([...header.matchAll(/<a href="([^"]+)"/g)].map(match => match[1]).filter(href => href !== expected), [
      '/', '/', '/play', '/club', '/#reference', '/#kontakt', 'https://app.skorica.com/login',
      '/', '/play', '/club', '/#reference', '/#kontakt', 'https://app.skorica.com/login',
    ], file);
  }
});

test('built landing pages expose equal product access and direct Club DEMO links', async () => {
  const dist = name => readFile(new URL('../dist/' + name + '.html', import.meta.url), 'utf8');
  const [home, club, demo, play] = await Promise.all(['index', 'club', 'demo', 'play'].map(dist));
  const clubLink = 'href="https://club.skorica.com/demo"';
  const playLink = 'href="https://app.skorica.com/demo"';
  for (const html of [home, club, demo]) {
    assert.ok(html.includes('DEMO dostupan'));
    assert.ok(!html.includes('Dolazi uskoro'));
    assert.ok(html.includes(clubLink));
    assert.ok(!html.includes('{{clubDemoUrl}}'));
  }
  assert.match(home, /data-product="club"[\s\S]*?class="inline-link" href="https:\/\/club[.]skorica[.]com\/demo"/);
  assert.match(home, /data-product="play"[\s\S]*?class="inline-link" href="\/demo"/);
  const demoContent = demo.split('</header>')[1];
  assert.ok(demoContent.includes(playLink));
  assert.ok(demoContent.includes(clubLink));
  assert.equal(play.split('</header>')[1].split(playLink).length - 1, 2);
});
