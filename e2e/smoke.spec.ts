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

test.describe('learning wiki', () => {
  type Page = import('@playwright/test').Page;

  const noteMatching = (page: Page, pattern: RegExp) =>
    page.evaluate(
      (re) => window.__WIKI_NOTES__.find((n) => re.test(n.content))!.id,
      pattern,
    );

  const openByHash = async (page: Page, id: string) => {
    await page.evaluate((noteId) => {
      location.hash = encodeURIComponent(noteId);
    }, id);
    await expect(page.locator('#note-title')).toHaveText(id);
    await expect(page.locator('#note-body')).not.toBeEmpty();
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
    await openByHash(page, await noteMatching(page, /\[\[#/));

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
});

test('travel draws the map', async ({ page }) => {
  await page.goto('/travel/');
  await expect(page.locator('#us-map path').first()).toBeAttached();
});

test('quotes fills the cloud', async ({ page }) => {
  await page.goto('/quotes/');
  await expect(page.locator('#qc-world figure').first()).toBeAttached();
});
