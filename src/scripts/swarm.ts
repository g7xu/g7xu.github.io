/**
 * First-visit swarm: a crowd of named cursors builds the page in front of the
 * visitor, once, as a short guided tour. This header is where the design is
 * explained; the other files hold only what is local to them.
 *
 * - BaseLayout wraps the page in one <cursor-swarm> and the header in a second,
 *   and its inline gate decides before first paint whether the tour runs.
 *   `?swarm` in the URL forces it, stored flag or not.
 * - `html.swarm-live` is set for as long as the tour owns the page.
 *   `html.swarm-arming` hides the content until the page swarm starts.
 *   `html.swarm-done` stays behind after a tour (styles/swarm.css).
 * - The page swarm builds whatever the window shows while the window pans down.
 *   Then the window glides back up and the header is built last, because a
 *   sticky bar being drawn while the page moves under it looks wrong. The
 *   visitor gets the page back as the header starts.
 * - Escape, the Skip button, a press, or any attempt to scroll ends the tour on
 *   the finished page.
 * - If the tour cannot start, the page is shown as on any other visit. The gate
 *   covers a module that never runs or an import that hangs; this module covers
 *   an import that fails.
 *
 * The element is defined only for a tour. Once defined, <cursor-swarm> hides
 * its content as soon as it connects, even with trigger="manual", so on every
 * other visit it must stay an unknown element that renders its children as
 * plain markup. A no-JS visitor gets the same plain markup.
 */
import type { CursorSwarm } from 'cursor-swarm';
import { SWARM_CREW } from '../data/swarm';

const SWARM_SEEN_KEY = 'swarm-seen';

const PAN_MS = 4000;
const GLIDE_MS = 800;
/** Cap on the wait for the page swarm to finish once the pan has ended. */
const SETTLE_MS = 2500;
/** A tap's click can trail the end of the press by up to about this long. */
const CLICK_LAG_MS = 350;

const SCROLL_KEYS = [
  ' ',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
];

const root = document.documentElement;
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
/** Linear in the middle, eased over the first and last tenth. */
const easeEnds = (t: number) => {
  if (t < 0.1) return (t * t) / 0.18;
  if (t > 0.9) return 1 - ((1 - t) * (1 - t)) / 0.18;
  return (t - 0.05) / 0.9;
};

/** `count` distinct names from the crew, in random order. */
function pickCrew(count: number): string[] {
  const pool = [...SWARM_CREW];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function markSeen() {
  try {
    localStorage.setItem(SWARM_SEEN_KEY, '1');
  } catch {
    // Private mode or blocked storage: the swarm simply plays again next time.
  }
}

function scrollWindow(
  top: number,
  ms: number,
  ease: (t: number) => number,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve) => {
    const from = scrollY;
    const t0 = performance.now();
    const step = (now: number) => {
      if (signal.aborted) return resolve();
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      scrollTo(0, from + (top - from) * ease(t));
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

/** Resolve once everything in `el` is built; its cursors may still be leaving. */
function built(el: CursorSwarm): Promise<void> {
  return new Promise((resolve) => {
    if (el.state === 'finale' || el.state === 'done') return resolve();
    const timer = setTimeout(() => el.finish(), SETTLE_MS);
    el.addEventListener(
      'swarmcomplete',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

/** Show `el` finished. An idle element ignores finish() and would still hide
 * its content a frame later, so it is started first. */
function settle(el: CursorSwarm) {
  if (el.state === 'idle') el.play();
  el.finish();
}

async function run() {
  const swarms = [...document.querySelectorAll('cursor-swarm')];
  const page = swarms.find((el) => !el.parentElement?.closest('cursor-swarm'));
  if (!page || !root.classList.contains('swarm-live')) return;
  const header = swarms.find((el) => el !== page);
  const skipButton = document.querySelector<HTMLElement>('.swarm-skip');

  const tour = new AbortController();
  const { signal } = tour;
  const unlock = () => {
    tour.abort();
    page.inert = false;
    root.classList.remove('swarm-arming');
    root.classList.replace('swarm-live', 'swarm-done');
    skipButton?.remove();
  };
  const skip = () => {
    if (signal.aborted) return;
    markSeen();
    // Not defined yet: run() settles them when the import lands.
    if (customElements.get('cursor-swarm')) swarms.forEach(settle);
    scrollTo(0, 0);
    unlock();
  };
  // The click that follows a press must not land on whatever the finished
  // page has under the pointer, so the page stays inert until it has passed.
  const skipByPress = () => {
    if (signal.aborted) return;
    skip();
    page.inert = true;
    const release = () =>
      setTimeout(() => {
        page.inert = false;
      }, CLICK_LAG_MS);
    window.addEventListener('pointerup', release, { once: true });
    window.addEventListener('pointercancel', release, { once: true });
  };
  window.addEventListener('pointerdown', skipByPress, { signal });
  window.addEventListener('touchstart', skip, { signal, passive: true });
  window.addEventListener('wheel', skip, { signal, passive: true });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' || SCROLL_KEYS.includes(e.key)) skip();
    },
    { signal },
  );
  // Reached by Enter; every other way of pressing it is covered already.
  skipButton?.addEventListener('click', skip, { signal });

  try {
    await import('cursor-swarm');
  } catch (error) {
    console.warn('Intro skipped: cursor-swarm failed to load.', error);
    tour.abort();
    root.classList.remove('swarm-live', 'swarm-arming');
    return;
  }
  // Skipped, or given up on by the gate, while the import was in flight.
  if (!root.classList.contains('swarm-live')) {
    tour.abort();
    swarms.forEach(settle);
    return;
  }
  markSeen();

  const crew = pickCrew(page.cursors);
  for (const el of swarms) el.names = crew;

  // No focus and no clicks during the tour. Pointer position still reaches the
  // cursors through window events.
  page.inert = true;
  page.play();
  // One frame later the header has hidden itself too.
  requestAnimationFrame(() => root.classList.remove('swarm-arming'));

  // With scope="viewport" nothing in the bottom strip of the window is ever
  // built, and the end of the page cannot scroll out of that strip.
  setTimeout(() => {
    page.scope = 'all';
  }, PAN_MS * 0.6);
  const end = root.scrollHeight - innerHeight;
  await scrollWindow(end, PAN_MS, easeEnds, signal);
  if (signal.aborted) return;
  await built(page);
  if (signal.aborted) return;
  await scrollWindow(0, GLIDE_MS, easeInOut, signal);
  if (signal.aborted) return;
  header?.play();
  unlock();
}

run();
