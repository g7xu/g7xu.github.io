import { expect, test } from '@playwright/test';

let failures: string[];

// Third-party responses are ignored so a font CDN hiccup can't fail a build.
test.beforeEach(({ page, baseURL }) => {
  failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().startsWith(baseURL!)) {
      failures.push(`${response.status()} ${response.url()}`);
    }
  });
});

test.afterEach(() => {
  expect(failures).toEqual([]);
});

test.describe('home', () => {
  test('a returning visitor sees the page without the tour', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('swarm-seen', '1'));
    await page.goto('/');
    await expect(page.locator('.sidebar-avatar')).toBeVisible();
    await expect(page.locator('.swarm-skip')).toBeHidden();
  });

  test('a first-time visitor can skip the tour', async ({ page }) => {
    await page.goto('/');
    await page.locator('.swarm-skip').click();
    await expect(page.locator('.swarm-skip')).toHaveCount(0);
    await expect(page.locator('.sidebar-avatar')).toBeVisible();
  });
});

test('blog lists its posts', async ({ page }) => {
  await page.goto('/blog/');
  await expect(page.locator('.blog-list__item').first()).toBeVisible();
});

test('learning wiki draws the graph and opens a note', async ({ page }) => {
  await page.goto('/learning-wiki/');
  await expect(page.locator('#graph-svg circle').first()).toBeAttached();

  const id = await page.evaluate(() => {
    const notes = window.__WIKI_NOTES__;
    const withImage = notes.find((n) => /!\[\[[^\]]+\.svg/.test(n.content));
    return (withImage ?? notes[0]).id;
  });
  await page.evaluate((noteId) => {
    location.hash = encodeURIComponent(noteId);
  }, id);

  await expect(page.locator('#note-title')).toHaveText(id);
  await expect(page.locator('#note-body')).not.toBeEmpty();
});

test('travel draws the map', async ({ page }) => {
  await page.goto('/travel/');
  await expect(page.locator('#us-map path').first()).toBeAttached();
});

test('quotes fills the cloud', async ({ page }) => {
  await page.goto('/quotes/');
  await expect(page.locator('#qc-world figure').first()).toBeAttached();
});

test.describe('blog filters', () => {
  test('every filter in the sidebar leads to at least one post', async ({
    page,
  }) => {
    await page.goto('/blog/');
    const hrefs = await page
      .locator('[data-filter-format], [data-filter-category]')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href')!));
    expect(hrefs.length).toBeGreaterThan(0);

    for (const href of hrefs) {
      await page.goto(href);
      await expect(
        page.locator('.blog-list__item').filter({ visible: true }),
      ).not.toHaveCount(0);
      await expect(page.locator('#blog-empty')).toBeHidden();
    }
  });

  test('a filter that matches nothing says so and links back', async ({
    page,
  }) => {
    await page.goto('/blog/?category=no-such-topic');
    await expect(page.locator('#blog-empty')).toBeVisible();
    await expect(page.locator('#blog-grid')).toBeHidden();
    await page.locator('#blog-empty a').click();
    await expect(page.locator('.blog-list__item').first()).toBeVisible();
  });
});

test('quotes render with fallback fonts and re-pack once the real ones arrive', async ({
  page,
}) => {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({
      contentType: 'text/css',
      headers: { 'access-control-allow-origin': '*' },
      body: `@font-face { font-family: 'Lora'; src: url('https://fonts.gstatic.com/stalled.woff2'); }`,
    }),
  );
  await page.route('https://fonts.gstatic.com/**', async (route) => {
    await released;
    await route.abort();
  });

  await page.goto('/quotes/', { waitUntil: 'domcontentloaded' });
  const first = page.locator('#qc-world figure').first();
  await expect(first).toBeVisible();

  await first.evaluate((el) => el.setAttribute('data-first-pack', ''));
  release();
  await expect(page.locator('[data-first-pack]')).toHaveCount(0);
  await expect(page.locator('#qc-world figure').first()).toBeVisible();
});
