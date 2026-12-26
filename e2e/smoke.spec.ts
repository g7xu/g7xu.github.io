import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { quotes } from '../src/data/quotes';

let failures: string[];

// A stalled font CDN would hold back the load event that page.goto waits for,
// so web fonts are blocked and only the site's own responses count.
test.beforeEach(async ({ page, baseURL }) => {
  failures = [];
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.abort(),
  );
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

  test('names its owner to readers and to machines', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('swarm-seen', '1'));
    await page.goto('/');
    await expect(page.locator('.navbar-brand')).toHaveText('Guoxuan Xu');
    await expect(page.locator('.navbar-brand')).toBeVisible();
    await expect(page.locator('.sidebar-name')).toHaveText('Guoxuan Xu');
    await expect(page.locator('.sidebar-name')).toBeVisible();

    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) =>
        scripts.map((script) => JSON.parse(script.textContent!)),
      );
    const profiles = blocks.filter((block) => block['@type'] === 'ProfilePage');
    expect(profiles).toHaveLength(1);
    expect(profiles[0].mainEntity.name).toBe('Guoxuan Xu');

    const site = blocks.find((block) => block['@type'] === 'WebSite');
    expect(site.author['@id']).toBe(profiles[0].mainEntity['@id']);
  });

  test('crawlers get robots.txt and the sitemap it points to', async ({
    request,
  }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('/sitemap-index.xml');
    expect((await request.get('/sitemap-index.xml')).status()).toBe(200);
  });

  test('a first-time visitor can skip the tour', async ({ page }) => {
    await page.goto('/');
    await page.locator('.swarm-skip').click();
    await expect(page.locator('.swarm-skip')).toHaveCount(0);
    await expect(page.locator('.sidebar-avatar')).toBeVisible();
  });

  test('scrolling ends the tour', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/swarm-arming/);
    await page.mouse.wheel(0, 100);
    await expect(page.locator('html')).not.toHaveClass(/swarm-live/);
    await expect(page.locator('.home-projects')).toBeVisible();
  });

  test('the page shows when the tour fails to load', async ({ page }) => {
    await page.route(/cursor-swarm.*\.js/, (route) => route.abort());
    const blocked = page.waitForEvent('requestfailed');
    await page.goto('/');
    await blocked;
    await expect(page.locator('html')).not.toHaveClass(/swarm-/);
    await expect(page.locator('.sidebar-avatar')).toBeVisible();
    await page.locator('.accordion-toggle').first().click();
  });

  test('the page shows when no script runs', async ({ page }) => {
    await page.route(/\/_astro\/.*\.js/, (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('.sidebar-avatar')).toBeVisible();
    await expect(page.locator('html')).not.toHaveClass(/swarm-/);
  });

  test('closed project sections stay closed and out of the tab order', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('swarm-seen', '1'));
    await page.goto('/');
    const toggles = page.locator('.accordion-toggle');
    const content = page.locator('.accordion-content').first();

    await toggles.first().focus();
    await page.keyboard.press('Tab');
    await expect(toggles.nth(1)).toBeFocused();

    await toggles.first().click();
    await expect(content.getByRole('link').first()).toBeVisible();
    await toggles.first().focus();
    await page.keyboard.press('Tab');
    await expect(content.getByRole('link').first()).toBeFocused();

    await toggles.first().click();
    await expect(content).toBeHidden();
    await toggles.first().dblclick();
    await expect(toggles.first()).toHaveAttribute('aria-expanded', 'false');
    await expect(content).toBeHidden();
    await expect(content).toHaveCSS('height', '0px');
  });
});

test('the 404 page leads back into the site', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.locator('h1')).toHaveText('Page not found');
  await page.locator('main').getByRole('link', { name: 'blog' }).click();
  await expect(page).toHaveURL(/\/blog\/$/);
});

