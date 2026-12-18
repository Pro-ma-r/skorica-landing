import { expect, test } from '@playwright/test';

const pages = [
  { path: '/', photos: 3, sections: 5 },
  { path: '/play', photos: 4, sections: 8 },
  { path: '/club', photos: 6, sections: 8 },
  { path: '/demo', photos: 2, sections: 2 },
];
const demo = 'https://app.skorica.com/demo';
const login = 'https://app.skorica.com/login';

for (const {path, photos, sections} of pages) {
  test(`${path} renders all sections, images and local fonts across viewports`, async ({page}) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const allowed = new URL('http://127.0.0.1:4310').origin;
    const requested = new Set();
    page.on('request', r => requested.add(new URL(r.url()).origin));
    for (const width of [320, 390, 768, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect((await page.goto(path))?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.locator('main > section')).toHaveCount(sections);
      const layout = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      expect(layout[0]).toBeLessThanOrEqual(layout[1]);
    }
    const images = page.locator('main img');
    await expect(images).toHaveCount(photos);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0 && !!img.alt)).toBe(true);
      const src = await image.evaluate(img => img.currentSrc);
      expect(src).toMatch(/\.webp$/);
    }
    expect([...requested]).toEqual([allowed]);
    expect(errors).toEqual([]);
    for (const link of await page.locator('a[href^="/"]:not([href^="//"])').all()) {
      const url = new URL(await link.getAttribute('href'), allowed);
      const response = await page.request.get(url.pathname);
      expect(response.status()).toBe(200);
      if (url.hash) expect(await response.text()).toContain(`id="${url.hash.slice(1)}"`);
    }
    await expect(page.locator('head link[rel=canonical]')).toHaveAttribute('href', `https://skorica.com${path}`);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', `https://skorica.com${path}`);
    const openGraph = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect((await page.request.get(new URL(openGraph).pathname)).status()).toBe(200);
    expect((await page.request.get('/sitemap.xml')).status()).toBe(200);
  });
}

test('navigation, accessibility and demo links distinguish the two products', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name:'Preskoči na sadržaj' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();

  await page.locator('.mobile-menu summary').click();
  await expect(page.getByRole('navigation', { name:'Mobilna navigacija' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('navigation', { name:'Mobilna navigacija' })).toBeHidden();
  await page.locator('.mobile-menu summary').click();
  await page.getByRole('navigation', { name:'Mobilna navigacija' }).getByRole('link', {name:'Skorica Play', exact:true}).click();
  await expect(page).toHaveURL('/play');
  await expect(page.locator('main a').filter({ hasText: /demo/i })).toHaveCount(2);
  for (const a of await page.locator('main a').filter({ hasText: /demo/i }).all()) await expect(a).toHaveAttribute('href', demo);
  await expect(page.locator('main a[href="https://app.skorica.com/login"]').first()).toHaveAttribute('href', login);

  const clubDemo = 'https://club.skorica.com/demo';
  for (const [path, destination] of [
    ['/', 'https://skorica.com/demo'], ['/play', demo],
    ['/club', clubDemo], ['/demo', 'https://skorica.com/demo'],
  ]) {
    await page.goto(path);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const link = page.locator('header').getByRole('link', {name:'DEMO', exact:true});
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', destination);
    }
  }
  await expect(page.getByRole('heading', {name:'Isprobajte Skoricu'})).toBeVisible();
  await expect(page.locator('main article').filter({ hasText:'Skorica Play' }).locator('a[href$="/demo"]')).toHaveAttribute('href', demo);
  await expect(page.locator('main article').filter({ hasText:'Skorica Club' }).locator('a[href$="/demo"]')).toHaveAttribute('href', clubDemo);
  await page.goto('/club');
  await expect(page.locator('main a[href$="/demo"]').first()).toHaveAttribute('href', clubDemo);

  await page.setViewportSize({ width:1440, height:900 });
  const navigation = page.getByRole('navigation', {name:'Glavna navigacija'});
  await expect(navigation.getByRole('link',{name:'Skorica Club'})).toHaveAttribute('aria-current','page');
  await navigation.getByRole('link',{name:'Reference'}).click();
  await expect(page).toHaveURL('/#reference');
  await expect(page.locator('#reference').getByRole('heading',{level:2})).toBeVisible();
});

test('HTTP redirects are temporary and new routes are local', async ({ request }) => {
  for (const path of ['/play', '/club', '/demo', '/play/', '/club/', '/demo/', '/izvori-fotografija', '/izvori-fotografija/']) {
    expect((await request.get(path, {maxRedirects:0})).status()).toBe(200);
  }
  for (const path of ['/panadic','/panadic/2026-2027','/druga-liga']) {
    const result = await request.get(path, {maxRedirects:0});
    expect(result.status()).toBe(307);
    expect(result.headers().location).toBe(`https://app.skorica.com${path}`);
    expect(result.headers()['cache-control']).toBe('no-store');
  }
});

