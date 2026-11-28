import { expect, test } from '@playwright/test';

const pages = [
  { path: '/', photos: 5, sections: 6 },
  { path: '/play', photos: 10, sections: 7 },
  { path: '/club', photos: 4, sections: 8 },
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
    for (const width of [320, 390, 768, 1024, 1440]) {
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

  await page.locator('header a[href="/demo"]').click();
  await expect(page).toHaveURL('/demo');
  await expect(page.getByRole('heading', {name:'Isprobajte Skoricu'})).toBeVisible();
  await expect(page.getByRole('link', {name:'Isprobaj besplatni demo'})).toHaveAttribute('href', demo);
  await expect(page.locator('main article').filter({ hasText:'Skorica Club' }).locator('a[href*="/demo"]')).toHaveCount(0);
  await page.getByText('Upoznaj Skoricu Club', {exact:true}).click();
  await expect(page).toHaveURL('/club');
  await expect(page.locator('main a[href*="demo"], a[href*="/register"], a[href^="https://club.skorica.com"]')).toHaveCount(0);
  await expect(page.getByText('Dolazi uskoro', {exact:false}).first()).toBeVisible();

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
    const photos = await page.locator('main .editorial-photo img').evaluateAll(images => images.map(image => image.getAttribute('src')));
    for (const src of photos) {
      expect(photoUrls.has(src), src).toBe(false);
      photoUrls.add(src);
    }
    await expect(page.locator('header .site-logo img')).toHaveAttribute('src', '/assets/skorica-logo-white.svg');
    await expect(page.locator('main > section').first()).toHaveClass(/marketing-intro/);
    await expect(page.locator('footer a[href="/izvori-fotografija"]')).toHaveCount(1);
    await expect(page.locator('main .editorial-photo figcaption')).toHaveCount(0);
    const copy = await page.locator('main').innerText();
    expect(copy).not.toMatch(/Digitalna rješenja za sport|Planirane utakmice/);
    if (path === '/') {
      await expect(page.locator('#reference [data-screen="home-panadic"]')).toHaveCount(1);
      await expect(page.locator('#reference a[href="https://skorica.com/panadic"]')).toHaveCount(1);
    }
    expect(copy).not.toMatch(/SaaS|kaos|planirano je|planirane su|buduća izravna/i);
    expect(copy).not.toContain('{{club');
    if (path === '/club') {
      await expect(page.locator('.club-hero .status-pill')).toHaveText('Dolazi uskoro');
      await expect(page.locator('.club-hero img')).toHaveCount(1);
      await expect(page.locator('#klupska-stranica .club-concept-pair img')).toHaveCount(2);
      await expect(page.getByText('U nastavku su predviđene mogućnosti proizvoda koji je trenutačno u razvoju.', { exact: true })).toBeVisible();
    }
    if (path === '/play') {
      await expect(page.locator('[data-screen]')).toHaveCount(9);
      await expect(page.locator('.reference-gallery [data-screen]')).toHaveCount(3);
      await expect(page.locator('.mobile-shot img')).toHaveCount(1);
    }
  }
  expect(photoUrls.size).toBe(8);
  await page.locator('footer a[href="/izvori-fotografija"]').click();
  await expect(page).toHaveURL('/izvori-fotografija');
  await expect(page.locator('#planica')).toContainText('CC BY-SA 4.0');
  await expect(page.locator('#podturen')).toContainText('CC0 1.0');
});
