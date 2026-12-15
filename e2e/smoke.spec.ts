import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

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