test('photos are unique, Play uses authentic captures and Club status is consistent', async ({ page }) => {
  const photoUrls = new Set();
  for (const { path } of pages) {
    await page.goto(path);
    const photos = await page.locator('main :is(.editorial-photo, .home-product-photo) img').evaluateAll(images => images.map(image => image.getAttribute('src')));
    for (const src of photos) {
      expect(photoUrls.has(src), src).toBe(false);
      photoUrls.add(src);
    }
    await expect(page.locator('header .site-logo img')).toHaveAttribute('src', '/assets/skorica-logo.svg');
    await expect(page.locator('.site-header')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.locator('footer')).toHaveCSS('background-color', 'rgb(31, 32, 38)');
    await expect(page.locator('main > section').first()).toHaveClass(/marketing-intro/);
    await expect(page.locator('footer a[href="/izvori-fotografija"]')).toHaveCount(1);
    await expect(page.locator('main .editorial-photo figcaption')).toHaveCount(0);
    const copy = await page.locator('main').innerText();
    expect(copy).not.toMatch(/Digitalna rješenja za sport|Planirane utakmice|Liga NSVG-a|Povećaj snimku|predviđene mogućnosti proizvoda/);
    await expect(page.locator('main a[href$=".webp"]')).toHaveCount(0);
    if (path === '/') {
      await expect(page.locator('#reference img')).toHaveCount(0);
      await expect(page.locator('.home-hero img')).toHaveAttribute('src', /hvar-liga/);
      await expect(page.locator('#reference h2')).toHaveText('Panadić liga');
      await expect(page.locator('.compact-benefit img')).toHaveCount(0);
      await expect(page.locator('#reference a[href="https://skorica.com/panadic"]')).toHaveCount(1);
    }
    expect(copy).not.toMatch(/SaaS|kaos|planirano je|planirane su|buduća izravna/i);
    expect(copy).not.toContain('{{club');
    if (path === '/club') {
      await expect(page.locator('.club-hero .status-pill')).toHaveText('DEMO dostupan');
      await expect(page.locator('.club-hero img')).toHaveAttribute('src', /club-administracija/);
      await expect(page.locator('h2.feature-heading svg')).toHaveCount(6);
      await expect(page.locator('#klupska-stranica .club-concept-pair img')).toHaveCount(2);
      await expect(page.locator('.reconciliation')).toContainText('Primjer uparivanja uplata s članarinama');
      await expect(page.locator('.membership-flow')).toContainText('Uplatnica HUB 3A');
      await expect(page.locator('.membership-document img')).toHaveCount(2);
    }
    if (path === '/play') {
      await expect(page.locator('#liga-nsvg img')).toHaveCount(1);
      await expect(page.locator('#liga-nsvg h2')).toHaveText('Panadić liga');
      await expect(page.locator('#mogucnosti h3 svg')).toHaveCount(4);
      await expect(page.locator('#faq details')).toHaveCount(4);
      await expect(page.locator('#kako-radi li')).toHaveCount(4);
    }
  }
  expect(photoUrls.size).toBe(6);
  await page.locator('footer a[href="/izvori-fotografija"]').click();
  await expect(page).toHaveURL('/izvori-fotografija');
  await expect(page.locator('#hvar')).toContainText('CC BY-SA 3.0');
  await expect(page.locator('#podturen')).toContainText('CC0 1.0');
});

test('product cards align and league totals use three equally wide columns', async ({ page }) => {
  for (const width of [390, 768, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const cards = page.locator('.home-product');
    const frames = await cards.evaluateAll(elements => elements.map(element => {
      const { x, y, width } = element.getBoundingClientRect();
      return [x, y, width, ...Array.from(element.children).flatMap(child => {
        const rect = child.getBoundingClientRect();
        return [rect.y, rect.width, rect.height];
      })];
    }));
    expect(frames).toHaveLength(2);
    expect(Math.abs(frames[0][2] - frames[1][2])).toBeLessThan(1);
    if (width === 390) {
      expect(frames[1][1]).toBeGreaterThan(frames[0][1]);
    } else {
      for (let index = 3; index < frames[0].length; index += 1) {
        expect(Math.abs(frames[0][index] - frames[1][index])).toBeLessThan(1);
      }
    }
    for (const route of ['/', '/play']) {
      await page.goto(route);
      const widths = await page.locator('.reference-numbers > div').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().width));
      expect(widths).toHaveLength(3);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
    }
  }
});
