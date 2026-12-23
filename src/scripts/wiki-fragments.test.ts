import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FRAGMENT_HEAD } from './wiki-data';
import { loadFragment, prefetchFragment } from './wiki-fragments';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(
    async () => new Response(`${FRAGMENT_HEAD}<p>note</p>`),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('fetches a note once and drops the robots tag', async () => {
  expect(await loadFragment('once')).toBe('<p>note</p>');
  await loadFragment('once');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith('/learning-wiki/notes/once.html');
});

it('tries again after an error status or a network failure', async () => {
  fetchMock.mockResolvedValueOnce(new Response('', { status: 404 }));
  await expect(loadFragment('retry')).rejects.toThrow('404');
  fetchMock.mockRejectedValueOnce(new TypeError('offline'));
  await expect(loadFragment('retry')).rejects.toThrow('offline');
  expect(await loadFragment('retry')).toBe('<p>note</p>');
});

it('prefetches only where the pointer rests', () => {
  prefetchFragment('passed');
  prefetchFragment('rested');
  vi.runAllTimers();
  expect(fetchMock.mock.calls).toEqual([['/learning-wiki/notes/rested.html']]);
});