test('blog lists its posts', async ({ page }) => {
  await page.goto('/blog/');
  await expect(page.locator('.blog-list__item').first()).toBeVisible();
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

test('learning wiki draws the graph and opens a note', async ({ page }) => {
  await page.goto('/learning-wiki/');
  await expect(page.locator('#graph-svg circle').first()).toBeAttached();

  const id = await findNote(page, /<img /);
  await page.evaluate((noteId) => {
    location.hash = encodeURIComponent(noteId);
  }, id);

  await expect(page.locator('#note-title')).toHaveText(id);
  await expect(page.locator('#note-body')).not.toBeEmpty();
});

/** The id of the first published note whose HTML matches. */
async function findNote(
  page: import('@playwright/test').Page,
  pattern: RegExp,
): Promise<string> {
  const data = await page.locator('#wiki-data').textContent();
  for (const { id, file } of JSON.parse(data!).notes) {
    const note = await page.request.get(`/learning-wiki/notes/${file}.html`);
    if (pattern.test(await note.text())) return id;
  }
  throw new Error(`No note matches ${pattern}`);
}

test.describe('learning wiki', () => {
  type Page = import('@playwright/test').Page;

  const openByHash = async (page: Page, id: string) => {
    await page.evaluate((noteId) => {
      location.hash = encodeURIComponent(noteId);
    }, id);
    await expect(page.locator('#note-title')).toHaveText(id);
    await expect(page.locator('#note-body')).not.toBeEmpty();
    await expect(page.locator('#note-body[aria-busy]')).toHaveCount(0);
  };

  const scrollTop = (page: Page) =>
    page.locator('.right-panel-content').evaluate((el) => el.scrollTop);

  test('loads with a hash that is not valid encoding', async ({ page }) => {
    await page.goto('/learning-wiki/#100%');
    await expect(page.locator('#graph-svg circle').first()).toBeAttached();
    await expect(page.locator('#right-panel')).toBeHidden();
  });

  test('a heading link scrolls to its heading, and the next note starts at the top', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/learning-wiki/');
    await openByHash(page, await findNote(page, /heading-link/));

    const link = page.locator('#note-body .heading-link').last();
    const slug = await link.getAttribute('data-heading');
    await link.click();
    await expect(page.locator(`#note-body [id="${slug}"]`)).toBeInViewport();
    expect(await scrollTop(page)).toBeGreaterThan(0);

    await openByHash(page, 'index');
    expect(await scrollTop(page)).toBe(0);
  });

  test('the folder tree works from the keyboard', async ({ page }) => {
    await page.goto('/learning-wiki/');
    await page.locator('#sidebar-toggle').press('Enter');

    const folder = page.locator('.tree-folder-label').first();
    await folder.press('Enter');
    await expect(folder).toBeFocused();
    await expect(folder).toHaveAttribute('aria-expanded', 'true');

    const note = page.locator('.tree-note').first();
    const id = (await note.textContent())!;
    await note.press('Enter');
    await expect(page.locator('#note-title')).toHaveText(id);

    const link = page.locator('#note-body a.wiki-link[href]').first();
    const target = (await link.getAttribute('data-note-id'))!;
    await link.press('Enter');
    await expect(page.locator('#note-title')).toHaveText(target);
    await expect(page.locator('.right-panel-content')).toBeFocused();

    await page.locator('#close-btn').press('Enter');
    await expect(note).toBeFocused();
  });

  test('the graph comes to rest after the sidebar opens', async ({ page }) => {
    await page.goto('/learning-wiki/');
    const layout = () =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll('#graph-svg g[transform]'), (g) =>
          g.getAttribute('transform'),
        ).join(),
      );
    const before = await layout();
    await page.locator('#sidebar-toggle').click();
    await expect.poll(layout).not.toBe(before);
    await expect
      .poll(async () => {
        const first = await layout();
        await page.waitForTimeout(200);
        return first === (await layout());
      })
      .toBe(true);
  });

  test('medium screens browse notes in a drawer', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await page.goto('/learning-wiki/');
    const toggle = page.getByRole('button', { name: 'Browse notes' });
    const search = page.locator('#search');

    await toggle.click();
    await expect(search).toBeInViewport();
    await toggle.click();
    await expect(search).toBeHidden();

    await toggle.click();
    await search.fill('index');
    await page.locator('.tree-note').first().click();
    await expect(search).toBeHidden();
    await expect(page.locator('#note-body')).toBeVisible();
  });

  test('the last of two quick picks wins', async ({ page }) => {
    await page.goto('/learning-wiki/');
    const [slow, fast] = await page
      .locator('#mobile-note-items button')
      .evaluateAll((items) => items.slice(0, 2).map((el) => el.textContent!));

    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    let first = true;
    await page.route('**/learning-wiki/notes/*.html', async (route) => {
      if (first) {
        first = false;
        await held;
      }
      await route.continue();
    });

    await page.evaluate((id) => (location.hash = encodeURIComponent(id)), slow);
    await expect(page.locator('#note-body')).toContainText('Loading');
    await openByHash(page, fast);
    await expect(page.locator('#note-body[aria-busy]')).toHaveCount(0);
    const shown = await page.locator('#note-body').innerHTML();

    const late = page.waitForResponse('**/learning-wiki/notes/*.html');
    release();
    await late;
    await expect(page.locator('#note-title')).toHaveText(fast);
    expect(await page.locator('#note-body').innerHTML()).toBe(shown);
  });

  test('a note that fails to load can be retried', async ({ page }) => {
    await page.goto('/learning-wiki/');
    await page.route('**/learning-wiki/notes/*.html', (route) => route.abort());
    await openByHash(page, 'index');
    await expect(page.locator('#note-body')).toContainText(
      'could not be loaded',
    );
    await page.unroute('**/learning-wiki/notes/*.html');
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('#note-body .wiki-link').first()).toBeVisible();
  });

  test('phones list the notes and say when none match', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/learning-wiki/');
    const search = page.locator('#mobile-search');
    await search.fill('no such note');
    await expect(page.locator('#mobile-note-items')).toContainText(
      'No notes match',
    );
    await search.fill('');
    await page.locator('.mobile-note-item').first().click();
    await expect(page.locator('#note-body')).toBeVisible();
  });

  test('a note page opens its note in the graph', async ({ page }) => {
    await page.goto('/learning-wiki/');
    const index = page.locator('.wiki-index');
    await expect(index).toBeHidden();
    // A title with punctuation has to survive the trip through the hash.
    const entry = index.locator('a', { hasText: '(' }).first();
    const id = (await entry.textContent())!;

    await page.goto((await entry.getAttribute('href'))!);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(id);
    await page.getByRole('link', { name: 'Open in graph' }).click();
    await expect(page.locator('#note-title')).toHaveText(id);
    await expect(page.locator('#note-body')).not.toBeEmpty();
  });
});

