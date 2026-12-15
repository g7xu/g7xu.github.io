import { FRAGMENT_HEAD, fragmentUrl } from './wiki-data';

const fragments = new Map<string, Promise<string>>();

async function fetchFragment(file: string): Promise<string> {
  const response = await fetch(fragmentUrl(file));
  if (!response.ok) throw new Error(`${response.status} ${response.url}`);
  return (await response.text()).replace(FRAGMENT_HEAD, '');
}

/** Fetches a note's HTML once; a failure is forgotten so it can be retried. */
export function loadFragment(file: string): Promise<string> {
  let fragment = fragments.get(file);
  if (!fragment) {
    fragment = fetchFragment(file);
    fragments.set(file, fragment);
    fragment.catch(() => fragments.delete(file));
  }
  return fragment;
}

let pending: ReturnType<typeof setTimeout> | undefined;

/** Waits for the pointer to rest, so sweeping over a list fetches nothing. */
export function prefetchFragment(file: string): void {
  clearTimeout(pending);
  pending = setTimeout(() => loadFragment(file), 80);
}