test.describe('learning wiki without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('the graph page links to every note', async ({ page }) => {
    await page.goto('/learning-wiki/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Learning Wiki',
    );
    const links = page.locator('.wiki-index a');
    await expect(links.first()).toBeVisible();
    const data = await page.locator('#wiki-data').textContent();
    await expect(links).toHaveCount(JSON.parse(data!).notes.length);
  });

  test('a note page shows the note and leads to the next one', async ({
    page,
  }) => {
    await page.goto('/learning-wiki/');
    const linksOut = /class="wiki-link" href="\/learning-wiki\//;
    let url = '';
    for (const entry of await page.locator('.wiki-index a').all()) {
      const href = (await entry.getAttribute('href'))!;
      const html = await (await page.request.get(href)).text();
      if (html.includes('class="katex"') && linksOut.test(html)) url = href;
      if (url) break;
    }

    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty();
    await expect(page.locator('.md-body p').first()).toBeVisible();
    await expect(page.locator('.md-body .katex').first()).toBeVisible();
    await expect(page.locator('#note-body')).toHaveCount(0);

    const link = page
      .locator('.md-body a.wiki-link[href^="/learning-wiki/"]')
      .first();
    const target = (await link.getAttribute('data-note-id'))!;
    await link.click();
    await expect(page).not.toHaveURL(url);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(target);
  });
});

test('travel draws the map', async ({ page }) => {
  await page.goto('/travel/');
  await expect(page.locator('#us-map path').first()).toBeAttached();
});

test.describe('travel map', () => {
  const map = (page: Page) => page.locator('#us-map');
  const zoomOut = (page: Page) =>
    page.getByRole('button', { name: 'Zoom out' });
  const region = (page: Page, name: string) =>
    page.getByRole('button', { name: `Zoom into ${name}` });
  const dialog = (page: Page) => page.getByRole('dialog');

  /** Waits out the zoom animation, then returns the zoom factor. */
  const settledZoom = (page: Page) =>
    map(page).evaluate(
      (svg) =>
        new Promise<number>((resolve) => {
          const zoom = () => Number(svg.style.getPropertyValue('--k'));
          let last = zoom();
          let stillFrames = 0;
          const check = () => {
            stillFrames = zoom() === last ? stillFrames + 1 : 0;
            last = zoom();
            if (stillFrames < 10) requestAnimationFrame(check);
            else resolve(last);
          };
          requestAnimationFrame(check);
        }),
    );

  // Region centers can sit under a pin or a neighbor, so clicks are dispatched.
  const drillInto = (page: Page, name: string) =>
    region(page, name).dispatchEvent('click');

  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('drills to a county and zooms back out one level at a time', async ({
    page,
  }) => {
    await page.goto('/travel/');
    await expect(zoomOut(page)).toBeHidden();

    const zooms = [await settledZoom(page)];
    for (const name of [
      'United States of America',
      'California',
      'San Diego',
    ]) {
      await drillInto(page, name);
      zooms.push(await settledZoom(page));
    }
    expect(zooms).toEqual([...zooms].sort((a, b) => a - b));

    for (const zoom of zooms.slice(0, -1).reverse()) {
      await zoomOut(page).click();
      expect(await settledZoom(page)).toBeCloseTo(zoom);
    }
    await expect(zoomOut(page)).toBeHidden();
  });

  test('a second click mid-animation still zooms out to a full view', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/travel/');
    await drillInto(page, 'United States of America');
    const countryZoom = await settledZoom(page);
    await zoomOut(page).click();
    await settledZoom(page);

    await page.evaluate(() => {
      for (const kind of ['country', 'state']) {
        document
          .querySelector(`.${kind}.has-pin`)!
          .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    });
    await settledZoom(page);
    await zoomOut(page).click();
    expect(await settledZoom(page)).toBeCloseTo(countryZoom);
  });

  test('activating a shallower region returns to its level', async ({
    page,
  }) => {
    await page.goto('/travel/');
    for (const name of [
      'United States of America',
      'California',
      'San Diego',
    ]) {
      await drillInto(page, name);
      await settledZoom(page);
    }
    await drillInto(page, 'United States of America');
    await expect(map(page)).toHaveClass(/lod-country/);
    await settledZoom(page);

    await zoomOut(page).click();
    expect(await settledZoom(page)).toBe(1);
    await expect(zoomOut(page)).toBeHidden();
  });

  test('the keyboard drills in, opens a shop and gets its focus back', async ({
    page,
  }) => {
    await page.goto('/travel/');
    await region(page, 'United States of America').focus();
    await page.keyboard.press('Enter');
    await expect(zoomOut(page)).toBeFocused();
    await settledZoom(page);

    const pin = page.getByRole('button', { name: /^The Flower Pot Café/ });
    await pin.focus();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toHaveAccessibleName('The Flower Pot Café');
    const closeButton = dialog(page).getByRole('button', { name: 'Close' });
    await expect(closeButton).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(closeButton).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(closeButton).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(pin).toBeFocused();
    await expect(zoomOut(page)).toBeVisible();
  });

  test.describe('on a phone', () => {
    test.use({
      viewport: { width: 375, height: 667 },
      hasTouch: true,
      isMobile: true,
    });

    test('opens framed on the shops, with the world one step out', async ({
      page,
    }) => {
      await page.goto('/travel/');
      await expect(zoomOut(page)).toBeVisible();
      expect(await settledZoom(page)).toBeGreaterThan(1);

      await zoomOut(page).tap();
      expect(await settledZoom(page)).toBe(1);
      await expect(zoomOut(page)).toBeHidden();
    });

    test('pins have 44px tap targets that do not overlap', async ({ page }) => {
      await page.goto('/travel/');
      const targets = await page
        .locator('.pin:not(.clustered-hidden) .pin-hit')
        .evaluateAll((circles) =>
          circles.map((circle) => {
            const { x, y, width } = circle.getBoundingClientRect();
            return { x, y, width };
          }),
        );
      expect(targets.length).toBeGreaterThan(1);
      for (const [i, a] of targets.entries()) {
        expect(a.width).toBeGreaterThanOrEqual(44);
        for (const b of targets.slice(i + 1)) {
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.width);
        }
      }
    });

    test('a tap opens a shop and another closes it', async ({ page }) => {
      await page.goto('/travel/');
      await page.getByRole('button', { name: /^The Flower Pot Café/ }).tap();
      await expect(dialog(page)).toBeVisible();
      await dialog(page).getByRole('button', { name: 'Close' }).tap();
      await expect(dialog(page)).toBeHidden();
    });
  });
});

test('quotes fills the cloud', async ({ page }) => {
  await page.goto('/quotes/');
  await expect(page.locator('#qc-world figure').first()).toBeAttached();
});

test.describe('quotes without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every quote is readable as a list', async ({ page }) => {
    await page.goto('/quotes/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quotes');
    await expect(page.locator('blockquote')).toHaveCount(quotes.length);

    const known = page.locator('figure', {
      hasText: 'In me the tiger sniffs the rose.',
    });
    await expect(known.locator('blockquote')).toBeVisible();
    await expect(known.locator('figcaption')).toHaveText('Siegfried Sassoon');
    await expect(page.locator('#qc-stage')).toBeHidden();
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
